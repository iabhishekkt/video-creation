# Antigravity Autonomous Handoff & Setup Specification (`Video-Generator`)

> **For the User (Friend):** Open this project folder in **Antigravity IDE**, attach or reference `ANTIGRAVITY_HANDOFF.md`, and paste this exact prompt:
>
> `Read ANTIGRAVITY_HANDOFF.md and GEMINI.md completely, then execute every setup, verification, and launch step automatically on this Windows PC.`

---

## 1. Agent Execution Checklist (Run Automatically in Order)

When asked to set up or onboard this workspace on a new Windows laptop, **Antigravity MUST execute the following steps autonomously without stopping for unnecessary confirmation** (except where sandbox/elevation approval is required by the environment):

### Step 1 — Verify Prerequisites & Git LFS
Run a check for `git`, `git-lfs`, `python` (`3.10–3.13`), `node` (`20+`), `ffmpeg`, and `ffprobe`:
- If `git-lfs` is missing or LFS files are still pointer files, run:
  ```powershell
  git lfs install
  git lfs pull
  ```
- If `python` (3.10–3.13) or `node` (20+) is missing, install via `winget`:
  - `winget install Python.Python.3.12`
  - `winget install OpenJS.NodeJS.LTS`
- `FFmpeg` + `FFprobe` will be checked and installed automatically in Step 2 via `-InstallFFmpeg` if missing.

### Step 2 — Run the One-Click Environment Installer
Execute the Windows setup script (requires network access for `pip` and `npm ci`, so run outside sandbox if network is blocked):
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup_friend.ps1 -InstallFFmpeg -NoLaunch
```
Verify that this completes with exit code `0` and produces:
- `.venv\Scripts\python.exe` with all packages from `requirements.txt`
- `studio\node_modules` and `viral_studio\node_modules`
- `studio\dist-dashboard\index.html` (from `tsc --noEmit && vite build --config vite.config.ts`)
- `.env` copied from `.env.example` (do **not** overwrite if `.env` already exists)
- `fern_studio\data\vault.json` paths relocated to the current workspace root
- `fern_studio\sfx_bank\*.wav` Foley sound effects

### Step 3 — Start the Local Backend Server & Verify Health
Start the FastAPI backend as a background daemon (`IsDaemon: true`, `BypassSandbox: true` on Windows so the user's browser can reach `127.0.0.1:8765`):
```powershell
.\.venv\Scripts\python.exe -m uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765
```
Probe the health endpoint and verify it returns `{"ok": true, "service": "fern_studio", "dashboardBuilt": true}`:
```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8765/api/health | ConvertTo-Json -Compress
```
Also verify `GET http://127.0.0.1:8765/` returns HTTP `200`.

### Step 4 — Verify Workspace Rules & Skills
Confirm that `.agents/plugins/viral-reels-studio/` rules/skills, `GEMINI.md`, and `vendor_repos/` are intact.

### Step 5 — Report Ready State to User
Once verified, tell the user:
1. The server is live at **http://127.0.0.1:8765**.
2. They can use **$0 Free Local Mode** immediately (Edge-TTS + Offline Writer + Remotion 2D/3D).
3. To unlock AI 2-Pass Story Writing, Frame-0 Hooks, Idea Pitches, and Vision MP4 Recovery, they should open **API Keys** in the left sidebar and paste their own `GEMINI_API_KEY` (and optional `GROQ_API_KEY`), then click **Save API Keys** and **Test**.

---

## 2. Project Architecture Reference (Do Not Break)

| Component | Path | Purpose |
| :--- | :--- | :--- |
| **Backend Server** | `fern_studio/server.py` | FastAPI REST + SSE (`/api/vault`, `/api/events`, `/api/settings/`, `/api/render/`, `/api/jobs/`). Serves `studio/dist-dashboard/` with `no-cache` on `index.html`. |
| **Story Writer** | `fern_studio/writer.py` | 2-Pass Writer + Critic, 11–14 beat pacing, 3 Frame-0 hooks, Idea Pitch cards. |
| **Audio Master** | `fern_studio/audio.py` | Edge-TTS ($0) + Gemini Neural TTS + FFmpeg silence trim + `-14.5 LUFS` mastering. |
| **Video Renderer** | `fern_studio/renderer.py` | Remotion + Three.js ANGLE renderer (`stills`, `hook_6s`, `full_mp4`, `publish_bundle`) + `director/qa_auditor.py` checks. |
| **Continuity Vault** | `fern_studio/vault.py` | Atomic `fern_studio/data/vault.json` multi-channel/series memory + rolling snapshots in `fern_studio/backups/`. |
| **Frontend UI** | `studio/src/dashboard/` | React 19 + TypeScript Apple-inspired UI (`App.tsx`, `styles.css`, `HubPage.tsx`, `DirectorPage.tsx`, `CastLabPage.tsx`, `RenderPage.tsx`, `VaultPage.tsx`, `SettingsPage.tsx`). |
| **Vite Config** | `studio/vite.config.ts` | `root` is `studio/src/dashboard`, `publicDir` is `studio/public`, `outDir` is `studio/dist-dashboard`. |
| **Vercel Config** | `vercel.json`, `studio/vercel.json` | Static frontend preview deployment (`dist-dashboard` + `demo_vault.json` fallback when `/api/vault` is absent). |

---

## 3. Mandatory Engineering & Git Collaboration Rules

When making code changes for the user on this repository (`https://github.com/iabhishekkt/video-creation.git`):

1. **Always Build & Type-Check After Frontend Edits**:
   - Run `npm --prefix studio run build` (`tsc --noEmit && vite build --config vite.config.ts`) and verify `0` errors.
   - Note: `studio/dist-dashboard/` is tracked for Vercel static hosting and `fern_studio/server.py` serving—always rebuild `dist-dashboard/` before committing frontend changes.
2. **Never Commit Secrets or Machine-Specific Artifacts**:
   - `.gitignore` excludes `.env`, `.venv/`, `node_modules/`, `fern_studio/work/`, `fern_studio/backups/`, and `fern_studio/data/jobs.json`.
   - Always check `git status --short` before committing to ensure `.env` or local caches are never staged.
3. **Separate Branches & Meaningful Commits**:
   - Do **not** push every tiny work-in-progress edit.
   - Work on a dedicated feature/fix branch (`git checkout -b feat/<topic>` or `fix/<topic>`).
   - Once the **entire** requested feature/fix is complete, built, and verified, commit with a clear message and push the branch (`git push -u origin <branch>`).
   - Merge into `main` only when the user asks or when deploying a completed milestone.
4. **Follow `GEMINI.md` & `.agents/` Rules**:
   - Respect `900×1400` 9:16 safe zones, Frame-0 hook legibility, `-14.5 LUFS` audio mastering, and `director/qa_auditor.py` checks for any video rendering changes.
