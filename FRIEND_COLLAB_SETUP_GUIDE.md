# Video-Generator — Laptop Setup & Collaboration Guide

Welcome! This guide walks you through setting up **Video-Generator** on your Windows laptop, running it locally, and collaborating via GitHub.

---

## 1. One-Time Prerequisites (Free)

Open **PowerShell** (or Terminal) and make sure you have these installed:

1. **Git + Git LFS** (required because 3D/audio assets use Git LFS):
   ```powershell
   winget install Git.Git
   git lfs install
   ```
2. **Python 3.10 – 3.13**:
   ```powershell
   winget install Python.Python.3.12
   ```
3. **Node.js 20 LTS+**:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
4. **FFmpeg & FFprobe** (the setup script can also install this for you automatically):
   ```powershell
   winget install -e --id Gyan.FFmpeg
   ```

> **Tip:** After installing these tools, close and reopen PowerShell so `git`, `python`, `node`, and `ffmpeg` are on your `PATH`.

---

## 2. Clone the Project from GitHub

Pick a short, clean folder (avoid OneDrive-synced folders if possible, e.g. `D:\Projects` or `C:\Projects`):

```powershell
cd C:\Projects
git lfs install
git clone https://github.com/iabhishekkt/video-creation.git
cd video-creation
```

If you want to pull the latest work from a specific branch:
```powershell
git pull origin main
```

---

## 3. Run First-Time Setup (~2–4 Minutes)

Double-click **`SETUP_FRIEND.bat`** in the project folder, **or** run this in PowerShell:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup_friend.ps1 -InstallFFmpeg -NoLaunch
```

This automatically:
- Creates the Python `.venv` and installs all packages from `requirements.txt`
- Installs npm dependencies in `studio/` and `viral_studio/`
- Builds the dashboard (`studio/dist-dashboard`)
- Creates your local `.env` from `.env.example`
- Generates the local Foley SFX audio bank (`fern_studio/sfx_bank/`)

---

## 4. Launch Video-Generator

Double-click **`start_fern_studio.bat`** (or run in PowerShell):

```powershell
.\.venv\Scripts\python.exe -m uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765
```

Then open **http://127.0.0.1:8765** in your browser.

---

## 5. Add Your Own API Keys (Optional — Free Tier)

The app works out of the box in **$0 Free Local Mode** (Edge-TTS voices + Offline Script Fallback + Remotion 2D/3D video rendering).

To unlock **AI Story Writing, Frame-0 Hooks, Idea Pitches, and Vision MP4 Recovery**:
1. Click **API Keys** in the left sidebar of the dashboard (`http://127.0.0.1:8765`).
2. Paste your own free keys:
   - **`GEMINI_API_KEY`** *(Recommended — Free Tier)*: Get one at https://aistudio.google.com/app/apikey
   - **`GROQ_API_KEY`** *(Optional — Free Tier)*: Get one at https://console.groq.com/keys
3. Click **Save API Keys** and **Test** to confirm green **Connected** status.
   *(Your keys are saved only in your local `.env` file and are ignored by Git.)*

---

## 6. Daily Workflow (Create → Approve → Download → Next Part)

1. **Stories tab**: Pick a channel (or click `+ New Story`), write a 1-sentence premise, and click **Generate Part 1**.
2. **Approve & Render**: Click **Approve & Render Part 1** to build voiceover + render the `1080×1920` MP4 video.
3. **Download or Continue**:
   - Click **Download Part 1 Video** right there to save the individual `.mp4`.
   - Click **Make Next Part (Part 2)** to carry forward story continuity automatically.
   - Click any Story Part card anytime to **Download Video**, **Mark Posted**, **Edit in Storyboard**, or **Open Export Kit**.

---

## 7. Collaborating on GitHub (Branch Workflow)

Never commit directly to `main` while testing—always work on your own branch:

```powershell
# 1. Start from the latest main
git checkout main
git pull origin main

# 2. Create your own branch
git checkout -b feat/your-task-name

# 3. Make changes, then check status (verify .env is NOT listed)
git status

# 4. Commit and push your branch
git add -A
git commit -m "feat: describe your change"
git push -u origin feat/your-task-name
```

Then open a Pull Request on GitHub (`https://github.com/iabhishekkt/video-creation`) to merge into `main`.

---

## 8. Vercel Link vs. Local Studio

- **Vercel (`https://video-creation-gilt.vercel.app`)**: Runs the frontend UI in **Preview Mode** (for browsing stories, storyboards, and UI changes).
- **Local Laptop (`http://127.0.0.1:8765`)**: Runs the full Python + FFmpeg + Remotion backend needed for **AI generation, TTS audio, and MP4 video rendering/downloading**.
