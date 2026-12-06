#!/usr/bin/env python3
"""
viral_director/audio_engine.py — Multi-Voice Gemini 2.5 Neural Acting + Forced Alignment.
Supports per-beat voice casting (`narrator`: Charon, `sam`: Fenrir, `mia`: Aoede, `system`: Orus)
using `gemini-2.5-flash-preview-tts` with Edge-TTS fallback and Groq Whisper word-level timing lock.
"""
import asyncio
import base64
import difflib
import os
import re
import subprocess
import edge_tts
import requests
from dotenv import load_dotenv

VDIR = os.path.dirname(os.path.abspath(__file__))
REELS_ROOT = os.path.dirname(VDIR)
load_dotenv(os.path.join(REELS_ROOT, ".env"))

EDGE_VOICES = {
    "story": "en-US-AndrewNeural",
    "narrator": "en-US-AndrewNeural",
    "deadpan": "en-US-ChristopherNeural",
    "system": "en-US-ChristopherNeural",
    "punchy": "en-US-BrianMultilingualNeural",
    "sam": "en-US-BrianMultilingualNeural",
    "friend": "en-US-BrianMultilingualNeural",
    "mia": "en-US-AvaNeural",
    "partner": "en-US-AvaNeural",
}

GEMINI_VOICES = {
    "story": "Charon",
    "narrator": "Charon",
    "deadpan": "Orus",
    "system": "Orus",
    "punchy": "Fenrir",
    "sam": "Fenrir",
    "friend": "Fenrir",
    "mia": "Aoede",
    "partner": "Aoede",
}


async def _edge_tts_async(text: str, out_mp3: str, voice: str, rate: str):
    comm = edge_tts.Communicate(text, voice, rate=rate)
    await comm.save(out_mp3)


def probe_duration(wav_path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", wav_path,
        ],
        text=True,
    )
    return float(out.strip())


def _synthesize_gemini_tts(script_text: str, out_wav: str, voice_style: str) -> bool:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return False
    voice_name = GEMINI_VOICES.get(voice_style, "Charon")
    if voice_style in ("sam", "dex", "friend", "punchy"):
        act_dir = "Read fast and nervously like a best friend caught on camera trying to defend himself urgently on a concrete stairwell. Brisk, tense, realistic, no extra words:\n\n"
    elif voice_style in ("mia", "zoey", "partner"):
        act_dir = "Read urgently and tensely like a rattled girlfriend sending an immediate pleading voice message. Crisp, emotional, fast, no extra words:\n\n"
    elif voice_style in ("system", "deadpan"):
        act_dir = "Read crisply with tense, cold stadium/broadcast authority. No extra words:\n\n"
    else:
        act_dir = (
            "Read this short-form thriller story briskly and dramatically like a top viral storyteller — crisp intensity, "
            "tight dramatic beats, zero slow dragging. Do not add or change any words:\n\n"
        )
    prompt = act_dir + script_text
    for mdl in ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview"]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{mdl}:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {
                    "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}
                },
            },
        }
        try:
            r = requests.post(url, json=payload, timeout=75)
            if r.status_code == 200:
                parts = r.json()["candidates"][0]["content"]["parts"]
                for pt in parts:
                    if "inlineData" in pt:
                        pcm = base64.b64decode(pt["inlineData"]["data"])
                        raw_pcm = out_wav.replace(".wav", "_gem.pcm")
                        with open(raw_pcm, "wb") as f:
                            f.write(pcm)
                        subprocess.run(
                            [
                                "ffmpeg", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw_pcm,
                                "-af", "atempo=1.06,silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.19:stop_threshold=-42dB",
                                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav,
                            ],
                            check=True,
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                        )
                        print(f"[ViralAudio] Synthesized expressive voice via {mdl} ({voice_name}).")
                        return True
        except Exception as exc:
            print(f"[ViralAudio] {mdl} fallback check: {exc}")
    return False


def synthesize_tts(
    script_text: str,
    out_wav: str,
    voice_style: str = "story",
    rate: str = "+8%",
    use_gemini_tts: bool = True,
) -> float:
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    if use_gemini_tts and _synthesize_gemini_tts(script_text, out_wav, voice_style):
        return probe_duration(out_wav)

    raw_mp3 = out_wav.replace(".wav", "_raw.mp3")
    voice = EDGE_VOICES.get(voice_style, EDGE_VOICES["story"])
    asyncio.run(_edge_tts_async(script_text, raw_mp3, voice, rate))
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-af", "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_duration=0.20:stop_threshold=-42dB",
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return probe_duration(out_wav)


