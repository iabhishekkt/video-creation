# RinoShek / Fern Studio — Updated Project Architecture & Handoff for Gemini Neon

> **Purpose of this document:** Give Gemini Neon (`gemini-4-neon`) a complete, up-to-date technical picture of **RinoShek / Fern Studio** as of commit `d28d5ed` on `main` (`006c4e5` on `feat/apple-ui-and-workflow`). It documents the exact repository structure, recent architectural upgrades (3-pane Studio, domain-isolated visual generation, live 2.5D walking/action character animation, multi-speaker + score-mixed audio, zero-base64 vaults, in-browser video download), and the remaining high-leverage improvements for Neon to advise on.

---

## 1. Product Overview & Runtime Modes

**RinoShek** (powered by **Fern Studio**) is a serialized vertical-video (`9:16`, `1080x1920`, `30fps`) creation platform for **Instagram Reels (`IG`)** and **YouTube Shorts (`YT`)**.

### Two Live Runtime Modes
1. **Vercel Cloud Mode (`studio/vercel.json` + `studio/api/index.mjs`):**
   - Static React 19 + Vite 8 + Remotion 4 SPA built to `studio/dist-dashboard`.
   - Zero-dependency Node 20 serverless API (`/api/*`) handling cookie auth, optional Neon/Supabase Postgres (`db.mjs`), optional Cloudflare R2 / `/tmp` media storage (`mediaStore.mjs`), 4-direction Pitch, 4-stage Showrunner Writer + Art Director, Cast Generation/Refinement/Approval (`story_art.mjs`), Shot-Grouped Scene Generation, **Multi-Speaker Gemini Cloud TTS + Procedural Cinema Score/SFX Mixer + Groq Whisper Alignment**, and **Direct In-Browser Video Export** (`browserVideoExporter.ts` using offscreen Canvas + `AudioContext` + `MediaRecorder` → `.mp4`/`.webm` download to laptop).
2. **Local / Docker Full-Render Mode (`fern_studio/server.py` + `fern_studio/Dockerfile`):**
   - Python **FastAPI** on `http://127.0.0.1:8765` (also linkable to Vercel via **API Keys → Remote Full-Render Server URL**).
   - Provides unlimited free `Edge-TTS`, local FFmpeg `-14.5 LUFS` mastering, full `1080x1920` Remotion MP4 rendering (`renderer.py`), `qa_auditor.py` frame/LUFS gates, Video-to-Memory MP4 recovery, and scoped Google Drive sync (`RinoShek_Project`).

---

## 2. Current Repository Structure (Cleaned Single Codebase)

Legacy `viral_studio/` and `viral_director/` directories have been **removed**; everything runs out of `studio/` and `fern_studio/`.

