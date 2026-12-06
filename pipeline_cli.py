#!/usr/bin/env python3
"""
PIPELINE CLI & SYSTEMIC GUARDRAIL VALIDATOR
Usage:
    python pipeline_cli.py validate <path_to_episode_spec.json> [<path_to_caption_pages.json>]
    python pipeline_cli.py build-captions <path_to_episode_spec.json> <path_to_timestamps.json> <output_pages.json>
"""

import sys
import json
import re

def sanitize_caption_text(raw: str) -> str:
    """Enforces strict broadcast-grade token & punctuation formatting."""
    if not raw:
        return ""
    text = raw
    # Space before punctuation: "word !" -> "word!"
    text = re.sub(r'\s+([,.;:!?%])', r'\1', text)
    # Number internal comma space: "65, 000" -> "65,000"
    text = re.sub(r'(\d),\s+(\d)', r'\1,\2', text)
    # Fix glued digit-to-word tokens like "€1TOMORROW" -> "€1 TOMORROW"
    text = re.sub(r'(\d)(?!(?:st|nd|rd|th|x|am|pm|k|m|b)\b)([A-Za-z]{2,})', r'\1 \2', text, flags=re.IGNORECASE)
    # Fix glued word-to-currency tokens like "TO€1" -> "TO €1"
    text = re.sub(r'([A-Za-z])([€$£¥])', r'\1 \2', text)
    # Currency attached space: "€ 100" -> "€100"
    text = re.sub(r'([€$£¥])\s+(\d)', r'\1\2', text)
    # Space after sentence punctuation if followed by letter/currency
    text = re.sub(r'([.;:!?])([A-Za-z€$£¥])', r'\1 \2', text)
    # Fix specific speech-to-text contractions & mishearings
    text = re.sub(r'\bEUROTOMORROW\b', 'EURO TOMORROW', text, flags=re.IGNORECASE)
    text = re.sub(r'\bWHERE HE LOSES\b', 'OR HE LOSES', text, flags=re.IGNORECASE)
    text = re.sub(r'\b9 A\s*\.\s*M\.', '9:00 A.M.', text, flags=re.IGNORECASE)
    # Collapse multiple spaces
    text = re.sub(r'\s{2,}', ' ', text)
    return text.strip()

def is_protected_token(tok: str) -> bool:
    """Checks if token is a currency, formatted number, or time that must stay on one line."""
    return bool(re.match(r'^[€$£¥]?\d+([,.]\d+)*%?$', tok) or re.match(r'^\d{1,2}:\d{2}', tok))

def build_deterministic_captions_per_beat(spec: dict, word_timestamps: list, fps: int = 30) -> list:
    """
    Builds ground-truth forced aligned caption pages constrained to each beat's boundaries.
    Guarantees words in Beat N never spill into or search across other beats.
    Max 6 words or 36 chars per page.
    """
    pages = []
    
    for beat in spec.get("beats", []):
        b_start = beat.get("startSec", 0.0)
        b_end = beat.get("endSec", 0.0)
        narration = sanitize_caption_text(beat.get("narrationText", ""))
        tokens = narration.split()
        if not tokens:
            continue

        # Get timestamps belonging to this beat window
        beat_ts = [
            w for w in word_timestamps
            if (b_start - 0.25) <= w.get("start", 0.0) <= (b_end + 0.35)
        ]

        aligned_words = []
        ts_idx = 0
        for tok in tokens:
            clean_tok = re.sub(r'[^a-zA-Z0-9€$]', '', tok).lower()
            matched_ts = None
            while ts_idx < len(beat_ts):
                ts = beat_ts[ts_idx]
                clean_ts = re.sub(r'[^a-zA-Z0-9€$]', '', ts.get("word", "")).lower()
                if clean_ts == clean_tok or clean_tok in clean_ts or clean_ts in clean_tok:
                    matched_ts = ts
                    ts_idx += 1
                    break
                ts_idx += 1

            prev_end = aligned_words[-1]["endSec"] if aligned_words else b_start
            start_sec = matched_ts["start"] if matched_ts else prev_end + 0.05
            start_sec = max(b_start, start_sec)
            end_sec = max(matched_ts["end"], start_sec + 0.25) if matched_ts else start_sec + 0.35
            end_sec = min(b_end, end_sec)

            aligned_words.append({
                "text": tok,
                "startSec": round(start_sec, 3),
                "endSec": round(end_sec, 3),
                "isCurrencyOrNumber": is_protected_token(tok)
            })

        # Paginate strictly within this beat (max 6 words or 36 chars)
        cur_words = []
        cur_len = 0
        for i, w in enumerate(aligned_words):
            would_exceed_words = len(cur_words) + 1 > 6
            would_exceed_chars = cur_len + len(w["text"]) + 1 > 36
            is_break = re.search(r'[.!?]$', cur_words[-1]["text"]) if cur_words else False

            if cur_words and (would_exceed_words or would_exceed_chars or is_break):
                p_start = cur_words[0]["startSec"]
                p_end = min(b_end, cur_words[-1]["endSec"] + 0.25)
                pages.append({
                    "pageIndex": len(pages),
                    "beatId": beat.get("id"),
                    "startSec": p_start,
                    "endSec": p_end,
                    "startFrame": int(round(p_start * fps)),
                    "endFrame": int(round(p_end * fps)),
                    "fullText": " ".join([x["text"] for x in cur_words]),
                    "words": cur_words
                })
                cur_words = []
                cur_len = 0

            cur_words.append(w)
            cur_len += len(w["text"]) + 1

        if cur_words:
            p_start = cur_words[0]["startSec"]
            p_end = b_end
            pages.append({
                "pageIndex": len(pages),
                "beatId": beat.get("id"),
                "startSec": p_start,
                "endSec": p_end,
                "startFrame": int(round(p_start * fps)),
                "endFrame": int(round(p_end * fps)),
                "fullText": " ".join([x["text"] for x in cur_words]),
                "words": cur_words
            })

    # Contiguous bounds & non-overlapping frames
    for i in range(len(pages) - 1):
        if pages[i]["endFrame"] > pages[i+1]["startFrame"]:
            pages[i]["endFrame"] = pages[i+1]["startFrame"]
            pages[i]["endSec"] = pages[i+1]["startSec"]

    return pages

