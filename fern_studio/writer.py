"""Two-Pass AI Showrunner Writer & Adversarial Story Critic grounded in Series Continuity."""
from __future__ import annotations

import copy
import json
import re
import time
from typing import Any, Callable, Dict, List, Optional

from .jobs import human_model_name
from .llm_client import call_best_text_json
from .vault import (
    ALLOWED_ACCESSORY,
    ALLOWED_CAMERAS,
    ALLOWED_EXPRESSIONS,
    ALLOWED_FRAMING,
    ALLOWED_MOODS,
    ALLOWED_MODES,
    ALLOWED_POSE_GESTURES,
    ALLOWED_SETS,
    ALLOWED_STORY_FORMATS,
    ALLOWED_VISUAL_TYPES,
    ALLOWED_VOICES,
    compile_manifest_from_beats,
    find_account_series,
    load_vault,
    resolve_prev_climax_still,
    sanitize_character,
    save_active_draft,
    save_draft_and_cast,
    slug_id,
)

WRITER_STOPWORDS = {
    "A", "AN", "AND", "AT", "BY", "FOR", "FROM", "IN", "INTO",
    "IS", "IT", "OF", "ON", "OR", "THE", "TO", "WAS", "WITH",
}

# Validated visual anchor coordinates per 3D set (matching studio/src/fern/sets.ts SET_ANCHOR_SLOTS)
SET_ANCHOR_SLOTS = {
    "subway_corridor": {
        "Primary": {"startPos": [0.0, 0.0, -4.6], "endPos": [0.15, 0.0, -4.5], "facingDeg": 0, "mode": "walk"},
        "Doorway": {"startPos": [1.85, 0.0, -5.8], "endPos": [1.85, 0.0, -5.8], "facingDeg": -80, "mode": "stand"},
        "Desk": {"startPos": [-1.1, 0.0, -3.9], "endPos": [-1.1, 0.0, -3.9], "facingDeg": 25, "mode": "inspect"},
        "Confrontation": {"startPos": [0.85, 0.0, -5.3], "endPos": [0.85, 0.0, -5.3], "facingDeg": -140, "mode": "turn_head"},
    },
    "isometric_cutaway": {
        "Primary": {"startPos": [0.25, 0.0, -5.8], "endPos": [0.25, 0.0, -5.8], "facingDeg": -20, "mode": "stand"},
        "Doorway": {"startPos": [1.85, 0.0, -5.8], "endPos": [1.85, 0.0, -5.8], "facingDeg": -90, "mode": "stand"},
        "Desk": {"startPos": [-0.65, 0.0, -4.2], "endPos": [-0.65, 0.0, -4.2], "facingDeg": 20, "mode": "inspect"},
        "Confrontation": {"startPos": [1.0, 0.0, -6.5], "endPos": [1.0, 0.0, -6.5], "facingDeg": -155, "mode": "stand"},
    },
    "office_control": {
        "Primary": {"startPos": [0.95, 0.0, -3.55], "endPos": [0.95, 0.0, -3.55], "facingDeg": -22, "mode": "stand"},
        "Doorway": {"startPos": [2.25, 0.0, -4.75], "endPos": [2.25, 0.0, -4.75], "facingDeg": -65, "mode": "stand"},
        "Desk": {"startPos": [-0.25, 0.0, -3.05], "endPos": [-0.25, 0.0, -3.05], "facingDeg": 180, "mode": "sit_desk"},
        "Confrontation": {"startPos": [-1.85, 0.0, -3.55], "endPos": [-1.85, 0.0, -3.55], "facingDeg": 62, "mode": "stand"},
    },
    "alley_street": {
        "Primary": {"startPos": [-0.8, 0.0, -5.0], "endPos": [-0.45, 0.0, -4.6], "facingDeg": 15, "mode": "walk"},
        "Doorway": {"startPos": [-2.1, 0.0, -8.3], "endPos": [-2.1, 0.0, -8.3], "facingDeg": 85, "mode": "stand"},
        "Desk": {"startPos": [1.6, 0.0, -6.2], "endPos": [1.6, 0.0, -6.2], "facingDeg": -45, "mode": "inspect"},
        "Confrontation": {"startPos": [0.4, 0.0, -5.8], "endPos": [0.4, 0.0, -5.8], "facingDeg": -120, "mode": "stand"},
    },
    "interrogation_dossier": {
        "Primary": {"startPos": [-0.35, 0.0, -1.1], "endPos": [-0.35, 0.0, -1.1], "facingDeg": 180, "mode": "inspect"},
        "Doorway": {"startPos": [1.85, 0.0, -3.2], "endPos": [1.85, 0.0, -3.2], "facingDeg": -120, "mode": "stand"},
        "Desk": {"startPos": [0.35, 0.0, -3.0], "endPos": [0.35, 0.0, -3.0], "facingDeg": 0, "mode": "sit_desk"},
        "Confrontation": {"startPos": [1.05, 0.0, -2.0], "endPos": [1.05, 0.0, -2.0], "facingDeg": -90, "mode": "stand"},
    },
    "city_block_map": {
        "Primary": {"startPos": [0.0, 0.0, -5.8], "endPos": [0.0, 0.0, -5.8], "facingDeg": 0, "mode": "walk"},
        "Doorway": {"startPos": [-1.2, 0.0, -4.2], "endPos": [-1.2, 0.0, -4.2], "facingDeg": 45, "mode": "stand"},
        "Desk": {"startPos": [1.2, 0.0, -5.8], "endPos": [1.2, 0.0, -5.8], "facingDeg": -90, "mode": "inspect"},
        "Confrontation": {"startPos": [0.0, 0.0, -7.2], "endPos": [0.0, 0.0, -7.2], "facingDeg": 180, "mode": "stand"},
    },
    "apartment_night": {
        "Primary": {"startPos": [-0.2, 0.0, -3.8], "endPos": [-0.2, 0.0, -3.8], "facingDeg": 15, "mode": "stand"},
        "Doorway": {"startPos": [2.1, 0.0, -5.2], "endPos": [2.1, 0.0, -5.2], "facingDeg": -75, "mode": "stand"},
        "Desk": {"startPos": [-1.1, 0.0, -4.1], "endPos": [-1.1, 0.0, -4.1], "facingDeg": 180, "mode": "sit_desk"},
        "Confrontation": {"startPos": [0.95, 0.0, -4.5], "endPos": [0.95, 0.0, -4.5], "facingDeg": -115, "mode": "turn_head"},
    },
    "car_interior_rain": {
        "Primary": {"startPos": [-0.36, -0.35, -3.2], "endPos": [-0.36, -0.35, -3.2], "facingDeg": 10, "mode": "sit_desk"},
        "Doorway": {"startPos": [0.36, -0.35, -3.2], "endPos": [0.36, -0.35, -3.2], "facingDeg": -10, "mode": "sit_desk"},
        "Desk": {"startPos": [-0.36, -0.35, -3.2], "endPos": [-0.36, -0.35, -3.2], "facingDeg": 0, "mode": "sit_desk"},
        "Confrontation": {"startPos": [0.36, -0.35, -3.2], "endPos": [0.36, -0.35, -3.2], "facingDeg": -25, "mode": "turn_head"},
    },
    "evidence_room": {
        "Primary": {"startPos": [-0.35, 0.0, -3.5], "endPos": [-0.35, 0.0, -3.5], "facingDeg": 15, "mode": "inspect"},
        "Doorway": {"startPos": [2.0, 0.0, -4.9], "endPos": [2.0, 0.0, -4.9], "facingDeg": -85, "mode": "stand"},
        "Desk": {"startPos": [0.1, 0.0, -3.2], "endPos": [0.1, 0.0, -3.2], "facingDeg": 180, "mode": "sit_desk"},
        "Confrontation": {"startPos": [0.95, 0.0, -3.9], "endPos": [0.95, 0.0, -3.9], "facingDeg": -120, "mode": "stand"},
    },
    "rooftop_night": {
        "Primary": {"startPos": [0.0, 0.0, -4.6], "endPos": [0.0, 0.0, -4.6], "facingDeg": 0, "mode": "stand"},
        "Doorway": {"startPos": [-1.9, 0.0, -6.2], "endPos": [-1.9, 0.0, -6.2], "facingDeg": 55, "mode": "walk"},
        "Desk": {"startPos": [1.2, 0.0, -4.8], "endPos": [1.2, 0.0, -4.8], "facingDeg": -45, "mode": "inspect"},
        "Confrontation": {"startPos": [0.8, 0.0, -5.3], "endPos": [0.8, 0.0, -5.3], "facingDeg": -135, "mode": "stand"},
    },
    "parking_garage": {
        "Primary": {"startPos": [-0.9, 0.0, -4.6], "endPos": [-0.9, 0.0, -4.6], "facingDeg": 25, "mode": "inspect"},
        "Doorway": {"startPos": [-2.1, 0.0, -6.8], "endPos": [-2.1, 0.0, -6.8], "facingDeg": 55, "mode": "walk"},
        "Desk": {"startPos": [0.45, 0.0, -3.9], "endPos": [0.45, 0.0, -3.9], "facingDeg": -15, "mode": "stand"},
        "Confrontation": {"startPos": [1.25, 0.0, -5.1], "endPos": [1.25, 0.0, -5.1], "facingDeg": -120, "mode": "turn_head"},
    },
}

SET_STAGE_ANCHORS = {k: list(v.values()) for k, v in SET_ANCHOR_SLOTS.items()}
VALID_ANCHOR_SLOTS = ("Primary", "Doorway", "Desk", "Confrontation")

SET_ROOM_TONE = {
    "subway_corridor": "subway_hum",
    "isometric_cutaway": "subway_hum",
    "office_control": "office_ac",
    "alley_street": "rain_night",
    "interrogation_dossier": "void_pulse",
    "city_block_map": "void_pulse",
    "apartment_night": "rain_night",
    "car_interior_rain": "rain_night",
    "evidence_room": "office_ac",
    "rooftop_night": "rain_night",
    "parking_garage": "subway_hum",
}

VALID_SFX = {
    "none", "shutter", "sub_drop", "radar_ping", "alert_chime",
    "paper_flip", "footstep", "imessage_pop", "stamp_thud", "whoosh_cut", "cctv_static",
}
VALID_INSERT_KINDS = {"none", "sms_thread", "cctv_feed", "dossier_zoom", "corkboard_link", "xray_map_pin"}

REALISTIC_HANDLES = ("@marcus_k99", "@elena.v", "@devon_reads", "@samira.tx", "@jay_m04")
BANNED_JARGON = (
    "telemetry", "firewall", "sector", "door b2", "badge override",
    "tamper log", "optical drop", "encrypted destination", "credential",
    "mimicking", "chasing shadows", "lockdown sequence",
    "little did they know", "chilling silence", "unbeknownst", "in a world where",
    "everything changed",
)

STORY_FORMAT_DIRECTIVES = {
    "mystery_case": (
        "SERIALIZED MODERN MYSTERY: Tell a gripping real-life mystery in plain everyday English (missing money, caught lies, secret rooms). "
        "Cut every 2.5-3.3s between expressive 2D characters, cream editorial stat cards, real text/bank alert screens, maps, and confrontation."
    ),
    "pov_thriller": (
        "SECOND-PERSON POV THRILLER ('YOU'): Hook Beat 1 in 2 seconds with an impossible rule or shocking alert ('You wake up with $100 extra in your bank...'). "
        "Cut rapidly every 6-11 words between banking/text POV screens, cream rule cards, expressive character reactions, and a brutal final choice."
    ),
    "comment_challenge": (
        "COMMENT-DRIVEN CHALLENGE: Open Beat 1 with an urgent hook, spotlight a realistic viewer theory on Beat 2 (visualType='comment_spotlight'), "
        "test that exact theory through texts/maps/cards, and throw a sharper dilemma back to commenters."
    ),
    "tactical_scenario": (
        "HIGH-STAKES SCENARIO COUNTDOWN: Hook immediately with concrete rules & money ($100,000, one phone call, zero mistakes). "
        "Update top stakesHud pills dynamically as balances, time, or odds shift across 11-14 tight beats."
    ),
}


