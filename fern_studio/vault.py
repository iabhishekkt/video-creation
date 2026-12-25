"""Atomic Vault Persistence, Multi-Account Series Bible, and Rolling Backups."""
from __future__ import annotations

import copy
import glob
import hashlib
import json
import os
import re
import threading
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from . import BACKUPS_DIR, DATA_DIR, FERN_ASSETS_DIR, VAULT_PATH, ensure_dirs

_LOCK = threading.RLock()
MAX_BACKUPS = 30
HISTORY_PATH = os.path.join(DATA_DIR, "vault_history.json")
MAX_HISTORY = 24
_UNDO_STACK: List[Dict[str, Any]] = []
_REDO_STACK: List[Dict[str, Any]] = []
_SERIES_UNDO: Dict[str, List[Dict[str, Any]]] = {}
_SERIES_REDO: Dict[str, List[Dict[str, Any]]] = {}
_HISTORY_LOADED = False
_REV_LISTENERS: List[Any] = []


class DraftConflictError(Exception):
    """Raised when expected_version does not match the current server draft version."""
    def __init__(self, current_draft: Dict[str, Any], expected_version: int, current_version: int):
        super().__init__(f"Draft conflict: expected v{expected_version}, server is at v{current_version}")
        self.current_draft = copy.deepcopy(current_draft)
        self.expected_version = expected_version
        self.current_version = current_version


class DraftOccupiedError(Exception):
    """Raised when video recovery attempts to overwrite a non-empty activeDraft."""
    pass


def register_vault_change_hook(fn) -> None:
    if fn not in _REV_LISTENERS:
        _REV_LISTENERS.append(fn)


def _load_history_locked() -> None:
    global _HISTORY_LOADED
    if _HISTORY_LOADED:
        return
    _HISTORY_LOADED = True
    if os.path.isfile(HISTORY_PATH):
        try:
            with open(HISTORY_PATH, "r", encoding="utf-8") as f:
                raw = json.load(f)
            if isinstance(raw, dict):
                _UNDO_STACK[:] = list(raw.get("undo") or [])[-MAX_HISTORY:]
                _REDO_STACK[:] = list(raw.get("redo") or [])[-MAX_HISTORY:]
                su = raw.get("seriesUndo") or {}
                sr = raw.get("seriesRedo") or {}
                if isinstance(su, dict):
                    _SERIES_UNDO.update({str(k): list(v)[-MAX_HISTORY:] for k, v in su.items() if isinstance(v, list)})
                if isinstance(sr, dict):
                    _SERIES_REDO.update({str(k): list(v)[-MAX_HISTORY:] for k, v in sr.items() if isinstance(v, list)})
        except Exception:
            pass


def _save_history_locked() -> None:
    try:
        _atomic_write_json(
            HISTORY_PATH,
            {
                "undo": _UNDO_STACK[-MAX_HISTORY:],
                "redo": _REDO_STACK[-MAX_HISTORY:],
                "seriesUndo": {k: v[-MAX_HISTORY:] for k, v in _SERIES_UNDO.items() if v},
                "seriesRedo": {k: v[-MAX_HISTORY:] for k, v in _SERIES_REDO.items() if v},
            },
        )
    except Exception:
        pass

ALLOWED_SETS = {
    "subway_corridor",
    "isometric_cutaway",
    "office_control",
    "alley_street",
    "interrogation_dossier",
    "city_block_map",
    "apartment_night",
    "car_interior_rain",
    "evidence_room",
    "rooftop_night",
    "parking_garage",
}
ALLOWED_MOODS = {"cold_cyan", "crimson_alert", "amber_street", "noir_void"}
ALLOWED_CAMERAS = {
    "dolly_push",
    "isometric_orbit",
    "over_shoulder",
    "low_hero",
    "pan_sweep",
    "top_down_scan",
}
ALLOWED_HEADGEAR = {"none", "cap", "beanie", "hood", "helmet"}
ALLOWED_ACCESSORY = {"none", "briefcase", "flashlight", "phone_glow", "badge", "folder", "cash_stack", "keycard"}
ALLOWED_MODES = {"walk", "stand", "turn_head", "sit_desk", "inspect", "pace"}
ALLOWED_VOICES = {"andrew", "christopher", "ava", "brian", "gemini_charon", "gemini_aoede", "gemini_orus"}
ALLOWED_FACE_STYLES = {"minimal_eyes", "visor_noir", "clay_classic"}
ALLOWED_HAIR_STYLES = {"none", "slick_back", "bob_cut", "messy_crop", "ponytail", "buzz"}
ALLOWED_EYEWEAR = {"none", "wire_glasses", "noir_shades", "tech_visor"}
ALLOWED_OUTFIT_STYLES = {"trench_coat", "hoodie", "blazer_tie", "utility_vest", "puffer_jacket"}
ALLOWED_RIG_MODELS = {"auto", "quaternius_glb", "stylized_clay"}
ALLOWED_VISUAL_TYPES = {
    "scene_2d",
    "editorial_card",
    "phone_pov",
    "tactical_map",
    "evidence_board",
    "cctv_freeze",
    "comment_spotlight",
}
ALLOWED_EXPRESSIONS = {
    "neutral",
    "suspicious",
    "shocked",
    "angry",
    "smirk",
    "panicked",
    "focused",
    "guilty",
    "deadpan",
    "determined",
}
ALLOWED_FRAMING = {"closeup", "medium", "over_shoulder", "two_shot"}
ALLOWED_POSE_GESTURES = {"relaxed", "arms_crossed", "hand_on_chin", "pointing", "hands_raised_shock", "desk_lean"}
ALLOWED_STORY_FORMATS = {
    "story_explainer",
    "cinematic_story",
    "myth_history",
    "true_story",
    "pov_thriller",
    "comment_saga",
    "comment_challenge",
    "tactical_dilemma",
    "tactical_scenario",
    "mystery_case",
    "custom",
}


def clamp_noir_hex(hex_str: str, fallback: str = "#1e293b", max_sat: float = 0.62, max_val: float = 0.66) -> str:
    """Keep coat/trouser colors inside grounded noir documentary saturation/brightness bounds."""
    import colorsys
    s = (hex_str or "").strip()
    if not re.match(r"^#[0-9a-fA-F]{6}$", s):
        return fallback
    r, g, b = int(s[1:3], 16) / 255.0, int(s[3:5], 16) / 255.0, int(s[5:7], 16) / 255.0
    h, sat, val = colorsys.rgb_to_hsv(r, g, b)
    sat = min(sat, max_sat)
    val = min(max(val, 0.08), max_val)
    nr, ng, nb = colorsys.hsv_to_rgb(h, sat, val)
    return f"#{int(round(nr * 255)):02x}{int(round(ng * 255)):02x}{int(round(nb * 255)):02x}"


def resolve_prev_climax_still(series: Dict[str, Any], current_ep_num: int, current_ep_id: str) -> str:
    """Strictly resolve climax still from a PREVIOUS archived episode (< current_ep_num & != current_ep_id)."""
    if int(current_ep_num or 1) <= 1:
        return ""
    candidates = [
        e for e in (series.get("episodes") or [])
        if 0 < int(e.get("episodeNumber") or 0) < int(current_ep_num)
        and e.get("id") != current_ep_id
        and str(e.get("climaxStillFile") or "").strip()
        and (not current_ep_id or current_ep_id not in str(e.get("climaxStillFile") or ""))
    ]
    if not candidates:
        return ""
    candidates.sort(key=lambda e: int(e.get("episodeNumber") or 0), reverse=True)
    return str(candidates[0].get("climaxStillFile") or "").strip()


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def slug_id(raw: str, prefix: str = "id") -> str:
    clean = re.sub(r"[^a-z0-9]+", "_", (raw or "").lower()).strip("_")
    return f"{prefix}_{clean[:28]}" if clean else f"{prefix}_{uuid.uuid4().hex[:8]}"


_SHOT_VISUAL_FIELDS = (
    "visualMode",
    "shotGroupId",
    "worldBackdrop",
    "sceneDirective",
    "scenePrompt",
    "sceneAssetUrl",
    "sceneProviderBadge",
    "scenePromptUsed",
    "sceneError",
    "sceneImageHash",
    "presentCastIds",
    "castMutations",
    "cameraMotion",
    "moodGrade",
    "hudHeader",
    "hudMutations",
    "hudUpdates",
    "overlayData",
    "shotScale",
    "labelTape",
    "clipVideoUrl",
    "chartData",
    "documentData",
    "mediaPlayerData",
    "polaroidData",
)


def shot_visual_fields(beat: Dict[str, Any]) -> Dict[str, Any]:
    """Keep the same shot direction in the draft and the audio-timed master."""
    return {k: copy.deepcopy(beat[k]) for k in _SHOT_VISUAL_FIELDS if beat.get(k) is not None}


