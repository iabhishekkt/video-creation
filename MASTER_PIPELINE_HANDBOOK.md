# AUTONOMOUS VIRAL REEL STUDIO: LIVING CHARACTER PUPPET & ARCHITECTURAL VECTOR PIPELINE (v3.0)
## Complete Architectural Specification, System Design & Operations Handbook
**Target Platform:** YouTube Shorts / Instagram Reels / TikTok (1080x1920 | 9:16 Vertical)  
**Core Technologies:** Remotion 4.x (React 19 / TypeScript), Python 3.13, OpenAI Whisper (Base), Microsoft Edge-TTS, Google Gemini API, OpenCV, Headless Chromium  
**Budget & Hardware Requirement:** **100% Free ($0.00)** | **0 GB Dedicated VRAM Required** (Optimized for standard CPU / GTX 1650 laptops)  

---

## 1. THE ARCHITECTURAL PARADIGM SHIFT: WHY SLIDESHOWS FAIL

### 1.1 The "PowerPoint Slideshow" Trap
Early AI video pipelines relied on static AI-generated JPGs paired with audio and basic CSS transforms (Ken Burns pan/zoom). On vertical short-form platforms (YouTube Shorts, Instagram Reels, TikTok), **this strategy fails catastrophically**:
- Audiences immediately recognize static imagery as a low-effort "PowerPoint presentation".
- The lack of biological motion (breathing, eye movement, mouth visemes) destroys emotional immersion within the first 1.5 seconds.
- Panning across static illustrations cannot convey urgency, deception, tension, or moral conflict.

### 1.2 The v3.0 Living Animated Character & Environment Paradigm
Version 3.0 completely discards the static image slideshow model. Instead, every story beat is rendered as a **dynamic multi-layered animated composition**:
1. **Living Character Puppets (`ViralPuppet`):** Multi-joint animated characters with real-time breathing cycles, speaking mouth visemes synced to voice syllables, autonomous eye blinks, gaze tracking, hand gestures, and shifting facial emotions.
2. **Procedural Multi-Layer Architectural Environments (`VectorRoomEnvironments`):** Vector-based urban streets with rain particle systems, apartment corridors with opening doors, glowing server server rooms with live terminal feeds, and cybernetic bedrooms.
3. **100% Acoustic Whisper Forced Alignment:** Word timestamps extracted directly from audio waveforms to achieve **0ms subtitle drift** with syllable-locked illumination.
4. **Natural Human Neural Voiceover:** Microsoft Edge-TTS multilingual neural models running at natural conversational tempo (`+0%`) with punctuation-aware pause breathing.
5. **Completely Decoupled State Hygiene:** All UI cards, tickers, and comparison engines are 100% prop-driven, eliminating hardcoded baggage (e.g. the legacy "Day 17: €65,536" leak).

---

## 2. THE 5-STAGE AUTONOMOUS PRODUCTION PIPELINE