def _is_valid_counter(val: str) -> bool:
    s = (val or "").strip()
    if not s:
        return False
    if re.search(r"[$€£%:]", s):
        return True
    cleaned = re.sub(r"[^0-9.-]", "", s)
    try:
        return abs(float(cleaned)) >= 10.0
    except Exception:
        return False


def _sync_set_to_narration(narration: str, cur_set: str) -> str:
    low = (narration or "").lower()
    if any(k in low for k in ("windshield", "dashboard", "car seat", "backseat", "in my car", "in the car")):
        return "car_interior_rain"
    if any(k in low for k in ("apartment", "bedroom", "kitchen", "couch", "living room", "at home")):
        return "apartment_night"
    if any(k in low for k in ("parking", "garage", "car trunk", "in the trunk")):
        return "parking_garage"
    if any(k in low for k in ("at my desk", "my desk", "at the office", "computer screen", "bank desk")):
        if cur_set in ("alley_street", "rooftop_night", "parking_garage", "subway_corridor"):
            return "office_control"
    if any(k in low for k in ("rooftop", "ledge", "roof")):
        return "rooftop_night"
    if any(k in low for k in ("alley", "rainy street", "outside in the rain", "sidewalk")):
        return "alley_street"
    if any(k in low for k in ("subway", "train platform", "tunnel")):
        return "subway_corridor"
    return cur_set


def _extract_poll_from_narration(narration: str) -> Optional[Dict[str, str]]:
    text = (narration or "").strip()
    m = re.search(r"(?:would you|do you|should you|should i|will you|choose)\s+([^?.!]{3,32}?)\s+or\s+([^?.!]{3,32})[?.!]*$", text, re.IGNORECASE)
    if not m:
        m = re.search(r"\b([a-zA-Z0-9\s,'$-]{3,28}?)\s+or\s+([a-zA-Z0-9\s,'$-]{3,28})[?.!]*$", text, re.IGNORECASE)
    if not m:
        return None
    opt_a = re.sub(r"^(to|go|either|try to)\s+", "", m.group(1).strip(), flags=re.IGNORECASE)[:24].upper()
    opt_b = re.sub(r"^(to|go|try to)\s+", "", m.group(2).strip(), flags=re.IGNORECASE)[:24].upper()
    if len(opt_a) < 2 or len(opt_b) < 2:
        return None
    return {"prompt": "WHAT WOULD YOU CHOOSE?", "optionA": opt_a, "optionB": opt_b}


def _sanitize_handle(raw_user: str, idx: int) -> str:
    s = (raw_user or "").strip()
    if not s or s in ("@viewer_handle", "@top_comment", "@top_viewer", "@detective_archive", "@viewer"):
        return REALISTIC_HANDLES[idx % len(REALISTIC_HANDLES)]
    return s if s.startswith("@") else f"@{s}"


