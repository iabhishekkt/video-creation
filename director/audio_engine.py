#!/usr/bin/env python3
"""
audio_engine.py — Neural TTS + Silence Clamping (<140ms) + Ground-Truth Beat-Scoped Alignment.
Zero substring leaks: every beat's word timestamps are aligned strictly sequentially against
the exact script beats so beat transitions & cue triggers never mismatch common words like "to".
"""
import asyncio
import difflib
import json
import os
import re
import subprocess
import edge_tts
from dotenv import load_dotenv

load_dotenv(r"e:\Reels\.env")

DEFAULT_VOICE = "en-US-AndrewNeural"  # Warm, expressive narrative storyteller
ALT_VOICES = {
    "thriller": "en-US-ChristopherNeural",
    "story": "en-US-AndrewNeural",
    "fast": "en-US-BrianMultilingualNeural",
}


async def _edge_tts_async(text: str, out_mp3: str, voice: str, rate: str):
    comm = edge_tts.Communicate(text, voice, rate=rate)
    await comm.save(out_mp3)


def synthesize_tts(
    script_text: str,
    out_wav: str,
    voice_style: str = "story",
    rate: str = "+12%",
    use_gemini_tts: bool = False,
) -> float:
    """Synthesizes clean 48kHz mono WAV with inter-sentence pauses clamped to <=140ms."""
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    raw_audio = out_wav.replace(".wav", "_raw.mp3")

    # Optional Gemini Expressive Neural TTS path
    if use_gemini_tts:
        try:
            import base64
            import requests
            api_key = os.getenv("GEMINI_API_KEY", "").strip()
            if api_key:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key={api_key}"
                payload = {
                    "contents": [{"parts": [{"text": script_text}]}],
                    "generationConfig": {
                        "responseModalities": ["AUDIO"],
                        "speechConfig": {
                            "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": "Charon"}}
                        },
                    },
                }
                r = requests.post(url, json=payload, timeout=45)
                if r.status_code == 200:
                    data = r.json()
                    parts = data["candidates"][0]["content"]["parts"]
                    for p in parts:
                        if "inlineData" in p:
                            pcm = base64.b64decode(p["inlineData"]["data"])
                            raw_pcm = out_wav.replace(".wav", "_raw.pcm")
                            with open(raw_pcm, "wb") as f:
                                f.write(pcm)
                            subprocess.run(
                                [
                                    "ffmpeg", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw_pcm,
                                    "-af", "atempo=1.08,silenceremove=stop_periods=-1:stop_duration=0.14:stop_threshold=-42dB",
                                    "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav,
                                ],
                                check=True,
                                stdout=subprocess.DEVNULL,
                                stderr=subprocess.DEVNULL,
                            )
                            return probe_duration(out_wav)
        except Exception as exc:
            print(f"[AudioEngine] Gemini TTS fallback to Edge-TTS: {exc}")

    voice = ALT_VOICES.get(voice_style, DEFAULT_VOICE)
    asyncio.run(_edge_tts_async(script_text, raw_audio, voice, rate))
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_audio,
            "-af", "silenceremove=stop_periods=-1:stop_duration=0.14:stop_threshold=-42dB",
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return probe_duration(out_wav)


def probe_duration(wav_path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", wav_path,
        ],
        text=True,
    )
    return float(out.strip())