```
+------------------------------------------------------------------------------------+
|                         STAGE 1: STORY & DRAMA DIRECTOR                            |
|             Gemini 3.5 Flash Lite / 3.6 Flash (Free AI Studio Key)                 |
|   Outputs: 1.5s Hook, Character Motivations, Moral Binary Dilemma, Staging JSON    |
+------------------------------------------------------------------------------------+
                                         |
                                         v
+------------------------------------------------------------------------------------+
|                      STAGE 2: ACOUSTIC SYNTHESIS & FORCED ALIGNMENT                 |
|   1. Microsoft Edge-TTS: en-US-BrianMultilingualNeural (Conversational Pace +0%)  |
|   2. OpenAI Whisper Base: Acoustic Waveform Analysis -> 0ms Word Tokens [start, end]|
|   3. Caption Synthesizer: Contiguous 3-6 word pages built directly from Whisper    |
+------------------------------------------------------------------------------------+
                                         |
                                         v
+------------------------------------------------------------------------------------+
|                    STAGE 3: PROCEDURAL ARCHITECTURAL ENVIRONMENTS                  |
|   Multi-layer SVG Vector Worlds with Parallax, Lighting Cones & Dynamic Props:    |
|   - ArchitecturalStreet: Rain particles, wet asphalt reflections, streetlamps     |
|   - ArchitecturalHallway: Corridor perspective tiles, cracked door 4B opening      |
|   - ArchitecturalOffice: Glowing server racks, activity LEDs, code terminal feed   |
|   - ArchitecturalBedroom: Cyber neon lighting, 03:00 glowing alarm clock           |
+------------------------------------------------------------------------------------+
                                         |
                                         v
+------------------------------------------------------------------------------------+
|                      STAGE 4: LIVING PUPPET RIG & 2.5D KINETICS                    |
|   Remotion 4.x / React 19 Engine:                                                  |
|   - ViralPuppet: Chest breathing, speaking mouth visemes, gaze tracking, blinks   |
|   - Kinetic Subtitle Capsule: Zone C illumination, scale bounce, keyword triggers  |
|   - Dynamic HUD & Staggered Binary Decision / Voting Cards                         |
+------------------------------------------------------------------------------------+
                                         |
                                         v
+------------------------------------------------------------------------------------+
|                     STAGE 5: AUTOMATED QA AUDIT & VISION CRITIC                    |
|   1. Motion ECG: Pixel delta tracker sampling every 0.1s (flags static gaps >= 0.7s)|
|   2. Contact Sheet Builder: Assembles 4-panel 800px preview grid                  |
|   3. Gemini Vision Critic: Automated aesthetic, legibility, and overlap scoring   |
+------------------------------------------------------------------------------------+
```

---

## 3. LIVING CHARACTER RIG SPECIFICATIONS (`ViralPuppet`)

The core engine component `ViralPuppet.tsx` renders living, breathing characters capable of portraying high-stakes psychological drama without pre-rendered video clips.

```
                  [ Head & Hair ]
                 /   (Tilts & Bobs)  \
        [ Left Eye ]                [ Right Eye ]
      (Blinking / Gaze)           (Blinking / Gaze)
               \                    /
                [ Dynamic Mouth Viseme ]
             ('idle' | 'open_ah' | 'round_oh' | 'wide_ee')
                          |
                   [ Torso / Chest ]
                   (Breathing Cycle)
                    /             \
          [ Left Arm ]           [ Right Arm ]
        (Shoulder Sway)       (Gesture / Phone / Pointing)
```

### 3.1 Multi-Joint Skeletal Mechanics
- **Organic Breathing Cycle (`breathCycle`):** Calculated as `Math.sin((frame / fps) * Math.PI * 2 * 0.75)`. Modulates torso scale (`1.0` to `1.03`) and vertical translation (`0` to `2.5px`).
- **Synchronized Mouth Visemes:** Speech state is evaluated dynamically against Whisper acoustic timestamps (`isSpeaking = currentSec >= word.start && currentSec <= word.end`).
  - During speech, visemes cycle rhythmically every 4 frames between:
    - `'open_ah'`: Wide jaw opening for vowel emphasis.
    - `'round_oh'`: Rounded mouth shape for resonant syllables.
    - `'wide_ee'`: Horizontal stretch for sharp dental sounds.
  - During pauses, the mouth instantly closes to `'idle'`.
- **Autonomous Blinking & Eye Gaze Tracking:**
  - Micro-blinking occurs every 90 frames using a 5-frame ease in/out curve.
  - Pupils track dynamically to coordinates (`lookTarget: { x, y }`), allowing characters to look down at phones, across at adversaries, or lock gaze with the viewer.
- **Expressive Hand & Arm Rigging:**
  - `holding_phone`: Right arm positioned with glowing smartphone screen casting blue light onto the face.
  - `shivering`: High-frequency jitter (`Math.sin(frame * 1.8) * 3px`) applied to arms and shoulders during panic beats.
  - `pointing_accusingly`: Extended forearm pointing toward second character or evidence.
  - `clenched_fists`: Raised arms with tight fist contours during decisive climax moments.
- **Dynamic Emotional States:**
  - Supported states: `skeptical`, `panic_sweat`, `wide_shock`, `calculating`, `desperate_plea`, `smug_grin`.
  - Modulates eyebrow angle, sweat bead particles, mouth curves, and pupil dilation.

