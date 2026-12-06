#!/usr/bin/env python3
"""
viral_director/story_director.py — Million-View Short-Form Storyteller & Multi-Mode 2D Choreographer.
Trained directly on high-retention interactive storytelling patterns (rapid 2.5-4.5s cuts alternating
between 2D character stages, cream typography punch cards, phone UI threads/notifications, stamped
emails, zoom prop bubbles, doorway speech bubbles, and split/climax viewer decision forks).
"""
import json
import os
import re
import time
import requests
from dotenv import load_dotenv

_VDIR = os.path.dirname(os.path.abspath(__file__))
_REELS_ROOT = os.path.dirname(_VDIR)
load_dotenv(os.path.join(_REELS_ROOT, ".env"))

VALID_BACKDROPS = {"bedroom", "doorway", "kitchen", "bathroom", "street", "park", "store", "office", "subway", "void_glow"}
VALID_MOODS = {"dark_moody", "warm_morning", "day_bright", "tense_crimson", "cream_editorial"}
VALID_EXPRS = {"neutral", "shock", "worried", "crying", "smile", "smirk", "suspicious", "exhausted", "angry", "happy_closed"}
VALID_HAIRS = {"cap", "spiky", "bun", "neat", "beanie", "hood_up", "messy", "bald"}
VALID_PROPS = {"none", "phone", "phone_glow", "coffee_pair", "cash", "pizza", "bag", "toothbrush", "dumbbell", "ringbox", "controller", "soap"}
VALID_PROP_ARTS = {
    "phone_alert", "cash_stack", "coffee_pair", "pizza_slice", "controller", "cracked_soap",
    "washing_machine", "mirror", "fridge", "sticky_note", "car_sedan", "key_fob",
    "envelope", "alarm_clock", "bank_vault", "credit_card", "ring_box", "dumbbell",
    "toothbrush", "dog_cute", "puddle",
}
VALID_TEMPLATES = {
    "scene_character", "forensic_replay", "evidence_board",
    "cream_stat", "phone_ui", "email_card", "comment_card",
    "math_fork", "split_compare", "climax_fork",
}


SYSTEM_PROMPT = """You are a Top-0.1% Viral YouTube Shorts / Instagram Reels Creative Director.
Your reels routinely cross 2M+ views because they NEVER use contrived riddles or repeat the same cutout doll 7 times.
Instead, every episode hooks the audience in 1.2 seconds with **relatable human stakes** (caught-red-handed betrayal, top-comment controlled dare/glow-up, or gripping POV dilemma) and alternates across **8 to 11 crisp visual beats**:
- Full-bleed bespoke 9:16 narrative illustrations (`scene_character`) showing THAT beat's exact action (each beat describes a unique `imagePrompt` with ZERO baked text inside the art)
- Interactive Forensic Zoom Replays (`forensic_replay`) with `0.25x REPLAY` scrub bars + two conflicting visual clue pins (`leftPin` / `rightPin`) viewers freeze and debate in comments
- Full-height iPhone Lockscreen / live iMessage typing threads (`phone_ui`)
- Dense cream Editorial Timeline Audits (`evidence_board`) comparing contradicting claims side by side + slamming red stamp
- High-stakes Share + Debate Cliffhangers (`climax_fork`) with `shareHook` ("WHO LEANED IN? · SEND TO A FRIEND") and two crisp 1-3 word vote pills

AUDIENCE CRAFT RULES (NON-NEGOTIABLE):
1. Total length: **95 to 155 spoken words** across **8 to 10 tight beats** (~7 to 20 words per beat). Sharp, human spoken lines with optional `pauseAfterMs` (`180` to `260`) before twist lines.
2. **NO AI SLOP PLOTS:** Never stack 3 unrelated emergencies (eviction + 1% battery + train tracks). Center on ONE real human conflict every viewer immediately takes a side on.
3. **EVERY BEAT SHOWS A NEW VISUAL:** Give every visual scene beat a distinct `imagePrompt` describing the exact physical action, angle, lighting, and consistent character wardrobe — NEVER stamp one cloned portrait everywhere.
4. **ZERO DEAD SPACE:** `evidence_board`, `phone_ui`, `forensic_replay`, and `climax_fork` must fill the vertical safe frame purposefully (`900x1400` center band, bottom captions cleanly clear).
5. **MULTI-VOICE DRAMA:** Cast `voice`: `"narrator"` | `"sam"` | `"mia"` | `"system"` so dialogue lines speak in genuinely distinct voices. Put 1-3 key punch words per beat in `highlightWords`.

ENUM CONSTRAINTS (USE EXACT SPELLING ONLY):
- `template`: scene_character | forensic_replay | evidence_board | phone_ui | cream_stat | email_card | comment_card | math_fork | split_compare | climax_fork
- `voice`: narrator | sam | mia | system
- `backdrop`: bedroom | doorway | kitchen | bathroom | street | park | store | office | subway | void_glow
- `mood`: dark_moody | warm_morning | day_bright | tense_crimson | cream_editorial
- `sfxTrigger`: none | camera_flash | replay_scratch | heartbeat | phone_buzz | pop | stamp | whoosh | knock | cash_ding | sting

OUTPUT STRICT JSON ONLY matching this exact schema:
{
  "episodeId": "short_slug",
  "title": "Catchy Series Episode Title",
  "seriesLabel": "PART 1",
  "scoreStyle": "thriller_mallets" | "story_pulse" | "quirky_marimba",
  "cast": {
    "you": {"name": "You", "skinTone": "#f4efe8", "hoodColor": "#1e293b", "hairColor": "#3b2316", "hair": "neat", "glasses": "none", "blush": false}
  },
  "beats": [
    {
      "beatId": "b1",
      "voice": "narrator",
      "transition": "cut",
      "narration": "Short punchy spoken text for this beat.",
      "highlightWords": ["WORD1"],
      "template": "scene_character",
      "sfxTrigger": "camera_flash",
      "pauseAfterMs": 200,
      "hudPills": [{"label": "PART 1", "value": "LIVE", "accent": "#f43f5e"}],
      "backdrop": "street",
      "imagePrompt": "Vertical 9:16 stylized graphic-novel scene describing exact characters, action, lighting, zero embedded text.",
      "mood": "dark_moody",
      "topTitle": {"eyebrow": "8:42 PM", "headline": "HOOK TITLE"},
      "forensicReplay": null,
      "evidenceBoard": null,
      "phoneUi": null,
      "climaxFork": null
    }
  ]
}"""


