# RinoShek / Fern Studio — Complete Project Architecture & Handoff for Gemini Neon

> **Purpose of this document:** Provide Gemini Neon (`gemini-4-neon`) with a complete, accurate technical specification of the entire **RinoShek / Fern Studio** codebase—covering frontend, backend, data model, API contracts, UI/UX design system, recent bug fixes, and known architectural weaknesses—so Neon can diagnose remaining logical fallacies and advise on making the system production-grade, cohesive, and reliable end-to-end.

---

## 1. Product Overview & Core Concept

**RinoShek** (backed by the **Fern 3D Showrunner Studio** engine) is a serialized vertical-video (`9:16`, `1080x1920`, `30fps`) creation studio for **Instagram Reels (`IG`)** and **YouTube Shorts (`YT`)** channels.

### Core Capabilities
1. **Multi-Account / Multi-Channel Vault:** Manage multiple `IG` and `YT` creator handles, each with serialized multi-part video projects (`Series`).
2. **2-Pass AI Story Writer + Critic:** Generate Frame-0 hooks, story beats, speaker assignments, 3D sets, camera presets, mood grades, and interactive cliffhangers/twists/finales anchored in persistent Series Memory (`loreFacts`, `unresolvedThreads`, `locationsSeen`, `cast`).
3. **Interactive Storyboard & Live Remotion Preview:** Edit beats, narration, pauses, camera framing, expressions, and 3D/2D staging with real-time `@remotion/player` playback.
4. **Multi-Voice Audio Mastering:** Synthesize free (`Edge-TTS`) or pro (`gemini-2.5-flash-preview-tts`) multi-speaker voiceovers mixed with SFX and mastered to `-14.5 LUFS` / `-1.2 dBTP`.
5. **Beat Stills, Hook Clips & Full MP4 Rendering:** Export vertical `1080x1920` MP4s validated by `director/qa_auditor.py`.
6. **Video-to-Memory Recovery:** Upload or point to existing `.mp4` files to transcribe (`whisper-large-v3-turbo`) + analyze frames (`gemini-3-flash-preview`) and reconstruct Series Memory/episodes.

---

## 2. Repository Layout & Tech Stack

### Workspace Root
- `fern_studio/` — Python **FastAPI** backend (`uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765`).
- `studio/` — **React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Remotion + Three.js** frontend (`npm --prefix studio run dev` on `http://localhost:5173/`, builds to `studio/dist-dashboard/`).
- `viral_studio/` & `viral_director/` — Legacy/companion 2D illustrated motion graphics studio & audio/QA tools (`director/qa_auditor.py`).

### Backend Modules (`fern_studio/`)
| File | Responsibility |
| :--- | :--- |
| `fern_studio/server.py` | FastAPI app (`928` lines), CORS, static/HTML cache middleware, REST API endpoints, SSE event stream (`/api/events`), and SPA catch-all serving `studio/dist-dashboard/index.html`. |
| `fern_studio/vault.py` | Atomic JSON persistence (`fern_studio/data/vault.json`), `threading.RLock`, 30 rolling backups (`fern_studio/backups/`), global undo/redo stacks, account/series/cast CRUD, manifest compilation (`compile_manifest_from_beats`), and recovery merging. |
| `fern_studio/writer.py` | 2-Pass Writer + Critic (`generate_hooks_and_draft`), pitch direction generator, `normalize_beat`, `apply_beats_to_draft`, and narration-to-set inference. |
| `fern_studio/audio.py` | Multi-voice TTS synthesis (`Edge-TTS` / Gemini TTS), word-level timing alignment, SFX mixing, waveform peak generation, and EBU R128 loudness mastering. |
| `fern_studio/renderer.py` | Remotion / Three.js render orchestration (stills, hook clips, full MP4) and QA invocation. |
| `fern_studio/llm_client.py` | Multi-provider LLM & API key management (`.env` / `os.environ` / key testing). |
| `fern_studio/video_recovery.py` | Video-to-Memory reconstruction using `ffmpeg` frame extraction + Groq Whisper + Gemini Vision. |
| `fern_studio/jobs.py` | In-memory background job registry, progress tracking, cancellation, and SSE broadcast triggers. |
| `fern_studio/build_sfx_bank.py` | Procedural/bank SFX asset builder. |

