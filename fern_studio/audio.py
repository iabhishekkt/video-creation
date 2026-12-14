"""Per-Beat Multi-Voice Narration (Free Edge-TTS / Optional Gemini TTS) & Spatial Fern DSP Mastering."""
from __future__ import annotations

import asyncio
import copy
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Callable, Dict, List, Optional, Tuple

import edge_tts
import numpy as np
import requests
from scipy import ndimage

from . import AUDIO_DIR, DIRECTOR_DIR, STUDIO_DIR, WORK_DIR, ensure_dirs, load_env

TTS_CACHE_DIR = os.path.join(WORK_DIR, "tts_cache")
PREVIEW_AUDIO_DIR = os.path.join(AUDIO_DIR, "previews")


_NUM_ONES = (
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
)
_NUM_TENS = ("", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety")


def _int_to_words(n: int) -> str:
    if 0 <= n < 20:
        return _NUM_ONES[n]
    if 20 <= n < 100:
        t, o = divmod(n, 10)
        return _NUM_TENS[t] if o == 0 else f"{_NUM_TENS[t]}-{_NUM_ONES[o]}"
    return str(n)


def _hundreds_to_words(n: int) -> str:
    parts: List[str] = []
    if n >= 100:
        h, n = divmod(n, 100)
        parts.append(f"{_NUM_ONES[h]} hundred")
    if n > 0:
        parts.append(_int_to_words(n))
    return " ".join(parts) or "zero"


def _large_num_to_words(n: int) -> str:
    if n == 0:
        return "zero"
    scales = ((1_000_000_000, "billion"), (1_000_000, "million"), (1_000, "thousand"), (1, ""))
    parts: List[str] = []
    rem = int(n)
    for scale_val, label in scales:
        if rem >= scale_val:
            chunk, rem = divmod(rem, scale_val)
            w = _hundreds_to_words(chunk)
            parts.append(f"{w} {label}".strip() if label else w)
    return " ".join(parts)


def _normalize_tts_speech(text: str) -> str:
    """Normalize timestamps, currency, IDs & decimals strictly for natural TTS pronunciation (captions stay untouched)."""
    out = text

    def _fmt_time(m: re.Match[str]) -> str:
        hr = int(m.group(1))
        mn = int(m.group(2))
        ampm = (m.group(4) or "").upper()
        hr_spoken = "twelve" if hr == 0 else _int_to_words(hr)
        if mn == 0:
            return f"{hr_spoken} {ampm}".strip()
        if mn < 10:
            return f"{hr_spoken} oh {_int_to_words(mn)} {ampm}".strip()
        return f"{hr_spoken} {_int_to_words(mn)} {ampm}".strip()

    # "02:14:15 AM" / "2:09 AM" / "2:22 AM" -> "two fourteen AM" / "two oh nine AM" / "two twenty-two AM"
    out = re.sub(r"\b0?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM|am|pm)\b", _fmt_time, out)
    # "02:14:15" / "02:09" without AM/PM -> "two fourteen" / "two oh nine"
    out = re.sub(
        r"\b0?([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\b",
        lambda m: f"{'twelve' if int(m.group(1)) == 0 else _int_to_words(int(m.group(1)))} "
        f"{'o clock' if int(m.group(2)) == 0 else ('oh ' + _int_to_words(int(m.group(2))) if int(m.group(2)) < 10 else _int_to_words(int(m.group(2))))}",
        out,
    )

    # "$100,000" -> "one hundred thousand dollars", "$100K" -> "one hundred thousand dollars", "$100 rule" -> "one hundred dollar rule"
    def _fmt_currency(m: re.Match[str]) -> str:
        raw_int = int(m.group(1).replace(",", ""))
        dec = m.group(2)
        suffix = (m.group(3) or "").upper()
        noun_tail = (m.group(4) or "")
        scale_word = {"K": "thousand", "M": "million", "B": "billion"}.get(suffix, "")
        unit = "dollar" if (raw_int == 1 or noun_tail) else "dollars"
        if dec:
            dec_words = " ".join(_int_to_words(int(ch)) for ch in dec)
            head = f"{_large_num_to_words(raw_int)} point {dec_words}"
            return f"{head} {scale_word} {unit}{noun_tail}".replace("  ", " ").strip()
        if suffix == "K":
            return f"{_large_num_to_words(raw_int * 1000)} {unit}{noun_tail}"
        if suffix == "M":
            return f"{_large_num_to_words(raw_int * 1_000_000)} {unit}{noun_tail}"
        if suffix == "B":
            return f"{_large_num_to_words(raw_int * 1_000_000_000)} {unit}{noun_tail}"
        return f"{_large_num_to_words(raw_int)} {unit}{noun_tail}"

    out = re.sub(
        r"\$(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?\s*([KkMmBb])?(\s+(?:rule|bill|fine|fee|limit|cap|reward|bounty|check|note|bet|order|tab|deposit|charge|transfer)\b)?(?=\s|$|[.,!?;:])",
        _fmt_currency,
        out,
        flags=re.IGNORECASE,
    )

    # "#4419" -> "number forty-four nineteen", "#4409" -> "number forty-four oh nine", "#19" -> "number nineteen"
    def _fmt_hash(m: re.Match[str]) -> str:
        digits = m.group(1)
        if len(digits) == 4:
            hi, lo = int(digits[:2]), int(digits[2:])
            hi_w = f"oh {_int_to_words(hi)}" if digits[0] == "0" and hi < 10 else _int_to_words(hi)
            lo_w = f"oh {_int_to_words(lo)}" if digits[2] == "0" and lo < 10 else _int_to_words(lo)
            return f"number {hi_w} {lo_w}"
        val = int(digits)
        return f"number {_large_num_to_words(val)}"

    out = re.sub(r"#(\d{1,6})\b", _fmt_hash, out)
    # "3.2-meter" -> "3 point 2 meter"
    out = re.sub(r"(\d+)\.(\d+)-([A-Za-z]+)", r"\1 point \2 \3", out)
    out = re.sub(r"\b(\d+)\.(\d+)\b", r"\1 point \2", out)
    # "B2" / "C14" alphanumeric sector codes -> "B 2"
    out = re.sub(r"\b([A-Za-z])(\d{1,2})\b", r"\1 \2", out)
    return re.sub(r"\s+", " ", out).strip()


def _fnv1a_32_hex(text: str, seed: int) -> str:
    h = seed & 0xFFFFFFFF
    raw = text.encode("utf-16-le")
    for i in range(0, len(raw), 2):
        h ^= raw[i] | (raw[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def compute_audio_mix_sig(beats: List[Dict[str, Any]], recap_line: str = "") -> str:
    """Deterministic digest matching JS dual FNV-1a 32-bit hex (16 chars)."""
    parts = [str(recap_line or "").strip()]
    for b in beats or []:
        hl = ",".join(str(x).strip().upper() for x in (b.get("highlightWords") or []))
        pause = 90 if b.get("pauseAfterMs") is None else b.get("pauseAfterMs")
        parts.append(
            f"{b.get('id') or ''}|{b.get('voice') or ''}|{b.get('speakerCastId') or ''}|"
            f"{b.get('narration') or ''}|{hl}|{b.get('sfxTrigger') or ''}|{b.get('roomTone') or ''}|{pause}"
        )
    payload = "\n".join(parts)
    return _fnv1a_32_hex(payload, 0x811C9DC5) + _fnv1a_32_hex("salt:" + payload, 0x9E3779B9)


def _apply_pronunciation(text: str, pmap: Optional[Dict[str, str]]) -> str:
    """Substitute custom phonetics and speech normalization for TTS without mutating display captions."""
    out = text
    if pmap:
        for term in sorted(pmap.keys(), key=lambda s: len(str(s)), reverse=True):
            repl = str(pmap.get(term) or "").strip()
            src = str(term or "").strip()
            if not src or not repl:
                continue
            pattern = re.compile(rf"(?i)(?<!\w){re.escape(src)}(?!\w)")
            out = pattern.sub(repl, out)
    return _normalize_tts_speech(out)


def _trim_wav_silence_ffmpeg(src_wav: str, dst_wav: str, threshold_db: float = -42.0) -> float:
    """Run exact FFmpeg leading+trailing silenceremove and return exact leading seconds trimmed for timestamp sync."""
    lead_removed_sec = 0.0
    try:
        samples, sr = dsp.read_wav(src_wav)
        mono = samples[0] if samples.ndim == 2 else samples
        thresh = dsp.dbg(threshold_db)
        idx_hits = np.flatnonzero(np.abs(mono) > thresh)
        if len(idx_hits) > 0:
            first_sec = float(idx_hits[0]) / float(sr)
            lead_removed_sec = max(0.0, first_sec - 0.02)
    except Exception:
        lead_removed_sec = 0.0

    af = "silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse,silenceremove=start_periods=1:start_silence=0.02:start_threshold=-42dB,areverse"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", src_wav, "-af", af, "-ar", str(dsp.SR), "-ac", "1", "-c:a", "pcm_s24le", dst_wav],
        check=True,
    )
    return lead_removed_sec


def _synth_cached_beat_wav(
    spoken_text: str,
    voice_key: str,
    voice_engine: str,
    expression: str = "suspicious",
    mood: str = "cold_cyan",
) -> Tuple[str, List[Dict[str, Any]], str, bool]:
    """Synthesize or retrieve SHA-256 cached trimmed 24-bit WAV + shifted word boundaries for one beat."""
    os.makedirs(TTS_CACHE_DIR, exist_ok=True)
    style_key = f"|{expression}|{mood}" if voice_engine == "gemini" else ""
    sig = hashlib.sha256(f"v3_trim|{voice_engine}|{voice_key}{style_key}|{spoken_text}".encode("utf-8")).hexdigest()[:24]
    cache_wav = os.path.join(TTS_CACHE_DIR, f"{sig}.wav")
    cache_bounds = os.path.join(TTS_CACHE_DIR, f"{sig}.bounds.json")

    if os.path.isfile(cache_wav) and os.path.isfile(cache_bounds):
        try:
            with open(cache_bounds, "r", encoding="utf-8") as f:
                bounds = json.load(f)
            return cache_wav, bounds, voice_engine, True
        except Exception:
            pass

    pre_wav = os.path.join(TTS_CACHE_DIR, f"{sig}_{uuid.uuid4().hex[:6]}.pre.wav")
    tmp_wav = os.path.join(TTS_CACHE_DIR, f"{sig}_{uuid.uuid4().hex[:6]}.tmp.wav")
    raw_bounds: List[Dict[str, Any]] = []
    engine_used = voice_engine

    gemini_ok = False
    if voice_engine == "gemini":
        gemini_ok = _gemini_tts_beat(spoken_text, voice_key, pre_wav, expression=expression, mood=mood)
        if gemini_ok:
            lead_shift = _trim_wav_silence_ffmpeg(pre_wav, tmp_wav)
            _, raw_bounds, _ = transcribe_with_groq_whisper(tmp_wav)
            lead_shift = 0.0  # Whisper already runs directly on trimmed WAV
        else:
            engine_used = "edge_fallback"

    if not gemini_ok:
        tmp_mp3 = pre_wav + ".mp3"
        raw_bounds = asyncio.run(_edge_tts_beat(spoken_text, voice_key, tmp_mp3))
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", tmp_mp3, "-ar", str(dsp.SR), "-ac", "1", "-c:a", "pcm_s24le", pre_wav],
            check=True,
        )
        lead_shift = _trim_wav_silence_ffmpeg(pre_wav, tmp_wav)
        if lead_shift > 0.0 and raw_bounds:
            for wb in raw_bounds:
                ns_s = max(0.0, float(wb.get("startSec", 0.0)) - lead_shift)
                ns_e = max(ns_s + 0.05, float(wb.get("endSec", 0.0)) - lead_shift)
                wb["startSec"] = ns_s
                wb["endSec"] = ns_e
        try:
            os.remove(tmp_mp3)
        except OSError:
            pass

    try:
        os.remove(pre_wav)
    except OSError:
        pass

    os.replace(tmp_wav, cache_wav)
    tmp_b = cache_bounds + f".{uuid.uuid4().hex[:6]}.tmp"
    with open(tmp_b, "w", encoding="utf-8") as f:
        json.dump(raw_bounds, f)
    os.replace(tmp_b, cache_bounds)
    return cache_wav, raw_bounds, engine_used, False


def synthesize_beat_preview(
    text: str,
    voice_key: str = "andrew",
    voice_engine: str = "edge",
    pronunciation_map: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """Synthesize or retrieve a <1s cached single-beat audition WAV for immediate playback."""
    ensure_dirs()
    os.makedirs(PREVIEW_AUDIO_DIR, exist_ok=True)
    clean_text = (text or "").strip() or "No signal recorded."
    spoken = _apply_pronunciation(clean_text, pronunciation_map)
    wav_path, _, engine_used, hit = _synth_cached_beat_wav(spoken, voice_key, voice_engine)
    sig = os.path.splitext(os.path.basename(wav_path))[0]
    pub_wav = os.path.join(PREVIEW_AUDIO_DIR, f"{sig}.wav")
    if not os.path.isfile(pub_wav):
        shutil.copy2(wav_path, pub_wav)
    dur = _ffprobe_dur(pub_wav)
    return {
        "audioUrl": f"/audio/previews/{sig}.wav",
        "durationSec": round(dur, 2),
        "cached": hit,
        "voiceEngineUsed": engine_used,
    }
from .jobs import human_model_name
from .llm_client import transcribe_with_groq_whisper
from .vault import find_account_series, load_vault, resolve_prev_climax_still, save_active_draft

if DIRECTOR_DIR not in sys.path:
    sys.path.insert(0, DIRECTOR_DIR)
import dsp  # type: ignore
import instruments as I  # type: ignore
import sound_master as dir_sm  # type: ignore

EDGE_VOICE_MAP = {
    "andrew": ("en-US-AndrewNeural", "+10%", "-4Hz"),
    "christopher": ("en-US-ChristopherNeural", "+8%", "-5Hz"),
    "ava": ("en-US-AvaNeural", "+9%", "-3Hz"),
    "brian": ("en-US-BrianMultilingualNeural", "+9%", "-4Hz"),
    "gemini_charon": ("en-US-AndrewNeural", "+10%", "-5Hz"),
    "gemini_aoede": ("en-US-AvaNeural", "+9%", "-3Hz"),
    "gemini_orus": ("en-US-ChristopherNeural", "+8%", "-5Hz"),
}

GEMINI_SPEAKER_MAP = {
    "gemini_charon": "Charon",
    "gemini_aoede": "Aoede",
    "gemini_orus": "Orus",
    "andrew": "Charon",
    "christopher": "Orus",
    "ava": "Aoede",
    "brian": "Fenrir",
}


def _ffprobe_dur(wav_path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            wav_path,
        ],
        text=True,
    ).strip()
    return max(0.25, float(out or 0.5))


async def _edge_tts_beat(text: str, voice_key: str, out_mp3: str) -> List[Dict[str, Any]]:
    voice_name, rate, pitch = EDGE_VOICE_MAP.get(voice_key, EDGE_VOICE_MAP["andrew"])
    comm = edge_tts.Communicate(text, voice_name, rate=rate, pitch=pitch, boundary="WordBoundary")
    words_raw: List[Dict[str, Any]] = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 10_000_000.0
                d = chunk["duration"] / 10_000_000.0
                words_raw.append({"text": chunk["text"], "startSec": s, "endSec": s + max(0.06, d)})
    return words_raw


def _gemini_tts_beat(
    text: str,
    voice_key: str,
    out_raw_pcm_or_wav: str,
    expression: str = "suspicious",
    mood: str = "cold_cyan",
) -> bool:
    """Synthesize a single beat via Gemini 3.8 Interactions (speech_metadata.style) or 2.5 TTS."""
    env = load_env()
    api_key = env.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return False
    speaker = GEMINI_SPEAKER_MAP.get(voice_key, "Charon")
    clean_text = re.sub(r"\[[^\]]{1,60}\]|\([^)]{1,60}\)", "", text or "").strip()
    verbatim = clean_text or text
    style_hint = (
        "Deep, gravelly intense late-night thriller storytelling with urgent dramatic tension"
        if "crimson" in str(mood).lower()
        else "Deep, commanding hushed thriller storyteller voice, low resonant tone, taut gripping suspense"
    )
    import base64

    audio_bytes = b""
    mime = ""
    # 1. Try Gemini 3.8 Interactions API with silent speech_metadata.style control
    for tts_model in ("gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"):
        try:
            inter_payload = {
                "model": tts_model,
                "input": [
                    {
                        "type": "user_input",
                        "content": [
                            {
                                "type": "text",
                                "text": verbatim,
                                "annotations": [{"type": "speech_metadata", "style": style_hint}],
                            }
                        ],
                    }
                ],
                "response_format": {"type": "audio"},
                "generation_config": {"speech_config": [{"voice": speaker}]},
            }
            cand = requests.post(
                "https://generativelanguage.googleapis.com/v1beta/interactions",
                headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                json=inter_payload,
                timeout=60,
            )
            if cand.status_code == 200:
                idata = cand.json()
                b64 = (idata.get("output_audio") or {}).get("data")
                if not b64:
                    for step in idata.get("steps") or []:
                        if step.get("type") == "model_output":
                            for c in step.get("content") or []:
                                if c.get("type") == "audio" and c.get("data"):
                                    b64 = c["data"]
                                    mime = c.get("mime_type", "audio/wav")
                if b64:
                    audio_bytes = base64.b64decode(b64)
                    mime = mime or "audio/wav"
                    break
        except Exception:
            pass

    # 2. Fallback to generateContent (strictly verbatim text — never spoken stage directions)
    if not audio_bytes:
        payload = {
            "contents": [{"parts": [{"text": verbatim}]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": speaker}}},
            },
        }
        try:
            resp = None
            for tts_model in ("gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts", "gemini-2.5-flash-preview-tts"):
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{tts_model}:generateContent"
                cand = requests.post(url, params={"key": api_key}, json=payload, timeout=60)
                if cand.status_code == 200:
                    resp = cand
                    break
            if resp is None or resp.status_code != 200:
                return False
            data = resp.json()
            part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
            audio_bytes = base64.b64decode(part["data"])
            mime = part.get("mimeType", "")
        except Exception:
            return False

    try:
        raw_path = out_raw_pcm_or_wav + ".raw"
        with open(raw_path, "wb") as f:
            f.write(audio_bytes)
        if ("L16" in mime or "pcm" in mime.lower()) and audio_bytes[:4] != b"RIFF":
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw_path,
                 "-ar", str(dsp.SR), "-ac", "1", "-c:a", "pcm_s24le", out_raw_pcm_or_wav],
                check=True,
            )
        else:
            subprocess.run(
                ["ffmpeg", "-y", "-v", "error", "-i", raw_path, "-ar", str(dsp.SR), "-ac", "1", "-c:a", "pcm_s24le", out_raw_pcm_or_wav],
                check=True,
            )
        return os.path.isfile(out_raw_pcm_or_wav)
    except Exception:
        return False


