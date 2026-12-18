import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hasR2Config, serveMediaObject, uploadMediaObject } from "./mediaStore.mjs";
import {
  dbEnqueueRenderJob,
  dbGetEpisodeMedia,
  dbGetRenderJob,
  dbGetWorkspace,
  dbLoadVault,
  dbPersistFullVault,
  dbPopHistory,
  dbPushHistory,
  hasDatabase,
} from "./db.mjs";
import { generateI2VClip, generateRealImage } from "./imageProvider.mjs";

const SESSION_COOKIE = "rinoshek_session";
const KEYS_COOKIE = "rinoshek_user_keys";
const TMP_VAULT_PATH = path.join(os.tmpdir(), "rinoshek_vault.json");
const TMP_HISTORY_PATH = path.join(os.tmpdir(), "rinoshek_vault_history.json");
const DEFAULT_DRIVE_FOLDER_ID = process.env.RINOSHEK_DRIVE_FOLDER_ID || "1O-fPEapYTX4B7ZrTXv9NvzvBYhMBN94f";

const DEFAULT_SETS = [
  "subway_corridor",
  "isometric_cutaway",
  "office_control",
  "alley_street",
  "interrogation_dossier",
  "city_block_map",
  "apartment_night",
  "car_interior_rain",
  "evidence_room",
  "rooftop_night",
  "parking_garage",
];
const DEFAULT_MOODS = ["cold_cyan", "amber_noir", "crimson_alert", "phosphor_green"];
const DEFAULT_CAMERAS = ["dolly_push", "over_shoulder", "isometric_orbit", "low_hero", "rack_focus", "wide_establish"];
const DEFAULT_VISUALS = ["scene_2d", "editorial_card", "phone_pov", "tactical_map", "evidence_board", "cctv_freeze"];
const VISUAL_MODES = [
  "ai_scene",
  "video_clip",
  "media_player",
  "stat_chart",
  "document_card",
  "phone_ui",
  "choice_split",
  "polaroid_outro",
  "generated_scene",
  "kinetic_stamp",
  "legacy_2d",
  "3d_stage",
];
const CUTAWAY_MODES = new Set(["media_player", "stat_chart", "document_card", "phone_ui", "choice_split", "polaroid_outro", "kinetic_stamp"]);
const SHOT_SCALES = [
  "wide_establishing",
  "medium_action",
  "closeup_emotion",
  "over_the_shoulder",
  "object_macro",
  "two_shot",
];
const CAMERA_MOTIONS = ["slow_push", "crash_zoom", "pan_left", "pan_right", "handheld_shake", "static", "static_cut"];
const STORY_FORMAT_PROMPTS = {
  story_explainer:
    "STORY / POP-CULTURE EXPLAINER: Tell the fascinating behind-the-scenes story of a song, book, movie, artist, or cultural moment. Use punchy documentary pacing, dates/charts/milestones, and rich visual variety — NEVER invent detective/crime/case jargon.",
  cinematic_story:
    "SERIALIZED CHARACTER STORY: Tell an emotional, gripping sci-fi, drama, survival, or fantasy narrative with vivid characters, evolving environments, and genuine emotional stakes — ZERO detective/evidence-vault tropes.",
  myth_history:
    "MYTHOLOGY & HISTORY LORE: Tell timeless epics, ancient texts, or historical turning points with period-authentic imagery, cultural reverence, and dramatic storytelling — NEVER modernize into offices or CSI language.",
  true_story:
    "BIOGRAPHY & UNTOLD FACTS: Reveal surprising real-life turning points, obsessions, and human triumphs with crisp concrete numbers and atmospheric scenes — ZERO police/evidence clichés.",
  pov_thriller:
    "POV THRILLER: 2nd-person ('you') high-tension scenario with an eerie rule or escalating dilemma, cutting rapidly between POV scenes, messages, and an impossible choice.",
  comment_saga:
    "COMMENT-DRIVEN SAGA: Open on a sharp hook, spotlight or answer a bold viewer theory mid-story, and drive toward a debate-sparking dilemma.",
  tactical_dilemma:
    "HIGH-STAKES HYPOTHETICAL: Open on clear rules, money, or countdown stakes and trace unexpected consequences step by step.",
  mystery_case:
    "MYSTERY INVESTIGATION: Classic forensic/investigative mystery with timestamps, clues, contradictions, and suspect reveals.",
  custom:
    "CUSTOM FORMAT: Follow the creator's exact custom genre, tone, and premise with zero boilerplate tropes.",
};
const VISUAL_STYLE_DESCRIPTORS = {
  auto: "Auto-match the authentic visual medium, era, lighting, and color palette of the story.",
  stylized_3d_miniature: "Stylized 3D Toy / Clay Cinema — tactile matte miniature lighting, expressive appealing proportions, soft cinematic depth of field, warm story colors.",
  painterly_2d: "Painterly 2D Epic Illustration — rich expressive brushstrokes, atmospheric volumetric lighting, storybook composition.",
  cinematic_anime: "Cinematic Anime — Makoto Shinkai inspired cel shading, dramatic skies, crisp expressive eyes, luminous rim light.",
  graphic_novel: "Bold Graphic Novel — crisp architectural ink linework, stylized editorial color blocking, dramatic shadows.",
  photoreal_cinematic: "Cinematic Film Stills — 35mm anamorphic film photography, shallow depth of field, natural film grain and moody lighting.",
};
const GEMINI_IMAGE_MODELS = [
  "gemini-3.1-flash-image",
  "gemini-nano-banana-2.1",
  "gemini-2.5-flash-image",
];

function buildShotVisualFields(b) {
  return {
    visualMode: VISUAL_MODES.includes(b.visualMode) ? b.visualMode : undefined,
    shotGroupId: b.shotGroupId || undefined,
    worldBackdrop: b.worldBackdrop || undefined,
    sceneDirective: b.sceneDirective || undefined,
    scenePrompt: b.sceneDirective || b.scenePrompt || undefined,
    sceneAssetUrl: b.sceneAssetUrl || undefined,
    presentCastIds: Array.isArray(b.presentCastIds) ? b.presentCastIds : undefined,
    castMutations: Array.isArray(b.castMutations) ? b.castMutations : undefined,
    cameraMotion: CAMERA_MOTIONS.includes(b.cameraMotion) ? b.cameraMotion : undefined,
    moodGrade: b.moodGrade || undefined,
    hudHeader: b.hudHeader || undefined,
    hudMutations: b.hudMutations && typeof b.hudMutations === "object" ? b.hudMutations : undefined,
    hudUpdates: (b.hudMutations || b.hudUpdates) && typeof (b.hudMutations || b.hudUpdates) === "object" ? (b.hudMutations || b.hudUpdates) : undefined,
    overlayData: b.overlayData && typeof b.overlayData === "object" ? b.overlayData : undefined,
    shotScale: SHOT_SCALES.includes(b.shotScale) ? b.shotScale : undefined,
    labelTape: b.labelTape || undefined,
    clipVideoUrl: b.clipVideoUrl || undefined,
    chartData: b.chartData || undefined,
    documentData: b.documentData || undefined,
    mediaPlayerData: b.mediaPlayerData || undefined,
    polaroidData: b.polaroidData || undefined,
    sceneProviderBadge: b.sceneProviderBadge || undefined,
    scenePromptUsed: b.scenePromptUsed || undefined,
    sceneError: b.sceneError || undefined,
    sceneImageHash: b.sceneImageHash || undefined,
  };
}

const GEMINI_MODELS = [
  process.env.GEMINI_DIRECTOR_MODEL || "gemini-3-flash-preview",
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
];
const GEMINI_TTS_MODELS = [
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
  "gemini-2.5-flash-preview-tts",
];
let LAST_MODEL_FALLBACKS = [];

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

