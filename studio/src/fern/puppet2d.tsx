import React from "react";
import { noise2D } from "@remotion/noise";
import {
  FernAccessory,
  FernActorMode,
  FernCharacterDef,
  FernExpression,
  FernFraming,
  FernMood,
  FernPoseGesture,
} from "./types";

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = (hex || "#1e293b").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [30, 41, 59];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;

const mixHex = (a: string, b: string, t: number): string => {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t);
};

const MOOD_RIM: Record<FernMood, string> = {
  cold_cyan: "#38bdf8",
  crimson_alert: "#f87171",
  amber_street: "#fbbf24",
  noir_void: "#94a3b8",
};

export type NoirPuppet2DProps = {
  character: FernCharacterDef;
  expression?: FernExpression;
  mode?: FernActorMode;
  poseGesture?: FernPoseGesture;
  framing?: FernFraming | "mugshot";
  mood?: FernMood;
  frame?: number;
  isSpeaking?: boolean;
  speechAmp?: number;
  lookAt?: "camera" | "left" | "right" | "phone" | string;
  facing?: "left" | "right";
  accessoryOverride?: FernAccessory;
  blinkSeed?: number;
  width?: number | string;
  height?: number | string;
  svgRef?: React.Ref<SVGSVGElement>;
  style?: React.CSSProperties;
};

const LEGACY_GRAY_SKINS = new Set(["#d5dde8", "#d7dfeb", "#cbd5e1"]);

const resolveWarmSkin = (raw?: string): string => {
  const s = (raw || "").trim().toLowerCase();
  if (!s || LEGACY_GRAY_SKINS.has(s)) return "#e2b698";
  return raw as string;
};

