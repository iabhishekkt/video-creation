#!/usr/bin/env python3
"""
ai_director.py — Gemini 4 Hydrogen Storyboard & 3D Cinematography Director + Deterministic Compiler.
Generates original multi-shot 3D Toon Short blueprints via `models/gemini-4-hydrogen`, then binds every
camera move, actor keyframe, prop reveal, and 2D comic FX deterministically to exact TTS word frames
with automatic 9:16 frustum safety validation.
"""
import json
import math
import os
import re
import time
import requests
from dotenv import load_dotenv

load_dotenv(r"e:\Reels\.env")

VALID_SETS = {
    "bedroom_night",
    "boardroom",
    "corridor_vault",
    "house_patio",
    "city_street",
    "car_interior",
    "nature_valley",
    "void_stage",
}
VALID_MOODS = {"day", "golden", "night_neon", "indoor_warm"}
VALID_EXPRS = {
    "neutral", "stern", "grin", "laugh", "nervous", "shock",
    "relief", "pained", "smile", "smirk", "dazed", "calculating",
}
VALID_GARMENTS = {"hoodie", "suit", "vest", "tshirt", "coat", "uniform"}
VALID_HATS = {
    "none", "cap", "beanie", "spiky", "neat", "longhair",
    "fedora", "helmet", "tophat", "bonnet",
}
VALID_GLASSES = {"none", "round", "rect", "aviators", "nvg"}
VALID_ARM_POSES = {"idle", "wave", "point", "reach", "hold_up", "crossed"}
VALID_PROPS = {
    "phone", "cash", "briefcase", "usb_gold", "battery", "scanner",
    "mug", "flashlight", "clipboard", "ringbox",
}
VALID_3D_PROPS = {
    "desk", "bed", "duffel", "safe", "phone_giant", "table", "screen",
    "car", "door", "vent", "scanner_cone", "tree", "lamp", "crate",
}
VALID_FX = {"burst", "shock", "money", "radar", "puff", "note", "sweat"}