CAPTION_STOPWORDS = {
    "A", "AN", "AND", "AT", "BY", "FOR", "FROM", "IN", "INTO",
    "IS", "IT", "OF", "ON", "OR", "THE", "TO", "WAS", "WITH",
}


def _norm_tok(tok: str) -> str:
    return re.sub(r"^[^\w]+|[^\w]+$", "", tok).upper()


def _apply_phrase_and_word_highlights(aligned: List[Dict[str, Any]], raw_highlights: List[str]) -> None:
    """Highlight BOTH single keywords (excluding stopwords) AND contiguous multi-word phrases."""
    single_targets: set[str] = set()
    phrase_targets: List[List[str]] = []
    for raw_h in raw_highlights:
        cleaned_phrase = [_norm_tok(p) for p in str(raw_h).split() if _norm_tok(p)]
        if len(cleaned_phrase) >= 2:
            phrase_targets.append(cleaned_phrase)
        elif len(cleaned_phrase) == 1:
            w = cleaned_phrase[0]
            if w not in CAPTION_STOPWORDS:
                single_targets.add(w)

    tok_norms = [_norm_tok(item["text"]) for item in aligned]
    n = len(aligned)
    for i in range(n):
        if tok_norms[i] and tok_norms[i] in single_targets:
            aligned[i]["isHighlight"] = True
        for ph in phrase_targets:
            k = len(ph)
            if i + k <= n and tok_norms[i : i + k] == ph:
                for j in range(i, i + k):
                    aligned[j]["isHighlight"] = True