### Backend Modules (`studio/api/` + `fern_studio/`)
| File | Responsibility |
| :--- | :--- |
| `studio/api/index.mjs` | Vercel Node 20 serverless API: `/api/health`, HMAC `HttpOnly` cookie auth, vault CRUD, 4-stage Writer + Art Direction pass, Beat AI (`punch_up`, `extend`), Cast `generate` / `refine` / `approve` / `delete`, Shot-Grouped `/generate-scenes` with `HTTP_429` paced fallback, Multi-Speaker Gemini 3.8 `interactions` TTS + Groq Whisper word alignment + `mixScoreAndSfxIntoPcm` ambient score/SFX mixer. |
| `studio/api/db.mjs` | Optional Postgres persistence (`POSTGRES_URL` / `DATABASE_URL`) storing workspaces, series, episodes, render queue jobs, and per-series undo/redo history. |
| `studio/api/mediaStore.mjs` | Media object abstraction supporting Cloudflare R2 (`R2_*` env vars) or ephemeral `/tmp/rinoshek_media` with `/api/media/...` serving. |
| `studio/api/story_art.mjs` | Domain-isolated (`biblical`, `vedic`, `scifi`, `noir`) portrait & `9:16` keyframe SVG synthesizer + `regenCount` variation engine used when Gemini Image returns `429` or no key is set. |
| `api/index.mjs` | Root re-export (`../studio/api/index.mjs`) supporting Vercel Root Directory `.` or `studio`. |
| `fern_studio/server.py` | Local FastAPI app (`127.0.0.1:8765`), SSE `/api/events`, auth, Drive sync, writer, cast/scene generation with `story_art.py` fallback, audio, render, and recovery routes. |
| `fern_studio/story_art.py` | Python mirror of domain-isolated character/scene SVG fallback synthesis for Local Mode. |
| `fern_studio/vault.py` | Atomic `vault.json` store, `threading.RLock`, per-series Undo/Redo, optimistic `409 Conflict` locking, `stripLargeDataUris`, `renderSig` tracking, and manifest compilation. |
| `fern_studio/writer.py` | Strict JSON Pitch + 4-Stage Showrunner Writer + Retention Critic + pacing split (`<=16` words/beat) + Art Director (`worldStyleBible` + `castBlueprints`). |
| `fern_studio/audio.py` | Multi-voice TTS (`Edge-TTS` / Gemini 3.8 `interactions` / `2.5` fallback), Whisper/boundary word alignment, ambient bed + SFX mixing, and `-14.5 LUFS` FFmpeg mastering. |
| `fern_studio/renderer.py` | Remotion 1080x1920 MP4 / hook / stills export + `qa_auditor.py` verification + Drive mirroring. |
| `fern_studio/storage.py` | Scoped Google Drive sync (`RINOSHEK_DRIVE_FOLDER_ID=1O-fPEapYTX4B7ZrTXv9NvzvBYhMBN94f` inside `RinoShek_Project`). |
| `fern_studio/qa_auditor.py` | Black/white frame, freeze plateau, and EBU R128 loudness checker. |
| `fern_studio/video_recovery.py` | Uploaded MP4 → Series Memory reconstruction with `409 DraftOccupiedError` protection. |

### Frontend Modules (`studio/src/`)
| File | Responsibility |
| :--- | :--- |
| `studio/src/dashboard/App.tsx` | Root shell + state wiring, `stripLargeDataUris` safety before `localStorage` mirroring, IndexedDB `mediaCache.ts` hydration for WAV/scene/cast URLs, per-series Undo/Redo, and `409 Conflict` handling. |
| `studio/src/dashboard/hooks/useAuth.ts` | Extracted auth state hook (cookie check, login/logout callbacks). |
| `studio/src/dashboard/hooks/useNavigation.ts` | Extracted typed macOS-style navigation stack (`historyStack`, `goBack`, `Alt+←` / `Cmd+[` with dirty-draft auto-save). |
| `studio/src/dashboard/hooks/useStudioShortcuts.ts` | Keyboard shortcuts (`Cmd/Ctrl+K`, `S`, `Z`, `Y`, `Back`). |
| `studio/src/dashboard/api.ts` | Typed `ApiError` client (`HTML`/502/409/429 detection), `seriesContext` hydration, cast/scene/audio endpoints, and optional Remote Render Server proxying. |
| `studio/src/dashboard/studioStore.ts` | `/api/health` mode probing (`serverless` vs `full`), SSE exponential backoff, toast queue, and background job tracking. |
| `studio/src/dashboard/components/CastingApprovalPane.tsx` | Left Studio column: square character portraits, editable `iconicMarkers` trait chips, natural-language prompt refine box, `Refine` / `Gen` / `Regen` / `Approve (Lock)` / Delete actions, collapsible `Art Direction & World Bible`, and `Generate All Story Scenes`. |
| `studio/src/dashboard/components/AsciiCinemaArt.tsx` | Editorial macOS ASCII artwork on `LandingPage.tsx`. |
| `studio/src/dashboard/pages/DirectorPage.tsx` | **3-Pane Studio** (`CastingApprovalPane` \| Center `@remotion/player` + dialogue-preview Filmstrip \| Right `[Inspector · B01 | All Dialogues (N)]` + `Download Video` & `Sync Audio`). |
| `studio/src/dashboard/utils/browserVideoExporter.ts` | Client-side 9:16 Canvas + `AudioContext` + `MediaRecorder` video exporter enabling 1-click `.mp4`/`.webm` downloads straight to laptop in Cloud Mode. |
| `studio/src/fern/storyArt.ts` | Domain-isolated character/environment visual inference (`biblical`, `vedic`, `scifi`, `noir`) + portrait/keyframe SVG generators. |
| `studio/src/fern/AnimatedStoryScene.tsx` | Frame-driven 2.5D animated movie stage: full-body articulated walking legs, robe sway, kneeling, raised staff/hand gestures, audio-synced 4-state mouth visemes, blinking, 6 story worlds (`sea_galilee`, `biblical_city`, `desert_sinai`, `vedic_kurukshetra`, `scifi_cosmos`, `noir_city`), parallax clouds/sunbeams, and floating embers/rain particles. |
| `studio/src/fern/StageRouter.tsx` | Routes beats across `ai_scene` (`AnimatedStoryScene` for vector/pending scenes OR raster `<Img>` + `AnimatedAtmosphereOverlay` for paid Gemini PNGs), `phone_ui`, `kinetic_stamp`, `choice_split`, and `legacy_2d`. |
| `studio/src/fern/HudOverlay.tsx` | Animated `PART` pill, top HUD stat mutation counters (`TIME: DAWN`, `MORAL WEIGHT`), and safe-zone word-highlighted captions (`bottom: 268`). |
| `studio/src/fern/FernMasterScene.tsx` | Root Remotion composition feeding `isWordSpokenNow` + `speechAmp` audio envelopes into `StageRouter` & `HudOverlay`. |
| `studio/src/fern/types.ts` | Shared types (`WorldStyleBible`, `FernCharacterDef`, `VisualMode`, `CameraMotion`, `FernShotSpec`, `FernEpisodeManifest`). |