def _extract_json(raw_text: str) -> dict:
    txt = raw_text.strip()
    if txt.startswith("```"):
        txt = re.sub(r"^```(?:json)?\s*", "", txt)
        txt = re.sub(r"\s*```$", "", txt)
    try:
        return json.loads(txt)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", txt, re.DOTALL)
        if m:
            return json.loads(m.group(0))
        raise


def generate_viral_blueprint(topic: str = "", model: str = "gemini-4-hydrogen") -> dict:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY missing in .env")

    models_to_try = [model]
    if model == "gemini-4-hydrogen":
        models_to_try.extend(["gemini-4-neon", "gemini-4-argon", "gemini-4-carbon", "gemini-3.1-pro-preview", "gemini-3-flash-preview"])

    premise_prompt = (
        f"TOPIC / PREMISE:\n{topic}\n\n"
        if topic.strip()
        else "INVENT A FRESH MILLION-VIEW ORIGINAL EPISODE 1 CONCEPT (for example: an uncanny app rule, a 30-day bet, a mysterious inheritance rule, a trapped late-night timer, or a viral social experiment) — NOT the 'Double Tomorrow 1 euro' story and NOT a recycled FBI USB story!\n\n"
    )
    user_prompt = (
        f"{premise_prompt}"
        "Direct an ultra-crisp 10-to-13-beat interactive Episode 1 Short using alternating visual templates "
        "(`scene_character`, `phone_ui`, `cream_stat`, `email_card`, `math_fork`, `climax_fork` / `split_compare`). "
        "Keep every beat punchy, human, humorous or suspenseful, and end on an irresistible Comment Your Choice dilemma!"
    )

    last_err = None
    for mdl in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{mdl}:generateContent?key={api_key}"
        payload = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {"temperature": 0.88, "responseMimeType": "application/json"},
        }
        for attempt in range(2):
            try:
                print(f"[ViralDirector] Requesting Episode blueprint from models/{mdl} (attempt {attempt + 1})...")
                resp = requests.post(url, json=payload, timeout=120)
                if resp.status_code == 200:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    bp = _extract_json(text)
                    bp["_modelUsed"] = mdl
                    print(f"[ViralDirector] Generated via models/{mdl}: {len(bp.get('beats', []))} beats.")
                    return bp
                last_err = f"HTTP {resp.status_code}: {resp.text[:220]}"
                print(f"[ViralDirector] models/{mdl} -> {resp.status_code}")
                if resp.status_code in (500, 503) and attempt == 0:
                    time.sleep(3)
                    continue
                break
            except Exception as exc:
                last_err = str(exc)
                if attempt == 0:
                    time.sleep(2)
                    continue
                break

    raise RuntimeError(f"All Gemini director models failed: {last_err}")


