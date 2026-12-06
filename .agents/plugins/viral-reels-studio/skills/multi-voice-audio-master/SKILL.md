---
name: multi-voice-audio-master
description: Use when generating voiceovers, multi-speaker dialogue beats, beat-locked sound effects, music beds, or running EBU R128 loudness & Whisper alignment in viral_director.
---

# Multi-Voice Audio Master

Delivers conversational neural acting, frame-accurate word locking, 2-frame SFX lead, and -14.5 LUFS mastering.

## Voice Casting (`gemini-2.5-flash-preview-tts` / Edge-TTS Fallback)
- `"narrator"` / `"story"` -> **Charon** (`en-US-AndrewNeural`)
- `"sam"` / `"friend"` / `"urgent"` -> **Fenrir** (`en-US-BrianMultilingualNeural`)
- `"mia"` / `"partner"` / `"female"` -> **Aoede** (`en-US-AvaNeural`)
- `"system"` / `"deadpan"` -> **Orus** (`en-US-ChristopherNeural`)

## Pipeline Rules
1. **Per-Beat Multi-Voice Synthesis**: When beats declare different `voice` roles (or dialogue cues), synthesize each beat with its assigned character voice, clamp trailing dead air to `<= 200ms`, and join with crisp `95ms` dramatic breaths before running Groq `whisper-large-v3-turbo` word alignment on the unified WAV track.
2. **2-Frame (`66ms`) SFX Pre-Lap**: Place tactile SFX (`phone_buzz`, `pop`, `stamp`, `knock`, `cash_ding`, `whoosh`, `sting`) **2 frames early** so ear anticipation snaps cleanly onto the visual cut.
3. **Headroom & Loudness**: Sidechain duck physical-modeling underscore (`story_pulse` / `thriller_mallets` / `quirky_marimba`) under speech, limit at `-1.2 dBTP`, and normalize master mix to **`-14.5 LUFS`** (`director/qa_auditor.py` verifies).
4. **Never Hardcode Paths**: Resolve `.env` and `director/` relative to `REELS_ROOT = os.path.dirname(VDIR)` so the workspace stays 100% portable.
