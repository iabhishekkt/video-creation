"""Deterministic story-authentic illustrated SVG portrait & 9:16 keyframe fallback synthesizer."""

from __future__ import annotations
import re
from typing import Any, Dict, List

LEGACY_GRAY_SKINS = {"#d5dde8", "#d7dfeb", "#cbd5e1", ""}


def infer_character_visuals(ch: Dict[str, Any], fallback_seed: int = 0) -> Dict[str, Any]:
    name = str(ch.get("name") or "").lower()
    role = str(ch.get("role") or "").lower()
    arch = str(ch.get("archetype") or "").lower()
    markers = " ".join(str(x) for x in (ch.get("iconicMarkers") or [])).lower()
    blob = " ".join(
        [
            name,
            role,
            arch,
            str(ch.get("physicalTraits") or ""),
            str(ch.get("signatureAttire") or ""),
            str(ch.get("customPrompt") or ""),
            str(ch.get("customPromptNotes") or ""),
            str(ch.get("baseAppearance") or ""),
            markers,
        ]
    ).lower()

    is_krishna = bool(re.search(r"\bkrishna\b|\bgovind\b|\bvasudev\b|\bmadhav\b|\bshyam\b|\bkanha\b|\brama\b|\bshiva\b|\bvishnu\b", name))
    is_arjuna = bool(re.search(r"\barjuna\b|\bpartha\b|\bkarna\b|\bbhima\b|\byudhishthir\b", name))
    is_vedic = is_krishna or is_arjuna or bool(
        re.search(r"\bkurukshetra\b|\bvedic\b|\bdhoti\b|\bpitambara\b|\bmorpankh\b|\bbansuri\b|\bgandiva\b|\bmukut\b|\btilak\b|\bmahabharat\b|\bgita\b", blob)
    )
    is_jesus = bool(re.search(r"\bjesus\b|\bchrist\b|\bmessiah\b|\bnazarene\b", name))
    is_roman = (not is_vedic) and bool(re.search(r"\broman\b|\bcenturion\b|\bpilate\b|\bcaesar\b|\blegion\b", blob))
    is_biblical = (not is_vedic) and (
        is_jesus
        or is_roman
        or bool(re.search(r"\bbible\b|\bbiblical\b|\bgospel\b|\bmoses\b|\bdavid\b|\bpaul\b|\bpeter\b|\bjudas\b|\bmary\b|\bjoseph\b|\bapostle\b|\bdisciple\b|\bshepherd\b|\bgalilee\b|\bjerusalem\b|\bnazareth\b|\bbethlehem\b|\bprophet\b|\bangel\b|\bpharisee\b|\bsinai\b", blob))
    )

    skin_base = str(ch.get("skinTone") or "").strip()
    skin_shadow = "#8d583c"
    if is_krishna or re.search(r"blue skin|dark blue|cloud[- ]blue|sapphire|indigo skin|neela|azure skin|shyam", blob):
        skin_base, skin_shadow = "#2e5eb8", "#172f6b"
    elif is_biblical:
        skin_base, skin_shadow = "#d49a6a", "#8e5534"
    elif is_arjuna or re.search(r"bronze|sun-kissed|wheat|olive|warrior|brown skin", blob):
        skin_base, skin_shadow = "#c88a5b", "#7c4a2a"
    elif not skin_base or skin_base.lower() in LEGACY_GRAY_SKINS:
        skins = ["#e2b698", "#d29d76", "#c68b59", "#f0c8a8"]
        skin_base = skins[abs(fallback_seed) % len(skins)]

    garment_style = "trench_coat"
    garment_primary = ch.get("coatColor") if ch.get("coatColor") and ch.get("coatColor") != "#222b3a" else "#1e293b"
    garment_secondary = "#0f172a"
    accent_color = ch.get("accentColor") or "#38bdf8"

    if is_jesus or (is_biblical and not is_roman):
        garment_style, garment_primary, garment_secondary, accent_color = "biblical_robe", "#f1ebd8", "#991b1b" if is_jesus else "#78350f", "#fde047" if is_jesus else "#f59e0b"
    elif is_roman:
        garment_style, garment_primary, garment_secondary, accent_color = "roman_armor", "#94a3b8", "#991b1b", "#fbbf24"
    elif is_krishna or (is_vedic and re.search(r"pitambara|dhoti|yellow silk|saffron|golden silk", blob)):
        garment_style, garment_primary, garment_secondary, accent_color = "mythic_silk", "#eab308", "#b45309", "#fde047"
    elif is_arjuna or (is_vedic and re.search(r"armor|armour|plate|mail|kshatriya|royal cape", blob)):
        garment_style, garment_primary, garment_secondary, accent_color = "warrior_armor", "#b45309", "#7f1d1d", "#fbbf24"
    elif is_vedic:
        garment_style, garment_primary, garment_secondary, accent_color = "mythic_silk", "#c2410c", "#7c2d12", "#fbbf24"

    hair_style = "wavy_long" if (is_vedic or is_biblical) else (ch.get("hairStyle") or ("slick_back" if fallback_seed % 2 == 1 else "messy_crop"))
    hair_color = "#cbd5e1" if "silver hair" in blob else ("#3b2314" if is_biblical else "#0c0f17")

    return {
        "skinBase": skin_base,
        "skinShadow": skin_shadow,
        "hairColor": hair_color,
        "hairStyle": hair_style,
        "garmentStyle": garment_style,
        "garmentPrimary": garment_primary,
        "garmentSecondary": garment_secondary,
        "accentColor": accent_color,
        "hasCrown": is_vedic or bool(re.search(r"\bcrown\b|\bmukut\b|\btiara\b|\bking david\b|\bsolomon\b", blob)),
        "hasPeacockFeather": is_krishna or (is_vedic and bool(re.search(r"peacock|morpankh", blob))),
        "hasFlute": is_krishna or (is_vedic and bool(re.search(r"flute|bansuri", blob))),
        "hasBowQuiver": is_arjuna or bool(re.search(r"bow|gandiva|arrow|quiver|archer", blob)),
        "hasStaff": (not is_vedic) and (is_biblical or bool(re.search(r"staff|shepherd|rod", blob))) and (not is_roman),
        "hasHalo": is_krishna or is_jesus or bool(re.search(r"\bhalo\b|\baura\b|\bangel\b|\bradiant\b", blob)),
        "hasTilak": is_vedic,
        "hasBeard": (not is_krishna) and (is_jesus or bool(re.search(r"beard|mustache|moustache|stubble|sage|moses|prophet|disciple|apostle", blob))),
    }


