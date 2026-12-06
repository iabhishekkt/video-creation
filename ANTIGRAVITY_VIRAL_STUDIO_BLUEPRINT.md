# AUTONOMOUS VIRAL 2D REEL STUDIO — COMPLETE AGENT-TO-AGENT REPRODUCTION BLUEPRINT

**Document Purpose:** Lossless end-to-end engineering handoff designed to be attached directly to **Antigravity Pro** (or executed step-by-step) so a fresh instance can reproduce this exact viral storytelling reel studio on the first attempt without hitting any of the rendering, anatomy, audio, quota, or typography failures solved during development.

> **DIRECTIVE TO RECEIVING ANTIGRAVITY AGENT:**
> Do **NOT** improvise a 3D WebGL world or freehand SVG character Bezier curves from scratch unless the user explicitly asks for 3D cutaways. Follow Phases 1–6 in this manual in exact order:
> 1. Scaffold the two clean isolated directories (`<PROJECT_ROOT>/viral_studio`, `<PROJECT_ROOT>/viral_director`, plus `<PROJECT_ROOT>/director` for shared DSP/QA modules).
> 2. Write every verbatim source file provided in **Sections 5 & 6** cleanly, adapting the Windows path constants (`e:\Reels\.env`, `e:\Reels\director`) noted in **Section 3.3** to your active workspace path.
> 3. Install exact pinned Node (`remotion@4.0.310`, `react@19.1.0`, `@remotion/google-fonts@4.0.310`) and Python 3.13 packages (`edge-tts`, `faster-whisper`, `groq`, `numpy`, `scipy`, `pillow`, `requests`, `python-dotenv`).
> 4. Always run `--stills-only` FIRST, open every generated shot still visually via `read_file` to catch any overlap/clipping, and only then render the full `1080x1920 @ 30fps` MP4 + run `qa_auditor.py`.

---

## SECTION 1: ARCHITECTURAL POST-MORTEM — ALL 7 TRAPS ALREADY SOLVED

If you try generating viral animated Shorts naively with an LLM, 7 predictable failure modes occur. Every piece of the architecture in Sections 5–6 exists specifically to eliminate these traps:

| # | Trap Encountered | Root Cause | Exact Engineering Fix Implemented Here |
|---|---|---|---|
| **1** | **Distorted "Godzilla / Tin-Can" SVG Characters** | Asking an LLM to write raw `<path d="M 110 950 C...">` anatomy per scene produces giant mis-proportioned shapes because text tokens cannot visually verify freehand curves. | Built a single **Parametric Rig (`ToonCharacter2D.tsx`)** with tapered jaw contours, organic layered hair sheen, neck collar depth, articulated shoulders/hands, phone screen light bounce on cheeks, blinking (`frame % 92`), and syllable mouth movement (`mouthOpen`). |
| **2** | **Sterile SaaS Telemetry Dashboard Aesthetic** | Replacing broken characters with dark HTML cards turns a story into an enterprise security dashboard. | Replaced UI boxes with **8 Alternating Narrative Shot Modes** inspired by high-retention channels: atmospheric 2D character rooms (`scene_character`), warm paper `#F3EFE4` typography breaks (`cream_stat`), authentic smartphone alerts/texts (`phone_ui`), stamped notices (`email_card`), circular prop spotlights (`zoomBubble`), doorway speech bubbles (`speechBubble`), split paths (`split_compare`), and cliffhanger choice buttons (`climax_fork`). |
| **3** | **3D Three.js WebGL Render Bottleneck & Clipping** | Even well-built `@remotion/three` + `@react-three/postprocessing` worlds took **~10–15 minutes** per 45s video on a GTX 1650 laptop, struggled with 9:16 portrait frustum narrowing (`halfWidth = d * tan(fov/2) * 0.5625`), and turned unmodeled props into boxy primitives. | Moved primary viral reel engine to **pure 2D Layered SVG + CSS + HTML Remotion (`viral_studio`)**: renders crisp vector edges at native 1080×1920 in **~2–3 minutes** with zero GPU ANGLE shader stalls, plus zero 3D camera frustum clipping bugs. *(A full working Three.js 3D reference engine also stays documented in Section 8.)* |
| **4** | **Glued Caption Words & Whisper Typo Drift** | Raw Whisper transcripts misspell rare names/numbers (`"67 crore"`), and rendering adjacent `<span>` tags without flex spacing or thick stroke compensation glues `"for ten"` together when `-webkit-text-stroke: 3px` inflates glyphs. | Used **Ground-Truth Script Tokens aligned against Groq `whisper-large-v3-turbo`** via `difflib.SequenceMatcher` (never substituting Whisper's text for captions) + CSS Flexbox **`columnGap: 22`**, **`paintOrder: "stroke fill"`**, and adaptive dark-ink vs yellow-gold themes (`dark_bg` / `light_bg`). |
| **5** | **Headless Chrome Times New Roman Serif Bug** | Remotion Chromium lacks OS editorial UI fonts unless loaded explicitly, silently falling back to Times New Roman inside buttons, notifications, and email cards. | Installed **`@remotion/google-fonts@4.0.310`** and preloaded **`PlusJakartaSans`**, **`SpaceGrotesk`**, **`JetBrainsMono`**, and **`Montserrat`** in `src/fonts.ts` prior to render. |
| **6** | **Wordy Text Walls on Visual Cards & Speech Bubbles** | Putting full narrator sentences inside notification banners, split panels, or speech bubbles breaks mobile readability within 2 seconds. | Enforced a strict **1–4 word visual ceiling** inside React cards AND deterministic word caps in `story_director.py` (e.g., `"CAR STALLED ON TRACKS!"`, `"$1,850 OVERDUE"`, `"CALL 911"`). Voice carries prose; visuals punch key stakes. |
| **7** | **Audio Clipping, Robotic Timing & Mismatch** | Fixed-length procedural tracks cut out mid-video, harsh raw sine waves grate ears, and stripping silences below `140ms` rushes punchlines. | Used **expressive neural `gemini-2.5-flash-preview-tts`** (with `Edge-TTS` fallback), clamped silences cleanly at `<=210–220ms`, generated warm modal/additive physical-modeling stems (`instruments.py`), ducked music `-5.5 dB` under active Whisper word spans, and passed mixes through a **4x oversampled BS.1770-4 lookahead limiter** targeting `-14.5 LUFS` and `-1.2 dBTP`. |

---

## SECTION 2: VIRAL REFERENCE ANATOMY (HOW MILLIONS-OF-VIEWS REELS STRUCTURE PACING)

Forensic analysis across 6 target reference reels (`Video-16188`, `25893`, `40199`, `52509`, `85048`, `63760`) established these exact structural targets baked into `story_director.py`:

- **Aspect Ratio & Framing:** Vertical 9:16 (`1080x1920`, `30fps`). Upper `8%` held clear for clean pill HUD indicators (`BATTERY 1%`, `PRIZE $10,000`); lower `18%` reserved for bold 1–3 word punch captions (`ViralCaptions2D`).
- **Beat Rhythm & Cut Cadence:** **10–13 rapid beats across ~45–60s** (**2.5s–5.0s per visual cut**). Never leave the audience looking at the same layout for 3 consecutive beats; alternate cleanly between moody dark scenes -> high-contrast warm `#F3EFE4` paper cards -> phone notifications/chats -> doorway confrontation -> split/choice cliffhangers.
- **Writing Style:** Short 3–8 word micro-sentences with concrete human/tactile stakes (`"2:14 AM. Your phone hits one percent."`, `"0% = fail. 2% = fail."`, `"Oakwood Realty: $1,850 overdue."`), escalating urgency via a friend/partner interruption, ending in an interactive **Episode 1 viewer fork** (*"Comment A or B — majority decides Episode 2!"*).
- **Audio Calibration:** Measured reference reels (`Video-85048`, `63760`, `25893`) sit consistently around **`-14.0 LUFS` integrated**. Our pipeline targets **`-14.5 to -14.8 LUFS`** integrated with `True Peak <= -1.2 dBTP` so voices dominate even phone speakers.

---

## SECTION 3: ENVIRONMENT SETUP, PINNED PACKAGES & LIVE API QUOTA AUDIT

### 3.1 Node / Remotion Stack (`viral_studio/package.json`)
All `@remotion/*` packages **must** share exact version `4.0.310` (mixing e.g. `4.0.310` and `4.0.542` breaks Remotion's internal React/bundler runtime):
- `remotion@4.0.310`, `@remotion/bundler@4.0.310`, `@remotion/cli@4.0.310`, `@remotion/media-utils@4.0.310`, `@remotion/renderer@4.0.310`, `@remotion/google-fonts@4.0.310`
- `react@19.1.0`, `react-dom@19.1.0`, `typescript@5.8.3`, `lucide-react@^0.511.0`

### 3.2 Python 3.13 Virtualenv Live Package Snapshot (`pip list` Verified)
Create a clean dedicated Python 3.11–3.13 virtualenv (`.venv`) instead of system global Python. Required runtime packages installed in the verified working environment:

```text
Package            Version
------------------ ----------
aiohappyeyeballs   2.7.1
aiohttp            3.14.5
aiosignal          1.4.0
annotated-types    0.8.0
anyio              4.16.0
attrs              26.1.0
av                 19.0.2
certifi            2026.11.20
cffi               2.1.1
charset-normalizer 3.5.3
click              8.5.1
colorama           0.4.6
ctranslate2        4.9.1
distro             1.9.0
edge-tts           7.3.1
faster-whisper     1.2.1
filelock           4.3.1
flatbuffers        25.12.19
frozenlist         1.8.0
fsspec             2026.9.0
groq               1.7.0
h11                0.16.0
hf-xet             1.8.0
httpcore           1.0.9
httpcore2          2.16.2
httpx              0.28.1
httpx2             2.16.2
huggingface_hub    2.4.0
idna               3.20
multidict          7.2.1
numpy              2.5.5
onnxruntime        1.32.0
packaging          26.4
pillow             13.0.0
pip                26.3
propcache          0.5.4
protobuf           7.36.2
pycparser          3.12
pydantic           2.14.4
pydantic_core      2.50.5
python-dotenv      1.2.4
PyYAML             6.0.4
requests           2.34.2
scipy              1.18.1
sniffio            1.3.1
soundfile          0.14.0
tabulate           0.10.0
tokenizers         0.23.3
tqdm               4.70.1
truststore         0.10.5
typing_extensions  4.16.0
typing-inspection  0.4.5
urllib3            2.8.0
yarl               1.25.1
```

System binaries required in `PATH`:
- **`ffmpeg`** and **`ffprobe`** (used for silence clamping, 16kHz MP3 downsample, PCM-to-WAV wrapping, `ebur128` loudness audit, and MP4 contact-sheet verification)
- **Google Chrome** or Remotion's auto-downloaded `chrome-headless-shell`

### 3.3 Live `.env` Credentials & Verified Model Capabilities
Store inside `<PROJECT_ROOT>/.env`:
```env
GEMINI_API_KEY=your_google_ai_studio_key
GROQ_API_KEY=your_groq_api_key
```

**Observed Model Probe Results on Standard Google AI Studio Free-Tier Key:**
| Capability | Model / Endpoint Tested | Observed Status | Role in Pipeline |
|---|---|---|---|
| **Story Direction (Primary)** | `models/gemini-4-hydrogen` | **`200 OK`** (occasional `503` burst -> auto-retries `2x`) | Generates complete 10–13 beat storyboard blueprint JSON |
| **Story Direction Fallback Cascade** | `gemini-4-neon` -> `gemini-4-argon` -> `gemini-4-carbon` -> `gemini-3.1-pro-preview` -> `gemini-3-flash-preview` | `4-neon/argon/carbon/3.1-pro` may hit `429` on free tier; `gemini-3-flash-preview` **`200 OK`** | Automatic failover inside `story_director.py` |
| **Expressive Neural Voice (Primary)** | `models/gemini-2.5-flash-preview-tts` (`Charon` / `Orus` / `Fenrir`) | **`200 OK`** (`24kHz audio/L16 PCM`) | Human dramatic storytelling voiceover (huge upgrade over flat Edge-TTS) |
| **Voice Fallbacks** | `gemini-3.1-flash-tts-preview` (`200 OK`), `edge-tts` (`en-US-AndrewNeural`) | **`200 OK`** (Edge-TTS free offline fallback) | Zero single-point-of-failure TTS |
| **Forced Word Alignment** | Groq `whisper-large-v3-turbo` (`verbose_json`, word timestamps) -> local `faster-whisper` (`base` int8 CPU) | **`200 OK`** (~0.5s cloud / offline local fallback) | Exact acoustic word boundaries mapped deterministically to ground-truth beats |
| **Native Image Gen & AI Music** | `gemini-3.1-flash-image-preview`, `gemini-2.5-flash-image`, `lyria-3.5` | **`429 Quota Exceeded`** (unless Billing Tier 1 enabled) | **KEY UPGRADE OPPORTUNITY:** Enabling AI Studio Tier 1 billing unlocks bespoke 9:16 Nano Banana backgrounds & Lyria audio tracks. Until enabled, `Backdrop2D.tsx` + `dsp.py`/`instruments.py` produce 100% cohesive procedural worlds & tracks at `$0`. |

### 3.4 Cross-Machine Portability Notes (CRITICAL FOR NEW WORKSPACE!)
When recreating these files in `<PROJECT_ROOT>` (Windows or macOS/Linux):
1. Replace hardcoded `r"e:\Reels\.env"` in `viral_director/audio_engine.py`, `viral_director/story_director.py`, and `director/audio_engine.py` with relative workspace resolution: `os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")`.
2. Replace `r"e:\Reels\director"` and `r"e:\Reels\director\sound_master.py"` inside `viral_director/sound_master.py` with `os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "director")`.
3. **PowerShell Quoting Rule (Windows):** Always wrap `--topic '...'` in **single quotes** if your story contains `$10,000` or `$4.8M` (double quotes cause PowerShell to strip `$1` as an empty shell variable!). Invoke `npx` via `cmd /c` or `subprocess.run(..., shell=True)` to avoid `.ps1` execution policy blocks.
4. **Module Shadowing Warning (`viral_director/run.py`):** Notice BOTH `director/` and `viral_director/` contain files named `audio_engine.py` and `sound_master.py`. `viral_director/run.py` MUST insert `director` FIRST and `viral_director` SECOND onto `sys.path` (at index `0`) so `import sound_master` resolves `viral_director/sound_master.py`, and `sound_master.py` loads `director/sound_master.py` via `importlib.util.spec_from_file_location("_dir_sm", ...)`.

---

## SECTION 4: MEASURED QA & PRODUCTION TELEMETRY (`one_percent_rule_qa_report.json`)

Every rendered MP4 must pass `director/qa_auditor.py` cleanly before delivery. Here is the exact passing telemetry from the live production flagship episode (`ViralReel_v2_Ep1.mp4`):

```json
{
  "audioMaster": {
    "scoreStyle": "thriller_mallets",
    "sfxEvents": 15,
    "mixLufs": -14.77,
    "truePeakDbtp": -1.2
  },
  "qa": {
    "passed": true,
    "failures": [],
    "durationSec": 48.256,
    "sizeMB": 15.36,
    "videoCodec": "h264",
    "audioCodec": "aac",
    "audioSampleRate": "48000",
    "ebur128": {
      "integrated_lufs": -14.8,
      "lra_lu": 4.0,
      "true_peak_dbfs": -1.2
    },
    "visual": {
      "sampleCount": 96,
      "minLuma": 0.06,
      "maxLuma": 0.939,
      "meanLuma": 0.316,
      "blackFrames": [],
      "whiteFrames": [],
      "maxFrozenSec": 0.5,
      "stillPaths": [
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_1_b1.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_2_b2.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_3_b3.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_4_b4.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_5_b5.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_6_b6.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_7_b7.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_8_b8.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_9_b9.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_10_b10.jpg",
        "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\mp4_shot_11_b11.jpg"
      ],
      "contactSheet": "e:\\Reels\\viral_studio\\out\\one_percent_rule_qa\\contact_sheet.jpg"
    }
  }
}
```

---

## SECTION 5: COMPLETE SOURCE CODE — PART A (`viral_studio/` MOTION ENGINE)

### `viral_studio/package.json` (24 lines)
*Pinned Remotion 4.0.310 + React 19.1.0 + @remotion/google-fonts + lucide-react*

```json
{
  "name": "viral-2d-studio",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc --noEmit"
  },
  "dependencies": {
    "@remotion/bundler": "4.0.310",
    "@remotion/cli": "4.0.310",
    "@remotion/google-fonts": "^4.0.310",
    "@remotion/media-utils": "4.0.310",
    "@remotion/renderer": "4.0.310",
    "lucide-react": "^0.511.0",
    "react": "19.1.0",
    "react-dom": "19.1.0",
    "remotion": "4.0.310"
  },
  "devDependencies": {
    "@types/react": "^19.1.2",
    "@types/react-dom": "^19.1.2",
    "typescript": "5.8.3"
  }
}
```

### `viral_studio/tsconfig.json` (14 lines)
*Strict TS config with resolveJsonModule enabled*

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true
  },
  "include": ["src"]
}
```

### `viral_studio/remotion.config.ts` (4 lines)
*JPEG frame caching + overwrite output*

```typescript
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
```

### `viral_studio/render_stills.mjs` (41 lines)
*Single-bundle batch still renderer (bundles once per episode -> ~20s for 11 frames)*

```javascript
#!/usr/bin/env node
import path from "node:path";
import fs from "node:fs";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";

const jobsPath = process.argv[2];
if (!jobsPath || !fs.existsSync(jobsPath)) {
  console.error("Usage: node render_stills.mjs <jobs.json>");
  process.exit(1);
}
const jobs = JSON.parse(fs.readFileSync(jobsPath, "utf8"));

const entry = path.resolve("src/index.ts");
console.log("[ViralStills] Bundling 2D studio once...");
const serveUrl = await bundle({ entryPoint: entry });
const browser = await openBrowser("chrome");

try {
  const comp = await selectComposition({
    serveUrl,
    id: "ViralReelMaster",
    puppeteerInstance: browser,
  });

  for (const job of jobs) {
    fs.mkdirSync(path.dirname(job.output), { recursive: true });
    await renderStill({
      composition: comp,
      serveUrl,
      output: job.output,
      frame: job.frame,
      imageFormat: "jpeg",
      jpegQuality: 92,
      puppeteerInstance: browser,
    });
    console.log(`[ViralStills] f${job.frame} -> ${job.output}`);
  }
} finally {
  await browser.close({ silent: true });
}
```

### `viral_studio/src/index.ts` (4 lines)
*Remotion entrypoint*

```typescript
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";

registerRoot(RemotionRoot);
```

### `viral_studio/src/Root.tsx` (20 lines)
*Root Composition (`ViralReelMaster`, 1080x1920 @ 30fps)*

```typescript
import React from "react";
import { Composition } from "remotion";
import { ViralShortScene } from "./ViralShortScene";
import manifestRaw from "./data/episode_manifest.json";
import { ViralEpisodeManifest } from "./types/episode";

const manifest = manifestRaw as unknown as ViralEpisodeManifest;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ViralReelMaster"
      component={ViralShortScene}
      durationInFrames={Math.max(30, manifest.totalFrames)}
      fps={manifest.fps || 30}
      width={manifest.width || 1080}
      height={manifest.height || 1920}
    />
  );
};
```

### `viral_studio/src/fonts.ts` (14 lines)
*Preloads Plus Jakarta Sans, Space Grotesk, JetBrains Mono & Montserrat (eliminates Chrome serif fallback)*

```typescript
import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadSpace } from "@remotion/google-fonts/SpaceGrotesk";
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";

const jakarta = loadJakarta("normal", { weights: ["600", "700", "800"], subsets: ["latin"] });
const space = loadSpace("normal", { weights: ["700"], subsets: ["latin"] });
const mono = loadMono("normal", { weights: ["700", "800"], subsets: ["latin"] });
const mont = loadMontserrat("normal", { weights: ["800", "900"], subsets: ["latin"] });

export const FONT_UI = jakarta.fontFamily;
export const FONT_DISPLAY = space.fontFamily;
export const FONT_MONO = mono.fontFamily;
export const FONT_CAPTION = mont.fontFamily;
```

### `viral_studio/src/types/episode.ts` (256 lines)
*Complete TypeScript contract for all 8 shot templates & cast/captions*

```typescript
export type BackdropKind =
  | "bedroom"
  | "doorway"
  | "kitchen"
  | "bathroom"
  | "street"
  | "park"
  | "store"
  | "office"
  | "subway"
  | "void_glow";

export type MoodTone = "dark_moody" | "warm_morning" | "day_bright" | "tense_crimson" | "cream_editorial";

export type CharExpr =
  | "neutral"
  | "shock"
  | "worried"
  | "crying"
  | "smile"
  | "smirk"
  | "suspicious"
  | "exhausted"
  | "angry"
  | "happy_closed";

export type HairStyle = "cap" | "spiky" | "bun" | "neat" | "beanie" | "hood_up" | "messy" | "bald";

export type HeldProp =
  | "none"
  | "phone"
  | "phone_glow"
  | "coffee_pair"
  | "cash"
  | "pizza"
  | "bag"
  | "toothbrush"
  | "dumbbell"
  | "ringbox"
  | "controller"
  | "soap";

export type PropArtKind =
  | "phone_alert"
  | "cash_stack"
  | "coffee_pair"
  | "pizza_slice"
  | "controller"
  | "cracked_soap"
  | "washing_machine"
  | "mirror"
  | "fridge"
  | "sticky_note"
  | "car_sedan"
  | "key_fob"
  | "envelope"
  | "alarm_clock"
  | "bank_vault"
  | "credit_card"
  | "ring_box"
  | "dumbbell"
  | "toothbrush"
  | "dog_cute"
  | "puddle";

export type CharacterDef = {
  id: string;
  name: string;
  skinTone?: string;
  hoodColor: string;
  hairColor?: string;
  hair: HairStyle;
  glasses?: "none" | "rect" | "round" | "shades";
  headset?: boolean;
  blush?: boolean;
};

export type ActorPlacement = {
  castId: string;
  x?: number; // % from center (-35..35), default 0
  y?: number; // % vertical offset (-15..25), default 0
  scale?: number; // default 1.0
  expr: CharExpr;
  prop?: HeldProp;
  facing?: "front" | "left" | "right" | "back_shoulder";
  tears?: boolean;
  sweat?: boolean;
  sparkles?: boolean;
  stinkLines?: boolean;
  speaking?: boolean;
};

export type HudPillItem = {
  label: string;
  value: string;
  accent?: string;
};

export type ShotTemplate =
  | "scene_character"
  | "cream_stat"
  | "phone_ui"
  | "email_card"
  | "comment_card"
  | "math_fork"
  | "split_compare"
  | "climax_fork";

export type PhoneMode = "notification" | "imessage" | "transfer" | "lockscreen";

export type StoryShot = {
  id: string;
  startFrame: number;
  endFrame: number;
  beatId: string;
  template: ShotTemplate;
  sfxTrigger?: "none" | "phone_buzz" | "pop" | "stamp" | "whoosh" | "knock" | "cash_ding" | "sting";
  hudPills?: HudPillItem[];
  captionTheme?: "dark_bg" | "light_bg";
  cameraZoom?: [number, number]; // e.g. [1.0, 1.06]
  cameraPanX?: [number, number]; // px

  // For template === "scene_character" | "climax_fork"
  backdrop?: BackdropKind;
  mood?: MoodTone;
  actors?: ActorPlacement[];
  topTitle?: { eyebrow?: string; headline: string };
  zoomBubble?: {
    prop: PropArtKind;
    badge?: string;
    label?: string;
    appearFrame?: number;
  };
  speechBubble?: {
    text: string;
    tailSide?: "bottom" | "left" | "right";
    appearFrame?: number;
  };
  cornerTag?: {
    tag: string;
    text: string;
    accent?: string;
    appearFrame?: number;
  };
  ghostOverlay?: {
    appName: string;
    mainText: string;
    subText: string;
    accent?: string;
    appearFrame?: number;
  };

  // For template === "cream_stat"
  creamStat?: {
    eyebrow: string;
    subtitle?: string;
    heroValue: string;
    heroColor?: string;
    progressCount?: number; // segments lit
    progressMax?: number;
    badgePill?: { text: string; color: string };
    subValue?: string;
  };

  // For template === "phone_ui"
  phoneUi?: {
    mode: PhoneMode;
    appName: string;
    contactName?: string;
    contactSub?: string;
    balance?: string;
    primaryText: string;
    secondaryText?: string;
    messages?: Array<{ sender: "them" | "me"; text: string; delayFrames?: number }>;
    ctaLabel?: string;
    accent?: string;
    tapFrame?: number;
  };

  // For template === "email_card"
  emailCard?: {
    eyebrow: string;
    inboxTag?: string;
    from: string;
    subject: string;
    body: string;
    stampText: string;
    stampColor?: string;
    stampFrame?: number;
  };

  // For template === "comment_card"
  commentCard?: {
    username: string;
    commentText: string;
    likes: string;
    metaTag?: string;
  };

  // For template === "math_fork"
  mathFork?: {
    eyebrow: string;
    optionA: { tag: string; color: string; lines: string[] };
    optionB: { tag: string; color: string; lines: string[] };
  };

  // For template === "split_compare"
  splitCompare?: {
    topPrompt: string;
    left: { title: string; subtitle?: string; bg: string; accent: string; actor: ActorPlacement };
    right: { title: string; subtitle?: string; bg: string; accent: string; actor: ActorPlacement };
  };

  // For template === "climax_fork"
  climaxFork?: {
    eyebrow: string;
    leftChoice: { label: string; bg: string; textColor: string };
    rightChoice: { label: string; bg: string; textColor: string };
    appearFrame?: number;
  };
};

export type WordTiming = {
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  beatId: string;
  isHighlight?: boolean;
};

export type CaptionPage = {
  pageIndex: number;
  startFrame: number;
  endFrame: number;
  words: WordTiming[];
};

export type ViralEpisodeManifest = {
  episodeId: string;
  title: string;
  topic: string;
  seriesLabel?: string;
  scoreStyle?: "story_pulse" | "thriller_mallets" | "quirky_marimba";
  fps: number;
  width: number;
  height: number;
  totalDurationSec: number;
  totalFrames: number;
  audioMixFile: string;
  cast: Record<string, CharacterDef>;
  shots: StoryShot[];
  words: WordTiming[];
  captionPages: CaptionPage[];
};
```

### `viral_studio/src/ViralShortScene.tsx` (162 lines)
*Master composition switching templates smoothly with audio/caption sync*

```typescript
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "./fonts";
import manifestRaw from "./data/episode_manifest.json";
import { ViralEpisodeManifest } from "./types/episode";
import { Backdrop2D } from "./components/Backdrop2D";
import { ToonCharacter2D } from "./components/ToonCharacter2D";
import { CreamStatView, EmailCardView, MathForkView } from "./components/CreamCards";
import { CommentCardOverlay, PhoneUiView } from "./components/PhoneAndCommentUI";
import {
  ClimaxForkPills,
  CornerTagBadge,
  GhostPhoneOverlay,
  SpeechBubbleOverlay,
  SplitCompareView,
  TopTrackerHud,
  ViralCaptions2D,
  ZoomBubbleOverlay,
} from "./components/SpeechAndOverlay";

const manifest = manifestRaw as unknown as ViralEpisodeManifest;