---

## 3. Recent Architectural Upgrades Completed

1. **Art Direction → Character Approval → Story-Moulded Scenes Pipeline:**
   - Scripts generate `worldStyleBible` + `castBlueprints` (`physicalTraits`, `signatureAttire`, `iconicMarkers`, `approvalStatus`), gating `POST .../generate-scenes` on character approval (`400 CAST_NOT_APPROVED`).
2. **Cultural Domain Isolation (Fixed Cross-Story Leakage):**
   - Split visual inference strictly into `biblical` (Levantine skin, wavy brown hair, beard, linen tunic + cloak, wooden staff, soft halo, Sea of Galilee/Jerusalem/Sinai worlds), `vedic` (cloud-blue/bronze skin, peacock feather crown, flute, Gandiva bow, Kurukshetra chariot), `scifi`, and `noir`. Removed Hindu prompt examples from `tasks/writer`.
3. **Zero `HTTP_429` Dead-Ends & Working `Regen` / `Refine`:**
   - Image requests run sequentially with transient `429` retry; on free-tier `429`/`0`-RPM exhaustion, endpoints fall back seamlessly to `story_art` vector portraits/keyframes with incrementing `regenCount` seeds so every `Regen` visibly updates pose, lighting, and framing.
4. **Live 2.5D Walking, Talking & Action Movie Engine (`AnimatedStoryScene.tsx`):**
   - Replaced frozen static images with frame-driven articulated characters (walking leg strides, horizontal path traversal, kneeling, hand/staff raising, eye blinks, 4-state mouth lip-sync tied to `speechAmp`) inside 6 animated worlds with turning chariot wheels, rocking boats, lightning, drifting clouds, and embers/rain.
5. **Restored Multi-Speaker Audio & Cinema Score/SFX Mixing:**
   - `synthEpisodeMultiSpeakerPcm` uses Gemini 3.8 `interactions` multi-speaker turns + `speech_metadata.style` (never reading stage directions aloud), aligns timing on raw voice via Groq Whisper, and mixes a mood-tuned ambient score drone (ducked beneath speech) + `66ms` pre-lapped transition SFX hits in pure JS (`mixScoreAndSfxIntoPcm`).