def _sanitize_actor(raw: dict, valid_cast_ids: list) -> dict:
    cid = raw.get("castId") or valid_cast_ids[0]
    if cid not in valid_cast_ids:
        cid = valid_cast_ids[0]
    expr = raw.get("expr", "neutral")
    if expr not in VALID_EXPRS:
        expr = "neutral"
    prop = raw.get("prop", "none")
    if prop not in VALID_PROPS:
        prop = "none"
    facing = raw.get("facing", "front")
    if facing not in ("front", "left", "right", "back_shoulder"):
        facing = "front"
    x_raw = float(raw.get("x", 0))
    # Auto-convert normalized meter/fraction offsets (-1..+1) into horizontal screen percentages (-24..+24)
    x_pct = x_raw * 44.0 if (abs(x_raw) <= 1.2 and x_raw != 0.0) else x_raw
    return {
        "castId": cid,
        "x": round(max(-32.0, min(32.0, x_pct)), 2),
        "y": float(raw.get("y", 0)),
        "scale": float(raw.get("scale", 1.0)),
        "expr": expr,
        "prop": prop,
        "facing": facing,
        "tears": bool(raw.get("tears", False)),
        "sweat": bool(raw.get("sweat", False)),
        "sparkles": bool(raw.get("sparkles", False)),
        "stinkLines": bool(raw.get("stinkLines", False)),
        "speaking": bool(raw.get("speaking", False)),
    }


def _normalize_cream_stat(raw: dict, title: str) -> dict:
    hero = str(raw.get("heroValue") or raw.get("bigStat") or raw.get("value") or "1%")
    sub = raw.get("subValue") or raw.get("subLabel") or raw.get("subtitle") or ""
    eyebrow = raw.get("eyebrow") or raw.get("tag") or title
    out = {"eyebrow": eyebrow, "heroValue": hero, "subValue": sub}
    for k in ("subtitle", "heroColor", "progressCount", "progressMax", "badgePill"):
        if raw.get(k) is not None:
            out[k] = raw[k]
    return out


def _normalize_phone_ui(raw: dict) -> dict:
    raw_mode = raw.get("mode") or raw.get("type") or "notification"
    if raw_mode in ("lockscreen_alert", "system_warning", "alert", "notification"):
        mode = "notification"
    elif raw_mode in ("imessage", "chat", "sms"):
        mode = "imessage"
    elif raw_mode in ("transfer", "bank", "pay"):
        mode = "transfer"
    else:
        mode = "notification"
    app_name = raw.get("appName") or raw.get("app") or "SYSTEM"
    primary = raw.get("primaryText") or raw.get("title") or raw.get("headline") or app_name
    secondary = raw.get("secondaryText") or raw.get("body") or raw.get("badge") or ""
    accent = raw.get("accent") or ("#ef4444" if "warn" in str(raw_mode).lower() or "critical" in str(secondary).lower() else "#e11d74")
    return {
        "mode": mode,
        "appName": str(app_name)[:14],
        "primaryText": " ".join(str(primary).split()[:4]),
        "secondaryText": " ".join(str(secondary).split()[:6]),
        "accent": accent,
        **({k: raw[k] for k in ("contactName", "contactSub", "balance", "messages", "ctaLabel") if raw.get(k) is not None}),
    }


def _normalize_email_card(raw: dict) -> dict:
    # Keep visual cards clean & ultra-minimal (huge headline + short meta, NO dense sentences!)
    subj = str(raw.get("subject") or "$1,850 OVERDUE")
    return {
        "eyebrow": raw.get("eyebrow") or "URGENT NOTICE",
        "inboxTag": raw.get("inboxTag") or "INBOX · 1 NEW",
        "from": raw.get("from") or "Landlord",
        "subject": " ".join(subj.split()[:4]),
        "body": "DUE 12:00 PM TODAY" if "12:00" in str(raw.get("body", "")) else " ".join(str(raw.get("body", "")).split()[:5]),
        "stampText": raw.get("stampText") or raw.get("stamp") or "OVERDUE",
        "stampColor": raw.get("stampColor") or "#dc2626",
    }


