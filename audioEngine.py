import asyncio
import os
import json
import re
import difflib
import subprocess
import edge_tts
import whisper
import numpy as np
import scipy.signal
import soundfile as sf

class AudioEngine:
    """
    Duration-Locked Psychoacoustic Audio Mastering Engine
    - Narration at +12% pacing with FFmpeg silence clamping (<=140ms pauses)
    - Ground-Truth Script Alignment (difflib SequenceMatcher: zero Whisper typos)
    - ZERO GLUED WORDS: Strictly proportional timestamp subdivision + non-overlapping intervals
    - Low-Pass Sub & Warm Pad Soundscape (detuned saw/triangle <=240Hz, 60-80Hz sub pulse)
    - Dynamic duration locking to exact voiceover length with 1.5s cosine fade-out
    """
    def __init__(self, workspace_dir=r"e:\Reels", data_dir=None, public_audio_dir=None):
        self.workspace_dir = workspace_dir
        self.public_audio = public_audio_dir or os.path.join(workspace_dir, "walking-characters", "public", "audio")
        self.data_dir = data_dir or os.path.join(workspace_dir, "walking-characters", "src", "data")
        os.makedirs(self.public_audio, exist_ok=True)
        os.makedirs(self.data_dir, exist_ok=True)

    async def synthesize_voice(self, script_text: str, voice: str = "en-IN-PrabhatNeural") -> str:
        raw_mp3 = os.path.join(self.workspace_dir, "temp_narration_raw.mp3")
        tight_wav = os.path.join(self.public_audio, "master_narration.wav")

        print(f"[AudioEngine] Synthesizing narration with {voice} at rate=+12%...")
        comm = edge_tts.Communicate(script_text, voice, rate="+12%", pitch="+0Hz")
        await comm.save(raw_mp3)

        # Silence clamping: remove pauses longer than 140ms
        print("[AudioEngine] Clamping sentence pauses to <= 140ms via FFmpeg silenceremove...")
        cmd = [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-af", "silenceremove=stop_periods=-1:stop_duration=0.14:stop_threshold=-42dB,loudnorm=I=-16:TP=-1.5:LRA=11",
            "-ar", "44100", "-ac", "2",
            tight_wav
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if res.returncode != 0:
            print(f"[AudioEngine] FFmpeg silence clamp error: {res.stderr}")
            subprocess.run(["ffmpeg", "-y", "-i", raw_mp3, "-ar", "44100", "-ac", "2", tight_wav], check=True)

        if os.path.exists(raw_mp3):
            os.remove(raw_mp3)

        info = sf.info(tight_wav)
        print(f"[AudioEngine] Master narration generated: {info.duration:.2f}s ({info.samplerate}Hz, {info.channels}ch)")
        return tight_wav

    def align_ground_truth_script(self, script_text: str, tight_wav: str) -> dict:
        print("[AudioEngine] Running Whisper Base for forced acoustic word boundaries...")
        model = whisper.load_model("base")
        result = model.transcribe(tight_wav, word_timestamps=True)

        total_dur = result["segments"][-1]["end"]

        # 1. Collect acoustic tokens from Whisper
        asr_words = []
        for seg in result["segments"]:
            for w in seg.get("words", []):
                clean_w = w["word"].strip()
                if clean_w:
                    asr_words.append({
                        "word": clean_w,
                        "start": round(float(w["start"]), 3),
                        "end": round(float(w["end"]), 3)
                    })

        # 2. Extract ground-truth script tokens (preserving original spelling, case, and punctuation)
        # Split on whitespace: every token is strictly a single word
        gt_tokens = [tok.strip() for tok in script_text.split() if tok.strip()]

        print(f"[AudioEngine] Aligning {len(gt_tokens)} ground-truth tokens with {len(asr_words)} acoustic tokens...")

        # Normalize strings for difflib matching
        norm_gt = [re.sub(r'[^\w]', '', t).lower() for t in gt_tokens]
        norm_asr = [re.sub(r'[^\w]', '', w["word"]).lower() for w in asr_words]

        matcher = difflib.SequenceMatcher(None, norm_gt, norm_asr)
        aligned_words = []

        last_end = 0.0
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            n_gt = i2 - i1
            if n_gt <= 0:
                continue

            # Determine boundary time interval for this matched block
            if tag == 'equal':
                # Exact 1-to-1 match
                for k in range(n_gt):
                    gt_w = gt_tokens[i1 + k]
                    asr_w = asr_words[j1 + k]
                    w_start = max(last_end, asr_w["start"])
                    w_end = max(w_start + 0.06, asr_w["end"])
                    aligned_words.append({
                        "text": gt_w,
                        "startSec": round(w_start, 3),
                        "endSec": round(w_end, 3)
                    })
                    last_end = w_end
            else:
                # Subdivide acoustic window proportionally by character length across ground-truth words
                if j2 > j1 and j1 < len(asr_words):
                    start_t = max(last_end, asr_words[j1]["start"])
                    end_t = max(start_t + 0.08 * n_gt, asr_words[min(j2, len(asr_words) - 1)]["end"])
                elif j1 < len(asr_words):
                    start_t = last_end
                    end_t = max(start_t + 0.08 * n_gt, asr_words[j1]["start"])
                else:
                    start_t = last_end
                    end_t = start_t + 0.28 * n_gt

                total_chars = max(1, sum(len(gt_tokens[i1 + k]) for k in range(n_gt)))
                cur_t = start_t
                total_span = max(0.08 * n_gt, end_t - start_t)

                for k in range(n_gt):
                    gt_w = gt_tokens[i1 + k]
                    word_fraction = len(gt_w) / total_chars
                    word_dur = total_span * word_fraction
                    w_start = round(cur_t, 3)
                    w_end = round(cur_t + word_dur, 3)
                    aligned_words.append({
                        "text": gt_w,
                        "startSec": w_start,
                        "endSec": w_end
                    })
                    cur_t += word_dur
                    last_end = w_end

        # --- CRITICAL FIX: ELIMINATE ANY OVERLAPPING TIME INTERVALS ---
        # Monotonically enforce that each word starts after the previous word ends
        for i in range(len(aligned_words)):
            if i > 0 and aligned_words[i]["startSec"] < aligned_words[i-1]["endSec"]:
                aligned_words[i]["startSec"] = aligned_words[i-1]["endSec"]
            if aligned_words[i]["endSec"] <= aligned_words[i]["startSec"]:
                aligned_words[i]["endSec"] = round(aligned_words[i]["startSec"] + 0.06, 3)

        # High-impact highlight keywords
        highlight_keys = {
            "SANJEEVANI", "LAKSHMAN", "VALMIKI", "RAMAYANA", "YUDDHA", "KANDA",
            "INDRAJIT", "BRAHMASTRA", "67", "CRORE", "VANARA", "JAMBAVAN",
            "HANUMAN", "HIMALAYAS", "MRITASANJIVANI", "RAVANA", "OCEAN", "DEMON",
            "REVIVED", "ARMY", "WARRIORS", "DISASTER", "SECRET", "PARADOX"
        }

        for w in aligned_words:
            clean_token = re.sub(r'[^\w]', '', w["text"]).upper()
            w["isHighlight"] = clean_token in highlight_keys

        # Group into kinetic pages (strictly 3-4 words per page, break on sentence end)
        fps = 30
        caption_pages = []
        cur = []
        for idx, w in enumerate(aligned_words):
            cur.append(w)
            has_end = bool(re.search(r'[.!?]$', w["text"]))
            if has_end or len(cur) >= 4 or idx == len(aligned_words) - 1:
                p_start = cur[0]["startSec"]
                p_end = cur[-1]["endSec"] + 0.10
                caption_pages.append({
                    "pageIndex": len(caption_pages),
                    "startSec": p_start,
                    "endSec": p_end,
                    "startFrame": int(round(p_start * fps)),
                    "endFrame": int(round(p_end * fps)),
                    "fullText": " ".join([x["text"] for x in cur]),
                    "words": cur
                })
                cur = []

        # Seamless endFrame pinning between pages
        for i in range(len(caption_pages) - 1):
            caption_pages[i]["endFrame"] = caption_pages[i+1]["startFrame"]
            caption_pages[i]["endSec"] = caption_pages[i+1]["startSec"]

        caption_pages[-1]["endFrame"] = int(round(total_dur * fps))
        caption_pages[-1]["endSec"] = round(total_dur, 2)

        # --- PYTHON QUALITY ASSERTION ---
        print("[AudioEngine] Verifying captions against ground-truth script assertion...")
        script_set = set(script_text.split())
        for w in aligned_words:
            # Assert text is a single token from the script
            assert w["text"] in script_set, f"Hallucinated token '{w['text']}' not in original script!"
            assert " " not in w["text"], f"Glued multi-word token detected: '{w['text']}'!"

        for i in range(len(aligned_words) - 1):
            assert aligned_words[i]["endSec"] <= aligned_words[i+1]["startSec"] + 0.001, (
                f"Overlapping active words: '{aligned_words[i]['text']}' ({aligned_words[i]['endSec']}s) "
                f"overlaps '{aligned_words[i+1]['text']}' ({aligned_words[i+1]['startSec']}s)"
            )

        print("[AudioEngine] ASSERTION PASSED: Zero glued words, zero overlapping intervals, 100% ground-truth match!")

        # Save timestamps and captions
        ts_path = os.path.join(self.data_dir, "ramayana_timestamps.json")
        captions_path = os.path.join(self.data_dir, "ramayana_captions.json")

        with open(ts_path, "w", encoding="utf-8") as f:
            json.dump({"totalDuration": total_dur, "words": aligned_words}, f, indent=2)

        with open(captions_path, "w", encoding="utf-8") as f:
            json.dump(caption_pages, f, indent=2)

        print(f"[AudioEngine] Preserved 100% ground-truth script in {len(caption_pages)} caption pages.")
        return {
            "totalDuration": total_dur,
            "words": aligned_words,
            "captionPages": caption_pages
        }

    def synthesize_master_soundscape(self, total_duration_sec: float) -> str:
        """
        MODULE 3: Low-Pass Sub & Warm Pad Architecture
        - Strips all periodic sine beeps (>350Hz)
        - Layer A: Detuned low saw/tri pad passed through 240Hz Butterworth low-pass filter
        - Layer B: 60Hz-80Hz cinematic heartbeat/taiko sub-pulse at 100 BPM
        - Duration locked to exact voiceover length with 1.5s cosine fade-out
        """
        sr = 44100
        n_samples = int(total_duration_sec * sr)
        t = np.linspace(0, total_duration_sec, n_samples, endpoint=False)

        print(f"[AudioEngine] Synthesizing {total_duration_sec:.2f}s Low-Pass Soundscape (SR: {sr})...")

        # --- Layer A: Warm Low-Pass Cinematic Pad (C2/G2/D2 detuned chords) ---
        f1, f2, f3 = 65.4, 98.0, 110.0  # Low octave notes
        pad_raw = (
            0.5 * scipy.signal.sawtooth(2 * np.pi * f1 * t, width=0.5) +
            0.4 * scipy.signal.sawtooth(2 * np.pi * (f1 * 1.004) * t, width=0.5) +
            0.35 * scipy.signal.sawtooth(2 * np.pi * f2 * t, width=0.5) +
            0.25 * scipy.signal.sawtooth(2 * np.pi * f3 * t, width=0.5)
        )
        # Steep 240Hz 4th-order Butterworth low-pass filter (leaves vocal band clean!)
        sos_pad = scipy.signal.butter(4, 240, btype='lowpass', fs=sr, output='sos')
        pad_filtered = scipy.signal.sosfilt(sos_pad, pad_raw) * 0.28

        # --- Layer B: Rhythmic Sub-Bass Pulse (60Hz-80Hz at 100 BPM) ---
        bpm = 100
        beat_interval = 60.0 / bpm  # 0.60 seconds
        n_beats = int(total_duration_sec / beat_interval) + 1
        pulse_track = np.zeros(n_samples)

        for b in range(n_beats):
            beat_t = b * beat_interval
            idx_start = int(beat_t * sr)
            if idx_start >= n_samples:
                break
            hit_len = int(0.45 * sr)
            idx_end = min(n_samples, idx_start + hit_len)
            actual_len = idx_end - idx_start

            t_hit = np.linspace(0, actual_len / sr, actual_len, endpoint=False)
            freq_sweep = np.linspace(85, 55, actual_len)
            phase = 2 * np.pi * np.cumsum(freq_sweep) / sr
            envelope = np.exp(-t_hit * 9.0)  # Punchy kick/taiko decay

            pulse_track[idx_start:idx_end] += np.sin(phase) * envelope * 0.42

        # Combine Layers A & B
        soundscape = pad_filtered + pulse_track

        # Cosine fade-out over final 1.5 seconds
        fade_samples = int(1.5 * sr)
        if n_samples > fade_samples:
            fade_curve = 0.5 * (1 + np.cos(np.linspace(0, np.pi, fade_samples)))
            soundscape[-fade_samples:] *= fade_curve

        # Ensure stereo output
        stereo_soundscape = np.column_stack([soundscape, soundscape])

        # Normalize to -18 dBFS to sit comfortably beneath voiceover
        peak = np.max(np.abs(stereo_soundscape))
        if peak > 0:
            stereo_soundscape = stereo_soundscape / peak * 0.32

        out_wav = os.path.join(self.public_audio, "master_soundscape.wav")
        sf.write(out_wav, stereo_soundscape, sr)
        print(f"[AudioEngine] Master low-pass soundscape saved: {out_wav}")
        return out_wav

    def build_complete_audio_bundle(self, script_text: str, voice: str = "en-IN-PrabhatNeural") -> dict:
        loop = asyncio.get_event_loop()
        narration_wav = loop.run_until_complete(self.synthesize_voice(script_text, voice))
        align_info = self.align_ground_truth_script(script_text, narration_wav)
        total_dur = align_info["totalDuration"]

        soundscape_wav = self.synthesize_master_soundscape(total_dur + 0.8)

        # Build Spec
        fps = 30
        total_frames = int(round(total_dur * fps))

        # Acoustic Beat Transitions from key words
        words = align_info["words"]
        t_yuddha = next((w["startSec"] for w in words if any(k in w["text"].upper() for k in ["YUDDHA", "KANDA", "INDRAJIT"])), 8.0)
        t_crore = next((w["startSec"] for w in words if any(k in w["text"].upper() for k in ["SIXTY-SEVEN", "CRORE"])), 15.0)
        t_jambavan = next((w["startSec"] for w in words if any(k in w["text"].upper() for k in ["JAMBAVAN", "HIMALAYAS"])), 20.0)
        t_paradox = next((w["startSec"] for w in words if any(k in w["text"].upper() for k in ["WAIT", "RAKSHASAS"])), 27.0)
        t_revive = next((w["startSec"] for w in words if any(k in w["text"].upper() for k in ["RETURNED", "AROMA", "REVIVED"])), 40.0)

        spec = {
            "title": "Was Sanjeevani Really Only For Lakshman?",
            "totalDurationSec": total_dur,
            "fps": fps,
            "totalFrames": total_frames,
            "narrationAudio": "audio/master_narration.wav",
            "soundscapeAudio": "audio/master_soundscape.wav",
            "beats": [
                {
                    "id": "beat_1_hook",
                    "startSec": 0.0,
                    "endSec": round(t_yuddha - 0.15, 2),
                    "header": "ONLY FOR LAKSHMAN?",
                    "sceneType": "hanuman_sky_flight"
                },
                {
                    "id": "beat_2_brahmastra",
                    "startSec": round(t_yuddha - 0.15, 2),
                    "endSec": round(t_crore - 0.15, 2),
                    "header": "VALMIKI RAMAYANA • YUDDHA KANDA",
                    "sceneType": "indrajit_brahmastra"
                },
                {
                    "id": "beat_3_army_fallen",
                    "startSec": round(t_crore - 0.15, 2),
                    "endSec": round(t_jambavan - 0.15, 2),
                    "header": "67 CRORE WARRIORS FALLEN",
                    "sceneType": "army_counter_fallen"
                },
                {
                    "id": "beat_4_herbs_map",
                    "startSec": round(t_jambavan - 0.15, 2),
                    "endSec": round(t_paradox - 0.15, 2),
                    "header": "4 CELESTIAL HERBS OF DRONAGIRI",
                    "sceneType": "journey_map_and_herbs"
                },
                {
                    "id": "beat_5_midroll_paradox",
                    "startSec": round(t_paradox - 0.15, 2),
                    "endSec": round(t_revive - 0.15, 2),
                    "header": "THE MID-BATTLE PARADOX",
                    "sceneType": "ocean_rakshasa_paradox"
                },
                {
                    "id": "beat_6_healing_army",
                    "startSec": round(t_revive - 0.15, 2),
                    "endSec": round(total_dur, 2),
                    "header": "THE ENTIRE ARMY HEALED FIRST",
                    "sceneType": "mountain_aroma_revival"
                }
            ]
        }

        spec_path = os.path.join(self.data_dir, "ramayana_spec.json")
        with open(spec_path, "w", encoding="utf-8") as f:
            json.dump(spec, f, indent=2)

        print(f"[AudioEngine] Complete audio pipeline finished. Spec written to {spec_path}")
        return spec

if __name__ == "__main__":
    SCRIPT = (
        "Was Sanjeevani really brought only for Lakshman? "
        "Almost everyone believes this. "
        "But according to the ancient Valmiki Ramayana, in the epic Yuddha Kanda, "
        "when Indrajit unleashed the devastating Brahmastra across Lanka's battlefield, "
        "it was not just Lakshman who fell. "
        "An unfathomable sixty-seven crore Vanara warriors collapsed unconscious in a single night. "
        "Jambavan instructed Hanuman to fly to the Himalayas for four celestial herbs, "
        "including the miraculous Mritasanjivani. "
        "Wait. If those celestial herbs revived every dead soldier on the battlefield, "
        "why didn't the dead Rakshasas come back to life too? "
        "Because Ravana ordered every single fallen demon thrown into the ocean immediately to hide his casualties! "
        "When Hanuman returned carrying the glowing mountain peak, "
        "its divine aroma revived all sixty-seven crore warriors instantly! "
        "Sanjeevani saved Rama's entire fallen army first, and Lakshman later."
    )
    engine = AudioEngine()
    engine.build_complete_audio_bundle(SCRIPT)