export const ViralShortScene: React.FC = () => {
  const f = useCurrentFrame();
  const shot = manifest.shots.find((s) => f >= s.startFrame && f < s.endFrame) ?? manifest.shots[manifest.shots.length - 1];

  const rel = f - shot.startFrame;
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const progress = Math.min(1, Math.max(0, rel / dur));

  const z0 = shot.cameraZoom?.[0] ?? 1.0;
  const z1 = shot.cameraZoom?.[1] ?? 1.04;
  const px0 = shot.cameraPanX?.[0] ?? 0;
  const px1 = shot.cameraPanX?.[1] ?? 0;
  const zoom = interpolate(progress, [0, 1], [z0, z1]);
  const panX = interpolate(progress, [0, 1], [px0, px1]);

  const activeWord = manifest.words.find((w) => f >= w.startFrame && f <= w.endFrame);
  const mouthOpen = activeWord ? 0.4 + 0.55 * Math.abs(Math.sin((f - activeWord.startFrame) * 0.9)) : 0;

  const isLight =
    shot.captionTheme === "light_bg" ||
    shot.template === "cream_stat" ||
    shot.template === "email_card" ||
    shot.template === "math_fork";

  const renderShotBody = () => {
    switch (shot.template) {
      case "cream_stat":
        return <CreamStatView shot={shot} frame={f} />;
      case "email_card":
        return <EmailCardView shot={shot} frame={f} />;
      case "math_fork":
        return <MathForkView shot={shot} frame={f} />;
      case "phone_ui":
        return <PhoneUiView shot={shot} frame={f} />;
      case "split_compare":
        return <SplitCompareView shot={shot} cast={manifest.cast} frame={f} />;
      case "comment_card":
      case "climax_fork":
      case "scene_character":
      default:
        return (
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `scale(${zoom}) translateX(${panX}px)`,
              transformOrigin: "center center",
            }}
          >
            <Backdrop2D kind={shot.backdrop ?? "bedroom"} mood={shot.mood ?? "dark_moody"} frame={f} />

            {/* Optional Top Episode / Hook Banner */}
            {shot.topTitle && (
              <div
                style={{
                  position: "absolute",
                  top: 162,
                  left: 52,
                  right: 52,
                  textAlign: "center",
                  zIndex: 18,
                }}
              >
                {shot.topTitle.eyebrow && (
                  <div
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 22,
                      fontWeight: 700,
                      letterSpacing: 5,
                      color: "#cbd5e1",
                      marginBottom: 8,
                    }}
                  >
                    {shot.topTitle.eyebrow}
                  </div>
                )}
                <div
                  style={{
                    fontFamily: FONT_DISPLAY,
                    fontSize: 78,
                    fontWeight: 700,
                    color: "#ffffff",
                    letterSpacing: -1,
                    textShadow: "0 8px 26px rgba(0,0,0,0.7)",
                    lineHeight: 1.04,
                  }}
                >
                  {shot.topTitle.headline}
                </div>
              </div>
            )}

            {/* Layered 2D Characters */}
            {(shot.actors ?? []).map((pose, idx) => {
              const cDef = manifest.cast[pose.castId] ?? Object.values(manifest.cast)[0];
              if (!cDef) return null;
              const isBack = pose.facing === "back_shoulder";
              const baseBottom = isBack ? -20 : shot.template === "climax_fork" ? 370 : 210;
              const leftPct = 50 + (pose.x ?? 0);
              const topShift = (pose.y ?? 0) * 10;
              const sc = pose.scale ?? 1.0;

              return (
                <div
                  key={`${pose.castId}_${idx}`}
                  style={{
                    position: "absolute",
                    left: `${leftPct}%`,
                    bottom: baseBottom - topShift,
                    transform: `translateX(-50%) scale(${sc * 1.85})`,
                    transformOrigin: "bottom center",
                    zIndex: isBack ? 23 : 15 + idx,
                  }}
                >
                  <ToonCharacter2D charDef={cDef} pose={pose} frame={f} mouthOpen={mouthOpen} />
                </div>
              );
            })}

            <ZoomBubbleOverlay shot={shot} frame={f} />
            <SpeechBubbleOverlay shot={shot} frame={f} />
            <CornerTagBadge shot={shot} frame={f} />
            <GhostPhoneOverlay shot={shot} frame={f} />
            {shot.template === "comment_card" && <CommentCardOverlay shot={shot} frame={f} />}
            {shot.template === "climax_fork" && <ClimaxForkPills shot={shot} frame={f} />}
          </div>
        );
    }
  };

  return (
    <AbsoluteFill style={{ backgroundColor: "#0d0b14", overflow: "hidden", fontFamily: FONT_UI }}>
      {renderShotBody()}
      <TopTrackerHud shot={shot} />
      <ViralCaptions2D pages={manifest.captionPages} frame={f} lightMode={isLight} />
      {manifest.audioMixFile && <Audio src={staticFile(manifest.audioMixFile)} volume={1.0} />}
    </AbsoluteFill>
  );
};
```

### `viral_studio/src/components/Backdrop2D.tsx` (317 lines)
*Layered multi-depth illustrated SVG rooms (blind shafts, dust motes, door light spill, tile kitchen, crimson flash)*

```typescript
import React from "react";
import { BackdropKind, MoodTone } from "../types/episode";

const INK = "#161322";

export const Backdrop2D: React.FC<{ kind: BackdropKind; mood?: MoodTone; frame: number }> = ({
  kind,
  mood = "dark_moody",
  frame,
}) => {
  const pulse = 0.88 + 0.12 * Math.sin(frame * 0.14);
  const drift = Math.sin(frame * 0.03) * 14;
  const flashCrimson = mood === "tense_crimson" ? 0.25 + 0.18 * Math.abs(Math.sin(frame * 0.25)) : 0;

  const dustMotes = [
    { x: 640, y: 420, r: 3.5, spd: 0.9 },
    { x: 740, y: 510, r: 2.5, spd: 1.2 },
    { x: 590, y: 630, r: 4.0, spd: 0.7 },
    { x: 810, y: 460, r: 2.8, spd: 1.1 },
    { x: 520, y: 560, r: 3.0, spd: 0.8 },
  ];

  const renderScene = () => {
    switch (kind) {
      case "bedroom":
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="bedAmb" cx="35%" cy="55%" r="72%">
                <stop offset="0%" stopColor={mood === "tense_crimson" ? "#451535" : "#252042"} />
                <stop offset="65%" stopColor="#120f21" />
                <stop offset="100%" stopColor="#090711" />
              </radialGradient>
              <linearGradient id="blindRay" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={mood === "tense_crimson" ? "#f43f5e" : "#38bdf8"} stopOpacity="0.24" />
                <stop offset="100%" stopColor={mood === "tense_crimson" ? "#f43f5e" : "#38bdf8"} stopOpacity="0" />
              </linearGradient>
              <radialGradient id="lampPool" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="1080" height="1920" fill="url(#bedAmb)" />

            {/* Diagonal Moonlight / Neon Blind Rays Cutting Across Back Wall */}
            <polygon points="620,315 990,315 390,1480 40,1480" fill="url(#blindRay)" />

            {/* Framed Minimalist Geometric Art Posters (Left Wall Depth) */}
            <g transform="translate(86, 360)">
              <rect width="180" height="235" rx="8" fill="#1b1730" stroke={INK} strokeWidth="6" />
              <rect x="16" y="16" width="148" height="203" fill="#262040" />
              <circle cx="90" cy="96" r="42" fill="#f43f5e" opacity="0.72" />
              <path d="M26,200 L84,132 L154,200 Z" fill="#38bdf8" opacity="0.55" />
            </g>

            {/* Floating Shelf + Hanging Trailing Plant Silhouette */}
            <g transform="translate(86, 675)">
              <rect width="260" height="18" rx="5" fill="#2d2645" stroke={INK} strokeWidth="5" />
              <rect x="26" y="-58" width="28" height="58" rx="3" fill="#475569" stroke={INK} strokeWidth="4" />
              <rect x="58" y="-72" width="30" height="72" rx="3" fill="#64748b" stroke={INK} strokeWidth="4" />
              <rect x="168" y="-44" width="48" height="44" rx="6" fill="#9a3412" stroke={INK} strokeWidth="4" />
              <path d="M180,-44 Q165,-85 192,-96 Q216,-80 205,-44 Z" fill="#15803d" stroke={INK} strokeWidth="4" />
              <path d="M174,-20 Q150,24 166,68 M208,-18 Q232,20 218,54" fill="none" stroke="#166534" strokeWidth="7" strokeLinecap="round" />
            </g>

            {/* Detailed Rainy Night Window + Venetian Blinds */}
            <g transform="translate(615, 315)">
              <rect width="380" height="410" rx="14" fill={mood === "tense_crimson" ? "#881337" : "#075985"} stroke={INK} strokeWidth="8" />
              {/* Distant blurred city glow through glass */}
              <rect x="22" y="22" width="336" height="366" fill={mood === "tense_crimson" ? "#be123c" : "#0284c7"} opacity="0.45" />
              <circle cx="265" cy="95" r="34" fill="#fde047" opacity="0.35" />
              <rect x="44" y="185" width="70" height="200" fill="#0f172a" opacity="0.55" />
              <rect x="152" y="135" width="84" height="250" fill="#0f172a" opacity="0.65" />
              {/* Rain streaks */}
              <g stroke="#bae6fd" strokeWidth="2.5" opacity="0.45" strokeLinecap="round">
                <line x1="60" y1="60" x2="45" y2="120" />
                <line x1="185" y1="90" x2="170" y2="150" />
                <line x1="295" y1="160" x2="280" y2="230" />
              </g>
              {Array.from({ length: 9 }).map((_, i) => (
                <rect key={i} x="14" y={34 + i * 40} width="352" height="15" rx="3" fill="#171326" opacity="0.92" />
              ))}
              {/* Pull cord */}
              <line x1="340" y1="30" x2="340" y2="335" stroke="#94a3b8" strokeWidth="3.5" />
            </g>

            {/* Bed Headboard + Folded Pillows + Duvet Rim */}
            <rect x="0" y="1420" width="1080" height="500" fill="#0f0c1a" />
            <line x1="0" y1="1420" x2="1080" y2="1420" stroke={INK} strokeWidth="6" />
            <g transform="translate(170, 960)">
              <rect width="740" height="460" rx="26" fill="#221d38" stroke={INK} strokeWidth="8" />
              <rect x="26" y="26" width="688" height="210" rx="16" fill="#2c2547" stroke={INK} strokeWidth="5" />
              {/* Two Soft Pillows */}
              <rect x="70" y="150" width="270" height="125" rx="34" fill="#3a325c" stroke={INK} strokeWidth="6" />
              <rect x="400" y="150" width="270" height="125" rx="34" fill="#3a325c" stroke={INK} strokeWidth="6" />
              {/* Duvet */}
              <path d="M18,260 Q370,225 722,260 L722,455 L18,455 Z" fill="#1e293b" stroke={INK} strokeWidth="6" />
            </g>

            {/* Left Nightstand + Warm Bedside Lamp + Digital 02:14 Clock */}
            <g transform="translate(20, 1140)">
              <circle cx="95" cy="-40" r={195 * pulse} fill="url(#lampPool)" />
              <rect x="0" y="30" width="190" height="260" rx="12" fill="#231c36" stroke={INK} strokeWidth="7" />
              <rect x="18" y="55" width="154" height="80" rx="6" fill="#2d2546" stroke={INK} strokeWidth="4" />
              {/* Lamp Base & Shade */}
              <rect x="78" y="-30" width="24" height="60" fill="#64748b" stroke={INK} strokeWidth="4" />
              <polygon points="36,-25 144,-25 122,-95 58,-95" fill="#fde047" stroke={INK} strokeWidth="5" opacity="0.92" />
              {/* Glowing Clock */}
              <rect x="115" y="-5" width="64" height="34" rx="6" fill="#090d16" stroke={INK} strokeWidth="4" />
              <text x="147" y="18" textAnchor="middle" fill="#ef4444" fontSize="15" fontWeight="900" fontFamily="monospace">2:14</text>
            </g>

            {/* Right Desk Edge + Glowing Laptop + Dangling Charger Cord */}
            <g transform="translate(880, 1120)">
              <rect x="0" y="45" width="220" height="280" rx="10" fill="#1b172e" stroke={INK} strokeWidth="7" />
              <polygon points="24,45 180,45 196,-55 40,-55" fill="#0f172a" stroke={INK} strokeWidth="5" />
              <polygon points="34,35 170,35 184,-45 48,-45" fill="#38bdf8" opacity="0.55" />
              {/* Coiled charger cord */}
              <path d="M55,45 Q30,115 72,165 Q102,210 50,255" fill="none" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            </g>

            {/* Floating Atmospheric Dust Motes in Light Shaft */}
            {dustMotes.map((d, i) => (
              <circle
                key={i}
                cx={d.x + Math.sin(frame * 0.04 * d.spd + i) * 18}
                cy={d.y + drift * d.spd}
                r={d.r}
                fill="#e0f2fe"
                opacity="0.32"
              />
            ))}
          </svg>
        );

      case "doorway":
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="hallWall" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1c162b" />
                <stop offset="100%" stopColor="#100c18" />
              </linearGradient>
              <linearGradient id="hallShaft" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0.06" />
              </linearGradient>
            </defs>

            <rect width="1080" height="1920" fill="url(#hallWall)" />
            {/* Wall Wainscoting & Framing Shadow */}
            <rect x="0" y="1080" width="1080" height="16" fill="#2a223d" stroke={INK} strokeWidth="4" />
            {/* Left Wall Coat Hook Rack + Hanging Jacket Silhouette */}
            <g transform="translate(36, 540)">
              <rect width="130" height="24" rx="5" fill="#4a3022" stroke={INK} strokeWidth="5" />
              <path d="M40,24 L15,240 L92,250 L85,24 Z" fill="#1e293b" stroke={INK} strokeWidth="6" />
            </g>
            {/* Right Wall Peephole Intercom Box */}
            <g transform="translate(918, 660)">
              <rect width="92" height="145" rx="10" fill="#cbd5e1" stroke={INK} strokeWidth="5" />
              <rect x="16" y="18" width="60" height="42" rx="4" fill="#0f172a" />
              <circle cx="46" cy="96" r="10" fill={mood === "tense_crimson" ? "#ef4444" : "#22c55e"} />
            </g>

            {/* Rich Layered Open Hallway Doorframe */}
            <rect x="180" y="210" width="720" height="1400" fill="#4a2e1d" stroke={INK} strokeWidth="10" />
            {/* Corridor interior depth with distant exit sign / hallway glow */}
            <rect x="218" y="248" width="644" height="1362" fill="#261a14" stroke={INK} strokeWidth="6" />
            {/* Slanted Ajar Heavy Door Swing on Left Side of Frame */}
            <polygon points="218,248 335,288 335,1570 218,1610" fill="#68432b" stroke={INK} strokeWidth="7" />
            <circle cx="310" cy="940" r="12" fill="#facc15" stroke={INK} strokeWidth="3.5" />

            {/* Warm Corridor Spill Cone Pouring Across Threshold */}
            <polygon points="340,250 790,250 960,1610 150,1610" fill="url(#hallShaft)" />

            {/* Perspective Wood Plank Floorboards & Threshold Mat */}
            <rect x="0" y="1605" width="1080" height="315" fill="#1e1513" stroke={INK} strokeWidth="8" />
            <line x1="220" y1="1605" x2="80" y2="1920" stroke="#0f0a09" strokeWidth="5" />
            <line x1="540" y1="1605" x2="540" y2="1920" stroke="#0f0a09" strokeWidth="5" />
            <line x1="860" y1="1605" x2="1000" y2="1920" stroke="#0f0a09" strokeWidth="5" />
            <polygon points="320,1655 760,1655 815,1765 265,1765" fill="#475569" stroke={INK} strokeWidth="6" />
          </svg>
        );

      case "kitchen":
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="fridgeSpill" cx="72%" cy="55%" r="55%">
                <stop offset="0%" stopColor="#7dd3fc" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="kitWall" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1d2233" />
                <stop offset="100%" stopColor="#2a2d40" />
              </linearGradient>
            </defs>

            <rect width="1080" height="1920" fill="url(#kitWall)" />
            {/* Subway Tile Backsplash Band */}
            <rect x="0" y="680" width="660" height="440" fill="#cbd5e1" opacity="0.16" />
            {[740, 820, 900, 980, 1060].map((y) => (
              <line key={y} x1="0" y1={y} x2="660" y2={y} stroke="#475569" strokeWidth="3" opacity="0.5" />
            ))}

            {/* Upper Kitchen Cabinets + Glowing Warm Undercabinet Strip */}
            <rect x="40" y="180" width="520" height="300" rx="12" fill="#4a382c" stroke={INK} strokeWidth="8" />
            <line x1="300" y1="180" x2="300" y2="480" stroke={INK} strokeWidth="6" />
            <rect x="48" y="480" width="504" height="14" fill="#fde68a" opacity="0.7" />

            {/* Midnight Kitchen Window */}
            <g transform="translate(60, 560)">
              <rect width="260" height="240" rx="8" fill="#0f172a" stroke={INK} strokeWidth="8" />
              <rect x="14" y="14" width="232" height="212" fill="#1e3a8a" opacity="0.55" />
              <line x1="130" y1="14" x2="130" y2="226" stroke={INK} strokeWidth="6" />
              <line x1="14" y1="120" x2="246" y2="120" stroke={INK} strokeWidth="6" />
            </g>

            {/* Countertop + Appliances (Microwave + Mug + Glowing Wall Outlet Charger!) */}
            <rect x="0" y="1120" width="610" height="420" fill="#334155" stroke={INK} strokeWidth="8" />
            <rect x="0" y="1100" width="625" height="38" rx="6" fill="#94a3b8" stroke={INK} strokeWidth="6" />
            {/* Counter Microwave + Charger Brick */}
            <rect x="34" y="965" width="205" height="135" rx="10" fill="#1e293b" stroke={INK} strokeWidth="6" />
            <rect x="52" y="984" width="128" height="96" rx="5" fill="#090d16" />
            <rect x="315" y="885" width="44" height="62" rx="6" fill="#e2e8f0" stroke={INK} strokeWidth="4" />
            <path d="M337,945 Q350,1015 312,1080" fill="none" stroke="#f8fafc" strokeWidth="6" strokeLinecap="round" />

            {/* Stainless Fridge Spill Glow + Sticky Notes & Magnets */}
            <circle cx="800" cy="1020" r="460" fill="url(#fridgeSpill)" />
            <g transform="translate(650, 490)">
              <rect width="380" height="1010" rx="22" fill="#e2e8f0" stroke={INK} strokeWidth="9" />
              <line x1="0" y1="360" x2="380" y2="360" stroke={INK} strokeWidth="7" />
              <rect x="28" y="120" width="22" height="155" rx="8" fill="#94a3b8" stroke={INK} strokeWidth="4" />
              <rect x="28" y="430" width="22" height="220" rx="8" fill="#94a3b8" stroke={INK} strokeWidth="4" />
              {/* Sticky note */}
              <rect x="120" y="170" width="90" height="90" rx="4" fill="#fef08a" stroke={INK} strokeWidth="4" transform="rotate(-5 165 215)" />
              <text x="165" y="226" textAnchor="middle" fill="#dc2626" fontSize="28" fontWeight="900">NO</text>
            </g>

            {/* Warm Floor */}
            <rect x="0" y="1500" width="1080" height="420" fill="#1f1818" stroke={INK} strokeWidth="8" />
          </svg>
        );

      case "street":
      case "park":
      case "store":
      case "bathroom":
      case "office":
      case "subway":
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <rect width="1080" height="1920" fill={kind === "park" ? "#1e3a5f" : "#121524"} />
            {/* Dramatic Vertical Architecture Silhouettes + Lit Windows */}
            {[
              { x: 0, y: 420, w: 280, h: 1000, c: "#1e293b" },
              { x: 260, y: 310, w: 310, h: 1110, c: "#263147" },
              { x: 560, y: 460, w: 290, h: 960, c: "#1e293b" },
              { x: 830, y: 350, w: 270, h: 1070, c: "#263147" },
            ].map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.c} stroke={INK} strokeWidth="6" />
                {[0, 1, 2, 3].map((r) => (
                  <rect key={r} x={b.x + 48 + (r % 2) * 110} y={b.y + 70 + r * 140} width="54" height="72" rx="4" fill={r % 2 === 0 ? "#fde047" : "#38bdf8"} opacity="0.55" />
                ))}
              </g>
            ))}
            <rect x="0" y="1400" width="1080" height="520" fill="#0f172a" stroke={INK} strokeWidth="8" />
            <line x1="20" y1="1640" x2="1060" y2="1640" stroke="#facc15" strokeWidth="10" strokeDasharray="60 40" opacity="0.7" />
          </svg>
        );

      default:
        // void_glow with deep spotlight aura
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="spotDeep" cx="50%" cy="54%" r="54%">
                <stop offset="0%" stopColor={mood === "tense_crimson" ? "#7a1448" : "#2b2566"} />
                <stop offset="58%" stopColor="#130e1e" />
                <stop offset="100%" stopColor="#06040a" />
              </radialGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#spotDeep)" />
          </svg>
        );
    }
  };

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {renderScene()}
      {/* Emergency Crimson Siren Pulse Overlay on tense_crimson shots */}
      {flashCrimson > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "radial-gradient(circle at 80% 25%, rgba(239,68,68,0.38) 0%, rgba(220,38,38,0.12) 48%, transparent 75%)",
            opacity: flashCrimson,
            pointerEvents: "none",
          }}
        />
      )}
      {/* Subtle Atmospheric Rim Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at center, transparent 52%, rgba(4,3,10,0.68) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
```

### `viral_studio/src/components/ToonCharacter2D.tsx` (347 lines)
*Tapered-jaw expressive character rig w/ organic hair, neck collar, blinking, mouth visemes, phone bounce glow & panic hands*

```typescript
import React from "react";
import { ActorPlacement, CharacterDef } from "../types/episode";

const INK = "#161322";

const lighten = (hex: string, pct = 20) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * (pct / 100)));
  const g = Math.min(255, Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * (pct / 100)));
  const b = Math.min(255, Math.round((n & 255) + (255 - (n & 255)) * (pct / 100)));
  return `rgb(${r},${g},${b})`;
};

export const ToonCharacter2D: React.FC<{
  charDef: CharacterDef;
  pose: ActorPlacement;
  frame: number;
  mouthOpen?: number;
}> = ({ charDef, pose, frame, mouthOpen = 0 }) => {
  const skin = charDef.skinTone ?? "#f6e7dc";
  const skinShade = "#d5c1b8";
  const hairCol = charDef.hairColor ?? "#4a3022";
  const hoodCol = charDef.hoodColor ?? "#2c353d";
  const hoodLight = lighten(hoodCol, 18);

  const blinkPhase = (frame + charDef.id.length * 19) % 92;
  const isBlinking = blinkPhase >= 89;
  const breathY = Math.sin(frame * 0.08) * 3.2;
  const isPanic = pose.expr === "shock" || pose.expr === "worried" || pose.expr === "angry" || pose.sweat;
  const shakeX = isPanic ? Math.sin(frame * 1.45) * 1.6 : 0;
  const uid = `${charDef.id}_${pose.facing ?? "front"}`;

  if (pose.facing === "back_shoulder") {
    return (
      <svg width="260" height="280" viewBox="0 0 260 280" style={{ overflow: "visible" }}>
        <path d="M22,280 C28,195 70,175 130,175 C190,175 232,195 238,280 Z" fill={hoodCol} stroke={INK} strokeWidth="6" />
        <path d="M56,120 C56,42 204,42 204,120 C204,174 176,196 130,196 C84,196 56,174 56,120 Z" fill={skinShade} stroke={INK} strokeWidth="6" />
        {charDef.hair === "cap" && (
          <path d="M54,114 C54,40 206,40 206,114 Z" fill="#1e293b" stroke={INK} strokeWidth="6" />
        )}
      </svg>
    );
  }

  const eyeShiftX = pose.facing === "left" ? -11 : pose.facing === "right" ? 11 : 0;
  const phoneBounceLit = pose.prop === "phone_glow" || pose.prop === "phone";

  const renderHairFront = () => {
    switch (charDef.hair) {
      case "cap":
        return (
          <g>
            {/* Detailed 6-panel baseball cap + curved brim highlight */}
            <path d="M62,102 C62,38 238,38 238,102 Z" fill="#1e293b" stroke={INK} strokeWidth="5.5" />
            <path d="M122,48 C126,38 174,38 178,48 L174,98 L126,98 Z" fill="#334155" />
            <circle cx="150" cy="40" r="5" fill="#475569" stroke={INK} strokeWidth="3" />
            <path d="M50,104 Q150,76 250,106 Q150,122 50,104 Z" fill="#0f172a" stroke={INK} strokeWidth="5" />
          </g>
        );
      case "beanie":
        return (
          <g>
            <path d="M64,104 C64,38 236,38 236,104 Z" fill="#334155" stroke={INK} strokeWidth="5.5" />
            <rect x="58" y="88" width="184" height="26" rx="11" fill="#1e293b" stroke={INK} strokeWidth="5" />
          </g>
        );
      case "spiky":
        return (
          <g>
            {/* Sweeping Organic Indie Anime Hair Silhouette (not geometric triangles!) */}
            <path
              d="M64,122 C54,92 66,54 102,42 C112,56 122,58 134,36 C164,34 188,48 198,66 C206,54 220,56 228,74 C244,96 240,118 236,126 C220,96 196,86 176,98 C162,84 142,82 126,98 C108,82 82,92 64,122 Z"
              fill={hairCol}
              stroke={INK}
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <path d="M108,58 Q145,46 184,64" fill="none" stroke={lighten(hairCol, 32)} strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          </g>
        );
      case "bun":
        return (
          <g>
            <circle cx="150" cy="36" r="24" fill={hairCol} stroke={INK} strokeWidth="5.5" />
            <path
              d="M62,128 C60,52 240,52 238,128 Q196,88 150,96 Q104,88 62,128 Z"
              fill={hairCol}
              stroke={INK}
              strokeWidth="5.5"
            />
          </g>
        );
      case "neat":
        return (
          <path
            d="M64,116 C60,46 240,46 236,116 Q188,82 148,92 Q104,80 64,116 Z"
            fill={hairCol}
            stroke={INK}
            strokeWidth="5.5"
          />
        );
      default:
        return null;
    }
  };

  const renderEyes = () => {
    const lx = 114 + eyeShiftX;
    const rx = 186 + eyeShiftX;
    const ey = 144;

    if (isBlinking || pose.expr === "happy_closed") {
      return (
        <g stroke={INK} strokeWidth="5.2" fill="none" strokeLinecap="round">
          <path d={`M${lx - 13},${ey + 3} Q${lx},${ey - 10} ${lx + 13},${ey + 3}`} />
          <path d={`M${rx - 13},${ey + 3} Q${rx},${ey - 10} ${rx + 13},${ey + 3}`} />
        </g>
      );
    }
    if (pose.expr === "shock") {
      return (
        <g>
          <ellipse cx={lx} cy={ey} rx="14" ry="15" fill="#ffffff" stroke={INK} strokeWidth="4.2" />
          <ellipse cx={rx} cy={ey} rx="14" ry="15" fill="#ffffff" stroke={INK} strokeWidth="4.2" />
          <circle cx={lx + eyeShiftX * 0.2} cy={ey} r="5.5" fill={INK} />
          <circle cx={rx + eyeShiftX * 0.2} cy={ey} r="5.5" fill={INK} />
          <circle cx={lx - 2} cy={ey - 3} r="2" fill="#ffffff" />
          <circle cx={rx - 2} cy={ey - 3} r="2" fill="#ffffff" />
        </g>
      );
    }
    // Tired dark under-eye crease + detailed iris & catchlight
    return (
      <g>
        {(pose.expr === "worried" || pose.expr === "exhausted") && (
          <g stroke={skinShade} strokeWidth="3.5" fill="none" strokeLinecap="round">
            <path d={`M${lx - 11},${ey + 15} Q${lx},${ey + 18} ${lx + 11},${ey + 15}`} />
            <path d={`M${rx - 11},${ey + 15} Q${rx},${ey + 18} ${rx + 11},${ey + 15}`} />
          </g>
        )}
        <ellipse cx={lx} cy={ey} rx="8.2" ry={pose.expr === "exhausted" ? 6.5 : 10.5} fill={INK} />
        <ellipse cx={rx} cy={ey} rx="8.2" ry={pose.expr === "exhausted" ? 6.5 : 10.5} fill={INK} />
        <circle cx={lx - 2.6} cy={ey - 3.6} r="2.8" fill="#ffffff" />
        <circle cx={rx - 2.6} cy={ey - 3.6} r="2.8" fill="#ffffff" />
      </g>
    );
  };

  const renderBrows = () => {
    const lx = 114 + eyeShiftX;
    const rx = 186 + eyeShiftX;
    const by = 120;
    switch (pose.expr) {
      case "worried":
      case "crying":
        return (
          <g stroke={INK} strokeWidth="5.2" strokeLinecap="round" fill="none">
            <path d={`M${lx - 15},${by + 7} Q${lx - 2},${by + 1} ${lx + 12},${by - 6}`} />
            <path d={`M${rx - 12},${by - 6} Q${rx + 2},${by + 1} ${rx + 15},${by + 7}`} />
          </g>
        );
      case "angry":
        return (
          <g stroke={INK} strokeWidth="5.5" strokeLinecap="round" fill="none">
            <path d={`M${lx - 15},${by - 6} L${lx + 13},${by + 6}`} />
            <path d={`M${rx - 13},${by + 6} L${rx + 15},${by - 6}`} />
          </g>
        );
      case "shock":
        return (
          <g stroke={INK} strokeWidth="5.2" strokeLinecap="round" fill="none">
            <path d={`M${lx - 14},${by - 10} Q${lx},${by - 18} ${lx + 14},${by - 10}`} />
            <path d={`M${rx - 14},${by - 10} Q${rx},${by - 18} ${rx + 14},${by - 10}`} />
          </g>
        );
      default:
        return (
          <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
            <path d={`M${lx - 14},${by} Q${lx},${by - 5} ${lx + 14},${by}`} />
            <path d={`M${rx - 14},${by} Q${rx},${by - 5} ${rx + 14},${by}`} />
          </g>
        );
    }
  };

  const renderMouth = () => {
    const mx = 150 + eyeShiftX * 0.7;
    const my = 190;
    if (mouthOpen > 0.28 && pose.speaking !== false) {
      const h = 6 + mouthOpen * 9;
      return <ellipse cx={mx} cy={my} rx={11 + mouthOpen * 3} ry={h} fill="#4c1d24" stroke={INK} strokeWidth="4" />;
    }
    switch (pose.expr) {
      case "shock":
      case "crying":
        return <ellipse cx={mx} cy={my + 2} rx="9.5" ry="12.5" fill="#4c1d24" stroke={INK} strokeWidth="4.2" />;
      case "worried":
      case "angry":
        return <path d={`M${mx - 14},${my + 6} Q${mx},${my - 4} ${mx + 14},${my + 6}`} fill="none" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />;
      case "smile":
      case "happy_closed":
        return <path d={`M${mx - 15},${my - 3} Q${mx},${my + 12} ${mx + 15},${my - 3}`} fill="none" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />;
      default:
        return <line x1={mx - 11} y1={my + 2} x2={mx + 11} y2={my + 2} stroke={INK} strokeWidth="4.8" strokeLinecap="round" />;
    }
  };

  const renderArmsAndProps = () => {
    const p = pose.prop ?? "none";
    if (p === "phone_glow") {
      return (
        <g transform="translate(0, 8)">
          {/* Raised shoulders & sleeves gripping glowing smartphone */}
          <path d="M52,320 C44,274 74,250 112,262 L114,312 L68,334 Z" fill={hoodCol} stroke={INK} strokeWidth="5.2" />
          <path d="M248,320 C256,274 226,250 188,262 L186,312 L232,334 Z" fill={hoodCol} stroke={INK} strokeWidth="5.2" />
          <rect x="114" y="216" width="72" height="114" rx="14" fill="#1e293b" stroke={INK} strokeWidth="5.2" />
          <rect x="120" y="224" width="60" height="96" rx="8" fill="#090d16" />
          <circle cx="150" cy="272" r="20" fill="#ec4899" opacity="0.92" />
          <path d="M153,257 L142,274 L151,274 L147,288 L159,270 L150,270 Z" fill="#ffffff" />
          <path d="M90,278 C86,254 104,244 115,254 L117,300 C102,306 92,298 90,278 Z" fill={skin} stroke={INK} strokeWidth="4.5" />
          <path d="M210,278 C214,254 196,244 185,254 L183,300 C198,306 208,298 210,278 Z" fill={skin} stroke={INK} strokeWidth="4.5" />
        </g>
      );
    }
    if (pose.expr === "shock" && p === "none") {
      // Dynamic hands raised near jaw/temples in panic!
      return (
        <g>
          <path d="M54,282 C34,250 38,200 66,184 L82,216 L68,268 Z" fill={hoodCol} stroke={INK} strokeWidth="5" />
          <path d="M246,282 C266,250 262,200 234,184 L218,216 L232,268 Z" fill={hoodCol} stroke={INK} strokeWidth="5" />
          <circle cx="68" cy="186" r="14" fill={skin} stroke={INK} strokeWidth="4.5" />
          <circle cx="232" cy="186" r="14" fill={skin} stroke={INK} strokeWidth="4.5" />
        </g>
      );
    }
    if (p === "phone") {
      return (
        <g>
          {/* Tilted arm holding glowing low-battery phone */}
          <path d="M210,248 C236,244 252,274 236,304 L196,302 Z" fill={hoodCol} stroke={INK} strokeWidth="5" />
          <g transform="translate(216, 220) rotate(10)">
            <rect x="0" y="0" width="42" height="68" rx="8" fill="#0f172a" stroke={INK} strokeWidth="4.5" />
            <rect x="5" y="7" width="32" height="50" rx="4" fill="#ef4444" opacity="0.88" />
            <text x="21" y="38" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">1%</text>
          </g>
        </g>
      );
    }
    if (p === "coffee_pair") {
      return (
        <g>
          {[56, 244].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 256)`}>
              <path d="M-16,-20 L16,-20 L12,24 L-12,24 Z" fill="#fef3c7" stroke={INK} strokeWidth="4" />
              <rect x="-13" y="-4" width="26" height="15" fill="#92400e" stroke={INK} strokeWidth="2.5" />
              <rect x="-19" y="-26" width="38" height="8" rx="3" fill="#fff" stroke={INK} strokeWidth="3.5" />
            </g>
          ))}
        </g>
      );
    }
    return null;
  };

  return (
    <svg width="300" height="360" viewBox="0 0 300 360" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id={`skinGrad_${uid}`} cx="42%" cy="35%" r="68%">
          <stop offset="0%" stopColor={skin} />
          <stop offset="70%" stopColor={skin} />
          <stop offset="100%" stopColor={skinShade} />
        </radialGradient>
        <linearGradient id={`hoodGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={hoodLight} />
          <stop offset="100%" stopColor={hoodCol} />
        </linearGradient>
        {/* Subtle Phone Under-Glow Reflected Onto Chin & Cheeks */}
        <radialGradient id={`bounce_${uid}`} cx="50%" cy="95%" r="55%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity={phoneBounceLit ? "0.26" : "0"} />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform={`translate(${shakeX.toFixed(2)}, ${breathY.toFixed(2)})`}>
        {/* Shoulders / Layered Hoodie Torso */}
        <path
          d="M48,360 C50,248 78,220 150,220 C222,220 250,248 252,360 Z"
          fill={`url(#hoodGrad_${uid})`}
          stroke={INK}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* Neck Column & Chin Shadow */}
        <rect x="130" y="204" width="40" height="28" rx="10" fill={skinShade} stroke={INK} strokeWidth="4.5" />
        {/* Hoodie Rim Collar + Strings */}
        <path d="M92,226 Q150,262 208,226" fill="none" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
        <line x1="128" y1="244" x2="126" y2="298" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="172" y1="244" x2="174" y2="298" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" />

        {/* Ears w/ Inner Curve Detail */}
        <circle cx="65" cy="146" r="15" fill={skin} stroke={INK} strokeWidth="5" />
        <path d="M61,142 Q66,146 62,152" fill="none" stroke={skinShade} strokeWidth="3" strokeLinecap="round" />
        <circle cx="235" cy="146" r="15" fill={skin} stroke={INK} strokeWidth="5" />
        <path d="M239,142 Q234,146 238,152" fill="none" stroke={skinShade} strokeWidth="3" strokeLinecap="round" />

        {/* Stylized Rounded Jaw Cartoon Head Silhouette (not a compass circle!) */}
        <path
          d="M66,134 C66,58 234,58 234,134 C234,194 198,222 150,222 C102,222 66,194 66,134 Z"
          fill={`url(#skinGrad_${uid})`}
          stroke={INK}
          strokeWidth="5.5"
        />
        <path
          d="M66,134 C66,58 234,58 234,134 C234,194 198,222 150,222 C102,222 66,194 66,134 Z"
          fill={`url(#bounce_${uid})`}
        />

        {renderHairFront()}

        {/* Rosy Blush */}
        {(charDef.blush !== false || pose.expr === "crying") && (
          <g fill="#f48fb1" opacity="0.45">
            <ellipse cx="96" cy="168" rx="14" ry="7.5" />
            <ellipse cx="204" cy="168" rx="14" ry="7.5" />
          </g>
        )}

        {(pose.tears || pose.expr === "crying") && (
          <g fill="#bae6fd" stroke={INK} strokeWidth="3">
            <path d="M98,158 C89,174 90,188 99,188 C108,188 109,174 98,158 Z" />
            <path d="M202,158 C193,174 194,188 203,188 C212,188 213,174 202,158 Z" />
          </g>
        )}

        {renderEyes()}
        {renderBrows()}
        {renderMouth()}

        {pose.sweat && (
          <path d="M222,98 C212,118 214,134 224,134 C234,134 236,118 222,98 Z" fill="#7dd3fc" stroke={INK} strokeWidth="3.5" />
        )}

        {renderArmsAndProps()}
      </g>
    </svg>
  );
};
```

### `viral_studio/src/components/PropArt2D.tsx` (180 lines)
*Crisp vector prop library for zoom spotlight bubbles*

```typescript
import React from "react";
import { PropArtKind } from "../types/episode";

