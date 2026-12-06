import sys, os, json, asyncio, subprocess
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

import edge_tts

# Maps voice style to high-quality Microsoft Edge neural voices
VOICE_MAP = {
    "male": "en-US-ChristopherNeural",
    "female": "en-US-JennyNeural",
    "narrator": "en-US-GuyNeural",
    "echo": "en-US-ChristopherNeural",
    "nova": "en-US-JennyNeural",
    "onyx": "en-US-EricNeural",
    "alloy": "en-US-AndrewNeural",
    "fable": "en-US-BrianNeural",
    "shimmer": "en-US-AriaNeural"
}

def get_voice(character):
    if not character:
        return "en-US-ChristopherNeural"
    voice_pref = character.get("audioConfig", {}).get("voice", "").lower()
    if voice_pref in VOICE_MAP:
        return VOICE_MAP[voice_pref]
    gender = character.get("gender", "male").lower()
    return VOICE_MAP.get(gender, "en-US-ChristopherNeural")

async def generate_segment(text, voice, out_path, speed=1.0):
    rate_str = f"{int((speed - 1.0) * 100):+d}%"
    comm = edge_tts.Communicate(text, voice, rate=rate_str)
    await comm.save(out_path)

def get_mp3_duration(path):
    cmd = ["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", path]
    p = subprocess.run(cmd, capture_output=True, text=True)
    try:
        return float(p.stdout.strip())
    except:
        return 3.0

async def main():
    if len(sys.argv) < 3:
        print("Usage: python generateAudioEdge.py <config-path> <output-dir>")
        sys.exit(1)

    config_path = sys.argv[1]
    output_dir = sys.argv[2]
    os.makedirs(output_dir, exist_ok=True)

    with open(config_path, "r", encoding="utf-8") as f:
        config = json.load(f)

    characters = config.get("characters", {})
    char1 = characters.get("character1", {})
    char2 = characters.get("character2", {})
    conv = config.get("conversation", [])

    metadata = []
    print(f"\n[Edge-TTS] Generating neural voiceover into: {output_dir}\n")

    for i, seg in enumerate(conv):
        speaker = seg.get("speaker", "NONE")
        text = seg.get("text", "").strip()
        if not text or speaker == "NONE":
            continue

        if speaker in ["CHARACTER_1", "character1"]:
            char = char1
            idx_name = "character1"
        elif speaker in ["CHARACTER_2", "character2"]:
            char = char2
            idx_name = "character2"
        else:
            char = char1
            idx_name = "character1"

        char_name = char.get("name", "Speaker").lower()
        filename = f"dialogue_{i + 1}_{idx_name}_{char_name}.mp3"
        out_file = os.path.join(output_dir, filename)

        voice = get_voice(char)
        speed = char.get("audioConfig", {}).get("speed", 1.0)

        print(f"[{i+1}/{len(conv)}] ({idx_name.upper()} - {voice}): \"{text[:45]}...\"")
        await generate_segment(text, voice, out_file, speed)

        dur = get_mp3_duration(out_file)
        metadata.append({
            "segmentIndex": i,
            "filename": filename,
            "path": out_file,
            "speaker": speaker,
            "duration": dur
        })

    meta_path = os.path.join(output_dir, "audio_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n[OK] Generated {len(metadata)} audio segments successfully!")

if __name__ == "__main__":
    asyncio.run(main())