def _default_word_timings(beat_specs: List[Dict[str, Any]], fps: int = 30) -> Dict[str, Any]:
    """Build deterministic initial preview timings before Edge-TTS audio is generated."""
    words: List[Dict[str, Any]] = []
    pages: List[Dict[str, Any]] = []
    shots: List[Dict[str, Any]] = []

    t_cursor = 0.08
    for idx, b in enumerate(beat_specs):
        start_f = int(round(t_cursor * fps))
        tokens = [tok.strip() for tok in b["narration"].split() if tok.strip()]
        if not tokens:
            tokens = ["..."]
        hl_set = {w.upper().strip(".,;:!?") for w in b.get("highlightWords", [])}
        beat_words = []
        for tok in tokens:
            dur = max(0.20, min(0.48, 0.14 + 0.032 * len(tok)))
            s_sec = t_cursor
            e_sec = t_cursor + dur
            s_f = int(round(s_sec * fps))
            e_f = max(s_f + 3, int(round(e_sec * fps)))
            w_obj = {
                "text": tok,
                "startSec": round(s_sec, 3),
                "endSec": round(e_sec, 3),
                "startFrame": s_f,
                "endFrame": e_f,
                "beatId": b["id"],
                "isHighlight": tok.upper().strip(".,;:!?") in hl_set,
            }
            words.append(w_obj)
            beat_words.append(w_obj)
            t_cursor = e_sec + 0.02

        t_cursor += max(0.15, b.get("pauseAfterMs", 250) / 1000.0)
        end_f = max(start_f + 45, int(round(t_cursor * fps)))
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
            "voice": b.get("voice", "andrew"),
            "sfxTrigger": b.get("sfxTrigger", "shutter"),
            "roomTone": b.get("roomTone", "subway_hum"),
            "hudLeft": b.get("hudLeft", "ARCHIVE FILE"),
            "hudRight": b.get("hudRight", "02:14:09 AM"),
            "actors": copy.deepcopy(b["actors"]),
            "telemetryPin": copy.deepcopy(b.get("telemetryPin")),
            "evidenceCard": copy.deepcopy(b.get("evidenceCard")),
            "storyInsert": copy.deepcopy(b.get("storyInsert")),
            "screenData": copy.deepcopy(b.get("screenData")),
            "cliffhangerPoll": copy.deepcopy(b.get("cliffhangerPoll")),
            **shot_visual_fields(b),
        })

    if shots:
        shots[0]["startFrame"] = 0
        for i in range(len(shots) - 1):
            shots[i]["endFrame"] = shots[i + 1]["startFrame"]
        total_frames = max(90, shots[-1]["endFrame"])
    else:
        total_frames = 180

    cur: List[Dict[str, Any]] = []
    for i, w in enumerate(words):
        cur.append(w)
        has_end = bool(re.search(r"[.,;:!?]$", w["text"])) or "..." in w["text"]
        if has_end or len(cur) >= 3 or sum(len(x["text"]) for x in cur) >= 18 or i == len(words) - 1:
            ps = cur[0]["startFrame"]
            pe = max(ps + 4, cur[-1]["endFrame"] + 2)
            pages.append({"pageIndex": len(pages), "startFrame": ps, "endFrame": pe, "words": cur})
            cur = []
    if pages:
        pages[0]["startFrame"] = 0
        for i in range(len(pages) - 1):
            pages[i]["endFrame"] = pages[i + 1]["startFrame"]
        pages[-1]["endFrame"] = total_frames

    return {
        "totalDurationSec": round(total_frames / float(fps), 2),
        "totalFrames": total_frames,
        "shots": shots,
        "words": words,
        "captionPages": pages,
    }


