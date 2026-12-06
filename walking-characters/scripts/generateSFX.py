import numpy as np
import wave
import subprocess
import os

out_dir = r"e:\Reels\walking-characters\public\audio\dilemma"
os.makedirs(out_dir, exist_ok=True)
sr = 44100

def save_wav_and_mp3(samples, name):
    samples = np.clip(samples, -1.0, 1.0)
    audio_int16 = (samples * 32767).astype(np.int16)
    wav_path = os.path.join(out_dir, f"{name}.wav")
    mp3_path = os.path.join(out_dir, f"{name}.mp3")
    with wave.open(wav_path, 'w') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(audio_int16.tobytes())
    subprocess.run(["ffmpeg", "-y", "-i", wav_path, "-b:a", "192k", mp3_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Generated {mp3_path}")

# 1. DING: Digital crystal cash chime (2400 Hz + 4800 Hz overtone)
t_ding = np.linspace(0, 0.4, int(0.4 * sr))
ding = 0.5 * np.sin(2 * np.pi * 2400 * t_ding) * np.exp(-t_ding * 18) + \
       0.3 * np.sin(2 * np.pi * 4800 * t_ding) * np.exp(-t_ding * 25)
save_wav_and_mp3(ding, "ding")

# 2. BUZZ: Phone haptic double vibration
t_buzz = np.linspace(0, 0.45, int(0.45 * sr))
buzz = 0.6 * np.sin(2 * np.pi * 150 * t_buzz) * ((np.sin(2 * np.pi * 4 * t_buzz) > 0).astype(float))
save_wav_and_mp3(buzz, "buzz")

# 3. CLICK: Crisp button tap pop
t_click = np.linspace(0, 0.08, int(0.08 * sr))
click = 0.8 * np.sin(2 * np.pi * 950 * t_click) * np.exp(-t_click * 120)
save_wav_and_mp3(click, "click")

# 4. GOLDEN BOOM: Deep sub drop + celestial brass shimmer
t_boom = np.linspace(0, 1.5, int(1.5 * sr))
sub = 0.7 * np.sin(2 * np.pi * np.linspace(90, 35, len(t_boom)) * t_boom) * np.exp(-t_boom * 2.2)
shimmer = 0.25 * np.sin(2 * np.pi * 1560 * t_boom) * np.exp(-t_boom * 4) + \
          0.15 * np.sin(2 * np.pi * 3120 * t_boom) * np.exp(-t_boom * 6)
golden_boom = sub + shimmer
save_wav_and_mp3(golden_boom, "golden_boom")