def normalize_beat(
    raw: Dict[str, Any],
    idx: int,
    total_beats: int,
    cast_dict: Dict[str, Any],
    default_voice: str = "andrew",
    ending_mode: str = "cliffhanger",
    respect_explicit_set: bool = False,
) -> Dict[str, Any]:
    """Validate and anchor a raw beat dict into clean 2D noir staging with scene-to-script sanity."""
    narration = str(raw.get("narration") or "Nobody could explain where the money came from.").strip()
    narration = re.sub(r"\s+", " ", narration)

    has_valid_set = raw.get("set") in ALLOWED_SETS
    raw_set = raw.get("set") if has_valid_set else list(SET_STAGE_ANCHORS.keys())[idx % len(SET_STAGE_ANCHORS)]
    s_kind = raw_set if (respect_explicit_set and has_valid_set) else _sync_set_to_narration(narration, raw_set)
    mood = raw.get("mood") if raw.get("mood") in ALLOWED_MOODS else ("crimson_alert" if idx == total_beats - 1 else "cold_cyan")
    cam = raw.get("cameraPreset") if raw.get("cameraPreset") in ALLOWED_CAMERAS else (
        "isometric_orbit" if s_kind == "isometric_cutaway"
        else "top_down_scan" if s_kind == "city_block_map"
        else ("over_shoulder" if s_kind == "office_control" else "dolly_push")
    )
    cast_ids = list(cast_dict.keys()) or ["subject_01"]

    speaker_id = raw.get("speakerCastId")
    if speaker_id not in cast_dict:
        speaker_id = cast_ids[idx % len(cast_ids)]
    speaker_voice = cast_dict.get(speaker_id, {}).get("voice", default_voice)
    voice = raw.get("voice") if raw.get("voice") in ALLOWED_VOICES else (speaker_voice if speaker_voice in ALLOWED_VOICES else default_voice)

    beam_expr = raw.get("expression") if raw.get("expression") in ALLOWED_EXPRESSIONS else (
        "shocked" if mood == "crimson_alert" else "suspicious"
    )
    framing = raw.get("framing") if raw.get("framing") in ALLOWED_FRAMING else ""

    def _infer_pose_gesture(ex: str, mode_val: str, actor_i: int) -> str:
        if mode_val == "sit_desk":
            return "desk_lean"
        if ex in ("shocked", "panicked"):
            return "hands_raised_shock"
        if ex in ("angry", "determined"):
            return "pointing"
        if ex in ("suspicious", "focused"):
            return "hand_on_chin" if (idx + actor_i) % 2 == 0 else "arms_crossed"
        if ex in ("smirk", "deadpan"):
            return "arms_crossed"
        return "relaxed"

    slots_map = SET_ANCHOR_SLOTS[s_kind]
    raw_actors = raw.get("actors") if isinstance(raw.get("actors"), list) and raw.get("actors") else [{"castId": speaker_id}]
    clean_actors = []
    seen_cast = set()
    default_slots = ("Primary", "Confrontation", "Doorway")
    for a_i, ra in enumerate(raw_actors[:3]):
        cid = ra.get("castId") if isinstance(ra, dict) and ra.get("castId") in cast_dict else cast_ids[(idx + a_i) % len(cast_ids)]
        if cid in seen_cast and len(cast_ids) > 1:
            cid = next((c for c in cast_ids if c not in seen_cast), cid)
        seen_cast.add(cid)
        slot_name = ra.get("anchorSlot") if isinstance(ra, dict) and ra.get("anchorSlot") in VALID_ANCHOR_SLOTS else default_slots[a_i % len(default_slots)]
        anc = slots_map[slot_name]
        mode = ra.get("mode") if isinstance(ra, dict) and ra.get("mode") in ALLOWED_MODES else anc["mode"]
        custom_start = ra.get("startPos") if isinstance(ra, dict) and isinstance(ra.get("startPos"), list) and len(ra["startPos"]) == 3 else None
        if s_kind == "office_control" and mode == "sit_desk" and not custom_start:
            s_pos = [-0.3, 0.0, -3.05]
            e_pos = None
            f_deg = 180
        else:
            s_pos = [float(v) for v in custom_start] if custom_start else list(anc["startPos"])
            e_pos = list(anc["endPos"]) if anc["endPos"] != anc["startPos"] and mode == "walk" and not custom_start else None
            f_deg = int(ra.get("facingDeg")) if isinstance(ra, dict) and isinstance(ra.get("facingDeg"), (int, float)) else int(anc["facingDeg"])
        a_expr = ra.get("expression") if isinstance(ra, dict) and ra.get("expression") in ALLOWED_EXPRESSIONS else (
            beam_expr if a_i == 0 else ("focused" if mood != "crimson_alert" else "guilty")
        )
        p_gest = ra.get("poseGesture") if isinstance(ra, dict) and ra.get("poseGesture") in ALLOWED_POSE_GESTURES else _infer_pose_gesture(a_expr, mode, a_i)
        entry: Dict[str, Any] = {
            "castId": cid,
            "startPos": s_pos,
            "facingDeg": f_deg,
            "mode": mode,
            "poseGesture": p_gest,
            "anchorSlot": slot_name,
            "expression": a_expr,
        }
        if e_pos:
            entry["endPos"] = e_pos
        if isinstance(ra, dict) and ra.get("lookAt"):
            lk = str(ra["lookAt"]).strip()
            if lk == "camera" or (lk in cast_dict and lk != cid):
                entry["lookAt"] = lk
        # Only bind held prop when explicitly requested by the beat (no permanent glued phone)
        if isinstance(ra, dict) and ra.get("accessoryOverride") in ALLOWED_ACCESSORY:
            entry["accessoryOverride"] = ra["accessoryOverride"]
        clean_actors.append(entry)

    # Highlight keywords: keep crisp (1-4 words uppercase, filter out standalone stopwords)
    hl = raw.get("highlightWords") if isinstance(raw.get("highlightWords"), list) else []
    hl_clean = [
        str(w).strip().upper()
        for w in hl
        if str(w).strip() and (" " in str(w).strip() or re.sub(r"[^\w:-]", "", str(w)).upper() not in WRITER_STOPWORDS)
    ][:5]
    if not hl_clean:
        toks = [
            re.sub(r"[^\w:-]", "", w).upper()
            for w in narration.split()
            if len(w) >= 4 and re.sub(r"[^\w:-]", "", w).upper() not in WRITER_STOPWORDS
        ]
        hl_clean = toks[:3]

    pin = None
    if isinstance(raw.get("telemetryPin"), dict) and raw["telemetryPin"].get("label"):
        tp = raw["telemetryPin"]
        pin_cid = tp.get("castId") if tp.get("castId") in cast_dict else clean_actors[0]["castId"]
        raw_lbl = str(tp.get("label", "SUBJECT"))[:26].upper()
        t_type = "world" if tp.get("targetType") == "world" and isinstance(tp.get("worldPos"), list) else "actor"
        if t_type == "actor" and pin_cid in cast_dict:
            owner_name = str(cast_dict[pin_cid].get("name") or pin_cid).upper()[:26]
            other_match = any(
                cid != pin_cid and str(cd.get("name") or cid).upper() in raw_lbl
                for cid, cd in cast_dict.items()
            )
            if other_match or ("SUBJECT 01" in raw_lbl and pin_cid != "subject_01"):
                raw_lbl = owner_name
        pin = {
            "targetType": t_type,
            "castId": pin_cid,
            "label": raw_lbl,
            "subLabel": str(tp.get("subLabel", ""))[:28].upper(),
            "appearFrameOffset": max(4, int(tp.get("appearFrameOffset") or 8)),
        }
        if pin["targetType"] == "world":
            wp = tp["worldPos"]
            pin["worldPos"] = [float(wp[0]), float(wp[1]), float(wp[2])] if len(wp) == 3 else [0.0, 1.4, -5.5]

    ev_card = None
    if isinstance(raw.get("evidenceCard"), dict) and raw["evidenceCard"].get("headline"):
        ec = raw["evidenceCard"]
        head = str(ec.get("headline", ""))[:58]
        span = str(ec.get("highlightSpan", ""))
        if not span or span not in head:
            span = " ".join(head.split()[-2:])
        ev_card = {
            "eyebrow": str(ec.get("eyebrow", "CASE LOG"))[:30].upper(),
            "headline": head,
            "highlightSpan": span,
            "stampText": str(ec.get("stampText", "VERIFIED"))[:16].upper(),
            "stampColor": str(ec.get("stampColor") or ("#ef4444" if mood == "crimson_alert" else "#38bdf8")),
        }

    screen_data = None
    if isinstance(raw.get("screenData"), dict) and raw["screenData"].get("title"):
        sd = raw["screenData"]
        if str(sd.get("title", "")).upper() != "TELEMETRY LOG":
            screen_data = {
                "title": str(sd.get("title") or "")[:24].upper(),
                "value": str(sd.get("value") or "")[:20].upper(),
                "sub": str(sd.get("sub") or "")[:24].upper(),
                "accent": str(sd.get("accent") or ("#ef4444" if mood == "crimson_alert" else "#38bdf8")),
            }

    poll = None
    if idx == total_beats - 1 and ending_mode != "finale":
        cp = raw.get("cliffhangerPoll") if isinstance(raw.get("cliffhangerPoll"), dict) else {}
        extracted = _extract_poll_from_narration(narration)
        if cp.get("optionA") and cp.get("optionB"):
            poll = {
                "prompt": str(cp.get("prompt") or "WHAT WOULD YOU CHOOSE?")[:42].upper(),
                "optionA": str(cp.get("optionA"))[:24].upper(),
                "optionB": str(cp.get("optionB"))[:24].upper(),
            }
        elif extracted:
            poll = {
                "prompt": str(cp.get("prompt") or extracted["prompt"])[:42].upper(),
                "optionA": extracted["optionA"],
                "optionB": extracted["optionB"],
            }
        else:
            poll = {
                "prompt": "WHAT'S YOUR NEXT MOVE?",
                "optionA": "STAY AND FIGHT",
                "optionB": "WALK AWAY",
            }

    story_insert = None
    if isinstance(raw.get("storyInsert"), dict):
        ins_raw = raw["storyInsert"]
        kind = ins_raw.get("kind") if ins_raw.get("kind") in VALID_INSERT_KINDS else "none"
        if kind != "none" or ins_raw.get("phoneMode") == "app_alert":
            if kind == "none":
                kind = "sms_thread"
            msgs = []
            for m in (ins_raw.get("messages") or [])[:4]:
                if isinstance(m, dict) and m.get("text"):
                    msgs.append({
                        "sender": str(m.get("sender") or "Unknown")[:28],
                        "text": str(m.get("text"))[:140],
                        "time": str(m.get("time") or "02:14 AM")[:16],
                        "incoming": bool(m.get("incoming", True)),
                    })
            story_insert = {
                "kind": kind,
                "title": str(ins_raw.get("title") or "")[:68],
                "subtitle": str(ins_raw.get("subtitle") or "")[:44],
                "sender": str(ins_raw.get("sender") or "")[:28],
                "messages": msgs if msgs else None,
                "stamp": str(ins_raw.get("stamp") or "VERIFIED")[:18].upper(),
                "highlightText": str(ins_raw.get("highlightText") or "")[:36],
                "fromCastId": str(ins_raw.get("fromCastId") or clean_actors[0]["castId"]),
                "toCastId": str(ins_raw.get("toCastId") or (clean_actors[1]["castId"] if len(clean_actors) > 1 else cast_ids[-1])),
                "clueLabel": str(ins_raw.get("clueLabel") or "")[:36],
                "phoneMode": "app_alert" if ins_raw.get("phoneMode") == "app_alert" else "imessage",
                "alertApp": str(ins_raw.get("alertApp") or "")[:30],
                "balanceFrom": str(ins_raw.get("balanceFrom") or "")[:18],
                "balanceTo": str(ins_raw.get("balanceTo") or "")[:18],
                "badgeText": str(ins_raw.get("badgeText") or "")[:20].upper(),
            }

    editorial_card = None
    if isinstance(raw.get("editorialCard"), dict) and (raw["editorialCard"].get("headline") or raw.get("visualType") == "editorial_card"):
        ed = raw["editorialCard"]
        e_head = str(ed.get("headline") or narration)[:56]
        e_span = str(ed.get("highlightSpan") or "")
        if not e_span or e_span.upper() not in e_head.upper():
            e_span = " ".join(e_head.split()[-2:])
        raw_c_to = str(ed.get("counterTo") or "")[:16]
        raw_c_from = str(ed.get("counterFrom") or "")[:16]
        valid_c = _is_valid_counter(raw_c_to)
        editorial_card = {
            "eyebrow": str(ed.get("eyebrow") or f"BEAT {idx + 1:02d}")[:30].upper(),
            "headline": e_head,
            "highlightSpan": e_span[:32],
            "counterFrom": raw_c_from if valid_c else "",
            "counterTo": raw_c_to if valid_c else "",
            "stampText": str(ed.get("stampText") or "VERIFIED")[:16].upper(),
            "stampColor": str(ed.get("stampColor") or ("#dc2626" if mood == "crimson_alert" else "#111318")),
        }

    stakes_hud = None
    if isinstance(raw.get("stakesHud"), list):
        cleaned_slots = []
        for slot in raw["stakesHud"][:3]:
            if isinstance(slot, dict) and (slot.get("label") or slot.get("value")):
                cleaned_slots.append({
                    "label": str(slot.get("label") or "STAKES")[:12].upper(),
                    "value": str(slot.get("value") or "ACTIVE")[:18].upper(),
                    "accent": str(slot.get("accent") or ("#ef4444" if mood == "crimson_alert" else "#38bdf8")),
                })
        if cleaned_slots:
            stakes_hud = cleaned_slots

    comment_card = None
    if isinstance(raw.get("commentCard"), dict) and (raw["commentCard"].get("text") or raw.get("visualType") == "comment_spotlight"):
        cc = raw["commentCard"]
        comment_card = {
            "username": _sanitize_handle(str(cc.get("username") or ""), idx)[:28],
            "likes": str(cc.get("likes") or "18.4K")[:10],
            "text": str(cc.get("text") or narration)[:130],
            "avatarBg": str(cc.get("avatarBg") or "#ff5722"),
        }

    visual_type = raw.get("visualType") if raw.get("visualType") in ALLOWED_VISUAL_TYPES else ""
    if not visual_type:
        ik = story_insert["kind"] if story_insert else "none"
        if ik == "sms_thread":
            visual_type = "phone_pov"
        elif ik == "cctv_feed":
            visual_type = "cctv_freeze"
        elif ik == "corkboard_link":
            visual_type = "evidence_board"
        elif ik == "xray_map_pin":
            visual_type = "tactical_map"
        elif editorial_card:
            visual_type = "editorial_card"
        elif comment_card:
            visual_type = "comment_spotlight"
        else:
            visual_type = "scene_2d"

    if not framing:
        framing = "two_shot" if len(clean_actors) >= 2 else ("closeup" if cam == "low_hero" else "medium")

    sfx = raw.get("sfxTrigger") if raw.get("sfxTrigger") in VALID_SFX else (
        "imessage_pop" if (visual_type == "phone_pov" or (story_insert and story_insert["kind"] == "sms_thread"))
        else "cctv_static" if (visual_type == "cctv_freeze" or (story_insert and story_insert["kind"] == "cctv_feed"))
        else "stamp_thud" if (visual_type == "editorial_card" or (story_insert and story_insert["kind"] == "dossier_zoom"))
        else "whoosh_cut" if (visual_type == "evidence_board" or (story_insert and story_insert["kind"] == "corkboard_link"))
        else ("shutter" if idx == 0 else ("sub_drop" if mood == "crimson_alert" else "radar_ping"))
    )
    room_tone = raw.get("roomTone") if raw.get("roomTone") in {"subway_hum", "rain_night", "office_ac", "void_pulse"} else SET_ROOM_TONE.get(s_kind, "subway_hum")

    default_pause = 220 if (total_beats >= 3 and idx == total_beats - 2) else 90
    raw_pause = int(raw.get("pauseAfterMs") if raw.get("pauseAfterMs") is not None else default_pause)
    clean_pause = max(180, min(260, raw_pause)) if (total_beats >= 3 and idx == total_beats - 2) else max(60, min(140, raw_pause))

    valid_vmodes = ("ai_scene", "generated_scene", "phone_ui", "kinetic_stamp", "choice_split", "legacy_2d", "3d_stage")
    raw_vmode = raw.get("visualMode")
    if raw_vmode in valid_vmodes:
        resolved_vmode = "ai_scene" if raw_vmode == "generated_scene" else ("legacy_2d" if raw_vmode == "3d_stage" else raw_vmode)
    elif visual_type == "phone_pov":
        resolved_vmode = "phone_ui"
    elif visual_type == "editorial_card":
        resolved_vmode = "kinetic_stamp"
    elif poll and idx == total_beats - 1:
        resolved_vmode = "choice_split"
    else:
        resolved_vmode = "ai_scene"

    valid_cams = ("slow_push", "crash_zoom", "pan_left", "pan_right", "handheld_shake", "static", "static_cut")
    raw_cam_motion = raw.get("cameraMotion")
    cam_motion = raw_cam_motion if raw_cam_motion in valid_cams else ("crash_zoom" if idx == 0 else ("slow_push" if idx % 2 == 0 else "pan_left"))
    present_ids = raw.get("presentCastIds") if isinstance(raw.get("presentCastIds"), list) else [a["castId"] for a in clean_actors if a.get("castId")]
    scene_dir = str(raw.get("sceneDirective") or raw.get("scenePrompt") or raw.get("worldBackdrop") or narration)[:320]

    return {
        "id": str(raw.get("id") or f"b{idx + 1}"),
        "narration": narration,
        "speakerCastId": speaker_id,
        "voice": voice,
        "set": s_kind,
        "mood": mood,
        "cameraPreset": cam,
        "visualType": visual_type,
        "expression": beam_expr,
        "framing": framing,
        "sfxTrigger": sfx,
        "roomTone": room_tone,
        "pauseAfterMs": clean_pause,
        "hudLeft": str(raw.get("hudLeft") or s_kind.replace("_", " ").upper())[:24],
        "hudRight": str(raw.get("hudRight") or "LIVE")[:16],
        "highlightWords": hl_clean,
        "actors": clean_actors,
        "telemetryPin": pin,
        "editorialCard": editorial_card,
        "stakesHud": stakes_hud,
        "commentCard": comment_card,
        "evidenceCard": ev_card,
        "storyInsert": story_insert,
        "screenData": screen_data,
        "cliffhangerPoll": poll,
        "visualMode": resolved_vmode,
        "shotGroupId": str(raw.get("shotGroupId") or f"sg_{(idx // 2) + 1}"),
        "worldBackdrop": str(raw.get("worldBackdrop") or "")[:260],
        "sceneDirective": scene_dir,
        "scenePrompt": scene_dir,
        "sceneAssetUrl": str(raw.get("sceneAssetUrl") or ""),
        "presentCastIds": [str(x) for x in present_ids if x][:4],
        "cameraMotion": cam_motion,
        "hudHeader": str(raw.get("hudHeader") or "")[:48] if raw.get("hudHeader") else None,
        "hudMutations": copy.deepcopy(raw["hudMutations"]) if isinstance(raw.get("hudMutations"), dict) else (copy.deepcopy(raw["hudUpdates"]) if isinstance(raw.get("hudUpdates"), dict) else None),
        "overlayData": copy.deepcopy(raw["overlayData"]) if isinstance(raw.get("overlayData"), dict) else None,
    }