const INK = "#1b1829";

export const PropArt2D: React.FC<{ kind: PropArtKind; size?: number; badgeText?: string }> = ({
  kind,
  size = 150,
  badgeText,
}) => {
  const renderIcon = () => {
    switch (kind) {
      case "phone_alert":
        return (
          <g>
            <rect x="44" y="18" width="62" height="114" rx="12" fill="#1e293b" stroke={INK} strokeWidth="5" />
            <rect x="50" y="28" width="50" height="92" rx="6" fill="#0f172a" />
            <rect x="54" y="54" width="42" height="34" rx="8" fill="#e11d48" stroke={INK} strokeWidth="3" />
            <text x="75" y="77" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="900">!</text>
          </g>
        );
      case "cash_stack":
        return (
          <g>
            <rect x="20" y="56" width="110" height="54" rx="8" fill="#15803d" stroke={INK} strokeWidth="5" />
            <rect x="20" y="42" width="110" height="54" rx="8" fill="#22c55e" stroke={INK} strokeWidth="5" />
            <rect x="64" y="42" width="22" height="54" fill="#fef08a" stroke={INK} strokeWidth="3.5" />
            <circle cx="75" cy="69" r="13" fill="#4ade80" stroke={INK} strokeWidth="3.5" />
            <text x="75" y="74" textAnchor="middle" fill={INK} fontSize="16" fontWeight="900">$</text>
          </g>
        );
      case "coffee_pair":
        return (
          <g>
            {[48, 102].map((cx, i) => (
              <g key={i} transform={`translate(${cx}, 80)`}>
                <path d="M-18,-26 L18,-26 L13,28 L-13,28 Z" fill="#fef3c7" stroke={INK} strokeWidth="4.5" />
                <rect x="-15" y="-6" width="30" height="18" fill="#92400e" stroke={INK} strokeWidth="3" />
                <rect x="-21" y="-33" width="42" height="9" rx="4" fill="#f8fafc" stroke={INK} strokeWidth="4" />
                <path d="M-6,-42 Q-10,-52 -3,-58 M6,-40 Q2,-50 9,-56" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
              </g>
            ))}
          </g>
        );
      case "pizza_slice":
        return (
          <g>
            <path d="M32,115 L75,26 L118,115 Z" fill="#facc15" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M27,112 Q75,130 123,112 L117,98 Q75,112 33,98 Z" fill="#d97706" stroke={INK} strokeWidth="4.5" />
            <circle cx="74" cy="70" r="10" fill="#dc2626" stroke={INK} strokeWidth="3" />
            <circle cx="58" cy="95" r="8" fill="#dc2626" stroke={INK} strokeWidth="3" />
            <circle cx="90" cy="92" r="8" fill="#dc2626" stroke={INK} strokeWidth="3" />
          </g>
        );
      case "controller":
        return (
          <g>
            <path d="M26,70 C20,48 48,40 62,54 L88,54 C102,40 130,48 124,70 L132,102 C134,116 116,122 106,108 L94,92 L56,92 L44,108 C34,122 16,116 18,102 Z" fill="#334155" stroke={INK} strokeWidth="5" />
            <path d="M40,68 H54 M47,61 V75" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
            <circle cx="102" cy="64" r="4.5" fill="#38bdf8" />
            <circle cx="112" cy="72" r="4.5" fill="#f43f5e" />
            <circle cx="102" cy="80" r="4.5" fill="#22c55e" />
            <circle cx="92" cy="72" r="4.5" fill="#facc15" />
          </g>
        );
      case "cracked_soap":
        return (
          <g>
            <rect x="28" y="42" width="94" height="62" rx="18" fill="#e7d39c" stroke={INK} strokeWidth="5" />
            <path d="M45,44 L62,68 L52,102 M86,44 L76,72 L98,90" fill="none" stroke="#854d0e" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case "washing_machine":
        return (
          <g>
            <rect x="28" y="20" width="94" height="110" rx="10" fill="#e2e8f0" stroke={INK} strokeWidth="5" />
            <line x1="28" y1="42" x2="122" y2="42" stroke={INK} strokeWidth="4" />
            <rect x="82" y="26" width="30" height="10" rx="3" fill="#22c55e" stroke={INK} strokeWidth="2.5" />
            <circle cx="75" cy="84" r="30" fill="#94a3b8" stroke={INK} strokeWidth="4.5" />
            <circle cx="75" cy="84" r="20" fill="#0f172a" stroke={INK} strokeWidth="3.5" />
            <ellipse cx="69" cy="86" rx="11" ry="7" fill="#fef3c7" />
          </g>
        );
      case "sticky_note":
        return (
          <g transform="rotate(-4 75 75)">
            <rect x="28" y="28" width="94" height="94" rx="4" fill="#fef08a" stroke={INK} strokeWidth="5" />
            <line x1="42" y1="54" x2="106" y2="54" stroke="#ca8a04" strokeWidth="4" strokeLinecap="round" />
            <text x="75" y="92" textAnchor="middle" fill="#dc2626" fontSize="28" fontWeight="900">{badgeText || "NO."}</text>
          </g>
        );
      case "fridge":
        return (
          <g>
            <rect x="34" y="18" width="82" height="114" rx="10" fill="#f1f5f9" stroke={INK} strokeWidth="5" />
            <line x1="34" y1="56" x2="116" y2="56" stroke={INK} strokeWidth="4" />
            <line x1="98" y1="30" x2="98" y2="46" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="98" y1="68" x2="98" y2="96" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      case "envelope":
        return (
          <g>
            <rect x="22" y="42" width="106" height="68" rx="8" fill="#ffffff" stroke={INK} strokeWidth="5" />
            <path d="M24,45 L75,84 L126,45" fill="none" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
        );
      case "alarm_clock":
        return (
          <g>
            <circle cx="75" cy="78" r="42" fill="#f8fafc" stroke={INK} strokeWidth="5" />
            <circle cx="75" cy="78" r="34" fill="#0f172a" />
            <text x="75" y="86" textAnchor="middle" fill="#f43f5e" fontSize="20" fontWeight="900" fontFamily="monospace">
              {badgeText || "11:14"}
            </text>
          </g>
        );
      case "car_sedan":
        return (
          <g>
            <path d="M22,86 L34,58 L102,56 L124,78 L132,96 L18,96 Z" fill="#1e293b" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M40,62 L96,60 L110,76 L34,76 Z" fill="#38bdf8" stroke={INK} strokeWidth="3.5" />
            <circle cx="42" cy="98" r="13" fill="#0f172a" stroke={INK} strokeWidth="4" />
            <circle cx="108" cy="98" r="13" fill="#0f172a" stroke={INK} strokeWidth="4" />
            <rect x="122" y="82" width="10" height="8" rx="2" fill="#fef08a" />
          </g>
        );
      case "key_fob":
      case "ring_box":
        return (
          <g>
            <rect x="34" y="46" width="82" height="66" rx="12" fill="#be123c" stroke={INK} strokeWidth="5" />
            <circle cx="75" cy="68" r="16" fill="none" stroke="#fde047" strokeWidth="6" />
            <polygon points="75,42 84,54 66,54" fill="#bae6fd" stroke={INK} strokeWidth="3" />
          </g>
        );
      case "dog_cute":
        return (
          <g>
            <ellipse cx="75" cy="90" rx="34" ry="20" fill="#c28550" stroke={INK} strokeWidth="4.5" />
            <circle cx="104" cy="64" r="20" fill="#c28550" stroke={INK} strokeWidth="4.5" />
            <ellipse cx="94" cy="66" rx="6" ry="12" fill="#7c4a26" stroke={INK} strokeWidth="3" />
            <circle cx="110" cy="60" r="3" fill={INK} />
            <circle cx="122" cy="66" r="4" fill={INK} />
          </g>
        );
      case "toothbrush":
        return (
          <g transform="rotate(-28 75 75)">
            <rect x="24" y="68" width="102" height="14" rx="7" fill="#38bdf8" stroke={INK} strokeWidth="4.5" />
            <rect x="92" y="52" width="30" height="16" rx="4" fill="#f8fafc" stroke={INK} strokeWidth="4" />
          </g>
        );
      case "dumbbell":
        return (
          <g>
            <rect x="44" y="69" width="62" height="12" fill="#94a3b8" stroke={INK} strokeWidth="4" />
            <rect x="28" y="48" width="18" height="54" rx="5" fill="#1e293b" stroke={INK} strokeWidth="4.5" />
            <rect x="104" y="48" width="18" height="54" rx="5" fill="#1e293b" stroke={INK} strokeWidth="4.5" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="28" y="34" width="94" height="82" rx="14" fill="#334155" stroke={INK} strokeWidth="5" />
            <circle cx="75" cy="75" r="22" fill="#facc15" stroke={INK} strokeWidth="4" />
            <text x="75" y="82" textAnchor="middle" fill={INK} fontSize="20" fontWeight="900">
              {badgeText ? badgeText.slice(0, 6) : "?"}
            </text>
          </g>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 150 150" style={{ overflow: "visible" }}>
      {renderIcon()}
    </svg>
  );
};
```

### `viral_studio/src/components/CreamCards.tsx` (313 lines)
*Minimal warm-cream editorial break cards (`CreamStatView`, `EmailCardView` w/ animated stamp, `MathForkView`)*

```typescript
import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { StoryShot } from "../types/episode";

const PAPER_BG = "#F3EFE4";
const INK = "#161322";

export const CreamStatView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.creamStat;
  if (!data) return null;

  const rel = frame - shot.startFrame;
  const pop = spring({ frame: rel, fps, config: { damping: 14, stiffness: 170 } });
  const lit = data.progressCount ?? 0;
  const maxSegs = data.progressMax ?? 14;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: PAPER_BG,
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "120px 64px 310px 64px",
        gap: 24,
      }}
    >
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 6,
          color: "#6b7280",
          textTransform: "uppercase",
          textAlign: "center",
          opacity: pop,
        }}
      >
        {data.eyebrow}
      </div>

      {data.badgePill && (
        <div
          style={{
            backgroundColor: data.badgePill.color,
            color: "#ffffff",
            fontFamily: FONT_DISPLAY,
            fontSize: 54,
            fontWeight: 700,
            padding: "10px 44px",
            borderRadius: 12,
            transform: `rotate(-3deg) scale(${pop})`,
          }}
        >
          {data.badgePill.text}
        </div>
      )}

      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: data.heroValue.length > 6 ? 120 : 185,
          fontWeight: 700,
          color: data.heroColor ?? INK,
          letterSpacing: -5,
          lineHeight: 0.95,
          transform: `scale(${interpolate(pop, [0, 1], [0.84, 1])})`,
          textAlign: "center",
        }}
      >
        {data.heroValue}
      </div>

      {data.subValue && (
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 30,
            fontWeight: 800,
            color: "#52525b",
            letterSpacing: 3,
            opacity: pop,
            textTransform: "uppercase",
          }}
        >
          {data.subValue}
        </div>
      )}

      {lit > 0 && (
        <div style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
          {Array.from({ length: maxSegs }).map((_, idx) => {
            const on = idx < lit;
            return (
              <div
                key={idx}
                style={{
                  width: 34,
                  height: 36,
                  borderRadius: 5,
                  backgroundColor: on ? "#22c55e" : "#e5e7eb",
                  border: `2.5px solid ${INK}`,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export const EmailCardView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.emailCard;
  if (!data) return null;

  const rel = frame - shot.startFrame;
  const cardPop = spring({ frame: rel, fps, config: { damping: 14, stiffness: 150 } });
  const stampStart = data.stampFrame ?? shot.startFrame + 24;
  const stampPop = spring({ frame: Math.max(0, frame - stampStart), fps, config: { damping: 11, stiffness: 210 } });
  const showStamp = frame >= stampStart;
  const stampCol = data.stampColor ?? "#dc2626";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: PAPER_BG,
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "100px 64px 280px 64px",
        gap: 28,
      }}
    >
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: 5,
          color: "#71717a",
          textTransform: "uppercase",
        }}
      >
        {data.eyebrow}
      </div>

      <div
        style={{
          width: "100%",
          backgroundColor: "#ffffff",
          borderRadius: 28,
          border: "2px solid #e4dfd4",
          boxShadow: "0 26px 65px rgba(0,0,0,0.08)",
          overflow: "hidden",
          transform: `translateY(${interpolate(cardPop, [0, 1], [32, 0])}px) scale(${cardPop})`,
        }}
      >
        <div
          style={{
            backgroundColor: "#f7f4ec",
            padding: "16px 28px",
            borderBottom: "2px solid #ebe6db",
            display: "flex",
            justifyContent: "space-between",
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: 2,
            color: "#71717a",
          }}
        >
          <span>{data.from.toUpperCase()}</span>
          <span>12:00 PM</span>
        </div>

        <div style={{ padding: "42px 34px 48px 34px", textAlign: "center" }}>
          <div
            style={{
              fontFamily: FONT_DISPLAY,
              fontSize: 56,
              fontWeight: 700,
              color: INK,
              lineHeight: 1.08,
              letterSpacing: -1,
            }}
          >
            {data.subject}
          </div>

          {showStamp && (
            <div style={{ marginTop: 34, display: "flex", justifyContent: "center" }}>
              <div
                style={{
                  border: `5px solid ${stampCol}`,
                  backgroundColor: `${stampCol}14`,
                  color: stampCol,
                  fontFamily: FONT_MONO,
                  padding: "12px 44px",
                  borderRadius: 12,
                  fontSize: 56,
                  fontWeight: 800,
                  letterSpacing: 5,
                  transform: `rotate(-7deg) scale(${interpolate(stampPop, [0, 1], [1.6, 1])})`,
                  opacity: stampPop,
                }}
              >
                {data.stampText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const MathForkView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.mathFork;
  if (!data) return null;

  const rel = frame - shot.startFrame;
  const popA = spring({ frame: rel, fps, config: { damping: 14, stiffness: 145 } });
  const popB = spring({ frame: Math.max(0, rel - 12), fps, config: { damping: 14, stiffness: 145 } });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: PAPER_BG,
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "100px 64px 270px 64px",
        gap: 30,
      }}
    >
      <div style={{ fontFamily: FONT_MONO, fontSize: 20, fontWeight: 800, letterSpacing: 5, color: "#71717a" }}>
        {data.eyebrow}
      </div>

      {[
        { card: data.optionA, pop: popA },
        { card: data.optionB, pop: popB },
      ].map(({ card, pop }, idx) => (
        <div
          key={idx}
          style={{
            width: "100%",
            backgroundColor: "#ffffff",
            borderRadius: 26,
            border: "2px solid #e4dfd4",
            padding: "28px 30px 34px 30px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.06)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            opacity: pop,
            transform: `translateY(${interpolate(pop, [0, 1], [24, 0])}px)`,
          }}
        >
          <div
            style={{
              backgroundColor: card.color,
              color: "#ffffff",
              fontFamily: FONT_MONO,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 3,
              padding: "7px 32px",
              borderRadius: 10,
              transform: `rotate(${idx === 0 ? -2 : 2}deg)`,
              marginBottom: 6,
            }}
          >
            {card.tag}
          </div>
          {card.lines.slice(0, 2).map((ln, lIdx) => (
            <div
              key={lIdx}
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: 42,
                fontWeight: 700,
                color: lIdx === 1 ? card.color : INK,
                textAlign: "center",
              }}
            >
              {ln}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
```

### `viral_studio/src/components/PhoneAndCommentUI.tsx` (244 lines)
*iOS notifications, iMessage threads, bank transfer tap screens & comment cards*

```typescript
import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { StoryShot } from "../types/episode";

export const PhoneUiView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.phoneUi;
  if (!data) return null;

  const rel = frame - shot.startFrame;
  const phonePop = spring({ frame: rel, fps, config: { damping: 14, stiffness: 150 } });
  const accent = data.accent ?? "#e11d74";

  if (data.mode === "notification") {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 48%, #211734 0%, #090710 76%)",
          fontFamily: FONT_UI,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "80px 58px 250px 58px",
          gap: 24,
        }}
      >
        <div
          style={{
            width: "100%",
            backgroundColor: "#f5f1e6",
            borderRadius: 30,
            padding: "28px 30px",
            display: "flex",
            alignItems: "center",
            gap: 22,
            border: "4px solid #161322",
            boxShadow: `0 26px 70px ${accent}50`,
            transform: `scale(${phonePop})`,
          }}
        >
          <div
            style={{
              width: 82,
              height: 82,
              borderRadius: 20,
              backgroundColor: accent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontFamily: FONT_MONO,
              fontSize: 32,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            {data.appName.slice(0, 2).toUpperCase()}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 17, fontWeight: 800, color: "#71717a", letterSpacing: 2 }}>
              {data.appName.toUpperCase()} · NOW
            </div>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 44, fontWeight: 700, color: "#161322", lineHeight: 1.08 }}>
              {data.primaryText}
            </div>
            {data.secondaryText && (
              <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 800, color: accent, marginTop: 4 }}>
                {data.secondaryText.toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const tapStart = data.tapFrame ?? shot.startFrame + 28;
  const tapPop = spring({ frame: Math.max(0, frame - tapStart), fps, config: { damping: 10, stiffness: 190 } });
  const isTapped = frame >= tapStart;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(circle at 50% 45%, #2b1840 0%, #0d0914 75%)",
        fontFamily: FONT_UI,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "85px 95px 250px 95px",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          maxHeight: 1120,
          backgroundColor: data.mode === "imessage" ? "#ffffff" : "#111622",
          borderRadius: 58,
          border: "14px solid #18181b",
          boxShadow: "0 35px 90px rgba(0,0,0,0.7)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
          transform: `translateY(${interpolate(phonePop, [0, 1], [60, 0])}px) scale(${interpolate(phonePop, [0, 1], [0.92, 1])})`,
        }}
      >
        <div style={{ width: 170, height: 36, borderRadius: 20, backgroundColor: "#09090b", margin: "18px auto 12px auto", flexShrink: 0 }} />

        {data.mode === "imessage" ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "10px 28px 32px 28px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, paddingBottom: 20, borderBottom: "2px solid #f1f5f9" }}>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 29,
                  backgroundColor: accent,
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: FONT_DISPLAY,
                  fontSize: 26,
                  fontWeight: 700,
                }}
              >
                {(data.contactName ?? "S")[0]}
              </div>
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a" }}>{data.contactName ?? data.appName}</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: "#64748b" }}>{data.contactSub ?? "NOW"}</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 28 }}>
              {(data.messages ?? []).slice(0, 3).map((msg, idx) => {
                const mStart = shot.startFrame + (msg.delayFrames ?? idx * 18);
                if (frame < mStart) return null;
                const mPop = spring({ frame: frame - mStart, fps, config: { damping: 14, stiffness: 160 } });
                const isMe = msg.sender === "me";
                return (
                  <div
                    key={idx}
                    style={{
                      alignSelf: isMe ? "flex-end" : "flex-start",
                      backgroundColor: isMe ? "#0284c7" : "#e5e7eb",
                      color: isMe ? "#ffffff" : "#111827",
                      padding: "18px 26px",
                      borderRadius: 26,
                      maxWidth: "85%",
                      fontSize: 32,
                      fontWeight: 700,
                      lineHeight: 1.25,
                      transform: `scale(${mPop})`,
                      transformOrigin: isMe ? "right bottom" : "left bottom",
                    }}
                  >
                    {msg.text}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "36px 32px 58px 32px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 5, color: "#94a3b8", fontWeight: 700 }}>
                {data.appName.toUpperCase()}
              </div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 82, fontWeight: 700, color: "#ffffff", letterSpacing: -2, marginTop: 22 }}>
                {data.balance ?? "$10,000"}
              </div>
            </div>

            <div style={{ width: "100%", backgroundColor: "#1b2234", borderRadius: 24, padding: "26px 24px", textAlign: "center", border: "2px solid #2b354f" }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 34, fontWeight: 700, color: "#f8fafc" }}>{data.primaryText}</div>
            </div>

            <div style={{ width: "100%", position: "relative" }}>
              <div
                style={{
                  width: "100%",
                  backgroundColor: accent,
                  color: "#ffffff",
                  padding: "24px 0",
                  borderRadius: 46,
                  fontFamily: FONT_DISPLAY,
                  fontSize: 36,
                  fontWeight: 700,
                  letterSpacing: 3,
                  textAlign: "center",
                  transform: `scale(${isTapped ? 0.94 : 1})`,
                }}
              >
                {data.ctaLabel ?? "SEND"}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const CommentCardOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const c = shot.commentCard;
  if (!c) return null;

  const pop = spring({ frame: frame - shot.startFrame, fps, config: { damping: 14, stiffness: 150 } });
  return (
    <div
      style={{
        position: "absolute",
        top: 230,
        left: 58,
        right: 58,
        backgroundColor: "#f8fafc",
        borderRadius: 24,
        border: "4px solid #1e293b",
        fontFamily: FONT_UI,
        padding: "24px 28px",
        boxShadow: "0 20px 55px rgba(0,0,0,0.45)",
        transform: `scale(${pop})`,
        zIndex: 25,
      }}
    >
      <div style={{ fontSize: 34, fontWeight: 800, color: "#0f172a", lineHeight: 1.25 }}>
        {c.commentText}
      </div>
      <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 18, fontWeight: 800, color: "#64748b" }}>
        <span>TOP COMMENT · {c.username}</span>
        <span style={{ color: "#e11d48", fontSize: 22 }}>♥ {c.likes}</span>
      </div>
    </div>
  );
};
```

### `viral_studio/src/components/SpeechAndOverlay.tsx` (457 lines)
*Top HUD pills, Zoom bubbles w/ bottom badges, doorway Speech bubbles, SplitCompare & ClimaxFork + Flexbox captions*

```typescript
import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FONT_CAPTION, FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { CaptionPage, CharacterDef, StoryShot } from "../types/episode";
import { PropArt2D } from "./PropArt2D";
import { ToonCharacter2D } from "./ToonCharacter2D";

export const TopTrackerHud: React.FC<{ shot: StoryShot }> = ({ shot }) => {
  const pills = shot.hudPills;
  if (!pills || pills.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 52,
        left: 38,
        right: 38,
        display: "flex",
        justifyContent: pills.length === 1 ? "center" : "space-between",
        gap: 12,
        zIndex: 30,
        pointerEvents: "none",
      }}
    >
      {pills.slice(0, 3).map((p, idx) => (
        <div
          key={idx}
          style={{
            backgroundColor: "rgba(14, 12, 24, 0.78)",
            border: "1.5px solid rgba(255,255,255,0.14)",
            borderRadius: 999,
            padding: "9px 22px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            backdropFilter: "blur(8px)",
            boxShadow: "0 8px 22px rgba(0,0,0,0.35)",
          }}
        >
          <div style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.accent ?? "#ffffff" }} />
          <span style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: "#94a3b8", letterSpacing: 1 }}>
            {p.label.toUpperCase()}
          </span>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 25, fontWeight: 700, color: p.accent ?? "#ffffff" }}>
            {p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export const ZoomBubbleOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const zb = shot.zoomBubble;
  if (!zb) return null;

  const start = zb.appearFrame ?? shot.startFrame + 8;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 12, stiffness: 170 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 255,
        left: "50%",
        transform: `translate(-50%, 0) scale(${pop})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        zIndex: 24,
      }}
    >
      <div
        style={{
          width: 270,
          height: 270,
          borderRadius: 135,
          backgroundColor: "#d9f0ea",
          border: "8px solid #161322",
          boxShadow: "0 20px 55px rgba(0,0,0,0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <PropArt2D kind={zb.prop} size={188} badgeText={zb.badge} />
      </div>
      {zb.label && (
        <div
          style={{
            backgroundColor: "#161322",
            color: "#fde047",
            border: "2.5px solid #f43f5e",
            borderRadius: 999,
            padding: "9px 28px",
            fontFamily: FONT_MONO,
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: 1.5,
            whiteSpace: "nowrap",
            boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
          }}
        >
          {zb.label}
        </div>
      )}
    </div>
  );
};

export const SpeechBubbleOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const sb = shot.speechBubble;
  if (!sb) return null;

  const start = sb.appearFrame ?? shot.startFrame + 6;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 13, stiffness: 185 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 175,
        left: 72,
        right: 72,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `scale(${pop})`,
        zIndex: 28,
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          border: "6px solid #161322",
          borderRadius: 34,
          padding: "24px 36px",
          fontFamily: FONT_DISPLAY,
          fontSize: 50,
          fontWeight: 700,
          color: "#161322",
          textAlign: "center",
          lineHeight: 1.12,
          boxShadow: "0 18px 44px rgba(0,0,0,0.35)",
        }}
      >
        {sb.text}
      </div>
      <svg width="56" height="34" viewBox="0 0 56 34" style={{ marginTop: -4 }}>
        <polygon points="10,0 46,0 28,32" fill="#ffffff" stroke="#161322" strokeWidth="6" strokeLinejoin="round" />
        <line x1="12" y1="2" x2="44" y2="2" stroke="#ffffff" strokeWidth="7" />
      </svg>
    </div>
  );
};

export const CornerTagBadge: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const ct = shot.cornerTag;
  if (!ct) return null;

  const start = ct.appearFrame ?? shot.startFrame + 4;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 14, stiffness: 160 } });
  const bg = ct.accent ?? "#e11d74";

  return (
    <div
      style={{
        position: "absolute",
        bottom: 255,
        left: 34,
        backgroundColor: bg,
        padding: "12px 24px",
        borderRadius: 12,
        border: "3px solid #161322",
        boxShadow: "0 14px 36px rgba(0,0,0,0.45)",
        transform: `translateX(${interpolate(pop, [0, 1], [-80, 0])}px)`,
        opacity: pop,
        zIndex: 29,
      }}
    >
      <div style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800, color: "#fff1f2", letterSpacing: 1.5 }}>
        {ct.tag.toUpperCase()}
      </div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 28, fontWeight: 700, color: "#ffffff", marginTop: 2 }}>
        {ct.text}
      </div>
    </div>
  );
};

export const GhostPhoneOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const go = shot.ghostOverlay;
  if (!go) return null;

  const start = go.appearFrame ?? shot.startFrame + 16;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 14, stiffness: 130 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 520,
        left: "50%",
        width: 500,
        padding: "32px 26px",
        borderRadius: 38,
        backgroundColor: "rgba(18, 16, 30, 0.45)",
        border: "3px solid rgba(255,255,255,0.22)",
        backdropFilter: "blur(6px)",
        transform: `translate(-50%, 0) scale(${pop})`,
        opacity: interpolate(pop, [0, 1], [0, 0.92]),
        textAlign: "center",
        zIndex: 26,
      }}
    >
      <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 4, color: "#cbd5e1", fontWeight: 800 }}>
        {go.appName.toUpperCase()}
      </div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 78, fontWeight: 700, color: "#ffffff", marginTop: 10 }}>
        {go.mainText}
      </div>
      <div style={{ fontFamily: FONT_UI, fontSize: 24, fontWeight: 700, color: go.accent ?? "#f472b6", marginTop: 6 }}>
        {go.subText}
      </div>
    </div>
  );
};

export const SplitCompareView: React.FC<{
  shot: StoryShot;
  cast: Record<string, CharacterDef>;
  frame: number;
}> = ({ shot, cast, frame }) => {
  const sp = shot.splitCompare;
  if (!sp) return null;

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", fontFamily: FONT_UI }}>
      {[sp.left, sp.right].map((side, idx) => {
        const cDef = cast[side.actor.castId] ?? Object.values(cast)[0];
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              backgroundColor: side.bg,
              borderRight: idx === 0 ? "5px solid #fde047" : "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "190px 24px 230px 24px",
              position: "relative",
            }}
          >
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 52, fontWeight: 700, color: side.accent, textAlign: "center", lineHeight: 1.05 }}>
              {side.title}
            </div>
            {side.subtitle && (
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 22,
                  fontWeight: 800,
                  color: "#e2e8f0",
                  backgroundColor: "rgba(0,0,0,0.35)",
                  padding: "7px 20px",
                  borderRadius: 999,
                  marginTop: 14,
                  textAlign: "center",
                }}
              >
                {side.subtitle}
              </div>
            )}
            {cDef && (
              <div style={{ marginTop: 58, transform: `scale(${(side.actor.scale ?? 1.0) * 1.45})` }}>
                <ToonCharacter2D charDef={cDef} pose={side.actor} frame={frame} />
              </div>
            )}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 155,
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "#0d0b14",
          border: "3px solid #facc15",
          borderRadius: 999,
          padding: "10px 36px",
          fontFamily: FONT_MONO,
          fontSize: 28,
          fontWeight: 800,
          color: "#facc15",
          letterSpacing: 2,
          whiteSpace: "nowrap",
          boxShadow: "0 12px 32px rgba(0,0,0,0.7)",
        }}
      >
        {sp.topPrompt}
      </div>
    </div>
  );
};

export const ClimaxForkPills: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const cf = shot.climaxFork;
  if (!cf) return null;

  const start = cf.appearFrame ?? shot.startFrame + 8;
  const pop = spring({ frame: Math.max(0, frame - start), fps, config: { damping: 12, stiffness: 165 } });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 228,
        left: 52,
        right: 52,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
        zIndex: 32,
        opacity: pop,
        transform: `scale(${pop})`,
      }}
    >
      <div
        style={{
          flex: 1,
          backgroundColor: cf.leftChoice.bg,
          color: cf.leftChoice.textColor,
          padding: "22px 16px",
          borderRadius: 20,
          fontFamily: FONT_DISPLAY,
          fontSize: 36,
          fontWeight: 700,
          textAlign: "center",
          letterSpacing: 1,
          whiteSpace: "nowrap",
          boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
        }}
      >
        {cf.leftChoice.label}
      </div>
      <div style={{ fontFamily: FONT_UI, fontSize: 30, fontWeight: 700, color: "#cbd5e1", fontStyle: "italic" }}>or</div>
      <div
        style={{
          flex: 1,
          backgroundColor: cf.rightChoice.bg,
          color: cf.rightChoice.textColor,
          padding: "22px 16px",
          borderRadius: 20,
          fontFamily: FONT_DISPLAY,
          fontSize: 36,
          fontWeight: 700,
          textAlign: "center",
          letterSpacing: 1,
          whiteSpace: "nowrap",
          boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
        }}
      >
        {cf.rightChoice.label}
      </div>
    </div>
  );
};

export const ViralCaptions2D: React.FC<{
  pages: CaptionPage[];
  frame: number;
  lightMode: boolean;
}> = ({ pages, frame, lightMode }) => {
  const page = pages.find((p) => frame >= p.startFrame && frame < p.endFrame);
  if (!page || page.words.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 102,
        left: 54,
        right: 54,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: 22,
        rowGap: 6,
        zIndex: 40,
        pointerEvents: "none",
      }}
    >
      {page.words.map((w, idx) => {
        const isCurrent = frame >= w.startFrame && frame <= w.endFrame;
        const isPast = frame > w.endFrame;

        if (lightMode) {
          return (
            <span
              key={`${page.pageIndex}_${idx}`}
              style={{
                fontFamily: FONT_CAPTION,
                fontSize: 44,
                fontWeight: 900,
                color: isCurrent ? "#161322" : isPast ? "#52525b" : "#a1a1aa",
                transform: isCurrent ? "scale(1.06)" : "scale(1)",
              }}
            >
              {w.text}
            </span>
          );
        }

        const color = isCurrent
          ? "#facc15"
          : w.isHighlight
          ? "#38bdf8"
          : "#ffffff";

        return (
          <span
            key={`${page.pageIndex}_${idx}`}
            style={{
              fontFamily: FONT_CAPTION,
              fontSize: 50,
              fontWeight: 900,
              letterSpacing: 0.4,
              color,
              WebkitTextStroke: "3px #090d16",
              paintOrder: "stroke fill",
              textShadow: "0 5px 14px rgba(0,0,0,0.85)",
              transform: isCurrent ? "scale(1.08)" : "scale(1)",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
```

---

## SECTION 6: COMPLETE SOURCE CODE — PART B (`viral_director/` & SHARED DSP/QA ENGINE)

### `viral_director/story_director.py` (436 lines)
*Gemini 4 Hydrogen AI Storyteller & Multi-Mode Choreographer + strict 1-4 word schema normalizers*

```python
#!/usr/bin/env python3
"""
viral_director/story_director.py — Million-View Short-Form Storyteller & Multi-Mode 2D Choreographer.
Trained directly on high-retention interactive storytelling patterns (rapid 2.5-4.5s cuts alternating
between 2D character stages, cream typography punch cards, phone UI threads/notifications, stamped
emails, zoom prop bubbles, doorway speech bubbles, and split/climax viewer decision forks).
"""
import json
import os
import re
import time
import requests
from dotenv import load_dotenv

load_dotenv(r"e:\Reels\.env")

VALID_BACKDROPS = {"bedroom", "doorway", "kitchen", "bathroom", "street", "park", "store", "office", "subway", "void_glow"}
VALID_MOODS = {"dark_moody", "warm_morning", "day_bright", "tense_crimson", "cream_editorial"}
VALID_EXPRS = {"neutral", "shock", "worried", "crying", "smile", "smirk", "suspicious", "exhausted", "angry", "happy_closed"}
VALID_HAIRS = {"cap", "spiky", "bun", "neat", "beanie", "hood_up", "messy", "bald"}
VALID_PROPS = {"none", "phone", "phone_glow", "coffee_pair", "cash", "pizza", "bag", "toothbrush", "dumbbell", "ringbox", "controller", "soap"}
VALID_PROP_ARTS = {
    "phone_alert", "cash_stack", "coffee_pair", "pizza_slice", "controller", "cracked_soap",
    "washing_machine", "mirror", "fridge", "sticky_note", "car_sedan", "key_fob",
    "envelope", "alarm_clock", "bank_vault", "credit_card", "ring_box", "dumbbell",
    "toothbrush", "dog_cute", "puddle",
}
VALID_TEMPLATES = {"scene_character", "cream_stat", "phone_ui", "email_card", "comment_card", "math_fork", "split_compare", "climax_fork"}


SYSTEM_PROMPT = """You are a Top-0.1% Viral YouTube Shorts / Reels Interactive Fiction Director.
Your reels routinely cross 2M+ views because they NEVER look like boring 3D game tests or walls of text.
Instead, you pace tight human stories across **10 to 13 rapid, crisp 2D shots (2.5–5s each)** mixing:
- Moody illustrated 2D rooms & expressive characters (`scene_character`)
- Stark light cream typography/stat shock cuts (`cream_stat`)
- Hyper-relatable Smartphone Lockscreen / Notification / iMessage / Bank Transfer screens (`phone_ui`)
- Official Emails / Receipts stamped PAID or DENIED (`email_card`)
- Zoomed Circular Object Gag Bubbles (`zoomBubble`) & Doorway Confrontation Speech Bubbles (`speechBubble`)
- Viral Interactive Cliffhanger Forks (`climax_fork`, `math_fork`, or `split_compare`) ending on a real human dilemma ("Comment your choice — majority decides Episode 2!").

WRITING CRAFT RULES (NON-NEGOTIABLE):
1. Total length: **130 to 180 spoken words** across **10 to 13 tight beats** (`b1`..`b11` ~8 to 20 words per beat!).
2. Short, punchy human sentences! NO AI adjectives or bloated purple prose!
   Example cadence: "Midnight. Your phone buzzes." / "An app you never installed just deposited one dollar." / "Every morning, whatever is left... doubles."
3. Ground EVERY episode with **concrete relatable details** (pizza, overdue rent, 3% battery, coffee cups, screenshot of a text, a weird sticky note) + rising human stakes (a friend in trouble, a suspicious partner, a looming timer).
4. **NEVER keep the same visual template for 3 beats in a row!** Alternate sharply between DARK illustrated rooms (`scene_character`), LIGHT CREAM paper cards (`cream_stat` / `email_card` / `math_fork`), and UI mockups (`phone_ui`)!
5. **ULTRA-MINIMAL ON-SCREEN TEXT (CRITICAL):** Keep ALL cards, emails, split titles, fork buttons, and speech bubbles to **1 to 4 crisp words MAX** (e.g. `"$1,850 OVERDUE"`, `"CAR STALLED!"`, `"CALL 911"`). Let the voice narration carry full sentences—the visual card only punches the key shock!
6. Put 1–2 punchy words per beat in `highlightWords`.

ENUM CONSTRAINTS (USE EXACT SPELLING ONLY):
- `backdrop`: bedroom | doorway | kitchen | bathroom | street | park | store | office | subway | void_glow
- `mood`: dark_moody | warm_morning | day_bright | tense_crimson | cream_editorial
- `expr`: neutral | shock | worried | crying | smile | smirk | suspicious | exhausted | angry | happy_closed
- `hair`: cap | spiky | bun | neat | beanie | hood_up | messy | bald
- `held prop`: none | phone | phone_glow | coffee_pair | cash | pizza | bag | toothbrush | dumbbell | ringbox | controller | soap
- `zoomBubble.prop`: phone_alert | cash_stack | coffee_pair | pizza_slice | controller | cracked_soap | washing_machine | mirror | fridge | sticky_note | car_sedan | key_fob | envelope | alarm_clock | bank_vault | credit_card | ring_box | dumbbell | toothbrush | dog_cute | puddle
- `sfxTrigger`: none | phone_buzz | pop | stamp | whoosh | knock | cash_ding | sting

OUTPUT STRICT JSON ONLY matching this exact schema:
{
  "episodeId": "short_slug",
  "title": "Catchy Series Episode Title",
  "seriesLabel": "EPISODE 1",
  "scoreStyle": "story_pulse" | "thriller_mallets" | "quirky_marimba",
  "cast": {
    "you": {"name": "You", "skinTone": "#f4efe8", "hoodColor": "#2c353d", "hairColor": "#4a3022", "hair": "cap", "glasses": "none", "blush": true},
    "friend": {"name": "Sam", "skinTone": "#f5e8df", "hoodColor": "#7f1d1d", "hairColor": "#5b3b28", "hair": "spiky", "glasses": "none", "blush": true}
  },
  "beats": [
    {
      "beatId": "b1",
      "narration": "Short punchy spoken text for this beat.",
      "highlightWords": ["WORD1"],
      "template": "scene_character",
      "sfxTrigger": "phone_buzz",
      "hudPills": [{"label": "BALANCE", "value": "$1", "accent": "#4ade80"}],
      "backdrop": "bedroom",
      "mood": "dark_moody",
      "topTitle": {"eyebrow": "EPISODE 1", "headline": "HOOK TITLE"},
      "actors": [
        {"castId": "you", "x": 0, "scale": 1.0, "expr": "shock", "prop": "phone_glow", "facing": "front", "speaking": false}
      ],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    }
  ]
}"""


def _extract_json(raw_text: str) -> dict:
    txt = raw_text.strip()
    if txt.startswith("```"):
        txt = re.sub(r"^```(?:json)?\s*", "", txt)
        txt = re.sub(r"\s*```$", "", txt)
    try:
        return json.loads(txt)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", txt, re.DOTALL)
        if m:
            return json.loads(m.group(0))
        raise


def generate_viral_blueprint(topic: str = "", model: str = "gemini-4-hydrogen") -> dict:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY missing in e:\\Reels\\.env")

    models_to_try = [model]
    if model == "gemini-4-hydrogen":
        models_to_try.extend(["gemini-4-neon", "gemini-4-argon", "gemini-4-carbon", "gemini-3.1-pro-preview", "gemini-3-flash-preview"])

    premise_prompt = (
        f"TOPIC / PREMISE:\n{topic}\n\n"
        if topic.strip()
        else "INVENT A FRESH MILLION-VIEW ORIGINAL EPISODE 1 CONCEPT (for example: an uncanny app rule, a 30-day bet, a mysterious inheritance rule, a trapped late-night timer, or a viral social experiment) — NOT the 'Double Tomorrow 1 euro' story and NOT a recycled FBI USB story!\n\n"
    )
    user_prompt = (
        f"{premise_prompt}"
        "Direct an ultra-crisp 10-to-13-beat interactive Episode 1 Short using alternating visual templates "
        "(`scene_character`, `phone_ui`, `cream_stat`, `email_card`, `math_fork`, `climax_fork` / `split_compare`). "
        "Keep every beat punchy, human, humorous or suspenseful, and end on an irresistible Comment Your Choice dilemma!"
    )

    last_err = None
    for mdl in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{mdl}:generateContent?key={api_key}"
        payload = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {"temperature": 0.88, "responseMimeType": "application/json"},
        }
        for attempt in range(2):
            try:
                print(f"[ViralDirector] Requesting Episode blueprint from models/{mdl} (attempt {attempt + 1})...")
                resp = requests.post(url, json=payload, timeout=120)
                if resp.status_code == 200:
                    data = resp.json()
                    text = data["candidates"][0]["content"]["parts"][0]["text"]
                    bp = _extract_json(text)
                    bp["_modelUsed"] = mdl
                    print(f"[ViralDirector] Generated via models/{mdl}: {len(bp.get('beats', []))} beats.")
                    return bp
                last_err = f"HTTP {resp.status_code}: {resp.text[:220]}"
                print(f"[ViralDirector] models/{mdl} -> {resp.status_code}")
                if resp.status_code in (500, 503) and attempt == 0:
                    time.sleep(3)
                    continue
                break
            except Exception as exc:
                last_err = str(exc)
                if attempt == 0:
                    time.sleep(2)
                    continue
                break

    raise RuntimeError(f"All Gemini director models failed: {last_err}")