SYSTEM_PROMPT = """You are an elite Pixar/DreamWorks + YouTube Shorts Animation Director.
You direct complete 3D painted-world animated shorts starring expressive 2D bean-head toon characters.

STORYTELLING RULES (CRITICAL):
- Runtime: ~42 to 54 seconds total across 6 or 7 tight story beats (`150` to `188` words total, ~24–30 words per beat).
- Beat 1 (Hook, 0–5s): Drop STRAIGHT into the crisis, confrontation, heist reveal, or impossible decision! ZERO greetings or "Have you ever wondered".
- Beats 2–5: Escalate physically AND emotionally! Change locations (`set`) across the story (3 to 5 distinct 3D sets across 6–7 shots) and change camera scale (`establishing` -> `medium` -> `closeup` -> `low_hero` -> `over_shoulder`).
- Show visually: give characters changing expressions (`nervous`, `calculating`, `shock`, `smirk`, `stern`, `grin`, `dazed`), real props (`phone`, `cash`, `briefcase`, `usb_gold`, `battery`, `scanner`, `mug`, `flashlight`, `clipboard`, `ringbox`), walking entrances (`stroll`, `march`), 3D set props (`safe`, `duffel`, `phone_giant`, `screen`, `car`, `crate`, `scanner_cone`), and crisp comic FX (`shock`, `burst`, `money`, `radar`, `sweat`, `note`).
- Keep `narration` clean spoken English with punctuation, NO markdown, NO stage directions. Put 2–3 high-impact uppercase or key cue words in `highlightWords` per beat.

3D SET ATLAS & SAFE COORDINATES (1 unit = 1 meter, actor height = 2.16m standing, eye y = 1.55m, head top y = 1.95m):
1. `bedroom_night`: Room x:[-5.5..5.5], z:[-4.5..4.5]. Desk/monitor at x:-1.2, z:-3.8. Bed at x:3.4, z:-2.5. Best acting floor: x:[-2.2..1.5], z:[-2.2..1.5]. Camera z:[2.8..4.6], y:[1.3..1.9], look y:[1.15..1.45]. Supports `screenData` on monitor!
2. `boardroom`: Skyscraper office x:[-7..7], z:[-6.5..6.5]. Mahogany table spans x:[-1.45..1.45], z:[-5.2..2.2], table height y:0.92. Seated chairs at x:±1.95, z:-3.6/-1.8/0.0 (actors sitting use y:0.42, mode:"sit"). Standing floor: x:[-3.5..3.5], z:[2.5..4.2] OR x:[-1.2..1.2], z:[-6.2..-5.3] in front of giant wall `screenData`!
3. `corridor_vault`: Brick bunker/subway corridor x:[-2.8..2.8], z:[-8.5..6.5]. Steel vault door at z:-9.1. Actors stand x:[-1.8..1.8], z:[-6.5..2.0]. Supports left wall `screenData`! Camera looking down corridor from z:[2.5..5.5] toward z:[-7..-1].
4. `house_patio`: Split cutaway! Suburban house interior x:[-5.5..3.5], z:[-6.5..-1.2]; outdoor concrete patio x:[-3.5..5.5], z:[-1.0..3.5]; subterranean dirt cutaway under patio at y:[-6.0..-0.3], z:[0.0..2.8] (place `safe` underground at e.g. y:-3.4 or scan above ground at y:0). Cameras at z:[6.0..8.8] looking `-z`.
5. `city_street`: Asphalt x:[-3.4..3.4], sidewalks x:[-4.8..-3.8] and [3.8..4.8], z:[-24..14]. Camera looking down street (`pos:[1.6, 1.8, 7.0], look:[0.0, 1.35, -3.0]`).
6. `car_interior`: Driver cockpit. Actor sits at `x:-0.75, y:0.32, z:0.55, mode:"sit"`, passenger at `x:0.75, y:0.32, z:0.55, mode:"sit"`. Camera inside backseat `pos:[0.25, 1.48, 2.05], look:[-0.45, 1.18, -1.5]`!
7. `nature_valley`: Outdoor open valley path x:[-2.0..2.0], z:[-35..12].
8. `void_stage`: Sleek dark holographic grid stage x:[-8..8], z:[-8..8] with dramatic screen panels or spotlights.

CRITICAL 9:16 VERTICAL FRUSTUM FRAMING MATH:
- Portrait 9:16 is NARROW horizontally: `halfWidth = 0.216 * camera_distance`.
- For solo closeup (`dist = 3.2..4.0m`): visible width is ONLY `look[0] ± 0.75m`. Keep hero `x` within `look[0] ± 0.30m`!
- For 2-character standoff (`dist = 4.8..6.2m`): keep Actor 1 at `x ≈ -0.65` and Actor 2 at `x ≈ +0.65`, with `look[0] = 0.0`! NEVER separate two interacting actors in the same closeup by `> 1.5m` horizontally!
- Always keep `focusPoint` matching the hero actor's `[x, 1.45, z]` and `dofInf` in `4..12` (`0` for ultra-wide establishing shots).
- Always keep `fx` `y` around `1.75..2.0` (just beside or above head) so FX never clip off the top of screen!
- Avoid `y` > 2.0 on FX.

OUTPUT STRICT JSON ONLY (no markdown fences) matching this schema:
{
  "episodeId": "short_slug",
  "title": "Catchy 4-7 Word Title",
  "scoreStyle": "thriller_heist" | "mystery_noir" | "comedy_quirky" | "epic_dramatic",
  "beats": [
    {
      "beatId": "b1",
      "narration": "Exact spoken words for this beat.",
      "highlightWords": ["KEY1", "KEY2"]
    }
  ],
  "cast": {
    "hero_id": {
      "name": "Name",
      "outfit": {
        "garment": "hoodie"|"suit"|"vest"|"tshirt"|"coat"|"uniform",
        "jacket": "#hex",
        "pants": "#hex",
        "boots": "#hex",
        "tieColor": "#hex (optional)",
        "badgeText": "FBI|CEO|SEC (optional)",
        "hat": "none"|"cap"|"beanie"|"spiky"|"neat"|"longhair"|"fedora"|"helmet"|"tophat"|"bonnet",
        "hatColor": "#hex",
        "hairColor": "#hex",
        "glasses": "none"|"round"|"rect"|"aviators"|"nvg",
        "beard": false,
        "build": "adult"|"stout"|"kid"
      }
    }
  },
  "shots": [
    {
      "id": "shot_1",
      "beatIds": ["b1"],
      "set": "bedroom_night",
      "mood": "night_neon",
      "dofInf": 7,
      "focusPoint": [0, 1.4, -0.5],
      "flashOnEnter": true,
      "crossfadeFrames": 0,
      "screenData": {"title": "TOP LABEL", "value": "$4.2M", "sub": "STATUS LINE", "accent": "#facc15"},
      "hudPill": {"leftLabel": "DAY 01", "leftValue": "02:14 AM", "rightLabel": "ALERT", "rightValue": "CRITICAL", "accent": "#ef4444"},
      "camKeys": [
        {"tNorm": 0.0, "dur": 0, "pos": [-0.8, 1.65, 3.8], "look": [0.0, 1.35, -0.6], "fov": 42, "pushRate": 0.002},
        {"tNorm": 0.45, "dur": 26, "pos": [0.4, 1.52, 3.2], "look": [0.0, 1.42, -0.5], "fov": 38, "roll": 0.03}
      ],
      "actors": [
        {
          "castId": "hero_id",
          "keyframes": [
            {"tNorm": 0.0, "x": 0.0, "y": 0, "z": -0.5, "expr": "nervous", "look": 0.4, "facing": 0, "mode": "stand", "prop": "phone", "armPose": "idle", "speaking": true},
            {"tNorm": 0.55, "triggerWord": "spoken_word_or_empty", "x": 0.15, "y": 0, "z": -0.2, "expr": "shock", "look": -0.3, "facing": 0, "mode": "stroll", "prop": "phone", "armPose": "hold_up", "speaking": true}
          ]
        }
      ],
      "props": [
        {"id": "p1", "kind": "duffel", "x": 2.8, "y": 0.65, "z": -2.0, "scale": 1.0, "appearNorm": 0.0}
      ],
      "fx": [
        {"kind": "shock", "tNorm": 0.55, "triggerWord": "optional_word", "durSec": 0.85, "x": 0.2, "y": 1.9, "z": -0.2, "scale": 0.9, "color": "#ef4444"}
      ]
    }
  ],
  "verdict": {
    "enabled": true,
    "beatId": "b6",
    "question": "WOULD YOU...",
    "optionA": {"tag": "OPTION A", "title": "Punchy 3-5 word choice", "sub": "Short consequence", "tNorm": 0.15},
    "optionB": {"tag": "OPTION B", "title": "Punchy 3-5 word choice", "sub": "Short consequence", "tNorm": 0.50},
    "cta": "COMMENT A OR B"
  }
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


def generate_story_blueprint(topic: str, model: str = "gemini-4-hydrogen") -> dict:
    """Calls Gemini 4 Hydrogen (primary) to write & storyboard a complete 3D Animated Short."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY missing in e:\\Reels\\.env")

    # Prioritize Gemini 4 Hydrogen -> Neon -> Argon -> Carbon -> 3.1 Pro -> 3 Flash (never 3.8-flash)
    models_to_try = [model]
    if model == "gemini-4-hydrogen":
        models_to_try.extend([
            "gemini-4-neon",
            "gemini-4-argon",
            "gemini-4-carbon",
            "gemini-3.1-pro-preview",
            "gemini-3-flash-preview",
        ])

    user_prompt = (
        f"TOPIC / PREMISE:\n{topic}\n\n"
        f"Direct a complete, original, visually thrilling 6-beat (~45-52s) 3D Toon Short for this topic. "
        f"Use rich 3D visual storytelling across multiple sets (`set`), distinct recurring characters (`cast`), "
        f"specific props, camera glides, and expressive acting. Remember strict 9:16 horizontal bounds!"
    )

    last_err = None
    for mdl in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{mdl}:generateContent?key={api_key}"
        payload = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {
                "temperature": 0.82,
                "responseMimeType": "application/json",
            },
        }
        for attempt in range(2):
            try:
                print(f"[AIDirector] Requesting storyboard from models/{mdl} (attempt {attempt + 1})...")
                resp = requests.post(url, json=payload, timeout=120)
                if resp.status_code == 200:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    bp = _extract_json(text)
                    bp["_modelUsed"] = mdl
                    print(f"[AIDirector] Generated blueprint via models/{mdl}: {len(bp.get('beats', []))} beats, {len(bp.get('shots', []))} shots.")
                    return bp
                last_err = f"HTTP {resp.status_code}: {resp.text[:250]}"
                print(f"[AIDirector] models/{mdl} -> {resp.status_code}")
                if resp.status_code in (500, 503) and attempt == 0:
                    time.sleep(3)
                    continue
                break
            except Exception as exc:
                last_err = str(exc)
                print(f"[AIDirector] models/{mdl} error: {exc}")
                if attempt == 0:
                    time.sleep(2)
                    continue
                break

    raise RuntimeError(f"All Gemini director models failed: {last_err}")


