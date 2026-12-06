import os
import sys
import json
import math
import numpy as np
import scipy.signal as signal
import soundfile as sf
import subprocess

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

SR = 44100
FPS = 30
TOTAL_FRAMES = 1290
TOTAL_DUR = TOTAL_FRAMES / FPS  # 43.0 seconds
TOTAL_SAMPLES = int(TOTAL_DUR * SR)

AUDIO_DIR = r"e:\Reels\walking-characters\public\audio\dilemma"
META_PATH = os.path.join(AUDIO_DIR, "dilemma_metadata.json")

def load_shot_timings():
    # Frame boundaries matching DilemmaReel.tsx
    # Shot 1: 0 - 90 (0.0s - 3.0s)
    # Shot 2: 90 - 240 (3.0s - 8.0s)
    # Shot 3: 240 - 450 (8.0s - 15.0s)
    # Shot 4: 450 - 660 (15.0s - 22.0s) [Crisis]
    # Shot 5: 660 - 870 (22.0s - 29.0s) [Mia]
    # Shot 6: 870 - 1080 (29.0s - 36.0s) [Decision]
    # Shot 7: 1080 - 1290 (36.0s - 43.0s) [Twist/Payoff]
    shot_starts = [0.15, 3.2, 8.2, 15.2, 22.2, 29.2, 36.2]
    return shot_starts

def generate_cinematic_score(duration, sample_rate=44100):
    t = np.linspace(0, duration, int(duration * sample_rate), endpoint=False)
    
    # 1. Dark Sub Bass (A1 = 55Hz) with slow filter sweep
    sub = np.sin(2 * np.pi * 55.0 * t) * 0.35
    # Sub modulation
    sub *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.15 * t)
    
    # 2. Tension Drone (A Minor Triad: 110Hz, 130.81Hz (C), 164.81Hz (E))
    drone1 = np.sin(2 * np.pi * 110.0 * t) * 0.22
    drone2 = np.sin(2 * np.pi * 130.81 * t) * 0.16
    drone3 = np.sin(2 * np.pi * 164.81 * t) * 0.14
    
    # Warping chorused harmonic
    chorus = np.sin(2 * np.pi * 220.5 * t) * 0.08 * (1.0 + np.sin(2 * np.pi * 0.3 * t))
    
    harmonic_bed = sub + drone1 + drone2 + drone3 + chorus
    
    # 3. Clock Ticking rhythm (panned/sharper)
    bpm = 118
    beat_interval = 60.0 / bpm
    tick_track = np.zeros_like(t)
    
    num_ticks = int(duration / beat_interval)
    for i in range(num_ticks):
        tick_time = i * beat_interval
        # Ticking stops during high emotional freeze (between 32s and 35s - Alex decision)
        if 32.5 <= tick_time <= 34.8:
            continue
            
        tick_idx = int(tick_time * sample_rate)
        # 12ms sharp click
        click_len = int(0.012 * sample_rate)
        if tick_idx + click_len < len(tick_track):
            c_t = np.linspace(0, 0.012, click_len)
            click_env = np.exp(-c_t * 350)
            # Alternate high/low woodblock click
            freq = 1800 if (i % 2 == 0) else 1250
            # Higher velocity during crisis (15s to 29s)
            amp = 0.28 if (15.0 <= tick_time <= 29.0) else 0.15
            tick_track[tick_idx:tick_idx+click_len] += np.sin(2 * np.pi * freq * c_t) * click_env * amp
            
    # 4. Golden celestial shimmer swell starting at 37s (Payoff)
    shimmer = np.zeros_like(t)
    payoff_start = int(36.5 * sample_rate)
    if payoff_start < len(t):
        p_t = t[payoff_start:] - 36.5
        # Golden major chord (D major: 587Hz, 740Hz, 880Hz, 1174Hz)
        s1 = np.sin(2 * np.pi * 587.33 * p_t) * 0.15
        s2 = np.sin(2 * np.pi * 739.99 * p_t) * 0.14
        s3 = np.sin(2 * np.pi * 880.00 * p_t) * 0.18
        s4 = np.sin(2 * np.pi * 1174.66 * p_t) * 0.12
        env = np.minimum(1.0, p_t / 1.5) * np.exp(-p_t * 0.08)
        shimmer[payoff_start:] = (s1 + s2 + s3 + s4) * env
        
    score = harmonic_bed + tick_track + shimmer
    return score