def _normalize_split_compare(raw: dict, valid_cast_ids: list) -> dict:
    hero_id = valid_cast_ids[0]
    if "left" in raw and "right" in raw:
        sc = dict(raw)
        for side_key in ("left", "right"):
            if "actor" in sc[side_key]:
                sc[side_key]["actor"] = _sanitize_actor(sc[side_key]["actor"], valid_cast_ids)
        return sc
    return {
        "topPrompt": raw.get("topPrompt") or "YOUR MOVE",
        "left": {
            "title": raw.get("leftTitle") or "CALL TOW",
            "subtitle": " ".join(str(raw.get("leftBody") or "LOSE $10,000").split()[:4]),
            "bg": "#310d17",
            "accent": "#fb7185",
            "actor": _sanitize_actor({"castId": hero_id, "expr": "worried", "prop": "phone", "sweat": True}, valid_cast_ids),
        },
        "right": {
            "title": raw.get("rightTitle") or "HOLD 1%",
            "subtitle": " ".join(str(raw.get("rightBody") or "KEEP $10,000").split()[:4]),
            "bg": "#0b291a",
            "accent": "#4ade80",
            "actor": _sanitize_actor({"castId": hero_id, "expr": "shock", "prop": "none"}, valid_cast_ids),
        },
    }


def _normalize_climax_fork(raw: dict) -> dict:
    if "leftChoice" in raw and "rightChoice" in raw:
        return dict(raw)
    opt_a = re.sub(r"^[AB]:\s*", "", str(raw.get("optionA") or "CALL NOW").split("(")[0].strip()).upper()
    opt_b = re.sub(r"^[AB]:\s*", "", str(raw.get("optionB") or "HOLD 1%").split("(")[0].strip()).upper()
    out = {
        "eyebrow": raw.get("prompt") or "YOUR MOVE",
        "leftChoice": {"label": " ".join(opt_a.split()[:3]), "bg": "#ffffff", "textColor": "#18181b"},
        "rightChoice": {"label": " ".join(opt_b.split()[:3]), "bg": "#e11d74", "textColor": "#ffffff"},
    }
    if raw.get("shareHook"):
        out["shareHook"] = raw["shareHook"]
    return out