def _resolve_trigger_frame(trigger_word: str, beat_words: list, fallback_frame: int) -> int:
    if not trigger_word or not beat_words:
        return fallback_frame
    tw = re.sub(r"[^\w]", "", trigger_word).lower()
    if not tw:
        return fallback_frame
    for w in beat_words:
        cw = re.sub(r"[^\w]", "", w["text"]).lower()
        if cw == tw or tw in cw:
            return int(w["startFrame"])
    return fallback_frame


def _sanitize_outfit(raw: dict) -> dict:
    o = dict(raw or {})
    if o.get("garment") not in VALID_GARMENTS:
        o["garment"] = "hoodie"
    if o.get("hat") not in VALID_HATS:
        o["hat"] = "none"
    if o.get("glasses") not in VALID_GLASSES:
        o["glasses"] = "none"
    if o.get("build") not in ("adult", "stout", "kid"):
        o["build"] = "adult"
    o.setdefault("jacket", "#334155")
    o.setdefault("pants", "#1e293b")
    o.setdefault("boots", "#111827")
    return o


def compile_episode_manifest(
    blueprint: dict,
    alignment: dict,
    topic: str,
    audio_mix_rel: str = "audio/mix.wav",
    fps: int = 30,
) -> dict:
    """
    Converts Gemini storyboard blueprint (`tNorm` + `beatIds` + `triggerWord`) + real TTS alignment
    into a watertight, zero-overlap, frustum-validated `EpisodeManifest`.
    """
    beat_ranges = alignment.get("beatRanges", {})
    beats = blueprint.get("beats", [])
    cast_map = blueprint.get("cast", {})
    raw_shots = blueprint.get("shots", [])
    verdict_raw = blueprint.get("verdict") or {}

    # Ensure every beat is covered cleanly across continuous integer shots
    compiled_shots = []
    cur_start = 0

    for idx, rs in enumerate(raw_shots):
        bids = [b for b in rs.get("beatIds", []) if b in beat_ranges]
        if bids:
            b_end = beat_ranges[bids[-1]]["endFrame"]
            shot_words = []
            for bid in bids:
                shot_words.extend(beat_ranges[bid].get("words", []))
        else:
            b_end = cur_start + max(90, int(round(alignment["totalFrames"] / max(1, len(raw_shots)))))
            shot_words = alignment.get("words", [])

        end_f = int(alignment["totalFrames"]) if idx == len(raw_shots) - 1 else max(cur_start + 45, int(b_end))
        span = max(30, end_f - cur_start)

        set_name = rs.get("set", "void_stage")
        if set_name not in VALID_SETS:
            set_name = "void_stage"
        mood = rs.get("mood", "night_neon")
        if mood not in VALID_MOODS:
            mood = "night_neon"

        is_verdict_shot = bool(
            verdict_raw.get("enabled")
            and ((verdict_raw.get("beatId") in rs.get("beatIds", [])) or idx == len(raw_shots) - 1)
        )

        # Compile Props first so actors can respect prop clearance boxes
        props = []
        for p_idx, rp in enumerate(rs.get("props", [])):
            kind = rp.get("kind", "crate")
            if kind not in VALID_3D_PROPS:
                continue
            pr = {
                "id": rp.get("id", f"prop_{p_idx}"),
                "kind": kind,
                "x": round(float(rp.get("x", 0.0)), 3),
                "y": round(float(rp.get("y", 0.0)), 3),
                "z": round(float(rp.get("z", 0.0)), 3),
                "scale": round(float(rp.get("scale", 1.0)), 2),
            }
            for opt_k in ("rotY", "color", "label", "value", "accent"):
                if rp.get(opt_k) is not None:
                    pr[opt_k] = rp[opt_k]
            if rp.get("appearNorm") is not None:
                fb = cur_start + int(round(float(rp["appearNorm"]) * span))
                pr["appearFrame"] = _resolve_trigger_frame(rp.get("triggerWord", ""), shot_words, fb)
            props.append(pr)

        # Compile Actors & enforce non-overlapping placements
        actors = []
        used_xz = []
        for a_idx, ra in enumerate(rs.get("actors", [])):
            cid = ra.get("castId") or ra.get("id") or f"actor_{a_idx}"
            c_def = cast_map.get(cid, {})
            name = c_def.get("name", cid.title())
            outfit = _sanitize_outfit(c_def.get("outfit") or ra.get("outfit") or {})

            kfs = []
            for k_idx, rk in enumerate(ra.get("keyframes", [])):
                tn = float(rk.get("tNorm", k_idx / max(1, len(ra.get("keyframes", [])))))
                fb_frame = cur_start + int(round(tn * span))
                kf_frame = _resolve_trigger_frame(rk.get("triggerWord", ""), shot_words, fb_frame)
                kf_frame = cur_start if k_idx == 0 else max(cur_start + 1, min(end_f - 4, kf_frame))

                expr = rk.get("expr", "neutral")
                if expr not in VALID_EXPRS:
                    expr = "neutral"
                arm_pose = rk.get("armPose", "idle")
                if arm_pose == "shiver":
                    arm_pose = "hold_up"
                if arm_pose not in VALID_ARM_POSES:
                    arm_pose = "idle"
                prop = rk.get("prop")
                if prop in ("duffel", "bag"):
                    prop = "briefcase"
                if prop is not None and not isinstance(prop, list) and prop not in VALID_PROPS:
                    prop = None

                ax = float(rk.get("x", 0.0))
                ay = float(rk.get("y", 0.0))
                az = float(rk.get("z", 0.0))
                mode = rk.get("mode", "stand") if rk.get("mode") in ("march", "stroll", "stand", "sit", "fall") else "stand"

                # Push standing actors clear of solid 3D props (car, safe, desk, table) so nobody intersects meshes
                if mode != "sit":
                    for pr in props:
                        sc_p = float(pr.get("scale", 1.0))
                        if pr["kind"] == "car":
                            px_rad, pz_rad = 1.15 * sc_p, 2.25 * sc_p
                        elif pr["kind"] in ("safe", "desk", "table"):
                            px_rad, pz_rad = 0.9 * sc_p, 0.8 * sc_p
                        else:
                            continue
                        if abs(ax - pr["x"]) < px_rad and abs(az - pr["z"]) < pz_rad and abs(ay - pr["y"]) < 1.5:
                            ax = pr["x"] + (px_rad + 0.45 if ax >= pr["x"] else -(px_rad + 0.45))

                # Ensure slight lateral clearance if first keyframe overlaps another actor
                if k_idx == 0:
                    for ox, oz in used_xz:
                        if abs(ax - ox) < 0.42 and abs(az - oz) < 0.42:
                            ax += 0.65 if ax >= ox else -0.65
                    used_xz.append((ax, az))

                kfs.append({
                    "frame": int(kf_frame),
                    "x": round(ax, 3),
                    "y": round(ay, 3),
                    "z": round(az, 3),
                    "expr": expr,
                    "look": round(float(rk.get("look", 0.0)), 2),
                    "facing": int(max(-1, min(1, rk.get("facing", 0)))),
                    "mode": mode,
                    "armPose": arm_pose,
                    "prop": prop,
                    "scale": round(float(rk.get("scale", 1.0)), 2),
                    "speaking": bool(rk.get("speaking", True)),
                })

            kfs.sort(key=lambda x: x["frame"])
            if not kfs:
                kfs.append({"frame": cur_start, "x": 0, "y": 0, "z": 0, "expr": "neutral", "facing": 0, "mode": "stand", "speaking": True})
            actors.append({"id": cid, "name": name, "outfit": outfit, "keyframes": kfs})

        # Compute actor horizontal envelope for camera frustum guard
        actor_xs = [k["x"] for a in actors for k in a["keyframes"]]
        actor_zs = [k["z"] for a in actors for k in a["keyframes"]]
        mid_x = 0.5 * (min(actor_xs) + max(actor_xs)) if actor_xs else 0.0
        max_dx = 0.5 * (max(actor_xs) - min(actor_xs)) if actor_xs else 0.3
        mid_z = 0.5 * (min(actor_zs) + max(actor_zs)) if actor_zs else 0.0

        # Compile Camera Keys + Auto 9:16 Frustum Safety & Minimum Distance Guard
        cam_keys = []
        raw_cams = rs.get("camKeys", [])
        for c_idx, rc in enumerate(raw_cams):
            tn = float(rc.get("tNorm", c_idx * 0.45))
            c_frame = cur_start if c_idx == 0 else min(end_f - 10, max(cur_start + 6, cur_start + int(round(tn * span))))
            pos = list(rc.get("pos", [0.0, 1.55, mid_z + 4.8]))
            look = list(rc.get("look", [mid_x, 1.35, mid_z]))
            fov = max(40.0 if is_verdict_shot else 34.0, float(rc.get("fov", 42)))

            # Avoid city_street streetlamp columns anchored at x = ±3.9
            if set_name == "city_street" and 3.35 <= abs(pos[0]) <= 4.45:
                pos[0] = 2.6 if pos[0] > 0 else -2.6

            # 3D Screen-space horizontal frustum containment across ALL camKeys
            # Computes true camera forward & right vectors so actors never clip left/right phone edges
            def _norm_vec(v):
                ln = math.sqrt(sum(c * c for c in v))
                return [c / ln for c in v] if ln > 1e-6 else [0.0, 0.0, -1.0]

            if actor_xs:
                for _step in range(3):
                    fwd = _norm_vec([look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]])
                    # right = normalize(fwd x up(0,1,0)) = (-fwd[2], 0, fwd[0])
                    rx, rz = -fwd[2], fwd[0]
                    rlen = math.sqrt(rx * rx + rz * rz)
                    right = [rx / rlen, 0.0, rz / rlen] if rlen > 1e-6 else [1.0, 0.0, 0.0]

                    ndc_vals = []
                    for a in actors:
                        for ak in a["keyframes"]:
                            vx = ak["x"] - pos[0]
                            vy = ak.get("y", 0.0) + 1.15 - pos[1]
                            vz = ak["z"] - pos[2]
                            depth = max(0.8, vx * fwd[0] + vy * fwd[1] + vz * fwd[2])
                            horiz = vx * right[0] + vz * right[2]
                            half_w_at_depth = depth * math.tan(math.radians(fov * 0.5)) * 0.5625
                            ndc_vals.append((horiz / max(0.25, half_w_at_depth), ak["x"], depth))

                    min_ndc = min(v[0] for v in ndc_vals)
                    max_ndc = max(v[0] for v in ndc_vals)
                    if min_ndc < -0.58 or max_ndc > 0.58:
                        # Re-center look X slightly toward offscreen side and step camera back along ray
                        worst_x = (
                            sum(v[1] for v in ndc_vals if abs(v[0]) > 0.52)
                            / max(1, sum(1 for v in ndc_vals if abs(v[0]) > 0.52))
                        )
                        look[0] = round(0.55 * worst_x + 0.45 * look[0], 3)
                        span_ndc = max(abs(min_ndc), abs(max_ndc), 0.5 * (max_ndc - min_ndc))
                        pull = min(1.55, max(1.12, span_ndc / 0.54))
                        dx, dy, dz = pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]
                        pos = [
                            round(look[0] + dx * pull, 3),
                            round(look[1] + dy * pull, 3),
                            round(look[2] + dz * pull, 3),
                        ]
                    else:
                        break

            # Enforce safe min closeup / verdict distance checks
            dx = pos[0] - look[0]
            dy = pos[1] - look[1]
            dz = pos[2] - look[2]
            dist = max(0.5, math.sqrt(dx * dx + dy * dy + dz * dz))
            min_d = 4.4 if is_verdict_shot else 2.85
            if dist < min_d:
                s_min = min_d / dist
                pos = [look[0] + dx * s_min, look[1] + dy * s_min, look[2] + dz * s_min]
            if is_verdict_shot:
                look[1] = max(1.75, float(look[1]))

            ck = {
                "frame": int(c_frame),
                "dur": int(rc.get("dur", 0 if c_idx == 0 else 28)),
                "pos": [round(float(v), 3) for v in pos],
                "look": [round(float(v), 3) for v in look],
                "fov": fov,
            }
            if rc.get("roll"):
                ck["roll"] = round(float(rc["roll"]), 3)
            if rc.get("pushRate"):
                ck["pushRate"] = round(float(rc["pushRate"]), 4)
            if rc.get("punchRate"):
                ck["punchRate"] = round(float(rc["punchRate"]), 4)
            if rc.get("kickStrength"):
                ck["kickStrength"] = round(float(rc["kickStrength"]), 3)
            cam_keys.append(ck)

        if not cam_keys:
            cam_keys.append({"frame": cur_start, "pos": [0.0, 1.6, 5.0], "look": [mid_x, 1.35, mid_z], "fov": 42, "pushRate": 0.002})

        # Compile FX (keep comic head marks right beside actor's temple y=1.65 so they stay cleanly inside frame)
        fx_list = []
        for rf in rs.get("fx", []):
            fk = rf.get("kind", "burst")
            if fk not in VALID_FX:
                fk = "burst"
            tn = float(rf.get("tNorm", 0.35))
            fb = cur_start + int(round(tn * span))
            f_start = _resolve_trigger_frame(rf.get("triggerWord", ""), shot_words, fb)
            f_start = max(cur_start, min(end_f - 10, f_start))
            fy = float(rf.get("y", 1.68))
            fx_x = float(rf.get("x", mid_x))
            if set_name != "house_patio" or fy > 0:
                fy = max(0.35, min(1.78, fy))
            if fk in ("shock", "sweat") and abs(fx_x - mid_x) < 0.25:
                fx_x = mid_x + 0.46
            fx_list.append({
                "kind": fk,
                "startFrame": int(f_start),
                "durFrames": max(12, int(round(float(rf.get("durSec", 0.85)) * fps))),
                "x": round(fx_x, 3),
                "y": round(fy, 3),
                "z": round(float(rf.get("z", mid_z)), 3),
                "scale": round(float(rf.get("scale", 0.88)), 2),
                "color": rf.get("color", "#facc15"),
            })

        focus_pt = rs.get("focusPoint") or [mid_x, 1.4, mid_z]
        shot_obj = {
            "id": rs.get("id", f"shot_{idx + 1}"),
            "startFrame": cur_start,
            "endFrame": end_f,
            "set": set_name,
            "mood": mood,
            "dofInf": float(rs.get("dofInf", 6)),
            "focusPoint": [round(float(v), 3) for v in focus_pt],
            "flashOnEnter": bool(rs.get("flashOnEnter", idx > 0 and idx % 2 == 1)),
            "crossfadeFrames": int(rs.get("crossfadeFrames", 0)),
            "camKeys": cam_keys,
            "actors": actors,
            "props": props,
            "fx": fx_list,
        }
        if rs.get("screenData"):
            shot_obj["screenData"] = rs["screenData"]
        if rs.get("hudPill"):
            shot_obj["hudPill"] = rs["hudPill"]

        compiled_shots.append(shot_obj)
        cur_start = end_f

    # Compile Verdict Overlay if enabled
    verdict_raw = blueprint.get("verdict") or {}
    verdict = None
    if verdict_raw.get("enabled"):
        v_bid = verdict_raw.get("beatId") or (beats[-1]["beatId"] if beats else "")
        vr = beat_ranges.get(v_bid) or {"startFrame": max(0, int(alignment["totalFrames"] * 0.78)), "endFrame": alignment["totalFrames"]}
        v_start = int(vr["startFrame"])
        v_span = max(30, int(vr["endFrame"]) - v_start)
        opt_a = verdict_raw.get("optionA") or {}
        opt_b = verdict_raw.get("optionB") or {}
        verdict = {
            "enabled": True,
            "startFrame": v_start,
            "question": verdict_raw.get("question", "WHAT WOULD YOU DO?"),
            "optionA": {
                "tag": opt_a.get("tag", "OPTION A"),
                "title": opt_a.get("title", "Take the risk"),
                "sub": opt_a.get("sub", "High stakes"),
                "appearFrame": v_start + int(round(float(opt_a.get("tNorm", 0.15)) * v_span)),
            },
            "optionB": {
                "tag": opt_b.get("tag", "OPTION B"),
                "title": opt_b.get("title", "Walk away"),
                "sub": opt_b.get("sub", "Play it safe"),
                "appearFrame": v_start + int(round(float(opt_b.get("tNorm", 0.48)) * v_span)),
            },
            "cta": verdict_raw.get("cta", "COMMENT A OR B"),
        }

    # Extend final tail slightly (+0.8s) if verdict is enabled so viewers read options cleanly
    total_frames = int(alignment["totalFrames"])
    total_dur = float(alignment["totalDurationSec"])
    if verdict and compiled_shots:
        extra_f = int(round(0.8 * fps))
        total_frames += extra_f
        total_dur += 0.8
        compiled_shots[-1]["endFrame"] = total_frames
        if alignment.get("captionPages"):
            alignment["captionPages"][-1]["endFrame"] = total_frames

    ep_id = re.sub(r"[^a-zA-Z0-9-]", "-", blueprint.get("episodeId", "toon-short")).lower()
    manifest = {
        "episodeId": ep_id,
        "title": blueprint.get("title", "3D Toon Short"),
        "topic": topic,
        "scoreStyle": blueprint.get("scoreStyle", "thriller_heist"),
        "fps": fps,
        "totalDurationSec": round(total_dur, 3),
        "totalFrames": total_frames,
        "audioMixFile": audio_mix_rel,
        "words": alignment.get("words", []),
        "captionPages": alignment.get("captionPages", []),
        "shots": compiled_shots,
    }
    if verdict:
        manifest["verdict"] = verdict
    return manifest
