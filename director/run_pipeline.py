#!/usr/bin/env python3
"""
run_pipeline.py — Single-Command 3D Toon Short Production Pipeline (--topic "..." or --spec file.json).
Steps:
  1. Gemini 4 Hydrogen AI Director -> storyboard blueprint (beats + cast + 3D sets + cameras + props + FX)
  2. Neural TTS + <140ms silence clamp + Whisper forced word alignment -> beat-scoped word timings
  3. Compiler + 9:16 Frustum Safety Validation -> EpisodeManifest
  4. Broadcast Sound Master -> -15 LUFS / <= -1.2 dBTP 48kHz stereo `mix.wav`
  5. Remotion Typecheck + Per-Shot Preview Stills (supports `--stills-only`)
  6. Full 1080x1920 @ 30fps MP4 Render (`--gl=angle`) + Automated QA Audit + Contact Sheet
"""
import argparse
import json
import os
import re
import subprocess
import sys

DIRECTOR_DIR = os.path.dirname(os.path.abspath(__file__))
REELS_ROOT = os.path.dirname(DIRECTOR_DIR)
STUDIO_DIR = os.path.join(REELS_ROOT, "studio")
MANIFEST_PATH = os.path.join(STUDIO_DIR, "src", "data", "episode_manifest.json")
OUT_DIR = os.path.join(STUDIO_DIR, "out")
WORK_DIR = os.path.join(DIRECTOR_DIR, "out")

sys.path.insert(0, DIRECTOR_DIR)
import ai_director
import audio_engine
import qa_auditor
import sound_master


def _run_studio_cmd(cmd_str: str):
    res = subprocess.run(cmd_str, shell=True, cwd=STUDIO_DIR, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"Studio command failed (exit {res.returncode}): {cmd_str}")