def _enforce_visual_pattern_interrupt(
    beats: List[Dict[str, Any]],
    story_format: str = "mystery_case",
    ep_num: int = 1,
    viewer_comment: str = "",
) -> List[Dict[str, Any]]:
    """Never allow more than 2 consecutive 'scene_2d' beats; convert runs into rich editorial/phone/map/CCTV pattern interrupts."""
    if not beats:
        return beats

    # If Comment Challenge format has a viewer comment, spotlight it on Beat 2 (idx 1)
    if story_format == "comment_challenge" and viewer_comment.strip() and len(beats) >= 2:
        has_comment = any(b.get("visualType") == "comment_spotlight" for b in beats)
        if not has_comment:
            beats[1]["visualType"] = "comment_spotlight"
            beats[1]["commentCard"] = {
                "username": _sanitize_handle("", 1),
                "likes": "42.8K",
                "text": viewer_comment.strip()[:125],
                "avatarBg": "#ff5722",
            }
            beats[1]["sfxTrigger"] = "imessage_pop"

    interrupt_cycle = ["editorial_card", "phone_pov", "tactical_map", "cctv_freeze", "evidence_board"]
    if story_format == "tactical_scenario":
        interrupt_cycle = ["editorial_card", "tactical_map", "phone_pov", "editorial_card", "cctv_freeze"]
    elif story_format == "pov_thriller":
        interrupt_cycle = ["phone_pov", "editorial_card", "cctv_freeze", "tactical_map", "evidence_board"]

    consec_scene = 0
    cyc_idx = 0
    for idx, b in enumerate(beats):
        if b.get("visualMode") == "ai_scene":
            consec_scene = 0
            continue
        if b.get("visualType") == "scene_2d":
            consec_scene += 1
        else:
            consec_scene = 0
            continue

        if consec_scene >= 3:
            # Break the streak cleanly at Beat idx
            chosen = interrupt_cycle[cyc_idx % len(interrupt_cycle)]
            cyc_idx += 1
            b["visualType"] = chosen
            consec_scene = 0
            words = (b.get("narration") or "").split()
            short_head = " ".join(words[:6]).rstrip(".,!?").upper() or "THE CLOCK IS TICKING"
            span = " ".join(short_head.split()[-2:])
            if chosen == "editorial_card":
                b["editorialCard"] = b.get("editorialCard") or {
                    "eyebrow": f"PART {ep_num:02d}",
                    "headline": short_head,
                    "highlightSpan": span,
                    "counterFrom": "",
                    "counterTo": "",
                    "stampText": "WARNING",
                    "stampColor": "#dc2626",
                }
                b["sfxTrigger"] = "stamp_thud"
            elif chosen == "phone_pov":
                b["storyInsert"] = b.get("storyInsert") or {
                    "kind": "sms_thread",
                    "title": b.get("hudLeft") or "TEXT MESSAGE",
                    "subtitle": b.get("hudRight") or "JUST NOW",
                    "sender": "Unknown",
                    "phoneMode": "imessage",
                    "messages": [
                        {"sender": "Unknown", "text": b.get("narration", "")[:100], "time": "", "incoming": True},
                        {"sender": "You", "text": "Who is this? Stop texting me.", "time": "", "incoming": False},
                    ],
                }
                b["sfxTrigger"] = "imessage_pop"
            elif chosen == "tactical_map":
                b["storyInsert"] = b.get("storyInsert") or {
                    "kind": "xray_map_pin",
                    "title": b.get("hudLeft") or "LIVE LOCATION",
                    "clueLabel": span,
                }
                b["sfxTrigger"] = "radar_ping"
            elif chosen == "cctv_freeze":
                b["storyInsert"] = b.get("storyInsert") or {
                    "kind": "cctv_feed",
                    "title": b.get("hudLeft") or "CAMERA 02",
                    "subtitle": "PLAYBACK PAUSED",
                    "stamp": "LOCKED",
                }
                b["sfxTrigger"] = "cctv_static"
            elif chosen == "evidence_board":
                b["storyInsert"] = b.get("storyInsert") or {
                    "kind": "corkboard_link",
                    "title": "THE CONNECTION",
                    "clueLabel": span,
                    "stamp": "LINKED",
                }
                b["sfxTrigger"] = "whoosh_cut"
    return beats


def _offline_fallback_draft(series: Dict[str, Any], topic_hint: str, next_num: int) -> Dict[str, Any]:
    """Deterministic zero-API-failure 12-beat high-retention backup writer if external LLMs throttle."""
    cast_ids = list(series.get("cast", {}).keys()) or ["subject_01"]
    hero = cast_ids[0]
    co = cast_ids[1] if len(cast_ids) > 1 else hero
    hint = (topic_hint or series.get("premise") or "An unknown app deposits $100 every morning.").strip()

    raw_beats = [
        {
            "narration": "Every morning, this app sends you one hundred dollars.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "cold_cyan",
            "cameraPreset": "dolly_push",
            "visualType": "scene_2d",
            "expression": "shocked",
            "framing": "closeup",
            "hudLeft": "YOUR PHONE",
            "hudRight": "DAY 01",
            "highlightWords": ["HUNDRED", "DOLLARS"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "shocked", "poseGesture": "hands_raised_shock", "accessoryOverride": "phone_glow"}],
            "stakesHud": [
                {"label": "DAY", "value": "01", "accent": "#38bdf8"},
                {"label": "BALANCE", "value": "$100", "accent": "#facc15"},
                {"label": "RULE", "value": "KEEP SECRET", "accent": "#ef4444"},
            ],
        },
        {
            "narration": "Each day that passes, the deposit doubles automatically.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "amber_street",
            "cameraPreset": "dolly_push",
            "visualType": "editorial_card",
            "expression": "focused",
            "framing": "medium",
            "hudLeft": "DAY 10",
            "hudRight": "DOUBLED",
            "highlightWords": ["DOUBLES"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "focused", "poseGesture": "hand_on_chin"}],
            "editorialCard": {
                "eyebrow": "THE PAYOUT",
                "headline": "IT DOUBLES EVERY SINGLE DAY",
                "highlightSpan": "EVERY SINGLE DAY",
                "counterFrom": "$100",
                "counterTo": "$51,200",
                "stampText": "NO CATCH?",
                "stampColor": "#dc2626",
            },
            "stakesHud": [
                {"label": "DAY", "value": "10", "accent": "#38bdf8"},
                {"label": "BALANCE", "value": "$51,200", "accent": "#facc15"},
                {"label": "DEBT", "value": "$0", "accent": "#22c55e"},
            ],
        },
        {
            "narration": "Only one rule keeps you out of prison.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "crimson_alert",
            "cameraPreset": "low_hero",
            "visualType": "scene_2d",
            "expression": "determined",
            "framing": "closeup",
            "hudLeft": "RULE #1",
            "hudRight": "STRICT",
            "highlightWords": ["ONE", "RULE"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "determined", "poseGesture": "pointing"}],
        },
        {
            "narration": "If anybody learns the truth, you owe double everything.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "crimson_alert",
            "cameraPreset": "dolly_push",
            "visualType": "phone_pov",
            "expression": "panicked",
            "framing": "medium",
            "hudLeft": "BANK APP",
            "hudRight": "RULE ACTIVE",
            "highlightWords": ["DOUBLE", "EVERYTHING"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "panicked", "poseGesture": "relaxed"}],
            "storyInsert": {
                "kind": "sms_thread",
                "phoneMode": "app_alert",
                "alertApp": "VAULT PAY",
                "title": "TELL NOBODY OR OWE 2X",
                "subtitle": "Balance keeps doubling at 7:00 AM",
                "balanceFrom": "$100",
                "balanceTo": "$102,400",
                "badgeText": "ONE RULE",
            },
        },
        {
            "narration": "By week two, you pay off your mom's house.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "amber_street",
            "cameraPreset": "pan_sweep",
            "visualType": "scene_2d",
            "expression": "smirk",
            "framing": "medium",
            "hudLeft": "MORTGAGE",
            "hudRight": "PAID OFF",
            "highlightWords": ["MOM'S", "HOUSE"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "smirk", "poseGesture": "arms_crossed"}],
        },
        {
            "narration": "Then your roommate spots the receipt sitting on the table.",
            "speakerCastId": co,
            "set": "apartment_night",
            "mood": "cold_cyan",
            "cameraPreset": "over_shoulder",
            "visualType": "scene_2d",
            "expression": "suspicious",
            "framing": "two_shot",
            "hudLeft": "KITCHEN TABLE",
            "hudRight": "EXPOSED",
            "highlightWords": ["ROOMMATE", "RECEIPT"],
            "actors": [
                {"castId": co, "mode": "inspect", "expression": "suspicious", "poseGesture": "pointing", "accessoryOverride": "folder"},
                {"castId": hero, "mode": "stand", "expression": "panicked", "poseGesture": "hands_raised_shock"},
            ],
        },
        {
            "narration": "Your phone buzzes before you can even grab the paper.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "crimson_alert",
            "cameraPreset": "dolly_push",
            "visualType": "phone_pov",
            "expression": "panicked",
            "framing": "closeup",
            "hudLeft": "TEXT ALERT",
            "hudRight": "BREACH",
            "highlightWords": ["BUZZES", "GRAB"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "panicked", "poseGesture": "relaxed"}],
            "storyInsert": {
                "kind": "sms_thread",
                "phoneMode": "imessage",
                "sender": series["cast"][co]["name"],
                "messages": [
                    {"sender": series["cast"][co]["name"], "text": "Where did you get $200,000 in cash?!", "time": "08:14 AM", "incoming": True},
                    {"sender": "You", "text": "Put that paper down right now.", "time": "08:14 AM", "incoming": False},
                ],
            },
        },
        {
            "narration": "Look closer: the hallway camera recorded him taking a photo.",
            "speakerCastId": co,
            "set": "apartment_night",
            "mood": "crimson_alert",
            "cameraPreset": "pan_sweep",
            "visualType": "cctv_freeze",
            "expression": "guilty",
            "framing": "medium",
            "hudLeft": "HALLWAY CAM",
            "hudRight": "CAUGHT",
            "highlightWords": ["CAMERA", "PHOTO"],
            "actors": [{"castId": co, "mode": "stand", "expression": "guilty", "poseGesture": "relaxed"}],
            "storyInsert": {
                "kind": "cctv_feed",
                "title": "HALLWAY CAM · 08:15 AM",
                "subtitle": "RECEIPT CAPTURED",
                "stamp": "CAUGHT",
            },
        },
        {
            "narration": "He walks straight toward the bank three blocks downtown.",
            "speakerCastId": hero,
            "set": "city_block_map",
            "mood": "crimson_alert",
            "cameraPreset": "top_down_scan",
            "visualType": "tactical_map",
            "expression": "panicked",
            "framing": "medium",
            "hudLeft": "DOWNTOWN",
            "hudRight": "3 BLOCKS",
            "highlightWords": ["BANK", "BLOCKS"],
            "actors": [{"castId": hero, "mode": "walk", "expression": "panicked", "poseGesture": "pointing"}],
            "storyInsert": {
                "kind": "xray_map_pin",
                "title": "BANK BRANCH",
                "clueLabel": "2 MIN AWAY",
            },
        },
        {
            "narration": "If he tells the teller, you instantly owe four hundred grand.",
            "speakerCastId": hero,
            "set": "apartment_night",
            "mood": "crimson_alert",
            "cameraPreset": "dolly_push",
            "visualType": "editorial_card",
            "expression": "panicked",
            "framing": "medium",
            "hudLeft": "PENALTY",
            "hudRight": "2X DEBT",
            "highlightWords": ["FOUR", "HUNDRED"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "panicked", "poseGesture": "hands_raised_shock"}],
            "editorialCard": {
                "eyebrow": "THE PENALTY",
                "headline": "ONE WORD COSTS YOU EVERYTHING",
                "highlightSpan": "COSTS YOU EVERYTHING",
                "counterFrom": "$200,000",
                "counterTo": "-$400,000",
                "stampText": "OWED",
                "stampColor": "#dc2626",
            },
        },
        {
            "narration": "Two blocks away, your thumb hovers over the delete button.",
            "speakerCastId": hero,
            "set": "car_interior_rain",
            "mood": "crimson_alert",
            "cameraPreset": "low_hero",
            "visualType": "scene_2d",
            "expression": "determined",
            "framing": "closeup",
            "hudLeft": "CAR SEAT",
            "hudRight": "10 SECONDS",
            "highlightWords": ["DELETE", "BUTTON"],
            "actors": [{"castId": hero, "mode": "sit_desk", "expression": "determined", "poseGesture": "desk_lean"}],
        },
        {
            "narration": "Do you delete the app forever or stop your roommate first?",
            "speakerCastId": hero,
            "set": "car_interior_rain",
            "mood": "crimson_alert",
            "cameraPreset": "low_hero",
            "visualType": "scene_2d",
            "expression": "panicked",
            "framing": "closeup",
            "hudLeft": "FINAL CHOICE",
            "hudRight": "DECIDE",
            "highlightWords": ["DELETE", "STOP"],
            "actors": [{"castId": hero, "mode": "stand", "expression": "panicked", "poseGesture": "hands_raised_shock"}],
            "cliffhangerPoll": {"prompt": "WHAT DO YOU DO?", "optionA": "DELETE THE APP", "optionB": "STOP YOUR ROOMMATE"},
        },
    ]
    return {
        "title": f"{series['title'].upper()}",
        "logline": f"{hint[:110]}",
        "hooks": [
            {"angle": "Money Rule", "hookLine": "Every morning, this app sends you one hundred dollars.", "visualOpening": "Close-up shocked face lit by phone alert.", "whyItHooks": "Instant easy money + hidden rule hooks everyone on Frame 0."},
            {"angle": "Double Debt", "hookLine": "Tell one person where this cash came from, and you owe double.", "visualOpening": "Dark bedroom close-up with rising debt counter.", "whyItHooks": "Clear catastrophic trap in 8 plain words."},
            {"angle": "Roommate Catch", "hookLine": "Your roommate just found the $200,000 receipt on your table.", "visualOpening": "Two-shot kitchen confrontation.", "whyItHooks": "Immediate relatable crisis forces viewers to stay until choice."},
        ],
        "newCharactersSuggested": [],
        "criticNotes": {"score": 8.6, "strengths": ["12 tight beats, 5th-grade plain English, synced poll"], "fixesApplied": ["Offline fallback structure used"]},
        "beats": raw_beats,
    }