def _align_beat_tokens(
    narration: str,
    raw_bounds: List[Dict[str, Any]],
    beat_dur: float,
    t_offset: float,
    beat_id: str,
    hl_items: List[str],
    fps: int = 30,
) -> List[Dict[str, Any]]:
    gt_tokens = [tok.strip() for tok in narration.split() if tok.strip()]
    if not gt_tokens:
        return []

    aligned: List[Dict[str, Any]] = []
    if raw_bounds:
        t0 = raw_bounds[0]["startSec"]
        t1 = max(t0 + 0.35, raw_bounds[-1]["endSec"])
        span = t1 - t0
        tot_chars = max(1, sum(len(t) for t in gt_tokens))
        cur_local = t0
        ptr = 0
        for tok in gt_tokens:
            wd = span * (len(tok) / tot_chars)
            s_loc, e_loc = cur_local, cur_local + wd
            clean_low = re.sub(r"[^\w]", "", tok).lower()
            if clean_low:
                for look_i in range(ptr, min(len(raw_bounds), ptr + 4)):
                    aw_clean = re.sub(r"[^\w]", "", raw_bounds[look_i]["text"]).lower()
                    if aw_clean == clean_low or (len(clean_low) >= 3 and clean_low in aw_clean):
                        s_loc = raw_bounds[look_i]["startSec"]
                        e_loc = max(s_loc + 0.08, raw_bounds[look_i]["endSec"])
                        ptr = look_i + 1
                        break
            s_glob = t_offset + s_loc
            e_glob = max(s_glob + 0.07, t_offset + e_loc)
            s_f = int(round(s_glob * fps))
            e_f = max(s_f + 2, int(round(e_glob * fps)))
            aligned.append({
                "text": tok,
                "startSec": round(s_glob, 3),
                "endSec": round(e_glob, 3),
                "startFrame": s_f,
                "endFrame": e_f,
                "beatId": beat_id,
                "isHighlight": False,
            })
            cur_local = max(cur_local + wd, e_loc)
    else:
        usable = max(0.3, beat_dur - 0.1)
        tot_chars = max(1, sum(len(t) for t in gt_tokens))
        cur_loc = 0.04
        for tok in gt_tokens:
            wd = usable * (len(tok) / tot_chars)
            s_glob = t_offset + cur_loc
            e_glob = s_glob + wd
            s_f = int(round(s_glob * fps))
            e_f = max(s_f + 2, int(round(e_glob * fps)))
            aligned.append({
                "text": tok,
                "startSec": round(s_glob, 3),
                "endSec": round(e_glob, 3),
                "startFrame": s_f,
                "endFrame": e_f,
                "beatId": beat_id,
                "isHighlight": False,
            })
            cur_loc += wd

    _apply_phrase_and_word_highlights(aligned, hl_items)

    # Strictly monotonic safety pass
    for i in range(1, len(aligned)):
        if aligned[i]["startFrame"] < aligned[i - 1]["endFrame"] - 1:
            aligned[i]["startFrame"] = max(aligned[i - 1]["startFrame"] + 1, aligned[i]["startFrame"])
            aligned[i]["endFrame"] = max(aligned[i]["startFrame"] + 2, aligned[i]["endFrame"])
    return aligned


