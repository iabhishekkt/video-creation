# Core Rulebook: Voice Timing & Word-Level Synchronization

## 1. Cadence & WPM Standards
- **Optimal Reel Speed:** 140 to 155 words per minute (WPM).
- **Silence Compression:** Inter-word silence must never exceed 150ms. Trailing sentence pauses must be clamped to 250ms–350ms. Dead air exceeding 450ms is flagged as a retention hazard.
- **Micro-Transitions:** Sound effects (SFX) lead visual transitions by 2 frames (66ms) to create psychological anticipation before the visual cut lands.

## 2. Word-Level Timestamp Extraction
- **Cloud Mode (ElevenLabs):**
  - Endpoint: `/v1/text-to-speech/{voice_id}/with-timestamps`
  - Returns audio stream + precise character/word start/end times in a single round-trip.
  - Zero forced-alignment latency, broadcast-grade neural inflection.
- **Local Fallback Mode (Edge-TTS + Faster-Whisper):**
  - Edge-TTS synthesizes voice with rate `+12%`.
  - Faster-Whisper / Whisper aligns generated audio against the ground-truth script.
  - Generates `word_timeline.json` with `[startSec, endSec]` for every token.

## 3. Sub-Beat Trigger Registration
- The Director pass loops through `word_timeline.json`:
  - Words tagged `[NUMERIC, CURRENCY, ENTITY, ACTION]` become visual keyframe trigger points.
  - If the gap between two keyframe triggers exceeds 0.75s, the Director inserts a secondary micro-event (camera dolly step, eye shift, or idle breathing pulse).