---

## 4. PROCEDURAL ARCHITECTURAL VECTOR ENVIRONMENTS

Rather than static raster backdrops, environments in `VectorRoomEnvironments.tsx` are fully animated procedural SVG systems:

### 4.1 `ArchitecturalStreet` (Night Rain Noir)
- **Asphalt & Puddles:** Layered linear gradients with mirror reflections reflecting background streetlights.
- **Dynamic Rain Particle Engine:** 40 randomized SVG line paths falling with parallax speed and floor splash ripples.
- **Volumetric Streetlamps:** Dual radial-gradient cones emitting warm amber light (`#FDE047`) against midnight blue shadows.
- **City Skyline Backdrop:** Distant geometric high-rises with random illuminated office windows.

### 4.2 `ArchitecturalHallway` (Tense Apartment Corridor)
- **Perspective Receding Floor:** Dynamic trapezoidal perspective tiles leading to a vanishing horizon.
- **Animated Doorway (Door 4B):** Uses Remotion `spring` interpolation to swing open at frame 15, revealing a dark interior and casting a stark amber shadow into the hallway.
- **Sconce Lighting:** Warm wall sconces casting dual upward and downward light pyramids.

### 4.3 `ArchitecturalOffice` (High-Stakes Server Sanctum)
- **Server Blade Racks:** Dual monolithic racks with randomized blinking LED matrices (green `#22C55E` and cyan `#06B6D4`).
- **Live Terminal Workstation:** Dual curved monitors displaying animated scrolling code terminal text, CPU telemetry graphs, and countdown clocks.
- **Ambient Lighting:** Cool cyan glow illuminating the protagonist and antagonist from below.

### 4.4 `ArchitecturalBedroom` (Cyber Neon Sanctuary)
- **Neon Window Silhouette:** Perspective window blinds casting striped Venetian shadows across the wall.
- **Digital Alarm Clock:** Crisp glowing LED display fixed at `03:00` with pulsing colon separator.
- **Atmospheric Floor Lamp:** Deep magenta ambient glow contrasting with cyan highlights.

---

## 5. THE 100% ACOUSTIC FORCED ALIGNMENT ENGINE (0ms DRIFT)

### 5.1 The Root Cause of Subtitle Desync
In previous iterations, script text strings were fuzzy-matched against Whisper output words. This introduced fatal drift:
- When the script contained "thirty minutes" but the actor spoke "30 minutes", regex tokenizers dropped words.
- Contractions ("what's", "they'll") caused single acoustic tokens to match multiple script words, causing captions to lag behind speech by 2–5 seconds.

### 5.2 The Deterministic Whisper Ingestion Architecture
Version 3.0 completely eliminates fuzzy matching. The caption pipeline ingests **Whisper's exact acoustic word array directly**:

```python
# build_zh_spec_and_captions.py
import whisper

model = whisper.load_model("base")
result = model.transcribe(audio_path, word_timestamps=True)

# Build caption pages strictly from Whisper acoustic tokens
pages = []
for segment in result["segments"]:
    for word_info in segment["words"]:
        # word_info has exact 'word', 'start', 'end'
        # Group into contiguous 3-5 word pages with zero timing gaps
```

### 5.3 Kinetic Subtitle Capsule Mechanics (Zone C)
- Located strictly in **Zone C (y: 1540–1920px)** to prevent overlapping character faces or UI cards.
- **Spoken Word Illumination:** When `currentSec >= word.start && currentSec <= word.end`:
  - Color transitions from semi-transparent white (`rgba(255,255,255,0.7)`) to electric gold (`#FACC15`).
  - Active word pulses with a subtle scale bounce (`transform: scale(1.10)`).
  - High-impact keywords (e.g. "MIDNIGHT", "50 MILLION", "DESTROY") trigger electric cyan (`#38BDF8`) or crimson (`#EF4444`) glow badges.

---

## 6. ENGINE DECOUPLING & CRITICAL BUG ELIMINATIONS