6. **Direct Laptop Video Download in Cloud Mode (`browserVideoExporter.ts`) + Dialogue Visibility:**
   - Filmstrip cards now display beat dialogues inline, paired with an `All Dialogues (N)` tab in the Inspector. Clicking `Download Video` on Vercel exports & downloads a synced `.mp4`/`.webm` video straight to Downloads.
7. **Zero-Base64 Vault Hygiene & Legacy Cleanup:**
   - Deleted legacy `viral_studio/` and `viral_director/`. Large WAV/image blobs are stripped from `vault.json` and `localStorage` and cached via IndexedDB (`mediaCache.ts`) or R2.

---

## 4. Open Engineering Questions for Gemini Neon

1. **Higher-Fidelity Animated Export Parity (`browserVideoExporter.ts` vs Remotion Lambda / Worker):**
   - Right now `browserVideoExporter.ts` draws a fast real-time `720x1280` Canvas 2D approximation of `AnimatedStoryScene` + `AudioContext` + `MediaRecorder` in Cloud Mode, while Local Mode (`renderer.py`) renders full Chromium Remotion (`1080x1920`). Should we snapshot-render the exact `<AnimatedStoryScene />` SVG per frame into an offscreen Canvas + WebCodecs `VideoEncoder` / `mp4-muxer` (faster-than-realtime 1080p MP4 with zero real-time wait and 100% pixel parity with `<Player>`), OR deploy `fern_studio/Dockerfile` to Railway/Fly as the async render worker?
2. **Production Activation of Shared Postgres + R2 (`db.mjs` & `mediaStore.mjs`):**
   - `db.mjs` (Postgres) and `mediaStore.mjs` (R2) are coded and ready, but still fall back to `/tmp` + IndexedDB until `POSTGRES_URL` and `R2_*` env vars are provisioned on Vercel. What clean schema migrations, row-level locking, and R2 signed-upload flows do we need so two editors (`ShekRino` + friend) never lose media URLs or collide?
3. **LLM Keyless / Quota-Resilient Story Variety & Multi-Provider Image Pipeline:**
   - On Google AI Studio free keys (`0/0` image quota), both writer and image models frequently throttle. Recommend the cleanest free/low-cost fallback routing across Groq/OpenRouter/HuggingFace Inference/Pollinations so raster keyframes + 4-stage scripts scale smoothly for non-technical creators.
4. **Richer 2D Character Choreography & Camera Language:**
   - How should `writer.py` / `index.mjs` emit structured beat choreography metadata (`action: walk | kneel | gesture | point | hug | fight`, `cameraMove`, `shotScale`, `environmentState`) cleanly into `BeatSpec` so `AnimatedStoryScene` and Remotion `StageRouter` perform multi-actor blocking, props interactions, and continuous scene transitions like a true animated film?

---

## 5. Suggested Prompt When Sharing This File with Gemini Neon

> *"Read `NEON_PROJECT_HANDOFF.md`. Act as a principal graphics & full-stack systems architect. Audit our updated studio (`studio/src/fern/AnimatedStoryScene.tsx`, `browserVideoExporter.ts`, `storyArt.ts`, `studio/api/index.mjs`, `fern_studio/`). Give us concrete recommendations and code-level specs for: (1) replacing real-time `MediaRecorder` with fast WebCodecs/WebM-or-MP4 pixel-exact SVG frame encoding OR a clean Fly/Railway worker, (2) provisioning Neon Postgres + Cloudflare R2 with `db.mjs`/`mediaStore.mjs` cleanly for 2 collaborators, and (3) extending the Writer JSON schema with structured per-beat `choreography` actions (`walk`, `kneel`, `propUse`, `twoShotBlocking`) so every beat plays like a cohesive animated movie."*