def _hero_group(ch: Dict[str, Any], seed: int, cx: int, cy: int, scale: float, uid: str) -> str:
    v = infer_character_visuals(ch, seed)
    halo = (
        f'<circle cx="0" cy="-78" r="108" fill="url(#haloGrad_{uid})" opacity="0.92" />'
        if v["hasHalo"]
        else ""
    )
    bow = (
        '<g transform="translate(38,-40) rotate(14)"><rect x="-8" y="-58" width="18" height="72" rx="5" fill="#78350f" stroke="#18120c" stroke-width="2.6" /></g>'
        '<path d="M -68 50 Q -92 -45 -60 -130" fill="none" stroke="#f59e0b" stroke-width="5.5" stroke-linecap="round" />'
        if v["hasBowQuiver"]
        else ""
    )
    if v["garmentStyle"] == "mythic_silk":
        torso = f'<path d="M -82 145 C -86 64, -72 18, -32 8 L 32 8 C 72 18, 86 64, 82 145 Z" fill="{v["garmentPrimary"]}" stroke="#120d08" stroke-width="3.4" /><path d="M -68 12 C -26 48, 22 96, 62 145 L 82 145 C 78 72, 64 24, 34 8 Z" fill="#dc2626" opacity="0.85" />'
    elif v["garmentStyle"] == "warrior_armor":
        torso = f'<path d="M -86 145 C -88 60, -70 16, -34 6 L 34 6 C 70 16, 88 60, 86 145 Z" fill="{v["garmentPrimary"]}" stroke="#120d08" stroke-width="3.4" /><path d="M -52 24 L 54 135" stroke="#991b1b" stroke-width="18" opacity="0.88" />'
    else:
        torso = f'<path d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z" fill="{v["garmentPrimary"]}" stroke="#090b10" stroke-width="3.4" />'

    crown = (
        f'<g transform="translate(0, -112)"><path d="M -38 14 L -30 -18 L -14 -6 L 0 -28 L 14 -6 L 30 -18 L 38 14 Z" fill="url(#goldGrad_{uid})" stroke="#422006" stroke-width="2.5" /></g>'
        if v["hasCrown"]
        else ""
    )
    peacock = (
        '<g transform="translate(8, -142) rotate(18)"><ellipse cx="2" cy="-24" rx="14" ry="20" fill="#10b981" stroke="#064e3b" stroke-width="2" /><ellipse cx="2" cy="-24" rx="8" ry="12" fill="#0ea5e9" /><ellipse cx="2" cy="-25" rx="4.5" ry="7" fill="#1e1b4b" /></g>'
        if v["hasPeacockFeather"]
        else ""
    )
    flute = (
        '<g transform="translate(6, 22) rotate(-18)"><rect x="-74" y="-5" width="148" height="10" rx="5" fill="#fde047" stroke="#713f12" stroke-width="2.2" /></g>'
        if v["hasFlute"]
        else ""
    )
    tilak = '<path d="M -5 -96 L -4 -82 L 0 -79 L 4 -82 L 5 -96" fill="none" stroke="#fef08a" stroke-width="2.4" />' if v["hasTilak"] else ""

    return f'''<g transform="translate({cx}, {cy}) scale({scale})">
      {halo}{bow}{torso}
      <rect x="-15" y="-28" width="30" height="42" rx="10" fill="{v["skinShadow"]}" stroke="#090b10" stroke-width="2.6" />
      <path d="M -42 -96 C -44 -48, -28 -22, 0 -20 C 28 -22, 44 -48, 42 -96 C 40 -122, -40 -122, -42 -96 Z" fill="{v["skinBase"]}" stroke="#090b10" stroke-width="3" />
      <path d="M -46 -88 C -48 -134, 48 -134, 46 -88 C 32 -106, -32 -106, -46 -88 Z" fill="{v["hairColor"]}" stroke="#090b10" stroke-width="3" />
      {tilak}
      <ellipse cx="-18" cy="-73" rx="6.2" ry="7.4" fill="#0b0f19" /><ellipse cx="18" cy="-73" rx="6.2" ry="7.4" fill="#0b0f19" />
      <circle cx="-19.5" cy="-75.5" r="2.1" fill="#ffffff" /><circle cx="16.5" cy="-75.5" r="2.1" fill="#ffffff" />
      <path d="M -9 -37 Q 0 -33 9 -37" fill="none" stroke="#18120e" stroke-width="2.6" />
      {crown}{peacock}{flute}
    </g>'''