def _infer_beat_voice(beat: dict, default_voice: str) -> str:
    explicit = (beat.get("voice") or "").strip().lower()
    if explicit in GEMINI_VOICES:
        return explicit
    sb = beat.get("speechBubble")
    if sb:
        actors = beat.get("actors") or []
        if any(a.get("castId") == "mia" for a in actors):
            return "mia"
        if any(a.get("castId") in ("friend", "sam") for a in actors) or "sam" in beat.get("narration", "").lower():
            return "sam"
    if beat.get("template") == "phone_ui" and (beat.get("phoneUi") or {}).get("mode") == "notification":
        return "system"
    return default_voice


def synthesize_multi_voice_beats(
    beats: list,
    out_wav: str,
    default_voice: str = "story",
    rate: str = "+8%",
    use_gemini_tts: bool = True,
) -> float:
    """
    Synthesizes contiguous voice-role groups cleanly so multi-character doorway lines
    speak in distinct voices (`Charon` narrator, `Fenrir` Sam, `Aoede` Mia, `Orus` System)
    without fragmenting fluent narrative stretches.
    """
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    groups = []
    for b in beats:
        text = (b.get("narration") or "").strip()
        if not text:
            continue
        v = _infer_beat_voice(b, default_voice)
        pause_ms = int(b.get("pauseAfterMs") or 0)
        if groups and groups[-1]["voice"] == v and groups[-1]["pauseMs"] == 0 and pause_ms == 0:
            groups[-1]["texts"].append(text)
        else:
            groups.append({"voice": v, "texts": [text], "pauseMs": pause_ms})

    # If everything shares one voice and no explicit dramatic gaps, keep cohesive single-pass narration
    if len(groups) <= 1 and (not groups or groups[0]["pauseMs"] == 0):
        full_script = " ".join(b.get("narration", "").strip() for b in beats if b.get("narration"))
        return synthesize_tts(full_script, out_wav, voice_style=default_voice, rate=rate, use_gemini_tts=use_gemini_tts)

    work_dir = os.path.dirname(out_wav)
    concat_list = os.path.join(work_dir, "_voice_concat.txt")
    seg_files = []
    gap_cache = {}
    for i, g in enumerate(groups):
        seg_wav = os.path.join(work_dir, f"_voice_grp_{i}_{g['voice']}.wav")
        synthesize_tts(" ".join(g["texts"]), seg_wav, voice_style=g["voice"], rate=rate, use_gemini_tts=use_gemini_tts)
        seg_files.append(seg_wav)
        if i < len(groups) - 1:
            g_ms = max(75, min(650, g["pauseMs"] if g["pauseMs"] > 0 else 95))
            if g_ms not in gap_cache:
                g_wav = os.path.join(work_dir, f"_voice_gap_{g_ms}ms.wav")
                subprocess.run(
                    ["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", f"{g_ms / 1000.0:.3f}", "-c:a", "pcm_s24le", g_wav],
                    check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                )
                gap_cache[g_ms] = g_wav
            seg_files.append(gap_cache[g_ms])

    with open(concat_list, "w", encoding="utf-8") as f:
        for sf in seg_files:
            safe = sf.replace("\\", "/")
            f.write(f"file '{safe}'\n")

    subprocess.run(
        ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_list, "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print(f"[ViralAudio] Multi-voice stitched {len(groups)} speaker groups -> {out_wav}")
    return probe_duration(out_wav)


def transcribe_words(wav_path: str) -> list:
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key:
        try:
            from groq import Groq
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
            out = []
            for w in words or []:
                wd = w if isinstance(w, dict) else w.__dict__
                txt = str(wd.get("word", "")).strip()
                if txt:
                    out.append({"word": txt, "start": round(float(wd["start"]), 3), "end": round(float(wd["end"]), 3)})
            if out:
                print(f"[ViralAudio] Groq whisper aligned {len(out)} words.")
                return out
        except Exception as exc:
            print(f"[ViralAudio] Groq fallback -> local faster-whisper: {exc}")

    from faster_whisper import WhisperModel
    model = WhisperModel("base", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(wav_path, word_timestamps=True)
    out = []
    for seg in segments:
        for w in seg.words or []:
            txt = w.word.strip()
            if txt:
                out.append({"word": txt, "start": round(float(w.start), 3), "end": round(float(w.end), 3)})
    return out


def align_beats_to_audio(beats: list, wav_path: str, fps: int = 30) -> dict:
    total_dur = probe_duration(wav_path)
    asr_words = transcribe_words(wav_path)

    gt_tokens, gt_beats, gt_hl = [], [], []
    for b in beats:
        bid = b["beatId"]
        hl_set = {re.sub(r"[^\w'-]", "", x).upper() for x in b.get("highlightWords", [])}
        for tok in b["narration"].split():
            s = tok.strip()
            if s:
                gt_tokens.append(s)
                gt_beats.append(bid)
                clean = re.sub(r"[^\w'-]", "", s).upper()
                gt_hl.append(clean in hl_set or bool(re.search(r"\d|\$|€|%", s)))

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
                aw = asr_words[j1 + k]
                ws = max(last_end, aw["start"])
                we = max(ws + 0.06, aw["end"])
                aligned.append({
                    "text": gt_tokens[i1 + k],
                    "beatId": gt_beats[i1 + k],
                    "isHighlight": gt_hl[i1 + k],
                    "startSec": round(ws, 3),
                    "endSec": round(we, 3),
                })
                last_end = we
        else:
            if j2 > j1 and j1 < len(asr_words):
                s_t = max(last_end, asr_words[j1]["start"])
                e_t = max(s_t + 0.08 * n_gt, asr_words[min(j2, len(asr_words) - 1)]["end"])
            elif j1 < len(asr_words):
                s_t = last_end
                e_t = max(s_t + 0.08 * n_gt, asr_words[j1]["start"])
            else:
                s_t = last_end
                e_t = s_t + 0.27 * n_gt
            tot_c = max(1, sum(len(gt_tokens[i1 + k]) for k in range(n_gt)))
            cur_t = s_t
            span = max(0.08 * n_gt, e_t - s_t)
            for k in range(n_gt):
                w = gt_tokens[i1 + k]
                wd = span * (len(w) / tot_c)
                ws, we = round(cur_t, 3), round(cur_t + wd, 3)
                aligned.append({
                    "text": w,
                    "beatId": gt_beats[i1 + k],
                    "isHighlight": gt_hl[i1 + k],
                    "startSec": ws,
                    "endSec": we,
                })
                cur_t += wd
                last_end = we

    for i in range(len(aligned)):
        if i > 0 and aligned[i]["startSec"] < aligned[i - 1]["endSec"]:
            aligned[i]["startSec"] = aligned[i - 1]["endSec"]
        if aligned[i]["endSec"] <= aligned[i]["startSec"]:
            aligned[i]["endSec"] = round(aligned[i]["startSec"] + 0.06, 3)
        aligned[i]["startFrame"] = int(round(aligned[i]["startSec"] * fps))
        aligned[i]["endFrame"] = max(aligned[i]["startFrame"] + 2, int(round(aligned[i]["endSec"] * fps)))

    pages = []
    cur = []
    for idx, w in enumerate(aligned):
        cur.append(w)
        has_end = bool(re.search(r"[.!?,;:]$", w["text"]))
        chars = sum(len(x["text"]) for x in cur)
        if has_end or len(cur) >= 3 or chars >= 16 or idx == len(aligned) - 1:
            ps = cur[0]["startFrame"]
            pe = max(ps + 3, cur[-1]["endFrame"] + 2)
            pages.append({"pageIndex": len(pages), "startFrame": ps, "endFrame": pe, "words": cur})
            cur = []

    for i in range(len(pages) - 1):
        pages[i]["endFrame"] = pages[i + 1]["startFrame"]
    total_frames = int(round((total_dur + 0.55) * fps))
    if pages:
        pages[-1]["endFrame"] = total_frames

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
        "totalDurationSec": round(total_dur + 0.55, 3),
        "totalFrames": total_frames,
        "words": aligned,
        "captionPages": pages,
        "beatRanges": beat_ranges,
    }