def _seed_vault() -> Dict[str, Any]:
    """Create initial multi-account showcase vault with zero external dependencies."""
    b2_cast = {
        "subject_01": {
            "id": "subject_01",
            "name": "Subject 01",
            "role": "Missing Passenger",
            "coatColor": "#1e293b",
            "trouserColor": "#131924",
            "skinTone": "#e2b698",
            "accentColor": "#38bdf8",
            "heightScale": 1.0,
            "headgear": "none",
            "accessory": "briefcase",
            "voice": "andrew",
        },
        "detective_hale": {
            "id": "detective_hale",
            "name": "Det. Hale",
            "role": "Lead Investigator",
            "coatColor": "#473b2f",
            "trouserColor": "#1c1917",
            "skinTone": "#c48a62",
            "heightScale": 1.03,
            "headgear": "none",
            "accessory": "flashlight",
            "voice": "christopher",
        },
    }
    b2_beats = [
        {
            "id": "b1",
            "narration": "At 2:14 AM, he stepped into Corridor B2.",
            "speakerCastId": "subject_01",
            "voice": "andrew",
            "set": "subway_corridor",
            "mood": "cold_cyan",
            "cameraPreset": "dolly_push",
            "sfxTrigger": "shutter",
            "roomTone": "subway_hum",
            "pauseAfterMs": 180,
            "hudLeft": "CAM 04 · CORRIDOR B2",
            "hudRight": "02:14:09 AM",
            "highlightWords": ["2:14", "AM", "B2"],
            "actors": [
                {
                    "castId": "subject_01",
                    "startPos": [0.15, 0, -6.8],
                    "endPos": [0.15, 0, -4.6],
                    "facingDeg": 5,
                    "mode": "walk",
                }
            ],
            "telemetryPin": {
                "targetType": "actor",
                "castId": "subject_01",
                "label": "SUBJECT 01 · NO ID",
                "subLabel": "BRIEFCASE · CAM 04",
                "appearFrameOffset": 8,
            },
            "evidenceCard": None,
            "screenData": None,
            "cliffhangerPoll": None,
        },
        {
            "id": "b2",
            "narration": "Control room sensors logged a nineteen-second gap between cameras.",
            "speakerCastId": "detective_hale",
            "voice": "christopher",
            "set": "office_control",
            "mood": "cold_cyan",
            "cameraPreset": "over_shoulder",
            "sfxTrigger": "radar_ping",
            "roomTone": "office_ac",
            "pauseAfterMs": 220,
            "hudLeft": "CONTROL ROOM · LOG 44",
            "hudRight": "19 SEC GAP",
            "highlightWords": ["NINETEEN-SECOND", "GAP"],
            "actors": [
                {
                    "castId": "detective_hale",
                    "startPos": [-0.3, 0, -3.38],
                    "facingDeg": 175,
                    "mode": "sit_desk",
                }
            ],
            "telemetryPin": None,
            "evidenceCard": {
                "eyebrow": "DISPATCH LOG · 02:14:11 AM",
                "headline": "Blind spot active: 19 SECONDS",
                "highlightSpan": "19 SECONDS",
                "stampText": "CAMERA GAP",
                "stampColor": "#38bdf8",
            },
            "screenData": {
                "title": "SECTOR B2 TELEMETRY",
                "value": "02:14:11 -> 02:14:30",
                "sub": "19s OPTICAL DROP",
                "accent": "#38bdf8",
            },
            "cliffhangerPoll": None,
        },
        {
            "id": "b3",
            "narration": "Hale swept the sealed doorway before dawn... and found the latch still warm.",
            "speakerCastId": "detective_hale",
            "voice": "andrew",
            "set": "isometric_cutaway",
            "mood": "crimson_alert",
            "cameraPreset": "isometric_orbit",
            "sfxTrigger": "sub_drop",
            "roomTone": "subway_hum",
            "pauseAfterMs": 280,
            "hudLeft": "DIORAMA · LEVEL B2",
            "hudRight": "SEALED DOOR",
            "highlightWords": ["SEALED", "WARM"],
            "actors": [
                {
                    "castId": "subject_01",
                    "startPos": [0.25, 0, -5.8],
                    "facingDeg": -22,
                    "mode": "stand",
                },
                {
                    "castId": "detective_hale",
                    "startPos": [-0.95, 0, -8.2],
                    "endPos": [-0.45, 0, -6.5],
                    "facingDeg": 20,
                    "mode": "inspect",
                },
            ],
            "telemetryPin": {
                "targetType": "world",
                "worldPos": [2.2, 1.35, -5.8],
                "label": "MAINT. DOOR B2",
                "subLabel": "LOCKED FROM INSIDE",
                "appearFrameOffset": 10,
            },
            "evidenceCard": None,
            "screenData": None,
            "cliffhangerPoll": {
                "prompt": "WHERE DID SUBJECT 01 GO?",
                "optionA": "HE NEVER LEFT B2",
                "optionB": "CREW LET HIM IN",
            },
        },
    ]
    b2_compiled = _default_word_timings(b2_beats)
    b2_manifest = {
        "episodeId": "corridor_b2_ep1",
        "accountId": "acc_yt_main",
        "seriesId": "ser_sealed_b2",
        "title": "THE 19-SECOND BLIND SPOT",
        "episodeNumber": 1,
        "fps": 30,
        "audioMixFile": "",
        "cast": copy.deepcopy(b2_cast),
        **b2_compiled,
    }

    cyber_cast = {
        "analyst_k": {
            "id": "analyst_k",
            "name": "Kira Vance",
            "role": "Night Desk Analyst",
            "coatColor": "#1e293b",
            "trouserColor": "#0f172a",
            "skinTone": "#f1d2be",
            "heightScale": 0.96,
            "headgear": "cap",
            "accessory": "phone_glow",
            "voice": "ava",
        },
        "courier_09": {
            "id": "courier_09",
            "name": "Courier 09",
            "role": "Dead-Drop Runner",
            "coatColor": "#3f2e26",
            "trouserColor": "#18181b",
            "skinTone": "#8a583b",
            "heightScale": 1.02,
            "headgear": "hood",
            "accessory": "folder",
            "voice": "brian",
        },
    }
    cyber_beats = [
        {
            "id": "b1",
            "narration": "At 3:17 AM, Kira's dead terminal lit up with one unencrypted ping.",
            "speakerCastId": "analyst_k",
            "voice": "ava",
            "set": "office_control",
            "mood": "cold_cyan",
            "cameraPreset": "dolly_push",
            "sfxTrigger": "alert_chime",
            "roomTone": "office_ac",
            "pauseAfterMs": 200,
            "hudLeft": "DESK 07 · DISPATCH",
            "hudRight": "03:17:04 AM",
            "highlightWords": ["3:17", "UNENCRYPTED", "PING"],
            "actors": [
                {
                    "castId": "analyst_k",
                    "startPos": [-0.3, 0, -3.38],
                    "facingDeg": 180,
                    "mode": "sit_desk",
                }
            ],
            "telemetryPin": {
                "targetType": "actor",
                "castId": "analyst_k",
                "label": "KIRA VANCE",
                "subLabel": "SIGNAL 404 LOCK",
                "appearFrameOffset": 8,
            },
            "evidenceCard": None,
            "screenData": {
                "title": "RELAY 404 PACKET",
                "value": "NODE: ALLEY_09",
                "sub": "PAYLOAD VERIFIED",
                "accent": "#ef4444",
            },
            "cliffhangerPoll": None,
        },
        {
            "id": "b2",
            "narration": "Two blocks north, Courier 09 waited under the only working streetlamp.",
            "speakerCastId": "courier_09",
            "voice": "brian",
            "set": "alley_street",
            "mood": "amber_street",
            "cameraPreset": "pan_sweep",
            "sfxTrigger": "sub_drop",
            "roomTone": "rain_night",
            "pauseAfterMs": 260,
            "hudLeft": "SECTOR 09 · ALLEY",
            "hudRight": "DROP CONFIRMED",
            "highlightWords": ["COURIER", "STREETLIGHT"],
            "actors": [
                {
                    "castId": "courier_09",
                    "startPos": [-0.8, 0, -6.5],
                    "endPos": [-0.5, 0, -4.8],
                    "facingDeg": 15,
                    "mode": "walk",
                }
            ],
            "telemetryPin": {
                "targetType": "actor",
                "castId": "courier_09",
                "label": "COURIER 09",
                "subLabel": "SEALED FOLDER",
                "appearFrameOffset": 10,
            },
            "evidenceCard": {
                "eyebrow": "DROP COORDS · 03:18 AM",
                "headline": "Envelope signed in KIRA'S HANDWRITING",
                "highlightSpan": "KIRA'S HANDWRITING",
                "stampText": "SIGNAL 404",
                "stampColor": "#f59e0b",
            },
            "screenData": None,
            "cliffhangerPoll": {
                "prompt": "WHO SENT THE FOLDER?",
                "optionA": "KIRA FROM THE FUTURE",
                "optionB": "AN INSIDE IMPERSONATOR",
            },
        },
    ]
    cyber_compiled = _default_word_timings(cyber_beats)
    cyber_manifest = {
        "episodeId": "signal_404_ep1",
        "accountId": "acc_ig_noir",
        "seriesId": "ser_signal_404",
        "title": "THE 3:17 AM DISPATCH",
        "episodeNumber": 1,
        "fps": 30,
        "audioMixFile": "",
        "cast": copy.deepcopy(cyber_cast),
        **cyber_compiled,
    }

    now = _now_iso()
    return {
        "schemaVersion": 1,
        "updatedAt": now,
        "accounts": [
            {
                "id": "acc_yt_main",
                "handle": "@SublevelFiles",
                "platform": "YT",
                "displayName": "Sublevel Files (YT Shorts)",
                "niche": "Infrastructural mysteries, transit vanishings & architectural forensics",
                "defaultVoice": "andrew",
                "createdAt": now,
                "series": [
                    {
                        "id": "ser_sealed_b2",
                        "title": "The Sealed B2 File",
                        "premise": "A serialized forensic documentary tracking a passenger who entered a blind spot on Subway Platform B2 and never surfaced.",
                        "genreTone": "Tense, forensic, deadpan late-night investigative documentary",
                        "targetDurationSec": 35,
                        "plannedParts": None,
                        "storyStatus": "ongoing",
                        "defaultSet": "subway_corridor",
                        "defaultMood": "cold_cyan",
                        "viewerTopComment": "Check who had master keycard access to Door B2 between 2:10 and 2:20 AM.",
                        "loreFacts": [
                            "At 2:14:09 AM, Camera 04 filmed Subject 01 walking down Corridor B2 carrying a metal briefcase.",
                            "Camera 03 is angled 19 seconds down-platform, creating a 3.2-meter blind zone around Door B2.",
                            "Det. Hale inspected Door B2 at dawn and discovered fresh thermal grease inside the latch.",
                        ],
                        "unresolvedThreads": [
                            "Who disabled the B2 keypad tamper log at 02:14:15 AM?",
                            "Where did Subject 01's briefcase end up?",
                        ],
                        "locationsSeen": ["subway_corridor", "office_control", "isometric_cutaway"],
                        "cast": b2_cast,
                        "episodes": [
                            {
                                "id": "corridor_b2_ep1",
                                "episodeNumber": 1,
                                "title": "THE 19-SECOND BLIND SPOT",
                                "createdAt": now,
                                "status": "draft",
                                "hookHeadline": "He entered a 19-second camera blind spot — and vanished.",
                                "logline": "Camera 04 catches Subject 01 entering Corridor B2 seconds before an unexplained optical drop.",
                                "summary": "Subject 01 walked toward Maintenance Door B2 during a 19-second blind spot while Det. Hale reviewed Station Control Logs.",
                                "beats": b2_beats,
                                "audioMixFile": "",
                                "lastExportMp4": "",
                                "qaReport": None,
                                "manifest": b2_manifest,
                            }
                        ],
                        "activeDraft": {
                            "episodeId": "corridor_b2_ep1",
                            "episodeNumber": 1,
                            "title": "THE 19-SECOND BLIND SPOT",
                            "endingMode": "cliffhanger",
                            "logline": "Camera 04 catches Subject 01 entering Corridor B2 before a 19-second optical drop.",
                            "hooks": [],
                            "criticNotes": None,
                            "beats": b2_beats,
                            "manifest": b2_manifest,
                        },
                    }
                ],
            },
            {
                "id": "acc_ig_noir",
                "handle": "@MidnightDossier",
                "platform": "IG",
                "displayName": "Midnight Dossier (Reels)",
                "niche": "Late-night cyber espionage, dead-drop dossiers & rain-slick alley mysteries",
                "defaultVoice": "ava",
                "createdAt": now,
                "series": [
                    {
                        "id": "ser_signal_404",
                        "title": "Signal 404",
                        "premise": "Night desk analyst Kira Vance intercepts encrypted coordinates leading to dead drops stamped with her own signature.",
                        "genreTone": "Noir cyber-thriller documentary, punchy clock-ticking stakes",
                        "targetDurationSec": 35,
                        "plannedParts": None,
                        "storyStatus": "ongoing",
                        "defaultSet": "office_control",
                        "defaultMood": "amber_street",
                        "viewerTopComment": "Why was Kira's handwriting already on the sealed folder?",
                        "loreFacts": [
                            "At 3:17:04 AM, Terminal 07 received an unencrypted packet pinned to Alley Sector 09.",
                            "Courier 09 waited beneath the streetlamp holding an envelope bearing Kira's own handwritten seal.",
                        ],
                        "unresolvedThreads": [
                            "Who forged Kira Vance's signature before Terminal 07 even pinged?",
                        ],
                        "locationsSeen": ["office_control", "alley_street"],
                        "cast": cyber_cast,
                        "episodes": [
                            {
                                "id": "signal_404_ep1",
                                "episodeNumber": 1,
                                "title": "THE 3:17 AM DISPATCH",
                                "createdAt": now,
                                "status": "draft",
                                "hookHeadline": "She tracked a 3:17 AM leak straight to her own signature.",
                                "logline": "Kira intercepts a dead-drop ping in Sector 09 and finds her own handwriting on the courier folder.",
                                "summary": "Analyst Kira Vance traced Relay 404 to Alley Sector 09 where Courier 09 held a folder signed in Kira's own handwriting.",
                                "beats": cyber_beats,
                                "audioMixFile": "",
                                "lastExportMp4": "",
                                "qaReport": None,
                                "manifest": cyber_manifest,
                            }
                        ],
                        "activeDraft": {
                            "episodeId": "signal_404_ep1",
                            "episodeNumber": 1,
                            "title": "THE 3:17 AM DISPATCH",
                            "logline": "Kira intercepts a dead-drop ping in Sector 09 and finds her own handwriting on the courier folder.",
                            "hooks": [],
                            "criticNotes": None,
                            "beats": cyber_beats,
                            "manifest": cyber_manifest,
                        },
                    }
                ],
            },
        ],
    }