function slugId(raw, prefix = "id") {
  const clean = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return clean ? `${prefix}_${clean.slice(0, 28)}` : `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function getSecret() {
  return (
    process.env.AUTH_SECRET ||
    crypto
      .createHash("sha256")
      .update(`${process.env.VERCEL_URL || "rinoshek"}:${process.env.RINOSHEK_USER || "ShekRino"}:${DEFAULT_DRIVE_FOLDER_ID}`)
      .digest("hex")
  );
}

function signPayload(dataObj) {
  const payload = Buffer.from(JSON.stringify(dataObj), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyPayload(token) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".", 2);
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers?.cookie || "";
  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function appendSetCookie(res, cookieStr) {
  const prev = res.getHeader("Set-Cookie");
  if (!prev) {
    res.setHeader("Set-Cookie", [cookieStr]);
  } else if (Array.isArray(prev)) {
    res.setHeader("Set-Cookie", [...prev, cookieStr]);
  } else {
    res.setHeader("Set-Cookie", [String(prev), cookieStr]);
  }
}

function makeCookieHeader(name, value, maxAgeSec, req) {
  const proto = String(req.headers?.["x-forwarded-proto"] || "").toLowerCase();
  const isHttps = proto === "https" || Boolean(process.env.VERCEL);
  const parts = [`${name}=${encodeURIComponent(value)}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAgeSec}`];
  if (isHttps) parts.push("Secure");
  return parts.join("; ");
}

function getAuthUsers() {
  const users = [
    {
      username: (process.env.RINOSHEK_USER || "ShekRino").trim(),
      password: (process.env.RINOSHEK_PASS || "123456").trim(),
      displayName: "ShekRino",
      role: "owner",
    },
  ];
  const fUser = (process.env.RINOSHEK_FRIEND_USER || "").trim();
  const fPass = (process.env.RINOSHEK_FRIEND_PASS || "").trim();
  if (fUser && fPass) {
    users.push({ username: fUser, password: fPass, displayName: fUser, role: "collaborator" });
  }
  return users;
}

function getRequestUser(req) {
  const cookies = parseCookies(req);
  const sess = verifyPayload(cookies[SESSION_COOKIE]);
  if (!sess?.username) return null;
  return {
    username: String(sess.username),
    displayName: String(sess.displayName || sess.username),
    role: String(sess.role || "owner"),
  };
}

function getEffectiveKeys(req) {
  const cookies = parseCookies(req);
  const cookieKeys = verifyPayload(cookies[KEYS_COOKIE]) || {};
  const h = req.headers || {};
  const geminiKey = String(h["x-gemini-api-key"] || cookieKeys.GEMINI_API_KEY || process.env.GEMINI_API_KEY || "").trim();
  const groqKey = String(h["x-groq-api-key"] || cookieKeys.GROQ_API_KEY || process.env.GROQ_API_KEY || "").trim();
  const elevenKey = String(h["x-elevenlabs-api-key"] || cookieKeys.ELEVENLABS_API_KEY || process.env.ELEVENLABS_API_KEY || "").trim();
  const openaiKey = String(h["x-openai-api-key"] || cookieKeys.OPENAI_API_KEY || process.env.OPENAI_API_KEY || "").trim();
  const hfToken = String(h["x-hf-token"] || cookieKeys.HF_TOKEN || process.env.HF_TOKEN || "").trim();
  const falKey = String(h["x-fal-key"] || cookieKeys.FAL_KEY || process.env.FAL_KEY || "").trim();
  const cfAccountId = String(h["x-cf-account-id"] || cookieKeys.CF_ACCOUNT_ID || process.env.CF_ACCOUNT_ID || "").trim();
  const cfApiToken = String(h["x-cf-api-token"] || cookieKeys.CF_API_TOKEN || process.env.CF_API_TOKEN || "").trim();
  return {
    GEMINI_API_KEY: geminiKey,
    GROQ_API_KEY: groqKey,
    ELEVENLABS_API_KEY: elevenKey,
    OPENAI_API_KEY: openaiKey,
    HF_TOKEN: hfToken,
    FAL_KEY: falKey,
    CF_ACCOUNT_ID: cfAccountId,
    CF_API_TOKEN: cfApiToken,
    GEMINI_DIRECTOR_MODEL: String(cookieKeys.GEMINI_DIRECTOR_MODEL || process.env.GEMINI_DIRECTOR_MODEL || "gemini-3-flash-preview").trim(),
    GEMINI_VISION_MODEL: String(cookieKeys.GEMINI_VISION_MODEL || process.env.GEMINI_VISION_MODEL || "gemini-3-flash-preview").trim(),
    RINOSHEK_DRIVE_FOLDER_ID: String(cookieKeys.RINOSHEK_DRIVE_FOLDER_ID || DEFAULT_DRIVE_FOLDER_ID).trim(),
  };
}

function maskSecret(val) {
  const clean = String(val || "").trim();
  if (!clean) return "";
  if (clean.length <= 8) return "••••••••";
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

// ── Persistent Storage (Upstash Redis if configured, else /tmp seeded from bundle) ──
function hasUpstash() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

async function upstashCmd(...parts) {
  const url = process.env.UPSTASH_REDIS_REST_URL.replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const resp = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(parts),
  });
  if (!resp.ok) throw new Error(`Upstash HTTP ${resp.status}`);
  return resp.json();
}

function defaultSeedVault() {
  const repoVaultPaths = [
    path.join(process.cwd(), "fern_studio", "data", "vault.json"),
    path.join(process.cwd(), "studio", "dist-dashboard", "demo_vault.json"),
    path.join(process.cwd(), "studio", "public", "demo_vault.json"),
  ];
  for (const p of repoVaultPaths) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
        if (parsed && Array.isArray(parsed.accounts)) return parsed;
      }
    } catch {
      // ignore fallback parse error
    }
  }
  const ts = nowIso();
  const serId = "ser_starter_01";
  const epId = "ep_starter_01_ep1";
  const starterBeats = [
    {
      id: "b1",
      narration: "At 2:14 AM, the office badge unlocked from the inside.",
      speakerCastId: "narrator",
      voice: "andrew",
      set: "subway_corridor",
      mood: "cold_cyan",
      cameraPreset: "dolly_push",
      visualType: "scene_2d",
      expression: "suspicious",
      framing: "medium",
      sfxTrigger: "shutter",
      roomTone: "subway_hum",
      pauseAfterMs: 140,
      hudLeft: "CAM 04 · LEVEL B2",
      hudRight: "02:14 AM",
      highlightWords: ["2:14", "AM", "INSIDE"],
      actors: [{ castId: "subject_01", startPos: [0, 0, -4.6], facingDeg: 0, mode: "stand", expression: "suspicious" }],
    },
  ];
  const manifest = compileManifestFromBeats(epId, "Part 1", starterBeats, {
    subject_01: { id: "subject_01", name: "Subject 01", role: "Lead", coatColor: "#1e293b", trouserColor: "#131924", skinTone: "#e2b698", accentColor: "#38bdf8", heightScale: 1, headgear: "none", accessory: "none", voice: "andrew" },
  });
  return {
    version: 1,
    vaultRevision: 1,
    undoDepth: 0,
    redoDepth: 0,
    accounts: [
      {
        id: "acc_ig_rinoshek",
        handle: "@RinoShekStudio",
        platform: "IG",
        displayName: "RinoShek Stories",
        niche: "2D Noir & Editorial Mystery",
        defaultVoice: "andrew",
        createdAt: ts,
        series: [
          {
            id: serId,
            title: "Corridor B2",
            premise: "Every Tuesday at 2:14 AM, one sealed camera freezes for 19 seconds.",
            genreTone: "Tense investigative 2D noir documentary",
            defaultSet: "subway_corridor",
            defaultMood: "cold_cyan",
            targetDurationSec: 35,
            plannedParts: 3,
            storyFormat: "mystery_case",
            storyStatus: "ongoing",
            projectStatus: "in_progress",
            cast: {
              subject_01: { id: "subject_01", name: "Subject 01", role: "Lead", coatColor: "#1e293b", trouserColor: "#131924", skinTone: "#e2b698", accentColor: "#38bdf8", heightScale: 1, headgear: "none", accessory: "none", voice: "andrew" },
            },
            loreFacts: [],
            unresolvedThreads: ["Who swiped the badge at 2:14 AM?"],
            viewerTopComment: "",
            locationsSeen: ["subway_corridor"],
            episodes: [],
            activeDraft: {
              episodeId: epId,
              episodeNumber: 1,
              title: "Corridor B2 · Part 1",
              logline: "Every Tuesday at 2:14 AM, one sealed camera freezes for 19 seconds.",
              coverHeadline: "CORRIDOR B2",
              hookHeadline: "19 SECONDS MISSING",
              endingMode: "cliffhanger",
              version: 1,
              hooks: [],
              beats: starterBeats,
              manifest,
            },
          },
        ],
      },
    ],
  };
}

async function loadHistory() {
  if (hasUpstash()) {
    try {
      const res = await upstashCmd("GET", "rinoshek:history");
      if (res?.result) return JSON.parse(res.result);
    } catch {
      // ignore
    }
  }
  try {
    if (fs.existsSync(TMP_HISTORY_PATH)) {
      return JSON.parse(fs.readFileSync(TMP_HISTORY_PATH, "utf8"));
    }
  } catch {
    // ignore
  }
  return { undo: {}, redo: {} };
}

async function saveHistory(hist) {
  if (hasUpstash()) {
    try {
      await upstashCmd("SET", "rinoshek:history", JSON.stringify(hist));
    } catch {
      // ignore
    }
  }
  try {
    fs.writeFileSync(TMP_HISTORY_PATH, JSON.stringify(hist), "utf8");
  } catch {
    // ignore
  }
}

async function loadVault(seriesId = "") {
  if (hasDatabase()) {
    return dbLoadVault(seriesId, defaultSeedVault);
  }
  let vault = null;
  if (hasUpstash()) {
    try {
      const res = await upstashCmd("GET", "rinoshek:vault");
      if (res?.result) vault = JSON.parse(res.result);
    } catch {
      // fallback below
    }
  }
  if (!vault) {
    try {
      if (fs.existsSync(TMP_VAULT_PATH)) {
        vault = JSON.parse(fs.readFileSync(TMP_VAULT_PATH, "utf8"));
      }
    } catch {
      // ignore
    }
  }
  if (!vault || !Array.isArray(vault.accounts)) {
    vault = defaultSeedVault();
    await persistVault(vault);
  }
  const hist = await loadHistory();
  const sid = seriesId || vault.accounts?.[0]?.series?.[0]?.id || "";
  return {
    ...vault,
    undoDepth: (hist.undo?.[sid] || []).length,
    redoDepth: (hist.redo?.[sid] || []).length,
    persistence: hasUpstash() ? "upstash" : "ephemeral",
    mode: "serverless",
  };
}

function stripLargeDataUris(obj) {
  return JSON.parse(
    JSON.stringify(obj, (_k, val) =>
      typeof val === "string" && val.startsWith("data:") && val.length > 8192 ? "" : val
    )
  );
}

async function persistVault(vault) {
  const sanitized = stripLargeDataUris(vault);
  if (hasDatabase()) {
    await dbPersistFullVault(sanitized);
    return;
  }
  const clean = clone(sanitized);
  delete clean.undoDepth;
  delete clean.redoDepth;
  clean.vaultRevision = Number(clean.vaultRevision || 1);
  if (hasUpstash()) {
    try {
      await upstashCmd("SET", "rinoshek:vault", JSON.stringify(clean));
    } catch {
      // ignore
    }
  }
  try {
    fs.writeFileSync(TMP_VAULT_PATH, JSON.stringify(clean), "utf8");
  } catch {
    // ignore
  }
}

async function pushSeriesUndo(seriesId, vaultSnapshot) {
  if (!seriesId) return;
  if (hasDatabase()) {
    await dbPushHistory(seriesId, "undo", vaultSnapshot);
    return;
  }
  const hist = await loadHistory();
  const list = hist.undo[seriesId] || [];
  list.push(clone(vaultSnapshot));
  while (list.length > 25) list.shift();
  hist.undo[seriesId] = list;
  hist.redo[seriesId] = [];
  await saveHistory(hist);
}

function findAccountSeries(vault, accountId, seriesId) {
  const acc = (vault.accounts || []).find((a) => a.id === accountId);
  if (acc) {
    const ser = (acc.series || []).find((s) => s.id === seriesId);
    if (ser) return { acc, ser };
  }
  for (const a of vault.accounts || []) {
    const s = (a.series || []).find((x) => x.id === seriesId);
    if (s) return { acc: a, ser: s };
  }
  return { acc: null, ser: null };
}

async function ensureSeriesFromContext(vault, accountId, seriesId, seriesContext) {
  const found = findAccountSeries(vault, accountId, seriesId);
  if (found.ser) return found;
  if (hasDatabase()) return { acc: null, ser: null };
  if (!seriesContext || typeof seriesContext !== "object") return { acc: null, ser: null };

  let acc = (vault.accounts || []).find((a) => a.id === accountId) || vault.accounts?.[0];
  if (!acc) {
    acc = {
      id: accountId || `acc_${crypto.randomBytes(3).toString("hex")}`,
      handle: String(seriesContext.accountHandle || "@RinoShekStudio"),
      platform: seriesContext.platform === "YT" ? "YT" : "IG",
      displayName: String(seriesContext.accountHandle || "RinoShek Studio"),
      niche: "2D Noir & Editorial Mystery",
      defaultVoice: "andrew",
      createdAt: nowIso(),
      series: [],
    };
    vault.accounts.push(acc);
  }
  const ser = clone(seriesContext);
  if (!ser.id) ser.id = seriesId;
  if (!Array.isArray(ser.episodes)) ser.episodes = [];
  if (!ser.cast || typeof ser.cast !== "object") ser.cast = {};
  if (!ser.activeDraft) {
    const epId = `ep_${ser.id}_ep1`;
    ser.activeDraft = {
      episodeId: epId,
      episodeNumber: 1,
      title: `${ser.title || "Untitled"} · Part 1`,
      logline: ser.premise || "",
      coverHeadline: String(ser.title || "CASE").toUpperCase().slice(0, 24),
      endingMode: "cliffhanger",
      version: 1,
      hooks: [],
      beats: [],
      manifest: compileManifestFromBeats(epId, `${ser.title || "Untitled"} · Part 1`, [], ser.cast),
    };
  }
  acc.series.push(ser);
  vault.vaultRevision = Number(vault.vaultRevision || 1) + 1;
  await persistVault(vault);
  return { acc, ser };
}

function compileManifestFromBeats(episodeId, title, beats, cast = {}, prevManifest = null) {
  const fps = 30;
  const words = [];
  const pages = [];
  const shots = [];
  let cursorSec = 0.08;

  for (let i = 0; i < (beats || []).length; i += 1) {
    const b = beats[i] || {};
    const narration = String(b.narration || "").trim() || "...";
    const beatId = b.id || `b${i + 1}`;
    const startFrame = Math.round(cursorSec * fps);
    const hlSet = new Set((b.highlightWords || []).map((w) => String(w).toUpperCase().replace(/[.,;:!?]/g, "")));
    const tokens = narration.split(/\s+/).filter(Boolean);
    for (const tok of tokens) {
      const dur = Math.max(0.2, Math.min(0.46, 0.14 + 0.03 * tok.length));
      const sSec = cursorSec;
      const eSec = cursorSec + dur;
      const sF = Math.round(sSec * fps);
      const eF = Math.max(sF + 3, Math.round(eSec * fps));
      words.push({
        text: tok,
        startSec: Number(sSec.toFixed(3)),
        endSec: Number(eSec.toFixed(3)),
        startFrame: sF,
        endFrame: eF,
        beatId,
        isHighlight: hlSet.has(tok.toUpperCase().replace(/[.,;:!?]/g, "")),
      });
      cursorSec = eSec + 0.02;
    }
    cursorSec += Math.max(0.12, Number(b.pauseAfterMs ?? 200) / 1000);
    const endFrame = Math.max(startFrame + 45, Math.round(cursorSec * fps));
    shots.push({
      id: `shot_${i + 1}`,
      beatId,
      startFrame,
      endFrame,
      set: DEFAULT_SETS.includes(b.set) ? b.set : "subway_corridor",
      mood: DEFAULT_MOODS.includes(b.mood) ? b.mood : "cold_cyan",
      cameraPreset: DEFAULT_CAMERAS.includes(b.cameraPreset) ? b.cameraPreset : "dolly_push",
      visualType: DEFAULT_VISUALS.includes(b.visualType) ? b.visualType : "scene_2d",
      expression: b.expression || "suspicious",
      framing: b.framing || "medium",
      editorialCard: b.editorialCard || null,
      stakesHud: b.stakesHud || null,
      commentCard: b.commentCard || null,
      speakerCastId: b.speakerCastId || "",
      voice: b.voice || "andrew",
      sfxTrigger: b.sfxTrigger || "shutter",
      roomTone: b.roomTone || "subway_hum",
      hudLeft: b.hudLeft ? String(b.hudLeft) : "",
      hudRight: b.hudRight ? String(b.hudRight) : "",
      actors: Array.isArray(b.actors) ? b.actors : [],
      telemetryPin: b.telemetryPin || null,
      evidenceCard: b.evidenceCard || null,
      storyInsert: b.storyInsert || null,
      screenData: b.screenData || null,
      cliffhangerPoll: b.cliffhangerPoll || null,
      ...buildShotVisualFields(b),
    });
  }

  if (shots.length > 0) {
    shots[0].startFrame = 0;
    for (let i = 0; i < shots.length - 1; i += 1) {
      shots[i].endFrame = shots[i + 1].startFrame;
    }
  }
  const totalFrames = shots.length > 0 ? Math.max(90, shots[shots.length - 1].endFrame) : 180;

  let cur = [];
  for (let i = 0; i < words.length; i += 1) {
    const w = words[i];
    cur.push(w);
    const hasEnd = /[.,;:!?]$/.test(w.text) || w.text.includes("...");
    const chars = cur.reduce((n, x) => n + x.text.length, 0);
    if (hasEnd || cur.length >= 3 || chars >= 18 || i === words.length - 1) {
      const ps = cur[0].startFrame;
      const pe = Math.max(ps + 4, cur[cur.length - 1].endFrame + 2);
      pages.push({ pageIndex: pages.length, startFrame: ps, endFrame: pe, words: cur });
      cur = [];
    }
  }
  if (pages.length > 0) {
    pages[0].startFrame = 0;
    for (let i = 0; i < pages.length - 1; i += 1) {
      pages[i].endFrame = pages[i + 1].startFrame;
    }
    pages[pages.length - 1].endFrame = totalFrames;
  }

  return {
    episodeId,
    title,
    fps,
    totalDurationSec: Number((totalFrames / fps).toFixed(2)),
    totalFrames,
    audioMixFile: prevManifest?.audioMixFile || "",
    waveformPeaks: prevManifest?.waveformPeaks || [],
    audioMixSig: prevManifest?.audioMixSig || "",
    lastRenderSig: prevManifest?.lastRenderSig || "",
    worldStyleBible: prevManifest?.worldStyleBible || undefined,
    cast,
    shots,
    words,
    captionPages: pages,
  };
}

// ── LLM Helpers (Gemini + Groq REST) ──
function extractJsonBlock(raw) {
  const text = String(raw || "").trim();
  if (!text) throw new Error("Empty LLM response");
  try {
    return JSON.parse(text);
  } catch {
    // continue
  }
  const fenced = text.match(/```(?:json)?\s*(\{[\s\S]*\}|\[[\s\S]*\])\s*```/);
  if (fenced) return JSON.parse(fenced[1]);
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s !== -1 && e > s) return JSON.parse(text.slice(s, e + 1));
  throw new Error("Could not extract JSON from model output");
}

async function callBestJson({ prompt, systemInstruction, keys, temperature = 0.55, responseSchema = null }) {
  const errors = [];
  if (keys.GEMINI_API_KEY) {
    for (const model of Array.from(new Set(GEMINI_MODELS.filter(Boolean)))) {
      try {
        const genConfig = { temperature, responseMimeType: "application/json" };
        if (responseSchema) genConfig.responseSchema = responseSchema;
        const payload = {
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: genConfig,
          ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
        };
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(keys.GEMINI_API_KEY)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(28000),
          }
        );
        if (!resp.ok) {
          errors.push(`${model}:HTTP_${resp.status}`);
          continue;
        }
        const data = await resp.json();
        const textOut = (data?.candidates?.[0]?.content?.parts || []).map((p) => p?.text || "").join("");
        const parsed = extractJsonBlock(textOut);
        if (parsed && typeof parsed === "object") {
          return { data: parsed, provider: model, fallbackReason: "" };
        }
      } catch (err) {
        errors.push(`${model}:${err.message || "error"}`);
      }
    }
  } else {
    errors.push("missing_gemini_key");
  }

  if (keys.GROQ_API_KEY) {
    for (const gModel of ["openai/gpt-oss-120b", "llama-3.3-70b-versatile"]) {
      try {
        const resp = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${keys.GROQ_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: gModel,
            temperature,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: systemInstruction || "Return valid JSON only." },
              { role: "user", content: prompt },
            ],
          }),
          signal: AbortSignal.timeout(22000),
        });
        if (!resp.ok) {
          errors.push(`groq_${gModel}:HTTP_${resp.status}`);
          continue;
        }
        const gData = await resp.json();
        const parsed = extractJsonBlock(gData?.choices?.[0]?.message?.content || "");
        if (parsed && typeof parsed === "object") {
          return { data: parsed, provider: `groq:${gModel}`, fallbackReason: errors.join("; ") };
        }
      } catch (err) {
        errors.push(`groq:${err.message || "error"}`);
      }
    }
  }

  return { data: null, provider: "offline_fallback", fallbackReason: errors.join("; ") };
}

function splitOverlongBeats(rawBeats, maxWords = 16) {
  const out = [];
  for (const b of rawBeats || []) {
    const narration = String(b?.narration || "").trim();
    const words = narration.split(/\s+/).filter(Boolean);
    if (words.length <= maxWords) {
      out.push(b);
      continue;
    }
    const mid = Math.floor(words.length / 2);
    const p1 = words.slice(0, mid).join(" ").trim();
    const p2 = words.slice(mid).join(" ").trim();
    if (p1.split(/\s+/).length < 3 || p2.split(/\s+/).length < 3) {
      out.push(b);
      continue;
    }
    out.push({ ...b, narration: p1, cliffhangerPoll: null });
    out.push({
      ...b,
      id: `${b.id || "b"}_s2`,
      narration: p2,
      framing: b.framing === "closeup" ? "medium" : "closeup",
      cameraPreset: b.cameraPreset === "low_hero" ? "dolly_push" : "low_hero",
    });
  }
  return out;
}

function normalizeServerlessBeats(rawBeats, ser, acc, endingMode) {
  const castIds = Object.keys(ser.cast || {});
  const defaultCast = castIds[0] || "narrator";
  const defaultVoice = acc?.defaultVoice || "andrew";
  const defSet = DEFAULT_SETS.includes(ser.defaultSet) ? ser.defaultSet : "auto";
  const defMood = DEFAULT_MOODS.includes(ser.defaultMood) ? ser.defaultMood : "auto";
  const isMysteryFormat = (ser.storyFormat || "story_explainer") === "mystery_case";

  const split = splitOverlongBeats(rawBeats);
  return split.map((rb, idx) => {
    const narration = String(rb?.narration || "").trim() || "And right then, everything shifted.";
    const sKind = DEFAULT_SETS.includes(rb?.set) ? rb.set : (defSet === "auto" ? "apartment_night" : defSet);
    const mood = DEFAULT_MOODS.includes(rb?.mood) ? rb.mood : (defMood === "auto" ? "amber_noir" : defMood);
    const vType = DEFAULT_VISUALS.includes(rb?.visualType) ? rb.visualType : "scene_2d";
    const cid = rb?.speakerCastId && ser.cast?.[rb.speakerCastId] ? rb.speakerCastId : defaultCast;
    const isLast = idx === split.length - 1;
    const toks = narration
      .split(/\s+/)
      .map((w) => w.replace(/[^\w:-]/g, "").toUpperCase())
      .filter((w) => w.length >= 4)
      .slice(0, 3);
    const hl = Array.isArray(rb?.highlightWords) && rb.highlightWords.length > 0
      ? rb.highlightWords.slice(0, 4).map((x) => String(x).toUpperCase())
      : toks;
    const rawPresent = Array.isArray(rb?.presentCastIds)
      ? rb.presentCastIds.filter((id) => ser.cast?.[id])
      : [];
    const leadCastId = rawPresent[0] || (cid !== "narrator" && ser.cast?.[cid] ? cid : castIds[0] || "");
    const secondCastId = rawPresent[1] && rawPresent[1] !== leadCastId ? rawPresent[1] : null;
    const presentCastIds = [leadCastId, secondCastId].filter(Boolean);
    const resolvedActors =
      Array.isArray(rb?.actors) && rb.actors.length > 0
        ? rb.actors
        : leadCastId
          ? [
              { castId: leadCastId, startPos: [0, 0, -4.6], facingDeg: 0, mode: "stand", expression: rb?.expression || "focused" },
              ...(secondCastId
                ? [{ castId: secondCastId, startPos: [1.4, 0, -4.8], facingDeg: 180, mode: "stand", expression: "focused" }]
                : []),
            ]
          : [];

    return {
      id: String(rb?.id || `b${idx + 1}`),
      narration,
      speakerCastId: leadCastId || "narrator",
      voice: (leadCastId && ser.cast?.[leadCastId]?.voice) || rb?.voice || defaultVoice,
      set: sKind,
      mood,
      cameraPreset: DEFAULT_CAMERAS.includes(rb?.cameraPreset) ? rb.cameraPreset : DEFAULT_CAMERAS[idx % DEFAULT_CAMERAS.length],
      visualType: vType,
      expression: rb?.expression || (idx === 0 ? "shocked" : "focused"),
      framing: rb?.framing || (secondCastId ? "two_shot" : idx % 2 === 0 ? "medium" : "closeup"),
      sfxTrigger: rb?.sfxTrigger || (vType === "editorial_card" ? "stamp_thud" : idx === 0 ? "shutter" : "radar_ping"),
      roomTone: "subway_hum",
      pauseAfterMs: idx === split.length - 2 ? 220 : 95,
      hudLeft: rb?.hudLeft ? String(rb.hudLeft).slice(0, 24) : "",
      hudRight: rb?.hudRight ? String(rb.hudRight).slice(0, 16) : "",
      highlightWords: hl,
      actors: resolvedActors,
      editorialCard: rb?.editorialCard || (vType === "editorial_card" ? {
        eyebrow: `PART ${String(ser.activeDraft?.episodeNumber || 1).padStart(2, "0")}`,
        headline: narration.split(/\s+/).slice(0, 5).join(" ").toUpperCase(),
        highlightSpan: narration.split(/\s+/).slice(2, 5).join(" ").toUpperCase(),
        stampText: isMysteryFormat ? "KEY CLUE" : "TURNING POINT",
        stampColor: "#dc2626",
      } : null),
      storyInsert: rb?.storyInsert || (vType === "phone_pov" ? {
        kind: "sms_thread",
        title: "TEXT ALERT",
        subtitle: "JUST NOW",
        sender: "Unknown",
        phoneMode: "imessage",
        messages: [{ sender: "Unknown", text: narration.slice(0, 100), time: "02:14 AM", incoming: true }],
      } : null),
      cliffhangerPoll: isLast && endingMode !== "finale"
        ? (rb?.cliffhangerPoll || { prompt: "WHAT WOULD YOU DO?", optionA: "OPEN DOOR", optionB: "WALK AWAY" })
        : null,
      visualMode: VISUAL_MODES.includes(rb?.visualMode)
        ? (rb.visualMode === "generated_scene" ? "ai_scene" : rb.visualMode === "3d_stage" ? "legacy_2d" : rb.visualMode)
        : isLast && endingMode !== "finale"
          ? "choice_split"
          : vType === "phone_pov"
            ? "phone_ui"
            : vType === "editorial_card"
              ? "document_card"
              : "ai_scene",
      shotScale: SHOT_SCALES.includes(rb?.shotScale)
        ? rb.shotScale
        : SHOT_SCALES[idx % SHOT_SCALES.length],
      labelTape: rb?.labelTape ? String(rb.labelTape).slice(0, 32) : undefined,
      clipVideoUrl: rb?.clipVideoUrl ? String(rb.clipVideoUrl) : undefined,
      chartData: rb?.chartData && typeof rb.chartData === "object" ? rb.chartData : undefined,
      documentData: rb?.documentData && typeof rb.documentData === "object" ? rb.documentData : undefined,
      mediaPlayerData: rb?.mediaPlayerData && typeof rb.mediaPlayerData === "object" ? rb.mediaPlayerData : undefined,
      polaroidData: rb?.polaroidData && typeof rb.polaroidData === "object" ? rb.polaroidData : undefined,
      shotGroupId: String(rb?.shotGroupId || `sg_${Math.floor(idx / 2) + 1}`),
      worldBackdrop: String(rb?.worldBackdrop || ser.worldStyleBible?.environmentArchetype || "").slice(0, 260),
      sceneDirective: String(rb?.sceneDirective || rb?.scenePrompt || rb?.worldBackdrop || narration).slice(0, 320),
      scenePrompt: String(rb?.sceneDirective || rb?.scenePrompt || rb?.worldBackdrop || `${ser.genreTone || "Cinematic vertical film frame"} — ${narration}`).slice(0, 320),
      sceneAssetUrl: rb?.sceneAssetUrl || "",
      presentCastIds,
      castMutations: Array.isArray(rb?.castMutations) ? rb.castMutations : [],
      cameraMotion: CAMERA_MOTIONS.includes(rb?.cameraMotion) ? rb.cameraMotion : idx === 0 ? "crash_zoom" : idx % 2 === 0 ? "slow_push" : "pan_left",
      moodGrade: String(rb?.moodGrade || (mood === "crimson_alert" ? "crimson_alert" : mood === "amber_noir" ? "mythic_gold" : "noir_cyan")),
      hudHeader: rb?.hudHeader ? String(rb.hudHeader).slice(0, 48) : undefined,
      hudMutations: rb?.hudMutations && typeof rb.hudMutations === "object" ? rb.hudMutations : undefined,
      hudUpdates: (rb?.hudMutations || rb?.hudUpdates) && typeof (rb?.hudMutations || rb?.hudUpdates) === "object" ? (rb.hudMutations || rb.hudUpdates) : undefined,
      overlayData: rb?.overlayData && typeof rb.overlayData === "object" ? rb.overlayData : undefined,
    };
  });
}

function enforceVarietyAndPacing(beats, ser) {
  let prevScale = "";
  let cutawayCount = beats.filter((b) => CUTAWAY_MODES.has(b.visualMode)).length;

      // Fix 5: Guarantee distinct sequential SG_N shotGroups & varied shotScales
      let consecSgCount = 0;
      let prevSg = "";
      let sgSeq = 1;
      const scaleCycle = ["wide_establishing", "medium_action", "closeup_emotion", "over_the_shoulder", "two_shot"];
      let scIdx = 0;
      const sgScaleMap = new Map();
      const updated = beats.map((b, i) => {
        const copy = { ...b };
        if (copy.visualMode === "ai_scene") {
          let sg = String(copy.shotGroupId || "").trim().toUpperCase();
          if (!sg) sg = `SG_${sgSeq}`;
          if (sg === prevSg) consecSgCount += 1;
          else consecSgCount = 1;
          if (consecSgCount > 2) {
            sgSeq += 1;
            sg = `SG_${sgSeq}`;
            consecSgCount = 1;
          } else {
            const numMatch = sg.match(/(\d+)$/);
            if (numMatch) sgSeq = Math.max(sgSeq, Number(numMatch[1]) + 1);
          }
          copy.shotGroupId = sg;
          prevSg = sg;

          if (!sgScaleMap.has(sg)) {
            const preferred = copy.shotScale;
            const lastScale = scIdx > 0 ? scaleCycle[(scIdx - 1) % scaleCycle.length] : "";
            const chosen = preferred && preferred !== lastScale && SHOT_SCALES.includes(preferred)
              ? preferred
              : scaleCycle[scIdx % scaleCycle.length];
            sgScaleMap.set(sg, chosen);
            scIdx += 1;
          }
          copy.shotScale = sgScaleMap.get(sg);
          prevScale = copy.shotScale;
        }

    // Inject 2-3 visual pattern-interrupt cutaways for 8+ beat scripts if AI returned pure static scenes
    if (beats.length >= 8 && cutawayCount < 2 && i > 0 && i < beats.length - 1) {
      const low = copy.narration.toLowerCase();
      if (cutawayCount === 0 && (i === 3 || /\d+%|\$|#\d+|million|billion|record|chart|years?|days?/i.test(low))) {
        copy.visualMode = "stat_chart";
        copy.chartData = copy.chartData || {
          title: (ser.title || "TURNING POINT").toUpperCase().slice(0, 26),
          subtitle: "KEY TRAJECTORY",
          highlightLabel: "PEAK",
          highlightRank: "#1",
          points: [
            { label: "START", value: 18 },
            { label: "DIP", value: 12 },
            { label: "PIVOT", value: 48 },
            { label: "BREAKOUT", value: 94 },
          ],
        };
        cutawayCount += 1;
      } else if (i === Math.floor(beats.length * 0.6)) {
        copy.visualMode = "document_card";
        copy.documentData = copy.documentData || {
          kind: "note",
          from: ser.title || "Field Log",
          subject: copy.narration.split(/\s+/).slice(0, 6).join(" ").toUpperCase(),
          body: copy.narration,
          highlightQuote: copy.narration.split(/\s+/).slice(0, 5).join(" "),
          stampText: (ser.storyFormat === "mystery_case" ? "KEY CLUE" : "TURNING POINT"),
        };
        cutawayCount += 1;
      }
    }
    return copy;
  });

  if (updated.length >= 6) {
    const last = updated[updated.length - 1];
    if (last.visualMode === "ai_scene" && !last.cliffhangerPoll) {
      last.visualMode = "polaroid_outro";
      last.polaroidData = last.polaroidData || {
        caption: ser.title || "To be continued",
        question: last.narration,
        dateLabel: `PART ${ser.activeDraft?.episodeNumber || 1}`,
      };
    }
  }
  return updated;
}

// ── Route Matching & JSON Helpers ──
async function readJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === "string") return req.body ? JSON.parse(req.body) : {};
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(obj));
}

function sendError(res, status, code, message, extra = {}) {
  return sendJson(res, status, { detail: { code, message, retryable: false, ...extra } });
}

function extractApiPath(req) {
  const urlObj = new URL(req.url || "/", `https://${req.headers?.host || "localhost"}`);
  const rewritten = urlObj.searchParams.get("__path");
  let pathname = rewritten ? `/${rewritten.replace(/^\/+/, "")}` : urlObj.pathname;
  if (pathname.startsWith("/api/")) pathname = pathname.slice(4);
  else if (pathname === "/api") pathname = "/";
  return { pathname, query: urlObj.searchParams };
}