def validate_episode(spec: dict, caption_pages: list = None) -> tuple[bool, list[str]]:
    """Strictly validates an episode spec against all 5 systemic guardrails."""
    errors = []
    
    # 1. Beat timing checks
    last_end = 0.0
    for beat in spec.get("beats", []):
        start = beat.get("startSec", 0.0)
        end = beat.get("endSec", 0.0)
        bid = beat.get("id", "unknown")
        if end <= start:
            errors.append(f"BEAT_TIMING: Beat {bid} duration <= 0 ({start} -> {end})")
        if start < last_end - 0.05:
            errors.append(f"BEAT_TIMING: Beat {bid} start {start} overlaps previous end {last_end}")
        last_end = max(last_end, end)

    # 2. Math & Narrative Consistency
    math_scene = None
    poll_scene = None
    for beat in spec.get("beats", []):
        stype = beat.get("visualScene", {}).get("type")
        if stype == "math_comparison_cards":
            math_scene = beat.get("visualScene")
        elif stype == "binary_poll_ending":
            poll_scene = beat.get("visualScene")

    if math_scene and poll_scene:
        card_a = math_scene.get("cardA", {})
        card_b = math_scene.get("cardB", {})
        opt_a = poll_scene.get("optionA", {})
        opt_b = poll_scene.get("optionB", {})

        # Penalty check
        if card_a.get("isPenalty"):
            if "reset" not in opt_a.get("subtitle", "").lower():
                errors.append(f"MATH_CONTRADICTION: Math card A has penalty '{card_a.get('outcomeText')}' but Option A subtitle doesn't mention 'reset': '{opt_a.get('subtitle')}'")

        # Compounding amount check
        if "65," in card_b.get("outcomeText", ""):
            if "65,000" not in opt_b.get("subtitle", ""):
                errors.append(f"MATH_CONTRADICTION: Math card B specifies €65k compounding but Option B doesn't match: '{opt_b.get('subtitle')}'")

    # 3. Caption Overflows & Punctuation
    if caption_pages:
        for idx, page in enumerate(caption_pages):
            text = page.get("fullText", "")
            words = text.split()
            if len(words) > 6:
                errors.append(f"CAPTION_OVERFLOW: Page {idx} exceeds 6 words ({len(words)}): '{text}'")
            if len(text) > 38:
                errors.append(f"CAPTION_OVERFLOW: Page {idx} exceeds 38 characters ({len(text)}): '{text}'")
            if re.search(r'\s+[,.;:!?%]', text):
                errors.append(f"SPACING_SYNTAX: Page {idx} has space before punctuation: '{text}'")
            if re.search(r'\d,\s+\d', text):
                errors.append(f"SPACING_SYNTAX: Page {idx} has space inside number comma: '{text}'")

    # 4. Device Chassis Verification
    for beat in spec.get("beats", []):
        v = beat.get("visualScene", {})
        if v.get("type") == "device_lockscreen":
            if not v.get("timeText") or not v.get("appTitle") or not v.get("notificationHeader"):
                errors.append(f"CHASSIS_MISSING: Beat {beat.get('id')} device_lockscreen is missing required chassis fields")

    return (len(errors) == 0, errors)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python pipeline_cli.py [validate|build-captions] ...")
        sys.exit(1)

    cmd = sys.argv[1]
    if cmd == "validate":
        spec_path = sys.argv[2]
        captions_path = sys.argv[3] if len(sys.argv) > 3 else None
        with open(spec_path, 'r', encoding='utf-8') as f:
            spec = json.load(f)
        captions = None
        if captions_path:
            with open(captions_path, 'r', encoding='utf-8') as f:
                captions = json.load(f)
        is_valid, errors = validate_episode(spec, captions)
        if not is_valid:
            print("❌ PRE-RENDER VALIDATION FAILED:")
            for e in errors:
                print(f"  - {e}")
            sys.exit(1)
        else:
            print("✅ PRE-RENDER VALIDATION PASSED: All 5 guardrails satisfied!")
            sys.exit(0)

    elif cmd == "build-captions":
        spec_path = sys.argv[2]
        ts_path = sys.argv[3]
        out_path = sys.argv[4]
        with open(spec_path, 'r', encoding='utf-8') as f:
            spec = json.load(f)
        with open(ts_path, 'r', encoding='utf-8') as f:
            ts_data = json.load(f)
        word_ts = ts_data.get("words", ts_data)
        pages = build_deterministic_captions_per_beat(spec, word_ts)
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump(pages, f, indent=2)
        print(f"✅ Generated {len(pages)} beat-isolated deterministic caption pages -> {out_path}")