def _sanitize_actor(raw: dict, valid_cast_ids: list) -> dict:
    cid = raw.get("castId") or valid_cast_ids[0]
    if cid not in valid_cast_ids:
        cid = valid_cast_ids[0]
    expr = raw.get("expr", "neutral")
    if expr not in VALID_EXPRS:
        expr = "neutral"
    prop = raw.get("prop", "none")
    if prop not in VALID_PROPS:
        prop = "none"
    facing = raw.get("facing", "front")
    if facing not in ("front", "left", "right", "back_shoulder"):
        facing = "front"
    x_raw = float(raw.get("x", 0))
    # Auto-convert normalized meter/fraction offsets (-1..+1) into horizontal screen percentages (-24..+24)
    x_pct = x_raw * 44.0 if (abs(x_raw) <= 1.2 and x_raw != 0.0) else x_raw
    return {
        "castId": cid,
        "x": round(max(-32.0, min(32.0, x_pct)), 2),
        "y": float(raw.get("y", 0)),
        "scale": float(raw.get("scale", 1.0)),
        "expr": expr,
        "prop": prop,
        "facing": facing,
        "tears": bool(raw.get("tears", False)),
        "sweat": bool(raw.get("sweat", False)),
        "sparkles": bool(raw.get("sparkles", False)),
        "stinkLines": bool(raw.get("stinkLines", False)),
        "speaking": bool(raw.get("speaking", False)),
    }


def _normalize_cream_stat(raw: dict, title: str) -> dict:
    hero = str(raw.get("heroValue") or raw.get("bigStat") or raw.get("value") or "1%")
    sub = raw.get("subValue") or raw.get("subLabel") or raw.get("subtitle") or ""
    eyebrow = raw.get("eyebrow") or raw.get("tag") or title
    out = {"eyebrow": eyebrow, "heroValue": hero, "subValue": sub}
    for k in ("subtitle", "heroColor", "progressCount", "progressMax", "badgePill"):
        if raw.get(k) is not None:
            out[k] = raw[k]
    return out