PITCH_DIRECTIONS_SCHEMA: Dict[str, Any] = {
    "type": "OBJECT",
    "properties": {
        "directions": {
            "type": "ARRAY",
            "items": {
                "type": "OBJECT",
                "properties": {
                    "id": {"type": "STRING", "enum": ["escalate", "twist", "callback", "finale"]},
                    "label": {"type": "STRING"},
                    "endingMode": {"type": "STRING", "enum": ["cliffhanger", "twist", "finale"]},
                    "headline": {"type": "STRING"},
                    "pitch": {"type": "STRING"},
                    "whyItWorks": {"type": "STRING"},
                },
                "required": ["id", "label", "endingMode", "headline", "pitch", "whyItWorks"],
            },
        }
    },
    "required": ["directions"],
}


def _split_overlong_beats(beats: List[Dict[str, Any]], max_words: int = 16) -> List[Dict[str, Any]]:
    """Split beats exceeding max_words into two tight 2.0-3.2s visual cuts."""
    out: List[Dict[str, Any]] = []
    for raw_b in beats:
        narration = str(raw_b.get("narration") or "").strip()
        words = narration.split()
        if len(words) <= max_words:
            out.append(raw_b)
            continue

        split_idx = -1
        mid = len(words) // 2
        for offset in range(0, max(3, mid - 2)):
            for idx in (mid + offset, mid - offset):
                if 3 <= idx <= len(words) - 3 and re.search(r"[.!?,;:—-]$", words[idx - 1]):
                    split_idx = idx
                    break
            if split_idx > 0:
                break
        if split_idx <= 0:
            split_idx = mid

        part1 = " ".join(words[:split_idx]).strip()
        part2 = " ".join(words[split_idx:]).strip()
        if len(part1.split()) < 3 or len(part2.split()) < 3:
            out.append(raw_b)
            continue

        b1 = copy.deepcopy(raw_b)
        b1["narration"] = part1
        b1["pauseAfterMs"] = min(140, int(raw_b.get("pauseAfterMs") or 140))
        b1["cliffhangerPoll"] = None

        b2 = copy.deepcopy(raw_b)
        b2["id"] = f"{raw_b.get('id', 'b')}_s2"
        b2["narration"] = part2
        b2["framing"] = "closeup" if raw_b.get("framing") != "closeup" else "medium"
        b2["cameraPreset"] = "low_hero" if raw_b.get("cameraPreset") != "low_hero" else "dolly_push"
        out.extend([b1, b2])
    return out


def pitch_story_directions(
    account_id: str,
    series_id: str,
    viewer_comment: str = "",
) -> Dict[str, Any]:
    """Single-call AI continuation pitch generator producing 4 retention-tuned directions."""
    vault = load_vault()
    _, ser = find_account_series(vault, account_id, series_id)
    episodes = ser.get("episodes") or []
    max_num = max([int(e.get("episodeNumber") or 0) for e in episodes] or [0])
    next_num = max_num + 1
    last_ep = episodes[-1] if episodes else {}
    threads = ser.get("unresolvedThreads") or []
    lore = ser.get("loreFacts") or []

    prompt = json.dumps({
        "task": "Pitch 4 distinct short-form story directions for the next episode part.",
        "seriesTitle": ser.get("title"),
        "premise": ser.get("premise"),
        "storyFormat": ser.get("storyFormat", "mystery_case"),
        "nextPartNumber": next_num,
        "plannedParts": ser.get("plannedParts"),
        "lastEpisodeSummary": last_ep.get("summary") or last_ep.get("logline") or "",
        "hudWidgets": ser.get("hudWidgets") or [],
        "runningGags": ser.get("runningGags") or [],
        "lastWinnerChoice": ser.get("lastWinnerChoice"),
        "loreFacts": lore[-8:],
        "unresolvedThreads": threads[:5],
        "viewerComment": viewer_comment or ser.get("viewerTopComment", ""),
        "directionsRequested": [
            {"id": "escalate", "label": "Direct Escalation", "endingMode": "cliffhanger"},
            {"id": "twist", "label": "POV Flip / Betrayal", "endingMode": "twist"},
            {"id": "callback", "label": "Comment / Callback Detour", "endingMode": "cliffhanger"},
            {"id": "finale", "label": "Payoff / Series Finale", "endingMode": "finale"},
        ],
    }, ensure_ascii=False)

    sys_p = (
        "You are an elite viral short-form story producer. Respond strictly with valid JSON matching the schema. "
        "Use specific concrete stakes (times, money, objects, viewer comments). Zero vague cliché filler."
    )
    meta_out: Dict[str, str] = {}
    raw, src = call_best_text_json(
        prompt,
        sys_p,
        prefer="gemini",
        temperature=0.55,
        meta_out=meta_out,
        response_schema=PITCH_DIRECTIONS_SCHEMA,
    )
    dirs = raw.get("directions") if isinstance(raw, dict) and isinstance(raw.get("directions"), list) else []

    lead_thread = threads[0] if threads else "the missing cash"
    fact_snippet = lore[-1] if lore else ser.get("premise", "a locked apartment message")
    comment_ref = (viewer_comment or ser.get("viewerTopComment") or "what was hidden behind the mirror").strip()
    fallbacks = {
        "escalate": {
            "id": "escalate",
            "label": "Direct Escalation",
            "endingMode": "cliffhanger",
            "headline": f"ONE MORE CATCH IN {ser.get('title', 'CASE').upper()[:12]}",
            "pitch": f"One second after {fact_snippet[:65].rstrip('.')}, a second text doubles the price. Ignoring it locks the door from the outside.",
            "whyItWorks": "Picks up immediately on active tension and forces a crisp 2-choice cliffhanger.",
        },
        "twist": {
            "id": "twist",
            "label": "POV Flip / Betrayal",
            "endingMode": "twist",
            "headline": "WRONG PERSON AT 3:14 AM",
            "pitch": f"Rewinding the last 10 seconds flips {lead_thread[:60].rstrip('?')}: the sender wasn't trying to trap you—they were warning you.",
            "whyItWorks": "Triggers immediate rewatches of earlier clues and heated comment debates.",
        },
        "callback": {
            "id": "callback",
            "label": "Comment / Callback Detour",
            "endingMode": "cliffhanger",
            "headline": "VIEWERS CALLED IT EARLY",
            "pitch": f"Testing the top viewer clue ('{comment_ref[:55]}') reveals an overlooked detail from Part 1 that changes who gets blamed next.",
            "whyItWorks": "Rewards loyal commenters and turns viewer theories into canon callbacks.",
        },
        "finale": {
            "id": "finale",
            "label": "Payoff / Series Finale",
            "endingMode": "finale",
            "headline": "CASE CLOSED · FINAL LOG",
            "pitch": f"Putting every receipt together solves {lead_thread[:60].rstrip('?')} and forces one final irrevocable payoff. Follow for the next case.",
            "whyItWorks": "Delivers full closure on open threads and converts viewers into followers.",
        },
    }

    normalized = []
    by_id = {str(d.get("id", "")).lower(): d for d in dirs if isinstance(d, dict)}
    for key in ("escalate", "twist", "callback", "finale"):
        fb = fallbacks[key]
        src_d = by_id.get(key) or {}
        normalized.append({
            "id": key,
            "label": str(src_d.get("label") or fb["label"]),
            "endingMode": src_d.get("endingMode") if src_d.get("endingMode") in ("cliffhanger", "twist", "finale") else fb["endingMode"],
            "headline": str(src_d.get("headline") or fb["headline"])[:56],
            "pitch": str(src_d.get("pitch") or fb["pitch"])[:260],
            "whyItWorks": str(src_d.get("whyItWorks") or fb["whyItWorks"])[:140],
        })

    return {
        "directions": normalized,
        "provider": human_model_name(src or "offline_fallback"),
        "fallbackReason": meta_out.get("fallbackReason", ""),
        "nextPartNumber": next_num,
    }