### Frontend Modules (`studio/src/dashboard/`)
| File | Responsibility |
| :--- | :--- |
| `studio/vite.config.ts` | Vite 8 config (`root: "src/dashboard"`, `publicDir: "public"`, `outDir: "dist-dashboard"`, `@tailwindcss/vite`, `@` -> `src/dashboard`, proxy `/api/`, `/fern_assets/`, `/fonts/`, `/prev_climax/`, `/audio/`, `/exports/` -> `http://127.0.0.1:8765`). |
| `studio/tsconfig.json` | Strict TypeScript (`ES2020`, `react-jsx`, `"@/*": ["./src/dashboard/*"]`). |
| `studio/components.json` | shadcn configuration (`new-york` style, `rsc: false`, `css: src/dashboard/styles.css`). |
| `studio/src/dashboard/App.tsx` | Root shell (`1559` lines): auth state (`rinoshek_auth`), theme state (`fern_theme`), vault state + `localStorage` fallback/auto-sync, SSE subscription, `draftBeats` working memory + autosave/dirty guard, undo/redo, sidebar navigation, command palette, and modals. |
| `studio/src/dashboard/api.ts` | Typed `fetch` wrapper (`jsonReq`) for all `/api/...` routes. |
| `studio/src/dashboard/studioStore.ts` | External store for background jobs, toasts, and `/api/events` `EventSource` SSE connection. |
| `studio/src/dashboard/types.ts` | Shared TypeScript types (`VaultState`, `VaultAccount`, `VaultSeries`, `ActiveDraft`, `BeatSpec`, `EpisodeRecord`, `BackgroundTaskItem`, etc.). |
| `studio/src/dashboard/CreateEntityModal.tsx` | Modal to create a new IG/YT channel or new Project (with `plannedParts`, `storyFormat`, `defaultSet`, `defaultMood`, and offline `createInLocalVault` fallback). |
| `studio/src/dashboard/CommandPalette.tsx` | `Cmd/Ctrl+K` quick actions palette. |
| `studio/src/dashboard/CastAvatar.tsx` | Character avatar/mugshot renderer. |
| `studio/src/dashboard/pages/LandingPage.tsx` | Public pre-login & post-login landing page (minimal header + 2-column macOS ASCII cinema scene hero + `ShekRino` / `123456` login modal). |
| `studio/src/dashboard/pages/ProjectsPage.tsx` | Project Repository: filter/search IG & YT projects, open studio, delete project, mark status (`posted` / `not posted` / `in progress`). |
| `studio/src/dashboard/pages/HubPage.tsx` | Story Hub: view Parts cards (Part 1, Part 2, Add Part), pitch 3 story ideas, configure duration (`25s`/`35s`/`45s`/`55s`) and ending mode (`cliffhanger`/`twist`/`finale`), run Writer, start next part. |
| `studio/src/dashboard/pages/DirectorPage.tsx` | Storyboard & NLE timeline editor with live `@remotion/player` 3D stage (`studio/src/fern/`). |
| `studio/src/dashboard/pages/CastLabPage.tsx` | Cast & Sets editor + character mugshot generator. |
| `studio/src/dashboard/pages/RenderPage.tsx` | Publish & Export page: audio synthesis, MP4 render, download, mark posted. |
| `studio/src/dashboard/pages/VaultPage.tsx` | Story Bible, JSON Vault export/import, rolling backups, and Video Recovery UI. |
| `studio/src/dashboard/pages/SettingsPage.tsx` | API Keys management (`GEMINI_API_KEY`, `GROQ_API_KEY`, etc.) with live `/api/settings/test-key` verification. |
| `studio/src/dashboard/components/AsciiCinemaArt.tsx` | Active macOS-styled `84x28` procedural ASCII rooftop noir cinema scene (`RinoShek — scene_01.mov`). |
| `studio/src/dashboard/components/ui/` | Installed shadcn-compatible UI primitives (`ascii-effect.tsx`, `tilted-grid-hero.tsx`, `woven-light-hero.tsx`) currently available for reuse. |

---

## 3. Complete FastAPI API Surface (`fern_studio/server.py`)

