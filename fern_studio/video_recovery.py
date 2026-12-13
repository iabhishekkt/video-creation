"""Video-to-Memory & Script-to-Memory Recovery Engine.

If cache/DB/vault is ever lost, drop in a previously rendered .mp4 (or paste an episode script)
and extract transcript (Groq Whisper), key visual frames (ffmpeg), characters, locations,
loreFacts, unresolvedThreads, and continuation beats via Gemini Multimodal.
"""
from __future__ import annotations

import json
import os
import subprocess
import uuid
from typing import Any, Callable, Dict, List, Optional

from . import WORK_DIR
from .jobs import human_model_name
from .llm_client import call_best_text_json, call_gemini_json, transcribe_with_groq_whisper
from .vault import ALLOWED_SETS, DraftOccupiedError, find_account_series, load_vault, merge_recovery_into_series
from .writer import normalize_beat


def _ffprobe_duration(video_path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            video_path,
        ],
        text=True,
    ).strip()
    return max(0.5, float(out or 1.0))


def _extract_audio_and_frames(video_path: str, work_sub: str, frame_count: int = 6) -> tuple[str, List[str]]:
    os.makedirs(work_sub, exist_ok=True)
    audio_wav = os.path.join(work_sub, "recovered_audio.wav")
    frames: List[str] = []

    try:
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                video_path,
                "-vn",
                "-ar",
                "16000",
                "-ac",
                "1",
                "-c:a",
                "pcm_s16le",
                audio_wav,
            ],
            check=True,
        )
    except subprocess.CalledProcessError:
        audio_wav = ""

    dur = _ffprobe_duration(video_path)
    sample_times = [round(dur * (i + 0.5) / frame_count, 2) for i in range(frame_count)]
    for i, t_sec in enumerate(sample_times):
        img_out = os.path.join(work_sub, f"frame_{i:02d}.jpg")
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-ss",
                f"{t_sec:.2f}",
                "-i",
                video_path,
                "-vframes",
                "1",
                "-vf",
                "scale=540:-1",
                "-q:v",
                "3",
                img_out,
            ],
            check=True,
        )
        if os.path.isfile(img_out):
            frames.append(img_out)

    return audio_wav, frames


