# Viral Reels Studio — Antigravity Workspace Rules (`e:\Reels`)

This workspace integrates a **Dual-Engine AI Video Studio** (`viral_studio/` 2D illustrated motion graphics + `studio/` 3D Three.js character animation), **Antigravity Plugins & Native Subagents**, and **open-source GitHub motion packs** (`vendor_repos/`).

## 1. Visual Craft & Asset Rule (Never Revert to Stiff Boxes)
- **Hero Characters & Moody Worlds:** Never draw characters or atmospheric interiors out of stiff flat SVG rectangles/triangles when illustrated art plates (`public/art_v3/` or newly generated assets) exist.
- **Asset Pipeline Priority:**
  1. Generate bespoke 9:16 plates (`bg_*`) and pure `#FFFFFF` cutout characters/props (`char_*`) via Antigravity's native **`image-generator`** subagent -> strip exterior white cleanly via `viral_studio/scripts/extract_sprites.mjs` (BFS flood-fill preserving eye whites, teeth, and specular glow).
  2. Use **`kling-ai_kling-ai` MCP** (`kling-image-v4_0`, `gemini-3.1-flash-image`, `kling-video-v4_0`, `kling-video-v4_0_flash`, `omni_ref_video`, `motion_control`, `element_*`, `file_upload`) for animated `9:16` B-roll clips (`backdropVideo`), multi-ref character consistency (`Elements` `<<<id>>>`), and motion-controlled character shots. **Always** call `who_am_i` + `query_membership_and_credits` with a UUIDv7 `taskTraceId` and obtain explicit user approval of model/duration/resolution before any paid generation.
  3. Use **`canva_canva` MCP** (`remove-background`, `separate-image-layers`, `create-design`, `resize-design`) for layered cutouts and multi-platform Reel covers / YouTube Shorts thumbnails / X promos.
  4. Use **`figma_figma` MCP** (`use_figma`, `upload_assets`, `download_assets`, `generate_vector_illustration`, `export_video`) for editable vector props, UI frames, and team review artboards.
  5. Use **`invideo`** plugin (`invideo` CLI / `remotion-to-invideo`) when finishing cuts, adding ElevenLabs voice/SFX/music, or Seedance 2.5 AI video B-roll.
- **Keep Typographic Cards Minimal & Contrast-Locked:** Strictly **1–4 words** per cream stat/email/speech/fork card so visuals never compete with voice captions. Alternate dark atmospheric scenes with crisp warm `#F3EFE4` cream editorial breaks and phone UI beats every 2.5–4.5s.

## 2. Universal 9:16 Safe Zones (`1080x1920`, `30fps`)
- Keep core text, faces, and focal props inside the **`900x1400` center band**:
  - **Top HUD clearance:** Keep top `120px` clear (`top >= 124px`).
  - **Bottom UI clearance:** Keep critical HUD badges & fork buttons clear of platform chrome; place kinetic word-highlighted captions cleanly above bottom deadzone (`bottom >= 285px`) or in lower-center safe band.
  - **Right rail clearance:** Avoid placing small text/icons tight against the far-right edge (`x >= 960px`).
- **Frame 0 Hook Rule:** Strongest visual and hook headline must be immediately legible on Frame 0 (no fading up from black).

## 3. Motion, Transitions & Audio-Sync Standards
- **Frame-Driven Determinism:** Drive every reveal, camera push (`@remotion/noise` micro-drift + word-punch scale), SVG path draw (`@remotion/paths`), and scene transition (`@remotion/transitions`) solely from `useCurrentFrame()`. Never use CSS timers or `Math.random()`.
- **Multi-Voice Neural Acting:** Use `viral_director/audio_engine.py` speaker casting (`Charon`, `Fenrir`, `Aoede`, `Orus`) via `gemini-2.5-flash-preview-tts` so dialogue lines (`Sam`, `Mia`, `System`) speak in distinct voices, locked to Groq Whisper word timestamps.
- **Sound Lead & Loudness:** Lead visual transitions/stamps by **2 frames (`~66ms`)** with crisp tactile SFX in `viral_director/sound_master.py` and master to **`-14.5 LUFS` / `-1.2 dBTP`**.

## 4. Mandatory Visual & Technical QA Gate Before Final Response
Every render change MUST pass:
1. `npx tsc --noEmit` in `viral_studio/`
2. Stills inspection across hook, mid, split/UI, and climax frames (read the rendered `.jpg` contact sheet directly with `read_file`!).
3. `director/qa_auditor.py` checks (`0` black frames, `0` blown white frames, `<= 0.5s` frozen plateau, EBU R128 LUFS check) on the encoded `.mp4`.

## 5. GitHub Motion Reference Libraries (`vendor_repos/`)
Consult before authoring custom compositions:
- `vendor_repos/tiktok-video-skills` (`short-form-video`, `caption-animation`, `countdown-video`)
- `vendor_repos/kinetic-typography-skills` (mask-up `easeOutExpo` reveals)
- `vendor_repos/text-message-video-skills` (`<Typing />` 3-dot indicator, read receipts, tapbacks)
- `vendor_repos/motion-design-skills` (`animation-principles`)
- `vendor_repos/hyperframes` (`motion-doctrine`, Vector Law)
- `vendor_repos/claude-3d-animated-shorts` (3D Kenney props, ink shader, DoF, bloom)
- `vendor_repos/remotion-templates` (1,000+ curated Remotion component patterns)

## 6. Fern 3D Showrunner Studio & Multi-Account Dashboard (`fern_studio/`)
- **Launch UI (`http://127.0.0.1:8765`):** Run `e:\Reels\start_fern_studio.bat` (or `e:\Reels\.venv\Scripts\python.exe -m uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765`).
- **Multi-Account Series Bible (`fern_studio/vault.py`):** Stores multiple `YT` and `IG` channels in atomic `fern_studio/data/vault.json` with 30 rolling timestamped snapshots in `fern_studio/backups/` plus 1-click JSON export/import.
- **Zero-Drift 3D Stage Engine (`studio/src/fern/`):** Renders articulated 2-joint clay mannequin rigs (`rig.ts`) across 6 procedural/GLB sets (`sets.ts`: `subway_corridor`, `isometric_cutaway`, `office_control`, `alley_street`, `interrogation_dossier`, `city_block_map`) using permanent PBR textures & CC0 Kenney `.glb` props in `studio/public/fern_assets/`.
- **2-Pass Writer + Critic (`fern_studio/writer.py`) & Video-to-Memory (`fern_studio/video_recovery.py`):** Generates 3 Frame-0 hooks + Critic-refined beats anchored in `loreFacts`/`unresolvedThreads`, or reconstructs Series Memory from uploaded/local `.mp4` files via Groq `whisper-large-v3-turbo` + `ffmpeg` + Gemini Vision (`gemini-3-flash-preview`).
- **Live `@remotion/player` + Cost-Gated Export (`studio/src/dashboard/` + `fern_studio/renderer.py`):** Preview instantly in browser, synthesize multi-voice Free `Edge-TTS` / Pro `gemini-2.5-flash-preview-tts` mixed to `-14.5 LUFS` (`fern_studio/audio.py`), and render Beat Stills, 6s Hook Clips, or Full `1080x1920` MP4s validated by `director/qa_auditor.py`.