def transcribe_words(wav_path: str) -> list:
    """Runs fast word-level transcription via Groq whisper-large-v3-turbo (0.5s) or local faster-whisper."""
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key:
        try:
            from groq import Groq
            # Downsample mono 16k MP3 for fast <1MB upload
            tmp_mp3 = wav_path.replace(".wav", "_groq16k.mp3")
            subprocess.run(
                ["ffmpeg", "-y", "-i", wav_path, "-ar", "16000", "-ac", "1", "-b:a", "48k", tmp_mp3],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            client = Groq(api_key=groq_key)
            with open(tmp_mp3, "rb") as f:
                res = client.audio.transcriptions.create(
                    file=(os.path.basename(tmp_mp3), f.read()),
                    model="whisper-large-v3-turbo",
                    response_format="verbose_json",
                    timestamp_granularities=["word"],
                )
            words = getattr(res, "words", None) or (res.get("words") if isinstance(res, dict) else [])
            if words:
                out = []
                for w in words:
                    wd = w if isinstance(w, dict) else w.__dict__
                    txt = str(wd.get("word", "")).strip()
                    if txt:
                        out.append({
                            "word": txt,
                            "start": round(float(wd["start"]), 3),
                            "end": round(float(wd["end"]), 3),
                        })
                if out:
                    print(f"[AudioEngine] Groq whisper-large-v3-turbo aligned {len(out)} acoustic words.")
                    return out
        except Exception as exc:
            print(f"[AudioEngine] Groq ASR fallback to local faster-whisper: {exc}")

    # Local offline fallback via CTranslate2 faster-whisper
    from faster_whisper import WhisperModel
    model = WhisperModel("base", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(wav_path, word_timestamps=True)
    out = []
    for seg in segments:
        for w in seg.words or []:
            txt = w.word.strip()
            if txt:
                out.append({
                    "word": txt,
                    "start": round(float(w.start), 3),
                    "end": round(float(w.end), 3),
                })
    print(f"[AudioEngine] faster-whisper aligned {len(out)} acoustic words.")
    return out


def align_beats_to_audio(beats: list, wav_path: str, fps: int = 30) -> dict:
    """
    `beats`: list of dicts `{"beatId": str, "narration": str, "highlightWords": [...]}`.
    Preserves 100% ground-truth script tokens & maps every single token back to its exact `beatId`!
    """
    total_dur = probe_duration(wav_path)
    asr_words = transcribe_words(wav_path)

    gt_tokens = []
    gt_beat_ids = []
    gt_highlights = []
    for b in beats:
        bid = b["beatId"]
        hi_set = {re.sub(r"[^\w'-]", "", x).upper() for x in b.get("highlightWords", [])}
        for tok in b["narration"].split():
            s = tok.strip()
            if s:
                gt_tokens.append(s)
                gt_beat_ids.append(bid)
                clean_tok = re.sub(r"[^\w'-]", "", s).upper()
                gt_highlights.append(clean_tok in hi_set or bool(re.search(r"\d|\$|€|%", s)))

    norm_gt = [re.sub(r"[^\w]", "", t).lower() for t in gt_tokens]
    norm_asr = [re.sub(r"[^\w]", "", w["word"]).lower() for w in asr_words]

    matcher = difflib.SequenceMatcher(None, norm_gt, norm_asr)
    aligned = []
    last_end = 0.0

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        n_gt = i2 - i1
        if n_gt <= 0:
            continue
        if tag == "equal":
            for k in range(n_gt):
                asr_w = asr_words[j1 + k]
                ws = max(last_end, asr_w["start"])
                we = max(ws + 0.06, asr_w["end"])
                aligned.append({
                    "text": gt_tokens[i1 + k],
                    "beatId": gt_beat_ids[i1 + k],
                    "isHighlight": gt_highlights[i1 + k],
                    "startSec": round(ws, 3),
                    "endSec": round(we, 3),
                })
                last_end = we
        else:
            if j2 > j1 and j1 < len(asr_words):
                start_t = max(last_end, asr_words[j1]["start"])
                end_t = max(start_t + 0.08 * n_gt, asr_words[min(j2, len(asr_words) - 1)]["end"])
            elif j1 < len(asr_words):
                start_t = last_end
                end_t = max(start_t + 0.08 * n_gt, asr_words[j1]["start"])
            else:
                start_t = last_end
                end_t = start_t + 0.28 * n_gt

            total_chars = max(1, sum(len(gt_tokens[i1 + k]) for k in range(n_gt)))
            cur_t = start_t
            span = max(0.08 * n_gt, end_t - start_t)
            for k in range(n_gt):
                gt_w = gt_tokens[i1 + k]
                wd = span * (len(gt_w) / total_chars)
                ws = round(cur_t, 3)
                we = round(cur_t + wd, 3)
                aligned.append({
                    "text": gt_w,
                    "beatId": gt_beat_ids[i1 + k],
                    "isHighlight": gt_highlights[i1 + k],
                    "startSec": ws,
                    "endSec": we,
                })
                cur_t += wd
                last_end = we

    # Strictly enforce monotonic non-overlapping intervals & frame fields
    for i in range(len(aligned)):
        if i > 0 and aligned[i]["startSec"] < aligned[i - 1]["endSec"]:
            aligned[i]["startSec"] = aligned[i - 1]["endSec"]
        if aligned[i]["endSec"] <= aligned[i]["startSec"]:
            aligned[i]["endSec"] = round(aligned[i]["startSec"] + 0.06, 3)
        aligned[i]["startFrame"] = int(round(aligned[i]["startSec"] * fps))
        aligned[i]["endFrame"] = max(aligned[i]["startFrame"] + 2, int(round(aligned[i]["endSec"] * fps)))

    # Group into snappy 1-to-3 word viral caption bursts (break at punctuation or length)
    pages = []
    cur = []
    for idx, w in enumerate(aligned):
        cur.append(w)
        has_end = bool(re.search(r"[.!?,;:]$", w["text"]))
        cur_chars = sum(len(x["text"]) for x in cur)
        if has_end or len(cur) >= 3 or cur_chars >= 18 or idx == len(aligned) - 1:
            p_start = cur[0]["startFrame"]
            p_end = max(p_start + 3, cur[-1]["endFrame"] + 2)
            pages.append({
                "pageIndex": len(pages),
                "startFrame": p_start,
                "endFrame": p_end,
                "words": cur,
            })
            cur = []

    for i in range(len(pages) - 1):
        pages[i]["endFrame"] = pages[i + 1]["startFrame"]
    total_frames = int(round((total_dur + 0.35) * fps))
    if pages:
        pages[-1]["endFrame"] = total_frames

    # Exact beat ranges directly from word tokens (NO fragile React string searches!)
    beat_ranges = {}
    for b in beats:
        bid = b["beatId"]
        bwords = [w for w in aligned if w["beatId"] == bid]
        if bwords:
            beat_ranges[bid] = {
                "startSec": bwords[0]["startSec"],
                "endSec": bwords[-1]["endSec"],
                "startFrame": bwords[0]["startFrame"],
                "endFrame": bwords[-1]["endFrame"],
                "words": bwords,
            }

    return {
        "totalDurationSec": round(total_dur, 3),
        "totalFrames": total_frames,
        "words": aligned,
        "captionPages": pages,
        "beatRanges": beat_ranges,
    }