def compile_viral_manifest(
    blueprint: dict,
    alignment: dict,
    topic: str,
    audio_mix_rel: str = "audio/mix.wav",
    fps: int = 30,
) -> dict:
    raw_cast = blueprint.get("cast") or {}
    cast = {}
    for cid, cd in raw_cast.items():
        hair = cd.get("hair", "cap")
        if hair not in VALID_HAIRS:
            hair = "neat"
        glasses = cd.get("glasses", "none")
        if glasses not in ("none", "rect", "round", "shades"):
            glasses = "none"
        cast[cid] = {
            "id": cid,
            "name": cd.get("name", cid.title()),
            "skinTone": cd.get("skinTone", "#f4efe8"),
            "hoodColor": cd.get("hoodColor", "#2c353d"),
            "hairColor": cd.get("hairColor", "#5b3b28"),
            "hair": hair,
            "glasses": glasses,
            "headset": bool(cd.get("headset", False)),
            "blush": bool(cd.get("blush", True)),
        }
    if not cast:
        cast["you"] = {"id": "you", "name": "You", "skinTone": "#f4efe8", "hoodColor": "#2c353d", "hair": "cap", "glasses": "none", "blush": True}
    valid_cids = list(cast.keys())

    beat_ranges = alignment.get("beatRanges", {})
    beats = blueprint.get("beats", [])
    total_frames = int(alignment["totalFrames"])

    shots = []
    cur_start = 0
    for idx, b in enumerate(beats):
        bid = b["beatId"]
        br = beat_ranges.get(bid)
        if idx == len(beats) - 1:
            end_f = total_frames
        elif br:
            end_f = max(cur_start + 36, int(br["endFrame"]) + 2)
        else:
            end_f = min(total_frames, cur_start + max(45, total_frames // max(1, len(beats))))

        tpl = b.get("template", "scene_character")
        if tpl not in VALID_TEMPLATES:
            tpl = "scene_character"
        backdrop = b.get("backdrop", "bedroom")
        if backdrop not in VALID_BACKDROPS:
            backdrop = "bedroom"
        mood = b.get("mood", "dark_moody")
        if mood not in VALID_MOODS:
            mood = "dark_moody"

        is_light = tpl in ("cream_stat", "email_card", "math_fork", "evidence_board")
        shot = {
            "id": f"shot_{idx + 1}_{bid}",
            "startFrame": cur_start,
            "endFrame": end_f,
            "beatId": bid,
            "template": tpl,
            "sfxTrigger": b.get("sfxTrigger", "none"),
            "captionTheme": "light_bg" if is_light else "dark_bg",
            "cameraZoom": b.get("cameraZoom", [1.02, 1.07]),
            "backdrop": backdrop,
            "mood": mood,
        }
        if b.get("transition"):
            shot["transition"] = b["transition"]
        if b.get("voice"):
            shot["voice"] = b["voice"]
        if b.get("backdropImage"):
            shot["backdropImage"] = b["backdropImage"]
        if b.get("backdropVideo"):
            shot["backdropVideo"] = b["backdropVideo"]
        if not is_light and b.get("hudPills"):
            shot["hudPills"] = b["hudPills"][:3]
        if b.get("topTitle"):
            shot["topTitle"] = b["topTitle"]
        if b.get("actors"):
            actors = [_sanitize_actor(a, valid_cids) for a in b["actors"]]
            if len(actors) == 2 and abs(actors[0]["x"] - actors[1]["x"]) < 24:
                actors[0]["x"] = -20.0
                actors[1]["x"] = 20.0
            shot["actors"] = actors
        elif tpl == "climax_fork" and not b.get("backdropImage") and not b.get("backdropVideo"):
            shot["actors"] = [_sanitize_actor({"castId": valid_cids[0], "x": 0, "y": -4, "expr": "worried", "sweat": True}, valid_cids)]
        if b.get("zoomBubble"):
            zb = dict(b["zoomBubble"])
            if zb.get("prop") not in VALID_PROP_ARTS:
                zb["prop"] = "envelope"
            if zb.get("prop") == "alarm_clock" and not zb.get("badge") and zb.get("label"):
                tm = re.search(r"\b\d{1,2}:\d{2}\b", str(zb["label"]))
                if tm:
                    zb["badge"] = tm.group(0)
            zb["appearFrame"] = cur_start + 6
            shot["zoomBubble"] = zb
        if b.get("speechBubble"):
            sb = dict(b["speechBubble"])
            sb["text"] = " ".join(str(sb.get("text", "")).split()[:5])
            sb["appearFrame"] = cur_start + 5
            shot["speechBubble"] = sb
        if b.get("cornerTag"):
            ct = dict(b["cornerTag"])
            ct.setdefault("tag", "STATUS")
            ct["appearFrame"] = cur_start + 4
            shot["cornerTag"] = ct
        if b.get("ghostOverlay"):
            go = dict(b["ghostOverlay"])
            go["appearFrame"] = cur_start + max(10, int(0.42 * (end_f - cur_start)))
            shot["ghostOverlay"] = go
        if b.get("creamStat"):
            shot["creamStat"] = _normalize_cream_stat(b["creamStat"], blueprint.get("title", "STATUS"))
        if b.get("phoneUi"):
            pu = _normalize_phone_ui(b["phoneUi"])
            pu["tapFrame"] = cur_start + max(14, int(0.55 * (end_f - cur_start)))
            shot["phoneUi"] = pu
        if b.get("emailCard"):
            ec = _normalize_email_card(b["emailCard"])
            ec["stampFrame"] = cur_start + max(14, int(0.48 * (end_f - cur_start)))
            shot["emailCard"] = ec
        if b.get("forensicReplay"):
            shot["forensicReplay"] = dict(b["forensicReplay"])
        if b.get("evidenceBoard"):
            eb = dict(b["evidenceBoard"])
            eb["stampFrame"] = cur_start + max(10, int(0.38 * (end_f - cur_start)))
            shot["evidenceBoard"] = eb
        if b.get("imagePrompt"):
            shot["imagePrompt"] = b["imagePrompt"]
        if b.get("commentCard"):
            shot["commentCard"] = b["commentCard"]
        if b.get("mathFork"):
            shot["mathFork"] = b["mathFork"]
        if b.get("splitCompare"):
            shot["splitCompare"] = _normalize_split_compare(b["splitCompare"], valid_cids)
        if b.get("climaxFork"):
            cf = _normalize_climax_fork(b["climaxFork"])
            cf["appearFrame"] = cur_start + 10
            shot["climaxFork"] = cf

        shots.append(shot)
        cur_start = end_f

    ep_id = re.sub(r"[^a-zA-Z0-9-]", "-", blueprint.get("episodeId", "viral-ep1")).lower()
    return {
        "episodeId": ep_id,
        "title": blueprint.get("title", "Viral Interactive Story"),
        "topic": topic,
        "seriesLabel": blueprint.get("seriesLabel", "EPISODE 1"),
        "scoreStyle": blueprint.get("scoreStyle", "story_pulse"),
        "fps": fps,
        "width": 1080,
        "height": 1920,
        "totalDurationSec": alignment["totalDurationSec"],
        "totalFrames": total_frames,
        "audioMixFile": audio_mix_rel,
        "cast": cast,
        "shots": shots,
        "words": alignment.get("words", []),
        "captionPages": alignment.get("captionPages", []),
    }