def _run_memory_extraction(
    transcript: str,
    frame_paths: List[str],
    existing_cast: Dict[str, Any],
    existing_lore: List[str],
    source_label: str,
    on_progress: Optional[Callable[..., None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
) -> Dict[str, Any]:
    cast_brief = [
        {"id": c["id"], "name": c["name"], "coatColor": c["coatColor"], "headgear": c.get("headgear"), "accessory": c.get("accessory")}
        for c in existing_cast.values()
    ]
    prompt = json.dumps({
        "task": "Reconstruct Series Memory & Visual Bible from Episode Footage / Transcript",
        "source": source_label,
        "transcript": transcript or "(No spoken dialogue detected; rely on visual frames.)",
        "existingSeriesCast": cast_brief,
        "existingLoreFacts": existing_lore[-8:],
        "allowedSets": sorted(list(ALLOWED_SETS)),
        "instructions": [
            "Inspect both the transcript and any attached visual frames carefully.",
            "Match characters in frames to existingSeriesCast if clothing/role fits, OR create new deterministic clay-mannequin character entries with hex coatColor/trouserColor/headgear/accessory.",
            "Extract concrete canon facts (loreFacts) and unresolved cliffhangers (unresolvedThreads) so Episode Next continues seamlessly.",
            "Also generate a 3-beat starter continuation draft (`beatsDraft`) following up on the cliffhanger.",
        ],
        "outputJsonSchema": {
            "title": "SHORT EPISODE TITLE",
            "summary": "2-sentence canon summary of what happened in this footage",
            "suggestedSet": "subway_corridor|isometric_cutaway|office_control|alley_street|interrogation_dossier|city_block_map",
            "characters": [
                {
                    "id": "snake_case_id",
                    "name": "Name",
                    "role": "Role",
                    "coatColor": "#hex",
                    "trouserColor": "#hex",
                    "skinTone": "#d5dde8",
                    "headgear": "none|cap|beanie|hood|helmet",
                    "accessory": "none|briefcase|flashlight|phone_glow|badge|folder",
                    "voice": "andrew|christopher|ava|brian",
                }
            ],
            "loreFacts": ["Concrete canon fact 1", "Concrete canon fact 2"],
            "unresolvedThreads": ["Open mystery cliffhanger question"],
            "beatsDraft": [
                {
                    "narration": "Follow-up continuation beat narration (12-18 words)",
                    "speakerCastId": "character_id",
                    "set": "allowedSet",
                    "mood": "cold_cyan|crimson_alert|amber_street|noir_void",
                    "cameraPreset": "dolly_push|isometric_orbit|over_shoulder|low_hero|pan_sweep|top_down_scan",
                    "hudLeft": "SHORT HUD",
                    "hudRight": "STATUS",
                    "actors": [{"castId": "character_id", "mode": "walk|stand|sit_desk|inspect"}],
                }
            ],
        },
    }, ensure_ascii=False)

    system_msg = (
        "You are an archival forensics assistant rebuilding a lost series Bible from a rendered video and transcript. "
        "Be accurate to what appears on screen and in dialogue; never invent unrelated characters."
    )

    if frame_paths:
        if on_progress:
            on_progress(stage="Multimodal Vision Extraction", pct=62, text="Analyzing 6 video frames & transcript...")
        parsed, status = call_gemini_json(
            prompt,
            system_msg,
            image_paths=frame_paths,
            temperature=0.3,
            on_status=lambda m, mdl: on_progress(stage="Multimodal Vision Extraction", pct=72, text=m, model_key="vision", model_val=mdl) if on_progress else None,
            should_cancel=should_cancel,
        )
        if parsed is None and not (should_cancel and should_cancel()):
            # Fallback to text-only Groq/Gemini using transcript if vision quota fails
            parsed, status2 = call_best_text_json(
                prompt,
                system_msg,
                prefer="groq",
                temperature=0.35,
                on_status=lambda m, mdl: on_progress(stage="Transcript Fallback", pct=78, text=m, model_key="vision", model_val=mdl) if on_progress else None,
                should_cancel=should_cancel,
            )
            status = f"{status} -> {status2}"
    else:
        parsed, status = call_best_text_json(
            prompt,
            system_msg,
            prefer="gemini",
            temperature=0.35,
            on_status=lambda m, mdl: on_progress(stage="Script Extraction", pct=65, text=m, model_key="vision", model_val=mdl) if on_progress else None,
            should_cancel=should_cancel,
        )

    if not isinstance(parsed, dict):
        parsed = {
            "title": "RECOVERED EPISODE",
            "summary": (transcript[:180] if transcript else "Recovered episode from imported media."),
            "suggestedSet": "subway_corridor",
            "characters": list(cast_brief),
            "loreFacts": [transcript[:160]] if transcript else ["Recovered visual sequence imported to archive."],
            "unresolvedThreads": ["What happened right after the final frame?"],
            "beatsDraft": [
                {
                    "narration": "Hours after the recovered footage ended, investigators reopened the case file.",
                    "speakerCastId": (list(existing_cast.keys()) or ["subject_01"])[0],
                    "set": "office_control",
                    "mood": "cold_cyan",
                    "cameraPreset": "over_shoulder",
                }
            ],
        }
        status = f"offline_fallback ({status})"

    # Normalize beatsDraft using real cast dictionary
    merged_cast = dict(existing_cast)
    for ch in parsed.get("characters") or []:
        if isinstance(ch, dict) and ch.get("id"):
            merged_cast[ch["id"]] = ch
    raw_beats = parsed.get("beatsDraft") or []
    if raw_beats:
        parsed["beatsDraft"] = [
            normalize_beat(b, i, len(raw_beats), merged_cast)
            for i, b in enumerate(raw_beats)
            if isinstance(b, dict)
        ]

    parsed["transcript"] = transcript
    parsed["extractionStatus"] = status
    parsed["framesSampled"] = len(frame_paths)
    return parsed


def recover_from_video_file(
    account_id: str,
    series_id: str,
    video_path: str,
    auto_merge: bool = True,
    on_progress: Optional[Callable[..., None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
) -> Dict[str, Any]:
    """Recover Series Memory & Continuation Beats from an .mp4 file on disk."""
    if not os.path.isfile(video_path):
        raise FileNotFoundError(f"Video file not found: {video_path}")

    vault = load_vault()
    _, ser = find_account_series(vault, account_id, series_id)
    work_sub = os.path.join(WORK_DIR, f"rec_{uuid.uuid4().hex[:8]}")

    if on_progress:
        on_progress(stage="Extracting Keyframes & Audio", pct=20, text="Sampling 6 video frames via ffmpeg...")
    audio_wav, frame_paths = _extract_audio_and_frames(video_path, work_sub, frame_count=6)
    if should_cancel and should_cancel():
        raise InterruptedError("Recovery cancelled")

    transcript = ""
    whisper_status = "no_audio"
    if audio_wav:
        if on_progress:
            on_progress(stage="Transcribing Speech", pct=42, text="Running Groq Whisper v3 Turbo...", model_key="whisper", model_val="whisper-large-v3-turbo")
        transcript, _, whisper_status = transcribe_with_groq_whisper(audio_wav)

    recovery = _run_memory_extraction(
        transcript=transcript,
        frame_paths=frame_paths,
        existing_cast=ser.get("cast", {}),
        existing_lore=ser.get("loreFacts", []),
        source_label=os.path.basename(video_path),
        on_progress=on_progress,
        should_cancel=should_cancel,
    )
    recovery["sourceFile"] = video_path
    recovery["whisperStatus"] = whisper_status
    recovery["modelProvenance"] = {
        "whisperModel": human_model_name(whisper_status),
        "visionModel": human_model_name(recovery.get("extractionStatus", "")),
    }

    updated_vault = vault
    draft_preserved = False
    if auto_merge:
        if on_progress:
            on_progress(stage="Merging into Series Bible", pct=92, text="Saving cast, lore facts & archive episode...")
        try:
            updated_vault = merge_recovery_into_series(account_id, series_id, recovery, load_beats_as_draft=True)
        except DraftOccupiedError:
            draft_preserved = True
            updated_vault = merge_recovery_into_series(account_id, series_id, recovery, load_beats_as_draft=False)

    note = " (existing WIP draft preserved; recovered episode added to Archive)" if draft_preserved else ""
    return {
        "recovery": recovery,
        "vault": updated_vault,
        "draftPreserved": draft_preserved,
        "summaryText": f"Recovered '{recovery.get('title')}' ({recovery['modelProvenance']['visionModel']}){note}",
    }


def recover_from_script_text(
    account_id: str,
    series_id: str,
    script_text: str,
    auto_merge: bool = True,
    on_progress: Optional[Callable[..., None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
) -> Dict[str, Any]:
    """Fallback recovery mode when user pastes a script or synopsis instead of uploading an .mp4."""
    vault = load_vault()
    _, ser = find_account_series(vault, account_id, series_id)
    recovery = _run_memory_extraction(
        transcript=script_text.strip(),
        frame_paths=[],
        existing_cast=ser.get("cast", {}),
        existing_lore=ser.get("loreFacts", []),
        source_label="pasted_script",
        on_progress=on_progress,
        should_cancel=should_cancel,
    )
    recovery["sourceFile"] = "pasted_script"
    recovery["whisperStatus"] = "text_input"
    recovery["modelProvenance"] = {
        "whisperModel": "Script Text Input",
        "visionModel": human_model_name(recovery.get("extractionStatus", "")),
    }
    updated_vault = vault
    draft_preserved = False
    if auto_merge:
        try:
            updated_vault = merge_recovery_into_series(account_id, series_id, recovery, load_beats_as_draft=True)
        except DraftOccupiedError:
            draft_preserved = True
            updated_vault = merge_recovery_into_series(account_id, series_id, recovery, load_beats_as_draft=False)
    note = " (existing WIP draft preserved)" if draft_preserved else ""
    return {
        "recovery": recovery,
        "vault": updated_vault,
        "draftPreserved": draft_preserved,
        "summaryText": f"Extracted script lore ({recovery['modelProvenance']['visionModel']}){note}",
    }