def generate_hooks_and_draft(
    account_id: str,
    series_id: str,
    topic_hint: str = "",
    viewer_comment: str = "",
    target_duration_sec: int = 35,
    prefer_provider: str = "gemini",
    ending_mode: str = "cliffhanger",
    target_episode_number: Optional[int] = None,
    on_progress: Optional[Callable[..., None]] = None,
    should_cancel: Optional[Callable[[], bool]] = None,
) -> Dict[str, Any]:
    """Run Pass 1 (Showrunner Writer) + Pass 2 (Adversarial Story Critic) and save activeDraft."""
    def _emit(stage: str, pct: int, text: str, mkey: Optional[str] = None, mval: Optional[str] = None) -> None:
        if on_progress:
            on_progress(stage=stage, pct=pct, text=text, model_key=mkey, model_val=mval)
    vault = load_vault()
    acc, ser = find_account_series(vault, account_id, series_id)
    episodes = ser.get("episodes", [])
    max_archived = max([int(e.get("episodeNumber") or 0) for e in episodes] or [0])
    cur_draft = ser.get("activeDraft") or {}
    cur_ep_id = cur_draft.get("episodeId", "")
    editing_archived = any(e.get("id") == cur_ep_id for e in episodes)
    if target_episode_number is not None and int(target_episode_number) >= 1:
        next_num = int(target_episode_number)
    else:
        next_num = int(cur_draft.get("episodeNumber") or max_archived or 1) if editing_archived else (max_archived + 1)

    planned_parts = ser.get("plannedParts")
    resolved_ending = ending_mode if ending_mode in ("cliffhanger", "twist", "finale") else (cur_draft.get("endingMode") or "cliffhanger")
    if planned_parts and next_num >= int(planned_parts) and ending_mode == "cliffhanger":
        resolved_ending = "finale"

    dur = max(18, min(58, int(target_duration_sec or ser.get("targetDurationSec", 35))))
    beat_count = max(11, min(14, int(round(dur / 3.0))))
    approx_words = int(dur * 2.75)
    story_format = ser.get("storyFormat") if ser.get("storyFormat") in ALLOWED_STORY_FORMATS else "mystery_case"
    format_directive = STORY_FORMAT_DIRECTIVES.get(story_format, STORY_FORMAT_DIRECTIVES["mystery_case"])

    cast_summary = [
        {
            "id": c["id"],
            "name": c["name"],
            "role": c.get("role", ""),
            "appearance": f"{c.get('outfitStyle', 'trench_coat')}, {c['coatColor']}, skin={c.get('skinTone', '#e2b698')}, hair={c.get('hairStyle', 'none')}, eyewear={c.get('eyewear', 'none')}, headgear={c.get('headgear')}, voice={c.get('voice')}",
        }
        for c in ser.get("cast", {}).values()
    ]
    recent_eps = [
        {"ep": e.get("episodeNumber"), "title": e.get("title"), "summary": e.get("summary")}
        for e in ser.get("episodes", [])[-3:]
    ]

    system_prompt = (
        "You are an elite viral short-form story Showrunner directing a fast-cut 2D Illustrated Story & Motion-Graphics Engine (1080x1920). "
        "Cut fast: 11-14 tight beats per Short (6-11 plain spoken words per beat, 2.2-3.5s per visual cut, zero static holds). "
        "USE 5TH-GRADE PLAIN SPOKEN ENGLISH with high human stakes (bank balances, roommates, rent, secret rules, caught lies, impossible choices). "
        "STRICTLY BAN sterile CSI/sci-fi jargon: NEVER say telemetry, firewall, Sector, Door B2, badge override, tamper log, optical drop, encrypted destination, credential, mimicking, or chasing shadows! "
        "Beat 1 (0.0s-2.5s) MUST open cold with an irresistible standalone hook so viewers who skipped Part 1 get hooked instantly (NEVER open with 'Previously...' throat-clearing!). "
        "Vary acting gestures naturally (relaxed, arms_crossed, hand_on_chin, pointing, hands_raised_shock, desk_lean) and ONLY hold props (phone_glow/cash_stack/folder) when that specific beat requires one!"
    )

    pass1_prompt = json.dumps({
        "task": "Write High-Retention Rapid-Cut Episode Draft & 3 Alternative Frame-0 Hooks",
        "account": {"handle": acc["handle"], "platform": acc["platform"], "niche": acc["niche"]},
        "series": {
            "title": ser["title"],
            "premise": ser["premise"],
            "genreTone": ser.get("genreTone", "Gripping modern story thriller"),
            "storyFormat": story_format,
            "episodeNumber": next_num,
            "loreFacts": ser.get("loreFacts", [])[-10:],
            "unresolvedThreads": ser.get("unresolvedThreads", [])[:6],
            "hudWidgets": ser.get("hudWidgets") or [],
            "runningGags": ser.get("runningGags") or [],
            "characterVisualState": ser.get("characterVisualState") or {},
            "lastWinnerChoice": ser.get("lastWinnerChoice"),
            "styleProfile": ser.get("styleProfile") or {},
            "recentEpisodes": recent_eps,
        },
        "storyFormatDirective": format_directive,
        "existingCast": cast_summary,
        "creatorPrompt": topic_hint or "Continue the story with a shocking twist or escalating rule.",
        "endingMode": resolved_ending,
        "endingDirective": (
            "SERIES FINALE: Resolve all open mysteries with an unmistakable emotional/plot payoff. Keep cliffhangerPoll null."
            if resolved_ending == "finale"
            else "PLOT TWIST: Reversal overturning what viewers assumed, ending on a tight 2-option spoken choice."
            if resolved_ending == "twist"
            else "CLIFFHANGER: Escalate the danger/rule and end the last beat by explicitly speaking two choices ('...do you X or Y?'), with cliffhangerPoll matching BOTH choices verbatim."
        ),
        "viewerTopCommentToAnswer": viewer_comment or ser.get("viewerTopComment", ""),
        "constraints": {
            "targetDurationSec": dur,
            "approxTotalWords": approx_words,
            "exactBeatCount": beat_count,
            "wordsPerBeat": "STRICTLY 6-11 plain spoken words per beat (~2.2-3.5s rapid cuts; 1 sentence per beat)",
            "bannedBuzzwords": list(BANNED_JARGON),
            "allowedSets": sorted(list(ALLOWED_SETS)),
            "allowedMoods": sorted(list(ALLOWED_MOODS)),
            "allowedCameras": sorted(list(ALLOWED_CAMERAS)),
            "allowedModes": sorted(list(ALLOWED_MODES)),
            "allowedPoseGestures": sorted(list(ALLOWED_POSE_GESTURES)),
            "allowedVisualTypes": sorted(list(ALLOWED_VISUAL_TYPES)),
            "allowedExpressions": sorted(list(ALLOWED_EXPRESSIONS)),
            "allowedFramings": sorted(list(ALLOWED_FRAMING)),
            "ruleVisualPatternInterrupt": "CRITICAL: Never output >2 consecutive 'scene_2d' beats. Alternate rapidly with editorial_card, phone_pov, tactical_map, evidence_board, cctv_freeze, comment_spotlight!",
            "ruleSceneMatchesNarration": "MANDATORY: If narration says apartment/bedroom/kitchen use apartment_night; if car/driving use car_interior_rain; if desk/bank office use office_control; if garage/trunk use parking_garage!",
            "rulePollSyncsNarration": "MANDATORY: Final beat narration MUST speak two clear options ('A or B?'), and cliffhangerPoll.optionA & optionB MUST verbatim match those exact two choices!",
            "ruleNoFakeCountersOrHandles": "Only set editorialCard.counterTo if it has $, %, time, or >=10 (NEVER small room/door digits like 2). Never output '@viewer_handle' — invent realistic @handles.",
            "ruleStandaloneHookBeat0": "Beat 1 (index 0) MUST start on a standalone hook line with NO 'Previously...' recap; if Part 2+, weave 3-word context naturally into Beat 2.",
        },
        "requiredJsonSchema": {
            "title": "UPPERCASE SHORT TITLE",
            "logline": "1 concise sentence",
            "recapLine": "",
            "hookHeadline": "3-5 WORD UPPERCASE FRAME-0 BANNER",
            "coverHeadline": "2-4 WORD BOLD COVER THUMBNAIL TITLE",
            "publishKit": {
                "ytTitle": "Catchy <65 char YouTube Shorts title with #Shorts",
                "igCaption": "2-sentence gripping Instagram Reels caption inviting debate",
                "hashtags": ["#storytime", "#thriller", "#shorts", "#mystery", f"#part{next_num}"],
                "pinnedComment": "Comment-bait question matching the final dilemma",
                "coverHeadline": "2-4 WORD COVER TITLE",
            },
            "hooks": [{"angle": "str", "hookLine": "6-10 word punchy hook", "visualOpening": "str", "whyItHooks": "str", "recommended": "boolean (true on #1 only)"}],
            "worldStyleBible": {
                "artDirection": "Specific art direction matching this story's culture, era, and genre (e.g. Epic Vedic mythic 2D painterly illustration / High-contrast noir comic / Neon cyberpunk anime)",
                "environmentArchetype": "Primary authentic world architecture, lighting & props (NEVER default to modern office/subway unless story is modern noir)",
                "colorPalette": "Primary hex/tonal palette (e.g. Deep Twilight Indigo + Radiant Gold)",
                "negativeRules": ["elements that break setting authenticity (e.g. modern clothes, office room)"],
                "mouldToStory": True,
            },
            "newCharactersSuggested": [
                {
                    "id": "snake_case_id",
                    "name": "Character Name",
                    "role": "Role",
                    "archetype": "historical_or_mythic|modern|scifi|stylized",
                    "physicalTraits": "Specific face, complexion, age, hair fitting this culture & story",
                    "signatureAttire": "Story-authentic robes/armor/attire fitting this character & era",
                    "iconicMarkers": ["specific recognizable cultural/mythic markers (e.g. peacock feather crown, bamboo flute, glowing golden aura)"],
                    "customPrompt": "Compact image-generation visual portrait anchor",
                    "approvalStatus": "pending",
                    "coatColor": "#hex",
                    "trouserColor": "#hex",
                    "skinTone": "#f1d2be|#e2b698|#c48a62|#8a583b",
                    "accentColor": "#hex",
                    "faceStyle": "minimal_eyes|visor_noir|clay_classic",
                    "hairStyle": "none|slick_back|bob_cut|messy_crop|ponytail|buzz",
                    "eyewear": "none|wire_glasses|noir_shades|tech_visor",
                    "outfitStyle": "trench_coat|hoodie|blazer_tie|utility_vest|puffer_jacket",
                    "headgear": "none|cap|beanie|hood|helmet",
                    "accessory": "none|briefcase|flashlight|phone_glow|badge|folder|cash_stack|keycard",
                    "voice": "andrew|christopher|ava|brian|gemini_charon|gemini_aoede|gemini_orus",
                }
            ],
            "newLoreFacts": ["Fact newly established in this episode"],
            "newThreads": ["Fresh cliffhanger question raised at end"],
            "resolvedThreads": ["Any prior thread answered (exact string if applicable)"],
            "locationStateChanges": {"apartment_night": {"lightsDim": False}},
            "beats": [
                {
                    "narration": "6-11 crisp spoken words, 5th-grade plain English",
                    "speakerCastId": "existing_or_new_cast_id",
                    "visualType": "scene_2d|editorial_card|phone_pov|tactical_map|evidence_board|cctv_freeze|comment_spotlight",
                    "expression": "neutral|suspicious|shocked|angry|smirk|panicked|focused|guilty|deadpan|determined",
                    "framing": "closeup|medium|over_shoulder|two_shot",
                    "set": "MUST match narration setting",
                    "mood": "one of allowedMoods",
                    "cameraPreset": "one of allowedCameras",
                    "visualMode": "ai_scene|phone_ui|kinetic_stamp|choice_split",
                    "shotGroupId": "sg_1 (group 2-3 consecutive beats sharing same camera setup -> 6-8 unique scenes)",
                    "worldBackdrop": "Specific beat environment & lighting fitted to worldStyleBible",
                    "sceneDirective": "Exact visual action, framing, lighting, props & space at bottom for captions",
                    "presentCastIds": ["cast_id_1"],
                    "cameraMotion": "slow_push|crash_zoom|pan_left|pan_right|handheld_shake|static",
                    "hudHeader": "optional short top header e.g. EPISODE 1 — THE DILEMMA",
                    "hudMutations": {"KEY": "VALUE"},
                    "sfxTrigger": "shutter|sub_drop|radar_ping|alert_chime|paper_flip|imessage_pop|stamp_thud|whoosh_cut|cctv_static|none",
                    "hudLeft": "LOCATION / SCENE (<= 20 chars)",
                    "hudRight": "SHORT STATUS (<= 14 chars)",
                    "highlightWords": ["1-2", "CAPS"],
                    "stakesHud": [{"label": "DAY", "value": "01", "accent": "#38bdf8"}, {"label": "BALANCE", "value": "$100", "accent": "#facc15"}, {"label": "RULE", "value": "SECRET", "accent": "#ef4444"}],
                    "editorialCard": {"eyebrow": "SHORT TAG", "headline": "<= 6 WORDS", "highlightSpan": "1-3 WORDS", "counterFrom": "optional $100", "counterTo": "optional $51,200", "stampText": "NO CATCH?"},
                    "commentCard": {"username": "@marcus_k99 (use realistic human handles!)", "likes": "18.4K", "text": "Short grounded viewer question"},
                    "actors": [
                        {
                            "castId": "cast_id",
                            "anchorSlot": "Primary|Doorway|Desk|Confrontation",
                            "mode": "walk|stand|turn_head|sit_desk|inspect|pace",
                            "poseGesture": "relaxed|arms_crossed|hand_on_chin|pointing|hands_raised_shock|desk_lean",
                            "accessoryOverride": "omit unless specifically needed on this beat!",
                            "expression": "optional override expression",
                            "lookAt": "optional: 'camera' or another cast_id in same beat",
                        }
                    ],
                    "storyInsert": {
                        "kind": "none|sms_thread|cctv_feed|dossier_zoom|corkboard_link|xray_map_pin",
                        "phoneMode": "imessage|app_alert",
                        "alertApp": "optional banking/app title",
                        "balanceFrom": "optional $100",
                        "balanceTo": "optional $51,200",
                        "badgeText": "optional RULE ACTIVE",
                        "title": "Short card/screen title",
                        "subtitle": "Subheading",
                        "stamp": "CAUGHT|PAID",
                        "messages": [{"sender": "Name", "text": "Short text message", "time": "", "incoming": True}],
                        "clueLabel": "Short map/board label",
                    },
                    "cliffhangerPoll": None,
                }
            ],
        },
    }, ensure_ascii=False)

    p1_meta: Dict[str, str] = {}
    p2_meta: Dict[str, str] = {}
    _emit("Pass 1 · Showrunner Writing", 18, "Pass 1: Drafting story beats & 3 hooks...")
    p1_raw, p1_source = call_best_text_json(
        pass1_prompt,
        system_prompt,
        prefer=prefer_provider,
        temperature=0.62,
        on_status=lambda msg, mdl: _emit("Pass 1 · Showrunner Writing", 28, msg, "pass1", mdl),
        should_cancel=should_cancel,
        meta_out=p1_meta,
    )
    if should_cancel and should_cancel():
        raise InterruptedError("Cancelled during Pass 1")

    critic_notes: Dict[str, Any]
    final_raw: Dict[str, Any]
    p2_source = "skipped"
    if p1_raw and isinstance(p1_raw.get("beats"), list) and p1_raw["beats"]:
        _emit("Pass 1 Complete", 50, f"Drafted with {human_model_name(p1_source)} — pacing 1.5s before Critic...", "pass1", p1_source)
        time.sleep(1.5)
        if should_cancel and should_cancel():
            raise InterruptedError("Cancelled before Pass 2")
        # Pass 2: Adversarial Story Critic tightening & continuity polish
        pass2_prompt = json.dumps({
            "task": "ADVERSARIAL CRITIC REVIEW & TIGHTENED REWRITE",
            "seriesLoreFacts": ser.get("loreFacts", []),
            "openThreads": ser.get("unresolvedThreads", []),
            "draftJson": p1_raw,
            "critiqueChecklist": [
                "1. Does Beat 1 open in 2.5s on a standalone hook (ZERO 'Previously...' throat-clearing) or lastWinnerChoice stamp?",
                "2. Are EVERY SINGLE ONE of the beats <= 13 words in plain conversational English with zero LLM clichés ('little did they know', 'chilling silence', 'unbeknownst', 'suddenly')?",
                "3. Purge ALL sterile CSI/tech jargon (telemetry, firewall, Sector, Door B2, badge override, tamper log, encrypted destination, credential).",
                "4. Does final beat's cliffhangerPoll (optionA / optionB) VERBATIM match the two exact choices spoken in the final beat's narration?",
                "5. Does every beat's 'set' physically match the narration and alternate visual types so <=2 consecutive 'scene_2d' beats occur?",
                "6. Include concrete anchors (exact times, rupee/dollar amounts, running gag callbacks) instead of vague adjectives.",
            ],
            "outputJsonSchema": {
                "score": "number 1-10",
                "scores": {
                    "scrollStopHook": "1-10",
                    "cutCadence": "1-10",
                    "specificity": "1-10",
                    "callbackPayoff": "1-10",
                    "commentPull": "1-10",
                },
                "strengths": ["2 short bullets"],
                "fixesApplied": ["What Pass 2 tightened vs Pass 1"],
                "improvedDraft": "Same full JSON object keys as draftJson — MUST preserve & refine ALL fields including per-beat visualType, expression, framing, editorialCard, stakesHud, commentCard, storyInsert, speakerCastId, hooks (3 items), publishKit, newCharactersSuggested, newLoreFacts, newThreads, resolvedThreads.",
            },
        }, ensure_ascii=False)
        _emit("Pass 2 · Story Critic", 58, "Pass 2: Critic checking continuity & pacing...")
        p2_raw, p2_source = call_best_text_json(
            pass2_prompt,
            system_prompt,
            prefer=prefer_provider,
            temperature=0.35,
            on_status=lambda msg, mdl: _emit("Pass 2 · Story Critic", 70, msg, "pass2", mdl),
            should_cancel=should_cancel,
            meta_out=p2_meta,
        )
        if p2_raw and isinstance(p2_raw.get("improvedDraft"), dict) and p2_raw["improvedDraft"].get("beats"):
            final_raw = copy.deepcopy(p2_raw["improvedDraft"])
            # Preserve critical metadata / publishKit / inserts if Pass 2 trimmed keys
            for k_str in ("title", "logline", "recapLine", "hookHeadline", "coverHeadline"):
                if not str(final_raw.get(k_str) or "").strip() and str(p1_raw.get(k_str) or "").strip():
                    final_raw[k_str] = p1_raw[k_str]
            for k_col in ("locationStateChanges", "newCharactersSuggested", "newLoreFacts", "newThreads", "resolvedThreads"):
                if not final_raw.get(k_col) and p1_raw.get(k_col):
                    final_raw[k_col] = p1_raw[k_col]
            p1_pk = p1_raw.get("publishKit") if isinstance(p1_raw.get("publishKit"), dict) else {}
            p2_pk = final_raw.get("publishKit") if isinstance(final_raw.get("publishKit"), dict) else {}
            if p1_pk or p2_pk:
                merged_pk = copy.deepcopy(p1_pk)
                for pk_k, pk_v in p2_pk.items():
                    if pk_v:
                        merged_pk[pk_k] = pk_v
                final_raw["publishKit"] = merged_pk
            # Guarantee per-beat 2D staging metadata & mid-reel storyInsert survive Pass 2 if P1 created them
            p1_beats = p1_raw.get("beats") if isinstance(p1_raw.get("beats"), list) else []
            for bi, p2_b in enumerate(final_raw.get("beats") or []):
                if not isinstance(p2_b, dict) or bi >= len(p1_beats) or not isinstance(p1_beats[bi], dict):
                    continue
                for k_keep in ("speakerCastId", "visualType", "expression", "framing", "editorialCard", "stakesHud", "commentCard"):
                    if not p2_b.get(k_keep) and p1_beats[bi].get(k_keep):
                        p2_b[k_keep] = copy.deepcopy(p1_beats[bi][k_keep])
                p2_ins = p2_b.get("storyInsert") if isinstance(p2_b.get("storyInsert"), dict) else None
                p1_ins = p1_beats[bi].get("storyInsert") if isinstance(p1_beats[bi].get("storyInsert"), dict) else None
                if bi > 0 and (not p2_ins or p2_ins.get("kind", "none") == "none") and p1_ins and p1_ins.get("kind", "none") != "none":
                    p2_b["storyInsert"] = copy.deepcopy(p1_ins)
            # Guarantee 3 hooks survive Pass 2 tightening
            p1_hooks = p1_raw.get("hooks") if isinstance(p1_raw.get("hooks"), list) else []
            p2_hooks = final_raw.get("hooks") if isinstance(final_raw.get("hooks"), list) else []
            if len(p2_hooks) < 3 and len(p1_hooks) >= len(p2_hooks):
                seen_h = {str(h.get("hookLine", "")).strip() for h in p2_hooks if isinstance(h, dict)}
                merged_hooks = list(p2_hooks)
                for h in p1_hooks:
                    if isinstance(h, dict) and str(h.get("hookLine", "")).strip() not in seen_h:
                        merged_hooks.append(h)
                final_raw["hooks"] = merged_hooks[:3]
            critic_notes = {
                "score": p2_raw.get("score", 8.5),
                "scores": p2_raw.get("scores") if isinstance(p2_raw.get("scores"), dict) else {},
                "strengths": p2_raw.get("strengths", []),
                "fixesApplied": p2_raw.get("fixesApplied", []),
                "provider": f"Pass1:{p1_source} | Pass2:{p2_source}",
            }
        else:
            final_raw = p1_raw
            critic_notes = {
                "score": 8.0,
                "strengths": ["Pass 1 Showrunner draft generated"],
                "fixesApplied": [f"Pass 2 skipped ({p2_source})"],
                "provider": p1_source,
            }
    else:
        final_raw = _offline_fallback_draft(ser, topic_hint, next_num)
        critic_notes = final_raw.get("criticNotes", {})
        critic_notes["provider"] = f"offline_fallback ({p1_source})"
        p1_source = "offline_fallback"
        p2_source = "offline_fallback"

    _emit("Compiling 2D Stage", 90, "Directing 2D noir scenes, cards & timelines...")

    # Merge any newly proposed characters only AFTER sanitizing — keep draft cast ready!
    working_cast = copy.deepcopy(ser.get("cast", {}))
    clean_new_chars: List[Dict[str, Any]] = []
    for nc in (final_raw.get("newCharactersSuggested") or [])[:2]:
        if isinstance(nc, dict) and (nc.get("name") or nc.get("id")):
            clean = sanitize_character(nc)
            if clean["id"] not in working_cast:
                working_cast[clean["id"]] = clean
                clean_new_chars.append(clean)

    raw_beats = final_raw.get("beats") or []
    clean_beats = [
        normalize_beat(b, idx, len(raw_beats), working_cast, acc.get("defaultVoice", "andrew"), ending_mode=resolved_ending)
        for idx, b in enumerate(raw_beats)
        if isinstance(b, dict)
    ]
    if not clean_beats:
        fb = _offline_fallback_draft(ser, topic_hint, next_num)
        clean_beats = [normalize_beat(b, i, len(fb["beats"]), working_cast, ending_mode=resolved_ending) for i, b in enumerate(fb["beats"])]

    # Auto-split overlong beats (>16 words) before compiling so pacing stays 2.0-3.5s
    clean_beats = _split_overlong_beats(clean_beats, max_words=16)

    # Enforce Frame-0 Beat 0 clarity + Visual Pattern Interrupt Rule (<= 2 consecutive scene_2d beats)
    if clean_beats:
        clean_beats[0]["storyInsert"] = {"kind": "none", "title": "", "subtitle": "", "stamp": "", "messages": [], "clueLabel": ""}
        clean_beats = _enforce_visual_pattern_interrupt(
            clean_beats,
            story_format=story_format,
            ep_num=next_num,
            viewer_comment=viewer_comment or ser.get("viewerTopComment", ""),
        )

    ep_title = str(final_raw.get("title") or f"{ser['title'].upper()} · EP {next_num}")[:64]
    ep_id = slug_id(f"{ser['id']}_ep{next_num}_{ep_title[:16]}", "ep")

    world_bible = None
    if isinstance(final_raw.get("worldStyleBible"), dict) and final_raw["worldStyleBible"].get("artDirection"):
        wb = final_raw["worldStyleBible"]
        world_bible = {
            "artDirection": str(wb.get("artDirection") or "")[:320],
            "environmentArchetype": str(wb.get("environmentArchetype") or "")[:320],
            "colorPalette": str(wb.get("colorPalette") or "")[:140],
            "negativeRules": [str(x).strip()[:80] for x in (wb.get("negativeRules") or []) if str(x).strip()][:8],
            "mouldToStory": bool(wb.get("mouldToStory", True)),
        }

    ser_preview = copy.deepcopy(ser)
    if world_bible:
        ser_preview["worldStyleBible"] = world_bible
    if clean_new_chars:
        ser_preview.setdefault("cast", {}).update({c["id"]: c for c in clean_new_chars})

    manifest = compile_manifest_from_beats(account_id, ser_preview, ep_id, next_num, ep_title, clean_beats)
    hooks_list = [dict(h) for h in (final_raw.get("hooks") or [])[:3] if isinstance(h, dict)]
    if hooks_list:
        rec_found = False
        for h in hooks_list:
            if h.get("recommended") is True and not rec_found:
                h["recommended"] = True
                rec_found = True
            else:
                h["recommended"] = False
        if not rec_found:
            hooks_list[0]["recommended"] = True
    hook_variants: Dict[str, str] = {}
    for hi, lbl in enumerate(("A", "B", "C")):
        if hi < len(hooks_list) and isinstance(hooks_list[hi], dict) and hooks_list[hi].get("hookLine"):
            hook_variants[lbl] = str(hooks_list[hi]["hookLine"]).strip()
    if not hook_variants and clean_beats:
        hook_variants["A"] = clean_beats[0]["narration"]

    prev_still = resolve_prev_climax_still(ser, next_num, ep_id)
    prev_ep = (ser.get("episodes") or [])[-1] if ser.get("episodes") else {}
    raw_pk = final_raw.get("publishKit") if isinstance(final_raw.get("publishKit"), dict) else {}
    cover_head = str(final_raw.get("coverHeadline") or raw_pk.get("coverHeadline") or ep_title)[:44].upper()
    raw_hook_src = str(final_raw.get("hookHeadline") or cover_head or ep_title).strip()
    if len(raw_hook_src) > 42:
        _hw = []
        for _w in raw_hook_src.split():
            if len(" ".join(_hw + [_w])) > 38 and len(_hw) >= 3:
                break
            _hw.append(_w)
        raw_hook_src = " ".join(_hw) or cover_head
    hook_head = raw_hook_src.upper()
    raw_recap = str(final_raw.get("recapLine") or "").strip()
    recap_line = "" if raw_recap.upper().startswith("PREVIOUSLY") else raw_recap[:72]
    tags_clean = [str(t).strip() for t in (raw_pk.get("hashtags") or ["#storytime", "#mystery", "#shorts", "#thriller", f"#part{next_num}"]) if str(t).strip()][:8]
    last_poll = clean_beats[-1].get("cliffhangerPoll") if clean_beats else None
    default_pin = (
        f"Did you expect that twist in Part {next_num}? Follow for more!"
        if resolved_ending == "finale"
        else f"{last_poll['optionA']} or {last_poll['optionB']} — which would you pick? 👇"
        if isinstance(last_poll, dict) and last_poll.get("optionA")
        else f"What would you do next in Part {next_num + 1}? Comment below 👇"
    )
    publish_kit = {
        "ytTitle": str(raw_pk.get("ytTitle") or f"{ep_title} (Part {next_num}) #Shorts")[:95],
        "igCaption": str(raw_pk.get("igCaption") or f"Part {next_num}: {final_raw.get('logline') or ep_title}\n\nWhat choice would you make?"),
        "hashtags": tags_clean,
        "pinnedComment": str(raw_pk.get("pinnedComment") or default_pin),
        "coverHeadline": cover_head,
    }

    provenance = {
        "pass1Model": human_model_name(p1_source),
        "pass2Model": human_model_name(p2_source),
        "pass1Raw": p1_source,
        "pass2Raw": p2_source,
        "pass1Fallback": p1_meta.get("fallbackReason", ""),
        "pass2Fallback": p2_meta.get("fallbackReason", ""),
        "voiceEngine": "",
    }
    draft = {
        "episodeId": ep_id,
        "episodeNumber": next_num,
        "title": ep_title,
        "endingMode": resolved_ending,
        "logline": str(final_raw.get("logline") or ""),
        "recapLine": recap_line,
        "prevClimaxStillUrl": prev_still,
        "hookHeadline": hook_head,
        "coverHeadline": cover_head,
        "publishKit": publish_kit,
        "locationStateChanges": final_raw.get("locationStateChanges") if isinstance(final_raw.get("locationStateChanges"), dict) else {},
        "hooks": hooks_list,
        "hookVariants": hook_variants,
        "worldStyleBible": world_bible or ser.get("worldStyleBible"),
        "newCharactersSuggested": clean_new_chars,
        "newLoreFacts": final_raw.get("newLoreFacts") or [],
        "newThreads": final_raw.get("newThreads") or [],
        "resolvedThreads": final_raw.get("resolvedThreads") or [],
        "criticNotes": critic_notes,
        "modelProvenance": provenance,
        "beats": clean_beats,
        "manifest": manifest,
    }
    ser_saved = copy.deepcopy(ser_preview)
    ser_saved["activeDraft"] = draft
    draft["manifest"] = compile_manifest_from_beats(account_id, ser_saved, ep_id, next_num, ep_title, clean_beats)
    updated_vault = save_draft_and_cast(
        account_id,
        series_id,
        draft,
        new_chars=clean_new_chars,
        backup_reason=f"writer_ep{next_num}",
        world_style_bible=world_bible,
    )
    return {
        "vault": updated_vault,
        "draft": draft,
        "modelProvenance": provenance,
        "summaryText": f"Script ready ({provenance['pass1Model']} / Critic {provenance['pass2Model']})",
    }