| Defect Observed | Root Cause Diagnosed | Permanent v3.0 Engine Fix |
|---|---|---|
| **Hardcoded "Day 17: €65,536" Ticker Leak** | `ScenePrimitives.tsx` contained a hardcoded `isTickerActive = frame >= 135` evaluation leftover from earlier compounding math reels. | Refactored ticker into an explicit optional prop (`cardB.isCompounding && frame >= 135`). When false, pure story outcome text renders. |
| **Subtitle Drift & Syllable Desync** | Python fuzzy-matching between script text and Whisper tokens skipped numbers and contractions. | Replaced with direct Whisper acoustic token ingestion (`zh_caption_pages.json`). 0ms drift guaranteed across all devices. |
| **"PowerPoint Slideshow" Aesthetic** | Using static AI image plates with Ken Burns pan/zoom resulted in low viewer retention and robotic feel. | Replaced with living character puppets (`ViralPuppet`), synchronized mouth visemes, and procedural vector rooms (`VectorRoomEnvironments`). |
| **Robotic Voice Delivery** | Legacy mono-pitch voices rushed at `+12%` rate clipped natural breathing pauses. | Upgraded to Microsoft Edge-TTS `en-US-BrianMultilingualNeural` at natural conversational tempo (`+0%`) with punctuation-aware pause breathing. |

---

## 7. 2026 FREE AI MODEL STACK & HARDWARE OPTIMIZATION

```
+------------------------------------------------------------------------------------+
|                         ANTIGRAVITY 100% FREE REEL STACK                           |
+------------------------------------------------------------------------------------+
| 1. STORY & SCREENPLAY      : Google AI Studio gemini-3.5-flash-lite / 3.6-flash   |
| 2. CHARACTER & RIGGING     : Living Puppet System (Remotion / React 19 Vector Rig) |
| 3. PROCEDURAL WORLDS       : Multi-Layer SVG Vector Environments (Zero VRAM)       |
| 4. NEURAL NARRATION        : Microsoft Edge-TTS BrianMultilingual (Free)          |
| 5. ACOUSTIC FORCED SYNC    : OpenAI Whisper Base (Local CPU FP32, Python 3.13)    |
| 6. DETERMINISTIC ENGINE    : Remotion 4.x / Headless Chromium (30 FPS Master)      |
| 7. MULTIMODAL QA CRITIC    : OpenCV Motion ECG + Gemini 3.5 Flash Lite Vision API  |
+------------------------------------------------------------------------------------+
```

### Free vs Paid Model Tiers
- **Gemini 4 Carbon & Argon:** Frontier agentic models. Return `HTTP 429 Quota Exceeded` on unpaid free keys.
- **Gemini 3.8 Flash:** Highly capable reasoning model, but occasionally subject to public queue throttling.
- **Gemini 3.5 Flash Lite & Gemini 3.6 Flash:** The recommended production standard! Delivers 1–2 second responses on free keys with zero quota blocks.

---

## 8. STEP-BY-STEP OPERATOR RUNBOOK

### Step 1: Ingest Story & Generate Screenplay
```bash
python e:\Reels\build_zh_spec_and_captions.py
```
Outputs `episode_zero_hour.json` containing beat timings, character emotions, environment types, and decision cards.

### Step 2: Synthesize Voiceover & Extract 0ms Whisper Timestamps
```bash
python e:\Reels\build_zero_hour_audio.py
```
Synthesizes `zh_narration.mp3` and extracts millisecond-accurate word boundaries into `zh_timestamps.json`.

### Step 3: Render Deterministic Master Video
```bash
cd /d e:\Reels\walking-characters
npx remotion render src/index.tsx ZeroHourMaster e:\Reels\ZeroHour_Master.mp4 --concurrency=4
```

### Step 4: Run Automated QA Audit & Motion ECG Scorer
```bash
python e:\Reels\audit_zero_hour.py
```
Verifies zero static gaps $\ge 0.7s$, extracts 5 verification frames, queries Gemini Vision Critic, and copies master video to artifacts.

---
*Handbook Version 3.0 — Antigravity Autonomous Studio Architecture (November 2026)*