def synthesize_sub_drop(duration=2.5, sample_rate=44100):
    """Deep cinematic 808/sub boom for crisis impact"""
    t = np.linspace(0, duration, int(duration * sample_rate), endpoint=False)
    # Pitch drops from 120Hz down to 32Hz
    freq = 120.0 * np.exp(-t * 2.2) + 32.0
    phase = 2 * np.pi * np.cumsum(freq) / sample_rate
    env = np.exp(-t * 1.6)
    wave = np.sin(phase) * env
    return wave

def synthesize_send_whoosh(duration=0.6, sample_rate=44100):
    """Crisp high-speed swish for fund transfer"""
    n = int(duration * sample_rate)
    noise = np.random.normal(0, 1, n)
    t = np.linspace(0, duration, n)
    env = np.sin(np.pi * t / duration) ** 2
    # Bandpass sweep
    b, a = signal.butter(3, [800 / (sample_rate / 2), 4000 / (sample_rate / 2)], btype='band')
    filtered = signal.lfilter(b, a, noise)
    return filtered * env * 0.45

def build_master_mix():
    print("=" * 60)
    print("🎬 BUILDING 3-STEM BROADCAST AUDIO MASTER (-14.5 LUFS)")
    print("=" * 60)
    
    with open(META_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)
        
    shot_starts = load_shot_timings()
    
    dialogue_stem = np.zeros(TOTAL_SAMPLES, dtype=np.float64)
    music_stem = np.zeros(TOTAL_SAMPLES, dtype=np.float64)
    sfx_stem = np.zeros(TOTAL_SAMPLES, dtype=np.float64)
    
    speech_mask = np.zeros(TOTAL_SAMPLES, dtype=np.float64)
    
    # 1. Place Dialogue Lines
    print("\n[Stem 1/3] Positioning Dialogue Tracks:")
    for i, item in enumerate(meta):
        start_sec = shot_starts[i]
        start_idx = int(start_sec * SR)
        mp3_path = os.path.join(AUDIO_DIR, item["filename"])
        
        # Read dialogue audio via ffmpeg pipe
        cmd = ["ffmpeg", "-i", mp3_path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
        raw, _ = p.communicate()
        audio_data = np.frombuffer(raw, dtype=np.float32)
        
        end_idx = min(TOTAL_SAMPLES, start_idx + len(audio_data))
        fit_len = end_idx - start_idx
        
        dialogue_stem[start_idx:end_idx] += audio_data[:fit_len]
        # Mark speech mask for dynamic ducking (with 0.15s pre and 0.3s post padding)
        pad_pre = max(0, start_idx - int(0.15 * SR))
        pad_post = min(TOTAL_SAMPLES, end_idx + int(0.30 * SR))
        speech_mask[pad_pre:pad_post] = 1.0
        
        print(f"  - Shot {i+1} ({item['speaker']}) at {start_sec:4.1f}s - {start_sec + item['duration']:4.1f}s")
        
    # Smooth speech mask for natural sidechain envelope
    window_len = int(0.12 * SR)
    smooth_mask = signal.convolve(speech_mask, np.ones(window_len)/window_len, mode='same')
    smooth_mask = np.clip(smooth_mask, 0.0, 1.0)
    
    # 2. Generate Cinematic Score with Sidechain Ducking
    print("\n[Stem 2/3] Synthesizing Cinematic Score & Applying Sidechain Ducking:")
    raw_score = generate_cinematic_score(TOTAL_DUR, SR)
    
    # Ducking formula: When speaking -> duck to 0.32 (-10 dB); When silent -> swell to 0.75 (-2.5 dB)
    ducking_envelope = (1.0 - smooth_mask * 0.65) * 0.75
    music_stem = raw_score * ducking_envelope
    print("  - Sidechain dynamic ducking applied (-10 dB during dialogue, swelling on dramatic pauses)")
    
    # 3. Add Spatial SFX Stem
    print("\n[Stem 3/3] Designing Spatial Sound Effects:")
    # A. Eviction Crisis Sub Boom at 15.0s (Shot 4 open)
    sub_boom = synthesize_sub_drop(3.0, SR)
    idx_boom = int(15.0 * SR)
    sfx_stem[idx_boom:idx_boom+len(sub_boom)] += sub_boom * 0.55
    print("  - Cinematic Sub Drop at 15.0s (Eviction shock)")
    
    # B. Subtle Phone Buzz on Sam's Call (14.8s)
    buzz_file = os.path.join(AUDIO_DIR, "buzz.wav")
    if os.path.exists(buzz_file):
        b_data, b_sr = sf.read(buzz_file)
        if b_sr == SR:
            sfx_stem[int(14.8 * SR):int(14.8 * SR)+len(b_data)] += b_data * 0.40
            
    # C. Fund Send Whoosh + Click at 32.6s (Alex decision moment)
    whoosh = synthesize_send_whoosh(0.5, SR)
    idx_send = int(32.6 * SR)
    sfx_stem[idx_send:idx_send+len(whoosh)] += whoosh * 0.60
    
    click_file = os.path.join(AUDIO_DIR, "click.wav")
    if os.path.exists(click_file):
        c_data, c_sr = sf.read(click_file)
        sfx_stem[idx_send+int(0.1*SR):idx_send+int(0.1*SR)+len(c_data)] += c_data * 0.75
    print("  - High-Velocity Send Whoosh & Haptic Click at 32.6s")
    
    # D. Golden Reveal Boom & Chime at 36.5s (Multiplier Unlocked)
    boom_file = os.path.join(AUDIO_DIR, "golden_boom.wav")
    if os.path.exists(boom_file):
        g_data, g_sr = sf.read(boom_file)
        idx_gold = int(36.5 * SR)
        fit = min(TOTAL_SAMPLES - idx_gold, len(g_data))
        sfx_stem[idx_gold:idx_gold+fit] += g_data[:fit] * 0.85
        print("  - Celestial Golden Impact Boom at 36.5s (Payoff reveal)")
        
    # 4. Master Summing & Dynamic Peak Limiting
    print("\n[Mastering] Summing 3 Stems & Applying Broadcast Limiter:")
    master = dialogue_stem * 1.15 + music_stem + sfx_stem * 0.90
    
    # True Peak Limiter (Soft Knee tanh saturation)
    peak = np.max(np.abs(master))
    print(f"  - Raw Peak: {peak:.2f}")
    if peak > 0.92:
        master = np.tanh(master / peak * 1.15) * 0.92
        
    # Integrated Loudness Normalization to -14.5 LUFS
    rms = np.sqrt(np.mean(master ** 2))
    target_rms = 0.18  # Approximate -14.5 LUFS for compressed speech/music
    gain = target_rms / max(rms, 1e-6)
    master = master * gain
    master = np.clip(master, -0.96, 0.96)
    
    out_wav = os.path.join(AUDIO_DIR, "dilemma_master_mix.wav")
    out_mp3 = os.path.join(AUDIO_DIR, "dilemma_master_mix.mp3")
    
    sf.write(out_wav, master, SR)
    subprocess.run(["ffmpeg", "-y", "-i", out_wav, "-b:a", "256k", out_mp3], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    print(f"\n[OK] Broadcast 3-Stem Master Mix Exported successfully!")
    print(f"  - WAV: {out_wav} ({os.path.getsize(out_wav)/(1024*1024):.2f} MB)")
    print(f"  - MP3: {out_mp3} ({os.path.getsize(out_mp3)/(1024):.1f} KB)")

if __name__ == "__main__":
    build_master_mix()