def main():
    parser = argparse.ArgumentParser(description="Autonomous 3D Toon Short Pipeline (Gemini 4 Hydrogen + Remotion Three.js)")
    parser.add_argument("--topic", type=str, default="", help="Story topic/premise to direct from scratch")
    parser.add_argument("--spec", type=str, default="", help="Optional existing blueprint JSON to compile/render without re-prompting Gemini")
    parser.add_argument("--model", type=str, default="gemini-4-hydrogen", help="Gemini model id (default: gemini-4-hydrogen)")
    parser.add_argument("--voice", type=str, default="story", choices=["story", "thriller", "fast"], help="Voice persona")
    parser.add_argument("--rate", type=str, default="+12%", help="TTS speaking rate adjustment")
    parser.add_argument("--stills-only", action="store_true", help="Stop after building audio/manifest and rendering per-shot preview JPEGs")
    parser.add_argument("--out", type=str, default=os.path.join(REELS_ROOT, "ToonStudio_Master.mp4"), help="Output MP4 path")
    args = parser.parse_args()

    if not args.topic and not args.spec:
        parser.error("Provide --topic \"...\" or --spec path/to/blueprint.json")

    os.makedirs(WORK_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.join(STUDIO_DIR, "public", "audio"), exist_ok=True)

    # 1. Storyboard Blueprint
    if args.spec:
        with open(args.spec, "r", encoding="utf-8") as f:
            blueprint = json.load(f)
        topic = blueprint.get("topic") or args.topic or blueprint.get("title", "Custom Blueprint")
        print(f"[Pipeline] Loaded blueprint from {args.spec}")
    else:
        topic = args.topic
        blueprint = ai_director.generate_story_blueprint(topic, model=args.model)

    slug = re.sub(r"[^a-zA-Z0-9_-]", "_", blueprint.get("episodeId", "episode")).lower()
    bp_path = os.path.join(WORK_DIR, f"{slug}_blueprint.json")
    blueprint["topic"] = topic
    with open(bp_path, "w", encoding="utf-8") as f:
        json.dump(blueprint, f, indent=2)
    print(f"[Pipeline] Saved blueprint -> {bp_path}")

    # 2. Voice TTS + Forced Word Alignment
    beats = blueprint.get("beats", [])
    full_script = " ".join(b["narration"].strip() for b in beats if b.get("narration"))
    voice_wav = os.path.join(WORK_DIR, f"{slug}_voice.wav")
    dur = audio_engine.synthesize_tts(full_script, voice_wav, voice_style=args.voice, rate=args.rate)
    alignment = audio_engine.align_beats_to_audio(beats, voice_wav, fps=30)
    align_path = os.path.join(WORK_DIR, f"{slug}_alignment.json")
    with open(align_path, "w", encoding="utf-8") as f:
        json.dump(alignment, f, indent=2)
    print(f"[Pipeline] Voice {dur:.2f}s | {len(alignment['words'])} aligned words across {len(alignment['beatRanges'])} beats.")

    # 3. Compile Episode Manifest (pre-master so SFX reads exact frame cues)
    manifest = ai_director.compile_episode_manifest(blueprint, alignment, topic=topic, audio_mix_rel="audio/mix.wav", fps=30)

    # 4. Broadcast Sound Master (-15 LUFS, -1.2 dBTP, music + ducking + action-locked foley)
    mix_wav = os.path.join(STUDIO_DIR, "public", "audio", "mix.wav")
    mix_info = sound_master.master_episode_audio(manifest, voice_wav, alignment, mix_wav)

    # Write final EpisodeManifest consumed by Remotion Three.js Studio
    os.makedirs(os.path.dirname(MANIFEST_PATH), exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[Pipeline] Wrote EpisodeManifest ({manifest['totalFrames']} frames / {manifest['totalDurationSec']:.2f}s) -> {MANIFEST_PATH}")

    # 5. Typecheck & Per-Shot Preview Stills
    print("[Pipeline] Typechecking Studio (tsc --noEmit)...")
    _run_studio_cmd("npx tsc --noEmit")

    preview_dir = os.path.join(OUT_DIR, f"{slug}_stills")
    os.makedirs(preview_dir, exist_ok=True)
    jobs = []
    preview_paths = []
    for shot in manifest["shots"]:
        mid_f = int(round(0.5 * (shot["startFrame"] + shot["endFrame"])))
        out_jpg = os.path.join(preview_dir, f"{shot['id']}_f{mid_f}.jpg")
        jobs.append({"frame": mid_f, "output": out_jpg})
        preview_paths.append(out_jpg)
    jobs_path = os.path.join(WORK_DIR, f"{slug}_still_jobs.json")
    with open(jobs_path, "w", encoding="utf-8") as f:
        json.dump(jobs, f, indent=2)
    _run_studio_cmd(f'node render_stills.mjs "{jobs_path}"')
    print(f"[Pipeline] Rendered {len(preview_paths)} shot preview stills in {preview_dir}")

    if args.stills_only:
        print("[Pipeline] --stills-only complete. Inspect preview stills before full render!")
        return 0

    # 6. Full 1080x1920 @ 30fps Render + QA Audit
    out_mp4 = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out_mp4), exist_ok=True)
    print(f"[Pipeline] Rendering full MP4 -> {out_mp4} ...")
    _run_studio_cmd(
        f'npx remotion render src/index.ts ToonShortMaster "{out_mp4}" --gl=angle --codec=h264 --audio-codec=aac --audio-bitrate=320k'
    )

    qa_dir = os.path.join(OUT_DIR, f"{slug}_qa")
    qa = qa_auditor.audit_video(out_mp4, manifest, qa_dir)
    qa_report_path = os.path.join(WORK_DIR, f"{slug}_qa_report.json")
    with open(qa_report_path, "w", encoding="utf-8") as f:
        json.dump({"audioMaster": mix_info, "qa": qa}, f, indent=2)

    if not qa["passed"]:
        print(f"[Pipeline] WARNING: QA flagged issues: {qa['failures']}")
        return 2

    print(f"[Pipeline] SUCCESS! Master MP4={out_mp4} | Contact Sheet={qa['visual']['contactSheet']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