def _synth_room_tone(tone_kind: str, dur: float, seed: int) -> np.ndarray:
    n = int(round(dur * dsp.SR))
    if n <= 0:
        return np.zeros((2, 1))
    r = dsp.rng(seed)
    t = np.arange(n) / dsp.SR
    noise = r.standard_normal(n)
    if tone_kind == "rain_night":
        bed = dsp.bp(noise, 700, 4200, 1) * 0.25 + dsp.lp(noise, 180, 1) * 0.18
    elif tone_kind == "office_ac":
        hum = 0.22 * np.sin(2 * np.pi * 60.0 * t) + 0.12 * np.sin(2 * np.pi * 120.0 * t)
        bed = dsp.bp(noise, 180, 950, 1) * 0.22 + hum
    elif tone_kind == "void_pulse":
        pulse = 0.24 * np.sin(2 * np.pi * 42.0 * t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.45 * t))
        bed = dsp.lp(noise, 260, 1) * 0.18 + pulse
    else:  # subway_hum
        hum = 0.28 * np.sin(2 * np.pi * 54.0 * t) + 0.16 * np.sin(2 * np.pi * 108.0 * t)
        bed = dsp.lp(noise, 320, 1) * 0.25 + hum

    # Subtle stereo space & soft stitch fades
    st_bed = dsp.st(bed)
    ir = dsp.make_ir(0.36, seed=seed + 31, hf=1.4, density_lp=3800)
    wet = dsp.convolve_st(st_bed, ir)
    st_bed = st_bed * 0.90 + wet[:, : st_bed.shape[1]] * 0.10
    fade = min(int(0.08 * dsp.SR), st_bed.shape[1] // 4)
    if fade > 0:
        st_bed[:, :fade] *= np.linspace(0.0, 1.0, fade)
        st_bed[:, -fade:] *= np.linspace(1.0, 0.0, fade)
    return st_bed * 0.17


SFX_BANK_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sfx_bank")
REAL_SFX_DIR = os.path.join(SFX_BANK_DIR, "real")


def _log_sfx_inventory() -> None:
    os.makedirs(REAL_SFX_DIR, exist_ok=True)
    known = (
        "shutter", "sub_drop", "radar_ping", "alert_chime", "paper_flip",
        "footstep", "imessage_pop", "stamp_thud", "whoosh_cut", "cctv_static",
    )
    real_n = sum(1 for k in known if os.path.isfile(os.path.join(REAL_SFX_DIR, f"{k}.wav")))
    synth_n = sum(1 for k in known if os.path.isfile(os.path.join(SFX_BANK_DIR, f"{k}.wav")))
    print(f"[SFX Bank] Loaded {real_n} real CC0 / {synth_n} synthesized fallback SFX triggers")


def _synth_sfx_clip(trigger: str, seed: int) -> np.ndarray | None:
    if not trigger or trigger == "none":
        return None
    slug = re.sub(r"[^a-zA-Z0-9_-]", "", trigger)
    real_candidate = os.path.join(REAL_SFX_DIR, f"{slug}.wav")
    synth_candidate = os.path.join(SFX_BANK_DIR, f"{slug}.wav")
    wav_candidate = real_candidate if os.path.isfile(real_candidate) else synth_candidate
    if os.path.isfile(wav_candidate):
        try:
            clip, src_sr = dsp.read_wav(wav_candidate)
            if src_sr != dsp.SR and clip.shape[-1] > 0:
                import math
                from scipy import signal as sp_sig
                g = math.gcd(int(src_sr), int(dsp.SR))
                clip = sp_sig.resample_poly(clip, int(dsp.SR) // g, int(src_sr) // g, axis=-1)
            return dsp.st(clip)
        except Exception:
            pass
    if trigger == "shutter":
        t = dsp.tt(0.14)
        s = dsp.bp(dsp.rng(seed).standard_normal(len(t)), 1400, 5200, 1) * np.exp(-t / 0.015) * 0.72
        return dsp.pan(s, 0.0)
    if trigger == "sub_drop":
        return dsp.pan(I.timpani(46, vel=0.75, r=dsp.rng(seed), dur=0.9) * 0.72, 0.0)
    if trigger == "radar_ping":
        t = dsp.tt(0.45)
        s = np.sin(2 * np.pi * 1320.0 * t) * np.exp(-t / 0.12) * 0.45
        return dsp.pan(s, 0.15)
    if trigger == "alert_chime":
        t = dsp.tt(0.42)
        s = (np.sin(2 * np.pi * 880.0 * t) + 0.6 * np.sin(2 * np.pi * 1318.5 * t)) * np.exp(-t / 0.13) * 0.42
        return dsp.pan(s, -0.1)
    if trigger == "paper_flip":
        t = dsp.tt(0.18)
        s = dsp.bp(dsp.rng(seed).standard_normal(len(t)), 1800, 6200, 1) * np.exp(-t / 0.04) * 0.55
        return dsp.pan(s, 0.18)
    if trigger == "footstep":
        t = dsp.tt(0.12)
        s = dsp.lp(dsp.rng(seed).standard_normal(len(t)), 420, 1) * np.exp(-t / 0.028) * 0.65
        return dsp.pan(s, 0.0)
    if trigger == "stamp_thud":
        t = dsp.tt(0.24)
        s = I.timpani(62, vel=0.72, r=dsp.rng(seed), dur=0.24) * 0.8 + dsp.lp(dsp.rng(seed + 1).standard_normal(len(t)), 620, 1) * np.exp(-t / 0.02) * 0.35
        return dsp.pan(s, 0.0)
    if trigger == "imessage_pop":
        t = dsp.tt(0.16)
        s = (np.sin(2 * np.pi * 1046.5 * t) * np.exp(-t / 0.045) + 0.45 * np.sin(2 * np.pi * 1567.98 * t) * np.exp(-t / 0.035)) * 0.52
        return dsp.pan(s, 0.12)
    if trigger == "whoosh_cut":
        t = dsp.tt(0.24)
        nz = dsp.bp(dsp.rng(seed).standard_normal(len(t)), 280, 2600, 1) * (np.sin(np.pi * t / 0.24) ** 1.6) * 0.42
        return dsp.pan(nz, 0.0)
    if trigger == "cctv_static":
        t = dsp.tt(0.22)
        nz = dsp.bp(dsp.rng(seed).standard_normal(len(t)), 1400, 6200, 1) * np.exp(-t / 0.07) * 0.48
        return dsp.pan(nz, -0.08)
    return None


def build_episode_audio(
    account_id: str,
    series_id: str,
    voice_engine: str = "edge",  # "edge" (free) | "gemini" (pro)
    on_progress: Optional[Callable[..., None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
) -> Dict[str, Any]:
    """Synthesize multi-voice beats, spatial room tones, SFX & LUFS mix for the activeDraft."""
    def _emit(stage: str, pct: int, text: str, mkey: Optional[str] = None, mval: Optional[str] = None) -> None:
        if on_progress:
            on_progress(stage=stage, pct=pct, text=text, model_key=mkey, model_val=mval)

    ensure_dirs()
    vault = load_vault()
    acc, ser = find_account_series(vault, account_id, series_id)
    draft = copy.deepcopy(ser.get("activeDraft") or {})
    beats = draft.get("beats") or []
    if not beats:
        raise ValueError("Active draft has no beats to synthesize")

    ep_id = draft.get("episodeId") or f"{series_id}_ep"
    job_work = os.path.join(WORK_DIR, f"aud_{ep_id}_{uuid.uuid4().hex[:6]}")
    os.makedirs(job_work, exist_ok=True)

    fps = 30
    ep_num = int(draft.get("episodeNumber", 1))
    raw_recap = (draft.get("recapLine") or "").strip()
    # Skip automatic Part 2+ boilerplate recaps at Frame 0 so every Short opens on a scroll-stopping hook immediately
    recap_words_trim = ""
    if ep_num >= 2 and raw_recap and not raw_recap.upper().startswith("PREVIOUSLY"):
        recap_words_trim = " ".join(raw_recap.split()[:9])
    lead_silence = 0.03
    t_cursor = lead_silence
    beat_audio_segments: List[Tuple[float, np.ndarray, Dict[str, Any]]] = []
    all_words: List[Dict[str, Any]] = []
    shots: List[Dict[str, Any]] = []
    used_engine = voice_engine

    cast_dict = ser.get("cast", {})
    pmap = ser.get("pronunciationMap") or {}

    # Prepare per-beat synthesis tasks (+ optional explicit user-authored recap)
    beat_tasks: List[Tuple[int, str, str, str, str, str]] = []
    if recap_words_trim:
        lead_actor_id = (beats[0].get("speakerCastId") if beats else "") or next(iter(cast_dict.keys()), "")
        recap_voice = cast_dict.get(lead_actor_id, {}).get("voice") or acc.get("defaultVoice", "andrew")
        beat_tasks.append((-1, recap_words_trim, _apply_pronunciation(recap_words_trim, pmap), recap_voice, "suspicious", "cold_cyan"))
    for idx, b in enumerate(beats):
        narration = (b.get("narration") or "").strip() or "No signal recorded."
        spoken = _apply_pronunciation(narration, pmap)
        spk_id = b.get("speakerCastId", "")
        v_key = b.get("voice") or cast_dict.get(spk_id, {}).get("voice") or acc.get("defaultVoice", "andrew")
        b_expr = b.get("expression") or "suspicious"
        b_mood = b.get("mood") or "cold_cyan"
        beat_tasks.append((idx, narration, spoken, v_key, b_expr, b_mood))

    _emit("Voice Synthesis", 16, f"Synthesizing {len(beat_tasks)} voice segment(s) (trimmed SHA-256 cache + x4 parallel)...", "voice", used_engine)
    synth_results: Dict[int, Tuple[str, List[Dict[str, Any]], str, bool]] = {}

    def _run_one(item: Tuple[int, str, str, str, str, str]):
        b_idx, _narr, spoken, v_k, b_expr, b_mood = item
        if should_cancel and should_cancel():
            raise InterruptedError("Audio synthesis cancelled")
        return b_idx, _synth_cached_beat_wav(spoken, v_k, voice_engine, expression=b_expr, mood=b_mood)

    with ThreadPoolExecutor(max_workers=min(4, max(1, len(beat_tasks)))) as pool:
        for done_n, (b_idx, res_tuple) in enumerate(pool.map(_run_one, beat_tasks), start=1):
            if should_cancel and should_cancel():
                raise InterruptedError("Audio synthesis cancelled")
            synth_results[b_idx] = res_tuple
            if res_tuple[2] == "edge_fallback":
                used_engine = "edge_fallback"
            pct = 18 + int(50 * (done_n / max(1, len(beat_tasks))))
            hit_lbl = "cached" if res_tuple[3] else "synth"
            _emit("Voice Synthesis", pct, f"Voice {done_n}/{len(beat_tasks)} ready ({hit_lbl})...", "voice", used_engine)

    cold_open_end_frame = 0
    recap_segments: List[Tuple[float, np.ndarray, str]] = []
    if -1 in synth_results and recap_words_trim:
        r_wav, r_bounds, _, _ = synth_results[-1]
        r_dur = min(2.1, _ffprobe_dur(r_wav))
        r_mono, _ = dsp.read_wav(r_wav)
        r_st = dsp.norm_to(dsp.peq(dsp.peq(dsp.hp(dsp.st(r_mono), 85, 2), 220, -1.5, 1.0), 3400, 1.8, 0.9), -15.2, mode="integrated")
        max_samples = int(round(2.1 * dsp.SR))
        if r_st.shape[-1] > max_samples:
            r_st = r_st[:, :max_samples]
        r_words = _align_beat_tokens(recap_words_trim, r_bounds, r_dur, 0.04, "recap", ["PREVIOUSLY"], fps=fps)
        all_words.extend(r_words)
        recap_segments.append((0.04, r_st, "whoosh_cut"))
        t_cursor = 0.04 + r_dur + 0.09
        cold_open_end_frame = int(round(t_cursor * fps))

    task_map = {t[0]: t for t in beat_tasks}
    for idx, b in enumerate(beats):
        narration = task_map[idx][1]
        v_key = task_map[idx][3]
        beat_wav, raw_bounds, _, _ = synth_results[idx]

        dur = _ffprobe_dur(beat_wav)
        v_mono, _ = dsp.read_wav(beat_wav)
        v_st = dsp.st(v_mono)
        v_st = dsp.hp(v_st, 85, 2)
        v_st = dsp.peq(v_st, 220, -1.5, 1.0)
        v_st = dsp.peq(v_st, 3400, 1.8, 0.9)
        v_st = dsp.norm_to(v_st, -14.5, mode="integrated")

        start_sec = 0.0 if (idx == 0 and cold_open_end_frame == 0) else max(0.0, t_cursor - 0.025)
        hl_list = [str(w).strip() for w in (b.get("highlightWords") or []) if str(w).strip()]
        b_words = _align_beat_tokens(narration, raw_bounds, dur, t_cursor, b["id"], hl_list, fps=fps)
        all_words.extend(b_words)

        is_pre_climax_twist = len(beats) >= 3 and idx == len(beats) - 2
        raw_pause = 90 if b.get("pauseAfterMs") is None else float(b["pauseAfterMs"])
        if is_pre_climax_twist:
            pause_sec = max(0.20, min(0.26, raw_pause / 1000.0))
        else:
            pause_sec = max(0.06, min(0.14, raw_pause / 1000.0))
        end_sec = t_cursor + dur + pause_sec
        start_f = 0 if idx == 0 else int(round(start_sec * fps))
        end_f = max(start_f + 24, int(round(end_sec * fps)))

        ins = b.get("storyInsert") if isinstance(b.get("storyInsert"), dict) else None
        ins_kind = (ins or {}).get("kind", "none")
        auto_sfx = (
            "imessage_pop" if ins_kind == "sms_thread"
            else "cctv_static" if ins_kind == "cctv_feed"
            else "stamp_thud" if ins_kind == "dossier_zoom"
            else "whoosh_cut" if ins_kind == "corkboard_link"
            else b.get("sfxTrigger", "shutter")
        )
        shots.append({
            "id": f"shot_{idx + 1}",
            "beatId": b["id"],
            "startFrame": start_f,
            "endFrame": end_f,
            "set": b["set"],
            "mood": b["mood"],
            "cameraPreset": b["cameraPreset"],
            "visualType": b.get("visualType", "scene_2d"),
            "expression": b.get("expression", "suspicious"),
            "framing": b.get("framing", "medium"),
            "editorialCard": copy.deepcopy(b.get("editorialCard")),
            "stakesHud": copy.deepcopy(b.get("stakesHud")),
            "commentCard": copy.deepcopy(b.get("commentCard")),
            "speakerCastId": b.get("speakerCastId", ""),
            "voice": v_key,
            "sfxTrigger": auto_sfx,
            "roomTone": b.get("roomTone", "subway_hum"),
            "hudLeft": b.get("hudLeft", "ARCHIVE"),
            "hudRight": b.get("hudRight", "LOG"),
            "actors": copy.deepcopy(b["actors"]),
            "telemetryPin": copy.deepcopy(b.get("telemetryPin")),
            "evidenceCard": copy.deepcopy(b.get("evidenceCard")),
            "storyInsert": copy.deepcopy(ins),
            "locationStates": copy.deepcopy((ser.get("locationStates") or {}).get(b["set"], {})),
            "screenData": copy.deepcopy(b.get("screenData")),
            "cliffhangerPoll": copy.deepcopy(b.get("cliffhangerPoll")),
            **{
                k: copy.deepcopy(b[k])
                for k in (
                    "visualMode",
                    "shotGroupId",
                    "worldBackdrop",
                    "sceneDirective",
                    "scenePrompt",
                    "sceneAssetUrl",
                    "presentCastIds",
                    "castMutations",
                    "cameraMotion",
                    "moodGrade",
                    "hudHeader",
                    "hudMutations",
                    "hudUpdates",
                    "overlayData",
                )
                if b.get(k) is not None
            },
        })
        beat_audio_segments.append((t_cursor, v_st, shots[-1]))
        t_cursor = end_sec

    # Ensure tail cushion on final shot for lingering climax readability
    total_dur = max(4.0, t_cursor + 0.55)
    total_frames = int(round(total_dur * fps))
    if shots:
        for i in range(len(shots) - 1):
            shots[i]["endFrame"] = shots[i + 1]["startFrame"]
        shots[-1]["endFrame"] = total_frames

    # Caption pages (clean 2-3 words max per page; hard flush at beatId changes so recap never bleeds into b1)
    pages: List[Dict[str, Any]] = []
    cur: List[Dict[str, Any]] = []
    for idx, w in enumerate(all_words):
        if cur and cur[-1]["beatId"] != w["beatId"]:
            ps = cur[0]["startFrame"]
            pe = max(ps + 4, cur[-1]["endFrame"] + 2)
            pages.append({"pageIndex": len(pages), "startFrame": ps, "endFrame": pe, "words": cur})
            cur = []
        cur.append(w)
        has_end = bool(re.search(r"[.,;:!?]$", w["text"])) or "..." in w["text"]
        if has_end or len(cur) >= 3 or sum(len(x["text"]) for x in cur) >= 18 or idx == len(all_words) - 1:
            ps = cur[0]["startFrame"]
            pe = max(ps + 4, cur[-1]["endFrame"] + 2)
            pages.append({"pageIndex": len(pages), "startFrame": ps, "endFrame": pe, "words": cur})
            cur = []
    if pages:
        pages[0]["startFrame"] = 0
        for i in range(len(pages) - 1):
            pages[i]["endFrame"] = pages[i + 1]["startFrame"]
        pages[-1]["endFrame"] = total_frames

    # Build stereo master beds & log real vs synth SFX bank inventory
    _log_sfx_inventory()
    sr = dsp.SR
    n_smp = int(round(total_dur * sr))
    voice_bus = np.zeros((2, n_smp))
    music_bus = np.zeros((2, n_smp))
    sfx_bus = np.zeros((2, n_smp))

    # Place cold-open recap speech & whoosh when Part 2+ has recapLine
    for r_in, r_seg, r_sfx in recap_segments:
        dsp.place(voice_bus, r_seg, r_in, 1.0)
        sfx_intro = _synth_sfx_clip(r_sfx, seed=19)
        if sfx_intro is not None:
            dsp.place(sfx_bus, sfx_intro, max(0.0, (cold_open_end_frame / float(fps)) - 0.14), 0.78)

    for idx_seg, (t_in, v_seg, sh) in enumerate(beat_audio_segments):
        dsp.place(voice_bus, v_seg, t_in, 1.0)
        sh_start_sec = sh["startFrame"] / float(fps)
        sh_dur = max(0.5, (sh["endFrame"] - sh["startFrame"]) / float(fps))
        tone_seg = _synth_room_tone(sh.get("roomTone", "subway_hum"), sh_dur + 0.1, seed=101 + int(sh["startFrame"]))
        dsp.place(music_bus, tone_seg, sh_start_sec, 0.58)

        v_type = sh.get("visualType") or "scene_2d"
        prev_v_type = (beat_audio_segments[idx_seg - 1][2].get("visualType") or "scene_2d") if idx_seg > 0 else v_type

        # Subtle -21 dB whoosh_cut 0.06s before major visual-type transitions
        if idx_seg > 0 and v_type != prev_v_type:
            cut_whoosh = _synth_sfx_clip("whoosh_cut", seed=77 + int(sh["startFrame"]))
            if cut_whoosh is not None:
                dsp.place(sfx_bus, cut_whoosh, max(0.01, sh_start_sec - 0.06), dsp.dbg(-21.0) * 3.8)

        # Frame-accurate Foley choreography synced to visual stage hit frames
        if v_type == "editorial_card":
            stamp_clip = _synth_sfx_clip("stamp_thud", seed=200 + int(sh["startFrame"]))
            if stamp_clip is not None:
                dsp.place(sfx_bus, stamp_clip, sh_start_sec + 0.36, 0.88)
        elif v_type == "phone_pov":
            pop1 = _synth_sfx_clip("imessage_pop", seed=300 + int(sh["startFrame"]))
            if pop1 is not None:
                dsp.place(sfx_bus, pop1, sh_start_sec + 0.46, 0.82)
                ins_obj = sh.get("storyInsert") or {}
                msgs_list = ins_obj.get("messages") or []
                if ins_obj.get("phoneMode") != "app_alert" and len(msgs_list) >= 2 and sh_dur > 1.3:
                    pop2 = _synth_sfx_clip("imessage_pop", seed=301 + int(sh["startFrame"]))
                    if pop2 is not None:
                        dsp.place(sfx_bus, pop2, sh_start_sec + 1.00, 0.78)
        else:
            lead_t = max(0.02, sh_start_sec - 0.066) if sh["startFrame"] > 0 else 0.02
            sfx_clip = _synth_sfx_clip(sh.get("sfxTrigger", "shutter"), seed=200 + int(sh["startFrame"]))
            if sfx_clip is not None:
                dsp.place(sfx_bus, sfx_clip, lead_t, 0.82)

        # Climax sting on final beat entry
        if len(beat_audio_segments) >= 2 and idx_seg == len(beat_audio_segments) - 1:
            clx_drop = _synth_sfx_clip("sub_drop", seed=909 + int(sh["startFrame"]))
            if clx_drop is not None:
                dsp.place(sfx_bus, clx_drop, max(0.02, t_in - 0.04), 0.78)

    # Dark suspense score driven by director/sound_master.py ("dark_thriller_pulse" default!)
    story_format = ser.get("storyFormat") or "mystery_case"
    explicit_score = draft.get("scoreStyle")
    if explicit_score in ("dark_thriller_pulse", "thriller_heist", "mystery_noir", "comedy_quirky", "epic_dramatic"):
        score_style = explicit_score
    elif story_format in ("pov_thriller", "mystery_case", "tactical_scenario", "comment_challenge"):
        score_style = "dark_thriller_pulse"
    else:
        score_style = "dark_thriller_pulse"
    score_bed = dir_sm.build_music_bed({"fps": fps, "shots": shots, "scoreStyle": score_style}, total_dur, n_smp, score_style)
    music_bus += score_bed * 0.88

    # Pre-climax sub-bass riser + 0.26s "Silence Drop" right before final beat reveal
    if len(beat_audio_segments) >= 2:
        t_climax = beat_audio_segments[-1][0]
        riser_dur = min(3.2, max(0.7, t_climax - 0.45))
        t_riser_in = max(0.15, t_climax - riser_dur - 0.28)
        nr = int(round(riser_dur * sr))
        if nr > 100:
            tr = np.arange(nr) / float(sr)
            freq_sweep = 36.0 * (2.15 ** (tr / max(0.1, riser_dur)))
            phase = 2.0 * np.pi * np.cumsum(freq_sweep) / float(sr)
            env = np.linspace(0.0, 1.0, nr) ** 2.2
            riser_wave = (np.sin(phase) * 0.42 + dsp.bp(dsp.rng(515).standard_normal(nr), 260, 1400, 1) * 0.18) * env
            dsp.place(music_bus, dsp.st(riser_wave), t_riser_in, 0.72)

    music_bus = dsp.norm_to(music_bus, -23.5, mode="integrated")
    if np.max(np.abs(sfx_bus)) > 1e-6:
        sfx_ir = dsp.make_ir(0.38, seed=992, hf=1.5, density_lp=4600)
        sfx_wet = dsp.convolve_st(sfx_bus, sfx_ir)
        sfx_bus = sfx_bus * 0.90 + sfx_wet[:, : sfx_bus.shape[1]] * 0.10
        sfx_bus = dsp.norm_to(sfx_bus, -19.0, mode="momentary")

    # Sidechain duck music cleanly under dialogue + 0.26s pre-climax Silence Drop
    mask = np.zeros(n_smp, dtype=np.float64)
    for w in all_words:
        i0, i1 = max(0, int((w["startSec"] - 0.06) * sr)), min(n_smp, int((w["endSec"] + 0.18) * sr))
        if i1 > i0:
            mask[i0:i1] = 1.0
    smooth = np.clip(ndimage.gaussian_filter1d(mask, sigma=int(0.06 * sr), mode="nearest") * 1.15, 0.0, 1.0)
    duck = 1.0 - (1.0 - dsp.dbg(-5.2)) * smooth

    if len(beat_audio_segments) >= 2:
        t_climax_speech = beat_audio_segments[-1][0]
        drop_e = max(0, int((t_climax_speech - 0.02) * sr))
        drop_s = max(0, int((t_climax_speech - 0.28) * sr))
        if drop_e > drop_s + 20:
            drop_env = np.ones(n_smp, dtype=np.float64)
            drop_env[drop_s:drop_e] = 0.03
            drop_env = np.clip(ndimage.gaussian_filter1d(drop_env, sigma=int(0.014 * sr), mode="nearest"), 0.03, 1.0)
            duck *= drop_env

    mix = voice_bus + music_bus * duck[None, :] + sfx_bus * (1.0 - 0.2 * smooth[None, :])
    mix = dir_sm.limiter_4x(mix, ceil_db=-1.2)
    _emit("Mastering Spatial Audio", 84, "Mixing room tone beds, SFX & -14.5 LUFS limiter...", "voice", used_engine)
    cur_lufs = dsp.integrated(mix)
    if np.isfinite(cur_lufs) and abs(cur_lufs - (-14.5)) > 0.4:
        mix = dir_sm.limiter_4x(mix * dsp.dbg(np.clip(-14.5 - cur_lufs, -3.0, 3.0)), ceil_db=-1.2)

    mix_filename = f"{ep_id}_{uuid.uuid4().hex[:6]}_mix.wav"
    mix_path = os.path.join(AUDIO_DIR, mix_filename)
    dsp.write_wav(mix_path, mix, bits=24)

    final_lufs = round(float(dsp.integrated(mix)), 2)

    # Compute normalized 180-bar RMS peaks for Canvas2D A1 timeline waveform display
    mono_abs = np.mean(np.abs(mix), axis=0)
    num_bars = 180
    chunk = max(1, len(mono_abs) // num_bars)
    raw_peaks = [
        float(np.sqrt(np.mean(np.square(mono_abs[i * chunk : min(len(mono_abs), (i + 1) * chunk)]))))
        for i in range(num_bars)
        if i * chunk < len(mono_abs)
    ]
    max_pk = max(1e-6, max(raw_peaks) if raw_peaks else 1.0)
    waveform_peaks = [round(max(0.04, min(1.0, p / max_pk)), 3) for p in raw_peaks]

    rel_audio = f"audio/{mix_filename}"
    ep_num_val = int(draft.get("episodeNumber", 1))
    prev_still = draft.get("prevClimaxStillUrl") or ""
    if ep_id and ep_id in str(prev_still):
        prev_still = ""
    if not prev_still:
        prev_still = resolve_prev_climax_still(ser, ep_num_val, ep_id)
    audio_sig = compute_audio_mix_sig(beats, raw_recap)
    manifest = {
        "episodeId": ep_id,
        "accountId": account_id,
        "seriesId": series_id,
        "title": draft.get("title", "UNTITLED"),
        "episodeNumber": ep_num_val,
        "endingMode": draft.get("endingMode") or "cliffhanger",
        "recapLine": draft.get("recapLine") or "",
        "prevClimaxStillUrl": prev_still,
        "hookHeadline": draft.get("hookHeadline") or "",
        "coverHeadline": draft.get("coverHeadline") or (draft.get("publishKit") or {}).get("coverHeadline") or draft.get("title", "UNTITLED"),
        "coldOpenEndFrame": cold_open_end_frame,
        "worldStyleBible": copy.deepcopy(draft.get("worldStyleBible") or ser.get("worldStyleBible")),
        "lastRenderSig": str(draft.get("lastRenderSig") or ""),
        "locationStates": copy.deepcopy(ser.get("locationStates") or {}),
        "fps": fps,
        "totalDurationSec": round(total_dur, 3),
        "totalFrames": total_frames,
        "audioMixFile": rel_audio,
        "audioMixSig": audio_sig,
        "waveformPeaks": waveform_peaks,
        "cast": copy.deepcopy(cast_dict),
        "shots": shots,
        "words": all_words,
        "captionPages": pages,
    }
    draft["prevClimaxStillUrl"] = prev_still
    draft["manifest"] = manifest
    draft["coldOpenEndFrame"] = cold_open_end_frame
    prov = draft.setdefault("modelProvenance", {})
    prov["voiceEngine"] = human_model_name(used_engine)
    prov["voiceEngineRaw"] = used_engine
    prov["masterLufs"] = final_lufs
    updated_vault = save_active_draft(account_id, series_id, draft, backup_reason=f"audio_{ep_id}")

    return {
        "vault": updated_vault,
        "manifest": manifest,
        "audioUrl": f"/{rel_audio}",
        "voiceEngineUsed": used_engine,
        "voiceEngineLabel": human_model_name(used_engine),
        "integratedLufs": final_lufs,
        "totalDurationSec": round(total_dur, 2),
        "totalFrames": total_frames,
        "summaryText": f"Audio mixed ({human_model_name(used_engine)}, {final_lufs} LUFS, {round(total_dur, 1)}s)",
    }
