#!/usr/bin/env python3
"""
viral_director/run.py — Fast 2D Viral Story Short Production CLI.
Renders an entire 45-65s 1080x1920 episode (script -> voice -> align -> sound master -> MP4 -> QA)
in ~60-90 seconds total with zero heavy WebGL bottlenecks.
"""
import argparse
import json
import os
import re
import subprocess
import sys

VDIR = os.path.dirname(os.path.abspath(__file__))
REELS_ROOT = os.path.dirname(VDIR)
STUDIO_DIR = os.path.join(REELS_ROOT, "viral_studio")
MANIFEST_PATH = os.path.join(STUDIO_DIR, "src", "data", "episode_manifest.json")
OUT_DIR = os.path.join(STUDIO_DIR, "out")
WORK_DIR = os.path.join(VDIR, "out")

sys.path.insert(0, os.path.join(REELS_ROOT, "director"))
sys.path.insert(0, VDIR)
import audio_engine as v_audio
import sound_master as v_sound
import story_director as v_dir
import qa_auditor


def _run_studio(cmd_str: str):
    res = subprocess.run(cmd_str, shell=True, cwd=STUDIO_DIR, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"Viral Studio command failed (exit {res.returncode}): {cmd_str}")


def main():
    parser = argparse.ArgumentParser(description="Viral 2D Story Short Pipeline")
    parser.add_argument("--topic", type=str, default="", help="Story topic/premise (leave blank for auto-invented viral Episode 1)")
    parser.add_argument("--auto", action="store_true", help="Let Gemini Director invent an original viral interactive Episode 1")
    parser.add_argument("--spec", type=str, default="", help="Compile/render an existing blueprint JSON without re-calling Gemini")
    parser.add_argument("--model", type=str, default="gemini-4-hydrogen", help="Gemini model id")
    parser.add_argument("--voice", type=str, default="story", choices=["story", "deadpan", "punchy"], help="Voice persona")
    parser.add_argument("--rate", type=str, default="+8%", help="TTS speaking rate")
    parser.add_argument("--stills-only", action="store_true", help="Render fast preview still per shot and stop")
    parser.add_argument("--reuse-audio", action="store_true", help="Reuse cached voice WAV and re-align/re-render visuals only")
    parser.add_argument("--out", type=str, default=os.path.join(REELS_ROOT, "ViralReel_Ep1.mp4"), help="Output MP4 path")
    args = parser.parse_args()

    if not args.topic and not args.spec and not args.auto:
        args.auto = True

    os.makedirs(WORK_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.join(STUDIO_DIR, "public", "audio"), exist_ok=True)

    if args.spec:
        with open(args.spec, "r", encoding="utf-8") as f:
            blueprint = json.load(f)
        topic = blueprint.get("topic") or args.topic or blueprint.get("title", "Custom Viral Episode")
    else:
        topic = args.topic
        blueprint = v_dir.generate_viral_blueprint(topic=topic, model=args.model)

    slug = re.sub(r"[^a-zA-Z0-9_-]", "_", blueprint.get("episodeId", "viral_ep1")).lower()
    bp_path = os.path.join(WORK_DIR, f"{slug}_blueprint.json")
    blueprint["topic"] = topic or blueprint.get("title", "Auto Episode 1")
    with open(bp_path, "w", encoding="utf-8") as f:
        json.dump(blueprint, f, indent=2)

    beats = blueprint.get("beats", [])
    voice_wav = os.path.join(WORK_DIR, f"{slug}_voice.wav")
    if args.reuse_audio and os.path.exists(voice_wav):
        dur = v_audio.probe_duration(voice_wav)
        print(f"[ViralPipeline] Reusing cached voice WAV ({dur:.2f}s) -> {voice_wav}")
    else:
        dur = v_audio.synthesize_multi_voice_beats(beats, voice_wav, default_voice=args.voice, rate=args.rate)
    alignment = v_audio.align_beats_to_audio(beats, voice_wav, fps=30)
    print(f"[ViralPipeline] Voice {dur:.2f}s | {len(alignment['words'])} aligned words across {len(alignment['beatRanges'])} beats.")

    manifest = v_dir.compile_viral_manifest(blueprint, alignment, topic=blueprint["topic"], audio_mix_rel="audio/mix.wav", fps=30)
    mix_wav = os.path.join(STUDIO_DIR, "public", "audio", "mix.wav")
    mix_info = v_sound.master_viral_audio(manifest, voice_wav, alignment, mix_wav)

    os.makedirs(os.path.dirname(MANIFEST_PATH), exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[ViralPipeline] Wrote manifest ({manifest['totalFrames']} frames / {manifest['totalDurationSec']:.2f}s) across {len(manifest['shots'])} rapid shots.")

    print("[ViralPipeline] Typechecking viral_studio...")
    _run_studio("npx tsc --noEmit")

    preview_dir = os.path.join(OUT_DIR, f"{slug}_stills")
    os.makedirs(preview_dir, exist_ok=True)
    jobs = []
    for s in manifest["shots"]:
        mid_f = int(round(s["startFrame"] + 0.6 * (s["endFrame"] - s["startFrame"])))
        jobs.append({"frame": mid_f, "output": os.path.join(preview_dir, f"{s['id']}_f{mid_f}.jpg")})
    jobs_path = os.path.join(WORK_DIR, f"{slug}_still_jobs.json")
    with open(jobs_path, "w", encoding="utf-8") as f:
        json.dump(jobs, f, indent=2)
    _run_studio(f'node render_stills.mjs "{jobs_path}"')
    print(f"[ViralPipeline] Rendered {len(jobs)} shot stills -> {preview_dir}")

    if args.stills_only:
        return 0

    out_mp4 = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out_mp4), exist_ok=True)
    print(f"[ViralPipeline] Rendering full 2D MP4 -> {out_mp4}...")
    _run_studio(f'npx remotion render src/index.ts ViralReelMaster "{out_mp4}" --codec=h264 --audio-codec=aac --audio-bitrate=320k')

    qa_dir = os.path.join(OUT_DIR, f"{slug}_qa")
    qa = qa_auditor.audit_video(out_mp4, manifest, qa_dir)
    with open(os.path.join(WORK_DIR, f"{slug}_qa_report.json"), "w", encoding="utf-8") as f:
        json.dump({"audioMaster": mix_info, "qa": qa}, f, indent=2)

    print(f"[ViralPipeline] DONE! Passed={qa['passed']} | {out_mp4} | Sheet={qa['visual']['contactSheet']}")
    return 0 if qa["passed"] else 2


if __name__ == "__main__":
    sys.exit(main())