def _atomic_write_json(path: str, payload: Dict[str, Any]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = f"{path}.{uuid.uuid4().hex[:8]}.tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)


def create_backup(vault: Dict[str, Any], reason: str = "auto") -> str:
    """Write a timestamped snapshot into backups/ and prune old files beyond MAX_BACKUPS."""
    ensure_dirs()
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    clean_reason = re.sub(r"[^a-zA-Z0-9_-]+", "_", reason)[:28] or "snap"
    fname = f"vault_{stamp}_{clean_reason}.json"
    fpath = os.path.join(BACKUPS_DIR, fname)
    _atomic_write_json(fpath, vault)

    snaps = sorted(glob.glob(os.path.join(BACKUPS_DIR, "vault_*.json")))
    for old in snaps[:-MAX_BACKUPS]:
        try:
            os.remove(old)
        except OSError:
            pass
    return fname


def load_vault() -> Dict[str, Any]:
    ensure_dirs()
    with _LOCK:
        _load_history_locked()
        if not os.path.isfile(VAULT_PATH):
            seeded = _seed_vault()
            seeded["vaultRevision"] = 1
            _atomic_write_json(VAULT_PATH, seeded)
            create_backup(seeded, "initial_seed")
            return seeded
        with open(VAULT_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
        if "accounts" not in data:
            raise ValueError("Corrupt vault.json: missing accounts list")
        data.setdefault("vaultRevision", 1)
        for acc in data.get("accounts") or []:
            for ser in acc.get("series") or []:
                if "plannedParts" not in ser:
                    ser["plannedParts"] = None
                ser.setdefault("storyStatus", "ongoing")
                if isinstance(ser.get("activeDraft"), dict):
                    ser["activeDraft"].setdefault("endingMode", "cliffhanger")
        return data


def _find_series_in_vault(vault: Dict[str, Any], series_id: str):
    for acc in vault.get("accounts") or []:
        for idx, ser in enumerate(acc.get("series") or []):
            if ser.get("id") == series_id:
                return acc, idx, ser
    return None, -1, None


def undo_depth(series_id: str = "") -> int:
    with _LOCK:
        _load_history_locked()
        if series_id and series_id in _SERIES_UNDO:
            return len(_SERIES_UNDO[series_id])
        if series_id:
            return 0
        return len(_UNDO_STACK)


def redo_depth(series_id: str = "") -> int:
    with _LOCK:
        _load_history_locked()
        if series_id and series_id in _SERIES_REDO:
            return len(_SERIES_REDO[series_id])
        if series_id:
            return 0
        return len(_REDO_STACK)


def undo_last(series_id: str = "") -> Dict[str, Any]:
    """Revert the most recent mutation (per-series when series_id provided)."""
    with _LOCK:
        _load_history_locked()
        if series_id:
            stack = _SERIES_UNDO.get(series_id) or []
            if not stack:
                raise ValueError("Nothing left to undo for this project")
            vault = load_vault()
            acc, idx, cur_ser = _find_series_in_vault(vault, series_id)
            if acc is None or cur_ser is None:
                raise KeyError(f"Series not found: {series_id}")
            rstack = _SERIES_REDO.setdefault(series_id, [])
            rstack.append(copy.deepcopy(cur_ser))
            del rstack[:-MAX_HISTORY]
            prev_ser = stack.pop()
            acc["series"][idx] = prev_ser
            _save_history_locked()
            return save_vault(vault, backup_reason=None, record_undo=False, clear_redo=False)

        if not _UNDO_STACK:
            raise ValueError("Nothing left to undo")
        if os.path.isfile(VAULT_PATH):
            try:
                with open(VAULT_PATH, "r", encoding="utf-8") as f:
                    cur = json.load(f)
                if isinstance(cur, dict) and "accounts" in cur:
                    _REDO_STACK.append(cur)
                    del _REDO_STACK[:-MAX_HISTORY]
            except Exception:
                pass
        prev_state = _UNDO_STACK.pop()
        _save_history_locked()
        return save_vault(prev_state, backup_reason=None, record_undo=False, clear_redo=False)


def redo_last(series_id: str = "") -> Dict[str, Any]:
    """Re-apply the most recently undone mutation (per-series when series_id provided)."""
    with _LOCK:
        _load_history_locked()
        if series_id:
            rstack = _SERIES_REDO.get(series_id) or []
            if not rstack:
                raise ValueError("Nothing left to redo for this project")
            vault = load_vault()
            acc, idx, cur_ser = _find_series_in_vault(vault, series_id)
            if acc is None or cur_ser is None:
                raise KeyError(f"Series not found: {series_id}")
            stack = _SERIES_UNDO.setdefault(series_id, [])
            stack.append(copy.deepcopy(cur_ser))
            del stack[:-MAX_HISTORY]
            next_ser = rstack.pop()
            acc["series"][idx] = next_ser
            _save_history_locked()
            return save_vault(vault, backup_reason=None, record_undo=False, clear_redo=False)

        if not _REDO_STACK:
            raise ValueError("Nothing left to redo")
        if os.path.isfile(VAULT_PATH):
            try:
                with open(VAULT_PATH, "r", encoding="utf-8") as f:
                    cur = json.load(f)
                if isinstance(cur, dict) and "accounts" in cur:
                    _UNDO_STACK.append(cur)
                    del _UNDO_STACK[:-MAX_HISTORY]
            except Exception:
                pass
        next_state = _REDO_STACK.pop()
        _save_history_locked()
        return save_vault(next_state, backup_reason=None, record_undo=False, clear_redo=False)


def save_vault(
    vault: Dict[str, Any],
    backup_reason: Optional[str] = None,
    record_undo: bool = True,
    clear_redo: bool = True,
    series_id: str = "",
) -> Dict[str, Any]:
    ensure_dirs()
    with _LOCK:
        _load_history_locked()
        prev_rev = int(vault.get("vaultRevision") or 0)
        if record_undo and os.path.isfile(VAULT_PATH):
            try:
                with open(VAULT_PATH, "r", encoding="utf-8") as f:
                    prev = json.load(f)
                if isinstance(prev, dict) and "accounts" in prev:
                    prev_rev = max(prev_rev, int(prev.get("vaultRevision") or 1))
                    if series_id:
                        _, _, prev_ser = _find_series_in_vault(prev, series_id)
                        if prev_ser is not None:
                            s_undo = _SERIES_UNDO.setdefault(series_id, [])
                            s_undo.append(prev_ser)
                            if len(s_undo) > MAX_HISTORY:
                                del s_undo[:-MAX_HISTORY]
                            if clear_redo:
                                _SERIES_REDO[series_id] = []
                    else:
                        _UNDO_STACK.append(prev)
                        if len(_UNDO_STACK) > MAX_HISTORY:
                            del _UNDO_STACK[:-MAX_HISTORY]
                        if clear_redo:
                            _REDO_STACK.clear()
                    _save_history_locked()
            except Exception:
                pass
        def _scrub_data_uris(node: Any) -> Any:
            if isinstance(node, dict):
                return {k: _scrub_data_uris(v) for k, v in node.items()}
            if isinstance(node, list):
                return [_scrub_data_uris(x) for x in node]
            if isinstance(node, str) and node.startswith("data:") and len(node) > 8192:
                return ""
            return node

        vault = _scrub_data_uris(vault)
        vault["vaultRevision"] = prev_rev + 1
        vault["updatedAt"] = _now_iso()
        _atomic_write_json(VAULT_PATH, vault)
        try:
            from .storage import mirror_vault_to_drive
            mirror_vault_to_drive(vault)
        except Exception:
            pass
        if backup_reason:
            create_backup(vault, backup_reason)
        for cb in _REV_LISTENERS:
            try:
                cb(vault["vaultRevision"])
            except Exception:
                pass
        return vault


def list_backups() -> List[Dict[str, Any]]:
    ensure_dirs()
    items = []
    for path in sorted(glob.glob(os.path.join(BACKUPS_DIR, "vault_*.json")), reverse=True):
        st = os.stat(path)
        items.append({
            "filename": os.path.basename(path),
            "sizeBytes": st.st_size,
            "modifiedAt": datetime.fromtimestamp(st.st_mtime, timezone.utc).replace(microsecond=0).isoformat(),
        })
    return items


def restore_backup(filename: str) -> Dict[str, Any]:
    safe_name = os.path.basename(filename)
    path = os.path.join(BACKUPS_DIR, safe_name)
    if not os.path.isfile(path):
        raise FileNotFoundError(f"Backup not found: {safe_name}")
    with _LOCK:
        if os.path.isfile(VAULT_PATH):
            create_backup(load_vault(), "pre_restore_safety")
        with open(path, "r", encoding="utf-8") as f:
            restored = json.load(f)
        if not isinstance(restored, dict) or not isinstance(restored.get("accounts"), list):
            raise ValueError("Invalid backup structure")
        return save_vault(restored, backup_reason=None)


def import_vault_bundle(bundle: Dict[str, Any], mode: str = "replace") -> Dict[str, Any]:
    if not isinstance(bundle, dict) or not isinstance(bundle.get("accounts"), list):
        raise ValueError("Invalid Vault bundle: expected JSON object with 'accounts' list")
    with _LOCK:
        current = load_vault()
        create_backup(current, "pre_import_safety")
        if mode == "merge":
            by_id = {a["id"]: a for a in current["accounts"]}
            for acc in bundle["accounts"]:
                acc_id = acc.get("id")
                if acc_id in by_id:
                    target_acc = by_id[acc_id]
                    existing_ser_ids = {s.get("id") for s in target_acc.get("series", [])}
                    for ser in acc.get("series", []):
                        if ser.get("id") not in existing_ser_ids:
                            target_acc.setdefault("series", []).append(copy.deepcopy(ser))
                            existing_ser_ids.add(ser.get("id"))
                else:
                    acc_copy = copy.deepcopy(acc)
                    current["accounts"].append(acc_copy)
                    by_id[acc_id] = acc_copy
            return save_vault(current, backup_reason="merged_import")
        return save_vault(copy.deepcopy(bundle), backup_reason="replaced_import")


def find_account_series(vault: Dict[str, Any], account_id: str, series_id: Optional[str] = None):
    acc = next((a for a in vault["accounts"] if a["id"] == account_id), None)
    if not acc:
        raise KeyError(f"Account not found: {account_id}")
    if series_id is None:
        return acc, None
    ser = next((s for s in acc["series"] if s["id"] == series_id), None)
    if not ser:
        raise KeyError(f"Series not found: {series_id}")
    return acc, ser


def compute_render_sig(manifest_or_beats: Any, audio_mix_file: str = "") -> str:
    """Deterministic SHA256 signature of beats/shots + audio + scene artwork for dirty-render detection."""
    if isinstance(manifest_or_beats, dict):
        items = manifest_or_beats.get("shots") or manifest_or_beats.get("beats") or []
        audio = audio_mix_file or str(manifest_or_beats.get("audioMixFile") or "")
    elif isinstance(manifest_or_beats, list):
        items = manifest_or_beats
        audio = audio_mix_file
    else:
        items = []
        audio = audio_mix_file
    # Same ordered columns as dashboard/utils/renderSignature.ts. Use source URLs before preview caching.
    manifest = manifest_or_beats if isinstance(manifest_or_beats, dict) else {}
    cast = manifest.get("cast") or {}
    cast_keys = "name role physicalTraits signatureAttire iconicMarkers customPrompt regenCount designEpisodeId coatColor skinTone hairStyle accentColor activeVisualTraits".split()
    shot_keys = "beatId narration startFrame endFrame set visualMode visualType sceneAssetUrl clipVideoUrl worldBackdrop shotScale sceneDirective cameraMotion expression presentCastIds speakerCastId labelTape moodGrade".split()
    actors = [[cid, *(cast[cid].get(key) for key in cast_keys)] for cid in sorted(cast)]
    shots = [[shot.get(key) for key in shot_keys] for shot in items if isinstance(shot, dict)]
    payload = json.dumps([audio, manifest.get("hookHeadline"), actors, shots], separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:20]


def compile_manifest_from_beats(
    account_id: str,
    series: Dict[str, Any],
    episode_id: str,
    episode_number: int,
    title: str,
    beats: List[Dict[str, Any]],
    audio_mix_file: str = "",
) -> Dict[str, Any]:
    compiled = _default_word_timings(beats, fps=30)
    draft = series.get("activeDraft") or {}
    prev_still = draft.get("prevClimaxStillUrl") or ""
    if episode_id and episode_id in str(prev_still):
        prev_still = ""
    if not prev_still:
        prev_still = resolve_prev_climax_still(series, episode_number, episode_id)
    prev_manifest = draft.get("manifest") if isinstance(draft.get("manifest"), dict) else {}
    return {
        "episodeId": episode_id,
        "accountId": account_id,
        "seriesId": series["id"],
        "title": title,
        "episodeNumber": episode_number,
        "endingMode": draft.get("endingMode") or "cliffhanger",
        "recapLine": draft.get("recapLine") or "",
        "prevClimaxStillUrl": prev_still,
        "hookHeadline": draft.get("hookHeadline") or "",
        "coverHeadline": draft.get("coverHeadline") or (draft.get("publishKit") or {}).get("coverHeadline") or title,
        "coldOpenEndFrame": int(draft.get("coldOpenEndFrame") or 0),
        "worldStyleBible": copy.deepcopy(draft.get("worldStyleBible") or series.get("worldStyleBible") or prev_manifest.get("worldStyleBible")),
        "lastRenderSig": str(draft.get("lastRenderSig") or prev_manifest.get("lastRenderSig") or ""),
        "locationStates": copy.deepcopy(series.get("locationStates") or {}),
        "fps": 30,
        "audioMixFile": audio_mix_file,
        "cast": {k: sanitize_character(v) for k, v in (series.get("cast") or {}).items()},
        **compiled,
    }


def add_account(
    handle: str,
    platform: str = "YT",
    display_name: str = "",
    niche: str = "Viral Visual Storytelling",
    default_voice: str = "andrew",
    initial_series_title: str = "Untitled Story",
    initial_series_premise: str = "",
    story_format: str = "story_explainer",
    visual_style: str = "auto",
    custom_format_note: str = "",
) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        acc_id = slug_id(handle, "acc")
        while any(a["id"] == acc_id for a in vault["accounts"]):
            acc_id = f"{acc_id}_{uuid.uuid4().hex[:4]}"
        ser_id = slug_id(initial_series_title, "ser")
        starter_beats = [
            {
                "id": "b1",
                "narration": initial_series_premise or f"{initial_series_title} opens on the moment everything shifted.",
                "speakerCastId": "narrator",
                "voice": default_voice if default_voice in ALLOWED_VOICES else "andrew",
                "set": "apartment_night",
                "mood": "amber_street",
                "cameraPreset": "dolly_push",
                "visualType": "scene_2d",
                "visualMode": "ai_scene",
                "shotGroupId": "sg_1",
                "sceneDirective": initial_series_premise or f"{initial_series_title} opening establishing frame",
                "presentCastIds": [],
                "sfxTrigger": "shutter",
                "roomTone": "office_ac",
                "pauseAfterMs": 90,
                "hudLeft": initial_series_title[:20].upper(),
                "hudRight": "PART 01",
                "highlightWords": [],
                "actors": [],
                "telemetryPin": None,
                "evidenceCard": None,
                "screenData": None,
                "cliffhangerPoll": None,
            }
        ]
        now = _now_iso()
        new_ser = {
            "id": ser_id,
            "title": initial_series_title,
            "premise": initial_series_premise or f"Vertical short-form story series for {handle}.",
            "genreTone": custom_format_note or "Viral visual storytelling",
            "targetDurationSec": 45,
            "plannedParts": 3,
            "storyStatus": "ongoing",
            "storyFormat": story_format if story_format in ALLOWED_STORY_FORMATS else "story_explainer",
            "visualStyle": visual_style or "auto",
            "customFormatNote": custom_format_note or "",
            "defaultSet": "auto",
            "defaultMood": "auto",
            "worldStyleBible": None,
            "viewerTopComment": "",
            "loreFacts": [],
            "unresolvedThreads": [],
            "locationsSeen": [],
            "cast": {},
            "episodes": [],
            "activeDraft": {
                "episodeId": f"{ser_id}_ep1",
                "episodeNumber": 1,
                "title": f"{initial_series_title.upper()} · EP 1",
                "logline": "Starter episode waiting for Showrunner script generation.",
                "hooks": [],
                "criticNotes": None,
                "beats": starter_beats,
                "manifest": {},
            },
        }
        new_ser["activeDraft"]["manifest"] = compile_manifest_from_beats(
            acc_id, new_ser, new_ser["activeDraft"]["episodeId"], 1, new_ser["activeDraft"]["title"], starter_beats
        )
        vault["accounts"].append({
            "id": acc_id,
            "handle": handle if handle.startswith("@") else f"@{handle}",
            "platform": "IG" if str(platform).upper() == "IG" else "YT",
            "displayName": display_name or handle,
            "niche": niche or "Viral Visual Storytelling",
            "defaultVoice": default_voice if default_voice in ALLOWED_VOICES else "andrew",
            "createdAt": now,
            "series": [new_ser],
        })
        save_vault(vault, backup_reason=f"add_account_{acc_id}")
        return vault


def add_series(
    account_id: str,
    title: str,
    premise: str,
    genre_tone: str = "Viral visual storytelling",
    default_set: str = "auto",
    default_mood: str = "auto",
    target_duration_sec: int = 45,
    planned_parts: Optional[int] = None,
    story_format: str = "story_explainer",
    visual_style: str = "auto",
    custom_format_note: str = "",
) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        acc, _ = find_account_series(vault, account_id)
        ser_id = slug_id(title, "ser")
        while any(s["id"] == ser_id for s in acc["series"]):
            ser_id = f"{ser_id}_{uuid.uuid4().hex[:4]}"
        cast: Dict[str, Any] = {}
        starter_set = default_set if default_set in ALLOWED_SETS else "apartment_night"
        starter_mood = default_mood if default_mood in ALLOWED_MOODS else "amber_street"
        starter_beats = [
            {
                "id": "b1",
                "narration": premise or f"{title} opens on an unexpected turning point.",
                "speakerCastId": "narrator",
                "voice": acc.get("defaultVoice", "andrew"),
                "set": starter_set,
                "mood": starter_mood,
                "cameraPreset": "dolly_push",
                "visualType": "scene_2d",
                "visualMode": "ai_scene",
                "shotGroupId": "sg_1",
                "sceneDirective": premise or f"{title} opening establishing scene",
                "presentCastIds": [],
                "expression": "focused",
                "framing": "medium",
                "sfxTrigger": "shutter",
                "roomTone": "subway_hum",
                "pauseAfterMs": 90,
                "hudLeft": title[:20].upper(),
                "hudRight": "PART 01",
                "highlightWords": [],
                "actors": [],
                "telemetryPin": None,
                "editorialCard": None,
                "stakesHud": None,
                "commentCard": None,
                "evidenceCard": None,
                "screenData": None,
                "cliffhangerPoll": None,
            }
        ]
        new_ser = {
            "id": ser_id,
            "title": title,
            "premise": premise or f"{title} short-form story.",
            "genreTone": custom_format_note or genre_tone,
            "targetDurationSec": max(15, min(58, int(target_duration_sec or 45))),
            "plannedParts": int(planned_parts) if planned_parts in (3, 5) else None,
            "storyStatus": "ongoing",
            "storyFormat": story_format if story_format in ALLOWED_STORY_FORMATS else "story_explainer",
            "visualStyle": visual_style or "auto",
            "customFormatNote": custom_format_note or "",
            "defaultSet": default_set if (default_set == "auto" or default_set in ALLOWED_SETS) else "auto",
            "defaultMood": default_mood if (default_mood == "auto" or default_mood in ALLOWED_MOODS) else "auto",
            "worldStyleBible": None,
            "viewerTopComment": "",
            "loreFacts": [],
            "unresolvedThreads": [],
            "locationsSeen": [],
            "cast": cast,
            "episodes": [],
            "activeDraft": {
                "episodeId": f"{ser_id}_ep1",
                "episodeNumber": 1,
                "title": f"{title.upper()} · EP 1",
                "logline": "Starter beat ready for AI Showrunner draft.",
                "hooks": [],
                "criticNotes": None,
                "beats": starter_beats,
                "manifest": {},
            },
        }
        new_ser["activeDraft"]["manifest"] = compile_manifest_from_beats(
            account_id, new_ser, new_ser["activeDraft"]["episodeId"], 1, new_ser["activeDraft"]["title"], starter_beats
        )
        acc["series"].append(new_ser)
        save_vault(vault, backup_reason=f"add_series_{ser_id}")
        return vault


def sanitize_character(raw: Dict[str, Any]) -> Dict[str, Any]:
    cid = slug_id(raw.get("id") or raw.get("name") or "char", "char") if not raw.get("id") else re.sub(r"[^a-zA-Z0-9_-]", "_", str(raw["id"]))
    default_mug_disk = os.path.join(FERN_ASSETS_DIR, "mugshots", f"{cid}.png")
    explicit_mug = str(raw.get("mugshotUrl") or "").strip()
    mug_url = explicit_mug if explicit_mug else (f"/fern_assets/mugshots/{cid}.png" if os.path.isfile(default_mug_disk) else "")
    physical = str(raw.get("physicalTraits") or "")[:240]
    attire = str(raw.get("signatureAttire") or "")[:240]
    markers = [str(x).strip()[:80] for x in (raw.get("iconicMarkers") or []) if str(x).strip()][:10]
    combined_base = "; ".join(
        part for part in [
            physical,
            f"wearing {attire}" if attire else "",
            f"iconic markers: {', '.join(markers)}" if markers else "",
        ] if part
    )
    custom_prompt = str(raw.get("customPrompt") or raw.get("customPromptNotes") or "")[:280]
    approval = raw.get("approvalStatus")
    if approval not in ("pending", "approved"):
        approval = "approved" if raw.get("lockedReference") else "pending"
    return {
        "id": cid,
        "name": str(raw.get("name") or cid)[:40],
        "role": str(raw.get("role") or "Recurring Cast")[:48],
        "coatColor": clamp_noir_hex(str(raw.get("coatColor") or "#1e293b"), "#1e293b"),
        "trouserColor": clamp_noir_hex(str(raw.get("trouserColor") or "#131924"), "#131924", max_sat=0.55, max_val=0.45),
        "skinTone": str(raw.get("skinTone") or "#e2b698"),
        "accentColor": clamp_noir_hex(str(raw.get("accentColor") or "#38bdf8"), "#38bdf8", max_sat=0.72, max_val=0.78),
        "heightScale": round(max(0.86, min(1.16, float(raw.get("heightScale") or 1.0))), 2),
        "headgear": raw.get("headgear") if raw.get("headgear") in ALLOWED_HEADGEAR else "none",
        "accessory": raw.get("accessory") if raw.get("accessory") in ALLOWED_ACCESSORY else "none",
        "faceStyle": raw.get("faceStyle") if raw.get("faceStyle") in ALLOWED_FACE_STYLES else "minimal_eyes",
        "hairStyle": raw.get("hairStyle") if raw.get("hairStyle") in ALLOWED_HAIR_STYLES else "none",
        "eyewear": raw.get("eyewear") if raw.get("eyewear") in ALLOWED_EYEWEAR else "none",
        "outfitStyle": raw.get("outfitStyle") if raw.get("outfitStyle") in ALLOWED_OUTFIT_STYLES else "trench_coat",
        "rigModel": raw.get("rigModel") if raw.get("rigModel") in ALLOWED_RIG_MODELS else "auto",
        "mugshotUrl": mug_url,
        "voice": raw.get("voice") if raw.get("voice") in ALLOWED_VOICES else "andrew",
        "archetype": str(raw.get("archetype") or "modern")[:40],
        "physicalTraits": physical,
        "signatureAttire": attire,
        "iconicMarkers": markers,
        "visualPrompt": str(raw.get("visualPrompt") or custom_prompt or combined_base)[:360],
        "regenCount": int(raw.get("regenCount") or 0),
        "designEpisodeId": str(raw.get("designEpisodeId") or ""),
        "customPrompt": custom_prompt,
        "customPromptNotes": custom_prompt,
        "lockedReference": bool(raw.get("lockedReference", approval == "approved")),
        "approvalStatus": approval,
        "baseAppearance": (combined_base or str(raw.get("baseAppearance") or ""))[:320],
        "referenceImageUrl": str(raw.get("referenceImageUrl") or ""),
        "activeVisualTraits": [str(x).strip()[:60] for x in (raw.get("activeVisualTraits") or []) if str(x).strip()][:8],
    }


def upsert_character(account_id: str, series_id: str, char_data: Dict[str, Any]) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        clean = sanitize_character(char_data)
        ser.setdefault("cast", {})[clean["id"]] = clean
        draft = ser.get("activeDraft")
        if draft and isinstance(draft.get("manifest"), dict):
            draft["manifest"].setdefault("cast", {})[clean["id"]] = clean
        save_vault(vault, backup_reason=f"cast_{clean['id']}")
        return vault


def delete_character(account_id: str, series_id: str, cast_id: str) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        if len(ser.get("cast", {})) <= 0:
            raise ValueError("No characters left to delete")
        ser["cast"].pop(cast_id, None)
        draft = ser.get("activeDraft")
        if draft and isinstance(draft.get("manifest"), dict) and isinstance(draft["manifest"].get("cast"), dict):
            draft["manifest"]["cast"].pop(cast_id, None)
        save_vault(vault, backup_reason=f"del_cast_{cast_id}")
        return vault


def delete_series(account_id: str, series_id: str) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        acc, _ = find_account_series(vault, account_id, series_id)
        acc["series"] = [s for s in acc.get("series", []) if s.get("id") != series_id]
        save_vault(vault, backup_reason=f"del_series_{series_id}")
        return vault


def update_series_memory(account_id: str, series_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        for key in ("title", "premise", "genreTone", "viewerTopComment", "defaultSet", "defaultMood", "visualStyle", "customFormatNote"):
            if key in updates and updates[key] is not None:
                ser[key] = str(updates[key])
        if "targetDurationSec" in updates and updates["targetDurationSec"] is not None:
            ser["targetDurationSec"] = max(15, min(58, int(updates["targetDurationSec"])))
        if "plannedParts" in updates:
            pp = updates["plannedParts"]
            ser["plannedParts"] = max(1, min(50, int(pp))) if pp is not None else None
        if "storyStatus" in updates and updates["storyStatus"] in ("ongoing", "completed"):
            ser["storyStatus"] = updates["storyStatus"]
        if "projectStatus" in updates and updates["projectStatus"] in ("in_progress", "not_posted", "posted"):
            ser["projectStatus"] = updates["projectStatus"]
        if "storyFormat" in updates and updates["storyFormat"] in ALLOWED_STORY_FORMATS:
            ser["storyFormat"] = updates["storyFormat"]
        for list_key in ("loreFacts", "unresolvedThreads", "locationsSeen"):
            if list_key in updates and isinstance(updates[list_key], list):
                ser[list_key] = [str(x).strip() for x in updates[list_key] if str(x).strip()]
        if "pronunciationMap" in updates and isinstance(updates["pronunciationMap"], dict):
            ser["pronunciationMap"] = {
                str(k).strip(): str(v).strip()
                for k, v in updates["pronunciationMap"].items()
                if str(k).strip() and str(v).strip()
            }
        if "locationStates" in updates and isinstance(updates["locationStates"], dict):
            ser["locationStates"] = copy.deepcopy(updates["locationStates"])
        if "signatureProps" in updates and isinstance(updates["signatureProps"], dict):
            ser["signatureProps"] = copy.deepcopy(updates["signatureProps"])
        for obj_key in ("blueprint", "styleProfile", "lastWinnerChoice", "worldStyleBible"):
            if obj_key in updates and isinstance(updates[obj_key], dict):
                ser[obj_key] = copy.deepcopy(updates[obj_key])
        for arr_key in ("hudWidgets", "runningGags"):
            if arr_key in updates and isinstance(updates[arr_key], list):
                ser[arr_key] = copy.deepcopy(updates[arr_key])
        if "characterVisualState" in updates and isinstance(updates["characterVisualState"], dict):
            ser["characterVisualState"] = copy.deepcopy(updates["characterVisualState"])
        save_vault(vault, backup_reason="update_memory", series_id=series_id)
        return vault


def save_active_draft(
    account_id: str,
    series_id: str,
    draft: Dict[str, Any],
    backup_reason: Optional[str] = None,
    expected_version: Optional[int] = None,
    edited_by: str = "",
) -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        cur_draft = ser.get("activeDraft") or {}
        cur_version = int(cur_draft.get("version") or 1)
        if expected_version is not None and int(expected_version) != cur_version:
            raise DraftConflictError(cur_draft, int(expected_version), cur_version)
        next_draft = copy.deepcopy(draft)
        next_draft["version"] = cur_version + 1
        next_draft["updatedAt"] = _now_iso()
        if edited_by:
            next_draft["editedBy"] = edited_by
        ser["activeDraft"] = next_draft
        save_vault(vault, backup_reason=backup_reason, series_id=series_id)
        return vault


def save_draft_and_cast(
    account_id: str,
    series_id: str,
    draft: Dict[str, Any],
    new_chars: Optional[List[Dict[str, Any]]] = None,
    backup_reason: Optional[str] = None,
    edited_by: str = "",
    world_style_bible: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Atomically persist newly suggested cast, worldStyleBible + activeDraft under a single lock."""
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        if world_style_bible and isinstance(world_style_bible, dict):
            ser["worldStyleBible"] = copy.deepcopy(world_style_bible)
        if new_chars:
            cast = ser.setdefault("cast", {})
            for raw_char in new_chars:
                clean = sanitize_character(raw_char)
                cast[clean["id"]] = clean
        cur_version = int((ser.get("activeDraft") or {}).get("version") or 1)
        next_draft = copy.deepcopy(draft)
        next_draft["version"] = cur_version + 1
        next_draft["updatedAt"] = _now_iso()
        if edited_by:
            next_draft["editedBy"] = edited_by
        ser["activeDraft"] = next_draft
        save_vault(vault, backup_reason=backup_reason, series_id=series_id)
        return vault


def commit_episode_record(
    account_id: str,
    series_id: str,
    title: str,
    summary: str,
    new_lore_facts: List[str],
    resolved_threads: List[str],
    new_threads: List[str],
    status: str = "rendered",
    audio_mix_file: str = "",
    last_export_mp4: str = "",
    qa_report: Optional[Dict[str, Any]] = None,
    cover_image_file: str = "",
    climax_still_file: str = "",
    publish_kit: Optional[Dict[str, Any]] = None,
    last_render_sig: str = "",
) -> Dict[str, Any]:
    """Archive finished episode & update persistent loreFacts/unresolvedThreads for next episode."""
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        draft = ser.get("activeDraft") or {}
        ep_id = draft.get("episodeId") or slug_id(title, "ep")
        ep_num = int(draft.get("episodeNumber") or (len(ser.get("episodes", [])) + 1))
        render_sig = last_render_sig or (compute_render_sig(draft.get("manifest") or draft.get("beats") or [], audio_mix_file) if last_export_mp4 else "")
        norm_mp4 = last_export_mp4.replace("\\", "/")
        rel_mp4_url = norm_mp4[norm_mp4.rfind("/exports/"):] if "/exports/" in norm_mp4 else (last_export_mp4 if last_export_mp4.startswith(("http", "/")) else "")
        if last_export_mp4:
            draft["lastExportMp4"] = last_export_mp4
            draft["lastMp4Url"] = rel_mp4_url
        if render_sig:
            draft["lastRenderSig"] = render_sig
            if isinstance(draft.get("manifest"), dict):
                draft["manifest"]["lastRenderSig"] = render_sig

        rec = {
            "id": ep_id,
            "episodeNumber": ep_num,
            "title": title,
            "createdAt": _now_iso(),
            "status": status,
            "endingMode": draft.get("endingMode", "cliffhanger"),
            "recapLine": draft.get("recapLine", ""),
            "hookHeadline": draft.get("hookHeadline") or ((draft.get("hooks") or [{}])[0].get("hookLine", "") if isinstance(draft.get("hooks"), list) and draft.get("hooks") else ""),
            "coverHeadline": draft.get("coverHeadline") or (draft.get("publishKit") or {}).get("coverHeadline") or title,
            "hooks": copy.deepcopy(draft.get("hooks", [])),
            "hookVariants": copy.deepcopy(draft.get("hookVariants", {})),
            "logline": draft.get("logline", ""),
            "summary": summary or draft.get("logline", ""),
            "beats": copy.deepcopy(draft.get("beats", [])),
            "audioMixFile": audio_mix_file or (draft.get("manifest") or {}).get("audioMixFile", ""),
            "lastExportMp4": last_export_mp4,
            "lastMp4Url": rel_mp4_url,
            "lastRenderSig": render_sig,
            "coverImageFile": cover_image_file or draft.get("coverImageFile", ""),
            "climaxStillFile": climax_still_file or draft.get("climaxStillFile", ""),
            "publishKit": copy.deepcopy(publish_kit or draft.get("publishKit")),
            "modelProvenance": copy.deepcopy(
                draft.get("modelProvenance")
                or (
                    ser.get("episodes")[next((i for i, e in enumerate(ser.get("episodes", [])) if e["id"] == ep_id), -1)].get("modelProvenance")
                    if any(e["id"] == ep_id for e in ser.get("episodes", []))
                    else {}
                )
                or {}
            ),
            "qaReport": qa_report,
            "manifest": copy.deepcopy(draft.get("manifest", {})),
        }
        episodes = ser.setdefault("episodes", [])
        existing_idx = next((i for i, e in enumerate(episodes) if e["id"] == ep_id), None)
        if existing_idx is not None:
            prev_ep = episodes[existing_idx]
            if not rec["coverImageFile"]:
                rec["coverImageFile"] = prev_ep.get("coverImageFile", "")
            if not rec["climaxStillFile"]:
                rec["climaxStillFile"] = prev_ep.get("climaxStillFile", "")
            if not rec.get("recapLine"):
                rec["recapLine"] = prev_ep.get("recapLine", "")
            if not rec.get("coverHeadline"):
                rec["coverHeadline"] = prev_ep.get("coverHeadline", title)
            if prev_ep.get("postedAt"):
                rec["postedAt"] = prev_ep["postedAt"]
                rec["platformUrl"] = prev_ep.get("platformUrl", "")
            episodes[existing_idx] = rec
        else:
            episodes.append(rec)

        # Merge continuity updates cleanly without duplicates
        existing_lore = set(ser.setdefault("loreFacts", []))
        for fact in new_lore_facts:
            f_clean = fact.strip()
            if f_clean and f_clean not in existing_lore:
                ser["loreFacts"].append(f_clean)
                existing_lore.add(f_clean)

        if resolved_threads:
            res_low = {r.strip().lower() for r in resolved_threads if r.strip()}
            ser["unresolvedThreads"] = [
                t for t in ser.get("unresolvedThreads", []) if t.strip().lower() not in res_low
            ]
        existing_threads = set(ser.setdefault("unresolvedThreads", []))
        for th in new_threads:
            t_clean = th.strip()
            if t_clean and t_clean not in existing_threads:
                ser["unresolvedThreads"].append(t_clean)
                existing_threads.add(t_clean)

        seen = set(ser.setdefault("locationsSeen", []))
        for b in draft.get("beats", []):
            s_kind = b.get("set")
            if s_kind in ALLOWED_SETS and s_kind not in seen:
                ser["locationsSeen"].append(s_kind)
                seen.add(s_kind)

        # Persist any set locationStateChanges from active draft
        if isinstance(draft.get("locationStateChanges"), dict):
            ls = ser.setdefault("locationStates", {})
            for sk, kv in draft["locationStateChanges"].items():
                if sk in ALLOWED_SETS and isinstance(kv, dict):
                    ls.setdefault(sk, {}).update({str(k): bool(v) for k, v in kv.items()})

        save_vault(vault, backup_reason=f"commit_ep_{ep_num}")
        return vault


def mark_episode_posted(account_id: str, series_id: str, episode_id: str, platform_url: str = "") -> Dict[str, Any]:
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        episodes = ser.setdefault("episodes", [])
        ep = next((e for e in episodes if e["id"] == episode_id), None)
        if not ep:
            draft = ser.get("activeDraft") or {}
            commit_episode_record(
                account_id=account_id,
                series_id=series_id,
                title=draft.get("title", "UNTITLED"),
                summary=draft.get("logline", ""),
                new_lore_facts=draft.get("newLoreFacts") or [],
                resolved_threads=draft.get("resolvedThreads") or [],
                new_threads=draft.get("newThreads") or [],
                status="posted",
            )
            vault = load_vault()
            _, ser = find_account_series(vault, account_id, series_id)
            ep = ser["episodes"][-1]
        ep["status"] = "posted"
        ep["postedAt"] = _now_iso()
        ep["platformUrl"] = platform_url.strip()
        if ep.get("endingMode") == "finale" or (ser.get("activeDraft") or {}).get("endingMode") == "finale":
            ser["storyStatus"] = "completed"
        save_vault(vault, backup_reason=f"posted_{ep['id']}")
        return vault


def start_next_episode_draft(
    account_id: str,
    series_id: str,
    archive_current: bool = False,
    ending_mode: str = "",
) -> Dict[str, Any]:
    """Advance activeDraft strictly to (max archived episodeNumber + 1), optionally archiving current draft."""
    with _LOCK:
        if archive_current:
            v_pre = load_vault()
            _, s_pre = find_account_series(v_pre, account_id, series_id)
            eps_pre = s_pre.get("episodes") or []
            d_pre = s_pre.get("activeDraft") or {}
            if d_pre.get("beats") and not any(e.get("id") == d_pre.get("episodeId") for e in eps_pre):
                commit_episode_record(
                    account_id=account_id,
                    series_id=series_id,
                    title=d_pre.get("title") or f"PART {d_pre.get('episodeNumber') or len(eps_pre) + 1}",
                    summary=d_pre.get("logline") or "",
                    new_lore_facts=d_pre.get("newLoreFacts") or [],
                    resolved_threads=d_pre.get("resolvedThreads") or [],
                    new_threads=d_pre.get("newThreads") or [],
                    status="draft",
                )

        vault = load_vault()
        acc, ser = find_account_series(vault, account_id, series_id)
        episodes = ser.get("episodes") or []
        prev_ep = episodes[-1] if episodes else {}
        max_num = max([int(e.get("episodeNumber") or 0) for e in episodes] or [0])
        next_num = max_num + 1

        planned = ser.get("plannedParts")
        if ending_mode in ("cliffhanger", "twist", "finale"):
            resolved_ending = ending_mode
        elif planned and next_num >= int(planned):
            resolved_ending = "finale"
        else:
            resolved_ending = "cliffhanger"

        cast_dict = ser.get("cast") or {}
        lead_id = next(iter(cast_dict.keys()), "narrator")
        voice_def = cast_dict.get(lead_id, {}).get("voice") or acc.get("defaultVoice", "andrew")
        open_thread = (ser.get("unresolvedThreads") or [""])[0]
        set_def = ser.get("defaultSet", "apartment_night")
        if set_def not in ALLOWED_SETS:
            set_def = "apartment_night"
        mood_def = ser.get("defaultMood", "amber_street")
        if mood_def not in ALLOWED_MOODS:
            mood_def = "amber_street"

        ep_title = f"{ser['title'].upper()[:24]} · PART {next_num}"
        ep_id = slug_id(f"{ser['id']}_ep{next_num}", "ep")
        recap = f"Previously on Part {max(1, next_num - 1)}: {prev_ep.get('title', 'the story so far')}"[:72] if next_num >= 2 else ""
        starter_beat = {
            "id": f"b_{uuid.uuid4().hex[:6]}",
            "narration": open_thread or f"Part {next_num} picks up immediately after the previous turning point.",
            "speakerCastId": lead_id,
            "voice": voice_def,
            "set": set_def,
            "mood": mood_def,
            "cameraPreset": "dolly_push",
            "visualMode": "ai_scene",
            "shotGroupId": "sg_1",
            "sfxTrigger": "sub_drop",
            "roomTone": "subway_hum",
            "hudLeft": ser["title"][:20].upper(),
            "hudRight": f"PART 0{next_num}" if next_num < 10 else f"PART {next_num}",
            "pauseAfterMs": 220,
            "highlightWords": ["PART", str(next_num)],
            "actors": [{"castId": lead_id, "anchorSlot": "Primary", "mode": "stand", "lookAt": "camera"}] if lead_id in cast_dict else [],
            "telemetryPin": None,
            "evidenceCard": None,
            "storyInsert": {"kind": "none", "title": "", "subtitle": "", "stamp": "", "messages": [], "clueLabel": ""},
            "screenData": None,
            "cliffhangerPoll": None,
        }
        prev_still = resolve_prev_climax_still(ser, next_num, ep_id)
        new_draft: Dict[str, Any] = {
            "episodeId": ep_id,
            "episodeNumber": next_num,
            "title": ep_title,
            "endingMode": resolved_ending,
            "logline": open_thread or f"Part {next_num} continuation of {ser['title']}.",
            "recapLine": recap,
            "prevClimaxStillUrl": prev_still,
            "hookHeadline": f"PART {next_num}",
            "coverHeadline": f"PART {next_num}",
            "coldOpenEndFrame": 0,
            "publishKit": {
                "ytTitle": f"{ser['title'].upper()[:30]} (Part {next_num}) #Shorts",
                "igCaption": f"Part {next_num}: {open_thread or ser['premise']}\n\nWhat do you think happens next?",
                "hashtags": ["#storytime", "#reels", "#shorts", f"#part{next_num}"],
                "pinnedComment": (
                    "Did you predict that ending? Follow for the next story!"
                    if resolved_ending == "finale"
                    else f"What should happen in Part {next_num + 1}? Vote below 👇"
                ),
                "coverHeadline": f"PART {next_num}",
            },
            "hooks": [],
            "hookVariants": {},
            "newCharactersSuggested": [],
            "newLoreFacts": [],
            "newThreads": [],
            "resolvedThreads": [],
            "criticNotes": None,
            "modelProvenance": {"pass1Model": "", "pass2Model": "", "voiceEngine": ""},
            "beats": [starter_beat],
        }
        ser_copy = copy.deepcopy(ser)
        ser_copy["activeDraft"] = new_draft
        new_draft["manifest"] = compile_manifest_from_beats(account_id, ser_copy, ep_id, next_num, ep_title, [starter_beat])
        ser["activeDraft"] = new_draft
        ser["storyStatus"] = "ongoing"
        save_vault(vault, backup_reason=f"next_ep{next_num}")
        return {"vault": vault, "episodeNumber": next_num, "draft": new_draft}


def load_episode_into_draft(account_id: str, series_id: str, episode_id: str) -> Dict[str, Any]:
    """Load an archived/rendered/posted episode back into activeDraft for review or remix."""
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        episodes = ser.get("episodes") or []
        ep = next((e for e in episodes if e["id"] == episode_id), None)
        if not ep:
            raise KeyError(f"Episode not found: {episode_id}")

        ep_num = int(ep.get("episodeNumber") or 1)
        ep_title = ep.get("title") or f"PART {ep_num}"
        beats = copy.deepcopy(ep.get("beats") or [])
        manifest = copy.deepcopy(ep.get("manifest") or {})
        if beats and not manifest.get("shots"):
            manifest = compile_manifest_from_beats(
                account_id,
                ser,
                ep["id"],
                ep_num,
                ep_title,
                beats,
                audio_mix_file=ep.get("audioMixFile", ""),
            )
        elif manifest:
            manifest["cast"] = {k: sanitize_character(v) for k, v in (ser.get("cast") or {}).items()}
            manifest["endingMode"] = ep.get("endingMode", "cliffhanger")
            manifest["prevClimaxStillUrl"] = resolve_prev_climax_still(ser, ep_num, ep["id"])

        loaded_draft: Dict[str, Any] = {
            "episodeId": ep["id"],
            "episodeNumber": ep_num,
            "title": ep_title,
            "endingMode": ep.get("endingMode", "cliffhanger"),
            "logline": ep.get("logline") or ep.get("summary") or "",
            "recapLine": ep.get("recapLine") or "",
            "prevClimaxStillUrl": resolve_prev_climax_still(ser, ep_num, ep["id"]),
            "hookHeadline": ep.get("hookHeadline") or manifest.get("hookHeadline") or "",
            "coverHeadline": ep.get("coverHeadline") or manifest.get("coverHeadline") or ep_title,
            "coldOpenEndFrame": int(manifest.get("coldOpenEndFrame") or 0),
            "coverImageFile": ep.get("coverImageFile") or "",
            "climaxStillFile": ep.get("climaxStillFile") or "",
            "lastExportMp4": ep.get("lastExportMp4") or "",
            "publishKit": copy.deepcopy(ep.get("publishKit") or {
                "ytTitle": f"{ep_title} #Shorts",
                "igCaption": ep.get("summary") or "",
                "hashtags": ["#storytime", "#mystery", "#shorts"],
                "pinnedComment": "Comment your theory for the next part 👇",
                "coverHeadline": ep.get("coverHeadline") or ep_title,
            }),
            "hooks": copy.deepcopy(ep.get("hooks") or []),
            "hookVariants": copy.deepcopy(ep.get("hookVariants") or {}),
            "newCharactersSuggested": [],
            "newLoreFacts": [],
            "newThreads": [],
            "resolvedThreads": [],
            "criticNotes": ep.get("criticNotes"),
            "modelProvenance": copy.deepcopy(ep.get("modelProvenance") or {}),
            "beats": beats,
            "manifest": manifest,
        }
        ser["activeDraft"] = loaded_draft
        save_vault(vault, backup_reason=f"load_ep_{ep_num}")
        return {"vault": vault, "episode": ep, "draft": loaded_draft}


def merge_recovery_into_series(
    account_id: str,
    series_id: str,
    recovery: Dict[str, Any],
    load_beats_as_draft: bool = True,
    force_overwrite: bool = False,
) -> Dict[str, Any]:
    """Restore cast, lore facts, open cliffhangers, and episode archive from video/script recovery."""
    with _LOCK:
        vault = load_vault()
        _, ser = find_account_series(vault, account_id, series_id)
        existing_draft = ser.get("activeDraft") or {}
        existing_beats = existing_draft.get("beats") or []
        has_wip = len(existing_beats) > 1 or (
            len(existing_beats) == 1
            and bool(existing_beats[0].get("narration"))
            and "blind spot" not in str(existing_beats[0].get("narration", "")).lower()
        )
        if load_beats_as_draft and has_wip and not force_overwrite:
            raise DraftOccupiedError(
                f"Active draft '{existing_draft.get('title', 'Current Draft')}' has unsaved/existing beats. "
                "Confirm overwrite or import into Episode Archive only."
            )
        create_backup(vault, "pre_video_recovery")

        cast = ser.setdefault("cast", {})
        for raw_char in recovery.get("characters") or []:
            clean = sanitize_character(raw_char)
            cast[clean["id"]] = clean

        existing_lore = set(ser.setdefault("loreFacts", []))
        for fact in recovery.get("loreFacts") or []:
            f_str = str(fact).strip()
            if f_str and f_str not in existing_lore:
                ser["loreFacts"].append(f_str)
                existing_lore.add(f_str)

        existing_th = set(ser.setdefault("unresolvedThreads", []))
        for th in recovery.get("unresolvedThreads") or []:
            t_str = str(th).strip()
            if t_str and t_str not in existing_th:
                ser["unresolvedThreads"].append(t_str)
                existing_th.add(t_str)

        suggested_set = recovery.get("suggestedSet")
        if suggested_set in ALLOWED_SETS and suggested_set not in ser.setdefault("locationsSeen", []):
            ser["locationsSeen"].append(suggested_set)

        ep_num = len(ser.get("episodes", [])) + 1
        ep_title = str(recovery.get("title") or f"RECOVERED EP {ep_num}")[:64]
        ep_id = slug_id(f"{ser['id']}_{ep_title}", "rec")
        beats = recovery.get("beatsDraft") or []
        manifest = compile_manifest_from_beats(account_id, ser, ep_id, ep_num, ep_title, beats) if beats else {}

        ser.setdefault("episodes", []).append({
            "id": ep_id,
            "episodeNumber": ep_num,
            "title": ep_title,
            "createdAt": _now_iso(),
            "status": "recovered",
            "hookHeadline": (recovery.get("transcript") or "")[:90],
            "logline": recovery.get("summary", "Recovered from video/script analysis"),
            "summary": recovery.get("summary", ""),
            "beats": beats,
            "audioMixFile": "",
            "lastExportMp4": recovery.get("sourceFile", ""),
            "qaReport": None,
            "manifest": manifest,
        })

        if load_beats_as_draft and beats:
            next_num = ep_num + 1
            ser["activeDraft"] = {
                "episodeId": f"{ser['id']}_ep{next_num}",
                "episodeNumber": next_num,
                "title": f"{ep_title} · CONT.",
                "logline": recovery.get("summary", ""),
                "hooks": [],
                "criticNotes": {"score": 8.0, "strengths": ["Reconstructed directly from source footage"], "fixesApplied": []},
                "beats": beats,
                "manifest": compile_manifest_from_beats(account_id, ser, f"{ser['id']}_ep{next_num}", next_num, f"{ep_title} · CONT.", beats),
            }

        save_vault(vault, backup_reason="video_recovery_merge")
        return vault