def build_character_portrait_svg_bytes(ch: Dict[str, Any], seed: int = 0, bible: Dict[str, Any] | None = None) -> bytes:
    v = infer_character_visuals(ch, seed)
    uid = f"p{abs(seed)}"
    warm_bg = v["hasCrown"] or v["hasHalo"] or "gold" in str((bible or {}).get("artDirection") or "").lower()
    glow = "#fbbf24" if v["hasHalo"] else v["accentColor"]
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960" width="540" height="960">
      <defs>
        <linearGradient id="bg_{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="{'#191c3d' if warm_bg else '#0f172a'}" /><stop offset="100%" stop-color="#090b10" /></linearGradient>
        <radialGradient id="haloGrad_{uid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="{glow}" stop-opacity="0.72" /><stop offset="100%" stop-color="{glow}" stop-opacity="0" /></radialGradient>
        <linearGradient id="goldGrad_{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a" /><stop offset="100%" stop-color="#b45309" /></linearGradient>
      </defs>
      <rect width="540" height="960" fill="url(#bg_{uid})" />
      {_hero_group(ch, seed, 270, 560, 2.35, uid)}
    </svg>'''
    return svg.encode("utf-8")


def build_story_scene_svg_bytes(
    directive: str,
    backdrop: str,
    mood_grade: str,
    bible: Dict[str, Any] | None,
    present_cast: List[Dict[str, Any]],
    shot_index: int = 0,
    framing: str = "medium",
) -> bytes:
    blob = " ".join(
        [
            str(directive or ""),
            str(backdrop or ""),
            str((bible or {}).get("artDirection") or ""),
            str((bible or {}).get("environmentArchetype") or ""),
            str(mood_grade or ""),
        ]
    ).lower()
    is_gold = bool(re.search(r"kurukshetra|chariot|battlefield|mahabharat|gita|krishna|arjuna|myth|gold|temple|palace|vedic", blob))
    sky_top = "#131836" if is_gold else "#070b14"
    sky_mid = "#6b3719" if is_gold else "#0f223d"
    horizon = "#f59e0b" if is_gold else "#38bdf8"
    uid = f"sc{shot_index}_{len(blob)}"

    cast_svg = ""
    if len(present_cast) == 1:
        cast_svg = _hero_group(present_cast[0], shot_index, 540, 1090, 2.9, uid)
    elif len(present_cast) >= 2:
        cast_svg = _hero_group(present_cast[0], shot_index, 360, 1080, 2.65, uid) + _hero_group(
            present_cast[1], shot_index + 1, 740, 1135, 2.38, uid
        )

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">
      <defs>
        <linearGradient id="sky_{uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="{sky_top}" /><stop offset="60%" stop-color="{sky_mid}" /><stop offset="100%" stop-color="#090b10" /></linearGradient>
        <radialGradient id="haloGrad_{uid}" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="{horizon}" stop-opacity="0.72" /><stop offset="100%" stop-color="{horizon}" stop-opacity="0" /></radialGradient>
        <linearGradient id="goldGrad_{uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef08a" /><stop offset="100%" stop-color="#b45309" /></linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#sky_{uid})" />
      <polygon points="840,-40 340,1480 680,1480" fill="{horizon}" opacity="0.14" />
      {cast_svg}
      <rect x="0" y="1320" width="1080" height="600" fill="#05070c" opacity="0.78" />
    </svg>'''
    return svg.encode("utf-8")
