# RinoShek / Fern Studio — Complete Project Architecture & Handoff for Gemini Neon

> **Purpose of this document:** Provide Gemini Neon (`gemini-4-neon`) with a complete, accurate technical specification of the **current RinoShek / Fern Studio** codebase—covering both the **Vercel Cloud Serverless mode** (`studio/api/index.mjs`) and the **Local Full-Render FastAPI engine** (`fern_studio/server.py`), data models, API contracts, auth, Google Drive sync, AI story/TTS pipelines, recently completed fixes, and remaining architectural bottlenecks—so Neon can advise on the cleanest next steps to make multi-user cloud collaboration and MP4 rendering production-grade.

---

## 1. Product Overview & Dual Deployment Modes

**RinoShek** (backed by the **Fern 3D Showrunner Studio** engine) is a serialized vertical-video (`9:16`, `1080x1920`, `30fps`) production studio for **Instagram Reels (`IG`)** and **YouTube Shorts (`YT`)** channels.

### Two Live Runtime Modes
1. **Vercel Cloud Mode (`studio/vercel.json` + `studio/api/index.mjs`):**
   - Deployed from `main` with Vercel Root Directory set to `studio` (and mirrored at repo root `api/index.mjs` + `vercel.json`).
   - Runs Auth, Projects/Series CRUD, 4-Direction Pitch, 4-Stage Story Writer, Beat AI (`punch_up`, `extend`), Storyboard editing, live `@remotion/player` 9:16 preview, API key testing, and **Single-Call Gemini Cloud Neural TTS** (`gemini-3.8-flash-lite-tts` → `gemini-3.8-flash-tts` → `gemini-2.5-flash-preview-tts` encoded to pure-JS WAV + 140 waveform peaks).
   - Optionally proxies to a user-configured **Remote Full-Render Server URL** (e.g., `start_fern_studio.bat` via Cloudflare Tunnel) in **API Keys → Storage & Render Bridge**.
2. **Local / Docker Full-Render Mode (`fern_studio/server.py` + `fern_studio/Dockerfile`):**
   - Runs Python **FastAPI** on `http://127.0.0.1:8765` with `Edge-TTS` ($0 unlimited), Whisper alignment, `ffmpeg` `-14.5 LUFS` audio mastering, `1080x1920` Remotion MP4 rendering, `qa_auditor.py` checks, Video-to-Memory MP4 recovery, and scoped Google Drive sync (`RinoShek_Project`).

---

## 2. Repository Layout & Tech Stack

### Backend Modules (`fern_studio/` + `studio/api/`)
| File | Responsibility |
| :--- | :--- |
| `studio/api/index.mjs` | Zero-dependency Node 20 Vercel serverless API covering `/api/health`, stateless HMAC `HttpOnly` cookie auth, vault CRUD (Upstash Redis or `/tmp` + `seriesContext` client hydration), 4-direction Pitch, inline Writer + Beat AI, single-call Gemini TTS WAV synthesis, and key verification. |
| `api/index.mjs` | Root re-export (`../studio/api/index.mjs`) so Vercel deployments work whether Root Directory is `.` or `studio`. |
| `fern_studio/server.py` | Full FastAPI app (`127.0.0.1:8765`), CORS (`*.vercel.app` regex + localhost), static/HTML cache headers, SSE `/api/events`, auth, storage sync, writer/audio/render/recovery routes, and SPA fallback. |
| `fern_studio/auth.py` | PBKDF2-SHA256 user auth + `HttpOnly` `SameSite=Lax` HMAC-signed cookie sessions (`AUTH_REQUIRED` toggle) + collaborator management. |
| `fern_studio/vault.py` | Atomic JSON persistence (`fern_studio/data/vault.json`), `threading.RLock`, per-series undo/redo stacks (`_SERIES_UNDO` / `_SERIES_REDO`), optimistic version conflict checking (`DraftConflictError` → `409`), `DraftOccupiedError`, manifest compilation (`compile_manifest_from_beats`), and Drive mirror hooks. |
| `fern_studio/storage.py` | Scoped Google Drive sync (`RINOSHEK_DRIVE_DIR` or `RINOSHEK_DRIVE_FOLDER_ID=1O-fPEapYTX4B7ZrTXv9NvzvBYhMBN94f` via `gdrive` CLI) syncing `vault.json` and rendered `.mp4` exports strictly inside `RinoShek_Project`. |
| `fern_studio/writer.py` | Strict OpenAPI `PITCH_DIRECTIONS_SCHEMA` (4 directions), `_split_overlong_beats` pacing validator (`<=16` words/beat), 5-metric Critic scoring, `generate_hooks_and_draft`, `beat_ai_action` (`punch_up` / `extend`), and `apply_beats_to_draft`. |
| `fern_studio/audio.py` | Multi-voice TTS (`Edge-TTS` / Gemini TTS), word-level timing alignment, SFX mixing, waveform peaks, and `-14.5 LUFS` EBU R128 mastering. |
| `fern_studio/renderer.py` | Remotion/Three.js rendering (stills, 6s hooks, full MP4), `qa_auditor.py` checks, and auto-mirroring MP4 exports to Drive. |
| `fern_studio/qa_auditor.py` | Self-contained black/white frame, freeze, and LUFS validator (copied from `director/qa_auditor.py`). |
| `fern_studio/llm_client.py` | Multi-provider JSON client (`gemini-3-flash-preview`, `gemini-4-hydrogen`, `gemini-3.5-flash-lite`, Groq `openai/gpt-oss-120b`). |
| `fern_studio/video_recovery.py` | Video-to-Memory MP4 reconstruction with non-destructive `DraftOccupiedError` (`409`) protection. |
| `fern_studio/Dockerfile` | Containerized Python + Node 20 + FFmpeg + Chromium runtime for cloud deployment (Railway / Fly.io / HF Spaces). |

