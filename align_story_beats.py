import json
import re

with open("generated_story.json", "r", encoding="utf-8") as f:
    story = json.load(f)

with open(r"e:\Reels\walking-characters\src\data\lt_ep01_timestamps.json", "r", encoding="utf-8") as f:
    ts_data = json.load(f)

words = ts_data["words"]
total_dur = ts_data["totalDuration"]

print(f"Total audio duration: {total_dur}s, total words: {len(words)}")

# Match beats to word sequences
beats_raw = story["beats"]

# Define each beat's narrative script text
beats_text = [
    "Your phone just notified you that your six-year-old daughter has sixty seconds to live—unless you steal ten years from a stranger.",
    "Leo’s neural app predicted her heart stopping before doctors even arrived. To reboot her pulse, he only had to tap TRANSFER.",
    "He tapped it. Her monitor beeped back to life. But the screen revealed the donor source: his pregnant next-door neighbor, currently collapsing on her balcony.",
    "The app offers a five-second undo window. Reversing the transfer saves the pregnant mother, but kills his child instantly.",
    "If you were Leo, do you hit Undo and lose your child, or let an innocent mother die to keep your daughter alive? Comment A or B right now."
]

word_idx = 0
aligned_beats = []

for b_idx, (b_meta, b_text) in enumerate(zip(beats_raw, beats_text)):
    # Clean text to tokens
    tokens = b_text.split()
    first_w_idx = word_idx
    matched_words = []
    
    for tok in tokens:
        clean_tok = re.sub(r'[^a-zA-Z0-9]', '', tok).lower()
        if not clean_tok:
            continue
        # Find next matching word in whisper stream
        found = False
        scan = word_idx
        while scan < len(words) and scan < word_idx + 6:
            clean_w = re.sub(r'[^a-zA-Z0-9]', '', words[scan]["word"]).lower()
            if clean_tok == clean_w or clean_tok in clean_w or clean_w in clean_tok:
                matched_words.append({
                    "text": tok,
                    "startSec": words[scan]["start"],
                    "endSec": words[scan]["end"],
                    "isHighlight": any(k in tok.upper() for k in ["SIXTY", "TEN", "TRANSFER", "UNDO", "DAUGHTER", "NEIGHBOR", "OPTION", "A", "B", "DIE", "LIVE"])
                })
                word_idx = scan + 1
                found = True
                break
            scan += 1
        if not found:
            # Fallback for small punctuation differences
            prev_end = matched_words[-1]["endSec"] if matched_words else (words[word_idx]["start"] if word_idx < len(words) else 0)
            matched_words.append({
                "text": tok,
                "startSec": prev_end,
                "endSec": prev_end + 0.3,
                "isHighlight": False
            })

    b_start = matched_words[0]["startSec"] if b_idx > 0 else 0.0
    b_end = matched_words[-1]["endSec"] + (0.4 if b_idx < len(beats_text) - 1 else 0.8)
    
    aligned_beats.append({
        "beatIndex": b_idx,
        "beatMeta": b_meta,
        "text": b_text,
        "startSec": round(b_start, 2),
        "endSec": round(b_end, 2),
        "words": matched_words
    })

# Adjust contiguous boundaries so no gap between beats
for i in range(len(aligned_beats) - 1):
    aligned_beats[i]["endSec"] = aligned_beats[i+1]["startSec"]

aligned_beats[-1]["endSec"] = round(total_dur, 2)

for ab in aligned_beats:
    print(f"Beat {ab['beatIndex']+1} [{ab['startSec']}s -> {ab['endSec']}s]: ({len(ab['words'])} words) {ab['text'][:50]}...")
