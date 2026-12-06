import sys, os, json, asyncio, subprocess
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

import edge_tts
import numpy as np
import wave

SCRIPT_SEGMENTS = [
    {
        "id": "shot1",
        "speaker": "Narrator",
        "voice": "en-US-ChristopherNeural",
        "text": "A mysterious app appeared on Alex's phone."
    },
    {
        "id": "shot2",
        "speaker": "Narrator",
        "voice": "en-US-ChristopherNeural",
        "text": "Every night at midnight, whatever balance is left inside doubles automatically."
    },
    {
        "id": "shot3",
        "speaker": "Alex",
        "voice": "en-US-EricNeural",
        "text": "Day eleven: One thousand and twenty-four euros. Just two more weeks and I am retired."
    },
    {
        "id": "shot4",
        "speaker": "Sam",
        "voice": "en-US-GuyNeural",
        "text": "Alex, the landlord changed the locks! My mom and I need eight hundred euros tonight or we are on the street!"
    },
    {
        "id": "shot5",
        "speaker": "Mia",
        "voice": "en-US-AriaNeural",
        "text": "Alex, send it right now! You have over a thousand euros!"
    },
    {
        "id": "shot6",
        "speaker": "Narrator",
        "voice": "en-US-ChristopherNeural",
        "text": "He looks at Sam's text... looks at the balance... and presses send."
    },
    {
        "id": "shot7",
        "speaker": "Narrator",
        "voice": "en-US-ChristopherNeural",
        "text": "His balance drops to two hundred euros. But then, the screen flashes gold: Compassion Multiplier Unlocked, ten-x tomorrow!"
    }
]

def generate_suspense_music(duration_sec, out_path, sample_rate=44100):
    """Synthesizes a dark cinematic ambient tension bed: low sub drone + clock ticking rhythm"""
    n_samples = int(duration_sec * sample_rate)
    t = np.linspace(0, duration_sec, n_samples, endpoint=False)
    
    # 1. Low tension drone (55 Hz A1 note with 110 Hz overtone and subtle slow filter wobble)
    wobble = 1.0 + 0.15 * np.sin(2 * np.pi * 0.2 * t)
    sub = 0.28 * np.sin(2 * np.pi * 55 * t * wobble)
    overtone = 0.12 * np.sin(2 * np.pi * 110 * t)
    drone = sub + overtone
    
    # 2. Clock ticking sound every 0.6 seconds
    tick_rate = 0.6
    tick_sound = np.zeros(n_samples)
    tick_indices = np.arange(0, duration_sec, tick_rate) * sample_rate
    
    for idx in tick_indices:
        i = int(idx)
        burst_len = int(sample_rate * 0.04) # 40ms click
        if i + burst_len < n_samples:
            burst_t = np.linspace(0, 0.04, burst_len)
            click = 0.18 * np.sin(2 * np.pi * 1200 * burst_t) * np.exp(-burst_t * 90)
            tick_sound[i:i + burst_len] += click
            
    mix = drone + tick_sound
    # Normalize to -3dB
    mix = mix / (np.max(np.abs(mix)) + 1e-6) * 0.7
    audio_int16 = (mix * 32767).astype(np.int16)
    
    with wave.open(out_path, 'w') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(audio_int16.tobytes())

async def generate_speech(text, voice, out_path):
    comm = edge_tts.Communicate(text, voice, rate="+6%")
    await comm.save(out_path)

def get_mp3_duration(path):
    cmd = ["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", path]
    p = subprocess.run(cmd, capture_output=True, text=True)
    try:
        return float(p.stdout.strip())
    except:
        return 4.0

async def main():
    audio_dir = r"e:\Reels\walking-characters\public\audio\dilemma"
    os.makedirs(audio_dir, exist_ok=True)
    
    print("\n==========================================")
    print("🎙️ GENERATING DILEMMA MULTI-SPEAKER AUDIO")
    print("==========================================\n")
    
    total_speech_duration = 0
    metadata = []
    
    for i, seg in enumerate(SCRIPT_SEGMENTS):
        out_file = os.path.join(audio_dir, f"{seg['id']}.mp3")
        print(f"[{i+1}/{len(SCRIPT_SEGMENTS)}] ({seg['speaker']} - {seg['voice']}): \"{seg['text'][:45]}...\"")
        await generate_speech(seg["text"], seg["voice"], out_file)
        dur = get_mp3_duration(out_file)
        seg_data = {
            **seg,
            "filename": f"{seg['id']}.mp3",
            "audioSrc": f"audio/dilemma/{seg['id']}.mp3",
            "duration": dur
        }
        metadata.append(seg_data)
        total_speech_duration += dur + 0.6 # 0.6s natural pause
        
    print(f"\nTotal Dialogue Duration: {total_speech_duration:.2f} seconds")
    
    # Generate background tension music
    music_file = os.path.join(audio_dir, "suspense_drone.wav")
    music_mp3 = os.path.join(audio_dir, "suspense_drone.mp3")
    print(f"\n🎵 Synthesizing procedural cinematic tension drone ({total_speech_duration + 2:.1f}s)...")
    generate_suspense_music(total_speech_duration + 3.0, music_file)
    subprocess.run(["ffmpeg", "-y", "-i", music_file, "-b:a", "192k", music_mp3], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    meta_path = os.path.join(audio_dir, "dilemma_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
        
    print(f"\n[OK] Dilemma audio and music generated successfully in {audio_dir}!\n")

if __name__ == "__main__":
    asyncio.run(main())