### Settings & Keys
- `GET /api/settings/env` — Read masked key status.
- `PUT /api/settings/env` — Save API keys to `.env`.
- `POST /api/settings/test-key` — Live-test a provider key (e.g., `GEMINI_API_KEY`, `GROQ_API_KEY`).
- `GET /api/health` — Backend health check.

### Vault, Undo/Redo & Backups
- `GET /api/vault` — Load full `VaultState`.
- `POST /api/undo` / `POST /api/redo` — Step global undo/redo stack.
- `GET /api/vault/export` — Download JSON vault snapshot.
- `POST /api/vault/import?mode=replace|merge` — Replace or merge vault JSON.
- `GET /api/backups`, `POST /api/backups/create`, `POST /api/backups/restore` — Manage rolling backups.

### Accounts, Series & Cast
- `POST /api/accounts` — Create IG/YT channel + initial series.
- `POST /api/accounts/{account_id}/series` — Create a new project/series under an account.
- `DELETE /api/accounts/{account_id}/series/{series_id}` — Delete a project.
- `PATCH /api/accounts/{account_id}/series/{series_id}/memory` — Update `loreFacts`, `unresolvedThreads`, `viewerTopComment`, `plannedParts`, `storyFormat`, etc.
- `PUT /api/accounts/{account_id}/series/{series_id}/cast` — Upsert character definition.
- `DELETE /api/accounts/{account_id}/series/{series_id}/cast/{cast_id}` — Delete character.
- `POST /api/cast/mugshot` — Generate/save character mugshot PNG under `/fern_assets/mugshots/`.

### AI Writer, Drafts & Episodes
- `POST /api/accounts/{account_id}/series/{series_id}/pitch-directions` — Generate 3 story direction cards.
- `POST /api/accounts/{account_id}/series/{series_id}/writer` (and async `/tasks/writer`) — Run 2-Pass AI Writer + Critic.
- `PUT /api/accounts/{account_id}/series/{series_id}/draft` — Save edited beats, title, logline, hook variants, and recompile Remotion manifest.
- `POST /api/accounts/{account_id}/series/{series_id}/commit` — Commit `activeDraft` to archived `episodes`.
- `POST /api/accounts/{account_id}/series/{series_id}/episodes/{episode_id}/mark-posted` — Toggle posted status.
- `POST /api/accounts/{account_id}/series/{series_id}/episodes/{episode_id}/load-draft` — Reload an archived episode into `activeDraft`.
- `POST /api/accounts/{account_id}/series/{series_id}/next-episode` — Advance to next part.

### Audio, Video Recovery, Render & Jobs
- `POST /api/audio/preview-beat` — Synthesize single-beat TTS preview.
- `POST /api/accounts/{account_id}/series/{series_id}/audio` (and async `/tasks/audio`) — Synthesize & master full episode audio.
- `POST /api/accounts/{account_id}/series/{series_id}/recover/upload` & `/recover/local` (and `/tasks/recover/...`) — Video-to-Memory recovery.
- `POST /api/accounts/{account_id}/series/{series_id}/render` — Enqueue MP4/still render job.
- `GET /api/render/status/{job_id}`, `GET /api/render/jobs` — Poll render status.
- `GET /api/jobs`, `GET /api/jobs/{job_id}`, `POST /api/jobs/{job_id}/cancel` — Background task management.
- `GET /api/events` — `StreamingResponse` (`text/event-stream`) pushing real-time job & vault change events.
- `GET /{full_path:path}` — SPA catch-all serving `studio/dist-dashboard/index.html`.

---

## 4. End-to-End User Workflow & Auth Flow

1. **Unauthenticated Landing Page (`LandingPage.tsx`):**
   - Header shows only `[R] RinoShek` (left) and Theme Toggle + `Login` button (right). All product nav links (`Studio`, `Keys`, etc.) are hidden until login.
   - 2-column hero: Editorial serif/mono copy on the left (`"From an idea / to a moving picture."`), macOS-styled `84x28` ASCII rooftop cinema scene (`AsciiCinemaArt.tsx`) on the right.
   - Clicking `Login` opens the modal accepting `ShekRino` / `123456`, setting `localStorage.setItem("rinoshek_auth", "1")`.