def _normalize_phone_ui(raw: dict) -> dict:
    raw_mode = raw.get("mode") or raw.get("type") or "notification"
    if raw_mode in ("lockscreen_alert", "system_warning", "alert", "notification"):
        mode = "notification"
    elif raw_mode in ("imessage", "chat", "sms"):
        mode = "imessage"
    elif raw_mode in ("transfer", "bank", "pay"):
        mode = "transfer"
    else:
        mode = "notification"
    app_name = raw.get("appName") or raw.get("app") or "SYSTEM"
    primary = raw.get("primaryText") or raw.get("title") or raw.get("headline") or app_name
    secondary = raw.get("secondaryText") or raw.get("body") or raw.get("badge") or ""
    accent = raw.get("accent") or ("#ef4444" if "warn" in str(raw_mode).lower() or "critical" in str(secondary).lower() else "#e11d74")
    return {
        "mode": mode,
        "appName": str(app_name)[:14],
        "primaryText": " ".join(str(primary).split()[:4]),
        "secondaryText": " ".join(str(secondary).split()[:6]),
        "accent": accent,
        **({k: raw[k] for k in ("contactName", "contactSub", "balance", "messages", "ctaLabel") if raw.get(k) is not None}),
    }


def _normalize_email_card(raw: dict) -> dict:
    # Keep visual cards clean & ultra-minimal (huge headline + short meta, NO dense sentences!)
    subj = str(raw.get("subject") or "$1,850 OVERDUE")
    return {
        "eyebrow": raw.get("eyebrow") or "URGENT NOTICE",
        "inboxTag": raw.get("inboxTag") or "INBOX · 1 NEW",
        "from": raw.get("from") or "Landlord",
        "subject": " ".join(subj.split()[:4]),
        "body": "DUE 12:00 PM TODAY" if "12:00" in str(raw.get("body", "")) else " ".join(str(raw.get("body", "")).split()[:5]),
        "stampText": raw.get("stampText") or raw.get("stamp") or "OVERDUE",
        "stampColor": raw.get("stampColor") or "#dc2626",
    }


def _normalize_split_compare(raw: dict, valid_cast_ids: list) -> dict:
    hero_id = valid_cast_ids[0]
    if "left" in raw and "right" in raw:
        sc = dict(raw)
        for side_key in ("left", "right"):
            if "actor" in sc[side_key]:
                sc[side_key]["actor"] = _sanitize_actor(sc[side_key]["actor"], valid_cast_ids)
        return sc
    return {
        "topPrompt": raw.get("topPrompt") or "YOUR MOVE",
        "left": {
            "title": raw.get("leftTitle") or "CALL TOW",
            "subtitle": " ".join(str(raw.get("leftBody") or "LOSE $10,000").split()[:4]),
            "bg": "#310d17",
            "accent": "#fb7185",
            "actor": _sanitize_actor({"castId": hero_id, "expr": "worried", "prop": "phone", "sweat": True}, valid_cast_ids),
        },
        "right": {
            "title": raw.get("rightTitle") or "HOLD 1%",
            "subtitle": " ".join(str(raw.get("rightBody") or "KEEP $10,000").split()[:4]),
            "bg": "#0b291a",
            "accent": "#4ade80",
            "actor": _sanitize_actor({"castId": hero_id, "expr": "shock", "prop": "none"}, valid_cast_ids),
        },
    }


def _normalize_climax_fork(raw: dict) -> dict:
    if "leftChoice" in raw and "rightChoice" in raw:
        return dict(raw)
    opt_a = re.sub(r"^[AB]:\s*", "", str(raw.get("optionA") or "CALL NOW").split("(")[0].strip()).upper()
    opt_b = re.sub(r"^[AB]:\s*", "", str(raw.get("optionB") or "HOLD 1%").split("(")[0].strip()).upper()
    return {
        "eyebrow": raw.get("prompt") or "YOUR MOVE",
        "leftChoice": {"label": " ".join(opt_a.split()[:3]), "bg": "#ffffff", "textColor": "#18181b"},
        "rightChoice": {"label": " ".join(opt_b.split()[:3]), "bg": "#e11d74", "textColor": "#ffffff"},
    }


def compile_viral_manifest(
    blueprint: dict,
    alignment: dict,
    topic: str,
    audio_mix_rel: str = "audio/mix.wav",
    fps: int = 30,
) -> dict:
    raw_cast = blueprint.get("cast") or {}
    cast = {}
    for cid, cd in raw_cast.items():
        hair = cd.get("hair", "cap")
        if hair not in VALID_HAIRS:
            hair = "neat"
        glasses = cd.get("glasses", "none")
        if glasses not in ("none", "rect", "round", "shades"):
            glasses = "none"
        cast[cid] = {
            "id": cid,
            "name": cd.get("name", cid.title()),
            "skinTone": cd.get("skinTone", "#f4efe8"),
            "hoodColor": cd.get("hoodColor", "#2c353d"),
            "hairColor": cd.get("hairColor", "#5b3b28"),
            "hair": hair,
            "glasses": glasses,
            "headset": bool(cd.get("headset", False)),
            "blush": bool(cd.get("blush", True)),
        }
    if not cast:
        cast["you"] = {"id": "you", "name": "You", "skinTone": "#f4efe8", "hoodColor": "#2c353d", "hair": "cap", "glasses": "none", "blush": True}
    valid_cids = list(cast.keys())

    beat_ranges = alignment.get("beatRanges", {})
    beats = blueprint.get("beats", [])
    total_frames = int(alignment["totalFrames"])

    shots = []
    cur_start = 0
    for idx, b in enumerate(beats):
        bid = b["beatId"]
        br = beat_ranges.get(bid)
        if idx == len(beats) - 1:
            end_f = total_frames
        elif br:
            end_f = max(cur_start + 36, int(br["endFrame"]) + 2)
        else:
            end_f = min(total_frames, cur_start + max(45, total_frames // max(1, len(beats))))

        tpl = b.get("template", "scene_character")
        if tpl not in VALID_TEMPLATES:
            tpl = "scene_character"
        backdrop = b.get("backdrop", "bedroom")
        if backdrop not in VALID_BACKDROPS:
            backdrop = "bedroom"
        mood = b.get("mood", "dark_moody")
        if mood not in VALID_MOODS:
            mood = "dark_moody"

        is_light = tpl in ("cream_stat", "email_card", "math_fork")
        shot = {
            "id": f"shot_{idx + 1}_{bid}",
            "startFrame": cur_start,
            "endFrame": end_f,
            "beatId": bid,
            "template": tpl,
            "sfxTrigger": b.get("sfxTrigger", "none"),
            "captionTheme": "light_bg" if is_light else "dark_bg",
            "cameraZoom": b.get("cameraZoom", [1.0, 1.04]),
            "backdrop": backdrop,
            "mood": mood,
        }
        if not is_light and b.get("hudPills"):
            shot["hudPills"] = b["hudPills"][:3]
        if b.get("topTitle"):
            shot["topTitle"] = b["topTitle"]
        if b.get("actors"):
            actors = [_sanitize_actor(a, valid_cids) for a in b["actors"]]
            if len(actors) == 2 and abs(actors[0]["x"] - actors[1]["x"]) < 24:
                actors[0]["x"] = -20.0
                actors[1]["x"] = 20.0
            shot["actors"] = actors
        elif tpl == "climax_fork":
            shot["actors"] = [_sanitize_actor({"castId": valid_cids[0], "x": 0, "y": -4, "expr": "worried", "sweat": True}, valid_cids)]
        if b.get("zoomBubble"):
            zb = dict(b["zoomBubble"])
            if zb.get("prop") not in VALID_PROP_ARTS:
                zb["prop"] = "envelope"
            if zb.get("prop") == "alarm_clock" and not zb.get("badge") and zb.get("label"):
                tm = re.search(r"\b\d{1,2}:\d{2}\b", str(zb["label"]))
                if tm:
                    zb["badge"] = tm.group(0)
            zb["appearFrame"] = cur_start + 6
            shot["zoomBubble"] = zb
        if b.get("speechBubble"):
            sb = dict(b["speechBubble"])
            sb["text"] = " ".join(str(sb.get("text", "")).split()[:5])
            sb["appearFrame"] = cur_start + 5
            shot["speechBubble"] = sb
        if b.get("cornerTag"):
            ct = dict(b["cornerTag"])
            ct.setdefault("tag", "STATUS")
            ct["appearFrame"] = cur_start + 4
            shot["cornerTag"] = ct
        if b.get("ghostOverlay"):
            go = dict(b["ghostOverlay"])
            go["appearFrame"] = cur_start + max(10, int(0.42 * (end_f - cur_start)))
            shot["ghostOverlay"] = go
        if b.get("creamStat"):
            shot["creamStat"] = _normalize_cream_stat(b["creamStat"], blueprint.get("title", "STATUS"))
        if b.get("phoneUi"):
            pu = _normalize_phone_ui(b["phoneUi"])
            pu["tapFrame"] = cur_start + max(14, int(0.55 * (end_f - cur_start)))
            shot["phoneUi"] = pu
        if b.get("emailCard"):
            ec = _normalize_email_card(b["emailCard"])
            ec["stampFrame"] = cur_start + max(14, int(0.48 * (end_f - cur_start)))
            shot["emailCard"] = ec
        if b.get("commentCard"):
            shot["commentCard"] = b["commentCard"]
        if b.get("mathFork"):
            shot["mathFork"] = b["mathFork"]
        if b.get("splitCompare"):
            shot["splitCompare"] = _normalize_split_compare(b["splitCompare"], valid_cids)
        if b.get("climaxFork"):
            cf = _normalize_climax_fork(b["climaxFork"])
            cf["appearFrame"] = cur_start + 10
            shot["climaxFork"] = cf

        shots.append(shot)
        cur_start = end_f

    ep_id = re.sub(r"[^a-zA-Z0-9-]", "-", blueprint.get("episodeId", "viral-ep1")).lower()
    return {
        "episodeId": ep_id,
        "title": blueprint.get("title", "Viral Interactive Story"),
        "topic": topic,
        "seriesLabel": blueprint.get("seriesLabel", "EPISODE 1"),
        "scoreStyle": blueprint.get("scoreStyle", "story_pulse"),
        "fps": fps,
        "width": 1080,
        "height": 1920,
        "totalDurationSec": alignment["totalDurationSec"],
        "totalFrames": total_frames,
        "audioMixFile": audio_mix_rel,
        "cast": cast,
        "shots": shots,
        "words": alignment.get("words", []),
        "captionPages": alignment.get("captionPages", []),
    }
```

### `viral_director/audio_engine.py` (281 lines)
*Primary `gemini-2.5-flash-preview-tts` expressive neural TTS (with Edge-TTS fallback) + Groq Whisper forced alignment*

```python
#!/usr/bin/env python3
"""
viral_director/audio_engine.py — Expressive Gemini 2.5 Neural Storytelling TTS + Forced Alignment.
Uses `gemini-2.5-flash-preview-tts` (200 OK live on key!) for natural human drama, whispers,
panic, and pacing, with clean Edge-TTS fallback and Groq Whisper word-level timing lock.
"""
import asyncio
import base64
import difflib
import os
import re
import subprocess
import edge_tts
import requests
from dotenv import load_dotenv

load_dotenv(r"e:\Reels\.env")

EDGE_VOICES = {
    "story": "en-US-AndrewNeural",
    "deadpan": "en-US-ChristopherNeural",
    "punchy": "en-US-BrianMultilingualNeural",
}

GEMINI_VOICES = {
    "story": "Charon",
    "deadpan": "Orus",
    "punchy": "Fenrir",
}


async def _edge_tts_async(text: str, out_mp3: str, voice: str, rate: str):
    comm = edge_tts.Communicate(text, voice, rate=rate)
    await comm.save(out_mp3)


def probe_duration(wav_path: str) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", wav_path,
        ],
        text=True,
    )
    return float(out.strip())


def _synthesize_gemini_tts(script_text: str, out_wav: str, voice_style: str) -> bool:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return False
    voice_name = GEMINI_VOICES.get(voice_style, "Charon")
    prompt = (
        "Read the following viral short-form story naturally, vividly, and briskly like a top storyteller—with "
        "tight, crisp dramatic beats on key twists and zero sluggish dragging. Do not add or change any words:\n\n"
        + script_text
    )
    for mdl in ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview"]:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{mdl}:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "responseModalities": ["AUDIO"],
                "speechConfig": {
                    "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice_name}}
                },
            },
        }
        try:
            r = requests.post(url, json=payload, timeout=75)
            if r.status_code == 200:
                parts = r.json()["candidates"][0]["content"]["parts"]
                for pt in parts:
                    if "inlineData" in pt:
                        pcm = base64.b64decode(pt["inlineData"]["data"])
                        raw_pcm = out_wav.replace(".wav", "_gem.pcm")
                        with open(raw_pcm, "wb") as f:
                            f.write(pcm)
                        # Clamp long gaps <=210ms & gentle 1.07x brisk pace while preserving natural tone
                        subprocess.run(
                            [
                                "ffmpeg", "-y", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw_pcm,
                                "-af", "atempo=1.06,silenceremove=stop_periods=-1:stop_duration=0.21:stop_threshold=-42dB",
                                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav,
                            ],
                            check=True,
                            stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL,
                        )
                        print(f"[ViralAudio] Synthesized expressive voice via {mdl} ({voice_name}).")
                        return True
        except Exception as exc:
            print(f"[ViralAudio] {mdl} fallback check: {exc}")
    return False


def synthesize_tts(
    script_text: str,
    out_wav: str,
    voice_style: str = "story",
    rate: str = "+8%",
    use_gemini_tts: bool = True,
) -> float:
    os.makedirs(os.path.dirname(out_wav), exist_ok=True)
    if use_gemini_tts and _synthesize_gemini_tts(script_text, out_wav, voice_style):
        return probe_duration(out_wav)

    raw_mp3 = out_wav.replace(".wav", "_raw.mp3")
    voice = EDGE_VOICES.get(voice_style, EDGE_VOICES["story"])
    asyncio.run(_edge_tts_async(script_text, raw_mp3, voice, rate))
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_mp3,
            "-af", "silenceremove=stop_periods=-1:stop_duration=0.22:stop_threshold=-42dB",
            "-ar", "48000", "-ac", "1", "-c:a", "pcm_s24le", out_wav,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return probe_duration(out_wav)


