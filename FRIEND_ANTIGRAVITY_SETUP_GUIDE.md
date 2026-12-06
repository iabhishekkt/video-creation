# FERN STORY FACTORY & DUAL-ENGINE VIRAL REELS STUDIO
## Complete Antigravity (AG) Handoff, Installation & Creator Guide

---

## QUICK-START PROMPT FOR ANTIGRAVITY (AG) / NEON AI
> **For your friend:** Unzip **`Fern_Viral_Studio_Complete.zip`** into any clean folder (for example **`D:\Reels`** or **`C:\Reels`**), open that folder in **Antigravity IDE** (or Neon), attach **`FRIEND_ANTIGRAVITY_SETUP_GUIDE.pdf`**, and paste this prompt directly:

```text
I just unzipped Fern_Viral_Studio_Complete.zip into this workspace. Read FRIEND_ANTIGRAVITY_SETUP_GUIDE.pdf and GEMINI.md completely and set up the entire studio for me on this Windows PC:

1. Verify Python 3.10+, Node.js 20+, and FFmpeg + FFprobe are installed (install FFmpeg via winget Gyan.FFmpeg if missing).
2. Run `powershell -NoProfile -ExecutionPolicy Bypass -File .\setup_friend.ps1 -InstallFFmpeg -NoLaunch` (which creates `.venv`, installs `requirements.txt`, installs npm dependencies in `studio/` and `viral_studio/`, builds `studio/dist-dashboard`, creates `.env` from `.env.example`, updates sample `vault.json` paths to this folder, and verifies `fern_studio/sfx_bank/`).
3. Start the Fern Studio FastAPI backend (`.\.venv\Scripts\python.exe -m uvicorn fern_studio.server:app --host 127.0.0.1 --port 8765`) and verify `GET http://127.0.0.1:8765/api/health` returns `{"ok": true, "dashboardBuilt": true}`.
4. Open `http://127.0.0.1:8765` in the browser and navigate to the **API Keys** tab in the left sidebar so I can paste my own `GEMINI_API_KEY` (free Google AI Studio key) and optional `GROQ_API_KEY`.
5. Confirm `.agents/plugins/viral-reels-studio/` rules/skills and `vendor_repos/` motion libraries are intact, and walk me through creating my first channel/story Part 1.
```

---

## 1. WHAT IS INSIDE THIS PACKAGE (COMPLETE INVENTORY — ZERO MISSING PIECES)

You received the exact full multi-engine video studio, dashboard, character/set assets, audio mastering engine, QA gate, and open-source motion packs — cleaned only of local API keys (`.env`), temporary render scratch caches, `.git` history, and giant regenerable `node_modules`/`.venv` binaries (which `SETUP_FRIEND.bat` restores identically from exact lockfiles):

| Folder / File | Purpose & Contents |
|---|---|
| **`fern_studio/`** | **Story Factory Backend (FastAPI):** `server.py` (REST + SSE + new **API Keys & Env Settings** `/api/settings/*`), `writer.py` (2-Pass Showrunner + Critic + 11–14 beat viral pacing + verbatim poll sync), `audio.py` (Edge-TTS + Gemini TTS + FFmpeg silence trim + EBU R128 `-14.5 LUFS`), `renderer.py` (cached Remotion MP4/Cover/Contact Sheet renderer), `vault.py` (atomic multi-channel continuity Bible), `video_recovery.py`, `sfx_bank/*.wav`. |
| **`studio/`** | **Dashboard UI + Remotion 4.0.310 Video Engine:** React 19 UI (`src/dashboard/` including **`API Keys`** page `SettingsPage.tsx`, `HubPage`, `DirectorPage`, `CastLabPage`, `RenderPage`, `VaultPage`), 2D Illustrated Noir cinema engine (`FernMasterScene.tsx`, `FernCoverScene.tsx`, `puppet2d.tsx`, `stages2d/*`), 3D PBR & Kenney/Quaternius GLB assets (`public/fern_assets/` — 169 files), fonts, climax stills, pre-built `dist-dashboard/`, and exact `package-lock.json`. |
| **`director/`** | **Broadcast DSP & QA Auditor:** `sound_master.py` (`dark_thriller_pulse`, `mystery_noir`, `thriller_heist` underscores), `dsp.py`, `instruments.py`, `qa_auditor.py` (H.264/AAC, EBU R128 LUFS/dBTP, 0 black/white/frozen frame checks). |
| **`viral_studio/`** & **`viral_director/`** | **2D Bespoke Illustrated Scene Engine:** Custom `art_v3/` scene plates, alpha cutouts (`extract_sprites.mjs`), multi-speaker Gemini neural TTS + Groq Whisper forced alignment scripts. |
| **`claude-animated-shorts/`** & **`walking-characters/`** | **Additional 3D / Multi-Character Remotion Kits:** Additional Three.js character rigs, vector rooms, JSON-driven episodes, cyberpunk/scene image textures. |
| **`.agents/`** & **`GEMINI.md`** | **Antigravity Skills & Plugin Rules:** Automatically loaded by Antigravity (`viral-reels-studio` plugin, `AGENTS.md`, `viral-story-director`, `remotion-viral-choreography`, `multi-voice-audio-master`, `illustrated-asset-foundry`, `3d-toon-short-director`). |
| **`studio_skills/`** & **`vendor_repos/`** | **All 8 Open-Source Motion & Template Packs:** `tiktok-video-skills`, `kinetic-typography-skills`, `text-message-video-skills`, `motion-design-skills`, `motion-skills`, `claude-3d-animated-shorts`, `hyperframes` (packages/skills stripped of bulky test MP4s), and `remotion-templates` (TSX templates & `agent-catalog.json`). |
| **`SETUP_FRIEND.bat` & `setup_friend.ps1`** | **1-Click Windows Installer:** Creates `.venv`, installs all 59 packages from `requirements.txt`, restores `studio/` & `viral_studio/` `npm` dependencies, builds dashboard UI, configures `.env`, relocates sample `vault.json` paths, and optionally installs FFmpeg. |
| **`start_fern_studio.bat`** | **Daily 1-Click Launcher:** Starts `http://127.0.0.1:8765` and opens your browser. (Auto-runs first-time setup if `.venv` is missing.) |
| **`exports/acc_ig_noir/ser_the_100_rule/...`** | **Verified Sample Master:** Full 34s rendered `full.mp4`, 9:16 `cover.jpg`, and 12-beat `contact_sheet.jpg` ready to preview immediately. |

---

## 2. PREREQUISITES & 1-CLICK WINDOWS SETUP

1. **Extract ZIP** anywhere short cleanly, e.g. `D:\Reels` or `C:\Reels` *(avoid deep OneDrive folders if possible)*.
2. **Required Tools (Free):**
   - **Python 3.10 – 3.13** (`winget install Python.Python.3.12`)
   - **Node.js 20 LTS+** (`winget install OpenJS.NodeJS.LTS`)
   - **FFmpeg + FFprobe** (`winget install -e --id Gyan.FFmpeg`) — *`SETUP_FRIEND.bat` attempts to install this automatically if missing.*
3. **Run Installer:** Double-click **`SETUP_FRIEND.bat`** (or let Antigravity run `setup_friend.ps1`). First-time install takes ~2–4 minutes while installing `.venv` Python packages and `studio/` + `viral_studio/` `node_modules`.
4. **Daily Launch:** Anytime later, double-click **`start_fern_studio.bat`** and visit **`http://127.0.0.1:8765`**.

---

## 3. PUTTING IN YOUR OWN API KEYS (DASHBOARD `API KEYS` SECTION)

For security, the original creator's `.env` file was **never** included. Your studio starts in **$0 Free Local Mode** (Edge-TTS voices + Offline Script Fallback + `dark_thriller_pulse` audio + Remotion 2D Video Renderer).

To unlock **AI 2-Pass Story Writing, Dynamic Hooks, & Vision MP4 Recovery**:
1. Open **`http://127.0.0.1:8765`** in your browser.
2. Click **`API Keys`** in the left sidebar (key icon at the bottom of the navigation menu).
3. Paste your own keys — no manual file editing or restart required:
   - **`GEMINI_API_KEY` *(Recommended — Free Tier)***: Get a free key from Google AI Studio (`https://aistudio.google.com/app/apikey`). Powers 2-Pass Writer+Critic, Frame-0 Hooks, Story Pitch cards, Vision Recovery, and optional Gemini Neural TTS (`gemini_charon` / `gemini_aoede` / `gemini_orus`).
   - **`GROQ_API_KEY` *(Optional — Free Tier)***: Get from `https://console.groq.com/keys`. Enables Groq Whisper forced word alignment (needed when using Gemini Neural TTS voices + MP4 Recovery transcription) and ultra-fast `openai/gpt-oss-120b` fallback writing.
   - **`ELEVENLABS_API_KEY` & `OPENAI_API_KEY` *(Optional)***: Only needed if you run custom CLI scripts in `viral_director/`.
4. Click **`Save API Keys`** and click **`Test`** on Gemini/Groq to verify green **`Connected`** status immediately. Keys are saved locally only inside your own `<workspace>\.env`.

---

## 4. DAILY CREATOR WORKFLOW (PART 1 -> PART 2 -> UPLOAD)

1. **Channels & Stories (`Stories` tab):**
   - Switch between sample channels (`@SublevelFiles`, `@MidnightDossier`) or click **Channel Switcher -> `+ New Channel`** to create your own YouTube Shorts / Instagram Reels show.
   - Choose Story Format (`Mystery Case`, `POV Thriller`, `Comment Challenge`, `Tactical Scenario`) and Planned Arc (`3 Parts`, `5 Parts`, `Ongoing`).
   - Write a 1-sentence premise -> click **`Generate Part 1`** (Gemini writes a 12-beat script with 3 clickable Frame-0 hooks + Critic refinement).
2. **Storyboard & Acting (`Storyboard` tab):**
   - Tweak captions (`highlightWords`), character **`Pose Gesture`** (`relaxed`, `arms_crossed`, `hand_on_chin`, `pointing`, `hands_raised_shock`, `desk_lean`), props (`phone_glow`, `briefcase`, `folder`, `coffee`, `none`), or stage types (`Scene 2D`, `Editorial Card`, `Phone POV`, `CCTV Freeze`, `Tactical Map`, `Comment Spotlight`).
   - Preview live inside the built-in 9:16 `@remotion/player`. Click **`Build Audio`** (choose **Edge Free `$0`** or **Gemini Neural TTS**) to synthesize `-14.7 LUFS` mastered dialogue + beat-locked dark thriller pulse underscore.
3. **Cast Customization (`Cast & Sets` tab):**
   - Customize Skin Tone presets, Hair Styles (`messy_crop`, `slick_back`, `bob_cut`, `ponytail`, `buzz`), Trench/Hoodie/Suit outfits, Pose Gestures, and Voice casting per speaker.
4. **Export & Upload Kit (`Publish` tab):**
   - Click **`Render Full Publish Bundle`** -> generates:
     - `*_full.mp4` (`1080x1920`, H.264 + AAC 48kHz, EBU R128 validated by `qa_auditor.py`)
     - `*_cover.jpg` (bold `PART 01` High-CTR cover art)
     - `qa/contact_sheet.jpg` (frame-by-frame visual strip)
     - Copy-paste **YouTube Shorts Title**, **Instagram Reels Caption + Hashtags**, and **Pinned Comment CTA** matched verbatim to your ending poll!
   - Once uploaded, paste your Reel/Short link, click **`Mark Part 1 Posted -> Start Part 2`**, and Fern automatically remembers every plot fact and unresolved thread for Part 2!

---

## 5. OPTIONAL ANTIGRAVITY MARKETPLACE PLUGINS (IF NEEDED LATER)

When you open this folder in **Antigravity IDE**, your workspace `.agents/` skills are already active out of the box. If you also want cloud media tools used in `GEMINI.md` rules (`Canva`, `Figma`, `Kling AI`, `invideo`, `Gemini API Docs`), open **Antigravity -> Plugins Manager** and install any of them on demand — none of them are required to run Fern Studio locally at `$0`.