export const NoirPuppet2D: React.FC<NoirPuppet2DProps> = ({
  character,
  expression = "neutral",
  mode = "stand",
  poseGesture = "relaxed",
  framing = "medium",
  mood = "cold_cyan",
  frame = 0,
  isSpeaking = false,
  speechAmp = 0,
  lookAt = "camera",
  facing = "right",
  accessoryOverride,
  blinkSeed = 17,
  width = "100%",
  height = "100%",
  svgRef,
  style,
}) => {
  const uid = React.useId().replace(/:/g, "");
  const ink = "#090b10";
  const strokeW = 3.8;

  const coat = character.coatColor || "#222b3a";
  const coatShadow = mixHex(coat, "#05070c", 0.42);
  const coatHighlight = mixHex(coat, "#e2e8f0", 0.16);
  const trousers = character.trouserColor || "#111621";
  const skin = resolveWarmSkin(character.skinTone);
  const skinShadow = mixHex(skin, "#5c2516", 0.25);
  const hairCol = mixHex(coat, "#090b10", 0.58);
  const accent = character.accentColor || "#38bdf8";
  const rimCol = character.accentColor || MOOD_RIM[mood] || "#38bdf8";

  const outfit = character.outfitStyle || "trench_coat";
  const lowerName = (character.name || "").toLowerCase();
  const defaultHair =
    character.id?.includes("mia") || lowerName.includes("mia") || lowerName.includes("claire") || lowerName.includes("sara") || lowerName.includes("elena")
      ? "bob_cut"
      : character.id?.includes("02") || character.id?.includes("marcus")
        ? "slick_back"
        : "messy_crop";
  const rawHair = character.hairStyle || defaultHair;
  const headgear = character.headgear || "none";
  const hair = headgear !== "none" && (rawHair === "messy_crop" || rawHair === "ponytail") ? "buzz" : rawHair;
  const faceStyle = character.faceStyle || "minimal_eyes";
  const eyewear = faceStyle === "visor_noir" ? "none" : character.eyewear || "none";
  const acc = accessoryOverride !== undefined ? accessoryOverride : character.accessory ?? "none";

  // Subtle deterministic acting kinetics & dynamic 3/4 depth offset
  const breath = Math.sin(frame * 0.08 + blinkSeed * 0.13);
  const chestDy = breath * 2.0;
  const talkPulse = isSpeaking ? Math.max(0.22, speechAmp || 0.5) : 0;
  const headShiftX = lookAt === "left" ? -3.5 : lookAt === "right" ? 3.5 : 2.5;
  const headLeanDeg =
    mode === "turn_head"
      ? 4.0
      : expression === "suspicious"
        ? -2.5
        : expression === "smirk"
          ? 2.0
          : isSpeaking
            ? Math.sin(frame * 0.22) * 1.4 * talkPulse
            : breath * 0.6;

  const jitterX =
    expression === "panicked" ? noise2D("pk_x", frame * 0.45, blinkSeed) * 2.5 : 0;
  const jitterY =
    expression === "panicked" ? noise2D("pk_y", blinkSeed, frame * 0.45) * 2.0 : 0;

  const shoulderTilt =
    poseGesture === "hand_on_chin"
      ? -1.8
      : poseGesture === "desk_lean"
        ? 2.2
        : mode === "inspect"
          ? -2.0
          : isSpeaking
            ? Math.sin(frame * 0.18) * 1.2 * talkPulse
            : 0;

  // Deterministic natural blink every ~104 frames
  const blinkCycle = Math.abs(frame + blinkSeed * 19) % 104;
  const isBlinking = blinkCycle >= 98 && blinkCycle <= 101;
  const sweatY = ((frame * 2.6 + blinkSeed * 7) % 52);

  // Audio-synced 4-state viseme shape (0=closed, 1=narrow, 2=open, 3=wide)
  const viseme = React.useMemo(() => {
    if (!isSpeaking || talkPulse <= 0.08) return 0;
    const osc = Math.abs(Math.sin(frame * 0.68 + blinkSeed * 0.7));
    const energy = Math.min(1, talkPulse * 0.65 + osc * 0.45);
    if (energy < 0.28) return 1;
    if (energy < 0.64) return 2;
    return 3;
  }, [isSpeaking, talkPulse, frame, blinkSeed]);

  // Eye dart offset
  let pupilDx = 0;
  let pupilDy = 0;
  if (lookAt === "left") pupilDx = -4.2;
  else if (lookAt === "right") pupilDx = 4.2;
  else if (lookAt === "phone") {
    pupilDx = 2.8;
    pupilDy = 3.5;
  } else if (expression === "guilty") {
    pupilDx = Math.sin(frame * 0.07) > 0 ? 4.0 : -3.5;
    pupilDy = 1.2;
  } else if (expression === "suspicious") {
    pupilDx = 2.4;
  }

  // Expression eye & brow geometry
  const eyeScaleY = isBlinking
    ? 0.08
    : expression === "shocked" || expression === "panicked"
      ? 1.25
      : expression === "suspicious" || expression === "smirk"
        ? 0.62
        : expression === "deadpan"
          ? 0.52
          : expression === "focused" || expression === "determined"
            ? 0.8
            : 1.0;

  const browL =
    expression === "angry" || expression === "determined"
      ? "M 250 182 Q 268 188 282 195"
      : expression === "suspicious"
        ? "M 248 189 Q 266 191 282 194"
        : expression === "shocked" || expression === "panicked"
          ? "M 248 175 Q 266 162 283 174"
          : expression === "guilty"
            ? "M 248 189 Q 266 180 282 178"
            : expression === "smirk"
              ? "M 248 184 Q 266 178 282 184"
              : "M 249 184 Q 266 181 282 184";

  const browR =
    expression === "angry" || expression === "determined"
      ? "M 318 195 Q 332 188 350 182"
      : expression === "suspicious"
        ? "M 318 183 Q 334 173 352 180"
        : expression === "shocked" || expression === "panicked"
          ? "M 317 174 Q 334 162 352 175"
          : expression === "guilty"
            ? "M 318 178 Q 334 180 352 189"
            : expression === "smirk"
              ? "M 318 180 Q 336 172 352 179"
              : "M 318 184 Q 334 181 351 184";

  // Frame-accurate SVG viewBox per framing preset
  const viewBox =
    framing === "closeup"
      ? "105 55 390 445"
      : framing === "mugshot"
        ? "125 65 350 350"
        : framing === "two_shot"
          ? "30 50 540 735"
          : framing === "over_shoulder"
            ? "55 52 490 695"
            : "35 45 530 740";

  const hScale = Math.max(0.92, Math.min(1.08, character.heightScale ?? 1.0));
  const flipTransform = facing === "left" ? `translate(600, 0) scale(-1, 1)` : undefined;

  return (
    <svg
      ref={svgRef}
      viewBox={viewBox}
      width={width}
      height={height}
      preserveAspectRatio="xMidYMax meet"
      style={{ overflow: "visible", ...style }}
    >
      <defs>
        <filter id={`glow_${uid}`} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <linearGradient id={`torch_${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`phoneLight_${uid}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`torsoClip_${uid}`}>
          <path d="M 184 360 C 174 445, 166 560, 168 655 L 432 655 C 434 560, 426 445, 416 360 C 378 336, 222 336, 184 360 Z" />
        </clipPath>
      </defs>

      <g transform={flipTransform}>
        <g transform={`translate(300, 780) scale(${hScale}) translate(-300, -780)`}>
          {/* BACK HAIR (ponytail / long bob back) */}
          {hair === "ponytail" && (
            <path
              d="M 272 175 C 228 190, 210 250, 218 312 C 234 298, 250 264, 260 222 Z"
              fill={hairCol}
              stroke={ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
          )}
          {hair === "bob_cut" && (
            <path
              d="M 225 180 C 206 238, 212 315, 232 346 L 368 346 C 388 315, 394 238, 375 180 Z"
              fill={hairCol}
              stroke={ink}
              strokeWidth={strokeW}
            />
          )}

          {/* REAR HOODIE / TRENCH BACK COLLAR DEPTH */}
          {outfit === "hoodie" && headgear !== "hood" && (
            <path
              d="M 218 338 C 206 292, 235 276, 300 280 C 365 276, 394 292, 382 338 Z"
              fill={coatShadow}
              stroke={ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
          )}

          {/* TROUSERS / LOWER WAIST SILHOUETTE */}
          <g transform={`translate(0, ${chestDy * 0.25})`}>
            <path
              d="M 206 615 L 198 790 L 288 790 L 298 672 L 312 790 L 402 790 L 394 615 Z"
              fill={trousers}
              stroke={ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
            <path d="M 298 672 L 298 790" stroke={ink} strokeWidth={strokeW} />
          </g>

          {/* BACK ARM (LEFT) + OPTIONAL HELD BRIEFCASE */}
          <g transform={`translate(0, ${chestDy * 0.7}) rotate(${shoulderTilt}, 190, 378)`}>
            <path
              d="M 190 364 C 154 388, 140 468, 146 565 C 148 590, 178 592, 184 568 C 188 492, 198 430, 214 394 Z"
              fill={coatShadow}
              stroke={ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />
            {/* Back rim light */}
            <path
              d="M 186 368 C 156 394, 144 466, 148 552"
              fill="none"
              stroke={rimCol}
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity={0.78}
            />
            {/* Back fist/hand */}
            <circle cx="164" cy="576" r="19" fill={skinShadow} stroke={ink} strokeWidth={strokeW} />
            {acc === "briefcase" && (
              <g transform="translate(88, 574) rotate(-6)">
                <path d="M 54 12 L 54 -4 Q 76 -12 96 -4 L 96 12" fill="none" stroke="#1e293b" strokeWidth="6" />
                <rect x="8" y="10" width="136" height="96" rx="10" fill="#2d1e15" stroke={ink} strokeWidth={strokeW} />
                <rect x="8" y="10" width="136" height="24" rx="6" fill="#412b1e" stroke={ink} strokeWidth={3} />
                <rect x="46" y="28" width="14" height="12" rx="2" fill="#f59e0b" stroke={ink} strokeWidth="2.5" />
                <rect x="92" y="28" width="14" height="12" rx="2" fill="#f59e0b" stroke={ink} strokeWidth="2.5" />
              </g>
            )}
          </g>

          {/* TORSO & OUTERWEAR */}
          <g transform={`translate(0, ${chestDy}) rotate(${shoulderTilt * 0.4}, 300, 560)`}>
            {/* Base Coat/Jacket Silhouette */}
            <path
              d={
                outfit === "trench_coat"
                  ? "M 182 360 C 166 440, 152 580, 146 675 L 454 675 C 448 580, 434 440, 418 360 C 378 334, 222 334, 182 360 Z"
                  : "M 182 360 C 170 432, 168 538, 174 630 L 426 630 C 432 538, 430 432, 418 360 C 378 334, 222 334, 182 360 Z"
              }
              fill={coat}
              stroke={ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />

            {/* Directional Cel Shadow Plane on Left Side of Torso */}
            <path
              d="M 182 360 C 168 440, 158 560, 156 670 L 252 670 C 248 545, 250 430, 260 342 C 228 342, 200 348, 182 360 Z"
              fill={coatShadow}
              opacity={0.72}
              clipPath={`url(#torsoClip_${uid})`}
            />

            {/* Rim-Light Edge Highlight */}
            <path
              d="M 182 362 C 166 436, 156 540, 150 645"
              fill="none"
              stroke={rimCol}
              strokeWidth="4"
              strokeLinecap="round"
              opacity={0.82}
            />

            {/* Outfit-Specific Details */}
            {outfit === "trench_coat" && (
              <g>
                {/* Crisp upturned collar */}
                <path
                  d="M 232 336 L 210 292 L 266 312 L 288 352 Z"
                  fill={coatShadow}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <path
                  d="M 368 336 L 390 292 L 334 312 L 312 352 Z"
                  fill={coatHighlight}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                {/* V Shirt/Undershirt */}
                <polygon points="274,338 326,338 300,418" fill="#111622" stroke={ink} strokeWidth={3.5} />
                {/* Overlapping coat lapels & buttons */}
                <path d="M 274 342 L 242 420 L 288 450 L 302 418 Z" fill={coatHighlight} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <path d="M 326 342 L 358 420 L 312 450 L 298 418 Z" fill={coat} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <line x1="306" y1="448" x2="306" y2="670" stroke={ink} strokeWidth={3.5} />
                {/* Waist belt + buckle */}
                <rect x="164" y="534" width="272" height="28" rx="4" fill={coatShadow} stroke={ink} strokeWidth={strokeW} />
                <rect x="284" y="531" width="32" height="34" rx="4" fill="#94a3b8" stroke={ink} strokeWidth={3.5} />
                <rect x="292" y="539" width="16" height="18" fill={coatShadow} />
              </g>
            )}

            {outfit === "hoodie" && (
              <g>
                <path
                  d="M 244 336 C 254 368, 346 368, 356 336"
                  fill="none"
                  stroke={ink}
                  strokeWidth={strokeW}
                />
                <line x1="278" y1="358" x2="274" y2="448" stroke="#e2e8f0" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="324" y1="358" x2="328" y2="442" stroke="#e2e8f0" strokeWidth="5.5" strokeLinecap="round" />
                <circle cx="274" cy="450" r="4" fill="#64748b" stroke={ink} strokeWidth="2" />
                <circle cx="328" cy="444" r="4" fill="#64748b" stroke={ink} strokeWidth="2" />
                <path d="M 222 522 L 378 522 L 392 612 L 208 612 Z" fill={coatShadow} opacity={0.55} stroke={ink} strokeWidth={3.5} strokeLinejoin="round" />
              </g>
            )}

            {outfit === "blazer_tie" && (
              <g>
                <polygon points="266,336 334,336 300,468" fill="#f1f5f9" stroke={ink} strokeWidth={strokeW} />
                <polygon points="292,340 308,340 314,458 300,482 286,458" fill={accent} stroke={ink} strokeWidth={3} />
                <path d="M 264 338 L 242 414 L 270 434 L 298 470" fill={coatHighlight} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <path d="M 336 338 L 358 414 L 330 434 L 302 470" fill={coatHighlight} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <line x1="300" y1="470" x2="300" y2="626" stroke={ink} strokeWidth={3.5} />
              </g>
            )}

            {outfit === "utility_vest" && (
              <g>
                <path d="M 226 342 L 226 620 L 374 620 L 374 342 Z" fill={coatShadow} stroke={ink} strokeWidth={strokeW} />
                <rect x="236" y="420" width="52" height="58" rx="6" fill={coatHighlight} stroke={ink} strokeWidth={3.2} />
                <rect x="312" y="420" width="52" height="58" rx="6" fill={coatHighlight} stroke={ink} strokeWidth={3.2} />
                <line x1="300" y1="342" x2="300" y2="620" stroke={ink} strokeWidth={3.5} />
              </g>
            )}

            {outfit === "puffer_jacket" && (
              <g>
                <rect x="242" y="314" width="116" height="44" rx="14" fill={coatHighlight} stroke={ink} strokeWidth={strokeW} />
                <path d="M 176 420 Q 300 438 424 420" fill="none" stroke={ink} strokeWidth={3.5} />
                <path d="M 172 496 Q 300 516 428 496" fill="none" stroke={ink} strokeWidth={3.5} />
                <path d="M 174 570 Q 300 590 426 570" fill="none" stroke={ink} strokeWidth={3.5} />
                <line x1="300" y1="336" x2="300" y2="628" stroke="#94a3b8" strokeWidth={4} />
              </g>
            )}

            {/* Chest Badge if accessory === "badge" */}
            {acc === "badge" && (
              <g transform="translate(332, 412)">
                <polygon
                  points="18,0 34,8 30,28 18,36 6,28 2,8"
                  fill="#fbbf24"
                  stroke={ink}
                  strokeWidth={3}
                />
                <circle cx="18" cy="17" r="6" fill="#fef08a" />
              </g>
            )}
          </g>

          {/* NECK */}
          <path
            d="M 272 280 L 272 346 Q 300 364 328 346 L 328 280 Z"
            fill={skinShadow}
            stroke={ink}
            strokeWidth={strokeW}
          />

          {/* FOREGROUND ARM (RIGHT) & DYNAMIC GESTURES / HELD PROPS */}
          <g transform={`translate(0, ${chestDy * 0.8})`}>
            {acc === "phone_glow" ? (
              <g transform={`translate(0, ${isSpeaking ? Math.sin(frame * 0.16) * 4 : 0})`}>
                <path
                  d="M 412 366 C 446 408, 444 486, 390 502 L 352 464 C 382 448, 392 414, 386 384 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <circle cx="352" cy="466" r="17" fill={skin} stroke={ink} strokeWidth={strokeW} />
                {/* Glowing Smartphone */}
                <g transform="translate(322, 404) rotate(-14)">
                  <rect x="0" y="0" width="46" height="82" rx="8" fill="#0f172a" stroke={ink} strokeWidth={strokeW} />
                  <rect x="5" y="6" width="36" height="68" rx="4" fill={accent} filter={`url(#glow_${uid})`} />
                  <polygon points="-24,-66 76,-66 42,6 4,6" fill={`url(#phoneLight_${uid})`} />
                </g>
              </g>
            ) : acc === "flashlight" ? (
              <g transform={`translate(0, ${mode === "inspect" ? -12 : 0})`}>
                <path
                  d="M 412 366 C 452 408, 456 474, 424 514 L 392 486 C 414 458, 408 422, 388 388 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <circle cx="408" cy="500" r="17" fill={skin} stroke={ink} strokeWidth={strokeW} />
                <g transform="translate(410, 488) rotate(-16)">
                  <polygon points="56,-6 380,-110 380,120 56,16" fill={`url(#torch_${uid})`} />
                  <rect x="-12" y="-7" width="66" height="18" rx="4" fill="#334155" stroke={ink} strokeWidth={strokeW} />
                  <rect x="48" y="-11" width="14" height="26" rx="3" fill="#64748b" stroke={ink} strokeWidth={3} />
                  <rect x="60" y="-8" width="6" height="20" fill="#e0f2fe" />
                </g>
              </g>
            ) : acc === "folder" ? (
              <g>
                <g transform="translate(274, 444) rotate(8)">
                  <rect x="0" y="0" width="114" height="88" rx="4" fill="#d97706" stroke={ink} strokeWidth={strokeW} />
                  <rect x="8" y="-10" width="44" height="14" rx="3" fill="#b45309" stroke={ink} strokeWidth={3} />
                  <rect x="22" y="24" width="64" height="18" rx="2" fill="#f8fafc" opacity={0.85} />
                  <line x1="28" y1="33" x2="78" y2="33" stroke="#dc2626" strokeWidth="4" />
                </g>
                <path
                  d="M 412 366 C 446 410, 444 484, 392 508 L 372 478 C 402 458, 402 422, 388 388 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <circle cx="380" cy="492" r="17" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            ) : acc === "cash_stack" ? (
              <g>
                <path
                  d="M 412 366 C 446 408, 444 482, 398 504 L 368 476 C 396 456, 398 422, 388 388 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <g transform="translate(324, 434) rotate(-18)">
                  <rect x="0" y="10" width="76" height="38" rx="4" fill="#15803d" stroke={ink} strokeWidth={3.5} />
                  <rect x="6" y="4" width="76" height="38" rx="4" fill="#22c55e" stroke={ink} strokeWidth={3.5} />
                  <rect x="34" y="4" width="16" height="38" fill="#fef08a" stroke={ink} strokeWidth="2.5" />
                </g>
                <circle cx="380" cy="488" r="17" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            ) : acc === "keycard" ? (
              <g>
                <path
                  d="M 412 366 C 448 412, 444 482, 402 500 L 372 472 C 402 454, 400 420, 388 388 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <g transform="translate(342, 424) rotate(-14)">
                  <rect x="0" y="0" width="58" height="38" rx="5" fill="#f8fafc" stroke={ink} strokeWidth={3.5} />
                  <rect x="0" y="8" width="58" height="9" fill="#0f172a" />
                  <rect x="8" y="23" width="16" height="8" rx="2" fill={accent} filter={`url(#glow_${uid})`} />
                </g>
                <circle cx="382" cy="482" r="17" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            ) : poseGesture === "arms_crossed" ? (
              <g>
                <path d="M 184 378 C 166 420, 170 472, 214 484 L 368 476 C 392 474, 398 446, 372 440 L 222 446 Z" fill={coatShadow} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <path d="M 414 372 C 436 420, 428 478, 380 486 L 236 474 C 212 472, 212 442, 240 440 L 376 446 Z" fill={coat} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <ellipse cx="228" cy="458" rx="16" ry="12" fill={skin} stroke={ink} strokeWidth="3.2" />
              </g>
            ) : poseGesture === "hand_on_chin" ? (
              <g>
                <path d="M 414 366 C 450 402, 444 456, 402 464 L 336 336 L 352 316 L 392 414 C 402 406, 400 384, 388 370 Z" fill={coat} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <ellipse cx="326" cy="306" rx="15" ry="13" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            ) : poseGesture === "pointing" ? (
              <g>
                <path d="M 414 366 C 452 396, 466 444, 446 470 L 396 446 C 414 432, 412 404, 390 386 Z" fill={coat} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <path d="M 442 452 L 494 438 C 504 436, 506 448, 496 452 L 444 468 Z" fill={skin} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
              </g>
            ) : poseGesture === "hands_raised_shock" ? (
              <g>
                <path d="M 184 374 C 142 368, 128 318, 148 280 L 180 294 C 170 322, 180 344, 200 356 Z" fill={coatShadow} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <ellipse cx="164" cy="272" rx="15" ry="19" fill={skinShadow} stroke={ink} strokeWidth={strokeW} />
                <path d="M 416 374 C 458 368, 472 318, 452 280 L 420 294 C 430 322, 420 344, 400 356 Z" fill={coat} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <ellipse cx="436" cy="272" rx="15" ry="19" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            ) : poseGesture === "desk_lean" ? (
              <g>
                <path d="M 412 368 C 446 410, 446 490, 424 550 L 388 542 C 406 492, 406 432, 386 392 Z" fill={coat} stroke={ink} strokeWidth={strokeW} strokeLinejoin="round" />
                <ellipse cx="404" cy="558" rx="20" ry="13" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            ) : (
              <g>
                <path
                  d="M 412 366 C 444 396, 452 472, 440 558 C 436 582, 410 582, 406 558 C 412 492, 406 432, 388 394 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <ellipse cx="424" cy="568" rx="16" ry="18" fill={skin} stroke={ink} strokeWidth={strokeW} />
              </g>
            )}
          </g>

          {/* HEAD, FACE & MODERN STYLIZED ACTING */}
          <g transform={`translate(${headShiftX + jitterX}, ${chestDy * 0.9 + jitterY}) rotate(${headLeanDeg}, 300, 290)`}>
            {/* Tucked Graphic-Novel Ears */}
            <path d="M 238 214 C 226 212, 226 238, 240 238 Z" fill={skinShadow} stroke={ink} strokeWidth={strokeW} />
            <path d="M 362 214 C 374 212, 374 238, 360 238 Z" fill={skin} stroke={ink} strokeWidth={strokeW} />

            {/* Sleek Graphic-Novel Jaw Taper & Cranium */}
            <path
              d="M 236 188 C 236 116, 364 116, 364 188 L 358 242 C 352 276, 326 298, 300 300 C 274 298, 248 276, 242 242 Z"
              fill={skin}
              stroke={ink}
              strokeWidth={strokeW}
              strokeLinejoin="round"
            />

            {/* Warm Directional Cel Cheek/Jaw Shadow */}
            <path
              d="M 238 188 C 238 144, 268 130, 292 128 C 258 148, 256 236, 276 286 C 256 276, 244 256, 242 240 Z"
              fill={skinShadow}
              opacity={0.78}
            />

            {/* Rim light along left skull edge */}
            <path
              d="M 240 184 C 243 142, 268 128, 296 127"
              fill="none"
              stroke={rimCol}
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity={0.78}
            />

            {/* Phone Screen Glow on Lower Face ONLY when holding phone */}
            {acc === "phone_glow" && (
              <path
                d="M 248 250 Q 300 298 354 250 Q 328 292 300 296 Q 272 292 248 250 Z"
                fill={accent}
                opacity={0.28}
              />
            )}

            {/* Minimalist Nose Shadow Line */}
            <path d="M 301 200 L 305 231 Q 299 235 293 232" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />

            {/* Facial Features: Sleek Dark Modern Stylized Eyes */}
            {faceStyle === "visor_noir" ? (
              <g>
                <path
                  d="M 236 194 L 364 194 L 358 224 Q 300 230 242 224 Z"
                  fill="#0b101b"
                  stroke={ink}
                  strokeWidth={strokeW}
                />
                <rect x="248" y="205" width="104" height="7.5" rx="3.7" fill={accent} filter={`url(#glow_${uid})`} />
              </g>
            ) : (
              <g>
                {[
                  { cx: 268, isLeft: true },
                  { cx: 332, isLeft: false },
                ].map(({ cx, isLeft }) => {
                  const intense = expression === "shocked" || expression === "panicked";
                  const lidded =
                    expression === "suspicious" ||
                    expression === "smirk" ||
                    expression === "deadpan" ||
                    expression === "angry" ||
                    expression === "determined";
                  return (
                    <g key={cx} transform={`translate(${cx}, 210)`}>
                      {isBlinking ? (
                        <path d="M -11 1 Q 0 5 11 1" fill="none" stroke={ink} strokeWidth="3.6" strokeLinecap="round" />
                      ) : (
                        <g>
                          {intense && (
                            <ellipse cx="0" cy="0" rx="11" ry="8.5" fill="#f8fafc" stroke={ink} strokeWidth="2.4" />
                          )}
                          {/* Sleek dark modern oval iris */}
                          <ellipse
                            cx={pupilDx * 0.45}
                            cy={pupilDy * 0.45}
                            rx={intense ? 6.6 : 7.8}
                            ry={intense ? 8.2 : lidded ? 7.6 : 9.4}
                            fill="#0c1018"
                          />
                          {/* Crisp white catchlight */}
                          <circle cx={pupilDx * 0.45 - 2.3} cy={pupilDy * 0.45 - 3.0} r="2.3" fill="#ffffff" />
                          {/* Angled upper eyelid shadow for sharp mood acting */}
                          {lidded && (
                            <path
                              d={
                                expression === "angry" || expression === "determined"
                                  ? isLeft
                                    ? "M -12 -10 L 12 -3 L 12 -12 L -12 -12 Z"
                                    : "M -12 -3 L 12 -10 L 12 -12 L -12 -12 Z"
                                  : "M -12 -10 L 12 -10 L 12 -3 L -12 -3 Z"
                              }
                              fill={skinShadow}
                            />
                          )}
                          {/* Upper lash definition stroke */}
                          <path
                            d={
                              expression === "angry" || expression === "determined"
                                ? isLeft
                                  ? "M -10 -7 L 10 -1"
                                  : "M -10 -1 L 10 -7"
                                : "M -10 -6 Q 0 -10 10 -6"
                            }
                            fill="none"
                            stroke={ink}
                            strokeWidth="3.0"
                            strokeLinecap="round"
                          />
                        </g>
                      )}
                    </g>
                  );
                })}
                {/* Expressive Brows */}
                <path d={browL} fill="none" stroke={ink} strokeWidth="4.8" strokeLinecap="round" />
                <path d={browR} fill="none" stroke={ink} strokeWidth="4.8" strokeLinecap="round" />
                {expression === "shocked" || expression === "panicked" ? (
                  <path d="M 295 184 L 295 191 M 305 184 L 305 191" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
                ) : null}
              </g>
            )}

            {/* Eyewear Overlays */}
            {eyewear === "wire_glasses" && (
              <g fill="rgba(226,232,240,0.08)" stroke="#94a3b8" strokeWidth="3.0">
                <rect x="244" y="194" width="46" height="32" rx="8" />
                <rect x="310" y="194" width="46" height="32" rx="8" />
                <line x1="290" y1="208" x2="310" y2="208" />
                <line x1="252" y1="200" x2="263" y2="218" stroke="rgba(255,255,255,0.45)" strokeWidth="2.0" />
              </g>
            )}
            {eyewear === "noir_shades" && (
              <g>
                <path d="M 240 194 L 292 198 L 286 226 L 244 222 Z" fill="#090b10" stroke="#475569" strokeWidth="2.4" />
                <path d="M 360 194 L 308 198 L 314 226 L 356 222 Z" fill="#090b10" stroke="#475569" strokeWidth="2.4" />
                <line x1="292" y1="201" x2="308" y2="201" stroke="#475569" strokeWidth="3.0" />
                <line x1="252" y1="200" x2="265" y2="218" stroke="rgba(255,255,255,0.48)" strokeWidth="2.8" />
                <line x1="322" y1="200" x2="335" y2="218" stroke="rgba(255,255,255,0.48)" strokeWidth="2.8" />
              </g>
            )}
            {eyewear === "tech_visor" && (
              <g>
                <rect x="238" y="196" width="124" height="22" rx="8" fill="rgba(15,23,42,0.86)" stroke={accent} strokeWidth="2.8" />
                <line x1="250" y1="207" x2="350" y2="207" stroke={accent} strokeWidth="3.2" opacity={0.85} />
              </g>
            )}

            {/* 4-State Crisp Modern Mouth Shapes */}
            <g transform="translate(300, 264)">
              {viseme === 0 && (
                expression === "smirk" ? (
                  <path d="M -12 2 Q 2 5 16 -4" fill="none" stroke={ink} strokeWidth="3.8" strokeLinecap="round" />
                ) : expression === "shocked" || expression === "panicked" ? (
                  <ellipse cx="0" cy="2" rx="7" ry="4.5" fill="#180c10" stroke={ink} strokeWidth="3.2" />
                ) : expression === "angry" || expression === "suspicious" ? (
                  <path d="M -13 3 Q 0 -2 13 3" fill="none" stroke={ink} strokeWidth="3.8" strokeLinecap="round" />
                ) : (
                  <path d="M -11 1 Q 0 2.5 11 1" fill="none" stroke={ink} strokeWidth="3.6" strokeLinecap="round" />
                )
              )}
              {viseme === 1 && (
                <rect x="-10" y="-1" width="20" height="4.8" rx="2.4" fill="#1f0d12" stroke={ink} strokeWidth="3.0" />
              )}
              {viseme === 2 && (
                <g>
                  <ellipse cx="0" cy="2" rx="10" ry="5.2" fill="#1f0d12" stroke={ink} strokeWidth="3.2" />
                  <path d="M -6 -1.5 L 6 -1.5 L 5 0.8 L -5 0.8 Z" fill="#e2e8f0" opacity={0.75} />
                </g>
              )}
              {viseme === 3 && (
                <g>
                  <ellipse cx="0" cy="2.5" rx="10.5" ry="6.8" fill="#1f0d12" stroke={ink} strokeWidth="3.4" />
                  <path d="M -7 -2 L 7 -2 L 6 0.6 L -6 0.6 Z" fill="#e2e8f0" opacity={0.8} />
                  <ellipse cx="0" cy="6" rx="5.5" ry="2.2" fill="#881337" />
                </g>
              )}
            </g>

            {/* Animated Sweat Drop on Panicked / Guilty */}
            {(expression === "panicked" || expression === "guilty") && (
              <path
                d={`M 358 ${168 + sweatY * 0.45} C 365 ${178 + sweatY * 0.45}, 366 ${186 + sweatY * 0.45}, 358 ${186 + sweatY * 0.45} C 350 ${186 + sweatY * 0.45}, 351 ${178 + sweatY * 0.45}, 358 ${168 + sweatY * 0.45} Z`}
                fill="#7dd3fc"
                stroke={ink}
                strokeWidth="2.5"
                opacity={expression === "panicked" ? 0.95 : 0.72}
              />
            )}

            {/* Front Hair Layers (suppressed above brim when wearing cap/beanie/hood/helmet) */}
            {hair === "slick_back" && headgear === "none" && (
              <g>
                <path
                  d="M 232 194 C 228 122, 286 98, 354 118 C 374 134, 372 180, 366 196 C 358 164, 334 146, 300 148 C 264 146, 242 164, 232 194 Z"
                  fill={hairCol}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
                <path d="M 266 126 Q 312 118 344 134" fill="none" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" opacity={0.65} />
              </g>
            )}
            {hair === "messy_crop" && headgear === "none" && (
              <path
                d="M 230 192 C 226 124, 286 98, 356 118 C 374 134, 372 174, 366 192 L 350 166 L 334 182 L 314 156 L 288 182 L 266 158 L 248 180 Z"
                fill={hairCol}
                stroke={ink}
                strokeWidth={strokeW}
                strokeLinejoin="round"
              />
            )}
            {hair === "bob_cut" && (
              <path
                d="M 230 200 C 226 118, 288 100, 352 118 C 374 134, 376 182, 368 202 C 354 156, 314 148, 282 168 C 254 152, 240 170, 230 200 Z"
                fill={hairCol}
                stroke={ink}
                strokeWidth={strokeW}
              />
            )}
            {hair === "ponytail" && headgear === "none" && (
              <path
                d="M 232 190 C 230 120, 300 104, 366 132 C 372 154, 370 176, 366 194 C 348 156, 300 144, 250 162 Z"
                fill={hairCol}
                stroke={ink}
                strokeWidth={strokeW}
              />
            )}
            {hair === "buzz" && headgear === "none" && (
              <path
                d="M 236 184 C 236 118, 364 118, 364 184 C 344 152, 256 152, 236 184 Z"
                fill={hairCol}
                stroke={ink}
                strokeWidth={strokeW}
              />
            )}

            {/* Headgear Overlays */}
            {headgear === "cap" && (
              <g>
                <path
                  d="M 230 176 C 232 106, 368 106, 370 176 Z"
                  fill={coat}
                  stroke={ink}
                  strokeWidth={strokeW}
                />
                <path
                  d="M 230 172 Q 312 162 406 180 Q 364 190 250 182 Z"
                  fill={coatShadow}
                  stroke={ink}
                  strokeWidth={strokeW}
                  strokeLinejoin="round"
                />
              </g>
            )}
            {headgear === "beanie" && (
              <g>
                <path
                  d="M 230 176 C 230 102, 370 102, 370 176 Z"
                  fill={coatShadow}
                  stroke={ink}
                  strokeWidth={strokeW}
                />
                <rect x="226" y="158" width="148" height="28" rx="10" fill={coatHighlight} stroke={ink} strokeWidth={strokeW} />
                <line x1="260" y1="160" x2="260" y2="184" stroke={ink} strokeWidth="2.8" />
                <line x1="300" y1="160" x2="300" y2="184" stroke={ink} strokeWidth="2.8" />
                <line x1="340" y1="160" x2="340" y2="184" stroke={ink} strokeWidth="2.8" />
              </g>
            )}
            {headgear === "hood" && (
              <path
                d="M 212 276 C 202 128, 256 96, 300 96 C 344 96, 398 128, 388 276 L 362 276 C 368 166, 342 134, 300 134 C 258 134, 232 166, 238 276 Z"
                fill={coat}
                stroke={ink}
                strokeWidth={strokeW}
                strokeLinejoin="round"
              />
            )}
            {headgear === "helmet" && (
              <g>
                <path
                  d="M 226 192 C 220 102, 380 102, 374 192 L 362 200 C 346 152, 254 152, 238 200 Z"
                  fill="#334155"
                  stroke={ink}
                  strokeWidth={strokeW}
                />
                <line x1="250" y1="140" x2="350" y2="140" stroke={rimCol} strokeWidth="4" strokeLinecap="round" />
              </g>
            )}
          </g>
        </g>
      </g>
    </svg>
  );
};