def transcribe_words(wav_path: str) -> list:
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    if groq_key:
        try:
            from groq import Groq
            tmp_mp3 = wav_path.replace(".wav", "_groq16k.mp3")
            subprocess.run(
                ["ffmpeg", "-y", "-i", wav_path, "-ar", "16000", "-ac", "1", "-b:a", "48k", tmp_mp3],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            client = Groq(api_key=groq_key)
            with open(tmp_mp3, "rb") as f:
                res = client.audio.transcriptions.create(
                    file=(os.path.basename(tmp_mp3), f.read()),
                    model="whisper-large-v3-turbo",
                    response_format="verbose_json",
                    timestamp_granularities=["word"],
                )
            words = getattr(res, "words", None) or (res.get("words") if isinstance(res, dict) else [])
            out = []
            for w in words or []:
                wd = w if isinstance(w, dict) else w.__dict__
                txt = str(wd.get("word", "")).strip()
                if txt:
                    out.append({"word": txt, "start": round(float(wd["start"]), 3), "end": round(float(wd["end"]), 3)})
            if out:
                print(f"[ViralAudio] Groq whisper aligned {len(out)} words.")
                return out
        except Exception as exc:
            print(f"[ViralAudio] Groq fallback -> local faster-whisper: {exc}")

    from faster_whisper import WhisperModel
    model = WhisperModel("base", device="cpu", compute_type="int8")
    segments, _ = model.transcribe(wav_path, word_timestamps=True)
    out = []
    for seg in segments:
        for w in seg.words or []:
            txt = w.word.strip()
            if txt:
                out.append({"word": txt, "start": round(float(w.start), 3), "end": round(float(w.end), 3)})
    return out


def align_beats_to_audio(beats: list, wav_path: str, fps: int = 30) -> dict:
    total_dur = probe_duration(wav_path)
    asr_words = transcribe_words(wav_path)

    gt_tokens, gt_beats, gt_hl = [], [], []
    for b in beats:
        bid = b["beatId"]
        hl_set = {re.sub(r"[^\w'-]", "", x).upper() for x in b.get("highlightWords", [])}
        for tok in b["narration"].split():
            s = tok.strip()
            if s:
                gt_tokens.append(s)
                gt_beats.append(bid)
                clean = re.sub(r"[^\w'-]", "", s).upper()
                gt_hl.append(clean in hl_set or bool(re.search(r"\d|\$|€|%", s)))

    norm_gt = [re.sub(r"[^\w]", "", t).lower() for t in gt_tokens]
    norm_asr = [re.sub(r"[^\w]", "", w["word"]).lower() for w in asr_words]

    matcher = difflib.SequenceMatcher(None, norm_gt, norm_asr)
    aligned = []
    last_end = 0.0

    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        n_gt = i2 - i1
        if n_gt <= 0:
            continue
        if tag == "equal":
            for k in range(n_gt):
                aw = asr_words[j1 + k]
                ws = max(last_end, aw["start"])
                we = max(ws + 0.06, aw["end"])
                aligned.append({
                    "text": gt_tokens[i1 + k],
                    "beatId": gt_beats[i1 + k],
                    "isHighlight": gt_hl[i1 + k],
                    "startSec": round(ws, 3),
                    "endSec": round(we, 3),
                })
                last_end = we
        else:
            if j2 > j1 and j1 < len(asr_words):
                s_t = max(last_end, asr_words[j1]["start"])
                e_t = max(s_t + 0.08 * n_gt, asr_words[min(j2, len(asr_words) - 1)]["end"])
            elif j1 < len(asr_words):
                s_t = last_end
                e_t = max(s_t + 0.08 * n_gt, asr_words[j1]["start"])
            else:
                s_t = last_end
                e_t = s_t + 0.27 * n_gt
            tot_c = max(1, sum(len(gt_tokens[i1 + k]) for k in range(n_gt)))
            cur_t = s_t
            span = max(0.08 * n_gt, e_t - s_t)
            for k in range(n_gt):
                w = gt_tokens[i1 + k]
                wd = span * (len(w) / tot_c)
                ws, we = round(cur_t, 3), round(cur_t + wd, 3)
                aligned.append({
                    "text": w,
                    "beatId": gt_beats[i1 + k],
                    "isHighlight": gt_hl[i1 + k],
                    "startSec": ws,
                    "endSec": we,
                })
                cur_t += wd
                last_end = we

    for i in range(len(aligned)):
        if i > 0 and aligned[i]["startSec"] < aligned[i - 1]["endSec"]:
            aligned[i]["startSec"] = aligned[i - 1]["endSec"]
        if aligned[i]["endSec"] <= aligned[i]["startSec"]:
            aligned[i]["endSec"] = round(aligned[i]["startSec"] + 0.06, 3)
        aligned[i]["startFrame"] = int(round(aligned[i]["startSec"] * fps))
        aligned[i]["endFrame"] = max(aligned[i]["startFrame"] + 2, int(round(aligned[i]["endSec"] * fps)))

    pages = []
    cur = []
    for idx, w in enumerate(aligned):
        cur.append(w)
        has_end = bool(re.search(r"[.!?,;:]$", w["text"]))
        chars = sum(len(x["text"]) for x in cur)
        if has_end or len(cur) >= 3 or chars >= 16 or idx == len(aligned) - 1:
            ps = cur[0]["startFrame"]
            pe = max(ps + 3, cur[-1]["endFrame"] + 2)
            pages.append({"pageIndex": len(pages), "startFrame": ps, "endFrame": pe, "words": cur})
            cur = []

    for i in range(len(pages) - 1):
        pages[i]["endFrame"] = pages[i + 1]["startFrame"]
    total_frames = int(round((total_dur + 0.55) * fps))
    if pages:
        pages[-1]["endFrame"] = total_frames

    beat_ranges = {}
    for b in beats:
        bid = b["beatId"]
        bwords = [w for w in aligned if w["beatId"] == bid]
        if bwords:
            beat_ranges[bid] = {
                "startSec": bwords[0]["startSec"],
                "endSec": bwords[-1]["endSec"],
                "startFrame": bwords[0]["startFrame"],
                "endFrame": bwords[-1]["endFrame"],
                "words": bwords,
            }

    return {
        "totalDurationSec": round(total_dur + 0.55, 3),
        "totalFrames": total_frames,
        "words": aligned,
        "captionPages": pages,
        "beatRanges": beat_ranges,
    }
```

### `viral_director/sound_master.py` (252 lines)
*Physical-modeling music underscore (`story_pulse`, `thriller_mallets`, `quirky_marimba`) + tactile UI SFX + speech ducking (-14.5 LUFS)*

```python
#!/usr/bin/env python3
r"""
viral_director/sound_master.py — Clean Storytelling Underscore + Tactile UI Foley Mastering (-14.5 LUFS).
Reuses `dsp` & `instruments` from `e:\Reels\director` for warm physical-modeling music & lookahead limiting.
"""
import math
import os
import sys
import numpy as np
from scipy import ndimage, signal

sys.path.insert(0, r"e:\Reels\director")
import dsp
import instruments as I

SR = dsp.SR
VOICE_TARGET_LUFS = -14.5
CEIL_DBTP = -1.2


def _ns(t: float) -> int:
    return int(round(max(0.0, t) * SR))


def _r(seed: int):
    return dsp.rng(seed)


def _resample_if_needed(x: np.ndarray, src_sr: int) -> np.ndarray:
    if src_sr == SR:
        return x
    g = math.gcd(int(src_sr), SR)
    return signal.resample_poly(x, SR // g, int(src_sr) // g, axis=-1)


def _phone_buzz_sfx(seed: int = 10) -> np.ndarray:
    r = _r(seed)
    dur = 0.55
    n = _ns(dur)
    t = np.arange(n) / SR
    hum = np.sin(dsp.phase(148.0 * np.ones(n))) * 0.65 + dsp.bp(r.standard_normal(n), 180, 950, 2) * 0.35
    env = np.where(((t >= 0.02) & (t <= 0.16)) | ((t >= 0.24) & (t <= 0.42)), 1.0, 0.0)
    env = ndimage.gaussian_filter1d(env, sigma=_ns(0.008))
    return dsp.pan(hum * env * 0.7, 0.05)


def _pop_sfx(seed: int = 20) -> np.ndarray:
    t = dsp.tt(0.14)
    f = 420.0 * (1.0 + 1.4 * np.exp(-t / 0.022))
    y = np.exp(-t / 0.035) * np.sin(dsp.phase(f))
    return dsp.pan(dsp.fades(y, 0.001, 0.02) * 0.6, 0.0)


def _stamp_sfx(seed: int = 30) -> np.ndarray:
    r = _r(seed)
    t = dsp.tt(0.32)
    thud = I.timpani(72, vel=0.6, r=r, dur=0.32) * 0.6
    slap = dsp.bp(r.standard_normal(len(t)), 600, 4200, 1) * np.exp(-t / 0.015) * 0.5
    return dsp.pan(thud + slap, 0.0)


def _knock_sfx(seed: int = 40) -> np.ndarray:
    r = _r(seed)
    dur = 0.72
    buf = np.zeros((2, _ns(dur)))
    for k, dt in enumerate([0.02, 0.21, 0.40]):
        kt = dsp.tt(0.14)
        wood = dsp.modal(0.14, [(210, 0.8, 0.03), (440, 0.5, 0.02)], r) + np.exp(-kt / 0.012) * np.sin(dsp.phase(115 * np.ones(len(kt)))) * 0.5
        dsp.place(buf, dsp.pan(wood * 0.75, -0.08 + k * 0.04), dt, 1.0)
    return buf


def _whoosh_sfx(seed: int = 50) -> np.ndarray:
    r = _r(seed)
    dur = 0.30
    t = dsp.tt(dur)
    nz = dsp.bp(r.standard_normal(len(t)), 300, 2600, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return dsp.pan(nz * env * 0.55, r.uniform(-0.15, 0.15))


def _cash_ding_sfx(seed: int = 60) -> np.ndarray:
    r = _r(seed)
    return dsp.pan(I.glock(1318.5, vel=0.55, r=r, dur=0.45) * 0.55, 0.1)


def _sting_sfx(seed: int = 70) -> np.ndarray:
    r = _r(seed)
    dur = 1.0
    sub = I.timpani(56, vel=0.65, r=r, dur=dur) * 0.55
    bell = I.vibes(I.m2f(72), vel=0.4, r=r, dur=dur) * 0.45
    return dsp.widen(sub + bell, r, 10, 0.4)


def build_music_bed(total_dur: float, total_samples: int, style: str = "story_pulse") -> np.ndarray:
    music = np.zeros((2, total_samples))
    specs = {
        "story_pulse": {
            "bpm": 102.0,
            "chords": [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],  # C - Am - F - G warm minimal lo-fi
            "bass": [36, 33, 29, 31],
            "warm": 750.0,
        },
        "thriller_mallets": {
            "bpm": 108.0,
            "chords": [[48, 55, 60, 63], [44, 51, 56, 63], [46, 53, 58, 62], [43, 50, 55, 62]],
            "bass": [36, 32, 34, 31],
            "warm": 680.0,
        },
        "quirky_marimba": {
            "bpm": 116.0,
            "chords": [[46, 53, 58, 62], [48, 55, 60, 63], [53, 57, 60, 65], [46, 53, 58, 62]],
            "bass": [34, 36, 41, 34],
            "warm": 860.0,
        },
    }.get(style, {
        "bpm": 102.0,
        "chords": [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
        "bass": [36, 33, 29, 31],
        "warm": 750.0,
    })

    q = 60.0 / specs["bpm"]
    bar_dur = 4 * q
    n_bars = int(math.ceil(total_dur / bar_dur)) + 1

    pad_buf = np.zeros((2, total_samples))
    for bar_idx in range(0, n_bars, 2):
        t0 = bar_idx * bar_dur
        if t0 >= total_dur:
            break
        dur = min(2 * bar_dur - 0.1, total_dur - t0)
        if dur < 0.4:
            continue
        freqs = [I.m2f(m) for m in specs["chords"][(bar_idx // 2) % len(specs["chords"])]]
        dsp.place(pad_buf, I.pad(freqs, dur, vel=0.35, r=_r(200 + bar_idx), att=0.45, rel=0.5, warm=specs["warm"]), t0, 1.0)

    seed = 900
    for bar_idx in range(n_bars):
        chord = specs["chords"][bar_idx % len(specs["chords"])]
        b_root = specs["bass"][bar_idx % len(specs["bass"])]
        for beat in range(4):
            t = bar_idx * bar_dur + beat * q
            if t >= total_dur - 0.15:
                break
            if beat in (0, 2):
                dsp.place(music, dsp.pan(I.pluck(I.m2f(b_root + 12), vel=0.4, r=_r(seed), dur=0.55, bright=0.35), -0.1), t, 0.7)
            if beat in (1, 3):
                mal = I.musicbox(I.m2f(chord[-1] + 12), vel=0.28, r=_r(seed + 1), dur=0.85) if style == "quirky_marimba" else I.vibes(I.m2f(chord[-1] + 12), vel=0.26, r=_r(seed + 1), dur=1.0, damp=0.7)
                dsp.place(music, dsp.pan(mal, 0.28 if beat == 1 else -0.28), t, 0.35)
            if beat in (1, 3) and t > 0.8:
                dsp.place(music, dsp.pan(I.brush(vel=0.18, r=_r(seed + 2), dur=0.12), 0.14 if beat == 1 else -0.14), t, 0.45)
            seed += 5

    ir = dsp.make_ir(0.68, seed=888, hf=1.4, density_lp=4600)
    wet = dsp.convolve_st(music + pad_buf * 0.4, ir) * 0.24
    bed = dsp.lp(pad_buf, 1750, 1) * 0.55 + music + wet
    return dsp.fades(bed, 0.08, 0.5)


def build_sfx_stem(manifest: dict, total_samples: int) -> tuple[np.ndarray, int]:
    sfx = np.zeros((2, total_samples))
    fps = float(manifest.get("fps", 30))
    events = 0
    seed = 4000

    for idx, shot in enumerate(manifest.get("shots", [])):
        t_s = shot["startFrame"] / fps
        trig = shot.get("sfxTrigger", "none")

        if trig == "phone_buzz":
            dsp.place(sfx, _phone_buzz_sfx(seed), t_s, 0.78)
        elif trig == "pop":
            dsp.place(sfx, _pop_sfx(seed), t_s, 0.75)
        elif trig == "stamp":
            t_stamp = (shot.get("emailCard") or {}).get("stampFrame", shot["startFrame"] + 24) / fps
            dsp.place(sfx, _stamp_sfx(seed), t_stamp, 0.85)
        elif trig == "knock":
            dsp.place(sfx, _knock_sfx(seed), t_s, 0.82)
        elif trig == "cash_ding":
            dsp.place(sfx, _cash_ding_sfx(seed), t_s, 0.65)
        elif trig == "sting":
            dsp.place(sfx, _sting_sfx(seed), t_s, 0.85)
        elif trig == "whoosh" or idx > 0:
            dsp.place(sfx, _whoosh_sfx(seed), max(0.0, t_s - 0.06), 0.45)

        if shot.get("zoomBubble"):
            zb_t = shot["zoomBubble"].get("appearFrame", shot["startFrame"] + 8) / fps
            dsp.place(sfx, _pop_sfx(seed + 11), zb_t, 0.68)
            events += 1
        if shot.get("speechBubble"):
            sb_t = shot["speechBubble"].get("appearFrame", shot["startFrame"] + 6) / fps
            dsp.place(sfx, _pop_sfx(seed + 22), sb_t, 0.62)
            events += 1
        if trig != "none" or idx > 0:
            events += 1
        seed += 13

    return sfx, events


def master_viral_audio(manifest: dict, voice_wav: str, words_data: dict, out_mix_wav: str) -> dict:
    os.makedirs(os.path.dirname(out_mix_wav), exist_ok=True)
    total_dur = max(float(manifest["totalDurationSec"]), float(words_data["totalFrames"]) / float(manifest.get("fps", 30)))
    total_samples = _ns(total_dur)

    v, sr = dsp.read_wav(voice_wav)
    v = _resample_if_needed(v, sr)
    v = dsp.st(v)
    v = dsp.hp(v, 90, 2)
    v = dsp.peq(v, 230, -1.2, 1.0)
    v = dsp.peq(v, 3600, 2.1, 0.9)
    v = dsp.norm_to(v, VOICE_TARGET_LUFS, mode="integrated")
    voice = np.zeros((2, total_samples))
    m = min(total_samples, v.shape[1])
    voice[:, :m] = v[:, :m]

    style = manifest.get("scoreStyle", "story_pulse")
    music = build_music_bed(total_dur, total_samples, style)
    music = dsp.norm_to(music, -23.5, mode="integrated")

    sfx, sfx_events = build_sfx_stem(manifest, total_samples)
    if dsp.momentary_max(sfx) > -42.0:
        sfx = dsp.norm_to(sfx, -19.5, mode="momentary")

    # Speech-driven ducking mask
    mask = np.zeros(total_samples, dtype=np.float64)
    for w in words_data.get("words", []):
        s = float(w.get("startSec", 0.0)) - 0.08
        e = float(w.get("endSec", 0.0)) + 0.22
        i0, i1 = max(0, _ns(s)), min(total_samples, _ns(e))
        if i1 > i0:
            mask[i0:i1] = 1.0
    smooth = np.clip(ndimage.gaussian_filter1d(mask, sigma=_ns(0.065), mode="nearest") * 1.2, 0.0, 1.0)
    duck_lin = 1.0 - (1.0 - dsp.dbg(-5.5)) * smooth

    mix = voice + music * duck_lin[None, :] + sfx * (1.0 - 0.25 * smooth[None, :])
    # Lookahead limiter directly from director/sound_master without colliding module name
    import importlib.util
    _spec = importlib.util.spec_from_file_location("_dir_sm", r"e:\Reels\director\sound_master.py")
    base_sm = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(base_sm)
    mix = base_sm.limiter_4x(mix, ceil_db=CEIL_DBTP)
    cur_lufs = dsp.integrated(mix)
    if np.isfinite(cur_lufs) and abs(cur_lufs - VOICE_TARGET_LUFS) > 0.45:
        mix = base_sm.limiter_4x(mix * dsp.dbg(np.clip(VOICE_TARGET_LUFS - cur_lufs, -3.0, 3.0)), ceil_db=CEIL_DBTP)

    dsp.write_wav(out_mix_wav, mix, bits=24)
    final_lufs = round(float(dsp.integrated(mix)), 2)
    final_tp = round(float(dsp.true_peak(mix)), 2)
    print(f"[ViralAudioMaster] style={style} | sfx={sfx_events} | master={final_lufs} LUFS | TP={final_tp} dBTP")
    return {"scoreStyle": style, "sfxEvents": sfx_events, "mixLufs": final_lufs, "truePeakDbtp": final_tp}
```

### `viral_director/run.py` (117 lines)
*Single-command production CLI (`--auto`, `--topic '...'`, `--spec`, `--stills-only`, `--out`)*

```python
#!/usr/bin/env python3
"""
viral_director/run.py — Fast 2D Viral Story Short Production CLI.
Renders an entire 45-65s 1080x1920 episode (script -> voice -> align -> sound master -> MP4 -> QA)
in ~60-90 seconds total with zero heavy WebGL bottlenecks.
"""
import argparse
import json
import os
import re
import subprocess
import sys

VDIR = os.path.dirname(os.path.abspath(__file__))
REELS_ROOT = os.path.dirname(VDIR)
STUDIO_DIR = os.path.join(REELS_ROOT, "viral_studio")
MANIFEST_PATH = os.path.join(STUDIO_DIR, "src", "data", "episode_manifest.json")
OUT_DIR = os.path.join(STUDIO_DIR, "out")
WORK_DIR = os.path.join(VDIR, "out")

sys.path.insert(0, os.path.join(REELS_ROOT, "director"))
sys.path.insert(0, VDIR)
import audio_engine as v_audio
import sound_master as v_sound
import story_director as v_dir
import qa_auditor


def _run_studio(cmd_str: str):
    res = subprocess.run(cmd_str, shell=True, cwd=STUDIO_DIR, check=False)
    if res.returncode != 0:
        raise RuntimeError(f"Viral Studio command failed (exit {res.returncode}): {cmd_str}")


def main():
    parser = argparse.ArgumentParser(description="Viral 2D Story Short Pipeline")
    parser.add_argument("--topic", type=str, default="", help="Story topic/premise (leave blank for auto-invented viral Episode 1)")
    parser.add_argument("--auto", action="store_true", help="Let Gemini Director invent an original viral interactive Episode 1")
    parser.add_argument("--spec", type=str, default="", help="Compile/render an existing blueprint JSON without re-calling Gemini")
    parser.add_argument("--model", type=str, default="gemini-4-hydrogen", help="Gemini model id")
    parser.add_argument("--voice", type=str, default="story", choices=["story", "deadpan", "punchy"], help="Voice persona")
    parser.add_argument("--rate", type=str, default="+8%", help="TTS speaking rate")
    parser.add_argument("--stills-only", action="store_true", help="Render fast preview still per shot and stop")
    parser.add_argument("--out", type=str, default=os.path.join(REELS_ROOT, "ViralReel_Ep1.mp4"), help="Output MP4 path")
    args = parser.parse_args()

    if not args.topic and not args.spec and not args.auto:
        args.auto = True

    os.makedirs(WORK_DIR, exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.join(STUDIO_DIR, "public", "audio"), exist_ok=True)

    if args.spec:
        with open(args.spec, "r", encoding="utf-8") as f:
            blueprint = json.load(f)
        topic = blueprint.get("topic") or args.topic or blueprint.get("title", "Custom Viral Episode")
    else:
        topic = args.topic
        blueprint = v_dir.generate_viral_blueprint(topic=topic, model=args.model)

    slug = re.sub(r"[^a-zA-Z0-9_-]", "_", blueprint.get("episodeId", "viral_ep1")).lower()
    bp_path = os.path.join(WORK_DIR, f"{slug}_blueprint.json")
    blueprint["topic"] = topic or blueprint.get("title", "Auto Episode 1")
    with open(bp_path, "w", encoding="utf-8") as f:
        json.dump(blueprint, f, indent=2)

    beats = blueprint.get("beats", [])
    full_script = " ".join(b["narration"].strip() for b in beats if b.get("narration"))
    voice_wav = os.path.join(WORK_DIR, f"{slug}_voice.wav")
    dur = v_audio.synthesize_tts(full_script, voice_wav, voice_style=args.voice, rate=args.rate)
    alignment = v_audio.align_beats_to_audio(beats, voice_wav, fps=30)
    print(f"[ViralPipeline] Voice {dur:.2f}s | {len(alignment['words'])} aligned words across {len(alignment['beatRanges'])} beats.")

    manifest = v_dir.compile_viral_manifest(blueprint, alignment, topic=blueprint["topic"], audio_mix_rel="audio/mix.wav", fps=30)
    mix_wav = os.path.join(STUDIO_DIR, "public", "audio", "mix.wav")
    mix_info = v_sound.master_viral_audio(manifest, voice_wav, alignment, mix_wav)

    os.makedirs(os.path.dirname(MANIFEST_PATH), exist_ok=True)
    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"[ViralPipeline] Wrote manifest ({manifest['totalFrames']} frames / {manifest['totalDurationSec']:.2f}s) across {len(manifest['shots'])} rapid shots.")

    print("[ViralPipeline] Typechecking viral_studio...")
    _run_studio("npx tsc --noEmit")

    preview_dir = os.path.join(OUT_DIR, f"{slug}_stills")
    os.makedirs(preview_dir, exist_ok=True)
    jobs = []
    for s in manifest["shots"]:
        mid_f = int(round(s["startFrame"] + 0.6 * (s["endFrame"] - s["startFrame"])))
        jobs.append({"frame": mid_f, "output": os.path.join(preview_dir, f"{s['id']}_f{mid_f}.jpg")})
    jobs_path = os.path.join(WORK_DIR, f"{slug}_still_jobs.json")
    with open(jobs_path, "w", encoding="utf-8") as f:
        json.dump(jobs, f, indent=2)
    _run_studio(f'node render_stills.mjs "{jobs_path}"')
    print(f"[ViralPipeline] Rendered {len(jobs)} shot stills -> {preview_dir}")

    if args.stills_only:
        return 0

    out_mp4 = os.path.abspath(args.out)
    os.makedirs(os.path.dirname(out_mp4), exist_ok=True)
    print(f"[ViralPipeline] Rendering full 2D MP4 -> {out_mp4}...")
    _run_studio(f'npx remotion render src/index.ts ViralReelMaster "{out_mp4}" --codec=h264 --audio-codec=aac --audio-bitrate=320k')

    qa_dir = os.path.join(OUT_DIR, f"{slug}_qa")
    qa = qa_auditor.audit_video(out_mp4, manifest, qa_dir)
    with open(os.path.join(WORK_DIR, f"{slug}_qa_report.json"), "w", encoding="utf-8") as f:
        json.dump({"audioMaster": mix_info, "qa": qa}, f, indent=2)

    print(f"[ViralPipeline] DONE! Passed={qa['passed']} | {out_mp4} | Sheet={qa['visual']['contactSheet']}")
    return 0 if qa["passed"] else 2


if __name__ == "__main__":
    sys.exit(main())
```

### `director/dsp.py` (350 lines)
*ITU-R BS.1770-4 / EBU R128 loudness meter, true peak, biquad EQ, modal synthesis & stereo convolution hall*

```python
# Own small DSP kit for "The Bridge That Fell for a Song" soundtrack (numpy + scipy only, no third-party audio code):
# filters, noise colours, envelopes, STFT spectral shaping, modal / additive helpers, stereo placement,
# synthetic reverb impulse responses, BS.1770-4 loudness (integrated / momentary / short-term / LRA), true peak,
# 16/24-bit WAV read/write.
import wave
import numpy as np
from scipy import signal

SR = 48000
TAU = 2 * np.pi


def ns(t):
    return int(round(t * SR))


def tt(dur):
    return np.arange(ns(dur)) / SR


def dbg(db):
    return 10.0 ** (db / 20.0)


def rng(seed):
    return np.random.default_rng(seed)


# ---------------------------------------------------------------- filters
def _sos(kind, f, order):
    return signal.butter(order, f, btype=kind, fs=SR, output="sos")


def lp(x, f, order=2):
    return signal.sosfilt(_sos("lowpass", min(f, SR * 0.45), order), x, axis=-1)


def hp(x, f, order=2):
    return signal.sosfilt(_sos("highpass", f, order), x, axis=-1)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(_sos("bandpass", [lo, min(hi, SR * 0.45)], order), x, axis=-1)


def biquad(kind, f0, q=0.707, gain_db=0.0):
    A = 10 ** (gain_db / 40)
    w = TAU * f0 / SR
    cw, sw = np.cos(w), np.sin(w)
    al = sw / (2 * q)
    if kind == "peak":
        b = [1 + al * A, -2 * cw, 1 - al * A]
        a = [1 + al / A, -2 * cw, 1 - al / A]
    elif kind == "bpf":
        b = [al, 0.0, -al]
        a = [1 + al, -2 * cw, 1 - al]
    elif kind == "lowshelf":
        sa = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) - (A - 1) * cw + sa), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sa)]
        a = [(A + 1) + (A - 1) * cw + sa, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sa]
    elif kind == "highshelf":
        sa = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * cw + sa), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sa)]
        a = [(A + 1) - (A - 1) * cw + sa, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sa]
    else:
        raise ValueError(kind)
    a = np.array(a, float)
    return np.array(b, float) / a[0], a / a[0]


def peq(x, f0, gain_db, q=1.0):
    b, a = biquad("peak", f0, q, gain_db)
    return signal.lfilter(b, a, x, axis=-1)


def shelf(x, f0, gain_db, kind="high", q=0.707):
    b, a = biquad("highshelf" if kind == "high" else "lowshelf", f0, q, gain_db)
    return signal.lfilter(b, a, x, axis=-1)


def reson(x, f0, q):
    b, a = biquad("bpf", f0, q)
    return signal.lfilter(b, a, x, axis=-1)


def resbank(x, modes):
    """parallel resonators: modes = [(freq, q, gain)]"""
    y = np.zeros_like(x)
    for f, q, g in modes:
        if f < SR * 0.45:
            y += g * reson(x, f, q)
    return y