def apply_beats_to_draft(
    account_id: str,
    series_id: str,
    title: str,
    logline: str,
    beats: List[Dict[str, Any]],
    hook_variants: Optional[Dict[str, str]] = None,
    recap_line: Optional[str] = None,
    cover_headline: Optional[str] = None,
    hook_headline: Optional[str] = None,
    publish_kit: Optional[Dict[str, Any]] = None,
    ending_mode: Optional[str] = None,
    expected_version: Optional[int] = None,
    edited_by: str = "",
) -> Dict[str, Any]:
    """Normalize user-edited beats from the Storyboard & recompile preview manifest."""
    vault = load_vault()
    acc, ser = find_account_series(vault, account_id, series_id)
    draft = copy.deepcopy(ser.get("activeDraft") or {})
    ep_num = int(draft.get("episodeNumber") or (len(ser.get("episodes", [])) + 1))
    ep_id = draft.get("episodeId") or slug_id(f"{ser['id']}_ep{ep_num}", "ep")

    resolved_ending = ending_mode if ending_mode in ("cliffhanger", "twist", "finale") else (draft.get("endingMode") or "cliffhanger")
    prev_beats = draft.get("beats") or []
    clean_beats = [
        normalize_beat(
            b,
            i,
            len(beats),
            ser.get("cast", {}),
            acc.get("defaultVoice", "andrew"),
            ending_mode=resolved_ending,
            respect_explicit_set=True,
        )
        for i, b in enumerate(beats)
    ]
    prev_manifest = draft.get("manifest") or {}
    audio_inputs_changed = (
        len(prev_beats) != len(clean_beats)
        or any(
            (pb.get("narration") != cb.get("narration"))
            or (pb.get("voice") != cb.get("voice"))
            or (pb.get("speakerCastId") != cb.get("speakerCastId"))
            or (int(pb.get("pauseAfterMs") or 220) != int(cb.get("pauseAfterMs") or 220))
            for pb, cb in zip(prev_beats, clean_beats)
        )
    )
    draft["title"] = title or draft.get("title", "UNTITLED")
    draft["logline"] = logline if logline is not None else draft.get("logline", "")
    draft["beats"] = clean_beats
    if recap_line is not None:
        draft["recapLine"] = str(recap_line)[:80]
    if cover_headline is not None:
        draft["coverHeadline"] = str(cover_headline)[:48].upper()
    if hook_headline is not None:
        draft["hookHeadline"] = str(hook_headline)[:64].upper()
    if publish_kit is not None and isinstance(publish_kit, dict):
        draft["publishKit"] = publish_kit
    if ending_mode in ("cliffhanger", "twist", "finale"):
        draft["endingMode"] = ending_mode
    if hook_variants is not None:
        draft["hookVariants"] = {
            str(k): str(v).strip() for k, v in hook_variants.items() if str(v).strip()
        }
    draft["prevClimaxStillUrl"] = resolve_prev_climax_still(ser, ep_num, ep_id)
    draft["modelProvenance"] = copy.deepcopy(draft.get("modelProvenance") or {})

    ser_copy = copy.deepcopy(ser)
    ser_copy["activeDraft"] = draft
    manifest = compile_manifest_from_beats(
        account_id,
        ser_copy,
        ep_id,
        ep_num,
        draft["title"],
        clean_beats,
        audio_mix_file="" if audio_inputs_changed else prev_manifest.get("audioMixFile", ""),
    )
    if not audio_inputs_changed:
        if prev_manifest.get("waveformPeaks"):
            manifest["waveformPeaks"] = prev_manifest["waveformPeaks"]
        if prev_manifest.get("audioMixSig"):
            manifest["audioMixSig"] = prev_manifest["audioMixSig"]
    draft["manifest"] = manifest
    updated = save_active_draft(
        account_id,
        series_id,
        draft,
        expected_version=expected_version,
        edited_by=edited_by,
    )
    return {"vault": updated, "draft": draft}