export default async function handler(req, res) {
  const method = (req.method || "GET").toUpperCase();
  const { pathname, query } = extractApiPath(req);
  const keys = getEffectiveKeys(req);

  try {
    // ── HEALTH & SSE COMPAT ──
    if (method === "GET" && pathname === "/health") {
      return sendJson(res, 200, {
        ok: true,
        mode: "serverless",
        canRenderVideo: false,
        canGenerateAi: Boolean(keys.GEMINI_API_KEY || keys.GROQ_API_KEY),
        whisperAlignment: Boolean(keys.GROQ_API_KEY),
        r2Configured: hasR2Config(),
        dbConfigured: hasDatabase(),
        persistence: hasDatabase() ? "postgres" : hasUpstash() ? "upstash" : "ephemeral",
        driveFolderId: keys.RINOSHEK_DRIVE_FOLDER_ID,
        activeTextModels: GEMINI_MODELS,
        activeTtsModels: GEMINI_TTS_MODELS,
        lastModelFallbacks: LAST_MODEL_FALLBACKS.slice(-5),
      });
    }

    if (method === "GET" && pathname.startsWith("/media/")) {
      const mediaKey = pathname.slice("/media/".length);
      const served = await serveMediaObject(mediaKey, res);
      if (served) return;
      return sendError(res, 404, "MEDIA_NOT_FOUND", `Media object not found: ${mediaKey}`);
    }

    if (method === "GET" && pathname === "/jobs") {
      return sendJson(res, 200, { jobs: [], mode: "serverless" });
    }

    if (method === "GET" && pathname === "/events") {
      res.statusCode = 200;
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      const v = await loadVault();
      res.end(`retry: 15000\ndata: ${JSON.stringify({ vaultRevision: v.vaultRevision, jobs: [], mode: "serverless" })}\n\n`);
      return;
    }

    // ── AUTH ──
    if (method === "GET" && pathname === "/auth/me") {
      const user = getRequestUser(req);
      const authRequired = process.env.AUTH_REQUIRED === "1";
      return sendJson(res, 200, {
        authenticated: Boolean(user) || !authRequired,
        authRequired,
        user: user || (authRequired ? null : { username: "ShekRino", displayName: "ShekRino", role: "owner" }),
        mode: "serverless",
      });
    }

    if (method === "POST" && pathname === "/auth/login") {
      const body = await readJsonBody(req);
      const uName = String(body.username || "").trim();
      const pass = String(body.password || "").trim();
      const match = getAuthUsers().find((u) => u.username.toLowerCase() === uName.toLowerCase() && u.password === pass);
      if (!match) {
        return sendError(res, 401, "INVALID_CREDENTIALS", "Invalid username or password.");
      }
      const token = signPayload({
        username: match.username,
        displayName: match.displayName,
        role: match.role,
        exp: Date.now() + 30 * 24 * 3600 * 1000,
      });
      appendSetCookie(res, makeCookieHeader(SESSION_COOKIE, token, 30 * 24 * 3600, req));
      return sendJson(res, 200, {
        ok: true,
        user: { username: match.username, displayName: match.displayName, role: match.role },
      });
    }

    if (method === "POST" && pathname === "/auth/logout") {
      appendSetCookie(res, makeCookieHeader(SESSION_COOKIE, "", 0, req));
      return sendJson(res, 200, { ok: true });
    }

    if (method === "GET" && pathname === "/auth/collaborators") {
      return sendJson(res, 200, {
        collaborators: getAuthUsers().map(({ username, displayName, role }) => ({ username, displayName, role })),
      });
    }

    if (method === "POST" && pathname === "/auth/collaborators") {
      const body = await readJsonBody(req);
      return sendError(
        res,
        501,
        "ENV_COLLABORATORS_SERVERLESS",
        `Set RINOSHEK_FRIEND_USER="${body.username || "friend"}" & RINOSHEK_FRIEND_PASS in Vercel Environment Variables (or manage locally on 127.0.0.1:8765).`
      );
    }

    // ── SETTINGS & STORAGE ──
    if (method === "GET" && pathname === "/settings/env") {
      return sendJson(res, 200, {
        workspaceRoot: "Vercel Cloud Serverless",
        envFileExists: true,
        mode: "serverless",
        environment: {
          ffmpeg: false,
          ffprobe: false,
          node: true,
          npm: false,
          dashboardBuilt: true,
        },
        keys: {
          GEMINI_API_KEY: { configured: Boolean(keys.GEMINI_API_KEY), maskedPreview: maskSecret(keys.GEMINI_API_KEY), isSecret: true },
          GROQ_API_KEY: { configured: Boolean(keys.GROQ_API_KEY), maskedPreview: maskSecret(keys.GROQ_API_KEY), isSecret: true },
          CF_ACCOUNT_ID: { configured: Boolean(keys.CF_ACCOUNT_ID), maskedPreview: maskSecret(keys.CF_ACCOUNT_ID), isSecret: false },
          CF_API_TOKEN: { configured: Boolean(keys.CF_API_TOKEN), maskedPreview: maskSecret(keys.CF_API_TOKEN), isSecret: true },
          HF_TOKEN: { configured: Boolean(keys.HF_TOKEN), maskedPreview: maskSecret(keys.HF_TOKEN), isSecret: true },
          FAL_KEY: { configured: Boolean(keys.FAL_KEY), maskedPreview: maskSecret(keys.FAL_KEY), isSecret: true },
          ELEVENLABS_API_KEY: { configured: Boolean(keys.ELEVENLABS_API_KEY), maskedPreview: maskSecret(keys.ELEVENLABS_API_KEY), isSecret: true },
          OPENAI_API_KEY: { configured: Boolean(keys.OPENAI_API_KEY), maskedPreview: maskSecret(keys.OPENAI_API_KEY), isSecret: true },
          GEMINI_DIRECTOR_MODEL: { configured: true, maskedPreview: keys.GEMINI_DIRECTOR_MODEL, isSecret: false },
          GEMINI_VISION_MODEL: { configured: true, maskedPreview: keys.GEMINI_VISION_MODEL, isSecret: false },
          RINOSHEK_DRIVE_DIR: { configured: false, maskedPreview: "", isSecret: false },
          RINOSHEK_DRIVE_FOLDER_ID: { configured: Boolean(keys.RINOSHEK_DRIVE_FOLDER_ID), maskedPreview: keys.RINOSHEK_DRIVE_FOLDER_ID, isSecret: false },
        },
      });
    }

    if (method === "PUT" && pathname === "/settings/env") {
      const body = await readJsonBody(req);
      const cookies = parseCookies(req);
      const prev = verifyPayload(cookies[KEYS_COOKIE]) || {};
      const next = { ...prev };
      for (const [k, v] of Object.entries(body.updates || {})) {
        if (String(v || "").trim()) next[k] = String(v).trim();
      }
      for (const k of body.clearKeys || []) {
        delete next[k];
      }
      const signed = signPayload({ ...next, exp: Date.now() + 90 * 24 * 3600 * 1000 });
      appendSetCookie(res, makeCookieHeader(KEYS_COOKIE, signed, 90 * 24 * 3600, req));
      const updatedReq = { ...req, headers: { ...req.headers, cookie: `${SESSION_COOKIE}=${cookies[SESSION_COOKIE] || ""}; ${KEYS_COOKIE}=${encodeURIComponent(signed)}` } };
      const freshKeys = getEffectiveKeys(updatedReq);
      return sendJson(res, 200, {
        workspaceRoot: "Vercel Cloud Serverless",
        envFileExists: true,
        mode: "serverless",
        environment: { ffmpeg: false, ffprobe: false, node: true, npm: false, dashboardBuilt: true },
        keys: {
          GEMINI_API_KEY: { configured: Boolean(freshKeys.GEMINI_API_KEY), maskedPreview: maskSecret(freshKeys.GEMINI_API_KEY), isSecret: true },
          GROQ_API_KEY: { configured: Boolean(freshKeys.GROQ_API_KEY), maskedPreview: maskSecret(freshKeys.GROQ_API_KEY), isSecret: true },
          CF_ACCOUNT_ID: { configured: Boolean(freshKeys.CF_ACCOUNT_ID), maskedPreview: maskSecret(freshKeys.CF_ACCOUNT_ID), isSecret: false },
          CF_API_TOKEN: { configured: Boolean(freshKeys.CF_API_TOKEN), maskedPreview: maskSecret(freshKeys.CF_API_TOKEN), isSecret: true },
          HF_TOKEN: { configured: Boolean(freshKeys.HF_TOKEN), maskedPreview: maskSecret(freshKeys.HF_TOKEN), isSecret: true },
          FAL_KEY: { configured: Boolean(freshKeys.FAL_KEY), maskedPreview: maskSecret(freshKeys.FAL_KEY), isSecret: true },
          ELEVENLABS_API_KEY: { configured: Boolean(freshKeys.ELEVENLABS_API_KEY), maskedPreview: maskSecret(freshKeys.ELEVENLABS_API_KEY), isSecret: true },
          OPENAI_API_KEY: { configured: Boolean(freshKeys.OPENAI_API_KEY), maskedPreview: maskSecret(freshKeys.OPENAI_API_KEY), isSecret: true },
          GEMINI_DIRECTOR_MODEL: { configured: true, maskedPreview: freshKeys.GEMINI_DIRECTOR_MODEL, isSecret: false },
          GEMINI_VISION_MODEL: { configured: true, maskedPreview: freshKeys.GEMINI_VISION_MODEL, isSecret: false },
          RINOSHEK_DRIVE_DIR: { configured: false, maskedPreview: "", isSecret: false },
          RINOSHEK_DRIVE_FOLDER_ID: { configured: Boolean(freshKeys.RINOSHEK_DRIVE_FOLDER_ID), maskedPreview: freshKeys.RINOSHEK_DRIVE_FOLDER_ID, isSecret: false },
        },
      });
    }

    if (method === "POST" && pathname === "/settings/test-key") {
      const body = await readJsonBody(req);
      const provider = String(body.provider || "").toLowerCase();
      const cand = String(body.apiKey || "").trim();
      if (provider === "gemini") {
        const key = cand || keys.GEMINI_API_KEY;
        if (!key) return sendJson(res, 200, { ok: false, provider, detail: "GEMINI_API_KEY is not configured yet." });
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(10000) });
        if (r.ok) {
          const j = await r.json().catch(() => ({}));
          return sendJson(res, 200, { ok: true, provider, detail: `Connected · ${(j.models || []).length} Gemini models available.` });
        }
        return sendJson(res, 200, { ok: false, provider, detail: `Gemini rejected key (HTTP ${r.status}).` });
      }
      if (provider === "groq") {
        const key = cand || keys.GROQ_API_KEY;
        if (!key) return sendJson(res, 200, { ok: false, provider, detail: "GROQ_API_KEY is not configured yet." });
        const r = await fetch("https://api.groq.com/openai/v1/models", {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(10000),
        });
        return sendJson(res, 200, { ok: r.ok, provider, detail: r.ok ? "Connected · Groq API ready." : `Groq HTTP ${r.status}` });
      }
      if (provider === "cloudflare") {
        const accId = String(body.accountId || "").trim() || keys.CF_ACCOUNT_ID;
        const tok = cand || keys.CF_API_TOKEN;
        if (!accId || !tok) return sendJson(res, 200, { ok: false, provider, detail: "Set both CF_ACCOUNT_ID and CF_API_TOKEN first." });
        let r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accId)}/tokens/verify`, {
          headers: { Authorization: `Bearer ${tok}` },
          signal: AbortSignal.timeout(10000),
        });
        if (!r.ok && (r.status === 401 || r.status === 403 || r.status === 404)) {
          r = await fetch("https://api.cloudflare.com/client/v4/user/tokens/verify", {
            headers: { Authorization: `Bearer ${tok}` },
            signal: AbortSignal.timeout(10000),
          });
        }
        return sendJson(res, 200, { ok: r.ok, provider, detail: r.ok ? "Connected · Cloudflare Workers AI FLUX ready." : `Cloudflare HTTP ${r.status}` });
      }
      if (provider === "huggingface") {
        const key = cand || keys.HF_TOKEN;
        if (!key) return sendJson(res, 200, { ok: false, provider, detail: "HF_TOKEN is not configured yet." });
        const r = await fetch("https://huggingface.co/api/whoami-v2", {
          headers: { Authorization: `Bearer ${key}` },
          signal: AbortSignal.timeout(10000),
        });
        return sendJson(res, 200, { ok: r.ok, provider, detail: r.ok ? "Connected · HuggingFace FLUX ready." : `HuggingFace HTTP ${r.status}` });
      }
      if (provider === "fal") {
        const key = cand || keys.FAL_KEY;
        if (!key) return sendJson(res, 200, { ok: false, provider, detail: "FAL_KEY is not configured yet." });
        return sendJson(res, 200, { ok: key.length > 10, provider, detail: key.length > 10 ? "Fal.ai key saved for FLUX & Kling I2V." : "Invalid Fal.ai key format." });
      }
      return sendJson(res, 200, { ok: Boolean(cand), provider, detail: cand ? "Key format accepted." : "Not configured." });
    }

    if (method === "GET" && pathname === "/storage/status") {
      const v = await loadVault();
      return sendJson(res, 200, {
        driveDir: "",
        driveFolderId: keys.RINOSHEK_DRIVE_FOLDER_ID,
        gdriveCli: false,
        configured: Boolean(keys.RINOSHEK_DRIVE_FOLDER_ID),
        connected: false,
        driveVaultExists: false,
        driveVaultRevision: 0,
        localRevision: v.vaultRevision || 1,
        mode: "serverless",
      });
    }

    if (method === "POST" && pathname === "/storage/sync-drive") {
      return sendError(
        res,
        501,
        "DRIVE_CLI_LOCAL_ONLY",
        `Direct Drive sync (${keys.RINOSHEK_DRIVE_FOLDER_ID}) runs from your local studio server (start_fern_studio.bat) or a connected Render Server URL. You can download Backup JSON in Projects and drop it into RinoShek_Project anytime.`
      );
    }

    // ── VAULT & WORKSPACE ──
    if (method === "GET" && pathname === "/vault") {
      const sid = query.get("seriesId") || "";
      const v = await loadVault(sid);
      return sendJson(res, 200, v);
    }

    if (method === "POST" && pathname === "/vault/import") {
      const body = await readJsonBody(req);
      const bundle = body.bundle || body;
      const mode = query.get("mode") || "merge";
      if (!bundle || !Array.isArray(bundle.accounts)) {
        return sendError(res, 400, "INVALID_BUNDLE", "Invalid vault bundle JSON.");
      }
      const cur = await loadVault();
      let next;
      if (mode === "replace") {
        next = clone(bundle);
      } else {
        next = clone(cur);
        for (const incAcc of bundle.accounts) {
          let tgtAcc = next.accounts.find((a) => a.id === incAcc.id);
          if (!tgtAcc) {
            next.accounts.push(clone(incAcc));
            continue;
          }
          const existingSerIds = new Set((tgtAcc.series || []).map((s) => s.id));
          for (const incSer of incAcc.series || []) {
            if (!existingSerIds.has(incSer.id)) {
              tgtAcc.series.push(clone(incSer));
            }
          }
        }
      }
      next.vaultRevision = Math.max(Number(cur.vaultRevision || 1), Number(bundle.vaultRevision || 1)) + 1;
      await persistVault(next);
      return sendJson(res, 200, await loadVault());
    }

    if (method === "GET" && pathname === "/workspace") {
      if (hasDatabase()) return sendJson(res, 200, await dbGetWorkspace());
      const v = await loadVault();
      return sendJson(res, 200, {
        accounts: (v.accounts || []).map((a) => ({ id: a.id, platform: a.platform, handle: a.handle, display_name: a.displayName })),
        series: (v.accounts || []).flatMap((a) =>
          (a.series || []).map((s) => ({ id: s.id, account_id: a.id, title: s.title, project_status: s.projectStatus || "in_progress", part_count: (s.episodes || []).length }))
        ),
        persistence: v.persistence,
      });
    }

    const epMediaMatch = pathname.match(/^\/episodes\/([^/]+)\/media$/);
    if (method === "GET" && epMediaMatch) {
      const epId = decodeURIComponent(epMediaMatch[1]);
      if (hasDatabase()) {
        const row = await dbGetEpisodeMedia(epId);
        if (!row) return sendError(res, 404, "NOT_FOUND", `Episode not found: ${epId}`);
        return sendJson(res, 200, row);
      }
      const v = await loadVault();
      for (const a of v.accounts || []) {
        for (const s of a.series || []) {
          if (s.activeDraft?.episodeId === epId) return sendJson(res, 200, { id: epId, manifest_json: s.activeDraft.manifest });
          const hit = (s.episodes || []).find((e) => e.id === epId);
          if (hit) return sendJson(res, 200, { id: epId, manifest_json: hit.manifest, audio_url: hit.audioMixFile || "", mp4_url: hit.lastExportMp4 || "" });
        }
      }
      return sendError(res, 404, "NOT_FOUND", `Episode not found: ${epId}`);
    }

    if (method === "POST" && pathname === "/undo") {
      const body = await readJsonBody(req).catch(() => ({}));
      const sid = String(body.seriesId || "");
      if (hasDatabase()) {
        const prev = await dbPopHistory(sid, "undo");
        if (!prev) return sendError(res, 400, "NO_UNDO", "Nothing to undo for this project.");
        const cur = await loadVault(sid);
        await dbPushHistory(sid, "redo", cur);
        prev.vaultRevision = Number(cur.vaultRevision || 1) + 1;
        await persistVault(prev);
        const refreshed = await loadVault(sid);
        return sendJson(res, 200, { ok: true, vault: refreshed, undoDepth: refreshed.undoDepth, redoDepth: refreshed.redoDepth });
      }
      const hist = await loadHistory();
      const stack = hist.undo[sid] || [];
      if (stack.length === 0) return sendError(res, 400, "NO_UNDO", "Nothing to undo for this project.");
      const cur = await loadVault(sid);
      const prev = stack.pop();
      hist.redo[sid] = hist.redo[sid] || [];
      hist.redo[sid].push(clone(cur));
      await saveHistory(hist);
      prev.vaultRevision = Number(cur.vaultRevision || 1) + 1;
      await persistVault(prev);
      const refreshed = await loadVault(sid);
      return sendJson(res, 200, { ok: true, vault: refreshed, undoDepth: refreshed.undoDepth, redoDepth: refreshed.redoDepth });
    }

    if (method === "POST" && pathname === "/redo") {
      const body = await readJsonBody(req).catch(() => ({}));
      const sid = String(body.seriesId || "");
      if (hasDatabase()) {
        const next = await dbPopHistory(sid, "redo");
        if (!next) return sendError(res, 400, "NO_REDO", "Nothing to redo for this project.");
        const cur = await loadVault(sid);
        await dbPushHistory(sid, "undo", cur);
        next.vaultRevision = Number(cur.vaultRevision || 1) + 1;
        await persistVault(next);
        const refreshed = await loadVault(sid);
        return sendJson(res, 200, { ok: true, vault: refreshed, undoDepth: refreshed.undoDepth, redoDepth: refreshed.redoDepth });
      }
      const hist = await loadHistory();
      const stack = hist.redo[sid] || [];
      if (stack.length === 0) return sendError(res, 400, "NO_REDO", "Nothing to redo for this project.");
      const cur = await loadVault(sid);
      const next = stack.pop();
      hist.undo[sid] = hist.undo[sid] || [];
      hist.undo[sid].push(clone(cur));
      await saveHistory(hist);
      next.vaultRevision = Number(cur.vaultRevision || 1) + 1;
      await persistVault(next);
      const refreshed = await loadVault(sid);
      return sendJson(res, 200, { ok: true, vault: refreshed, undoDepth: refreshed.undoDepth, redoDepth: refreshed.redoDepth });
    }

    if (method === "POST" && pathname === "/accounts") {
      const body = await readJsonBody(req);
      const v = await loadVault();
      const accId = slugId(body.handle, `acc_${String(body.platform || "ig").toLowerCase()}`);
      const serId = slugId(body.initialSeriesTitle || "Case 01", "ser");
      const epId = `ep_${serId}_ep1`;
      const title = String(body.initialSeriesTitle || "Case 01").trim();
      const premise = String(body.initialSeriesPremise || "Serialized mystery story.").trim();
      const acc = {
        id: accId,
        handle: String(body.handle || "@Studio").trim(),
        platform: body.platform === "YT" ? "YT" : "IG",
        displayName: String(body.displayName || body.handle || "@Studio").trim(),
        niche: String(body.niche || "2D Noir & Editorial Mystery"),
        defaultVoice: String(body.defaultVoice || "andrew"),
        createdAt: nowIso(),
        series: [
          {
            id: serId,
            title,
            premise,
            genreTone: String(body.genreTone || "Viral visual storytelling"),
            defaultSet: DEFAULT_SETS.includes(body.defaultSet) ? body.defaultSet : "auto",
            defaultMood: DEFAULT_MOODS.includes(body.defaultMood) ? body.defaultMood : "auto",
            visualStyle: String(body.visualStyle || "auto"),
            customFormatNote: String(body.customFormatNote || "").trim(),
            targetDurationSec: Number(body.targetDurationSec || 45),
            plannedParts: body.plannedParts ?? 3,
            storyFormat: String(body.storyFormat || "story_explainer"),
            storyStatus: "ongoing",
            projectStatus: "in_progress",
            worldStyleBible: null,
            cast: {},
            loreFacts: [],
            unresolvedThreads: [],
            viewerTopComment: "",
            locationsSeen: [],
            episodes: [],
            activeDraft: {
              episodeId: epId,
              episodeNumber: 1,
              title: `${title} · Part 1`,
              logline: premise,
              coverHeadline: title.toUpperCase().slice(0, 24),
              endingMode: "cliffhanger",
              version: 1,
              hooks: [],
              beats: [
                {
                  id: "b1",
                  narration: premise || `${title} opens on its defining turning point.`,
                  speakerCastId: "narrator",
                  voice: String(body.defaultVoice || "andrew"),
                  set: "auto",
                  mood: "auto",
                  cameraPreset: "wide_establish",
                  visualType: "scene_2d",
                  visualMode: "ai_scene",
                  shotGroupId: "sg_1",
                  sceneDirective: premise || `${title} opening establishing frame`,
                  presentCastIds: [],
                  expression: "focused",
                  framing: "medium",
                  actors: [],
                },
              ],
              manifest: compileManifestFromBeats(epId, `${title} · Part 1`, []),
            },
          },
        ],
      };
      v.accounts.push(acc);
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(serId));
    }

    const addSeriesMatch = pathname.match(/^\/accounts\/([^/]+)\/series$/);
    if (method === "POST" && addSeriesMatch) {
      const accountId = decodeURIComponent(addSeriesMatch[1]);
      const body = await readJsonBody(req);
      const v = await loadVault();
      const acc = v.accounts.find((a) => a.id === accountId) || v.accounts[0];
      if (!acc) return sendError(res, 404, "NOT_FOUND", `Account not found: ${accountId}`);
      const title = String(body.title || "Untitled Story").trim();
      const premise = String(body.premise || "").trim();
      const storyFormat = String(body.storyFormat || "story_explainer");
      const visualStyle = String(body.visualStyle || "auto");
      const customFormatNote = String(body.customFormatNote || "").trim();
      const serId = `${slugId(title, "ser")}_${crypto.randomBytes(2).toString("hex")}`;
      const epId = `ep_${serId}_ep1`;
      const beats = [
        {
          id: "b1",
          narration: premise || `${title} begins with a single unexpected shift.`,
          speakerCastId: "narrator",
          voice: acc.defaultVoice || "andrew",
          set: DEFAULT_SETS.includes(body.defaultSet) ? body.defaultSet : "auto",
          mood: DEFAULT_MOODS.includes(body.defaultMood) ? body.defaultMood : "auto",
          cameraPreset: "wide_establish",
          visualType: "scene_2d",
          visualMode: "ai_scene",
          shotGroupId: "sg_1",
          sceneDirective: premise || `${title} opening establishing shot`,
          presentCastIds: [],
          expression: "focused",
          framing: "medium",
          actors: [],
        },
      ];
      const ser = {
        id: serId,
        title,
        premise: premise || `${title} vertical short-form story.`,
        genreTone: String(body.genreTone || customFormatNote || STORY_FORMAT_PROMPTS[storyFormat] || "Cinematic vertical storytelling").slice(0, 120),
        defaultSet: DEFAULT_SETS.includes(body.defaultSet) ? body.defaultSet : "auto",
        defaultMood: DEFAULT_MOODS.includes(body.defaultMood) ? body.defaultMood : "auto",
        visualStyle,
        customFormatNote,
        targetDurationSec: Number(body.targetDurationSec || 45),
        plannedParts: body.plannedParts ?? 3,
        storyFormat,
        storyStatus: "ongoing",
        projectStatus: "in_progress",
        worldStyleBible: null,
        cast: {},
        loreFacts: [],
        unresolvedThreads: [],
        viewerTopComment: "",
        locationsSeen: [],
        episodes: [],
        activeDraft: {
          episodeId: epId,
          episodeNumber: 1,
          title: `${title} · Part 1`,
          logline: premise,
          coverHeadline: title.toUpperCase().slice(0, 24),
          endingMode: "cliffhanger",
          version: 1,
          hooks: [],
          beats,
          manifest: compileManifestFromBeats(epId, `${title} · Part 1`, beats),
        },
      };
      acc.series.push(ser);
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(serId));
    }

    const delSeriesMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)$/);
    if (method === "DELETE" && delSeriesMatch) {
      const accountId = decodeURIComponent(delSeriesMatch[1]);
      const seriesId = decodeURIComponent(delSeriesMatch[2]);
      const v = await loadVault(seriesId);
      const { acc } = findAccountSeries(v, accountId, seriesId);
      if (acc) {
        acc.series = acc.series.filter((s) => s.id !== seriesId);
        v.vaultRevision = Number(v.vaultRevision || 1) + 1;
        await persistVault(v);
      }
      return sendJson(res, 200, await loadVault());
    }

    const memMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/memory$/);
    if (method === "PATCH" && memMatch) {
      const accountId = decodeURIComponent(memMatch[1]);
      const seriesId = decodeURIComponent(memMatch[2]);
      const body = await readJsonBody(req);
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      await pushSeriesUndo(seriesId, v);
      for (const [k, val] of Object.entries(body)) {
        if (k !== "seriesContext" && val !== undefined) ser[k] = val;
      }
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(seriesId));
    }

    const castPutMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/cast$/);
    if (method === "PUT" && castPutMatch) {
      const accountId = decodeURIComponent(castPutMatch[1]);
      const seriesId = decodeURIComponent(castPutMatch[2]);
      const body = await readJsonBody(req);
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      await pushSeriesUndo(seriesId, v);
      const cid = body.id || slugId(body.name || "char", "cast");
      ser.cast = ser.cast || {};
      ser.cast[cid] = { ...body, id: cid };
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(seriesId));
    }

    const castDelMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/cast\/([^/]+)$/);
    if (method === "DELETE" && castDelMatch) {
      const accountId = decodeURIComponent(castDelMatch[1]);
      const seriesId = decodeURIComponent(castDelMatch[2]);
      const castId = decodeURIComponent(castDelMatch[3]);
      const v = await loadVault(seriesId);
      const { ser } = findAccountSeries(v, accountId, seriesId);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      if (ser.cast) delete ser.cast[castId];
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(seriesId));
    }

    // ── LIVE TOPIC-AWARE SUGGEST PREMISE ──
    if (method === "POST" && pathname === "/ai/suggest-premise") {
      const body = await readJsonBody(req).catch(() => ({}));
      const projectName = String(body.projectName || "").trim();
      const storyFormat = String(body.storyFormat || "story_explainer");
      const visualStyle = String(body.visualStyle || "auto");
      const previousSuggestions = Array.isArray(body.previousSuggestions)
        ? body.previousSuggestions.map((x) => String(x).trim()).filter(Boolean).slice(-12)
        : [];

      const formatHint = STORY_FORMAT_PROMPTS[storyFormat] || STORY_FORMAT_PROMPTS.story_explainer;
      const styleHint = VISUAL_STYLE_DESCRIPTORS[visualStyle] || VISUAL_STYLE_DESCRIPTORS.auto;

      const ai = await callBestJson({
        keys,
        temperature: 1.0,
        systemInstruction:
          "You are a viral short-form story producer. Generate 3 genuinely distinct, high-retention story angles tailored strictly to Project Name and Story Format. Return strict JSON: { \"suggestions\": [{ \"title\": \"3-5 word title\", \"premise\": \"1-2 punchy sentences\", \"angle\": \"1-2 word hook type\" }] }. NEVER reuse detective/police/evidence clichés unless storyFormat is 'mystery_case'. NEVER repeat anything in previousSuggestions.",
        prompt: JSON.stringify({
          projectName: projectName || "(open topic — pick 3 contrasting high-stakes angles)",
          storyFormat,
          formatDirection: formatHint,
          visualStyle: styleHint,
          previousSuggestions,
          nonce: crypto.randomBytes(3).toString("hex"),
        }),
      });

      const prevSet = new Set(previousSuggestions.map((s) => s.toLowerCase()));
      let suggestions = [];
      const rawSug = Array.isArray(ai.data?.suggestions) ? ai.data.suggestions : Array.isArray(ai.data?.premises) ? ai.data.premises : [];
      for (const item of rawSug) {
        if (typeof item === "string" && item.trim().length > 10) {
          const text = item.trim();
          if (!prevSet.has(text.toLowerCase())) {
            suggestions.push({ title: projectName || "Story Angle", premise: text, angle: "Fresh Hook" });
          }
        } else if (item && typeof item === "object" && String(item.premise || "").trim().length > 10) {
          const text = String(item.premise).trim();
          if (!prevSet.has(text.toLowerCase())) {
            suggestions.push({
              title: String(item.title || projectName || "Story Angle").slice(0, 48),
              premise: text,
              angle: String(item.angle || "Fresh Angle").slice(0, 24),
            });
          }
        }
        if (suggestions.length >= 3) break;
      }

      if (suggestions.length < 3) {
        const topic = projectName || "an overlooked turning point";
        const pool = storyFormat === "mystery_case"
          ? [
              { title: `${topic} · Missing Seconds`, premise: `An auditor reviewing ${topic} finds two timestamps three seconds apart proving the alibi never happened.`, angle: "Timeline Conflict" },
              { title: `${topic} · The Receipt`, premise: `One overlooked receipt in ${topic} exposes why the quietest witness lied under oath.`, angle: "Hidden Detail" },
              { title: `${topic} · Unseen Frame`, premise: `Every photograph of ${topic} contains one subtle reflection visible only when ordered by time.`, angle: "Visual Clue" },
            ]
          : storyFormat === "myth_history"
            ? [
                { title: `${topic} · Before Dawn`, premise: `Moments before destiny turns in ${topic}, one personal hesitation transforms ancient philosophy into a race against time.`, angle: "Moral Crisis" },
                { title: `${topic} · The Human Cost`, premise: `Retelling the raw human doubt hidden inside ${topic}—when loyalty, fear, and duty collide in sixty seconds.`, angle: "Inner Conflict" },
                { title: `${topic} · Forgotten Symbol`, premise: `One overlooked symbol inside ${topic} flips the entire meaning of the turning point from Frame 0.`, angle: "Hidden Symbol" },
              ]
            : storyFormat === "cinematic_story"
              ? [
                  { title: `${topic} · First Signal`, premise: `Alone inside ${topic}, an ordinary survivor makes first contact with an unlikely ally who communicates only through sound and geometry.`, angle: "First Contact" },
                  { title: `${topic} · 48-Hour Window`, premise: `With only 48 hours left inside ${topic}, two stranded allies discover their core mission records don't match.`, angle: "Countdown" },
                  { title: `${topic} · Impossible Return`, premise: `One quiet sacrifice inside ${topic} forces a lone hero to improvise a rescue nobody thought possible.`, angle: "High Stakes" },
                ]
              : [
                  { title: `${topic} · The Accidental Hit`, premise: `Why almost everyone remembers ${topic} backwards—and the obscure decision that launched it to #1.`, angle: "Origin Twist" },
                  { title: `${topic} · Against All Odds`, premise: `Three failed drafts and one late-night gamble turned ${topic} from a quiet flop into a global obsession.`, angle: "Comeback Arc" },
                  { title: `${topic} · What Really Happened`, premise: `The untold 48-hour turning point inside ${topic} that nobody watching from the outside ever saw.`, angle: "Untold Story" },
                ];
        for (const cand of pool) {
          if (!prevSet.has(cand.premise.toLowerCase()) && !suggestions.some((s) => s.premise === cand.premise)) {
            suggestions.push(cand);
          }
          if (suggestions.length >= 3) break;
        }
      }

      return sendJson(res, 200, {
        suggestions: suggestions.slice(0, 3),
        premises: suggestions.slice(0, 3).map((s) => s.premise),
        provider: ai.provider || "fallback",
      });
    }

    // ── PITCH 4 STORY DIRECTIONS ──
    const pitchMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/pitch-directions$/);
    if (method === "POST" && pitchMatch) {
      const accountId = decodeURIComponent(pitchMatch[1]);
      const seriesId = decodeURIComponent(pitchMatch[2]);
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      const episodes = ser.episodes || [];
      const nextNum = Math.max(0, ...episodes.map((e) => Number(e.episodeNumber || 0))) + 1;
      const viewerComment = String(body.viewerComment || ser.viewerTopComment || "").trim();
      const sFmt = ser.storyFormat || "story_explainer";
      const isMysteryFmt = sFmt === "mystery_case";

      const prompt = JSON.stringify({
        task: "Pitch 4 distinct short-form story directions for the next episode part.",
        seriesTitle: ser.title,
        premise: ser.premise,
        storyFormat: sFmt,
        formatGuidance: STORY_FORMAT_PROMPTS[sFmt] || STORY_FORMAT_PROMPTS.story_explainer,
        nextPartNumber: nextNum,
        plannedParts: ser.plannedParts,
        loreFacts: (ser.loreFacts || []).slice(-8),
        unresolvedThreads: (ser.unresolvedThreads || []).slice(0, 5),
        viewerComment,
        directionsRequested: [
          { id: "escalate", label: "Direct Escalation", endingMode: "cliffhanger" },
          { id: "twist", label: "Perspective Flip", endingMode: "twist" },
          { id: "callback", label: "Comment / Callback Detour", endingMode: "cliffhanger" },
          { id: "finale", label: "Payoff / Series Finale", endingMode: "finale" },
        ],
      });

      const sysP =
        `You are an elite viral short-form story producer. Stay strictly authentic to storyFormat='${sFmt}' (NEVER invent detective/crime clichés unless storyFormat='mystery_case'). Respond strictly with valid JSON containing key 'directions' (array of 4 items with id, label, endingMode, headline, pitch, whyItWorks).`;

      const ai = await callBestJson({ prompt, systemInstruction: sysP, keys, temperature: 0.65 });
      const rawDirs = Array.isArray(ai.data?.directions) ? ai.data.directions : [];
      const byId = Object.fromEntries(rawDirs.filter((d) => d && d.id).map((d) => [String(d.id).toLowerCase(), d]));
      const snippet = String(ser.premise || ser.title || "the opening turn").slice(0, 65);
      const fallbacks = {
        escalate: {
          id: "escalate",
          label: "Direct Escalation",
          endingMode: "cliffhanger",
          headline: `RISING STAKES · PART ${nextNum}`,
          pitch: `Seconds after "${snippet}", a harder obstacle forces an immediate make-or-break decision.`,
          whyItWorks: "Picks up active tension immediately with concrete stakes.",
        },
        twist: {
          id: "twist",
          label: isMysteryFmt ? "POV Flip / Betrayal" : "Perspective Flip",
          endingMode: "twist",
          headline: isMysteryFmt ? "WRONG SUSPECT" : "UNEXPECTED REVERSAL",
          pitch: isMysteryFmt
            ? "Rewinding the last clue reveals the supposed victim baited the real culprit."
            : `Seeing ${ser.title || "the conflict"} from the rival's eyes flips everything the viewer assumed in Part 1.`,
          whyItWorks: "Triggers instant rewatches and comment debates.",
        },
        callback: {
          id: "callback",
          label: "Comment / Callback Detour",
          endingMode: "cliffhanger",
          headline: "VIEWERS CAUGHT THIS DETAIL",
          pitch: `Exploring ${viewerComment ? `'${viewerComment.slice(0, 48)}'` : "an overlooked detail"} uncovers an unexpected turning point.`,
          whyItWorks: "Rewards attentive viewers and invites more theories.",
        },
        finale: {
          id: "finale",
          label: "Payoff / Series Finale",
          endingMode: "finale",
          headline: isMysteryFmt ? "CASE CLOSED · FINAL LOG" : `${String(ser.title || "FINALE").slice(0, 18).toUpperCase()} · PAYOFF`,
          pitch: `Pulling every open thread in ${ser.title || "the story"} together delivers one unforgettable final payoff.`,
          whyItWorks: "Pays off every open thread cleanly.",
        },
      };

      const directions = ["escalate", "twist", "callback", "finale"].map((k) => {
        const fb = fallbacks[k];
        const src = byId[k] || {};
        return {
          id: k,
          label: String(src.label || fb.label),
          endingMode: ["cliffhanger", "twist", "finale"].includes(src.endingMode) ? src.endingMode : fb.endingMode,
          headline: String(src.headline || fb.headline).slice(0, 56),
          pitch: String(src.pitch || fb.pitch).slice(0, 260),
          whyItWorks: String(src.whyItWorks || fb.whyItWorks).slice(0, 140),
        };
      });

      return sendJson(res, 200, {
        directions,
        provider: ai.provider,
        fallbackReason: ai.fallbackReason,
        nextPartNumber: nextNum,
      });
    }

    // ── BEAT AI MICRO-TOOLS ──
    const beatAiMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/beat-ai$/);
    if (method === "POST" && beatAiMatch) {
      const accountId = decodeURIComponent(beatAiMatch[1]);
      const seriesId = decodeURIComponent(beatAiMatch[2]);
      const body = await readJsonBody(req);
      const v = await loadVault(seriesId);
      const { acc, ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      const beats = Array.isArray(body.beats) && body.beats.length > 0 ? body.beats : ser.activeDraft?.beats || [];
      const idx = Math.max(0, Math.min(Math.max(0, beats.length - 1), Number(body.beatIndex || 0)));
      const curBeat = beats[idx] || {};
      const curLine = String(body.narration || curBeat.narration || ser.premise || "").trim();

      if (body.action === "extend") {
        const ai = await callBestJson({
          keys,
          temperature: 0.65,
          systemInstruction: "Write 2 punchy 6-11 word spoken vertical Reel beats continuing currentBeat. Strict JSON: { \"beats\": [ { \"narration\": \"...\", \"visualType\": \"phone_pov|editorial_card|scene_2d\", \"expression\": \"shocked|suspicious\" } ] }",
          prompt: JSON.stringify({ seriesTitle: ser.title, currentBeat: curLine, promptNote: body.promptNote || "Escalate with a sharp reveal" }),
        });
        const rawNew = Array.isArray(ai.data?.beats) && ai.data.beats.length > 0
          ? ai.data.beats.slice(0, 2)
          : [
              { narration: "Wait—another alert flashed on the lock screen.", visualType: "phone_pov", expression: "shocked" },
              { narration: "Someone inside this room sent it ten seconds ago.", visualType: "scene_2d", expression: "suspicious" },
            ];
        const cleanNew = normalizeServerlessBeats(
          rawNew.map((rb, j) => ({ ...curBeat, ...rb, id: `b_${crypto.randomBytes(3).toString("hex")}_${j}` })),
          ser,
          acc,
          ser.activeDraft?.endingMode || "cliffhanger"
        );
        return sendJson(res, 200, { action: "extend", beats: cleanNew, provider: ai.provider });
      }

      const ai = await callBestJson({
        keys,
        temperature: 0.7,
        systemInstruction: "Rewrite targetLine into 3 punchy 6-11 word spoken lines for Instagram Reels. JSON only: { \"variants\": [ { \"style\": \"Sharper\", \"narration\": \"...\" }, ... ] }",
        prompt: JSON.stringify({ targetLine: curLine, toneMode: body.toneMode || "sharper", note: body.promptNote || "" }),
      });
      const rawVars = Array.isArray(ai.data?.variants) ? ai.data.variants.slice(0, 3) : [];
      const variants = rawVars.length > 0
        ? rawVars.map((x, i) => ({ style: String(x.style || `Option ${i + 1}`), narration: String(x.narration || curLine).trim() }))
        : [
            { style: "Sharper", narration: `No warning. ${curLine.replace(/\.$/, "")}.` },
            { style: "Darker", narration: `${curLine.replace(/\.$/, "")}—and nobody walked back out.` },
            { style: "Faster", narration: `Wait. ${curLine.replace(/[.?]+$/, "")}?` },
          ];
      return sendJson(res, 200, { action: "punch_up", variants, provider: ai.provider });
    }

    // ── SYNCHRONOUS 4-STAGE SERVERLESS WRITER ──
    const writerMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/(?:tasks\/writer|writer)$/);
    if (method === "POST" && writerMatch) {
      const accountId = decodeURIComponent(writerMatch[1]);
      const seriesId = decodeURIComponent(writerMatch[2]);
      const body = await readJsonBody(req);
      const v = await loadVault(seriesId);
      const { acc, ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      await pushSeriesUndo(seriesId, v);
      const dur = Math.max(20, Math.min(65, Number(body.targetDurationSec || ser.targetDurationSec || 35)));
      const targetBeatsCount = dur <= 25 ? 8 : dur <= 35 ? 10 : dur <= 45 ? 12 : 14;
      const nextNum = Number(body.targetEpisodeNumber || ser.activeDraft?.episodeNumber || (ser.episodes?.length || 0) + 1);
      const endingMode = ["cliffhanger", "twist", "finale"].includes(body.endingMode) ? body.endingMode : "cliffhanger";

      const prompt = JSON.stringify({
        task: `Write a high-retention ${dur}s vertical Reel script (Part ${nextNum} of ${ser.title}) with ${targetBeatsCount} short visual beats (7-13 words per beat) and script-born evolving characters.`,
        seriesTitle: ser.title,
        premise: ser.premise,
        storyFormat: ser.storyFormat || "story_explainer",
        formatDirective: STORY_FORMAT_PROMPTS[ser.storyFormat || "story_explainer"] || STORY_FORMAT_PROMPTS.story_explainer,
        visualStylePreference: VISUAL_STYLE_DESCRIPTORS[ser.visualStyle || "auto"] || VISUAL_STYLE_DESCRIPTORS.auto,
        customFormatNote: ser.customFormatNote || "",
        endingMode,
        directionHint: body.topicHint || ser.premise,
        viewerComment: body.viewerComment || ser.viewerTopComment || "",
        existingCast: Object.values(ser.cast || {}).map((c) => ({
          id: c.id,
          name: c.name,
          baseAppearance: c.baseAppearance || "",
          activeVisualTraits: c.activeVisualTraits || [],
        })),
        loreFacts: (ser.loreFacts || []).slice(-8),
        unresolvedThreads: (ser.unresolvedThreads || []).slice(0, 5),
        allowedVisualModes: VISUAL_MODES,
        allowedCameraMotions: CAMERA_MOTIONS,
        requiredJsonShape: {
          title: "Short episode title",
          logline: "1 crisp summary sentence",
          coverHeadline: "2-4 ALL CAPS WORDS",
          hookHeadline: "2-4 ALL CAPS HOOK WORDS",
          recapLine: nextNum > 1 ? "Short recap under 10 words" : "",
          worldStyleBible: {
            artDirection: "Exact visual aesthetic fitted to this story's genre, era, palette, and lighting (NEVER default to modern office/noir unless story is modern noir)",
            environmentArchetype: "Specific story-authentic setting architecture, sky, props, and atmosphere",
            colorPalette: "Hex or tonal palette (e.g. Deep Twilight Indigo + Radiant Gold)",
            negativeRules: ["elements that break period/genre authenticity (e.g. modern clothing, office rooms)"],
            mouldToStory: true,
          },
          dynamicCast: [
            {
              id: "char_id",
              name: "Character Name",
              role: "Lead|Antagonist|Mentor|Witness",
              archetype: "historical_or_mythic|modern|scifi|stylized|alien_or_creature",
              physicalTraits: "Specific anatomy/species/face/skin tone/hair/build fitting THIS character & story (works for humans, aliens, creatures, historical figures alike)",
              signatureAttire: "Authentic clothing, spacesuit, armor, robes, or natural shell/texture fitting this character",
              iconicMarkers: ["distinguishing visual markers matching THIS character (never borrow traits from unrelated cultures)"],
              visualPrompt: "Self-contained rich image-generation prompt describing this exact character clearly for FLUX/Gemini (no story title jargon, concrete visual details)",
              customPrompt: "Concise image-gen prompt anchor",
              approvalStatus: "pending",
              voiceId: "andrew|christopher|aria|guy|ryan",
              coatColor: "#1e293b|#7f1d1d|#1e3a5f|#312e81",
              outfitStyle: "trench_coat|hoodie|blazer_tie|utility_vest|puffer_jacket",
              hairStyle: "slick_back|bob_cut|messy_crop|ponytail|buzz",
              eyewear: "none|wire_glasses|noir_shades",
              baseAppearance: "Concise combined physical + attire + iconic marker prompt anchor",
              activeVisualTraits: ["initial_trait"],
            },
          ],
          hookVariants: { shock: "...", contradiction: "...", specificity: "..." },
          beats: [
            {
              narration: "6-15 spoken words (~2.0-4.0s per beat; Frame-0 hook in Beat 1)",
              visualMode: "ai_scene|video_clip|media_player|stat_chart|document_card|phone_ui|choice_split|polaroid_outro",
              shotScale: "wide_establishing|medium_action|closeup_emotion|over_the_shoulder|object_macro|two_shot (NEVER repeat the same shotScale twice in a row)",
              shotGroupId: "sg_1 (give visual pattern-interrupts their own look, vary camera framing across scenes)",
              labelTape: "OPTIONAL 1-3 word tilted location/name stamp (e.g. 'SANTA MONICA' or 'SOL 42')",
              worldBackdrop: "Beat-specific world location, time of day, lighting & props fitted to worldStyleBible",
              sceneDirective: "Exact 9:16 vertical camera composition, character pose, action & space in bottom 22% for captions",
              presentCastIds: ["char_id"],
              speakerCastId: "char_id",
              expression: "shocked|suspicious|panicked|focused|guilty|determined",
              framing: "closeup|medium|two_shot|over_shoulder",
              cameraMotion: "slow_push|crash_zoom|pan_left|pan_right|handheld_shake|static",
              moodGrade: "noir_cyan|mythic_gold|harsh_fluorescent|pastel_comedy|crimson_alert",
              chartData: "REQUIRED when visualMode=='stat_chart': { title, subtitle, highlightLabel, highlightRank, points: [{ label, value }] }",
              documentData: "REQUIRED when visualMode=='document_card': { kind: 'email|news|receipt|note', from, subject, body, highlightQuote, stampText }",
              mediaPlayerData: "REQUIRED when visualMode=='media_player': { title, artist, subtitle, progressPct, durationLabel }",
              polaroidData: "REQUIRED when visualMode=='polaroid_outro': { caption, question, dateLabel }",
              overlayData: {
                topPill: "OPTIONAL PILL",
                phoneMessages: [{ sender: "Name", text: "Short message text", incoming: true }],
                voteChoices: ["OPTION A", "OPTION B"],
              },
              highlightWords: ["KEY", "WORDS"],
            },
          ],
          publishKit: { caption: "2 punchy sentences", hashtags: ["#storytime", "#reels"], pinnedComment: "Engagement question?" },
        },
      });

      const sysP =
        `You are RinoShek's Viral Reels Showrunner & Visual Director (inspired by fast-cut documentary creators like @xuraproductions). STRICT FORMAT ISOLATION: Follow storyFormat='${ser.storyFormat || "story_explainer"}' (${STORY_FORMAT_PROMPTS[ser.storyFormat || "story_explainer"] || ""}). Unless storyFormat is literally 'mystery_case', NEVER use detective/case/evidence-vault tropes! Cut every 2.0-4.0s (6-15 spoken words per beat). NEVER repeat identical shotScale across consecutive ai_scene beats. Mix at least 2-4 crisp motion-graphic cutaways (media_player, stat_chart, document_card, phone_ui, choice_split, polaroid_outro) between ai_scene character/world shots, and include valid chartData/documentData/mediaPlayerData/polaroidData whenever using those modes. Output strict JSON.`;

      const ai = await callBestJson({ prompt, systemInstruction: sysP, keys, temperature: 0.6 });
      const gen = ai.data || {};
      if (gen.worldStyleBible && typeof gen.worldStyleBible === "object") {
        ser.worldStyleBible = {
          artDirection: String(gen.worldStyleBible.artDirection || ser.worldStyleBible?.artDirection || ser.genreTone || "").slice(0, 320),
          environmentArchetype: String(gen.worldStyleBible.environmentArchetype || ser.worldStyleBible?.environmentArchetype || "").slice(0, 320),
          colorPalette: String(gen.worldStyleBible.colorPalette || ser.worldStyleBible?.colorPalette || "").slice(0, 140),
          negativeRules: Array.isArray(gen.worldStyleBible.negativeRules)
            ? gen.worldStyleBible.negativeRules.map((x) => String(x).slice(0, 80)).slice(0, 8)
            : ser.worldStyleBible?.negativeRules || [],
          mouldToStory: gen.worldStyleBible.mouldToStory !== undefined ? Boolean(gen.worldStyleBible.mouldToStory) : true,
        };
      }
      const CAST_DEFAULTS = [
        { coat: "#1e293b", trouser: "#0f172a", skin: "#e2b698", accent: "#38bdf8", outfit: "trench_coat", hair: "slick_back", eye: "none" },
        { coat: "#7f1d1d", trouser: "#18181b", skin: "#d6a485", accent: "#f87171", outfit: "blazer_tie", hair: "bob_cut", eye: "wire_glasses" },
        { coat: "#1e3a5f", trouser: "#111827", skin: "#f0c8a8", accent: "#a78bfa", outfit: "hoodie", hair: "messy_crop", eye: "none" },
        { coat: "#312e81", trouser: "#09090b", skin: "#c99776", accent: "#fbbf24", outfit: "utility_vest", hair: "ponytail", eye: "noir_shades" },
      ];
      const rawCastList = Array.isArray(gen.castBlueprints) && gen.castBlueprints.length > 0 ? gen.castBlueprints : gen.dynamicCast;
      if (Array.isArray(rawCastList) && rawCastList.length > 0) {
        const prevCast = ser.cast || {};
        const incomingIds = new Set(rawCastList.map((c) => slugId(c?.id || c?.name, "cast")));
        const shouldPruneStarter = !incomingIds.has("subject_01") && !rawCastList.some((c) => c?.id === "subject_01");
        ser.cast = {};
        if (!shouldPruneStarter) {
          Object.assign(ser.cast, prevCast);
        } else {
          for (const [k, val] of Object.entries(prevCast)) {
            if (k !== "subject_01" && !/subject\s*01/i.test(val?.name || "")) {
              ser.cast[k] = val;
            }
          }
        }
        rawCastList.slice(0, 4).forEach((dc, ci) => {
          if (!dc || !dc.name) return;
          const cid = slugId(dc.id || dc.name, "cast");
          const prev = prevCast[cid] || {};
          const pal = CAST_DEFAULTS[ci % CAST_DEFAULTS.length];
          const physicalTraits = String(dc.physicalTraits || prev.physicalTraits || "").slice(0, 220);
          const signatureAttire = String(dc.signatureAttire || prev.signatureAttire || "").slice(0, 220);
          const iconicMarkers = Array.isArray(dc.iconicMarkers)
            ? dc.iconicMarkers.map((x) => String(x).slice(0, 80)).filter(Boolean).slice(0, 8)
            : prev.iconicMarkers || [];
          const combinedBase =
            [physicalTraits, signatureAttire, iconicMarkers.length ? `iconic markers: ${iconicMarkers.join(", ")}` : ""]
              .filter(Boolean)
              .join("; ") ||
            String(dc.baseAppearance || prev.baseAppearance || "").slice(0, 260);
          const stylePrefix = VISUAL_STYLE_DESCRIPTORS[ser.visualStyle || "auto"] || "";
          const visualPrompt = String(
            dc.visualPrompt || prev.visualPrompt || [stylePrefix, `${dc.name}: ${combinedBase}`].filter(Boolean).join(". ")
          ).slice(0, 360);
          ser.cast[cid] = {
            id: cid,
            name: String(dc.name).slice(0, 32),
            role: String(dc.role || prev.role || "Lead"),
            archetype: String(dc.archetype || prev.archetype || "modern"),
            physicalTraits,
            signatureAttire,
            iconicMarkers,
            visualPrompt,
            customPrompt: String(dc.customPrompt || prev.customPrompt || visualPrompt || combinedBase).slice(0, 320),
            customPromptNotes: prev.customPromptNotes || String(dc.customPrompt || "").slice(0, 240),
            approvalStatus: prev.approvalStatus === "approved" || prev.lockedReference ? "approved" : "pending",
            lockedReference: Boolean(prev.lockedReference || prev.approvalStatus === "approved"),
            coatColor: /^#[0-9a-f]{6}$/i.test(String(dc.coatColor || "")) ? dc.coatColor : prev.coatColor || pal.coat,
            trouserColor: prev.trouserColor || pal.trouser,
            skinTone: prev.skinTone || pal.skin,
            accentColor: prev.accentColor || pal.accent,
            hairStyle: prev.hairStyle || dc.hairStyle || pal.hair,
            eyewear: prev.eyewear || dc.eyewear || pal.eye,
            outfitStyle: prev.outfitStyle || dc.outfitStyle || pal.outfit,
            faceStyle: prev.faceStyle || "minimal_eyes",
            headgear: prev.headgear || "none",
            accessory: prev.accessory || "none",
            heightScale: prev.heightScale || 1,
            voice: String(dc.voiceId || prev.voice || acc?.defaultVoice || (ci === 1 ? "aria" : "andrew")),
            baseAppearance: combinedBase.slice(0, 320),
            referenceImageUrl: prev.referenceImageUrl || "",
            activeVisualTraits: Array.isArray(dc.activeVisualTraits) ? dc.activeVisualTraits.slice(0, 8) : prev.activeVisualTraits || [],
          };
        });
      }
      const fallbackRawBeats = [
        { narration: String(body.topicHint || ser.premise || `${ser.title} starts with a quiet decision nobody noticed.`).split(/\s+/).slice(0, 13).join(" "), visualMode: "ai_scene", shotScale: "wide_establishing", shotGroupId: "sg_1", sceneDirective: `Wide establishing shot for ${ser.title}: ${String(body.topicHint || ser.premise || "dramatic opening").slice(0, 140)}`, cameraMotion: "crash_zoom" },
        { narration: "Everything looked completely ordinary right until the signal shifted.", visualMode: "ai_scene", shotScale: "closeup_emotion", shotGroupId: "sg_2", sceneDirective: `Expressive close-up reaction inside ${ser.title}`, cameraMotion: "slow_push" },
        { narration: "Nobody saw the turning point building beneath the surface.", visualMode: "ai_scene", shotScale: "medium_action", shotGroupId: "sg_3", sceneDirective: `Character taking decisive action in ${ser.title}`, cameraMotion: "pan_left" },
        { narration: "Within months the trajectory flipped from stall to breakout momentum.", visualMode: "stat_chart", shotGroupId: "sg_cut_1", sceneDirective: "Animated growth trajectory chart", cameraMotion: "static" },
        { narration: "Then one short message changed the entire direction overnight.", visualMode: "document_card", shotGroupId: "sg_cut_2", sceneDirective: "Editorial message highlight card", cameraMotion: "static" },
        { narration: "Stakes climbed higher as two conflicting choices appeared simultaneously.", visualMode: "ai_scene", shotScale: "two_shot", shotGroupId: "sg_4", sceneDirective: `Two-shot confrontational moment inside ${ser.title}`, cameraMotion: "pan_right" },
        { narration: "Every second counted with only one realistic shot remaining.", visualMode: "ai_scene", shotScale: "object_macro", shotGroupId: "sg_5", sceneDirective: `Macro detail close-up of the key object or symbol in ${ser.title}`, cameraMotion: "handheld_shake" },
        { narration: endingMode === "finale" ? "So tell us—did you see that ending coming?" : "Would you take the risk or turn back now?", visualMode: endingMode === "finale" ? "polaroid_outro" : "choice_split", shotGroupId: "sg_outro", sceneDirective: `Closing beat for ${ser.title}`, cameraMotion: "static" },
      ];
      const rawBeats = Array.isArray(gen.beats) && gen.beats.length >= 3 ? gen.beats : fallbackRawBeats;
      const cleanBeats = enforceVarietyAndPacing(normalizeServerlessBeats(rawBeats, ser, acc, endingMode), ser);
      const epId = ser.activeDraft?.episodeId || `ep_${ser.id}_ep${nextNum}`;
      const epTitle = String(gen.title || `${ser.title} · Part ${nextNum}`).slice(0, 64);
      const manifest = compileManifestFromBeats(epId, epTitle, cleanBeats, ser.cast || {}, {
        worldStyleBible: ser.worldStyleBible || undefined,
      });

      const hooksObj = gen.hookVariants && typeof gen.hookVariants === "object"
        ? gen.hookVariants
        : { shock: cleanBeats[0]?.narration || "", contradiction: `${ser.title} wasn't what anyone thought.` };

      const draft = {
        ...(ser.activeDraft || {}),
        episodeId: epId,
        episodeNumber: nextNum,
        title: epTitle,
        worldStyleBible: ser.worldStyleBible || undefined,
        logline: String(gen.logline || ser.premise || "").slice(0, 220),
        recapLine: String(gen.recapLine || ""),
        coverHeadline: String(gen.coverHeadline || ser.title || "STORY").toUpperCase().slice(0, 26),
        hookHeadline: String(gen.hookHeadline || cleanBeats[0]?.highlightWords?.join(" ") || "WATCH CLOSELY").toUpperCase().slice(0, 48),
        endingMode,
        version: Number(ser.activeDraft?.version || 0) + 1,
        hookVariants: hooksObj,
        hooks: Object.entries(hooksObj).map(([angle, hookLine]) => ({
          angle,
          hookLine: String(hookLine),
          visualOpening: cleanBeats[0]?.visualType || "scene_2d",
          whyItHooks: "Immediate Frame-0 tension",
        })),
        beats: cleanBeats,
        publishKit: gen.publishKit || {
          caption: `${epTitle} — wait until the last 5 seconds.`,
          hashtags: ["#rinoshek", "#mystery", "#reels", "#storytime"],
          pinnedComment: endingMode === "finale" ? "Did you guess the ending in Part 1?" : "What would YOU do right here?",
        },
        modelProvenance: {
          pass1Model: ai.provider,
          pass2Model: ai.fallbackReason ? `Fallback (${ai.fallbackReason})` : "Retention Critic",
          voiceEngine: "Preview",
        },
        manifest,
      };
      ser.activeDraft = draft;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      const updatedVault = await loadVault(seriesId);

      return sendJson(res, 200, {
        jobId: `job_${crypto.randomBytes(4).toString("hex")}`,
        kind: "writer",
        accountId,
        seriesId,
        episodeId: epId,
        title: `Write Part ${nextNum} · ${ser.title}`,
        status: "done",
        stage: "Complete",
        progressPct: 100,
        progressText: `${cleanBeats.length} beats generated (${ai.provider})`,
        modelsUsed: { writer: ai.provider },
        createdAt: nowIso(),
        vault: updatedVault,
        result: { draft, provider: ai.provider, fallbackReason: ai.fallbackReason },
      });
    }

    // ── SAVE DRAFT ──
    const draftMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/draft$/);
    if (method === "PUT" && draftMatch) {
      const accountId = decodeURIComponent(draftMatch[1]);
      const seriesId = decodeURIComponent(draftMatch[2]);
      const body = await readJsonBody(req);
      const v = await loadVault(seriesId);
      const { acc, ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      const curDraft = ser.activeDraft || {};
      const curVer = Number(curDraft.version || 1);
      if (body.expectedVersion != null && Number(body.expectedVersion) !== curVer) {
        return sendError(res, 409, "CONFLICT", "Draft was modified elsewhere.", { serverDraft: curDraft });
      }
      await pushSeriesUndo(seriesId, v);
      const cleanBeats = normalizeServerlessBeats(body.beats || curDraft.beats || [], ser, acc, body.endingMode || curDraft.endingMode || "cliffhanger");
      const epId = curDraft.episodeId || `ep_${seriesId}_ep${curDraft.episodeNumber || 1}`;
      const title = String(body.title || curDraft.title || ser.title);
      const nextDraft = {
        ...curDraft,
        title,
        logline: body.logline ?? curDraft.logline ?? "",
        recapLine: body.recapLine ?? curDraft.recapLine ?? "",
        coverHeadline: body.coverHeadline ?? curDraft.coverHeadline ?? "",
        hookHeadline: body.hookHeadline ?? curDraft.hookHeadline ?? "",
        publishKit: body.publishKit ?? curDraft.publishKit,
        endingMode: body.endingMode ?? curDraft.endingMode ?? "cliffhanger",
        hookVariants: body.hookVariants ?? curDraft.hookVariants ?? {},
        beats: cleanBeats,
        version: curVer + 1,
        manifest: compileManifestFromBeats(epId, title, cleanBeats, ser.cast || {}, curDraft.manifest),
      };
      ser.activeDraft = nextDraft;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, { vault: await loadVault(seriesId), draft: nextDraft });
    }

    // ── COMMIT / NEXT EPISODE / MARK POSTED / LOAD DRAFT ──
    const commitMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/commit$/);
    if (method === "POST" && commitMatch) {
      const accountId = decodeURIComponent(commitMatch[1]);
      const seriesId = decodeURIComponent(commitMatch[2]);
      const body = await readJsonBody(req);
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser || !ser.activeDraft) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      await pushSeriesUndo(seriesId, v);
      const ad = ser.activeDraft;
      const idx = (ser.episodes || []).findIndex((e) => e.id === ad.episodeId);
      const rec = {
        id: ad.episodeId,
        episodeNumber: ad.episodeNumber || (ser.episodes?.length || 0) + 1,
        title: String(body.title || ad.title),
        summary: String(body.summary || ad.logline || ""),
        status: ad.manifest?.renderedVideoUrl ? "rendered" : "draft",
        createdAt: nowIso(),
        beats: clone(ad.beats || []),
        manifest: clone(ad.manifest || {}),
      };
      ser.episodes = ser.episodes || [];
      if (idx >= 0) ser.episodes[idx] = { ...ser.episodes[idx], ...rec };
      else ser.episodes.push(rec);
      ser.loreFacts = Array.from(new Set([...(ser.loreFacts || []), ...(body.newLoreFacts || [])]));
      const resolved = new Set(body.resolvedThreads || []);
      ser.unresolvedThreads = Array.from(
        new Set([...(ser.unresolvedThreads || []).filter((t) => !resolved.has(t)), ...(body.newThreads || [])])
      );
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(seriesId));
    }

    const nextEpMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/next-episode$/);
    if (method === "POST" && nextEpMatch) {
      const accountId = decodeURIComponent(nextEpMatch[1]);
      const seriesId = decodeURIComponent(nextEpMatch[2]);
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      await pushSeriesUndo(seriesId, v);
      if (body.archiveCurrent && ser.activeDraft) {
        const ad = ser.activeDraft;
        ser.episodes = ser.episodes || [];
        if (!ser.episodes.some((e) => e.id === ad.episodeId)) {
          ser.episodes.push({
            id: ad.episodeId,
            episodeNumber: ad.episodeNumber || 1,
            title: ad.title,
            summary: ad.logline || "",
            status: "draft",
            createdAt: nowIso(),
            beats: clone(ad.beats || []),
            manifest: clone(ad.manifest || {}),
          });
        }
      }
      const nextNum = Math.max(0, ...(ser.episodes || []).map((e) => Number(e.episodeNumber || 0)), Number(ser.activeDraft?.episodeNumber || 0)) + 1;
      const epId = `ep_${ser.id}_ep${nextNum}_${crypto.randomBytes(2).toString("hex")}`;
      const newDraft = {
        episodeId: epId,
        episodeNumber: nextNum,
        title: `${ser.title} · Part ${nextNum}`,
        logline: "",
        coverHeadline: `${ser.title} · P${nextNum}`.toUpperCase().slice(0, 26),
        endingMode: ser.plannedParts && nextNum >= ser.plannedParts ? "finale" : body.endingMode || "cliffhanger",
        version: 1,
        hooks: [],
        beats: [],
        manifest: compileManifestFromBeats(epId, `${ser.title} · Part ${nextNum}`, [], ser.cast || {}),
      };
      ser.activeDraft = newDraft;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, { vault: await loadVault(seriesId), episodeNumber: nextNum, draft: newDraft });
    }

    const markPostedMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/episodes\/([^/]+)\/mark-posted$/);
    if (method === "POST" && markPostedMatch) {
      const accountId = decodeURIComponent(markPostedMatch[1]);
      const seriesId = decodeURIComponent(markPostedMatch[2]);
      const episodeId = decodeURIComponent(markPostedMatch[3]);
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      const ep = (ser.episodes || []).find((e) => e.id === episodeId);
      if (ep) {
        ep.status = "posted";
        ep.platformUrl = body.platformUrl || ep.platformUrl || "";
      }
      ser.projectStatus = "posted";
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, await loadVault(seriesId));
    }

    const loadDraftMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/episodes\/([^/]+)\/load-draft$/);
    if (method === "POST" && loadDraftMatch) {
      const accountId = decodeURIComponent(loadDraftMatch[1]);
      const seriesId = decodeURIComponent(loadDraftMatch[2]);
      const episodeId = decodeURIComponent(loadDraftMatch[3]);
      const v = await loadVault(seriesId);
      const { ser } = findAccountSeries(v, accountId, seriesId);
      const ep = (ser?.episodes || []).find((e) => e.id === episodeId);
      if (!ser || !ep) return sendError(res, 404, "NOT_FOUND", `Episode not found: ${episodeId}`);
      ser.activeDraft = {
        episodeId: ep.id,
        episodeNumber: ep.episodeNumber || 1,
        title: ep.title || ser.title,
        logline: ep.summary || "",
        endingMode: "cliffhanger",
        version: 1,
        hooks: [],
        beats: clone(ep.beats || []),
        manifest: clone(ep.manifest || compileManifestFromBeats(ep.id, ep.title, ep.beats || [], ser.cast || {})),
      };
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, { vault: await loadVault(seriesId), episode: ep, draft: ser.activeDraft });
    }

    // ── BACKUPS ──
    if (method === "GET" && pathname === "/backups") {
      return sendJson(res, 200, { backups: [] });
    }
    if (method === "POST" && pathname === "/backups/create") {
      return sendJson(res, 200, { filename: `rinoshek_${Date.now()}.json`, backups: [] });
    }

    // ── CLOUD NEURAL AUDIO SYNTHESIS (Gemini TTS -> Pure-JS WAV) ──
    const GEMINI_VOICE_MAP = {
      andrew: "Charon",
      christopher: "Fenrir",
      aria: "Aoede",
      jenny: "Aoede",
      guy: "Orus",
      ryan: "Puck",
      davis: "Algenib",
      sonia: "Kore",
    };

    function getActingStyleForMood(mood, bible = null, roleName = "") {
      const m = String(mood || "").toLowerCase();
      const art = `${bible?.artDirection || ""} ${bible?.environmentArchetype || ""}`.toLowerCase();
      const r = String(roleName || "").toLowerCase();
      if (/krishna/.test(r)) {
        return "Calm, radiant ancient divine wisdom, warm resonant baritone poise with gentle loving gravity";
      }
      if (/arjuna/.test(r)) {
        return "Earnest emotional royal warrior, conflicted intensity filled with urgent human vulnerability";
      }
      if (m.includes("myth") || /kurukshetra|vedic|gita|epic|temple|myth/.test(art)) {
        return "Rich cinematic epic storyteller, deep warm gravitas, dramatic awe and measured poetic rhythm";
      }
      if (m.includes("crimson") || m.includes("alert")) {
        return "Deep, gravelly intense late-night thriller storytelling with urgent dramatic tension and crisp pacing";
      }
      if (m.includes("amber") || m.includes("gold") || m.includes("noir")) {
        return "Deep, smoky resonant baritone narration with gripping noir suspense and slow ominous weight";
      }
      return "Deep, commanding hushed thriller storyteller voice, low resonant tone, taut gripping suspense and clean pauses";
    }

    function sanitizeTtsTranscript(raw) {
      return String(raw || "")
        .replace(/\*\*|\*/g, "")
        .replace(/\[[^\]]{1,60}\]|\([^)]{1,60}\)/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    function decodeAudioBytesToPcm(rawBuf, mime = "") {
      let sampleRate = 24000;
      let channels = 1;
      let pcm = rawBuf;
      if (rawBuf.length > 44 && rawBuf.slice(0, 4).toString("ascii") === "RIFF") {
        channels = Math.max(1, rawBuf.readUInt16LE(22));
        sampleRate = Math.max(8000, rawBuf.readUInt32LE(24));
        let pos = 12;
        while (pos + 8 <= rawBuf.length) {
          const chunkId = rawBuf.slice(pos, pos + 4).toString("ascii");
          const chunkSize = rawBuf.readUInt32LE(pos + 4);
          if (chunkId === "data") {
            pcm = rawBuf.slice(pos + 8, Math.min(rawBuf.length, pos + 8 + chunkSize));
            break;
          }
          pos += 8 + chunkSize + (chunkSize % 2);
        }
      } else {
        const rateMatch = String(mime || "").toLowerCase().match(/rate=(\d+)/);
        if (rateMatch) sampleRate = Number(rateMatch[1]) || 24000;
      }
      if (channels === 2) {
        const monoSamples = Math.floor(pcm.length / 4);
        const mono = Buffer.alloc(monoSamples * 2);
        for (let i = 0; i < monoSamples; i += 1) {
          const l = pcm.readInt16LE(i * 4);
          const r = pcm.readInt16LE(i * 4 + 2);
          mono.writeInt16LE(Math.round((l + r) / 2), i * 2);
        }
        pcm = mono;
      }
      return { pcm, sampleRate };
    }

    async function synthGeminiBeatPcm(text, voiceKey, actingStyle = "") {
      if (!keys.GEMINI_API_KEY) throw new Error("GEMINI_KEY_MISSING");
      const speaker = GEMINI_VOICE_MAP[String(voiceKey || "andrew").toLowerCase()] || "Charon";
      const verbatimText = sanitizeTtsTranscript(text);
      const stylePrompt = actingStyle || getActingStyleForMood("cold_cyan");
      let lastErr = "Gemini TTS failed";
      for (const ttsModel of GEMINI_TTS_MODELS) {
        if (ttsModel.startsWith("gemini-3.8")) {
          try {
            const interResp = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": keys.GEMINI_API_KEY,
              },
              body: JSON.stringify({
                model: ttsModel,
                input: [
                  {
                    type: "user_input",
                    content: [
                      {
                        type: "text",
                        text: verbatimText,
                        annotations: [{ type: "speech_metadata", style: stylePrompt }],
                      },
                    ],
                  },
                ],
                response_format: { type: "audio" },
                generation_config: {
                  speech_config: [{ voice: speaker }],
                },
              }),
              signal: AbortSignal.timeout(45000),
            });
            if (interResp.ok) {
              const idata = await interResp.json();
              const stepAudio = (idata?.steps || [])
                .filter((s) => s?.type === "model_output")
                .flatMap((s) => s?.content || [])
                .filter((c) => c?.type === "audio" && c?.data)
                .pop();
              const b64 = idata?.output_audio?.data || stepAudio?.data;
              if (b64) {
                const rawBuf = Buffer.from(b64, "base64");
                const decoded = decodeAudioBytesToPcm(rawBuf, stepAudio?.mime_type || "audio/wav");
                return { ...decoded, model: ttsModel };
              }
            } else {
              const errTxt = await interResp.text().catch(() => "");
              lastErr = `${ttsModel} interactions HTTP ${interResp.status}${errTxt ? `: ${errTxt.slice(0, 90)}` : ""}`;
              LAST_MODEL_FALLBACKS.push(lastErr);
            }
          } catch (err) {
            lastErr = `${ttsModel} interactions: ${err.message || "error"}`;
          }
        }

        // Standard generateContent fallback (strictly verbatim text — never spoken stage directions)
        try {
          const resp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ttsModel)}:generateContent?key=${encodeURIComponent(keys.GEMINI_API_KEY)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: verbatimText }] }],
                generationConfig: {
                  responseModalities: ["AUDIO"],
                  speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: speaker } } },
                },
              }),
              signal: AbortSignal.timeout(45000),
            }
          );
          if (!resp.ok) {
            const errTxt = await resp.text().catch(() => "");
            lastErr = `${ttsModel} HTTP ${resp.status}${errTxt ? `: ${errTxt.slice(0, 100)}` : ""}`;
            continue;
          }
          const data = await resp.json();
          const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (!inline?.data) {
            lastErr = `${ttsModel} returned no audio`;
            continue;
          }
          const rawBuf = Buffer.from(inline.data, "base64");
          const decoded = decodeAudioBytesToPcm(rawBuf, inline.mimeType || "");
          return { ...decoded, model: ttsModel };
        } catch (err) {
          lastErr = `${ttsModel}: ${err.message || "error"}`;
        }
      }
      throw new Error(lastErr);
    }

    async function synthEpisodeMultiSpeakerPcm(beats, castMap, bible) {
      if (!keys.GEMINI_API_KEY) throw new Error("GEMINI_KEY_MISSING");
      const contentItems = [];
      const speakerVoiceMap = new Map();

      for (let i = 0; i < beats.length; i += 1) {
        const b = beats[i] || {};
        const txt = sanitizeTtsTranscript(b.narration);
        if (!txt) continue;
        const cid = b.speakerCastId || "";
        const cDef = castMap?.[cid];
        const rawVoiceKey = String(b.voice || cDef?.voice || "andrew").toLowerCase();
        const gemVoice = GEMINI_VOICE_MAP[rawVoiceKey] || (speakerVoiceMap.size === 1 ? "Algenib" : "Charon");
        const spName = String(cDef?.name || (cid && cid !== "narrator" ? cid : "Narrator"))
          .replace(/[^a-zA-Z0-9_ -]/g, "")
          .trim() || "Narrator";
        if (!speakerVoiceMap.has(spName)) {
          if (speakerVoiceMap.size < 2) {
            speakerVoiceMap.set(spName, gemVoice);
          }
        }
        const assignedSpeaker = speakerVoiceMap.has(spName)
          ? spName
          : Array.from(speakerVoiceMap.keys())[speakerVoiceMap.size - 1] || "Narrator";
        contentItems.push({
          type: "text",
          text: txt,
          annotations: [
            {
              type: "speech_metadata",
              speaker: assignedSpeaker,
              style: getActingStyleForMood(b.moodGrade || b.mood || bible?.colorPalette, bible, assignedSpeaker),
            },
          ],
        });
      }

      if (speakerVoiceMap.size >= 2 && contentItems.length > 0) {
        const speakersArr = Array.from(speakerVoiceMap.entries()).map(([speaker, voice]) => ({ speaker, voice }));
        for (const ttsModel of GEMINI_TTS_MODELS.filter((m) => m.startsWith("gemini-3.8"))) {
          try {
            const interResp = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": keys.GEMINI_API_KEY,
              },
              body: JSON.stringify({
                model: ttsModel,
                input: [{ type: "user_input", content: contentItems }],
                response_format: { type: "audio" },
                generation_config: { speech_config: { speakers: speakersArr } },
              }),
              signal: AbortSignal.timeout(48000),
            });
            if (interResp.ok) {
              const idata = await interResp.json();
              const stepAudio = (idata?.steps || [])
                .filter((s) => s?.type === "model_output")
                .flatMap((s) => s?.content || [])
                .filter((c) => c?.type === "audio" && c?.data)
                .pop();
              const b64 = idata?.output_audio?.data || stepAudio?.data;
              if (b64) {
                const rawBuf = Buffer.from(b64, "base64");
                const decoded = decodeAudioBytesToPcm(rawBuf, stepAudio?.mime_type || "audio/wav");
                return { ...decoded, model: `${ttsModel}:multi` };
              }
            }
          } catch {
            // fall through to single-voice expressively styled path
          }
        }
      }

      const leadBeat = beats[0] || {};
      const fullScript = beats.map((b) => sanitizeTtsTranscript(b.narration)).filter(Boolean).join("\n\n");
      return synthGeminiBeatPcm(
        fullScript,
        leadBeat?.voice || castMap?.[leadBeat?.speakerCastId]?.voice || "andrew",
        getActingStyleForMood(leadBeat?.moodGrade || leadBeat?.mood || "", bible, castMap?.[leadBeat?.speakerCastId]?.name || "")
      );
    }

    function mixScoreAndSfxIntoPcm(voicePcm, sampleRate, shots, beats, bible) {
      const totalSamples = Math.floor(voicePcm.length / 2);
      if (totalSamples < 4000) return voicePcm;
      const out = Buffer.alloc(totalSamples * 2);
      const artText = `${bible?.artDirection || ""} ${bible?.environmentArchetype || ""} ${shots[0]?.moodGrade || ""}`.toLowerCase();
      const isMythic = /kurukshetra|vedic|gita|myth|gold|temple|palace|krishna/.test(artText);

      // Compute smooth speech envelope follower for clean musical ducking under dialogue
      const envArr = new Float32Array(totalSamples);
      let env = 0;
      const relCoeff = Math.exp(-1 / (sampleRate * 0.14));
      for (let i = 0; i < totalSamples; i += 1) {
        const sAbs = Math.abs(voicePcm.readInt16LE(i * 2)) / 32768;
        env = sAbs > env ? 0.15 * sAbs + 0.85 * env : env * relCoeff;
        envArr[i] = env;
      }

      // Pre-compute beat transition SFX triggers (66ms lead before each cut)
      const sfxEvents = [];
      for (let bi = 0; bi < (shots || []).length; bi += 1) {
        const sh = shots[bi];
        const b = beats[bi] || {};
        const trig = String(b.sfxTrigger || sh.sfxTrigger || "shutter").toLowerCase();
        if (trig === "none") continue;
        const cutSec = Math.max(0, (sh.startFrame || 0) / 30 - (bi === 0 ? 0 : 0.066));
        const startIdx = Math.max(0, Math.min(totalSamples - 1, Math.round(cutSec * sampleRate)));
        const kind =
          trig.includes("sub") || trig.includes("thud") || trig.includes("whoosh")
            ? "sub_drop"
            : trig.includes("chime") || trig.includes("ping") || isMythic
              ? "chime"
              : "click";
        sfxEvents.push({ startIdx, len: Math.round(sampleRate * (kind === "sub_drop" ? 0.28 : 0.16)), kind });
      }

      // Root drone frequencies tuned to mood (Mythic Vedic C2+G2+G3 tanpura fifths vs Noir A1+E2 bass hum)
      const fRoot = isMythic ? 65.41 : 55.0;
      const fFifth = isMythic ? 98.0 : 82.41;
      const fHigh = isMythic ? 196.0 : 164.81;

      const sfxBuf = new Float32Array(totalSamples);
      for (const ev of sfxEvents) {
        for (let k = 0; k < ev.len && ev.startIdx + k < totalSamples; k += 1) {
          const t = k / sampleRate;
          const u = k / ev.len;
          const fadeIn = Math.min(1, k / (sampleRate * 0.008));
          const decay = Math.pow(1 - u, 2.2);
          let val = 0;
          if (ev.kind === "sub_drop") {
            const freq = 108 - 72 * u;
            val = Math.sin(2 * Math.PI * freq * t) * 0.16;
          } else if (ev.kind === "chime") {
            val = (Math.sin(2 * Math.PI * 523.25 * t) * 0.65 + Math.sin(2 * Math.PI * 783.99 * t) * 0.35) * 0.095;
          } else {
            val = Math.sin(2 * Math.PI * 1240 * t) * Math.exp(-t * 48) * 0.11;
          }
          sfxBuf[ev.startIdx + k] += val * fadeIn * decay;
        }
      }

      const fadeOutLen = Math.min(Math.round(sampleRate * 0.6), totalSamples);
      for (let i = 0; i < totalSamples; i += 1) {
        const t = i / sampleRate;
        const speech = voicePcm.readInt16LE(i * 2) / 32768;
        const duck = 1.0 - Math.min(0.62, envArr[i] * 4.5);
        const swell = 0.78 + 0.22 * Math.sin(2 * Math.PI * 0.16 * t);
        const tailFade = i > totalSamples - fadeOutLen ? (totalSamples - i) / fadeOutLen : 1;
        const introFade = Math.min(1, i / (sampleRate * 0.25));
        const drone =
          (Math.sin(2 * Math.PI * fRoot * t) * 0.52 +
            Math.sin(2 * Math.PI * fFifth * t) * 0.32 +
            Math.sin(2 * Math.PI * fHigh * t) * (isMythic ? 0.16 : 0.09)) *
          0.095 *
          duck *
          swell *
          tailFade *
          introFade;

        const mixed = speech * 1.12 + drone + sfxBuf[i];
        // Clean soft-knee limiter so peaks stay warm and broadcast-safe
        const limited = Math.abs(mixed) > 0.88 ? Math.sign(mixed) * (0.88 + 0.11 * Math.tanh((Math.abs(mixed) - 0.88) / 0.12)) : mixed;
        out.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(limited * 32767))), i * 2);
      }
      return out;
    }

    function encodeWavFromPcm(pcmBuf, sampleRate = 24000) {
      const header = Buffer.alloc(44);
      const byteRate = sampleRate * 2;
      header.write("RIFF", 0);
      header.writeUInt32LE(36 + pcmBuf.length, 4);
      header.write("WAVE", 8);
      header.write("fmt ", 12);
      header.writeUInt32LE(16, 16);
      header.writeUInt16LE(1, 20);
      header.writeUInt16LE(1, 22);
      header.writeUInt32LE(sampleRate, 24);
      header.writeUInt32LE(byteRate, 28);
      header.writeUInt16LE(2, 32);
      header.writeUInt16LE(16, 34);
      header.write("data", 36);
      header.writeUInt32LE(pcmBuf.length, 40);
      return Buffer.concat([header, pcmBuf]);
    }

    function downsamplePcmHalf(pcmBuf) {
      const inSamples = Math.floor(pcmBuf.length / 2);
      const outSamples = Math.floor(inSamples / 2);
      const out = Buffer.alloc(outSamples * 2);
      for (let i = 0; i < outSamples; i += 1) {
        out.writeInt16LE(pcmBuf.readInt16LE(i * 4), i * 2);
      }
      return out;
    }

    function computeWaveformPeaks(pcmBuf, count = 140) {
      const totalSamples = Math.floor(pcmBuf.length / 2);
      if (totalSamples === 0) return Array.from({ length: count }, () => 0.1);
      const step = Math.max(1, Math.floor(totalSamples / count));
      const peaks = [];
      for (let i = 0; i < count; i += 1) {
        const start = i * step;
        const end = Math.min(totalSamples, start + step);
        let maxAbs = 0;
        for (let j = start; j < end; j += Math.max(1, Math.floor(step / 24))) {
          const val = Math.abs(pcmBuf.readInt16LE(j * 2)) / 32768;
          if (val > maxAbs) maxAbs = val;
        }
        peaks.push(Number(Math.max(0.06, Math.min(1, maxAbs * 1.25)).toFixed(3)));
      }
      return peaks;
    }

    if (method === "POST" && pathname === "/audio/preview-beat") {
      const body = await readJsonBody(req);
      if (!keys.GEMINI_API_KEY) {
        return sendError(res, 400, "GEMINI_KEY_NEEDED", "Add Gemini API key in API Keys to preview Cloud Neural TTS.");
      }
      const { pcm, sampleRate } = await synthGeminiBeatPcm(
        String(body.text || ""),
        body.voice,
        getActingStyleForMood(body.mood || "cold_cyan")
      );
      const wav = encodeWavFromPcm(pcm, sampleRate);
      return sendJson(res, 200, {
        audioUrl: `data:audio/wav;base64,${wav.toString("base64")}`,
        durationSec: Number((pcm.length / (sampleRate * 2)).toFixed(2)),
      });
    }

    function normTok(w) {
      return String(w || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    async function alignWavWithGroqWhisper(wavBuf, groqKey) {
      if (!groqKey) return { words: null, method: "heuristic" };
      try {
        const fd = new FormData();
        fd.append("file", new Blob([wavBuf], { type: "audio/wav" }), "mix.wav");
        fd.append("model", "whisper-large-v3-turbo");
        fd.append("response_format", "verbose_json");
        fd.append("timestamp_granularities[]", "word");
        const resp = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}` },
          body: fd,
          signal: AbortSignal.timeout(15000),
        });
        if (!resp.ok) {
          LAST_MODEL_FALLBACKS.push(`whisper:HTTP_${resp.status}`);
          return { words: null, method: "heuristic" };
        }
        const data = await resp.json();
        const wList = Array.isArray(data?.words) ? data.words : [];
        if (wList.length === 0) return { words: null, method: "heuristic" };
        return { words: wList, method: "groq_whisper" };
      } catch (err) {
        LAST_MODEL_FALLBACKS.push(`whisper:${err?.message || "err"}`);
        return { words: null, method: "heuristic" };
      }
    }

    const audioTaskMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/tasks\/audio$/);
    if (method === "POST" && audioTaskMatch) {
      const accountId = decodeURIComponent(audioTaskMatch[1]);
      const seriesId = decodeURIComponent(audioTaskMatch[2]);
      const body = await readJsonBody(req).catch(() => ({}));
      if (!keys.GEMINI_API_KEY) {
        return sendError(
          res,
          400,
          "GEMINI_KEY_NEEDED_FOR_CLOUD_AUDIO",
          "Add your free Gemini API key in API Keys to sync multi-voice audio on Vercel (or run start_fern_studio.bat locally for Edge-TTS)."
        );
      }
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser || !ser.activeDraft) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      const draft = ser.activeDraft;
      const beats = draft.beats || [];
      if (beats.length === 0) return sendError(res, 400, "NO_BEATS", "Add at least one beat before syncing audio.");

      // Multi-speaker 1-call expressive TTS across episode (1 RPM / 1 RPD), Groq Whisper alignment, then cinema score + SFX mix.
      const bible = ser.worldStyleBible || draft.worldStyleBible || {};
      const { pcm: singlePcm, sampleRate: ttsSampleRate, model: usedTtsModel } = await synthEpisodeMultiSpeakerPcm(
        beats,
        ser.cast || {},
        bible
      );

      let speechPcm = singlePcm;
      let outRate = ttsSampleRate || 24000;
      const rawTotalSpeechSec = Math.max(0.8, speechPcm.length / (outRate * 2));
      if (speechPcm.length > 2200000) {
        speechPcm = downsamplePcmHalf(speechPcm);
        outRate = Math.max(8000, Math.round(outRate / 2));
      }
      const rawSpeechWav = encodeWavFromPcm(speechPcm, outRate);
      // Run Groq Whisper word alignment on clean dry speech before mixing score bed & SFX
      const whisperRes = await alignWavWithGroqWhisper(rawSpeechWav, keys.GROQ_API_KEY);

      const fps = 30;
      const totalSpeechSec = rawTotalSpeechSec;
      const beatWeights = beats.map((b) => Math.max(4, sanitizeTtsTranscript(b.narration).length));
      const sumWeights = Math.max(1, beatWeights.reduce((a, b) => a + b, 0));

      const words = [];
      const shots = [];
      const wWords = whisperRes.words || [];
      let wCursor = 0;
      let cursorSec = 0;
      let cumWeight = 0;

      for (let i = 0; i < beats.length; i += 1) {
        const b = beats[i];
        const fallbackBeatDur = totalSpeechSec * (beatWeights[i] / sumWeights);
        cumWeight += beatWeights[i];
        const expectedBeatEndSec = totalSpeechSec * (cumWeight / sumWeights);
        const tokens = sanitizeTtsTranscript(b.narration).split(/\s+/).filter(Boolean);
        const safeTokens = tokens.length > 0 ? tokens : ["..."];
        const hlSet = new Set((b.highlightWords || []).map((w) => String(w).toUpperCase().replace(/[.,;:!?]/g, "")));
        const beatWords = [];

        if (wWords.length > 0) {
          // Advance anchor index to near current timeline position so drifted beats re-sync
          while (wCursor < wWords.length - 1 && Number(wWords[wCursor].end || 0) < cursorSec - 0.15) {
            wCursor += 1;
          }
          const maxSearchSec = Math.min(totalSpeechSec, expectedBeatEndSec + 2.0);
          let beatStartSec = cursorSec;
          let beatEndSec = cursorSec;
          let matchedCount = 0;

          for (let ti = 0; ti < safeTokens.length; ti += 1) {
            const tok = safeTokens[ti];
            const nt = normTok(tok);
            let matched = null;
            for (let k = wCursor; k < Math.min(wWords.length, wCursor + 12); k += 1) {
              if (Number(wWords[k]?.start || 0) > maxSearchSec) break;
              const cand = normTok(wWords[k]?.word);
              if (nt && cand && (cand === nt || (nt.length >= 3 && (cand.startsWith(nt) || nt.startsWith(cand))))) {
                matched = wWords[k];
                wCursor = k + 1;
                matchedCount += 1;
                break;
              }
            }
            const fracRemaining = (safeTokens.length - ti) / Math.max(1, safeTokens.length);
            const fallbackStart = Math.max(cursorSec, beatEndSec);
            const estStart = matched ? Math.max(beatEndSec, Number(matched.start || fallbackStart)) : fallbackStart;
            const estEnd = matched
              ? Math.max(estStart + 0.08, Number(matched.end || estStart + 0.18))
              : Math.min(totalSpeechSec, estStart + fallbackBeatDur / Math.max(1, safeTokens.length));
            if (ti === 0 && matched) beatStartSec = estStart;
            beatEndSec = Math.max(beatEndSec, estEnd);
            if (!matched && ti === safeTokens.length - 1 && matchedCount === 0) {
              beatEndSec = Math.max(beatStartSec + 0.4, Math.min(totalSpeechSec, expectedBeatEndSec));
            }
            const sF = Math.round(estStart * fps);
            const eF = Math.max(sF + 2, Math.round(estEnd * fps));
            beatWords.push({
              text: tok,
              startSec: Number(estStart.toFixed(3)),
              endSec: Number(estEnd.toFixed(3)),
              startFrame: sF,
              endFrame: eF,
              beatId: b.id || `b${i + 1}`,
              isHighlight: hlSet.has(tok.toUpperCase().replace(/[.,;:!?]/g, "")),
            });
            void fracRemaining;
          }
          cursorSec = Math.max(cursorSec + 0.3, beatEndSec);
        } else {
          const totalChars = Math.max(1, safeTokens.reduce((n, t) => n + t.length + 1, 0));
          let tCur = cursorSec;
          for (const tok of safeTokens) {
            const wDur = fallbackBeatDur * ((tok.length + 1) / totalChars);
            const sF = Math.round(tCur * fps);
            const eF = Math.max(sF + 2, Math.round((tCur + wDur) * fps));
            beatWords.push({
              text: tok,
              startSec: Number(tCur.toFixed(3)),
              endSec: Number((tCur + wDur).toFixed(3)),
              startFrame: sF,
              endFrame: eF,
              beatId: b.id || `b${i + 1}`,
              isHighlight: hlSet.has(tok.toUpperCase().replace(/[.,;:!?]/g, "")),
            });
            tCur += wDur;
          }
          cursorSec += fallbackBeatDur;
        }

        words.push(...beatWords);
        const startFrame = beatWords[0]?.startFrame ?? Math.round((cursorSec - fallbackBeatDur) * fps);
        const endFrame = Math.max(startFrame + 15, Math.round(cursorSec * fps));
        shots.push({
          id: `shot_${i + 1}`,
          beatId: b.id || `b${i + 1}`,
          startFrame,
          endFrame,
          set: DEFAULT_SETS.includes(b.set) ? b.set : "subway_corridor",
          mood: DEFAULT_MOODS.includes(b.mood) ? b.mood : "cold_cyan",
          cameraPreset: DEFAULT_CAMERAS.includes(b.cameraPreset) ? b.cameraPreset : "dolly_push",
          visualType: DEFAULT_VISUALS.includes(b.visualType) ? b.visualType : "scene_2d",
          expression: b.expression || "suspicious",
          framing: b.framing || "medium",
          editorialCard: b.editorialCard || null,
          stakesHud: b.stakesHud || null,
          commentCard: b.commentCard || null,
          speakerCastId: b.speakerCastId || "",
          voice: b.voice || "andrew",
          sfxTrigger: b.sfxTrigger || "shutter",
          roomTone: b.roomTone || "subway_hum",
      hudLeft: b.hudLeft ? String(b.hudLeft) : "",
      hudRight: b.hudRight ? String(b.hudRight) : "",
          actors: Array.isArray(b.actors) ? b.actors : [],
          telemetryPin: b.telemetryPin || null,
          evidenceCard: b.evidenceCard || null,
          storyInsert: b.storyInsert || null,
          screenData: b.screenData || null,
          cliffhangerPoll: b.cliffhangerPoll || null,
          ...buildShotVisualFields(b),
        });
      }

      if (shots.length > 0) {
        shots[0].startFrame = 0;
        for (let i = 0; i < shots.length - 1; i += 1) {
          shots[i].endFrame = Math.max(shots[i].startFrame + 12, shots[i + 1].startFrame);
        }
      }
      const totalFrames = shots.length > 0 ? Math.max(90, Math.round(totalSpeechSec * fps), shots[shots.length - 1].endFrame) : 180;
      if (shots.length > 0) shots[shots.length - 1].endFrame = totalFrames;

      // Mix procedural ambient score bed + beat-cut transition SFX into speech PCM, then upload
      let finalPcm = speechPcm;
      try {
        finalPcm = mixScoreAndSfxIntoPcm(speechPcm, outRate, shots, beats, bible);
      } catch {
        finalPcm = speechPcm;
      }
      const wavBuf = encodeWavFromPcm(finalPcm, outRate);
      const peaks = computeWaveformPeaks(finalPcm, 140);
      const mediaKey = `audio/${draft.episodeId}_${crypto.randomBytes(3).toString("hex")}.wav`;
      const uploadedAudioUrl = await uploadMediaObject(mediaKey, wavBuf, "audio/wav");

      const pages = [];
      let cur = [];
      for (let i = 0; i < words.length; i += 1) {
        const w = words[i];
        cur.push(w);
        const hasEnd = /[.,;:!?]$/.test(w.text) || w.text.includes("...");
        const chars = cur.reduce((n, x) => n + x.text.length, 0);
        if (hasEnd || cur.length >= 3 || chars >= 18 || i === words.length - 1) {
          const ps = cur[0].startFrame;
          const pe = Math.max(ps + 4, cur[cur.length - 1].endFrame + 2);
          pages.push({ pageIndex: pages.length, startFrame: ps, endFrame: pe, words: cur });
          cur = [];
        }
      }
      if (pages.length > 0) {
        pages[0].startFrame = 0;
        for (let i = 0; i < pages.length - 1; i += 1) pages[i].endFrame = pages[i + 1].startFrame;
        pages[pages.length - 1].endFrame = totalFrames;
      }

      draft.manifest = {
        ...(draft.manifest || {}),
        episodeId: draft.episodeId,
        title: draft.title,
        fps,
        totalDurationSec: Number((totalFrames / fps).toFixed(2)),
        totalFrames,
        audioMixFile: uploadedAudioUrl,
        waveformPeaks: peaks,
        cast: ser.cast || {},
        shots,
        words,
        captionPages: pages,
      };
      draft.modelProvenance = {
        ...(draft.modelProvenance || {}),
        voiceEngine: `${usedTtsModel} (${whisperRes.method === "groq_whisper" ? "Whisper Aligned" : "Cloud"})`,
      };
      draft.version = Number(draft.version || 1) + 1;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      const updatedVault = await loadVault(seriesId);

      return sendJson(res, 200, {
        jobId: `aud_${crypto.randomBytes(4).toString("hex")}`,
        kind: "audio",
        accountId,
        seriesId,
        episodeId: draft.episodeId,
        title: `Sync Audio · ${draft.title}`,
        status: "done",
        stage: "Audio Synced",
        progressPct: 100,
        progressText: `Synced ${beats.length} beats (${(totalFrames / fps).toFixed(1)}s) via ${usedTtsModel}${whisperRes.method === "groq_whisper" ? " + Whisper" : ""}`,
        modelsUsed: { voice: usedTtsModel, alignment: whisperRes.method },
        createdAt: nowIso(),
        inlineAudioDataUrl: hasR2Config() ? undefined : `data:audio/wav;base64,${wavBuf.toString("base64")}`,
        vault: updatedVault,
      });
    }

    const renderQueueMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/render$/);
    if (method === "POST" && renderQueueMatch && hasDatabase()) {
      const accountId = decodeURIComponent(renderQueueMatch[1]);
      const seriesId = decodeURIComponent(renderQueueMatch[2]);
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = findAccountSeries(v, accountId, seriesId);
      if (!ser || !ser.activeDraft) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      const job = await dbEnqueueRenderJob({
        accountId,
        seriesId,
        episodeId: ser.activeDraft.episodeId,
        jobType: String(body.mode || "full_mp4"),
      });
      return sendJson(res, 202, job);
    }

    const renderStatusMatch = pathname.match(/^\/render\/status\/([^/]+)$/);
    if (method === "GET" && renderStatusMatch && hasDatabase()) {
      const j = await dbGetRenderJob(decodeURIComponent(renderStatusMatch[1]));
      if (!j) return sendError(res, 404, "JOB_NOT_FOUND", "Render job not found");
      return sendJson(res, 200, j);
    }

    // ── SHARED ICONOGRAPHY & MULTI-PROVIDER IMAGE HELPERS ──
    function formatCastVisualAnchor(c, extraTraits = []) {
      if (!c) return "";
      const traits = [];
      if (c.visualPrompt) traits.push(c.visualPrompt);
      if (c.physicalTraits) traits.push(c.physicalTraits);
      if (c.signatureAttire) traits.push(`wearing ${c.signatureAttire}`);
      if (Array.isArray(c.iconicMarkers) && c.iconicMarkers.length > 0) {
        traits.push(`distinguishing details: ${c.iconicMarkers.join(", ")}`);
      }
      const customNote = String(c.customPrompt || c.customPromptNotes || "").trim();
      if (customNote && !traits.includes(customNote)) traits.push(customNote);
      const core = traits.length > 0 ? traits.join("; ") : c.baseAppearance || c.role || "lead character";
      const combinedExtras = Array.from(new Set([...(c.activeVisualTraits || []), ...(extraTraits || [])]));
      return `${c.name}: ${core}${combinedExtras.length ? ` (active scene details: ${combinedExtras.join(", ")})` : ""}`;
    }

    async function loadRefPart(refInput) {
      const raw = String(refInput || "").trim();
      if (!raw) return null;
      const refMatch = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/i.exec(raw);
      if (refMatch) return { inlineData: { mimeType: refMatch[1], data: refMatch[2] } };
      if (raw.startsWith("/api/media/")) {
        const relKey = decodeURIComponent(raw.slice("/api/media/".length).split("?")[0]);
        const tmpFile = path.join(os.tmpdir(), "rinoshek_media", relKey.replace(/^\/+/, ""));
        if (fs.existsSync(tmpFile)) {
          const ext = path.extname(tmpFile).toLowerCase();
          if (ext === ".svg") return null;
          const buf = fs.readFileSync(tmpFile);
          const mimeType = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/png";
          return { inlineData: { mimeType, data: buf.toString("base64") } };
        }
      }
      if (/^https?:\/\//i.test(raw)) {
        try {
          const r = await fetch(raw, { signal: AbortSignal.timeout(10000) });
          if (r.ok) {
            const mimeType = (r.headers.get("content-type") || "image/png").split(";")[0];
            if (mimeType.includes("svg")) return null;
            const arr = Buffer.from(await r.arrayBuffer());
            return { inlineData: { mimeType, data: arr.toString("base64") } };
          }
        } catch {
          // non-blocking remote ref fallback
        }
      }
      return null;
    }

    function resolveBeatPresentCast(b, castMap) {
      const entries = Object.entries(castMap || {}).filter(([, c]) => c && c.name);
      const selected = new Set(
        (Array.isArray(b.presentCastIds) ? b.presentCastIds : []).filter((cid) => castMap?.[cid])
      );
      // Fuzzy stem/prefix match against directive + narration (Arjun <-> Arjuna, Krishna <-> Lord Krishna, Zeuxis <-> Zeuxis's)
      const haystack = `${b.sceneDirective || ""} ${b.scenePrompt || ""} ${b.narration || ""}`.toLowerCase();
      const hayTokens = haystack.match(/[a-z0-9]+/g) || [];
      for (const [cid, c] of entries) {
        if (selected.has(cid)) continue;
        const nameWords = String(c.name || "").toLowerCase().match(/[a-z0-9]+/g) || [];
        const coreName = nameWords.filter((w) => !["lord", "lady", "king", "queen", "prince", "det", "dr", "mr", "ms", "the", "saint"].includes(w));
        const matchWords = coreName.length > 0 ? coreName : nameWords;
        const matched = matchWords.some((nw) => {
          if (nw.length < 3) return false;
          const stem = nw.slice(0, Math.min(5, nw.length));
          return hayTokens.some((tw) => tw.includes(nw) || nw.includes(tw) && tw.length >= 4 || (stem.length >= 4 && tw.startsWith(stem)));
        });
        if (matched) selected.add(cid);
      }
      if (selected.size === 0 && b.shotScale !== "object_macro") {
        if (b.speakerCastId && castMap?.[b.speakerCastId]) {
          selected.add(b.speakerCastId);
        } else {
          const approvedLead = entries.find(([, c]) => c.approvalStatus === "approved" || c.lockedReference);
          if (approvedLead) selected.add(approvedLead[0]);
          else if (entries[0]) selected.add(entries[0][0]);
        }
      }
      return Array.from(selected).map((cid) => castMap[cid]).filter(Boolean);
    }

    function buildCleanScenePrompt(b, presentCast, bible, ser) {
      const styleRaw = String(bible?.artDirection || VISUAL_STYLE_DESCRIPTORS[ser?.visualStyle || "auto"] || "Cinematic stylized illustration").trim();
      const artStyleShort = styleRaw.split(/[.;—]/)[0].trim().slice(0, 72);
      const scaleLabel = String(b.shotScale || "medium_action").replace(/_/g, " ");
      const directive = String(b.sceneDirective || b.scenePrompt || b.narration || "").replace(/\s+/g, " ").trim().slice(0, 140);
      const castDescriptions = presentCast
        .slice(0, 3)
        .map((c) => {
          const desc = String(c.customPrompt || c.visualPrompt || c.physicalTraits || c.baseAppearance || c.role || "").replace(/\s+/g, " ").trim().slice(0, 82);
          return desc ? `${c.name} (${desc})` : c.name;
        })
        .join("; ");
      const envShort = String(b.worldBackdrop || bible?.environmentArchetype || "").split(/[.;]/)[0].trim().slice(0, 60);
      const parts = [
        `${artStyleShort}.`,
        `${scaleLabel} shot: ${directive}.`,
        castDescriptions ? `Characters visible: ${castDescriptions}.` : "",
        envShort ? `Setting: ${envShort}.` : "",
        `Dramatic cinematic lighting, vertical 9:16 composition, no text, no watermark.`,
      ].filter(Boolean);
      return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, 420);
    }

    async function callMultiImageGen(promptText, referenceList = [], opts = {}) {
      const refs = Array.isArray(referenceList) ? referenceList : [referenceList];
      const refParts = [];
      for (const r of refs.slice(0, 3)) {
        const p = await loadRefPart(r);
        if (p) refParts.push(p);
      }
      const resImg = await generateRealImage({
        prompt: promptText,
        refParts,
        keys,
        width: opts.width || 768,
        height: opts.height || 1344,
        seed: Number(opts.seed || Math.floor(Math.random() * 99999999)),
        aspectRatio: opts.aspectRatio || "9:16",
        skipGemini: Boolean(opts.skipGemini),
        prevHashes: opts.prevHashes || [],
      });
      return {
        buf: resImg.buf,
        mime: resImg.mime,
        model: resImg.provider,
        badge: resImg.providerBadge || "Pollinations",
        imageHash: resImg.imageHash || "",
      };
    }

    // ── STORY-MOULDED CAST PORTRAIT GENERATION / REFINEMENT / APPROVAL ──
    const castGenMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/cast\/([^/]+)\/(generate|refine|approve)$/);
    if (castGenMatch && (method === "POST" || method === "PATCH")) {
      const accountId = decodeURIComponent(castGenMatch[1]);
      const seriesId = decodeURIComponent(castGenMatch[2]);
      const castId = decodeURIComponent(castGenMatch[3]);
      const op = castGenMatch[4];
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      ser.cast = ser.cast || {};
      const cur = ser.cast[castId];
      if (!cur) return sendError(res, 404, "NOT_FOUND", `Cast member not found: ${castId}`);

      if (op === "approve" && method === "PATCH") {
        const approved = body.approved !== undefined ? Boolean(body.approved) : true;
        cur.approvalStatus = approved ? "approved" : "pending";
        cur.lockedReference = approved;
        if (ser.activeDraft?.manifest?.cast) ser.activeDraft.manifest.cast[castId] = cur;
        v.vaultRevision = Number(v.vaultRevision || 1) + 1;
        await persistVault(v);
        return sendJson(res, 200, { ok: true, vault: await loadVault(seriesId), character: cur });
      }

      const nextChar = {
        ...cur,
        ...(body.patch && typeof body.patch === "object" ? body.patch : {}),
        id: castId,
      };
      if (body.customPrompt !== undefined) {
        nextChar.customPrompt = String(body.customPrompt || "").slice(0, 280);
        nextChar.customPromptNotes = nextChar.customPrompt;
      } else if (op === "refine" && body.instruction) {
        nextChar.customPrompt = String(body.instruction).slice(0, 280);
        nextChar.customPromptNotes = nextChar.customPrompt;
      }

      const bible = ser.worldStyleBible || {};
      const styleDesc = VISUAL_STYLE_DESCRIPTORS[ser.visualStyle || "auto"] || "";
      const artDir = bible.artDirection || styleDesc || ser.genreTone || "Cinematic stylized character illustration";
      const neg = Array.isArray(bible.negativeRules) && bible.negativeRules.length > 0 ? ` Avoid: ${bible.negativeRules.join(", ")}.` : "";
      const nextRegenSeed = Number(cur.regenCount || 0) + 1 + Math.floor(Math.random() * 900);
      nextChar.regenCount = nextRegenSeed;
      const promptText =
        op === "refine"
          ? `Character portrait sheet (vertical 3:4 framing), preserving identity while applying: ${body.instruction || nextChar.customPrompt || "improved lighting and detail"}. Style: ${artDir}. ${formatCastVisualAnchor(nextChar)}. No text, no watermark.${neg}`
          : `Character portrait sheet, centered hero framing, story-authentic atmosphere behind, no text or labels. Art Direction: ${artDir}. ${formatCastVisualAnchor(nextChar)}.${neg}`;

      const refInputs = op === "refine" ? [body.referenceDataUrl || nextChar.referenceImageUrl || ""] : [];
      let out;
      try {
        out = await callMultiImageGen(promptText, refInputs, {
          width: 768,
          height: 1024,
          aspectRatio: "3:4",
          seed: nextRegenSeed,
        });
      } catch (imgErr) {
        return sendError(
          res,
          502,
          imgErr?.code || "IMAGE_GENERATION_FAILED",
          imgErr?.message || "Could not generate real character portrait image right now."
        );
      }

      const ext = out.mime.includes("webp") ? "webp" : out.mime.includes("jpeg") ? "jpg" : "png";
      const url = await uploadMediaObject(`cast/${ser.id}_${castId}_${Date.now()}_${nextRegenSeed}.${ext}`, out.buf, out.mime);
      nextChar.referenceImageUrl = url;
      nextChar.approvalStatus = "pending";
      nextChar.lockedReference = false;

      let inlineImage = null;
      if (!hasR2Config()) inlineImage = `data:${out.mime};base64,${out.buf.toString("base64")}`;

      ser.cast[castId] = nextChar;
      if (ser.activeDraft?.manifest?.cast) ser.activeDraft.manifest.cast[castId] = nextChar;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, {
        ok: true,
        vault: await loadVault(seriesId),
        character: nextChar,
        inlineImage,
        provider: out.model,
      });
    }

    // ── STORY-MOULDED SCENE GENERATION (Requires Approved Cast unless force:true) ──
    const genScenesMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/generate-scenes$/);
    if (method === "POST" && genScenesMatch) {
      const accountId = decodeURIComponent(genScenesMatch[1]);
      const seriesId = decodeURIComponent(genScenesMatch[2]);
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser || !ser.activeDraft) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      const draft = ser.activeDraft;
      const beats = draft.beats || [];
      const bible = ser.worldStyleBible || draft.worldStyleBible || {};
      const castMap = ser.cast || {};
      const reqShotGroup = body.shotGroupId ? String(body.shotGroupId).trim().toUpperCase() : "";
      const targetBeats = beats.filter((b) => {
        const vm = b.visualMode || "ai_scene";
        if (!["ai_scene", "generated_scene"].includes(vm)) return false;
        if (!reqShotGroup) return true;
        return String(b.shotGroupId || "").trim().toUpperCase() === reqShotGroup;
      });

      const resolvedByBeatId = new Map();
      for (const b of targetBeats) {
        resolvedByBeatId.set(b.id, resolveBeatPresentCast(b, castMap));
      }

      const missingCastIds = Array.from(
        new Set(
          targetBeats.flatMap((b) =>
            (resolvedByBeatId.get(b.id) || [])
              .filter((c) => c && c.approvalStatus !== "approved" && !c.lockedReference)
              .map((c) => c.id)
          )
        )
      );
      if (missingCastIds.length > 0 && !body.force && !body.forceRegen) {
        return sendError(
          res,
          400,
          "CAST_NOT_APPROVED",
          "Approve all present characters in the Casting panel before generating story scenes.",
          { missingCastIds }
        );
      }

      const groupMap = new Map();
      const clientRefMap = body.clientRefImages && typeof body.clientRefImages === "object" ? body.clientRefImages : {};
      for (let i = 0; i < targetBeats.length; i += 1) {
        const b = targetBeats[i];
        const sg = String(b.shotGroupId || `SG_${i + 1}`).trim().toUpperCase();
        if (groupMap.has(sg)) continue;
        const presentCast = resolvedByBeatId.get(b.id) || [];
        const refs = presentCast.map((c) => clientRefMap[c.id] || c.referenceImageUrl || "").filter(Boolean);
        const cleanPrompt = buildCleanScenePrompt(b, presentCast, bible, ser);
        groupMap.set(sg, {
          prompt: cleanPrompt,
          refs,
          shotIndex: Number(body.shotIndex ?? i),
          presentCastIds: presentCast.map((c) => c.id),
        });
      }

      const existingHashes = Array.isArray(body.prevHashes) ? body.prevHashes.filter(Boolean) : [];
      for (const b of beats) {
        const sg = String(b.shotGroupId || "").trim().toUpperCase();
        if (sg && sg !== reqShotGroup && b.sceneImageHash) existingHashes.push(b.sceneImageHash);
      }

      const entries = Array.from(groupMap.entries());
      const resultByGroup = new Map();
      const inlineImages = {};
      let usedModel = "";
      let usedBadge = "";
      let skipGeminiForBatch = !keys.GEMINI_API_KEY;
      const errors = [];

      for (let i = 0; i < entries.length; i += 1) {
        const [sg, info] = entries[i];
        const uniqueSeed = Math.floor(Math.random() * 99999999) + info.shotIndex + i * 101;
        try {
          const out = await callMultiImageGen(info.prompt, info.refs, {
            width: 768,
            height: 1344,
            aspectRatio: "9:16",
            seed: uniqueSeed,
            skipGemini: skipGeminiForBatch,
            prevHashes: existingHashes,
          });
          usedModel = out.model;
          usedBadge = out.badge || "Pollinations";
          if (!out.model.includes("Gemini") && !out.model.includes("Imagen")) {
            skipGeminiForBatch = true;
          }
          if (out.imageHash) existingHashes.push(out.imageHash);
          const ext = out.mime.includes("webp") ? "webp" : out.mime.includes("jpeg") ? "jpg" : "png";
          const url = await uploadMediaObject(
            `scenes/${ser.id}_ep${draft.episodeNumber || 1}_${sg}_${crypto.randomBytes(3).toString("hex")}.${ext}`,
            out.buf,
            out.mime
          );
          if (!hasR2Config()) inlineImages[url] = `data:${out.mime};base64,${out.buf.toString("base64")}`;
          resultByGroup.set(sg, {
            url,
            badge: usedBadge,
            promptUsed: info.prompt,
            imageHash: out.imageHash || "",
            presentCastIds: info.presentCastIds,
          });
          if (i < entries.length - 1) await new Promise((r) => setTimeout(r, 350));
        } catch (imgErr) {
          const msg = String(imgErr?.message || "Image generation failed");
          LAST_MODEL_FALLBACKS.push(`${sg}:${msg}`);
          errors.push(`${sg}: ${msg}`);
          // Mark ONLY beats in this failed shot group with sceneError — NEVER overwrite sceneAssetUrl!
          for (const b of beats) {
            if (String(b.shotGroupId || "").trim().toUpperCase() === sg) {
              b.sceneError = msg.slice(0, 180);
              b.scenePromptUsed = info.prompt;
            }
          }
        }
      }

      if (resultByGroup.size === 0 && entries.length > 0) {
        v.vaultRevision = Number(v.vaultRevision || 1) + 1;
        await persistVault(v);
        return sendError(
          res,
          502,
          "IMAGE_GENERATION_FAILED",
          errors[0] || "Could not generate real scene images right now. Retry or add free CF_API_TOKEN / HF_TOKEN in Settings.",
          { shotGroupId: reqShotGroup || entries[0]?.[0], sceneError: errors[0] || "" }
        );
      }

      // STRICT GUARD: ONLY update beats whose shotGroupId explicitly succeeded in this request!
      for (let i = 0; i < beats.length; i += 1) {
        const sg = String(beats[i].shotGroupId || "").trim().toUpperCase();
        if (reqShotGroup && sg !== reqShotGroup) continue;
        const shotRes = resultByGroup.get(sg);
        if (shotRes) {
          beats[i].sceneAssetUrl = shotRes.url;
          beats[i].sceneProviderBadge = shotRes.badge;
          beats[i].scenePromptUsed = shotRes.promptUsed;
          beats[i].sceneImageHash = shotRes.imageHash;
          beats[i].sceneError = "";
          if (shotRes.presentCastIds?.length && (!beats[i].presentCastIds || beats[i].presentCastIds.length === 0)) {
            beats[i].presentCastIds = shotRes.presentCastIds;
          }
        }
      }
      draft.manifest = compileManifestFromBeats(draft.episodeId, draft.title, beats, ser.cast || {}, draft.manifest);
      draft.version = Number(draft.version || 1) + 1;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);

      const singleRes = reqShotGroup ? resultByGroup.get(reqShotGroup) : Array.from(resultByGroup.values())[0];
      return sendJson(res, 200, {
        ok: true,
        vault: await loadVault(seriesId),
        generatedCount: resultByGroup.size,
        shotGroups: entries.length,
        shotGroupId: reqShotGroup || undefined,
        sceneAssetUrl: singleRes?.url,
        sceneProviderBadge: singleRes?.badge || usedBadge,
        scenePromptUsed: singleRes?.promptUsed,
        sceneImageHash: singleRes?.imageHash,
        partialErrors: errors.length > 0 ? errors : undefined,
        inlineImages: Object.keys(inlineImages).length > 0 ? inlineImages : undefined,
        provider: usedModel,
      });
    }

    // ── OPTIONAL I2V MOTION ANIMATION (FAL_KEY) ──
    const animBeatMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/beats\/([^/]+)\/animate$/);
    if (method === "POST" && animBeatMatch) {
      const accountId = decodeURIComponent(animBeatMatch[1]);
      const seriesId = decodeURIComponent(animBeatMatch[2]);
      const beatId = decodeURIComponent(animBeatMatch[3]);
      const body = await readJsonBody(req).catch(() => ({}));
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser || !ser.activeDraft) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      const beat = (ser.activeDraft.beats || []).find((b) => b.id === beatId);
      if (!beat) return sendError(res, 404, "NOT_FOUND", `Beat not found: ${beatId}`);
      const srcImg = body.imageUrl || beat.sceneAssetUrl || "";
      if (!srcImg) return sendError(res, 400, "NO_SCENE_IMAGE", "Generate the scene image first before animating it to video.");
      try {
        const resVid = await generateI2VClip({
          imageUrlOrDataUri: srcImg,
          motionPrompt: body.motionPrompt || beat.sceneDirective || beat.narration,
          keys,
        });
        beat.clipVideoUrl = resVid.videoUrl;
        beat.visualMode = "video_clip";
        ser.activeDraft.manifest = compileManifestFromBeats(ser.activeDraft.episodeId, ser.activeDraft.title, ser.activeDraft.beats, ser.cast || {}, ser.activeDraft.manifest);
        ser.activeDraft.version = Number(ser.activeDraft.version || 1) + 1;
        v.vaultRevision = Number(v.vaultRevision || 1) + 1;
        await persistVault(v);
        return sendJson(res, 200, { ok: true, vault: await loadVault(seriesId), videoUrl: resVid.videoUrl, provider: resVid.provider });
      } catch (vidErr) {
        return sendError(res, vidErr?.code === "I2V_KEY_MISSING" ? 400 : 502, vidErr?.code || "I2V_FAILED", vidErr?.message || "Video animation failed");
      }
    }

    // ── ICONOGRAPHY-AWARE CHARACTER CUSTOMIZER & IMAGE-EDIT REFINEMENT ──
    if (method === "POST" && pathname === "/cast/customize") {
      const body = await readJsonBody(req).catch(() => ({}));
      const accountId = String(body.accountId || "");
      const seriesId = String(body.seriesId || "");
      const castId = String(body.castId || "");
      const action = String(body.action || "save");
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);
      ser.cast = ser.cast || {};
      const prev = ser.cast[castId] || { id: castId, name: body.patch?.name || castId };
      const patch = body.patch && typeof body.patch === "object" ? body.patch : {};
      const nextChar = {
        ...prev,
        ...patch,
        id: castId || prev.id,
        iconicMarkers: Array.isArray(patch.iconicMarkers) ? patch.iconicMarkers.slice(0, 10) : prev.iconicMarkers || [],
        lockedReference: patch.lockedReference !== undefined ? Boolean(patch.lockedReference) : Boolean(prev.lockedReference),
      };
      nextChar.baseAppearance =
        [
          nextChar.physicalTraits || "",
          nextChar.signatureAttire ? `wearing ${nextChar.signatureAttire}` : "",
          nextChar.iconicMarkers?.length ? `iconic markers: ${nextChar.iconicMarkers.join(", ")}` : "",
        ]
          .filter(Boolean)
          .join("; ") || nextChar.baseAppearance || "";

      if (body.artDirection !== undefined) {
        ser.worldStyleBible = {
          ...(ser.worldStyleBible || {}),
          artDirection: String(body.artDirection || "").slice(0, 320),
        };
      }

      let inlineImage = null;
      let usedModel = "";
      if (action === "regenerate" || action === "refine") {
        const artDir = ser.worldStyleBible?.artDirection || VISUAL_STYLE_DESCRIPTORS[ser.visualStyle || "auto"] || ser.genreTone || "Stylized illustration";
        const neg = (ser.worldStyleBible?.negativeRules || []).join(", ");
        const tweak = String(body.tweakInstruction || "").trim();
        const promptText = action === "refine" && (body.referenceDataUrl || tweak)
          ? `Edit and refine this character reference portrait keeping exact identity. Style: ${artDir}. Refinement: ${tweak || "Improve framing and visual polish"}. Character details: ${formatCastVisualAnchor(nextChar)}. Clean vertical portrait, zero text or labels.${neg ? ` Avoid: ${neg}.` : ""}`
          : `Vertical character reference sheet portrait, centered hero framing, story-authentic atmosphere behind, ZERO text or typography. Art Direction: ${artDir}. ${formatCastVisualAnchor(nextChar)}.${tweak ? ` Extra direction: ${tweak}.` : ""}${neg ? ` Avoid: ${neg}.` : ""}`;
        const out = await callMultiImageGen(promptText, action === "refine" ? body.referenceDataUrl || "" : "", {
          width: 768,
          height: 1024,
          aspectRatio: "3:4",
          seed: Number(nextChar.regenCount || 0) + Math.floor(Math.random() * 900) + 1,
        });
        usedModel = out.model;
        const ext = out.mime.includes("jpeg") ? "jpg" : "png";
        const url = await uploadMediaObject(`cast/${ser.id}_${castId}_${crypto.randomBytes(2).toString("hex")}.${ext}`, out.buf, out.mime);
        nextChar.referenceImageUrl = url;
        if (!hasR2Config()) {
          inlineImage = `data:${out.mime};base64,${out.buf.toString("base64")}`;
        }
      }

      ser.cast[nextChar.id] = nextChar;
      if (ser.activeDraft?.manifest) {
        ser.activeDraft.manifest.cast = ser.cast;
        ser.activeDraft.manifest.worldStyleBible = ser.worldStyleBible || undefined;
      }
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      return sendJson(res, 200, {
        ok: true,
        vault: await loadVault(seriesId),
        character: nextChar,
        inlineImage,
        provider: usedModel || undefined,
      });
    }

    // ── SHOT-GROUPED AI SCENE KEYFRAME GENERATION (Gemini Image -> R2 / mediaStore) ──
    const genVisualsMatch = pathname.match(/^\/accounts\/([^/]+)\/series\/([^/]+)\/generate-visuals$/);
    if (method === "POST" && genVisualsMatch) {
      const accountId = decodeURIComponent(genVisualsMatch[1]);
      const seriesId = decodeURIComponent(genVisualsMatch[2]);
      const body = await readJsonBody(req).catch(() => ({}));
      if (!keys.GEMINI_API_KEY) {
        return sendError(res, 400, "GEMINI_KEY_MISSING", "Add your Gemini API key in API Keys to generate 9:16 keyframe art.");
      }
      const v = await loadVault(seriesId);
      const { ser } = await ensureSeriesFromContext(v, accountId, seriesId, body.seriesContext);
      if (!ser || !ser.activeDraft) return sendError(res, 404, "NOT_FOUND", `Series not found: ${seriesId}`);

      const draft = ser.activeDraft;
      const beats = draft.beats || [];
      const bible = ser.worldStyleBible || draft.worldStyleBible || {};
      const artDirection = bible.artDirection || ser.genreTone || "Cinematic stylized 2D vertical graphic art";
      const worldFallback = bible.environmentArchetype || "";
      const negativeLine = Array.isArray(bible.negativeRules) && bible.negativeRules.length > 0
        ? ` NEVER INCLUDE: ${bible.negativeRules.join(", ")}.`
        : "";

      // Track cumulative cast visual traits across beats and collect unique shotGroups needing generated_scene art
      const liveTraits = new Map();
      for (const [cid, c] of Object.entries(ser.cast || {})) {
        liveTraits.set(cid, new Set(Array.isArray(c.activeVisualTraits) ? c.activeVisualTraits : []));
      }
      const groupPrompts = new Map();
      for (let i = 0; i < beats.length; i += 1) {
        const b = beats[i];
        for (const mut of b.castMutations || []) {
          const set = liveTraits.get(mut.castId) || new Set();
          for (const t of mut.addTraits || []) set.add(t);
          for (const t of mut.removeTraits || []) set.delete(t);
          liveTraits.set(mut.castId, set);
        }
        const mode = b.visualMode || "ai_scene";
        if (mode !== "ai_scene" && mode !== "generated_scene") continue;
        const sg = b.shotGroupId || `sg_${i + 1}`;
        if (!groupPrompts.has(sg)) {
          const castDescs = (b.presentCastIds || [])
            .map((cid) => formatCastVisualAnchor(ser.cast?.[cid], Array.from(liveTraits.get(cid) || [])))
            .filter(Boolean)
            .join("; ");
          const backdropText = b.worldBackdrop || worldFallback;
          groupPrompts.set(sg, {
            prompt: `Vertical 9:16 keyframe art, ZERO embedded text or watermarks. Art Direction: ${artDirection}. World & Setting: ${backdropText || "story-authentic environment"}. Beat Action & Framing: ${b.scenePrompt || b.narration}. Characters (keep exact iconography): ${castDescs || "focused framing"}. Lighting/Mood: ${b.moodGrade || "noir_cyan"}.${negativeLine}`,
            existingUrl: b.sceneAssetUrl || "",
          });
        }
      }

      const entries = Array.from(groupPrompts.entries());
      const urlByGroup = new Map();
      const inlineImages = {};
      let generatedCount = 0;
      let usedModel = GEMINI_IMAGE_MODELS[0];
      const partialErrors = [];

      // Step B: Auto-generate unlocked character reference sheets first (respects lockedReference)
      const castEntries = Object.entries(ser.cast || {}).slice(0, 3);
      for (const [cid, c] of castEntries) {
        const shouldGenChar = (!c.referenceImageUrl && !c.lockedReference) || (body.forceRegenerate && !c.lockedReference);
        if (shouldGenChar && (c.physicalTraits || c.signatureAttire || c.baseAppearance || c.name)) {
          try {
            const pPrompt = `Vertical stylized character reference portrait, clean story-authentic atmosphere behind, ZERO text or labels. Art Direction: ${artDirection}. ${formatCastVisualAnchor(c)}.${negativeLine}`;
            const pOut = await callMultiImageGen(pPrompt, [], { width: 768, height: 1024, aspectRatio: "3:4", seed: Date.now() % 100000 });
            usedModel = pOut.model;
            const ext = pOut.mime.includes("jpeg") ? "jpg" : "png";
            const url = await uploadMediaObject(`cast/${ser.id}_${cid}_${crypto.randomBytes(2).toString("hex")}.${ext}`, pOut.buf, pOut.mime);
            c.referenceImageUrl = url;
            if (!hasR2Config()) inlineImages[url] = `data:${pOut.mime};base64,${pOut.buf.toString("base64")}`;
            generatedCount += 1;
          } catch (e) {
            partialErrors.push(`cast_${cid}:${e?.message || "err"}`);
          }
        }
      }

      for (let i = 0; i < entries.length; i += 3) {
        const chunk = entries.slice(i, i + 3);
        const results = await Promise.allSettled(
          chunk.map(async ([sg, info]) => {
            if (info.existingUrl && !body.forceRegenerate) return [sg, info.existingUrl];
            const out = await callMultiImageGen(info.prompt, [], { width: 576, height: 1024, aspectRatio: "9:16", seed: Date.now() % 100000 });
            usedModel = out.model;
            const ext = out.mime.includes("jpeg") ? "jpg" : "png";
            const url = await uploadMediaObject(`scenes/${ser.id}_${draft.episodeNumber || 1}_${sg}_${crypto.randomBytes(2).toString("hex")}.${ext}`, out.buf, out.mime);
            if (!hasR2Config()) inlineImages[url] = `data:${out.mime};base64,${out.buf.toString("base64")}`;
            generatedCount += 1;
            return [sg, url];
          })
        );
        for (let rIdx = 0; rIdx < results.length; rIdx += 1) {
          const r = results[rIdx];
          if (r.status === "fulfilled") {
            const [sg, url] = r.value;
            urlByGroup.set(sg, url);
          } else {
            partialErrors.push(`${chunk[rIdx][0]}:${r.reason?.message || "err"}`);
          }
        }
      }

      for (let i = 0; i < beats.length; i += 1) {
        const b = beats[i];
        const sg = b.shotGroupId || `sg_${i + 1}`;
        if (urlByGroup.has(sg)) {
          b.sceneAssetUrl = urlByGroup.get(sg);
        }
      }
      draft.manifest = compileManifestFromBeats(draft.episodeId, draft.title, beats, ser.cast || {}, draft.manifest);
      draft.version = Number(draft.version || 1) + 1;
      v.vaultRevision = Number(v.vaultRevision || 1) + 1;
      await persistVault(v);
      if (generatedCount === 0 && entries.length > 0 && partialErrors.length > 0) {
        return sendError(
          res,
          502,
          "IMAGE_GENERATION_UNAVAILABLE",
          `Could not generate scene images (${partialErrors[0]}). Live animated 2D character puppets remain active in Storyboard.`
        );
      }
      return sendJson(res, 200, {
        vault: await loadVault(seriesId),
        generatedCount,
        shotGroups: entries.length,
        inlineImages: Object.keys(inlineImages).length > 0 ? inlineImages : undefined,
        partialErrors: partialErrors.length > 0 ? partialErrors : undefined,
        provider: usedModel,
      });
    }

    // ── LOCAL-ONLY HEAVY MEDIA ENDPOINTS (Honest structured guidance on Vercel Serverless) ──
    if (pathname.endsWith("/render") || pathname.includes("/tasks/recover/")) {
      return sendError(
        res,
        501,
        "SERVERLESS_RENDER_REQUIRES_LOCAL",
        "1080x1920 MP4 rendering & Whisper MP4 recovery require FFmpeg + Chromium. Run start_fern_studio.bat on your PC or connect a Remote Studio URL in API Keys -> Render Server."
      );
    }

    return sendError(res, 404, "ROUTE_NOT_FOUND", `Unknown API route: ${method} /api${pathname}`);
  } catch (err) {
    return sendError(res, 500, "INTERNAL_ERROR", err?.message || "Serverless API error");
  }
}