### Frontend Modules (`studio/src/dashboard/`)
| File | Responsibility |
| :--- | :--- |
| `studio/vite.config.ts` | Vite 8 config (`root: "src/dashboard"`, `outDir: "dist-dashboard"`, `@tailwindcss/vite`, trailing-slash proxies `/api/`, `/fern_assets/`, `/fonts/`, `/exports/` → `127.0.0.1:8765`). |
| `studio/vercel.json` | Vercel config (`outputDirectory: "dist-dashboard"`, `maxDuration: 60` on `api/index.mjs`, `/api/:path*` → `/api/index?__path=:path*`, `no-cache` on `/index.html`). |
| `studio/src/dashboard/App.tsx` | Root shell: cookie auth + session restore, `commitVaultState` local mirror for ephemeral serverless runs, per-series Undo/Redo, `409 Conflict` handling, `Cmd+,` / `Cmd+\` / `Cmd+K` / `Cmd+S` shortcuts, and `Cloud Mode` vs `Synced` indicator. |
| `studio/src/dashboard/api.ts` | Typed `ApiError` wrapper (`HTML`/502/409/429 detection), `X-Gemini-Api-Key`/`X-Groq-Api-Key` session headers, `seriesContext` hydration, and optional `Remote Full-Render Server URL` routing. |
| `studio/src/dashboard/studioStore.ts` | Probes `/api/health` (`serverless` vs `full`), manages exponential SSE backoff (`1s → 2s → 4s → 8s → 15s`), toast notifications, and background job progress. |
| `studio/src/dashboard/pages/LandingPage.tsx` | Minimal pre-login/post-login editorial landing page (`From an idea to a moving picture.`) with macOS ASCII cinema scene (`AsciiCinemaArt.tsx`) and cookie login modal (`ShekRino` / `123456`). |
| `studio/src/dashboard/pages/ProjectsPage.tsx` | Repository grid with `In Progress` / `Not Posted` / `Posted` filters, JSON backup export/import, and project deletion. |
| `studio/src/dashboard/pages/HubPage.tsx` | Story Hub: Part cards, 4-direction Pitch picker, duration/ending controls, Writer trigger, `Approve & Render`, and `Make Next Part`. |
| `studio/src/dashboard/pages/DirectorPage.tsx` | Storyboard & NLE timeline with `@remotion/player` (`studio/src/fern/`), drag-and-drop beats, Split Beat, AI Punch-Up, AI Extend (+2 beats), browser `speechSynthesis` preview fallback, and Sync Audio. |
| `studio/src/dashboard/pages/SettingsPage.tsx` | API Keys management (`GEMINI_API_KEY`, `GROQ_API_KEY`, etc.), live provider tests, Shared Google Drive sync (`RinoShek_Project`), Collaborator accounts, and optional Remote Render Server URL config. |

---

## 3. API Surface (`fern_studio/server.py` & `studio/api/index.mjs`)

- **Health & Events:** `GET /api/health` (`mode: "full" | "serverless"`), `GET /api/events` (SSE), `GET /api/jobs`
- **Auth:** `GET /api/auth/me`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET/POST /api/auth/collaborators`
- **Settings & Drive:** `GET/PUT /api/settings/env`, `POST /api/settings/test-key`, `GET /api/storage/status`, `POST /api/storage/sync-drive`
- **Vault & Undo:** `GET /api/vault`, `POST /api/vault/import`, `POST /api/undo`, `POST /api/redo`, `GET /api/backups`, `POST /api/backups/create`, `POST /api/backups/restore`
- **Projects, AI & Drafts:**
  - `POST /api/accounts`, `POST /api/accounts/{acc}/series`, `DELETE /api/accounts/{acc}/series/{ser}`, `PATCH .../memory`, `PUT/DELETE .../cast`
  - `POST /api/accounts/{acc}/series/{ser}/pitch-directions` (4 retention-tuned directions)
  - `POST /api/accounts/{acc}/series/{ser}/tasks/writer` (4-stage writer + Critic + pacing split; synchronous on Vercel)
  - `POST /api/accounts/{acc}/series/{ser}/beat-ai` (`punch_up` 3 variants / `extend` +2 beats)
  - `PUT /api/accounts/{acc}/series/{ser}/draft` (`expectedVersion` optimistic locking → `409 Conflict`)
  - `POST .../commit`, `POST .../next-episode`, `POST .../episodes/{ep}/mark-posted`, `POST .../episodes/{ep}/load-draft`