# ---------------------------------------------------------------- noise
def colored(n, r, slope=0.0, lo=20.0):
    """noise with power spectrum ~ f^-slope (0 white, 1 pink, 2 brown), unit std"""
    X = np.fft.rfft(r.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    f = np.maximum(f, lo)
    X *= f ** (-slope / 2)
    x = np.fft.irfft(X, n)
    return x / (np.std(x) + 1e-12)


def smooth_noise(n, r, rate_hz, ctrl=200):
    """slow random curve in [-1, 1]-ish (low-passed control noise), e.g. for gusts or pitch drift"""
    m = max(4, int(n / SR * ctrl) + 4)
    c = r.standard_normal(m)
    c = signal.sosfiltfilt(signal.butter(2, min(rate_hz / (ctrl / 2), 0.99), output="sos"), c)
    c /= np.max(np.abs(c)) + 1e-12
    return np.interp(np.arange(n) / SR * ctrl, np.arange(m), c)


# ---------------------------------------------------------------- envelopes / shaping
def ramp(n, kind="cos"):
    u = np.linspace(0, 1, max(n, 1))
    return 0.5 - 0.5 * np.cos(np.pi * u) if kind == "cos" else u


def fades(x, fin=0.003, fout=0.01):
    x = np.array(x, dtype=float, copy=True)
    a, b = ns(fin), ns(fout)
    n = x.shape[-1]
    if a > 0:
        x[..., : min(a, n)] *= ramp(a)[: min(a, n)]
    if b > 0:
        x[..., max(0, n - b):] *= ramp(b)[::-1][-min(b, n):]
    return x


def curve(n, pts, t0=0.0):
    """piecewise-linear automation sampled per audio sample: pts = [(time_s, value)] relative to t0"""
    xs = np.array([p[0] for p in pts], float)
    ys = np.array([p[1] for p in pts], float)
    return np.interp(t0 + np.arange(n) / SR, xs, ys)


def shape(x, gain, nper=1024, hop=256):
    """time-varying spectral gain via STFT; gain(times[F], freqs[B]) -> (B, F) magnitude multipliers"""
    n = len(x)
    f, t, Z = signal.stft(x, fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary="zeros", padded=True)
    G = gain(t, f)
    _, y = signal.istft(Z * G, fs=SR, window="hann", nperseg=nper, noverlap=nper - hop, boundary=True)
    y = y[:n]
    if len(y) < n:
        y = np.pad(y, (0, n - len(y)))
    return y


def phase(f):
    """instantaneous frequency (Hz per sample) -> phase (rad)"""
    return TAU * np.cumsum(f) / SR


def modal(dur, modes, r=None, glide=0.0, glide_tau=0.02):
    """sum of exponentially decaying sines: modes = [(freq, amp, tau)]; optional common pitch glide (fraction)"""
    t = tt(dur)
    y = np.zeros_like(t)
    g = 1 + glide * np.exp(-t / glide_tau) if glide else None
    for m in modes:
        f, a, tau = m[0], m[1], m[2]
        if f >= SR * 0.45:
            continue
        ph0 = r.uniform(0, TAU) if r is not None else 0.0
        if g is None:
            y += a * np.exp(-t / tau) * np.sin(TAU * f * t + ph0)
        else:
            y += a * np.exp(-t / tau) * np.sin(phase(f * g) + ph0)
    return y


def impulse_train(times, dur, amps=None):
    x = np.zeros(ns(dur) + 1)
    for i, tm in enumerate(times):
        k = ns(tm)
        if 0 <= k < len(x):
            x[k] += 1.0 if amps is None else amps[i]
    return x


# ---------------------------------------------------------------- stereo
def pan(x, p=0.0):
    """constant-power pan of a mono signal; centre gives L = R = x"""
    th = (float(np.clip(p, -1, 1)) + 1) * np.pi / 4
    return np.stack([x * np.cos(th), x * np.sin(th)]) * np.sqrt(2)


def st(x):
    x = np.asarray(x, float)
    if x.ndim == 1:
        return np.stack([x, x])
    return np.concatenate([x, x]) if x.shape[0] == 1 else x


def place(buf, x, t, gain=1.0):
    """add x (mono or stereo) into buf (2, N) starting at time t (s)"""
    x = st(x)
    i = ns(t)
    a, b = max(0, i), min(buf.shape[1], i + x.shape[1])
    if b > a:
        buf[:, a:b] += gain * x[:, a - i: b - i]


def widen(x, r, ms=11.0, amount=0.5):
    """decorrelate a mono sound into stereo (short complementary delays), keeps the centre image"""
    d = ns(ms / 1000)
    y = np.pad(x, (0, d))
    dl = np.pad(x, (d, 0))
    L = y + amount * 0.5 * dl
    R = y - amount * 0.5 * dl
    return np.stack([L, R])[:, : len(x)] / (1 + 0.25 * amount)


# ---------------------------------------------------------------- reverb
def make_ir(rt60, seed, length=None, pre=0.012, hf=1.0, early=(), density_lp=None):
    """stereo IR: decorrelated decaying noise, highs decay faster (hf), optional early reflections [(t, gain, pan)]"""
    r = rng(seed)
    n = ns(length or rt60 * 1.25)
    t = np.arange(n) / SR
    ir = np.zeros((2, n))
    for ch in range(2):
        z = r.standard_normal(n) * np.exp(-6.91 * t / rt60)
        z = shape(z, lambda T, F: np.exp(-6.91 * np.maximum(T[None, :], 0) / rt60 * hf * (F[:, None] / 5000.0) ** 1.2), 512, 128)
        z *= ramp(min(n, ns(0.02)))[np.minimum(np.arange(n), ns(0.02) - 1)]
        ir[ch] = z
    if density_lp:
        ir = lp(ir, density_lp, 1)
    for et, eg, ep in early:
        k = ns(et)
        if k < n:
            spike = np.zeros(n)
            spike[k] = 1.0
            spike = lp(spike, 6000, 1)
            ir += eg * pan(spike, ep) * np.sqrt(np.mean(ir ** 2) * 2000)
    ir /= np.sqrt(np.sum(ir ** 2) / 2)
    return np.concatenate([np.zeros((2, ns(pre))), ir], axis=1)


def convolve_st(x, ir):
    """x mono (n) or stereo (2, n) send -> stereo wet (2, n) (tail cropped)"""
    n = x.shape[-1]
    if x.ndim == 1:
        return np.stack([signal.fftconvolve(x, ir[c])[:n] for c in range(2)])
    return np.stack([signal.fftconvolve(x[c], ir[c])[:n] for c in range(2)])


# ---------------------------------------------------------------- loudness (ITU-R BS.1770-4 / EBU R128)
_KB1 = np.array([1.53512485958697, -2.69169618940638, 1.19839281085285])
_KA1 = np.array([1.0, -1.69065929318241, 0.73248077421585])
_KB2 = np.array([1.0, -2.0, 1.0])
_KA2 = np.array([1.0, -1.99004745483398, 0.99007225036621])


def kfilt(x):
    return signal.lfilter(_KB2, _KA2, signal.lfilter(_KB1, _KA1, x, axis=-1), axis=-1)


def _blocks(x, win, hop):
    x = st(x)
    z2 = kfilt(x) ** 2
    c = np.concatenate([np.zeros((2, 1)), np.cumsum(z2, axis=-1)], axis=-1)
    w, h = ns(win), ns(hop)
    if x.shape[1] < w:
        z = (c[:, -1] / w).sum()
        return np.array([-0.691 + 10 * np.log10(z + 1e-30)]), np.array([z])
    s = np.arange(0, x.shape[1] - w + 1, h)
    z = ((c[:, s + w] - c[:, s]) / w).sum(0)
    return -0.691 + 10 * np.log10(z + 1e-30), z


def integrated(x):
    L, z = _blocks(x, 0.4, 0.1)
    keep = L > -70
    if not keep.any():
        return -np.inf
    rel = -0.691 + 10 * np.log10(z[keep].mean()) - 10
    k2 = keep & (L > rel)
    return -0.691 + 10 * np.log10(z[k2].mean())


def momentary(x, hop=0.01):
    return _blocks(x, 0.4, hop)[0]


def momentary_max(x):
    return float(momentary(x).max())


def short_term(x, hop=0.1):
    return _blocks(x, 3.0, hop)[0]


def lra(x):
    L, z = _blocks(x, 3.0, 0.1)
    keep = L > -70
    if keep.sum() < 2:
        return 0.0
    rel = -0.691 + 10 * np.log10(z[keep].mean()) - 20
    v = L[keep & (L > rel)]
    return float(np.percentile(v, 95) - np.percentile(v, 10))


def true_peak(x):
    up = signal.resample_poly(st(x), 4, 1, axis=-1)
    return 20 * np.log10(np.abs(up).max() + 1e-30)


def norm_to(x, target_lufs, mode="momentary"):
    """scale x so its max momentary (events) or integrated (beds) loudness hits target"""
    cur = momentary_max(x) if mode == "momentary" else integrated(x)
    if not np.isfinite(cur):
        return x
    return x * dbg(target_lufs - cur)


# ---------------------------------------------------------------- wav io
def read_wav(path):
    with wave.open(path, "rb") as w:
        n, ch, sw, sr = w.getnframes(), w.getnchannels(), w.getsampwidth(), w.getframerate()
        raw = w.readframes(n)
    if sw == 2:
        x = np.frombuffer(raw, "<i2").astype(np.float64) / 32768.0
    elif sw == 3:
        b = np.frombuffer(raw, np.uint8).reshape(-1, 3).astype(np.int32)
        v = b[:, 0] | (b[:, 1] << 8) | (b[:, 2] << 16)
        x = np.where(v >= 1 << 23, v - (1 << 24), v).astype(np.float64) / float(1 << 23)
    elif sw == 4:
        x = np.frombuffer(raw, "<i4").astype(np.float64) / float(1 << 31)
    else:
        raise ValueError(sw)
    return x.reshape(-1, ch).T, sr


def write_wav(path, x, bits=24):
    x = st(x)
    ch, n = x.shape
    if bits == 24:
        q = np.clip(np.round(x.T * 8388607.0), -8388608, 8388607).astype("<i4")
        data = np.ascontiguousarray(q).view(np.uint8).reshape(n, ch, 4)[:, :, :3].tobytes()
        sw = 3
    else:
        q = np.clip(np.round(x.T * 32767.0), -32768, 32767).astype("<i2")
        data = q.tobytes()
        sw = 2
    with wave.open(path, "wb") as w:
        w.setnchannels(ch)
        w.setsampwidth(sw)
        w.setframerate(SR)
        w.writeframes(data)
```

### `director/instruments.py` (291 lines)
*Additive/modal acoustic & electronic instruments (no harsh raw sine clashes)*

```python
# Synthesized instruments for the original march (all own additive / modal synthesis):
# brass (tuba, after-beat horns, stabs), glockenspiel, vibraphone, music box, fife, human whistle (phrase-level with
# portamento, scoops, vibrato, breath), field snare (strokes, flams, buzz rolls), clash cymbal, triangle, timpani,
# warm pad, plucked strings, brushes.
import numpy as np
from scipy import signal
from dsp import SR, TAU, ns, tt, rng, lp, hp, bp, reson, peq, colored, smooth_noise, ramp, fades, shape, phase, modal


def m2f(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def _env(n, att, dur_n, rel, curve=1.5):
    e = np.ones(n)
    a = max(1, ns(att))
    e[:a] = np.linspace(0, 1, a) ** curve
    if dur_n < n:
        e[dur_n:] *= np.linspace(1, 0, n - dur_n) ** 2
    return e


# ---------------------------------------------------------------- brass
def brass(f, dur, vel=0.8, r=None, kind="tuba", scoop=-22.0, rel=0.07, fall=0.0):
    """additive brass: louder = brighter (brassy blat on the attack), lip scoop, small formant per instrument"""
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    att = {"tuba": 0.035, "horn": 0.025, "stab": 0.012, "soft": 0.09}[kind]
    env = _env(n, att, ns(dur), rel)
    env *= 1 + (0.25 if kind == "stab" else 0.14) * vel * np.exp(-((t - att) / 0.035) ** 2)
    env *= (0.72 if kind == "stab" else 0.85) + (0.28 if kind == "stab" else 0.15) * np.exp(-t / (0.09 if kind == "stab" else 0.16))
    cents = scoop * np.exp(-t / 0.03) + 4 * smooth_noise(n, r, 3.0)
    if fall:
        cents += fall * 100 * np.clip((t - dur * 0.55) / (dur * 0.45 + rel), 0, 1) ** 2
    ph = phase(f * 2 ** (cents / 1200))
    form = {"tuba": (420, 260), "horn": (900, 450), "stab": (1100, 700), "soft": (380, 220)}[kind]
    top = {"tuba": 2400, "horn": 5000, "stab": 7000, "soft": 1500}[kind]
    K = max(1, int(min(48, top / f)))
    bc = (1.8 + 6.5 * vel * env ** 1.4) * (1.3 if kind == "stab" else 1.0)
    y = np.zeros(n)
    for k in range(1, K + 1):
        fk = k * f
        ak = k ** -0.75 / (1 + (k / bc) ** 3) * (1 + 1.2 * np.exp(-((fk - form[0]) / form[1]) ** 2))
        y += ak * np.sin(k * ph + r.uniform(0, TAU))
    nz = bp(r.standard_normal(n), 300, 3000, 1) * np.exp(-t / 0.02) * 0.04 * vel
    return (y * env + nz) * vel


# ---------------------------------------------------------------- mallets / bells
def glock(f, vel=0.7, r=None, dur=1.8):
    r = r or rng(0)
    t = tt(dur)
    k = (880.0 / f) ** 0.35
    y = modal(dur, [(f, 1.0, 1.25 * k), (f * 2.756, 0.30 * vel, 0.22 * k), (f * 5.404, 0.12 * vel, 0.07), (f * 8.933, 0.05 * vel, 0.025)], r)
    click = hp(r.standard_normal(len(t)), 3000) * np.exp(-t / 0.0007) * 0.25 * vel
    return fades((y + click) * vel, 0.0005, 0.05)


def vibes(f, vel=0.6, r=None, dur=1.6, damp=None, trem=5.2, trem_depth=0.25):
    """vibraphone: bars tuned 1 : 4 : 10, soft mallet, motor tremolo, damper at `damp` s"""
    r = r or rng(0)
    t = tt(dur)
    y = modal(dur, [(f, 1.0, 2.2), (f * 3.98, 0.16 * vel, 0.32), (f * 9.9, 0.04 * vel, 0.06)], r)
    y += hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.0015) * 0.05 * vel
    y *= 1 - trem_depth * (0.5 + 0.5 * np.sin(TAU * trem * t + r.uniform(0, TAU)))
    if damp is not None and damp < dur:
        k = ns(damp)
        y[k:] *= np.exp(-np.arange(len(t) - k) / SR / 0.06)
    return fades(y * vel, 0.002, 0.05)


def musicbox(f, vel=0.6, r=None, dur=1.6):
    """music-box tine (cantilever partials 1 : 6.27 : 17.55) with a tiny pluck click"""
    r = r or rng(0)
    t = tt(dur)
    y = modal(dur, [(f, 1.0, 1.1), (f * 2.0, 0.04, 0.4), (f * 6.27, 0.13 * vel, 0.08), (f * 17.55, 0.05 * vel, 0.02)], r)
    y += hp(r.standard_normal(len(t)), 4000) * np.exp(-t / 0.0006) * 0.12 * vel
    return fades(y * vel, 0.0005, 0.05)


def triangle(vel=0.5, r=None, dur=1.6, f=1320.0):
    r = r or rng(0)
    modes = [(f, 1.0, 1.4), (f * 2.71, 0.6, 0.9), (f * 4.63, 0.45, 0.7), (f * 6.02, 0.3, 0.5), (f * 7.75, 0.2, 0.35), (f * 9.4, 0.12, 0.25)]
    y = modal(dur, modes, r)
    t = tt(dur)
    y += hp(r.standard_normal(len(t)), 5000) * np.exp(-t / 0.001) * 0.3
    return fades(y * vel * 0.4, 0.0003, 0.08)


# ---------------------------------------------------------------- winds
def fife(f, dur, vel=0.7, r=None, rel=0.05):
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    env = _env(n, 0.018, ns(dur), rel, 1.2)
    env *= 1 + 0.1 * np.exp(-((t - 0.02) / 0.02) ** 2)
    vib = 11 * np.clip((t - 0.18) / 0.2, 0, 1) * np.sin(TAU * 5.6 * t + r.uniform(0, TAU))
    cents = 18 * np.exp(-t / 0.015) + vib + 3 * smooth_noise(n, r, 4.0)
    ph = phase(f * 2 ** (cents / 1200))
    y = np.sin(ph) + 0.20 * np.sin(2 * ph + 0.5) + 0.10 * np.sin(3 * ph + 1.1) + 0.035 * np.sin(4 * ph)
    nz = r.standard_normal(n)
    breath = reson(nz, f, 5) * 0.10 + hp(nz, 3000) * 0.015
    chiff = bp(nz, f * 1.5, min(f * 4, 16000), 1) * np.exp(-t / 0.012) * 0.25
    return (y * env + breath * env + chiff) * vel


def whistle(notes, r, detune=0.0, jit=0.010, lag=0.0, vib_rate=5.7, vib_depth=16.0, breath=0.05, bright=0.035,
            falter=None, gate=0.93, scoop=-70.0, ctrl=1000):
    """one person whistling a phrase. notes = [(t, dur, midi, vel)], legato notes glide into each other.
    falter = (time, semitones): pitch droops and the whistle dies out (nervous). Returns (start_time, mono)."""
    notes = sorted(notes)
    t0 = notes[0][0] + lag - 0.15
    t1 = notes[-1][0] + notes[-1][1] + lag + 0.4
    nc = int((t1 - t0) * ctrl) + 2
    tc = t0 + np.arange(nc) / ctrl
    logf = np.full(nc, np.nan)
    amp = np.zeros(nc)
    onset_off = np.zeros(nc)
    vib_env = np.zeros(nc)
    starts = []
    prev_end = -1e9
    for i, (ts, d, m, v) in enumerate(notes):
        s = ts + lag + r.normal(0, jit)
        e = s + d * gate
        nxt = notes[i + 1][0] + lag if i + 1 < len(notes) else 1e9
        legato = (s - prev_end) < 0.06
        a, b = int((s - t0) * ctrl), int((min(e, nxt) - t0) * ctrl)
        logf[a:b] = np.log2(m2f(m + detune / 100.0))
        amp[a:b] = v
        if not legato:
            k = np.arange(nc - a)
            onset_off[a:] += scoop * np.exp(-k / ctrl / 0.028)
        else:  # tongued articulation between legato notes
            k0 = max(0, a - 18)
            amp[k0:a + 6] = np.minimum(amp[k0:a + 6], 0.45 * v) if a + 6 <= nc else amp[k0:a + 6]
        if d > 0.3:
            ln = b - a
            u = np.clip((np.arange(ln) / ctrl - 0.16) / 0.22, 0, 1)
            vib_env[a:b] = np.maximum(vib_env[a:b], u)
        starts.append(s)
        prev_end = e
    # fill pitch through rests with the last pitch (so glides and releases stay on pitch)
    idx = np.where(~np.isnan(logf))[0]
    logf = np.interp(np.arange(nc), idx, logf[idx])
    # portamento: one-pole smoothing of the pitch line, asymmetric attack/release smoothing of the amplitude
    logf = signal.lfilter([1 - np.exp(-1 / (0.016 * ctrl))], [1, -np.exp(-1 / (0.016 * ctrl))], logf - logf[0]) + logf[0]
    a_att, a_rel = np.exp(-1 / (0.012 * ctrl)), np.exp(-1 / (0.035 * ctrl))
    sm = np.zeros(nc)
    acc = 0.0
    for i in range(nc):
        c = a_att if amp[i] > acc else a_rel
        acc = c * acc + (1 - c) * amp[i]
        sm[i] = acc
    amp = sm
    cents = onset_off + vib_depth * vib_env * np.sin(TAU * vib_rate * (tc - t0) + r.uniform(0, TAU))
    drift = signal.sosfiltfilt(signal.butter(2, 2.5 / (ctrl / 2), output="sos"), r.standard_normal(nc)) if nc > 64 else np.zeros(nc)
    cents += 5 * drift / (np.max(np.abs(drift)) + 1e-9)
    if falter:
        tf, semi = falter
        u = np.clip((tc - tf) / 0.38, 0, 1)
        cents += semi * 100 * u ** 1.6
        amp *= np.clip(1 - (tc - tf - 0.12) / 0.3, 0, 1)
    f = 2 ** logf * 2 ** (cents / 1200)
    n = int((t1 - t0) * SR)
    ta = np.arange(n) / SR
    fa = np.interp(ta, tc - t0, f)
    aa = np.interp(ta, tc - t0, amp)
    ph = phase(fa)
    y = np.sin(ph) + bright * np.sin(2 * ph + 0.4) + 0.008 * np.sin(3 * ph + 1.0)
    nz = r.standard_normal(n)
    fr_t = lambda T: np.interp(T, ta, fa)
    br = shape(nz, lambda T, F: np.exp(-0.5 * (np.log2(np.maximum(F[:, None], 20) / fr_t(T)[None, :]) / 0.09) ** 2), 2048, 256)
    air = hp(nz, 2500) * 0.25
    y = aa * (y + breath * 0.7 * br / (np.std(br) + 1e-9) + breath * air)
    return t0, fades(y, 0.005, 0.05)


# ---------------------------------------------------------------- drums
def snare(vel=0.8, r=None, dur=0.34, tune=1.0, snappy=1.0, buzz=False):
    """field (military) snare: head modes with tension pitch drop + snare wires + stick click"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    f0 = 196 * tune * (1 + 0.07 * vel * np.exp(-t / 0.01))
    ph = phase(f0)
    body = (0.9 * np.exp(-t / 0.05) * np.sin(ph) + 0.5 * np.exp(-t / 0.035) * np.sin(1.593 * ph + 1)
            + 0.3 * np.exp(-t / 0.028) * np.sin(2.136 * ph + 2) + 0.22 * np.exp(-t / 0.022) * np.sin(2.296 * ph + 0.5)
            + 0.14 * np.exp(-t / 0.018) * np.sin(2.653 * ph + 1.3))
    nz = r.standard_normal(n)
    tail = 0.055 + 0.07 * vel if not buzz else 0.035
    wires = bp(nz, 1700, 10500, 2) * np.exp(-t / tail) * (1 - np.exp(-t / 0.0012))
    wires = peq(wires, 4200, 3, 0.8)
    click = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.0007)
    y = 0.55 * body * vel ** 1.2 + 0.85 * snappy * wires * vel ** 1.15 + 0.3 * click * vel
    return fades(y, 0.0002, 0.02)


def snare_roll(t_start, t_end, v0, v1, r, rate=28.0):
    """buzz roll: strokes at ~rate/s with velocity ramp; returns list of (t, vel)"""
    out = []
    t = t_start
    i = 0
    while t < t_end:
        u = (t - t_start) / max(t_end - t_start, 1e-6)
        v = (v0 + (v1 - v0) * u ** 1.3) * (0.85 + 0.3 * (i % 2)) * r.uniform(0.9, 1.08)
        out.append((t + r.normal(0, 0.002), v))
        t += 1.0 / rate
        i += 1
    return out


def cymbal(vel=0.7, r=None, dur=2.4, bright=1.0):
    """clash cymbal: dense inharmonic partials + hiss, highs fade first"""
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    y = np.zeros(n)
    fs = np.exp(r.uniform(np.log(380), np.log(12500), 150))
    for f in fs:
        tau = 1.6 * (900 / f) ** 0.45
        y += r.uniform(0.3, 1.0) * np.exp(-t / tau) * np.sin(TAU * f * t + r.uniform(0, TAU)) / np.sqrt(150)
    hiss = hp(r.standard_normal(n), 5200, 2) * np.exp(-t / (0.7 * bright)) * 0.6
    y = (y + hiss) * (1 - np.exp(-t / 0.002))
    y += bp(r.standard_normal(n), 2000, 9000, 1) * np.exp(-t / 0.006) * 0.8
    return fades(y * vel, 0.0005, 0.2)


def timpani(f, vel=0.8, r=None, dur=2.2):
    r = r or rng(0)
    t = tt(dur)
    modes = [(f, 1.0, 1.5), (f * 1.504, 0.55, 0.9), (f * 1.742, 0.3, 0.6), (f * 2.0, 0.35, 0.5), (f * 2.245, 0.18, 0.4), (f * 2.494, 0.12, 0.3)]
    y = modal(dur, modes, r, glide=0.025 * vel, glide_tau=0.06)
    thump = lp(r.standard_normal(len(t)), 400, 2) * np.exp(-t / 0.018) * 0.9
    return fades((y + thump) * vel, 0.001, 0.1)


def brush(vel=0.5, r=None, dur=0.35, swish=False):
    r = r or rng(0)
    n = ns(dur)
    t = np.arange(n) / SR
    nz = bp(r.standard_normal(n), 900, 9000, 1)
    if swish:
        e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    else:
        e = np.exp(-t / 0.045) * (1 - np.exp(-t / 0.003))
    return nz * e * vel * 0.5


# ---------------------------------------------------------------- strings / pads
def pluck(f, vel=0.7, r=None, dur=0.9, bright=0.5, pos=0.17):
    """plucked string (pizzicato) by additive partials with frequency-dependent decay"""
    r = r or rng(0)
    t = tt(dur)
    K = max(1, int(min(28, 7000 / f)))
    tau0 = 0.55 * (110 / f) ** 0.35
    y = np.zeros_like(t)
    for k in range(1, K + 1):
        ak = abs(np.sin(np.pi * k * pos)) / k ** (1.3 - 0.6 * bright)
        tau = tau0 / (1 + 0.45 * (k - 1) * (f / 150) ** 0.4)
        fk = k * f * np.sqrt(1 + 2e-5 * k * k)
        y += ak * np.exp(-t / tau) * np.sin(TAU * fk * t + r.uniform(0, TAU))
    y += lp(r.standard_normal(len(t)), 700) * np.exp(-t / 0.008) * 0.15
    return fades(y * vel * (1 - np.exp(-t / 0.0015)), 0.0005, 0.06)


def pad(freqs, dur, vel=0.5, r=None, att=0.6, rel=0.9, warm=900.0, detune=7.0, trem=None):
    """warm pad: three detuned saw voices per note through a gentle roll-off; stereo"""
    r = r or rng(0)
    n = ns(dur + rel)
    t = np.arange(n) / SR
    env = np.ones(n)
    a = ns(att)
    env[:a] = ramp(a)
    d = ns(dur)
    env[d:] *= ramp(n - d)[::-1]
    out = np.zeros((2, n))
    for f in freqs:
        for vi, (dc, pn) in enumerate([(-detune, -0.6), (0.0, 0.0), (detune, 0.6)]):
            cents = dc + 3 * np.sin(TAU * r.uniform(0.15, 0.4) * t + r.uniform(0, TAU))
            ph = phase(f * 2 ** (cents / 1200))
            K = max(1, int(min(30, 4000 / f)))
            y = np.zeros(n)
            for k in range(1, K + 1):
                y += (1 / k) / (1 + (k * f / warm) ** 2) * np.sin(k * ph + r.uniform(0, TAU))
            th = (pn + 1) * np.pi / 4
            out[0] += y * np.cos(th)
            out[1] += y * np.sin(th)
    if trem is not None:
        out *= trem(t)[None, :]
    return out * env[None, :] * vel / np.sqrt(len(freqs) * 3)
```

### `director/sound_master.py` (387 lines)
*Shared 4x-oversampled look-ahead true-peak limiter (`limiter_4x`)*

```python
#!/usr/bin/env python3
"""
sound_master.py — Broadcast-Grade Procedural Music + Action-Locked Foley SFX + Speech-Ducked Mastering.
Produces 48kHz 24-bit stereo `mix.wav` hitting -15.0 LUFS integrated and <= -1.2 dBTP true peak.
Zero raw sine-clash harshness: all melodic/harmonic beds use warm low-passed physical models from `instruments.py`
with studio reverb impulse (`dsp.make_ir`), speech-keyed gain automation from `words.json`, and 4x oversampled limiting.
"""
import math
import os
import sys
import numpy as np
from scipy import ndimage, signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dsp
import instruments as I

SR = dsp.SR
VOICE_TARGET_LUFS = -15.0
CEIL_DBTP = -1.2


def _ns(t: float) -> int:
    return int(round(max(0.0, t) * SR))


def _r(seed: int):
    return dsp.rng(seed)


def _resample_if_needed(x: np.ndarray, src_sr: int) -> np.ndarray:
    if src_sr == SR:
        return x
    g = math.gcd(int(src_sr), SR)
    up, down = SR // g, int(src_sr) // g
    return signal.resample_poly(x, up, down, axis=-1)


def load_and_prep_voice(wav_path: str, total_samples: int) -> np.ndarray:
    v, sr = dsp.read_wav(wav_path)
    v = _resample_if_needed(v, sr)
    v = dsp.st(v)
    # Clean voice strip: remove sub-90Hz rumble, mild 220Hz box cut, crisp 3.5kHz presence + air shelf
    v = dsp.hp(v, 92, 2)
    v = dsp.peq(v, 220, -1.5, 1.0)
    v = dsp.peq(v, 3500, 2.2, 0.9)
    v = dsp.shelf(v, 8200, 1.4, kind="high")
    v = dsp.norm_to(v, VOICE_TARGET_LUFS, mode="integrated")

    out = np.zeros((2, total_samples))
    m = min(total_samples, v.shape[1])
    out[:, :m] = v[:, :m]
    return out


def infer_score_style(manifest: dict) -> str:
    explicit = manifest.get("scoreStyle")
    if explicit in ("thriller_heist", "mystery_noir", "comedy_quirky", "epic_dramatic"):
        return explicit
    moods = [s.get("mood", "night_neon") for s in manifest.get("shots", [])]
    if moods.count("night_neon") >= max(1, len(moods) // 2):
        return "thriller_heist"
    if "golden" in moods:
        return "epic_dramatic"
    if "day" in moods:
        return "comedy_quirky"
    return "mystery_noir"


def build_music_bed(manifest: dict, total_dur: float, total_samples: int, style: str) -> np.ndarray:
    """Renders warm stereo underscore matching shot pacing and mood (zero harsh leads)."""
    music = np.zeros((2, total_samples))
    verdict = manifest.get("verdict") or {}
    fps = float(manifest.get("fps", 30))
    verdict_sec = verdict["startFrame"] / fps if verdict.get("enabled") else total_dur + 10.0

    # Style harmonic & tempo specs
    specs = {
        "thriller_heist": {
            "bpm": 112.0,
            "chords": [[48, 55, 60, 63], [44, 51, 56, 63], [46, 53, 58, 62], [43, 50, 55, 62]],  # Cm - Ab - Bb - G
            "bass": [36, 36, 39, 43],
            "warm": 720.0,
            "use_vibes": True,
        },
        "mystery_noir": {
            "bpm": 92.0,
            "chords": [[50, 57, 62, 65], [46, 53, 58, 65], [45, 52, 57, 64], [48, 55, 60, 64]],  # Dm - Bb - A - C
            "bass": [38, 38, 34, 41],
            "warm": 650.0,
            "use_vibes": True,
        },
        "comedy_quirky": {
            "bpm": 116.0,
            "chords": [[46, 53, 58, 62], [48, 55, 60, 63], [53, 57, 60, 65], [46, 53, 58, 62]],  # Bb - Cm - F - Bb
            "bass": [34, 36, 41, 34],
            "warm": 880.0,
            "use_vibes": False,
        },
        "epic_dramatic": {
            "bpm": 104.0,
            "chords": [[52, 59, 64, 67], [48, 55, 60, 67], [50, 57, 62, 66], [47, 54, 59, 66]],  # Em - C - D - Bm
            "bass": [40, 36, 38, 35],
            "warm": 760.0,
            "use_vibes": True,
        },
    }[style]

    q = 60.0 / specs["bpm"]
    bar_dur = 4 * q
    n_bars = int(math.ceil(total_dur / bar_dur)) + 1

    # 1. Smooth warm pad per 2-bar chord change
    pad_buf = np.zeros((2, total_samples))
    for bar_idx in range(0, n_bars, 2):
        t0 = bar_idx * bar_dur
        if t0 >= total_dur:
            break
        dur = min(2 * bar_dur - 0.1, total_dur - t0)
        if dur < 0.4:
            continue
        chord = specs["chords"][(bar_idx // 2) % len(specs["chords"])]
        freqs = [I.m2f(m) for m in chord]
        p = I.pad(freqs, dur, vel=0.38, r=_r(100 + bar_idx), att=0.45, rel=0.6, warm=specs["warm"])
        dsp.place(pad_buf, p, t0, 1.0)

    # 2. Rhythmic low pizzicato pluck pulse + light brush percussion
    perc_buf = np.zeros((2, total_samples))
    rng_seed = 777
    for bar_idx in range(n_bars):
        chord = specs["chords"][bar_idx % len(specs["chords"])]
        b_root = specs["bass"][bar_idx % len(specs["bass"])]
        for beat in range(4):
            t = bar_idx * bar_dur + beat * q
            if t >= total_dur - 0.15:
                break
            in_verdict = t >= verdict_sec
            # Bass pluck on beats 0 & 2 (plus syncopated eighth on thriller/quirky)
            if beat in (0, 2) or (style == "thriller_heist" and beat == 3 and not in_verdict):
                f_bass = I.m2f(b_root + (12 if beat == 3 else 0))
                vel = 0.48 if beat == 0 else 0.36
                if in_verdict:
                    vel *= 0.65
                dsp.place(perc_buf, dsp.pan(I.pluck(f_bass, vel=vel, r=_r(rng_seed), dur=0.55, bright=0.35), -0.15), t, 0.7)
                rng_seed += 1

            # Sparse upper mallet shimmer (vibraphone / music box) on offbeats
            if not in_verdict and ((beat == 1 and bar_idx % 2 == 0) or (beat == 3 and bar_idx % 2 == 1)):
                m_top = chord[-1] + 12
                if specs["use_vibes"]:
                    mal = I.vibes(I.m2f(m_top), vel=0.28, r=_r(rng_seed + 10), dur=1.1, damp=0.75)
                else:
                    mal = I.musicbox(I.m2f(m_top), vel=0.30, r=_r(rng_seed + 10), dur=0.9)
                dsp.place(music, dsp.pan(mal, 0.32 if beat == 1 else -0.32), t, 0.35)
                rng_seed += 1

            # Soft brushed shaker groove on 2 & 4
            if beat in (1, 3) and t > 1.0:
                br = I.brush(vel=0.22, r=_r(rng_seed + 20), dur=0.14)
                dsp.place(perc_buf, dsp.pan(br, 0.18 if beat == 1 else -0.18), t, 0.5)
                rng_seed += 1

    # Add gentle stereo studio reverb to melodic bed
    ir = dsp.make_ir(0.75, seed=901, hf=1.4, density_lp=4800)
    wet = dsp.convolve_st(music + pad_buf * 0.45, ir) * 0.25
    bed = dsp.lp(pad_buf, 1800, 1) * 0.55 + music + perc_buf + wet

    # Clean fade-in / fade-out
    bed = dsp.fades(bed, 0.08, 0.6)
    return bed


def _whoosh_sfx(dur: float = 0.45, brightness: float = 1800.0, seed: int = 11) -> np.ndarray:
    r = _r(seed)
    n = _ns(dur)
    t = np.arange(n) / SR
    nz = dsp.bp(r.standard_normal(n), 220, brightness, 2)
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.8
    return dsp.pan(nz * env * 0.65, r.uniform(-0.25, 0.25))


def _footstep_sfx(seed: int = 21) -> np.ndarray:
    r = _r(seed)
    dur = 0.14
    t = dsp.tt(dur)
    thump = np.exp(-t / 0.025) * np.sin(dsp.phase(92 * (1 + 0.15 * np.exp(-t / 0.01)))) * 0.5
    tap = dsp.bp(r.standard_normal(len(t)), 450, 2200, 1) * np.exp(-t / 0.008) * 0.35
    return thump + tap


def _ping_sfx(freq: float = 920.0, dur: float = 0.5, seed: int = 31) -> np.ndarray:
    r = _r(seed)
    return I.glock(freq, vel=0.55, r=r, dur=dur) * 0.45


def _money_flutter_sfx(seed: int = 41) -> np.ndarray:
    r = _r(seed)
    dur = 0.48
    n = _ns(dur)
    nz = dsp.bp(r.standard_normal(n), 1800, 7500, 2)
    env = np.zeros(n)
    for k in range(6):
        st_k = _ns(k * 0.055)
        l_k = min(n - st_k, _ns(0.05))
        if l_k > 0:
            env[st_k: st_k + l_k] += np.hanning(l_k) * (0.9 - k * 0.1)
    return nz * env * 0.45


def build_sfx_stem(manifest: dict, total_samples: int) -> tuple[np.ndarray, int]:
    """Generates action-locked foley & UI SFX aligned directly to ShotSpec keyframes & FX cues."""
    sfx = np.zeros((2, total_samples))
    fps = float(manifest.get("fps", 30))
    events = 0
    seed = 5000

    for s_idx, shot in enumerate(manifest.get("shots", [])):
        t_enter = shot["startFrame"] / fps
        if s_idx > 0 or shot.get("flashOnEnter"):
            # Whoosh + soft sub impact on visual scene cuts
            dsp.place(sfx, _whoosh_sfx(0.38, 2200, seed), max(0.0, t_enter - 0.12), 0.72)
            if shot.get("flashOnEnter"):
                dsp.place(sfx, dsp.st(I.timpani(58, vel=0.45, r=_r(seed + 1), dur=0.65) * 0.55), t_enter, 0.75)
            events += 1
            seed += 3

        # Camera glides
        for ck in shot.get("camKeys", []):
            if ck.get("dur", 0) >= 14:
                tc = ck["frame"] / fps
                dsp.place(sfx, _whoosh_sfx(ck["dur"] / fps * 0.85, 1300, seed), tc, 0.34)
                events += 1
                seed += 1

        # Actor footsteps during walk spans
        for act in shot.get("actors", []):
            kfs = sorted(act.get("keyframes", []), key=lambda k: k["frame"])
            for k_idx, kf in enumerate(kfs):
                if kf.get("mode") in ("stroll", "march"):
                    f0 = kf["frame"]
                    f1 = kfs[k_idx + 1]["frame"] if k_idx + 1 < len(kfs) else shot["endFrame"]
                    t0, t1 = f0 / fps, min(shot["endFrame"], f1) / fps
                    t_step = t0 + 0.08
                    step_pan = -0.2 if kf.get("x", 0) < 0 else 0.2
                    while t_step < t1 - 0.1:
                        dsp.place(sfx, dsp.pan(_footstep_sfx(seed), step_pan), t_step, 0.42)
                        t_step += 0.42
                        seed += 1
                        events += 1

        # FX Cues (shock, burst, money, radar, sweat, note)
        for fx in shot.get("fx", []):
            tf = fx["startFrame"] / fps
            kind = fx.get("kind", "burst")
            pan_x = float(np.clip(fx.get("x", 0.0) * 0.18, -0.5, 0.5))
            if kind == "shock":
                dsp.place(sfx, dsp.st(I.timpani(66, vel=0.55, r=_r(seed), dur=0.55) * 0.5), tf, 0.8)
                dsp.place(sfx, dsp.pan(_ping_sfx(1180, 0.35, seed + 1), pan_x), tf, 0.55)
            elif kind == "burst":
                dsp.place(sfx, _whoosh_sfx(0.22, 3200, seed), tf, 0.55)
            elif kind == "money":
                dsp.place(sfx, dsp.pan(_money_flutter_sfx(seed), pan_x), tf, 0.7)
            elif kind == "radar":
                dsp.place(sfx, dsp.pan(_ping_sfx(840, 0.6, seed), pan_x), tf, 0.65)
            elif kind == "sweat":
                dsp.place(sfx, dsp.pan(I.pluck(I.m2f(72), vel=0.45, r=_r(seed), dur=0.25), pan_x), tf, 0.5)
            elif kind == "note":
                dsp.place(sfx, dsp.pan(I.vibes(I.m2f(79), vel=0.4, r=_r(seed), dur=0.7), pan_x), tf, 0.5)
            events += 1
            seed += 4

        # Special props appearing
        for pr in shot.get("props", []):
            af = pr.get("appearFrame")
            if af is not None:
                tp = af / fps
                if pr["kind"] == "safe":
                    dsp.place(sfx, dsp.st(I.timpani(52, vel=0.65, r=_r(seed), dur=0.8) * 0.6), tp, 0.8)
                elif pr["kind"] in ("phone_giant", "screen"):
                    dsp.place(sfx, dsp.pan(_ping_sfx(1050, 0.3, seed), 0.15), tp, 0.5)
                events += 1
                seed += 2

    verdict = manifest.get("verdict") or {}
    if verdict.get("enabled"):
        for opt_key, freq in [("optionA", 784.0), ("optionB", 988.0)]:
            opt = verdict.get(opt_key) or {}
            af = opt.get("appearFrame")
            if af is not None:
                dsp.place(sfx, dsp.st(_ping_sfx(freq, 0.45, seed)), af / fps, 0.55)
                events += 1
                seed += 1

    # Gentle warm reverb on SFX
    sfx_ir = dsp.make_ir(0.42, seed=992, hf=1.6, density_lp=5200)
    sfx = sfx * 0.85 + dsp.convolve_st(sfx, sfx_ir) * 0.15
    return sfx, events


def compute_duck_envelope(words: list, total_samples: int) -> np.ndarray:
    """Returns linear gain envelope in [~0.58, 1.0] driven by active speech spans."""
    mask = np.zeros(total_samples, dtype=np.float64)
    for w in words:
        s = float(w.get("startSec", w.get("s", 0.0))) - 0.08
        e = float(w.get("endSec", w.get("e", 0.0))) + 0.24
        i0, i1 = max(0, _ns(s)), min(total_samples, _ns(e))
        if i1 > i0:
            mask[i0:i1] = 1.0
    # Smooth lookahead / release envelope (~120ms blur window)
    smooth = ndimage.gaussian_filter1d(mask, sigma=_ns(0.065), mode="nearest")
    smooth = np.clip(smooth * 1.25, 0.0, 1.0)
    # Duck -5.0 dB under voice (linear 0.562), recover to 0 dB (1.0) in gaps
    duck_lin = 1.0 - (1.0 - dsp.dbg(-5.0)) * smooth
    return duck_lin


def limiter_4x(x: np.ndarray, ceil_db: float = CEIL_DBTP, look: float = 0.003, rel: float = 0.08) -> np.ndarray:
    c = dsp.dbg(ceil_db)
    n = x.shape[1]
    up = np.abs(signal.resample_poly(x, 4, 1, axis=-1)).max(0)
    pk = np.pad(up, (0, max(0, 4 * n - len(up))))[: 4 * n].reshape(n, 4).max(1)
    gr = np.minimum(1.0, c / np.maximum(pk, 1e-12))
    la = max(1, _ns(look))
    g1 = ndimage.minimum_filter1d(gr, 2 * la + 1, mode="nearest")
    g2 = g1.copy()
    idx = np.flatnonzero(g1 < 1.0)
    if len(idx):
        kr = 1.0 - np.exp(-1.0 / (rel * SR))
        gap = _ns(rel * 8)
        brk = np.flatnonzero(np.diff(idx) > gap)
        starts = np.concatenate([[idx[0]], idx[brk + 1]])
        ends = np.concatenate([idx[brk], [idx[-1]]])
        for a, b_ in zip(starts, ends):
            e = min(n, b_ + gap)
            seg = g1[a:e]
            out = np.empty(len(seg))
            g = 1.0
            for k in range(len(seg)):
                g = min(seg[k], g + (1.0 - g) * kr)
                out[k] = g
            g2[a:e] = out
    g3 = ndimage.uniform_filter1d(g2, 2 * la + 1, mode="nearest")
    g3 = np.minimum(g3, 1.0)
    return x * g3[None, :]


def master_episode_audio(manifest: dict, voice_wav: str, words_data: dict, out_mix_wav: str) -> dict:
    os.makedirs(os.path.dirname(out_mix_wav), exist_ok=True)
    total_dur = max(float(manifest["totalDurationSec"]), float(words_data["totalFrames"]) / float(manifest.get("fps", 30)))
    total_samples = _ns(total_dur)

    voice = load_and_prep_voice(voice_wav, total_samples)
    style = infer_score_style(manifest)
    music = build_music_bed(manifest, total_dur, total_samples, style)
    # Set baseline music bed at -23.0 LUFS in gaps so -5dB ducking places underscore around -28 LUFS
    music = dsp.norm_to(music, -23.0, mode="integrated")

    sfx, sfx_events = build_sfx_stem(manifest, total_samples)
    if dsp.momentary_max(sfx) > -40.0:
        sfx = dsp.norm_to(sfx, -19.0, mode="momentary")

    duck_env = compute_duck_envelope(words_data.get("words", []), total_samples)
    music_ducked = music * duck_env[None, :]
    # Lighter -2.5dB duck on SFX under active speech
    sfx_duck = 1.0 - (1.0 - dsp.dbg(-2.5)) * ((1.0 - duck_env) / max(1e-6, 1.0 - dsp.dbg(-5.0)))
    sfx_ducked = sfx * sfx_duck[None, :]

    mix = voice + music_ducked + sfx_ducked
    mix = limiter_4x(mix, ceil_db=CEIL_DBTP)

    # Fine-tune integrated LUFS to hit [-15.3, -14.7]
    cur_lufs = dsp.integrated(mix)
    if np.isfinite(cur_lufs) and abs(cur_lufs - VOICE_TARGET_LUFS) > 0.4:
        gain = dsp.dbg(np.clip(VOICE_TARGET_LUFS - cur_lufs, -3.0, 3.0))
        mix = limiter_4x(mix * gain, ceil_db=CEIL_DBTP)

    dsp.write_wav(out_mix_wav, mix, bits=24)
    final_lufs = round(float(dsp.integrated(mix)), 2)
    final_tp = round(float(dsp.true_peak(mix)), 2)
    print(f"[SoundMaster] style={style} | sfx={sfx_events} | master={final_lufs} LUFS | TP={final_tp} dBTP -> {out_mix_wav}")
    return {
        "scoreStyle": style,
        "sfxEvents": sfx_events,
        "mixLufs": final_lufs,
        "truePeakDbtp": final_tp,
        "outWav": out_mix_wav,
    }
```

### `director/qa_auditor.py` (171 lines)
*Automated MP4 validator: H.264/AAC ffprobe + FFmpeg `ebur128` + frame black/blown-white/freeze check + JPEG contact sheet*

```python
#!/usr/bin/env python3
"""
qa_auditor.py — Automated broadcast QA + visual contact sheet generator for Toon Studio MP4s.
Checks video stream specs, ITU-R BS.1770-4 / EBU R128 loudness & true peak via FFmpeg,
black/white/frozen frame anomalies, and renders a multi-frame JPEG contact sheet + shot stills.
"""
import json
import os
import re
import subprocess
import numpy as np
from PIL import Image, ImageDraw


def ffprobe_streams(mp4_path: str) -> dict:
    cmd = [
        "ffprobe", "-v", "error", "-show_streams", "-show_format",
        "-of", "json", mp4_path,
    ]
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out)


def measure_ebur128(mp4_path: str) -> dict:
    proc = subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-nostats", "-i", mp4_path,
            "-af", "ebur128=peak=true", "-f", "null", "-",
        ],
        capture_output=True,
        text=True,
        timeout=180,
    )
    txt = proc.stderr
    i_match = re.findall(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS", txt)
    lra_match = re.findall(r"LRA:\s*(-?\d+(?:\.\d+)?)\s*LU", txt)
    tp_match = re.findall(r"Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS", txt)
    return {
        "integrated_lufs": float(i_match[-1]) if i_match else None,
        "lra_lu": float(lra_match[-1]) if lra_match else None,
        "true_peak_dbfs": float(tp_match[-1]) if tp_match else None,
    }


def sample_video_stats_and_sheet(
    mp4_path: str,
    shot_mid_secs: list[tuple[str, float]],
    out_dir: str,
    sample_fps: float = 2.0,
) -> dict:
    """Samples frames via FFmpeg pipe to detect black/white/frozen spans and writes stills + contact sheet."""
    os.makedirs(out_dir, exist_ok=True)
    w, h = 270, 480
    cmd = [
        "ffmpeg", "-v", "error", "-i", mp4_path,
        "-vf", f"fps={sample_fps},scale={w}:{h}",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ]
    raw = subprocess.check_output(cmd)
    frame_bytes = w * h * 3
    n_frames = len(raw) // frame_bytes
    if n_frames == 0:
        return {"error": "No decoded frames", "sampleCount": 0}

    arr = np.frombuffer(raw[: n_frames * frame_bytes], dtype=np.uint8).reshape(n_frames, h, w, 3)
    luma = (0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]).mean(axis=(1, 2)) / 255.0

    black_indices = [int(i) for i in np.where(luma < 0.03)[0]]
    # True blown-out pure white error threshold (allows intentional light warm cream #F3EFE4 paper cards ~0.941)
    white_indices = [int(i) for i in np.where(luma > 0.985)[0]]

    # Check frozen stretches (> 2.0 seconds near-zero diff before last 3s verdict hold)
    cutoff = max(1, n_frames - int(3.0 * sample_fps))
    diffs = np.abs(arr[1:cutoff].astype(np.int16) - arr[: cutoff - 1].astype(np.int16)).mean(axis=(1, 2, 3)) if cutoff > 2 else np.array([])
    frozen_run = 0
    max_frozen_run = 0
    for d in diffs:
        if d < 0.35:
            frozen_run += 1
            max_frozen_run = max(max_frozen_run, frozen_run)
        else:
            frozen_run = 0

    # Extract full-res stills for each shot midpoint + save contact sheet
    still_paths = []
    thumbs = []
    for label, t_sec in shot_mid_secs:
        sp = os.path.join(out_dir, f"mp4_{label}.jpg")
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error", "-ss", f"{t_sec:.2f}",
                "-i", mp4_path, "-vframes", "1", "-q:v", "2", sp,
            ],
            check=True,
        )
        still_paths.append(sp)
        im = Image.open(sp).convert("RGB").resize((360, 640), Image.Resampling.LANCZOS)
        draw = ImageDraw.Draw(im)
        draw.rectangle([8, 8, 220, 42], fill=(10, 15, 30))
        draw.text((16, 16), f"{label} @ {t_sec:.1f}s", fill=(250, 204, 21))
        thumbs.append(im)

    sheet_path = ""
    if thumbs:
        cols = min(4, len(thumbs))
        rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 360, rows * 640), (8, 12, 22))
        for idx, th in enumerate(thumbs):
            r_idx, c_idx = divmod(idx, cols)
            sheet.paste(th, (c_idx * 360, r_idx * 640))
        sheet_path = os.path.join(out_dir, "contact_sheet.jpg")
        sheet.save(sheet_path, quality=90)

    return {
        "sampleCount": n_frames,
        "minLuma": round(float(luma.min()), 3),
        "maxLuma": round(float(luma.max()), 3),
        "meanLuma": round(float(luma.mean()), 3),
        "blackFrames": black_indices,
        "whiteFrames": white_indices,
        "maxFrozenSec": round(max_frozen_run / sample_fps, 2),
        "stillPaths": still_paths,
        "contactSheet": sheet_path,
    }


def audit_video(mp4_path: str, manifest: dict, out_dir: str) -> dict:
    info = ffprobe_streams(mp4_path)
    streams = info.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)
    ebur = measure_ebur128(mp4_path)

    fps = float(manifest.get("fps", 30))
    mids = []
    for s in manifest.get("shots", []):
        mid_f = 0.5 * (s["startFrame"] + s["endFrame"])
        mids.append((s["id"], mid_f / fps))

    vis = sample_video_stats_and_sheet(mp4_path, mids, out_dir)

    failures = []
    if not v_stream or int(v_stream.get("width", 0)) != 1080 or int(v_stream.get("height", 0)) != 1920:
        failures.append(f"Invalid video dimensions: {v_stream}")
    if not a_stream:
        failures.append("Missing audio stream in MP4!")
    if ebur["integrated_lufs"] is None or not (-18.0 <= ebur["integrated_lufs"] <= -12.0):
        failures.append(f"Loudness out of range: {ebur['integrated_lufs']} LUFS (expected -18..-12)")
    if ebur["true_peak_dbfs"] is not None and ebur["true_peak_dbfs"] > -0.3:
        failures.append(f"True peak clipping risk: {ebur['true_peak_dbfs']} dBFS")
    if vis.get("blackFrames"):
        failures.append(f"Black frames detected at sample indices: {vis['blackFrames'][:5]}")
    if vis.get("whiteFrames"):
        failures.append(f"Overexposed white frames at sample indices: {vis['whiteFrames'][:5]}")
    if vis.get("maxFrozenSec", 0) > 2.5:
        failures.append(f"Long frozen visual span: {vis['maxFrozenSec']}s")

    report = {
        "passed": len(failures) == 0,
        "failures": failures,
        "durationSec": float(info.get("format", {}).get("duration", 0.0)),
        "sizeMB": round(os.path.getsize(mp4_path) / (1024 * 1024), 2),
        "videoCodec": v_stream.get("codec_name") if v_stream else None,
        "audioCodec": a_stream.get("codec_name") if a_stream else None,
        "audioSampleRate": a_stream.get("sample_rate") if a_stream else None,
        "ebur128": ebur,
        "visual": vis,
    }
    print(f"[QA] Passed={report['passed']} | {report['durationSec']:.2f}s | {report['sizeMB']} MB | "
          f"I={ebur['integrated_lufs']} LUFS | TP={ebur['true_peak_dbfs']} dBFS | Failures={failures}")
    return report
```

---

## SECTION 7: SAMPLE VERIFIED EPISODE BLUEPRINT & EXECUTION PROTOCOL

### `viral_director/out/one_percent_rule_blueprint.json` (556 lines)
*Verified 11-beat interactive episode generated by `gemini-4-hydrogen` and tuned for 1-4 word minimal visual discipline.*

```json
{
  "episodeId": "one_percent_rule",
  "title": "THE 1% BATTERY BET",
  "seriesLabel": "EPISODE 1",
  "scoreStyle": "thriller_mallets",
  "cast": {
    "you": {
      "name": "You",
      "skinTone": "#f4efe8",
      "hoodColor": "#2c353d",
      "hairColor": "#4a3022",
      "hair": "cap",
      "glasses": "none",
      "blush": true
    },
    "friend": {
      "name": "Sam",
      "skinTone": "#f5e8df",
      "hoodColor": "#7f1d1d",
      "hairColor": "#5b3b28",
      "hair": "spiky",
      "glasses": "none",
      "blush": true
    }
  },
  "beats": [
    {
      "beatId": "b1",
      "narration": "2:14 AM. Your phone hits one percent. Suddenly, a glitching pop-up freezes your screen.",
      "highlightWords": [
        "ONE PERCENT",
        "FREEZES"
      ],
      "template": "scene_character",
      "sfxTrigger": "phone_buzz",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "PRIZE",
          "value": "$10,000",
          "accent": "#4ade80"
        }
      ],
      "backdrop": "bedroom",
      "mood": "dark_moody",
      "topTitle": {
        "eyebrow": "EPISODE 1",
        "headline": "THE 1% RULE"
      },
      "actors": [
        {
          "castId": "you",
          "x": 0,
          "scale": 1.0,
          "expr": "shock",
          "prop": "phone_glow",
          "facing": "front",
          "speaking": false
        }
      ],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b2",
      "narration": "Hold exactly one percent until noon for ten thousand dollars. Hit zero or two, you lose.",
      "highlightWords": [
        "TEN THOUSAND",
        "LOSE"
      ],
      "template": "phone_ui",
      "sfxTrigger": "pop",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "TARGET",
          "value": "12:00 PM",
          "accent": "#fbbf24"
        }
      ],
      "backdrop": "bedroom",
      "mood": "dark_moody",
      "topTitle": null,
      "actors": [],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": {
        "type": "lockscreen_alert",
        "appName": "ZERO_MARGIN",
        "title": "1% SURVIVAL BET",
        "body": "0% OR 2% = FAIL",
        "badge": "$10,000"
      },
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b3",
      "narration": "You check your inbox. Your landlord just sent a final eviction notice due at noon.",
      "highlightWords": [
        "EVICTION",
        "NOON"
      ],
      "template": "email_card",
      "sfxTrigger": "stamp",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "RENT DUE",
          "value": "$1,850",
          "accent": "#dc2626"
        }
      ],
      "backdrop": "bedroom",
      "mood": "cream_editorial",
      "topTitle": null,
      "actors": [],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": {
        "from": "Oakwood Realty",
        "subject": "$1,850 OVERDUE",
        "body": "DUE 12:00 PM TODAY",
        "stamp": "OVERDUE",
        "stampColor": "#dc2626"
      },
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b4",
      "narration": "You kill Wi-Fi, dim the screen to zero, and tape your charger to the wall.",
      "highlightWords": [
        "KILL WI-FI",
        "TAPE"
      ],
      "template": "scene_character",
      "sfxTrigger": "whoosh",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "TIME LEFT",
          "value": "5 HRS",
          "accent": "#fbbf24"
        }
      ],
      "backdrop": "bedroom",
      "mood": "warm_morning",
      "topTitle": null,
      "actors": [
        {
          "castId": "you",
          "x": -0.2,
          "scale": 1.0,
          "expr": "exhausted",
          "prop": "phone",
          "facing": "front",
          "speaking": false
        }
      ],
      "zoomBubble": {
        "prop": "alarm_clock",
        "label": "7:00 AM \u2022 STILL 1%"
      },
      "speechBubble": null,
      "cornerTag": {
        "text": "BRIGHTNESS: 0%"
      },
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b5",
      "narration": "Four hours pass. One percent barely clings to life. Only sixty minutes left to payday.",
      "highlightWords": [
        "ONE PERCENT",
        "SIXTY MINUTES"
      ],
      "template": "cream_stat",
      "sfxTrigger": "pop",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "TIME LEFT",
          "value": "59 MIN",
          "accent": "#4ade80"
        }
      ],
      "backdrop": "void_glow",
      "mood": "cream_editorial",
      "topTitle": null,
      "actors": [],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": {
        "bigStat": "1%",
        "subLabel": "59 MINUTES REMAINING",
        "tag": "DO NOT CHARGE \u2022 DO NOT DIE"
      },
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b6",
      "narration": "Bang, bang, bang! Your friend Sam bursts in, pale and sweating, holding his broken keys.",
      "highlightWords": [
        "BURSTS IN",
        "BROKEN KEYS"
      ],
      "template": "scene_character",
      "sfxTrigger": "knock",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "PRIZE",
          "value": "$10,000",
          "accent": "#4ade80"
        }
      ],
      "backdrop": "doorway",
      "mood": "day_bright",
      "topTitle": null,
      "actors": [
        {
          "castId": "you",
          "x": -0.45,
          "scale": 1.0,
          "expr": "worried",
          "prop": "phone",
          "facing": "right",
          "speaking": false
        },
        {
          "castId": "friend",
          "x": 0.45,
          "scale": 1.0,
          "expr": "shock",
          "prop": "none",
          "facing": "left",
          "speaking": true
        }
      ],
      "zoomBubble": null,
      "speechBubble": {
        "speaker": "friend",
        "text": "CAR STALLED ON TRACKS!"
      },
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b7",
      "narration": "Before you can answer, your screen flashes red. Thirty seconds left before total shutdown.",
      "highlightWords": [
        "FLASHES RED",
        "SHUTDOWN"
      ],
      "template": "phone_ui",
      "sfxTrigger": "phone_buzz",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "SHUTDOWN",
          "value": "00:30",
          "accent": "#dc2626"
        }
      ],
      "backdrop": "doorway",
      "mood": "tense_crimson",
      "topTitle": null,
      "actors": [],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": {
        "type": "system_warning",
        "appName": "LOW BATTERY",
        "title": "SHUTDOWN IN 00:30",
        "body": "1% LEFT \u2022 CONNECT CHARGER",
        "badge": "CRITICAL"
      },
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b8",
      "narration": "You sprint to the counter. Your charger sits right there, glowing like a trap.",
      "highlightWords": [
        "CHARGER",
        "TRAP"
      ],
      "template": "scene_character",
      "sfxTrigger": "sting",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "SHUTDOWN",
          "value": "00:18",
          "accent": "#dc2626"
        }
      ],
      "backdrop": "kitchen",
      "mood": "tense_crimson",
      "topTitle": null,
      "actors": [
        {
          "castId": "you",
          "x": -0.2,
          "scale": 1.0,
          "expr": "worried",
          "prop": "phone",
          "facing": "front",
          "speaking": false
        }
      ],
      "zoomBubble": {
        "prop": "phone_alert",
        "label": "2% = FORFEIT $10K"
      },
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b9",
      "narration": "Plug it in for one second, it jumps to two percent and voids ten grand.",
      "highlightWords": [
        "TWO PERCENT",
        "VOIDS"
      ],
      "template": "split_compare",
      "sfxTrigger": "pop",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "RENT DUE",
          "value": "$1,850",
          "accent": "#dc2626"
        }
      ],
      "backdrop": "void_glow",
      "mood": "cream_editorial",
      "topTitle": null,
      "actors": [],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": {
        "leftTitle": "CALL TOW",
        "leftBody": "LOSE $10,000",
        "rightTitle": "HOLD 1%",
        "rightBody": "RISK CAR"
      },
      "climaxFork": null
    },
    {
      "beatId": "b10",
      "narration": "Sam screams from the porch. A train horn blasts two blocks away. Ten seconds left!",
      "highlightWords": [
        "TRAIN HORN",
        "TEN SECONDS"
      ],
      "template": "scene_character",
      "sfxTrigger": "sting",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "SHUTDOWN",
          "value": "00:10",
          "accent": "#dc2626"
        }
      ],
      "backdrop": "doorway",
      "mood": "tense_crimson",
      "topTitle": null,
      "actors": [
        {
          "castId": "you",
          "x": -0.4,
          "scale": 1.0,
          "expr": "shock",
          "prop": "phone",
          "facing": "right",
          "speaking": false
        },
        {
          "castId": "friend",
          "x": 0.45,
          "scale": 1.0,
          "expr": "angry",
          "prop": "none",
          "facing": "left",
          "speaking": true
        }
      ],
      "zoomBubble": null,
      "speechBubble": {
        "speaker": "friend",
        "text": "TRAIN IS COMING!"
      },
      "cornerTag": {
        "text": "00:10 LEFT"
      },
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": null
    },
    {
      "beatId": "b11",
      "narration": "Save Sam's car and lose your rent money, or sprint outside and pray? Comment your choice!",
      "highlightWords": [
        "COMMENT",
        "YOUR CHOICE"
      ],
      "template": "climax_fork",
      "sfxTrigger": "sting",
      "hudPills": [
        {
          "label": "BATTERY",
          "value": "1%",
          "accent": "#ef4444"
        },
        {
          "label": "PRIZE",
          "value": "$10,000",
          "accent": "#4ade80"
        }
      ],
      "backdrop": "void_glow",
      "mood": "tense_crimson",
      "topTitle": null,
      "actors": [],
      "zoomBubble": null,
      "speechBubble": null,
      "cornerTag": null,
      "ghostOverlay": null,
      "creamStat": null,
      "phoneUi": null,
      "emailCard": null,
      "commentCard": null,
      "mathFork": null,
      "splitCompare": null,
      "climaxFork": {
        "prompt": "WHAT DO YOU DO?",
        "optionA": "CALL 911",
        "optionB": "LOCK PHONE",
        "cta": "Comment A or B"
      }
    }
  ],
  "_modelUsed": "gemini-4-hydrogen",
  "topic": "THE 1% BATTERY BET"
}
```

### Step-by-Step Build & Verification Workflow (Agent Execution Order)

1. **Create Environments:**
   ```powershell
   # Python 3.13 virtualenv
   py -3.13 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install numpy scipy soundfile pillow edge-tts requests python-dotenv groq faster-whisper

   # Node dependencies inside viral_studio/
   cmd /c "cd /d viral_studio && npm install"
   ```
2. **Smoke Check & Stills-First Iteration:**
   - Run preview stills FIRST (~30–60s including TTS & bundle) before committing to a full MP4 render:
   ```powershell
   .\.venv\Scripts\python.exe viral_director\run.py --auto --stills-only
   ```
   - Call `read_file` on **every single JPEG** generated inside `viral_studio/out/<slug>_stills/`. Check that:
     - Top HUD pills never collide with titles or speech bubbles.
     - Zoom bubble label pills stay cleanly readable below the circle.
     - Characters never overlap each other or foreground props.
     - No browser default serif (Times New Roman) appears anywhere.
3. **Full Broadcast Render + Automated QA:**
   ```powershell
   # Re-use edited blueprint (--spec) or direct any new topic (--topic '...'):
   .\.venv\Scripts\python.exe viral_director\run.py --spec viral_director\out\<slug>_blueprint.json --out FinalReel.mp4
   ```
   - Inspect `viral_studio/out/<slug>_qa/contact_sheet.jpg` with `read_file` and confirm `qa["passed"] == True` (`integrated_lufs` in `[-18, -12]`, `true_peak_dbfs <= -0.3`, `blackFrames == []`, `whiteFrames == []`, `maxFrozenSec <= 2.5`).

---

## SECTION 8: OPTIONAL 3D ENGINE NOTES (IF CUSTOM 3D WORLD CUTAWAYS ARE EVER NEEDED)

Although **`viral_studio/` (Pure 2D Layered Vector + Motion Cards)** is strictly recommended as the default engine for fast (~2.5 min), crisp, high-retention reels matching `Video-85048` / `63760` / `25893`, a companion 3D studio (`director/` + `studio/`) using `three@0.175.0` + `@react-three/fiber@9.1.2` + `@react-three/postprocessing@3.0.4` was also validated on this machine. Key rules learned if ever invoking 3D:
- On Windows laptops, always pass **`--gl=angle`** to Remotion still/video CLI.
- Vertical 9:16 portrait narrows horizontal perspective severely: `halfWidth = distance * tan(fov/2) * 0.5625` (at `d=3.5m, fov=42deg`, screen width is only `+/-0.76m`!). Always run 3D camera-space frustum projection checks (`NDC.x in [-0.58, +0.58]`) and keep distance `>= 2.85m` (`>= 4.4m` behind verdict overlays) to avoid clipped characters.
- Pin `@react-three/fiber@9.1.2` + `three@0.175.0` + `postprocessing@6.37.2` + `remotion@4.0.310` identically; newer mismatch builds throw WebGL/React 19 peer errors.
