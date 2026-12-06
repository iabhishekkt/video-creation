#!/usr/bin/env python3
"""
Builds a free ~6.2s Fern-style documentary audio mix + word-aligned manifest
for the 6-second 3D artstyle test (`studio/src/data/fern_test_manifest.json`).
Uses local Edge-TTS + local faster-whisper (zero paid API credits).
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import edge_tts
import numpy as np
from scipy import ndimage

REELS_ROOT = r"e:\Reels"
STUDIO_DIR = os.path.join(REELS_ROOT, "studio")
OUT_WAV = os.path.join(STUDIO_DIR, "public", "audio", "fern_test_mix.wav")
OUT_MANIFEST = os.path.join(STUDIO_DIR, "src", "data", "fern_test_manifest.json")
WORK_DIR = os.path.join(STUDIO_DIR, "out", "fern_test")

sys.path.insert(0, os.path.join(REELS_ROOT, "director"))
import dsp
import instruments as I

SCRIPT = "At 2:14 AM, he stepped into Corridor B2... and vanished for nineteen seconds."
HIGHLIGHT = {"2:14", "AM", "B2", "VANISHED", "NINETEEN", "SECONDS"}


async def _gen_voice_and_words(text: str, out_mp3: str) -> list:
    comm = edge_tts.Communicate(text, "en-US-AndrewNeural", rate="+2%", pitch="-7Hz", boundary="WordBoundary")
    words_raw = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 10_000_000.0
                d = chunk["duration"] / 10_000_000.0
                words_raw.append({"text": chunk["text"], "startSec": s, "endSec": s + max(0.06, d)})
    return words_raw


def main():
    os.makedirs(WORK_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(OUT_WAV), exist_ok=True)
    os.makedirs(os.path.dirname(OUT_MANIFEST), exist_ok=True)

    raw_mp3 = os.path.join(WORK_DIR, "fern_voice_raw.mp3")
    voice_wav = os.path.join(WORK_DIR, "fern_voice.wav")
    asr_words = asyncio.run(_gen_voice_and_words(SCRIPT, raw_mp3))
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-ar", str(dsp.SR), "-ac", "1", "-c:a", "pcm_s24le", voice_wav,
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    voice_dur = float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", voice_wav],
        text=True,
    ).strip())

    fps = 30
    gt_tokens = [t.strip() for t in SCRIPT.split() if t.strip()]
    words = []
    if asr_words:
        # Collapse multi-token numeric splits ("2:14" -> "2", "14") proportionally across measured bounds
        t0, t1 = asr_words[0]["startSec"], asr_words[-1]["endSec"]
        span = max(1.0, t1 - t0)
        tot_chars = max(1, sum(len(t) for t in gt_tokens))
        cur_t = t0
        for idx, tok in enumerate(gt_tokens):
            wd = span * (len(tok) / tot_chars)
            s, e = cur_t, cur_t + wd
            # Anchor key tokens closely to nearest word boundary hit
            clean_low = re.sub(r"[^\w]", "", tok).lower()
            for aw in asr_words:
                if clean_low and clean_low == re.sub(r"[^\w]", "", aw["text"]).lower():
                    s = max(cur_t - 0.12, min(aw["startSec"], cur_t + 0.25))
                    e = max(s + 0.08, aw["endSec"])
                    break
            clean = re.sub(r"[^\w:]", "", tok).upper()
            words.append({
                "text": tok,
                "startSec": round(s, 3),
                "endSec": round(e, 3),
                "startFrame": int(round(s * fps)),
                "endFrame": max(int(round(s * fps)) + 2, int(round(e * fps))),
                "isHighlight": clean in HIGHLIGHT,
            })
            cur_t = max(cur_t + wd, e)
    else:
        cur_t = 0.1
        wd = (voice_dur - 0.2) / max(1, len(gt_tokens))
        for tok in gt_tokens:
            clean = re.sub(r"[^\w:]", "", tok).upper()
            words.append({
                "text": tok,
                "startSec": round(cur_t, 3),
                "endSec": round(cur_t + wd, 3),
                "startFrame": int(round(cur_t * fps)),
                "endFrame": max(int(round(cur_t * fps)) + 2, int(round((cur_t + wd) * fps))),
                "isHighlight": clean in HIGHLIGHT,
            })
            cur_t += wd

    # Find natural split point right at "and vanished..." (~3.3s)
    split_word = next((w for w in words if "vanished" in w["text"].lower()), None)
    split_frame = max(84, (split_word["startFrame"] - 4) if split_word else 98)

    total_dur = max(6.0, voice_dur + 0.5)
    total_frames = int(round(total_dur * fps))

    # Build 2-3 word clean documentary caption pages
    pages = []
    cur = []
    for idx, w in enumerate(words):
        cur.append(w)
        has_end = bool(re.search(r"[.,;:!?]$", w["text"])) or "..." in w["text"]
        if has_end or len(cur) >= 3 or sum(len(x["text"]) for x in cur) >= 18 or idx == len(words) - 1:
            ps = cur[0]["startFrame"]
            pe = max(ps + 4, cur[-1]["endFrame"] + 2)
            pages.append({"pageIndex": len(pages), "startFrame": ps, "endFrame": pe, "words": cur})
            cur = []
    for i in range(len(pages) - 1):
        pages[i]["endFrame"] = pages[i + 1]["startFrame"]
    if pages:
        pages[-1]["endFrame"] = total_frames

    # Synthesize moody Fern documentary sub-drone + camera click + low piano notes
    sr = dsp.SR
    n_smp = int(round(total_dur * sr))
    v, _ = dsp.read_wav(voice_wav)
    v = dsp.st(v)
    v = dsp.hp(v, 85, 2)
    v = dsp.peq(v, 220, -1.5, 1.0)
    v = dsp.peq(v, 3400, 1.8, 0.9)
    v = dsp.norm_to(v, -14.5, mode="integrated")
    voice_pad = np.zeros((2, n_smp))
    m = min(n_smp, v.shape[1])
    voice_pad[:, :m] = v[:, :m]

    music = np.zeros((2, n_smp))
    drone_freqs = [I.m2f(36), I.m2f(43), I.m2f(48), I.m2f(51)]  # Cm dark atmospheric drone
    dsp.place(music, I.pad(drone_freqs, total_dur - 0.1, vel=0.38, r=dsp.rng(71), att=0.45, rel=0.8, warm=420.0), 0.0, 1.0)
    dsp.place(music, dsp.pan(I.vibes(I.m2f(48), vel=0.35, r=dsp.rng(72), dur=2.2, damp=0.85), -0.15), 0.1, 0.45)
    cut_sec = split_frame / float(fps)
    dsp.place(music, dsp.pan(I.vibes(I.m2f(44), vel=0.42, r=dsp.rng(73), dur=2.4, damp=0.85), 0.15), cut_sec, 0.55)
    music = dsp.norm_to(music, -23.0, mode="integrated")

    sfx = np.zeros((2, n_smp))
    # Camera relay shutter click at t=0.05s
    t_clk = dsp.tt(0.12)
    click = dsp.bp(dsp.rng(11).standard_normal(len(t_clk)), 1400, 5200, 1) * np.exp(-t_clk / 0.014) * 0.6
    dsp.place(sfx, dsp.pan(click, 0.0), 0.04, 0.8)
    # Deep cinematic sub drop right on isometric cutaway transition
    sub_boom = I.timpani(48, vel=0.7, r=dsp.rng(12), dur=0.85) * 0.65
    dsp.place(sfx, dsp.pan(sub_boom, 0.0), max(0.0, cut_sec - 0.04), 0.9)
    sfx = dsp.norm_to(sfx, -19.0, mode="momentary")

    # Gentle ducking under voice
    mask = np.zeros(n_smp, dtype=np.float64)
    for w in words:
        i0, i1 = max(0, int((w["startSec"] - 0.06) * sr)), min(n_smp, int((w["endSec"] + 0.18) * sr))
        if i1 > i0:
            mask[i0:i1] = 1.0
    smooth = np.clip(ndimage.gaussian_filter1d(mask, sigma=int(0.06 * sr), mode="nearest") * 1.15, 0.0, 1.0)
    duck = 1.0 - (1.0 - dsp.dbg(-4.8)) * smooth

    mix = voice_pad + music * duck[None, :] + sfx * (1.0 - 0.2 * smooth[None, :])
    import sound_master as dir_sm
    mix = dir_sm.limiter_4x(mix, ceil_db=-1.2)
    cur_lufs = dsp.integrated(mix)
    if np.isfinite(cur_lufs) and abs(cur_lufs - (-14.5)) > 0.4:
        mix = dir_sm.limiter_4x(mix * dsp.dbg(np.clip(-14.5 - cur_lufs, -3.0, 3.0)), ceil_db=-1.2)
    dsp.write_wav(OUT_WAV, mix, bits=24)

    manifest = {
        "title": "CORRIDOR B2 · FERN STYLE TEST",
        "fps": fps,
        "totalDurationSec": round(total_dur, 3),
        "totalFrames": total_frames,
        "splitFrame": split_frame,
        "audioMixFile": "audio/fern_test_mix.wav",
        "words": words,
        "captionPages": pages,
    }
    with open(OUT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[FernTestAudio] frames={total_frames} ({total_dur:.2f}s) split={split_frame} | mix LUFS={dsp.integrated(mix):.2f}")


if __name__ == "__main__":
    main()