- **Audio & Render:**
  - `POST /api/audio/preview-beat`, `POST /api/accounts/{acc}/series/{ser}/tasks/audio` (Edge-TTS/Gemini locally; single-call `gemini-3.8-flash-lite-tts` WAV in Vercel Cloud Mode)
  - `POST /api/accounts/{acc}/series/{ser}/render`, `GET /api/render/status/{jobId}`, `POST .../tasks/recover/upload`

---

## 4. Fixes Already Applied

1. **Vercel Serverless API & Dual Root Support:** Added `studio/api/index.mjs` + `studio/vercel.json` (`/api/:path*` → `/api/index?__path=:path*`) and root re-export `api/index.mjs` so Vercel no longer returns `NOT_FOUND bom1::...` or `Backend Offline`.
2. **Single-Call Cloud TTS + Multi-Model Rotation:** Changed Cloud `Sync Audio` from `N` per-beat requests to **1 single TTS call per episode** with automatic fallback (`gemini-3.8-flash-lite-tts` → `gemini-3.8-flash-tts` → `gemini-2.5-flash-preview-tts`), plus `gemini-4-hydrogen` rotation for text writer/pitch.
3. **Real Cookie Auth & Collaborator Access:** Added HMAC-signed `HttpOnly` cookie auth (`auth.py` + `studio/api/index.mjs`).
4. **Optimistic Conflict Locking & Per-Series Undo/Redo:** Replaced global undo stack with per-series history and added `409` draft version checks.
5. **Zero `Series not found` on Cold Starts:** API routes accept `seriesContext` and `App.tsx` mirrors ephemeral serverless vaults to `localStorage`, auto-hydrating cold-started Vercel lambdas.
6. **Scoped Google Drive Project Folder:** Created dedicated `RinoShek_Project` (`1O-fPEapYTX4B7ZrTXv9NvzvBYhMBN94f`) inside user's shared folder (`1H4allgWeiGahHkZFhgETAIyM4PJuE6sN`) and configured `RINOSHEK_DRIVE_FOLDER_ID`.
7. **Frontend Cleanup & Typed Errors:** Removed unused `ascii-effect.tsx`, `tilted-grid-hero.tsx`, and `woven-light-hero.tsx`; upgraded `api.ts` with `ApiError` HTML/502/409/429 handling and `studioStore.ts` with SSE exponential backoff.

---

## 5. Remaining Architectural Gaps for Gemini Neon to Advise On

1. **Shared Cloud Persistence Without Extra Local Setup:**
   - On Vercel, if `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are not set in Vercel Env, `studio/api/index.mjs` uses `/tmp` + browser `localStorage` mirroring (`persistence: "ephemeral"`). That keeps one user's projects safe across refreshes/cold starts, **but does not share live edits between two separate browsers (you & your friend)** until a shared cloud DB (Neon Postgres / Upstash Redis) + object store (Cloudflare R2 or Google Drive OAuth/Service Account) is connected.
2. **Cloud-Hosted FFmpeg + Remotion MP4 Worker:**
   - Full `1080x1920` MP4 rendering (`renderer.py`) and unlimited `Edge-TTS` require FFmpeg + Chromium (`fern_studio/Dockerfile`), which exceed Vercel's 250MB serverless limit. Currently users either run `start_fern_studio.bat` + Cloudflare Tunnel (`Remote Full-Render Server URL`) or deploy `fern_studio/Dockerfile` externally. What is the lowest-maintenance free-tier deployment topology for the worker + shared queue?
3. **`App.tsx` Modularization & Payload Splitting:**
   - `studio/src/dashboard/App.tsx` (~1,700 lines) still orchestrates auth, sync, draft state, shortcuts, and page routing in one component, and `GET /api/vault` returns all series + manifests at once (including base64 `audioMixFile` if synthesized in Cloud Mode). How should we split `GET /api/workspace` vs `GET /api/series/{id}` and extract `useAuth`, `useWorkspaceSync`, and `useDraftEditor` hooks cleanly?
4. **Legacy Studio Cleanup (`viral_studio/` & `viral_director/`):**
   - `qa_auditor.py` is now copied inside `fern_studio/qa_auditor.py`. Confirm safe archival/removal of legacy `viral_studio/` and `viral_director/` directories to keep one source of truth.

---

## 6. Suggested Prompt When Sharing This File with Gemini Neon

> *"Read `NEON_PROJECT_HANDOFF.md`. Act as a principal full-stack architect. Audit our updated dual-mode architecture (`studio/api/index.mjs` on Vercel + `fern_studio/` Python/Remotion engine). Give me: (1) the cleanest $0/free shared cloud persistence setup (Neon Postgres / Upstash + Drive/R2) so two collaborators see identical state on Vercel, (2) how to offload `audioMixFile` base64 payloads so `vault.json` stays tiny, and (3) a step-by-step refactor plan to split `App.tsx` and retire legacy `viral_studio/` without breaking any existing workflows."*