2. **Authenticated Home & Projects (`ProjectsPage.tsx`):**
   - Header exposes `Studio`, `Keys`, `Logout` (no `Projects` button in the navbar because `Projects ->` and `+ New Project` live directly on the home hero).
   - Users can create a new `IG` or `YT` project (`CreateEntityModal.tsx`), open existing projects, delete projects, or track status.
   - If the FastAPI backend is unreachable (e.g., static Vercel preview), `App.tsx` falls back to `rinoshek_vault_local` in `localStorage` (or `/demo_vault.json`), and `CreateEntityModal` writes locally. When the backend reconnects, `refreshVault()` auto-merges local projects into the backend via `POST /api/vault/import?mode=merge`.
3. **Production Loop (`HubPage` -> `DirectorPage` -> `CastLabPage` -> `RenderPage`):**
   - **Hub:** Review Story Parts, pitch 3 directions, write Part N via 2-Pass Writer, or start Part N+1.
   - **Director:** Edit beats, narration, pauses, sets, cameras, and expressions while previewing in `@remotion/player`.
   - **Audio & Render:** Generate multi-voice audio, render `1080x1920` MP4, download individual videos, mark posted, and continue next part.

---

## 5. Design System & Styling (`studio/src/dashboard/styles.css`)

- **Typography:** `Instrument Serif` (editorial display), `IBM Plex Mono` (monospace UI/badges/ASCII), `Plus Jakarta Sans` (body copy).
- **Light Mode (`[data-theme="light"]`):** Warm beige canvas (`#f4efe6`), surface `#ece5d8`, elevated `#fbf8f1`, black primary ink (`#111111`), dark grey secondary (`#3f3f46` / `#52525b`), black/charcoal accents (`#18181b`) — zero blue accents.
- **Dark Mode (`[data-theme="dark"]`):** Near-pure black (`#070709`), white primary ink (`#ffffff`), monochrome grey borders and ASCII matrix (`#e4e4e7`).
- **Zero-Flash Theme:** Inline `<script>` in `studio/src/dashboard/index.html` sets `data-theme` on `<html>` before React mounts, reading `fern_theme` from `localStorage` or `prefers-color-scheme`.

---

## 6. Fixes Already Applied (Do Not Re-Break)

1. **Vite Dev Proxy Prefix Bug (`studio/vite.config.ts`):** Changed `"/api"` to `"/api/"` (and trailing slashes on `/fern_assets/`, `/fonts/`, etc.) so Vite does not proxy local TypeScript module `GET /api.ts` to `127.0.0.1:8765`.
2. **Local-to-Backend Auto-Sync & Merge (`App.tsx` + `vault.py`):**
   - `App.tsx` `refreshVault()` uses `isSyncingLocalRef` dual mutex checks to merge `rinoshek_vault_local` via `api.importVault(parsed, "merge")` without race conditions, removing `rinoshek_vault_local` only after merge succeeds, and guarding `setVault` with `vaultRevision` monotonicity.
   - `vault.py` `import_vault_bundle(..., mode="merge")` merges missing series into matching existing `account_id`s instead of duplicating accounts.
3. **Narration-Set Overwrite & Stale Waveforms (`writer.py`):**
   - `normalize_beat(..., respect_explicit_set=True)` preserves user-selected 3D sets in `apply_beats_to_draft`.
   - `apply_beats_to_draft` compares `(narration, voice, speakerCastId, pauseAfterMs)` and clears `waveformPeaks`, `audioMixFile`, and `audioMixSig` when any audio input changes.
4. **Cache Headers & SSE Safety (`server.py`):**
   - `_static_cache_headers` returns early for `/api/` and `text/event-stream`.
   - `/fern_assets/mugshots/` uses `no-cache, must-revalidate` instead of `immutable`.
   - `text/html` routes use `no-cache, no-store, must-revalidate`.
5. **Unsaved Draft Protection (`App.tsx`):** Added `beforeunload` warning when `dirtyRef.current` is true, while allowing background SSE `vault` updates to refresh job/episode state without overwriting in-progress `draftBeats`.

---

## 7. Known Gaps & Open Architectural Questions for Gemini Neon

Please review the full system above and advise on concrete fixes/upgrades for:

1. **Client-Side Auth vs. Real Backend Security:**
   - Currently `LandingPage.tsx` checks `ShekRino` / `123456` in React state and stores `rinoshek_auth = "1"` in `localStorage`. All `/api/*` endpoints in `fern_studio/server.py` are unauthenticated. How should we add lightweight token/session auth (compatible with local single-user mode and cloud deployment) without breaking SSE (`EventSource` doesn't send custom `Authorization` headers natively)?
2. **Vercel Static Deployment vs. Python Backend Split:**
   - `vercel.json` / `studio/dist-dashboard` serves only the static frontend on Vercel, while `fern_studio` (FastAPI + FFmpeg + Remotion + TTS) requires a stateful Python/Node runtime. When deployed to Vercel alone, `api.ts` requests fail and the app silently drops into `staticPreviewMode`, where AI Writer / Pitch / Render cannot run. How should we architect the deployment & UX (e.g., explicit "Offline Preview Banner" + disabled AI actions with clear backend URL config, or Fly.io/Railway backend + Vercel frontend with CORS & auth)?
3. **Global Undo/Redo Scope (`vault.py`):**
   - `_UNDO_STACK` and `_REDO_STACK` in `vault.py` are global module-level lists persisted in `HISTORY_PATH`. If a user switches projects/accounts and hits Undo (`Ctrl+Z`), it can undo a mutation in a different project. Should undo/redo be scoped per `series_id` or `(account_id, series_id)`, and how should `undoDepth` / `redoDepth` be exposed in `VaultState`?
4. **Draft Re-Initialization Keying (`App.tsx`):**
   - `useEffect` around line 556 syncs `draftBeats`, `draftTitle`, `draftLogline` from `activeSeries.activeDraft` whenever `activeSeries` changes and `!dirtyRef.current`. Keying this explicitly on `activeSeries?.id` + `activeSeries?.activeDraft?.episodeId` + `vaultRevision` (when not dirty) vs. object identity would avoid subtle stale-closure or unnecessary reset edge cases.
5. **`merge_recovery_into_series` Draft Overwrite (`vault.py` line 1574):**
   - If `load_beats_as_draft` is `True`, `merge_recovery_into_series` replaces `ser["activeDraft"]` even if the user already has unsaved/in-progress beats in `activeDraft`. How should we guard or confirm before overwriting `activeDraft`?
6. **Frontend State & Component Consolidation:**
   - `App.tsx` is `1559` lines holding routing, vault state, working draft state, autosave, command palette, and modals. What is the cleanest incremental refactor (e.g., custom hooks `useVaultSync`, `useDraftEditor`, `useNavigationGuard`) without breaking existing props/contracts?
   - `studio/src/dashboard/components/ui/` also contains `ascii-effect.tsx`, `tilted-grid-hero.tsx`, and `woven-light-hero.tsx` (currently unused by `LandingPage.tsx`, which uses `AsciiCinemaArt.tsx`). Should unused experimental components be removed or wired into a Showcase/Cast preview?
7. **Error Handling & Retry Resilience (`api.ts` + `studioStore.ts`):**
   - `api.ts` does not distinguish `502 Bad Gateway` (backend offline) from `4xx` validation errors or `429` LLM rate limits, and `EventSource` in `studioStore.ts` reconnects blindly without backoff or connection-status UI indicator. What unified error/status pattern would make debugging and daily use effortless?
8. **Storage Scalability (`vault.json`):**
   - Every mutation rewrites the entire `vault.json` and creates rolling backups. As episodes, manifests, and `waveformPeaks` arrays grow, `GET /api/vault` payloads get large. What is the lowest-friction path to keep `vault.json` fast (e.g., splitting heavy `manifest` / `waveformPeaks` / `episodes` blobs per series or migrating to SQLite)?

---

## 8. Suggested Prompt When Sharing This File with Gemini Neon

> *"Read `NEON_PROJECT_HANDOFF.md`. Act as a principal full-stack architect. Audit the entire frontend + backend architecture above for any remaining logical fallacies, state synchronization bugs, security holes, UX dead ends, or scalability bottlenecks. Give me: (1) a prioritized list of fixes with exact file/endpoint/state-flow changes, (2) a cleaner decoupled architecture for `App.tsx` + `vault.py` + `server.py`, and (3) a concrete step-by-step roadmap to make RinoShek production-ready."*