def beat_ai_action(
    account_id: str,
    series_id: str,
    action: str,
    beat_index: int = 0,
    narration: str = "",
    tone_mode: str = "sharper",
    prompt_note: str = "",
    context_beats: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Per-beat AI micro-tools: 'punch_up' (3 quick rewrites) or 'extend' (+2 continuation beats)."""
    vault = load_vault()
    acc, ser = find_account_series(vault, account_id, series_id)
    draft = ser.get("activeDraft") or {}
    beats = context_beats if isinstance(context_beats, list) and context_beats else (draft.get("beats") or [])
    if not beats:
        beats = [{"narration": narration or ser.get("premise", ""), "set": ser.get("defaultSet", "apartment_night")}]
    idx = max(0, min(len(beats) - 1, int(beat_index)))
    cur_beat = beats[idx]
    cur_line = (narration or cur_beat.get("narration") or "").strip()
    prev_line = str(beats[idx - 1].get("narration") or "") if idx > 0 else ""
    next_line = str(beats[idx + 1].get("narration") or "") if idx + 1 < len(beats) else ""

    if action == "extend":
        prompt = json.dumps({
            "task": "Generate 2 tight escalation/twist beats to insert immediately AFTER currentBeat.",
            "seriesTitle": ser.get("title"),
            "loreFacts": ser.get("loreFacts", [])[-6:],
            "prevBeat": prev_line,
            "currentBeat": cur_line,
            "nextBeat": next_line,
            "creatorDirection": prompt_note or "Escalate tension with a micro-twist or phone/HUD reveal.",
            "allowedSets": sorted(list(ALLOWED_SETS)),
            "allowedVisualTypes": ["scene_2d", "editorial_card", "phone_pov", "tactical_map", "evidence_board"],
            "outputJson": {
                "beats": [
                    {"narration": "6-11 crisp spoken words", "visualType": "phone_pov|editorial_card|scene_2d", "expression": "shocked|suspicious|focused"},
                    {"narration": "6-11 crisp spoken words", "visualType": "scene_2d|editorial_card", "expression": "panicked|determined"},
                ]
            },
        }, ensure_ascii=False)
        sys_p = "Write 2 ultra-punchy 6-11 word Reel beats bridging currentBeat into nextBeat. Plain spoken English. Strict JSON only."
        raw, src = call_best_text_json(prompt, sys_p, prefer="gemini", temperature=0.65)
        raw_new = raw.get("beats") if isinstance(raw, dict) and isinstance(raw.get("beats"), list) else []
        if not raw_new:
            raw_new = [
                {"narration": "Wait—another alert flashed on the lock screen.", "visualType": "phone_pov", "expression": "shocked"},
                {"narration": "Someone inside this room sent it ten seconds ago.", "visualType": "scene_2d", "expression": "suspicious"},
            ]
        cast_dict = ser.get("cast", {})
        clean_new = [
            normalize_beat(
                {**cur_beat, **rb, "id": slug_id("b", "b")},
                idx + 1 + j,
                len(beats) + len(raw_new),
                cast_dict,
                acc.get("defaultVoice", "andrew"),
                respect_explicit_set=bool(rb.get("set") in ALLOWED_SETS),
            )
            for j, rb in enumerate(raw_new[:2])
            if isinstance(rb, dict)
        ]
        return {"action": "extend", "beats": clean_new, "provider": human_model_name(src or "offline")}

    # Default: 'punch_up' -> 3 concise rewrites (Sharper / Darker / Funnier)
    prompt = json.dumps({
        "task": "Rewrite targetLine into 3 ultra-punchy 6-11 word spoken lines for a viral vertical Reel.",
        "tonePreference": tone_mode,
        "prevLine": prev_line,
        "targetLine": cur_line,
        "nextLine": next_line,
        "creatorNote": prompt_note,
        "outputJson": {
            "variants": [
                {"style": "Sharper", "narration": "6-10 punchy spoken words"},
                {"style": "Darker", "narration": "6-10 intense thriller words"},
                {"style": "Funnier", "narration": "6-10 dry deadpan witty words"},
            ]
        },
    }, ensure_ascii=False)
    sys_p = "Kill fluff and AI clichés. Plain spoken English. Strict JSON only."
    raw, src = call_best_text_json(prompt, sys_p, prefer="gemini", temperature=0.7)
    variants = raw.get("variants") if isinstance(raw, dict) and isinstance(raw.get("variants"), list) else []
    cleaned = [
        {"style": str(v.get("style") or f"Option {i+1}"), "narration": str(v.get("narration") or "").strip()}
        for i, v in enumerate(variants[:3])
        if isinstance(v, dict) and str(v.get("narration") or "").strip()
    ]
    if not cleaned:
        base = cur_line.rstrip(".")
        cleaned = [
            {"style": "Sharper", "narration": f"No warning. {base}."},
            {"style": "Darker", "narration": f"{base}—and nobody walked back out."},
            {"style": "Faster", "narration": f"Wait. {base}?"},
        ]
    return {"action": "punch_up", "variants": cleaned, "provider": human_model_name(src or "offline")}
