#!/usr/bin/env python3
"""
qa_auditor.py — Automated broadcast QA + visual contact sheet generator for Toon Studio MP4s.
Checks video stream specs, ITU-R BS.1770-4 / EBU R128 loudness & true peak via FFmpeg,
black/white/frozen frame anomalies, and renders a multi-frame JPEG contact sheet + shot stills.
"""
import json
import os
import re
import subprocess
import numpy as np
from PIL import Image, ImageDraw


def ffprobe_streams(mp4_path: str) -> dict:
    cmd = [
        "ffprobe", "-v", "error", "-show_streams", "-show_format",
        "-of", "json", mp4_path,
    ]
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out)


def measure_ebur128(mp4_path: str) -> dict:
    proc = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-nostats", "-i", mp4_path,
            "-af", "ebur128=peak=true", "-f", "null", "-",
        ],
        capture_output=True,
        text=True,
        timeout=180,
    )
    txt = proc.stderr
    i_match = re.findall(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS", txt)
    lra_match = re.findall(r"LRA:\s*(-?\d+(?:\.\d+)?)\s*LU", txt)
    tp_match = re.findall(r"Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS", txt)
    return {
        "integrated_lufs": float(i_match[-1]) if i_match else None,
        "lra_lu": float(lra_match[-1]) if lra_match else None,
        "true_peak_dbfs": float(tp_match[-1]) if tp_match else None,
    }


def sample_video_stats_and_sheet(
    mp4_path: str,
    shot_mid_secs: list[tuple[str, float]],
    out_dir: str,
    sample_fps: float = 2.0,
) -> dict:
    """Samples frames via FFmpeg pipe to detect black/white/frozen spans and writes stills + contact sheet."""
    os.makedirs(out_dir, exist_ok=True)
    w, h = 270, 480
    cmd = [
        "ffmpeg", "-v", "error", "-i", mp4_path,
        "-vf", f"fps={sample_fps},scale={w}:{h}",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    raw = subprocess.check_output(cmd)
    frame_bytes = w * h * 3
    n_frames = len(raw) // frame_bytes
    if n_frames == 0:
        return {"error": "No decoded frames", "sampleCount": 0}

    arr = np.frombuffer(raw[: n_frames * frame_bytes], dtype=np.uint8).reshape(n_frames, h, w, 3)
    luma = (0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]).mean(axis=(1, 2)) / 255.0

    black_indices = [int(i) for i in np.where(luma < 0.03)[0]]
    # True blown-out pure white error threshold (allows intentional light warm cream #F3EFE4 paper cards ~0.941)
    white_indices = [int(i) for i in np.where(luma > 0.985)[0]]

    # Check frozen stretches (> 2.0 seconds near-zero diff before last 3s verdict hold)
    cutoff = max(1, n_frames - int(3.0 * sample_fps))
    diffs = np.abs(arr[1:cutoff].astype(np.int16) - arr[: cutoff - 1].astype(np.int16)).mean(axis=(1, 2, 3)) if cutoff > 2 else np.array([])
    frozen_run = 0
    max_frozen_run = 0
    for d in diffs:
        if d < 0.35:
            frozen_run += 1
            max_frozen_run = max(max_frozen_run, frozen_run)
        else:
            frozen_run = 0

    # Extract full-res stills for each shot midpoint + save contact sheet
    still_paths = []
    thumbs = []
    for label, t_sec in shot_mid_secs:
        sp = os.path.join(out_dir, f"mp4_{label}.jpg")
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-ss", f"{t_sec:.2f}",
                "-i", mp4_path, "-vframes", "1", "-q:v", "2", sp,
            ],
            check=True,
        )
        still_paths.append(sp)
        im = Image.open(sp).convert("RGB").resize((360, 640), Image.Resampling.LANCZOS)
        draw = ImageDraw.Draw(im)
        draw.rectangle([8, 8, 220, 42], fill=(10, 15, 30))
        draw.text((16, 16), f"{label} @ {t_sec:.1f}s", fill=(250, 204, 21))
        thumbs.append(im)

    sheet_path = ""
    if thumbs:
        cols = min(4, len(thumbs))
        rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 360, rows * 640), (8, 12, 22))
        for idx, th in enumerate(thumbs):
            r_idx, c_idx = divmod(idx, cols)
            sheet.paste(th, (c_idx * 360, r_idx * 640))
        sheet_path = os.path.join(out_dir, "contact_sheet.jpg")
        sheet.save(sheet_path, quality=90)

    return {
        "sampleCount": n_frames,
        "minLuma": round(float(luma.min()), 3),
        "maxLuma": round(float(luma.max()), 3),
        "meanLuma": round(float(luma.mean()), 3),
        "blackFrames": black_indices,
        "whiteFrames": white_indices,
        "maxFrozenSec": round(max_frozen_run / sample_fps, 2),
        "stillPaths": still_paths,
        "contactSheet": sheet_path,
    }


def audit_video(mp4_path: str, manifest: dict, out_dir: str) -> dict:
    info = ffprobe_streams(mp4_path)
    streams = info.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)
    ebur = measure_ebur128(mp4_path)

    fps = float(manifest.get("fps", 30))
    mids = []
    for s in manifest.get("shots", []):
        mid_f = 0.5 * (s["startFrame"] + s["endFrame"])
        mids.append((s["id"], mid_f / fps))

    vis = sample_video_stats_and_sheet(mp4_path, mids, out_dir)

    failures = []
    if not v_stream or int(v_stream.get("width", 0)) != 1080 or int(v_stream.get("height", 0)) != 1920:
        failures.append(f"Invalid video dimensions: {v_stream}")
    if not a_stream:
        failures.append("Missing audio stream in MP4!")
    if ebur["integrated_lufs"] is None or not (-18.0 <= ebur["integrated_lufs"] <= -12.0):
        failures.append(f"Loudness out of range: {ebur['integrated_lufs']} LUFS (expected -18..-12)")
    if ebur["true_peak_dbfs"] is not None and ebur["true_peak_dbfs"] > -0.3:
        failures.append(f"True peak clipping risk: {ebur['true_peak_dbfs']} dBFS")
    if vis.get("blackFrames"):
        failures.append(f"Black frames detected at sample indices: {vis['blackFrames'][:5]}")
    if vis.get("whiteFrames"):
        failures.append(f"Overexposed white frames at sample indices: {vis['whiteFrames'][:5]}")
    if vis.get("maxFrozenSec", 0) > 2.5:
        failures.append(f"Long frozen visual span: {vis['maxFrozenSec']}s")

    report = {
        "passed": len(failures) == 0,
        "failures": failures,
        "durationSec": float(info.get("format", {}).get("duration", 0.0)),
        "sizeMB": round(os.path.getsize(mp4_path) / (1024 * 1024), 2),
        "videoCodec": v_stream.get("codec_name") if v_stream else None,
        "audioCodec": a_stream.get("codec_name") if a_stream else None,
        "audioSampleRate": a_stream.get("sample_rate") if a_stream else None,
        "ebur128": ebur,
        "visual": vis,
    }
    print(f"[QA] Passed={report['passed']} | {report['durationSec']:.2f}s | {report['sizeMB']} MB | "
          f"I={ebur['integrated_lufs']} LUFS | TP={ebur['true_peak_dbfs']} dBFS | Failures={failures}")
    return report
