import React from "react";
import { noise2D } from "@remotion/noise";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { inferCharacterVisuals, VisualTraitsResolved } from "./storyArt";
import { FernCharacterDef, FernEpisodeManifest, FernShotSpec } from "./types";

export type BeatActionMode = "walk" | "kneel" | "hand_raise" | "bow_aim" | "speak_gesture";
export type WorldEnvKind =
  | "sea_galilee"
  | "biblical_city"
  | "desert_sinai"
  | "vedic_kurukshetra"
  | "scifi_cosmos"
  | "noir_city";

export function inferBeatAction(shot: FernShotSpec, resolvedIdx: number): BeatActionMode {
  const txt = `${shot.sceneDirective || ""} ${shot.scenePrompt || ""} ${shot.worldBackdrop || ""}`.toLowerCase();
  if (/\bkneel|\bbow\b|\bdrops to|\bpray|\bfalls to/.test(txt)) return "kneel";
  if (/\brais|\bextend|\blift|\bcalm|\bpeace|\bbless|\bcommand|\bpoint|\bpart/.test(txt)) return "hand_raise";
  if (/\bgandiva|\baim|\bshoot|\barrow/.test(txt)) return "bow_aim";
  if (/\bwalk|\bstep|\bstride|\bapproach|\benter|\bjourney|\bacross the water|\btravel/.test(txt)) return "walk";
  return resolvedIdx % 3 === 0 ? "walk" : "speak_gesture";
}

export function inferWorldEnvironment(blob: string, domain: VisualTraitsResolved["domain"]): WorldEnvKind {
  if (/\bsea\b|\bocean\b|\bgalilee\b|\bboat\b|\bwaves\b|\bwater\b|\bflood\b|\bship\b/.test(blob)) {
    return "sea_galilee";
  }
  if (/\bdesert\b|\bdunes\b|\bsinai\b|\bwilderness\b|\bbethlehem\b|\bsand\b/.test(blob)) {
    return "desert_sinai";
  }
  if (domain === "vedic" || /\bkurukshetra\b|\bchariot\b|\bmahabharat\b|\bgita\b/.test(blob)) {
    return "vedic_kurukshetra";
  }
  if (domain === "biblical" || /\bjerusalem\b|\bnazareth\b|\bolive\b|\bstone arch|\btemple\b|\bpalace\b/.test(blob)) {
    return "biblical_city";
  }
  if (domain === "scifi" || /\bspace\b|\bgalaxy\b|\bplanet\b|\bnebula\b|\bcyber\b/.test(blob)) {
    return "scifi_cosmos";
  }
  return "noir_city";
}

type AnimatedActorProps = {
  character: Partial<FernCharacterDef>;
  traits: VisualTraitsResolved;
  seed: number;
  cx: number;
  cy: number;
  scale: number;
  facing: "left" | "right";
  frame: number;
  relFrame: number;
  durFrames: number;
  isSpeaking: boolean;
  speechAmp: number;
  expression: string;
  actionMode: BeatActionMode;
  uid: string;
};

const AnimatedStoryActor: React.FC<AnimatedActorProps> = ({
  traits,
  seed,
  cx,
  cy,
  scale,
  facing,
  frame,
  relFrame,
  durFrames,
  isSpeaking,
  speechAmp,
  expression,
  actionMode,
  uid,
}) => {
  const { fps } = useVideoConfig();

  const enterSp = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 140, mass: 0.8 },
  });
  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));

  // Walking kinematics: leg stride, arm counter-swing, vertical step bounce, horizontal path
  const isWalking = actionMode === "walk";
  const isKneeling = actionMode === "kneel";
  const walkCycle = frame * 0.24 + seed * 1.5;
  const legStrideL = isWalking ? Math.sin(walkCycle) * 24 : isKneeling ? -42 : 0;
  const legStrideR = isWalking ? -Math.sin(walkCycle) * 24 : isKneeling ? 22 : 0;
  const walkBobY = isWalking ? -Math.abs(Math.sin(walkCycle)) * 10 : isKneeling ? 46 * enterSp : 0;
  const walkTravelX = isWalking ? interpolate(progress, [0, 1], [-58, 58]) * (facing === "left" ? -1 : 1) : 0;

  const breath = Math.sin(frame * 0.085 + seed * 1.3);
  const chestDy = breath * 4.2;
  const bodySwayX = noise2D(`sway_${seed}`, frame * 0.025, seed) * 4.0;
  const talkPulse = isSpeaking ? Math.max(0.28, speechAmp || 0.55) : 0;

  const headNod = isSpeaking
    ? Math.sin(frame * 0.22 + seed) * (2.8 * talkPulse)
    : isKneeling
      ? 10 * enterSp
      : Math.sin(frame * 0.055 + seed) * 1.4;
  const headShiftY = isSpeaking ? Math.abs(Math.sin(frame * 0.24)) * -2.8 * talkPulse : chestDy * 0.65;

  const blinkPhase = Math.abs(frame + seed * 23) % 96;
  const isBlinking = blinkPhase >= 90 && blinkPhase <= 93;
  const eyeScaleY = isBlinking ? 0.1 : expression === "shocked" ? 1.18 : 1.0;
  const eyeGlanceX = noise2D(`eye_${seed}`, frame * 0.04, seed) * 2.2;

  const osc = Math.abs(Math.sin(frame * 0.68 + seed * 0.9));
  const viseme = !isSpeaking ? 0 : talkPulse * 0.6 + osc * 0.4 < 0.3 ? 1 : talkPulse * 0.6 + osc * 0.4 < 0.65 ? 2 : 3;

  const featherSway = Math.sin(frame * 0.12 + seed) * 4.5 + headNod * 0.5;
  const haloRotate = (frame * 0.45 + seed * 30) % 360;
  const haloPulse = 0.86 + 0.14 * Math.sin(frame * 0.1 + seed) + (isSpeaking ? 0.12 * talkPulse : 0);

  // Expressive arm acting per beat action
  const leadArmDeg =
    actionMode === "hand_raise"
      ? interpolate(enterSp, [0, 1], [-18, -76]) + Math.sin(frame * 0.12) * 5
      : actionMode === "bow_aim"
        ? -48 + Math.sin(frame * 0.09) * 5
        : isWalking
          ? -Math.sin(walkCycle) * 22
          : isKneeling
            ? -34 + Math.sin(frame * 0.08) * 3
            : -18 + Math.sin(frame * 0.14 + seed) * (isSpeaking ? 13 : 4);

  const backArmDeg = isWalking ? Math.sin(walkCycle) * 22 : isKneeling ? -24 : Math.sin(frame * 0.09 + seed) * 5;
  const flipScale = facing === "left" ? -1 : 1;
  const robeHemSway = isWalking ? Math.sin(walkCycle) * 9 : Math.sin(frame * 0.08) * 2;

  return (
    <g
      transform={`translate(${(cx + walkTravelX + bodySwayX).toFixed(2)}, ${(cy + walkBobY).toFixed(2)}) scale(${(scale * flipScale).toFixed(3)}, ${scale.toFixed(3)})`}
    >
      {/* Sacred Halo / Aura */}
      {traits.hasHalo && (
        <g transform={`translate(0, -78) rotate(${haloRotate.toFixed(2)})`} opacity={Math.min(1, haloPulse)}>
          <circle cx="0" cy="0" r="118" fill={`url(#haloGrad_${uid})`} />
          {traits.domain === "vedic" ? (
            <circle cx="0" cy="0" r="82" fill="none" stroke="#fde68a" strokeWidth="2.4" strokeDasharray="6 8" opacity="0.78" />
          ) : (
            <circle cx="0" cy="0" r="86" fill="none" stroke="#fef08a" strokeWidth="3.2" opacity="0.55" />
          )}
        </g>
      )}

      {/* Arjuna Bow & Quiver */}
      {traits.hasBowQuiver && (
        <g transform={`translate(36, ${(-38 + chestDy * 0.5).toFixed(2)}) rotate(${(12 + leadArmDeg * 0.2).toFixed(2)})`}>
          <rect x="-8" y="-58" width="18" height="72" rx="5" fill="#78350f" stroke="#18120c" strokeWidth="2.6" />
          <line x1="-2" y1="-74" x2="-4" y2="-56" stroke="#fde68a" strokeWidth="2.5" />
          <polygon points="-2,-78 -6,-70 2,-70" fill="#fef08a" />
        </g>
      )}

      {/* Full Articulated Walking / Standing / Kneeling Legs */}
      <g transform="translate(0, 128)">
        <g transform={`translate(-22, 0) rotate(${legStrideL.toFixed(2)}, 0, 0)`}>
          <rect x="-13" y="0" width="26" height="92" rx="11" fill={traits.domain === "biblical" ? "#451a03" : "#111827"} stroke="#090b10" strokeWidth="3" />
          <ellipse cx="4" cy="94" rx="18" ry="8" fill="#29170b" stroke="#090b10" strokeWidth="2.5" />
        </g>
        <g transform={`translate(22, 0) rotate(${legStrideR.toFixed(2)}, 0, 0)`}>
          <rect x="-13" y="0" width="26" height="92" rx="11" fill={traits.domain === "biblical" ? "#5c260a" : "#1e293b"} stroke="#090b10" strokeWidth="3" />
          <ellipse cx="4" cy="94" rx="18" ry="8" fill="#29170b" stroke="#090b10" strokeWidth="2.5" />
        </g>
        {/* Flowing Robe Skirt / Lower Tunic */}
        {(traits.garmentStyle === "biblical_robe" || traits.garmentStyle === "mythic_silk") && (
          <path
            d={`M -62 -2 C -68 42, ${(-76 + robeHemSway).toFixed(1)} 78, ${(-70 + robeHemSway).toFixed(1)} 92 L ${(70 + robeHemSway).toFixed(1)} 92 C ${(76 + robeHemSway).toFixed(1)} 78, 68 42, 62 -2 Z`}
            fill={traits.garmentPrimary}
            stroke="#120d08"
            strokeWidth="3"
            opacity="0.95"
          />
        )}
      </g>

      {/* Flowing Back Hair */}
      {(traits.hairStyle === "wavy_long" || traits.hairStyle === "bob_cut") && (
        <g transform={`translate(0, ${headShiftY.toFixed(2)}) rotate(${(headNod * 0.7).toFixed(2)}, 0, -68)`}>
          <path
            d="M -52 -96 C -68 -55, -66 2, -46 30 L 46 30 C 66 2, 68 -55, 52 -96 Z"
            fill={traits.hairColor}
            stroke="#090b10"
            strokeWidth="3.2"
          />
        </g>
      )}

      {/* Articulated Rear Arm */}
      <g transform={`translate(-62, ${(28 + chestDy * 0.6).toFixed(2)}) rotate(${backArmDeg.toFixed(2)}, 0, 0)`}>
        <path
          d="M 8 0 C -14 28, -22 68, -12 104 C -8 114, 10 112, 12 96 C 14 68, 18 32, 22 6 Z"
          fill={traits.garmentSecondary}
          stroke="#090b10"
          strokeWidth="2.8"
        />
        <circle cx="0" cy="105" r="11" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.4" />
        {traits.hasBowQuiver && (
          <g transform="translate(-8, 102) rotate(-18)">
            <path d="M 0 58 Q -28 -25 4 -105" fill="none" stroke="#f59e0b" strokeWidth="5.2" strokeLinecap="round" />
            <line x1="0" y1="58" x2="4" y2="-105" stroke="#fef3c7" strokeWidth="1.5" opacity="0.88" />
          </g>
        )}
      </g>

      {/* Breathing Torso + Domain-Authentic Attire */}
      <g transform={`translate(0, ${chestDy.toFixed(2)})`}>
        {traits.garmentStyle === "biblical_robe" ? (
          <>
            <path
              d="M -78 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 78 140 Z"
              fill={traits.garmentPrimary}
              stroke="#1c1917"
              strokeWidth="3.2"
            />
            <path
              d="M -64 12 C -24 46, 20 92, 60 140 L 78 140 C 74 70, 62 24, 34 8 Z"
              fill={traits.garmentSecondary}
              opacity="0.92"
              stroke="#1c1917"
              strokeWidth="2.5"
            />
            <path d="M -26 10 Q 0 28 26 10" fill="none" stroke="#d6d3d1" strokeWidth="4" />
          </>
        ) : traits.garmentStyle === "roman_armor" ? (
          <>
            <path
              d="M -82 140 C -84 58, -68 16, -34 6 L 34 6 C 68 16, 84 58, 82 140 Z"
              fill="#94a3b8"
              stroke="#0f172a"
              strokeWidth="3.4"
            />
            <path d="M -54 14 L 54 134" stroke="#991b1b" strokeWidth="20" opacity="0.92" />
            <circle cx="0" cy="52" r="13" fill="#fbbf24" stroke="#422006" strokeWidth="2.4" />
          </>
        ) : traits.garmentStyle === "mythic_silk" ? (
          <>
            <path
              d="M -78 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 78 140 Z"
              fill={traits.garmentPrimary}
              stroke="#120d08"
              strokeWidth="3.4"
            />
            <path
              d="M -64 12 C -24 46, 20 92, 60 140 L 78 140 C 74 70, 62 24, 34 8 Z"
              fill="#dc2626"
              opacity="0.86"
              stroke="#120d08"
              strokeWidth="2.5"
            />
            <path d="M -30 8 C -16 32, 16 32, 30 8" fill="none" stroke="#fde047" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M -26 12 C -18 82, 18 82, 26 12" fill="none" stroke="#fef08a" strokeWidth="3.6" strokeDasharray="5 4" />
          </>
        ) : traits.garmentStyle === "warrior_armor" ? (
          <>
            <path
              d="M -82 140 C -84 58, -68 16, -34 6 L 34 6 C 68 16, 84 58, 82 140 Z"
              fill={traits.garmentPrimary}
              stroke="#120d08"
              strokeWidth="3.4"
            />
            <path d="M -80 20 Q -52 -6 -32 18 L -38 48 Q -62 44 -80 20 Z" fill="#fbbf24" stroke="#120d08" strokeWidth="2.8" />
            <path d="M 80 20 Q 52 -6 32 18 L 38 48 Q 62 44 80 20 Z" fill="#fbbf24" stroke="#120d08" strokeWidth="2.8" />
            <path d="M -50 24 L 52 132" stroke="#991b1b" strokeWidth="18" opacity="0.88" />
            <circle cx="0" cy="54" r="14" fill="#fde047" stroke="#120d08" strokeWidth="2.5" />
          </>
        ) : (
          <>
            <path
              d="M -80 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 80 140 Z"
              fill={traits.garmentPrimary}
              stroke="#090b10"
              strokeWidth="3.4"
            />
            <polygon points="-24,10 24,10 0,68" fill="#0f172a" stroke="#090b10" strokeWidth="2.5" />
            <path d="M -32 8 L -50 42 L -14 66 L 0 42 Z" fill={traits.garmentSecondary} stroke="#090b10" strokeWidth="2.6" />
            <path d="M 32 8 L 50 42 L 14 66 L 0 42 Z" fill={traits.garmentSecondary} stroke="#090b10" strokeWidth="2.6" />
          </>
        )}
      </g>

      {/* Articulated Leading Arm + Raised Staff / Blessing Light */}
      <g transform={`translate(62, ${(28 + chestDy * 0.8).toFixed(2)}) rotate(${leadArmDeg.toFixed(2)}, 0, 0)`}>
        <path
          d="M -18 4 C 8 24, 24 62, 16 96 C 12 108, -6 108, -8 92 C -6 66, -10 34, -22 14 Z"
          fill={traits.garmentPrimary}
          stroke="#090b10"
          strokeWidth="2.8"
        />
        <circle cx="4" cy="99" r="11.5" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.4" />
        {traits.hasStaff && (
          <g transform="translate(8, 22) rotate(12)">
            <rect x="-4" y="-130" width="8" height="240" rx="4" fill="#78350f" stroke="#271406" strokeWidth="2.2" />
            <path d="M -4 -130 Q 12 -148 22 -126" fill="none" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}
        {traits.hasHalo && actionMode === "hand_raise" && (
          <circle cx="4" cy="99" r={24 + Math.sin(frame * 0.25) * 6} fill="#fde047" opacity="0.34" />
        )}
      </g>

      {/* Bansuri Flute (Vedic Krishna only) */}
      {traits.hasFlute && (
        <g transform={`translate(6, ${(22 + chestDy * 0.9).toFixed(2)}) rotate(${(-16 + Math.sin(frame * 0.09) * 3.5).toFixed(2)})`}>
          <rect x="-74" y="-5" width="148" height="10" rx="5" fill="#fde047" stroke="#713f12" strokeWidth="2.2" />
          <circle cx="-35" cy="0" r="2" fill="#422006" />
          <circle cx="-18" cy="0" r="2" fill="#422006" />
          <circle cx="-1" cy="0" r="2" fill="#422006" />
          <circle cx="16" cy="0" r="2" fill="#422006" />
        </g>
      )}

      {/* Animated Head Group */}
      <g transform={`translate(0, ${headShiftY.toFixed(2)}) rotate(${headNod.toFixed(2)}, 0, -45)`}>
        <rect x="-15" y="-28" width="30" height="42" rx="10" fill={traits.skinShadow} stroke="#090b10" strokeWidth="2.6" />
        <ellipse cx="-44" cy="-68" rx="7" ry="12" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.6" />
        <ellipse cx="44" cy="-68" rx="7" ry="12" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.6" />
        {traits.hasCrown && (
          <>
            <circle cx="-44" cy="-54" r="4.2" fill="#fde047" stroke="#713f12" strokeWidth="1.6" />
            <circle cx="44" cy="-54" r="4.2" fill="#fde047" stroke="#713f12" strokeWidth="1.6" />
          </>
        )}
        <path
          d="M -42 -96 C -44 -48, -28 -22, 0 -20 C 28 -22, 44 -48, 42 -96 C 40 -122, -40 -122, -42 -96 Z"
          fill={traits.skinBase}
          stroke="#090b10"
          strokeWidth="3"
        />
        <path d="M -40 -90 C -40 -52, -26 -24, -4 -22 L -14 -88 Z" fill={traits.skinShadow} opacity="0.28" />

        {traits.hasBeard && (
          <path
            d="M -38 -62 C -38 -26, -16 -14, 0 -14 C 16 -14, 38 -26, 38 -62 C 26 -38, -26 -38, -38 -62 Z"
            fill={traits.hairColor}
            opacity="0.92"
          />
        )}

        {traits.hairStyle === "wavy_long" ? (
          <path
            d="M -46 -88 C -48 -134, 48 -134, 46 -88 C 32 -106, 12 -102, 0 -92 C -14 -104, -32 -104, -46 -88 Z"
            fill={traits.hairColor}
            stroke="#090b10"
            strokeWidth="3"
          />
        ) : traits.hairStyle === "slick_back" ? (
          <path
            d="M -44 -86 C -42 -136, 44 -136, 44 -86 C 30 -106, -30 -106, -44 -86 Z"
            fill={traits.hairColor}
            stroke="#090b10"
            strokeWidth="3"
          />
        ) : (
          <path
            d="M -45 -88 C -44 -134, 44 -134, 45 -88 L 30 -102 L 16 -88 L 0 -104 L -16 -88 L -32 -102 Z"
            fill={traits.hairColor}
            stroke="#090b10"
            strokeWidth="3"
          />
        )}

        {traits.hasTilak && (
          <>
            <path d="M -5 -96 L -4 -82 L 0 -79 L 4 -82 L 5 -96" fill="none" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="0" cy="-86" rx="1.6" ry="4" fill="#ef4444" />
          </>
        )}

        <g transform={`translate(-18, -73) scale(1, ${eyeScaleY.toFixed(2)})`}>
          <ellipse cx={eyeGlanceX} cy="0" rx="6.4" ry="7.4" fill="#0b0f19" />
          {!isBlinking && <circle cx={eyeGlanceX - 1.6} cy="-2.5" r="2.2" fill="#ffffff" />}
        </g>
        <g transform={`translate(18, -73) scale(1, ${eyeScaleY.toFixed(2)})`}>
          <ellipse cx={eyeGlanceX} cy="0" rx="6.4" ry="7.4" fill="#0b0f19" />
          {!isBlinking && <circle cx={eyeGlanceX - 1.6} cy="-2.5" r="2.2" fill="#ffffff" />}
        </g>

        <path
          d={expression === "conflicted" || expression === "guilty" ? "M -28 -84 Q -18 -92 -8 -88" : "M -28 -86 Q -18 -90 -8 -85"}
          fill="none"
          stroke="#090b10"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d={expression === "conflicted" || expression === "guilty" ? "M 8 -88 Q 18 -92 28 -84" : "M 8 -85 Q 18 -90 28 -86"}
          fill="none"
          stroke="#090b10"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {traits.eyewear === "noir_shades" && (
          <g fill="#090b10" stroke="#94a3b8" strokeWidth="2.2">
            <rect x="-32" y="-82" width="26" height="14" rx="3" />
            <rect x="6" y="-82" width="26" height="14" rx="3" />
            <line x1="-6" y1="-76" x2="6" y2="-76" />
          </g>
        )}
        {traits.eyewear === "wire_glasses" && (
          <g fill="rgba(255,255,255,0.12)" stroke="#cbd5e1" strokeWidth="2">
            <rect x="-31" y="-83" width="24" height="16" rx="5" />
            <rect x="7" y="-83" width="24" height="16" rx="5" />
            <line x1="-7" y1="-75" x2="7" y2="-75" />
          </g>
        )}

        {/* Audio-Synced 4-State Mouth */}
        <g transform="translate(0, -37)">
          {viseme === 0 && (
            <path
              d={
                traits.expression === "serene"
                  ? "M -9 -1 Q 0 4 9 -1"
                  : expression === "conflicted"
                    ? "M -9 2 Q 0 -3 9 2"
                    : "M -9 0 Q 0 2 9 0"
              }
              fill="none"
              stroke="#18120e"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}
          {viseme === 1 && <rect x="-8" y="-2" width="16" height="4.5" rx="2.2" fill="#230e14" stroke="#18120e" strokeWidth="2" />}
          {viseme === 2 && (
            <>
              <ellipse cx="0" cy="1" rx="8.5" ry="5" fill="#230e14" stroke="#18120e" strokeWidth="2.2" />
              <rect x="-5" y="-2.5" width="10" height="2" fill="#f8fafc" opacity="0.85" />
            </>
          )}
          {viseme === 3 && (
            <>
              <ellipse cx="0" cy="2" rx="9.5" ry="6.8" fill="#230e14" stroke="#18120e" strokeWidth="2.4" />
              <rect x="-6" y="-3" width="12" height="2.2" fill="#f8fafc" opacity="0.85" />
              <ellipse cx="0" cy="5.5" rx="5" ry="2.2" fill="#9f1239" />
            </>
          )}
        </g>

        {traits.hasCrown && (
          <g transform="translate(0, -112)">
            <path
              d="M -38 14 L -30 -18 L -14 -6 L 0 -28 L 14 -6 L 30 -18 L 38 14 Z"
              fill={`url(#goldGrad_${uid})`}
              stroke="#422006"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="-40" y="10" width="80" height="12" rx="4" fill="#f59e0b" stroke="#422006" strokeWidth="2.4" />
            <circle cx="0" cy="16" r="4" fill="#ef4444" />
          </g>
        )}

        {traits.hasPeacockFeather && (
          <g transform={`translate(8, -142) rotate(${(16 + featherSway).toFixed(2)}, 0, 26)`}>
            <path d="M 0 26 Q -4 -6 2 -32" fill="none" stroke="#fef08a" strokeWidth="2.6" strokeLinecap="round" />
            <ellipse cx="2" cy="-24" rx="14" ry="20" fill="#10b981" stroke="#064e3b" strokeWidth="2" />
            <ellipse cx="2" cy="-24" rx="9" ry="13" fill="#0ea5e9" />
            <ellipse cx="2" cy="-25" rx="5.5" ry="8" fill="#1e1b4b" />
            <circle cx="2" cy="-27" r="2.2" fill="#fde047" />
          </g>
        )}
      </g>
    </g>
  );
};

export const AnimatedAtmosphereOverlay: React.FC<{
  frame: number;
  isGoldMythic: boolean;
  isCrimson: boolean;
}> = ({ frame, isGoldMythic, isCrimson }) => {
  const particleColor = isGoldMythic ? "#fde047" : isCrimson ? "#fca5a5" : "#bae6fd";
  const rayPulse = 0.72 + 0.28 * Math.sin(frame * 0.06);
  const beamShift = Math.sin(frame * 0.028) * 55;

  return (
    <svg
      viewBox="0 0 1080 1920"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    >
      <g transform={`translate(${beamShift.toFixed(2)}, 0)`} opacity={0.14 * rayPulse}>
        <polygon points="840,-60 320,1520 620,1520" fill={particleColor} />
        <polygon points="620,-60 80,1520 260,1520" fill={particleColor} opacity="0.65" />
      </g>
      {Array.from({ length: 24 }).map((_, i) => {
        const baseX = (i * 197 + 80) % 1020;
        const speed = 2.4 + (i % 5) * 0.9;
        const y = isGoldMythic
          ? 1880 - ((frame * speed + i * 110) % 1920)
          : ((frame * (speed * 2.8) + i * 95) % 1920);
        const driftX = Math.sin(frame * 0.045 + i * 1.4) * (isGoldMythic ? 34 : 10);
        const tw = 0.25 + 0.65 * Math.abs(Math.sin(frame * 0.08 + i * 0.9));
        if (isGoldMythic) {
          return (
            <circle
              key={i}
              cx={(baseX + driftX).toFixed(1)}
              cy={y.toFixed(1)}
              r={2.4 + (i % 4) * 1.5}
              fill={particleColor}
              opacity={tw.toFixed(2)}
            />
          );
        }
        return (
          <line
            key={i}
            x1={(baseX + driftX).toFixed(1)}
            y1={y.toFixed(1)}
            x2={(baseX + driftX - 8).toFixed(1)}
            y2={(y + 28).toFixed(1)}
            stroke={particleColor}
            strokeWidth="2"
            strokeLinecap="round"
            opacity={(tw * 0.55).toFixed(2)}
          />
        );
      })}
    </svg>
  );
};

export const AnimatedStoryScene: React.FC<{
  shot: FernShotSpec;
  manifest: FernEpisodeManifest;
  resolvedIdx: number;
  frame: number;
  relFrame: number;
  durFrames: number;
  isSpeaking: boolean;
  speechAmp: number;
}> = ({ shot, manifest, resolvedIdx, frame, relFrame, durFrames, isSpeaking, speechAmp }) => {
  const { fps } = useVideoConfig();
  const artBible = manifest.worldStyleBible;
  const blob = [
    manifest.title,
    shot.sceneDirective,
    shot.scenePrompt,
    shot.worldBackdrop,
    artBible?.artDirection,
    artBible?.environmentArchetype,
    artBible?.colorPalette,
    shot.moodGrade,
    shot.mood,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  const castMap = manifest.cast || {};
  const rawCids =
    shot.presentCastIds && shot.presentCastIds.length > 0
      ? shot.presentCastIds
      : shot.speakerCastId && castMap[shot.speakerCastId]
        ? [shot.speakerCastId]
        : Object.keys(castMap).filter((k) => k !== "subject_01").slice(0, 2);
  const actorIds = rawCids.filter((id) => castMap[id]);
  const firstTraits = inferCharacterVisuals(castMap[actorIds[0]], 0);
  const envKind = inferWorldEnvironment(blob, firstTraits.domain);

  const isGoldMythic = envKind === "vedic_kurukshetra" || envKind === "biblical_city" || envKind === "desert_sinai" || /gold|myth|dawn/.test(blob);
  const isCrimson = /crimson|alert|danger/.test(blob);

  const skyTop =
    envKind === "sea_galilee"
      ? "#07142b"
      : envKind === "biblical_city"
        ? "#181d38"
        : envKind === "desert_sinai"
          ? "#0a1026"
          : envKind === "vedic_kurukshetra"
            ? "#131836"
            : envKind === "scifi_cosmos"
              ? "#060417"
              : isCrimson
                ? "#240a10"
                : "#070b14";
  const skyMid =
    envKind === "sea_galilee"
      ? "#13355c"
      : envKind === "biblical_city"
        ? "#6b4123"
        : envKind === "desert_sinai"
          ? "#4c2b1a"
          : envKind === "vedic_kurukshetra"
            ? "#6b3719"
            : envKind === "scifi_cosmos"
              ? "#1b1448"
              : "#0f223d";
  const horizonCol = isGoldMythic ? "#f59e0b" : envKind === "scifi_cosmos" ? "#a855f7" : isCrimson ? "#ef4444" : "#38bdf8";
  const groundTop =
    envKind === "sea_galilee"
      ? "#081c36"
      : envKind === "biblical_city" || envKind === "desert_sinai"
        ? "#3d2616"
        : envKind === "vedic_kurukshetra"
          ? "#3c2415"
          : "#0b111e";
  const uid = `anim_${resolvedIdx}`;

  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));
  const camZoom =
    shot.cameraMotion === "crash_zoom"
      ? interpolate(Math.min(1, relFrame / 10), [0, 1], [1.22, 1.04], { easing: Easing.out(Easing.cubic) })
      : interpolate(progress, [0, 1], [1.0, 1.1]);
  const panX =
    shot.cameraMotion === "pan_right"
      ? interpolate(progress, [0, 1], [-40, 40])
      : shot.cameraMotion === "pan_left"
        ? interpolate(progress, [0, 1], [40, -40])
        : (resolvedIdx % 2 === 0 ? 1 : -1) * interpolate(progress, [0, 1], [-22, 22]);
  const shakeX = noise2D(`camx_${resolvedIdx}`, frame * 0.04, 1) * (shot.cameraMotion === "handheld_shake" ? 13 : 4);
  const shakeY = noise2D(`camy_${resolvedIdx}`, frame * 0.04, 2) * (shot.cameraMotion === "handheld_shake" ? 9 : 3);

  const cloudDrift = ((frame * 0.5) % 1400) - 200;
  const waveShift = (frame * 3.2) % 360;
  const boatRock = Math.sin(frame * 0.09) * 4.5;
  const wheelSpin = (frame * 1.45) % 360;
  const flagWave = Math.sin(frame * 0.22) * 7;
  const horseBob = Math.sin(frame * 0.14) * 6;
  const lightningOpacity = envKind === "sea_galilee" && Math.abs(Math.sin(frame * 0.17)) > 0.96 ? 0.55 : 0;

  const speakerId = shot.speakerCastId || actorIds[0];
  const framing = shot.framing || (actorIds.length <= 1 ? "closeup" : resolvedIdx % 3 === 1 ? "over_shoulder" : "two_shot");
  const enterZoom = spring({ frame: Math.max(0, relFrame), fps, config: { damping: 18, stiffness: 120 } });
  const closeMult = framing === "closeup" ? 1.24 : framing === "medium" ? 1.04 : 0.96;
  const beatAction = inferBeatAction(shot, resolvedIdx);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: skyTop }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${(panX + shakeX).toFixed(2)}px, ${shakeY.toFixed(2)}px) scale(${(camZoom * (0.98 + enterZoom * 0.02)).toFixed(4)})`,
          transformOrigin: "50% 48%",
        }}
      >
        <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ width: "100%", height: "100%", display: "block" }}>
          <defs>
            <linearGradient id={`sky_${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="56%" stopColor={skyMid} />
              <stop offset="100%" stopColor={groundTop} />
            </linearGradient>
            <radialGradient id={`sunGlow_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={horizonCol} stopOpacity="0.92" />
              <stop offset="52%" stopColor={horizonCol} stopOpacity="0.28" />
              <stop offset="100%" stopColor={horizonCol} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`haloGrad_${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.76" />
              <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`goldGrad_${uid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
            <linearGradient id={`botFade_${uid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#05070c" stopOpacity="0" />
              <stop offset="48%" stopColor="#05070c" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#05070c" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          <rect width="1080" height="1920" fill={`url(#sky_${uid})`} />
          {lightningOpacity > 0 && <rect width="1080" height="1920" fill="#e0f2fe" opacity={lightningOpacity} />}

          {/* Far Parallax Sky / Stars / Clouds */}
          <g transform={`translate(${(-panX * 0.45).toFixed(2)}, 0)`}>
            <circle cx={resolvedIdx % 2 === 0 ? 740 : 340} cy="410" r="280" fill={`url(#sunGlow_${uid})`} opacity="0.54" />
            <ellipse cx={cloudDrift} cy="290" rx="260" ry="44" fill="#0b1020" opacity="0.34" />
            <ellipse cx={(cloudDrift + 620) % 1400} cy="360" rx="310" ry="52" fill="#0b1020" opacity="0.26" />
            {(envKind === "desert_sinai" || envKind === "scifi_cosmos") &&
              Array.from({ length: 16 }).map((_, si) => (
                <circle
                  key={si}
                  cx={(si * 137 + 60) % 1040}
                  cy={120 + ((si * 89) % 480)}
                  r={si === 3 ? 6 : 2.5}
                  fill="#fef08a"
                  opacity={(0.4 + 0.6 * Math.abs(Math.sin(frame * 0.08 + si))).toFixed(2)}
                />
              ))}
          </g>

          {/* Animated Story World Midground */}
          <g transform={`translate(${(-panX * 0.2).toFixed(2)}, 0)`}>
            {envKind === "sea_galilee" && (
              <g>
                {/* Rolling Layered Waves */}
                <path
                  d={`M ${(-360 + waveShift).toFixed(1)} 1060 Q -180 1010 0 1060 T 360 1060 T 720 1060 T 1080 1060 T 1440 1060 L 1440 1920 L -360 1920 Z`}
                  fill="#0c2d52"
                  opacity="0.92"
                />
                {/* Rocking Wooden Fishing Boat */}
                <g transform={`translate(240, ${(1025 + Math.sin(frame * 0.1) * 14).toFixed(1)}) rotate(${boatRock.toFixed(2)}, 220, 40)`}>
                  <path d="M 30 30 L 410 30 L 350 110 L 90 110 Z" fill="#5c2d12" stroke="#271406" strokeWidth="5" />
                  <line x1="220" y1="-150" x2="220" y2="32" stroke="#78350f" strokeWidth="10" />
                  <path d="M 225 -140 Q 320 -65 225 10 Z" fill="#f1ebd8" opacity="0.88" />
                </g>
                <path
                  d={`M ${(-waveShift).toFixed(1)} 1140 Q 180 1095 360 1140 T 720 1140 T 1080 1140 T 1440 1140 L 1440 1920 L -360 1920 Z`}
                  fill="#08203e"
                  opacity="0.94"
                />
              </g>
            )}

            {envKind === "biblical_city" && (
              <g opacity="0.9">
                <path d="M -80 1180 Q 260 1110 540 1150 T 1160 1130 L 1160 1920 L -80 1920 Z" fill="#2c1d12" />
                {/* Jerusalem Sandstone Arches */}
                <rect x="60" y="540" width="210" height="680" fill="#4a311e" stroke="#784f2f" strokeWidth="3" />
                <path d="M 105 840 A 60 60 0 0 1 225 840 L 225 1180 L 105 1180 Z" fill="#1b120b" />
                <rect x="810" y="580" width="210" height="640" fill="#4a311e" stroke="#784f2f" strokeWidth="3" />
                {/* Swaying Olive Tree Branches */}
                <g transform={`translate(930, 820) rotate(${(Math.sin(frame * 0.08) * 3.5).toFixed(2)}, 0, 200)`}>
                  <rect x="-12" y="40" width="24" height="320" fill="#3f2716" />
                  <ellipse cx="-20" cy="30" rx="110" ry="68" fill="#3f6212" opacity="0.85" />
                </g>
                <ellipse cx="165" cy="960" rx="16" ry={32 + Math.sin(frame * 0.3) * 7} fill="#fde047" opacity="0.8" />
              </g>
            )}

            {envKind === "desert_sinai" && (
              <g>
                <path d="M -80 1120 Q 320 1000 680 1130 T 1180 1090 L 1180 1920 L -80 1920 Z" fill="#452714" />
                <path d="M -80 1220 Q 420 1140 840 1240 T 1180 1200 L 1180 1920 L -80 1920 Z" fill="#2c180b" />
              </g>
            )}

            {envKind === "vedic_kurukshetra" && (
              <g opacity="0.9">
                <path d="M -80 1180 Q 260 1120 540 1160 T 1160 1140 L 1160 1920 L -80 1920 Z" fill="#1f140d" />
                <g transform={`translate(76, ${(740 + horseBob * 0.35).toFixed(2)})`}>
                  <rect x="20" y="210" width="270" height="190" rx="14" fill="#45230e" stroke="#f59e0b" strokeWidth="5" />
                  <path d="M 0 215 L 40 90 L 250 90 L 290 215 Z" fill="#7c2d12" stroke="#fbbf24" strokeWidth="5" />
                  <path d="M 145 10 L 145 90" stroke="#fbbf24" strokeWidth="6" />
                  <polygon points={`145,14 238,${(44 + flagWave).toFixed(1)} 145,74`} fill="#ea580c" stroke="#fde047" strokeWidth="3" />
                  <g transform={`translate(150, 435) rotate(${wheelSpin.toFixed(1)})`}>
                    <circle cx="0" cy="0" r="108" fill="none" stroke="#d97706" strokeWidth="14" />
                    <circle cx="0" cy="0" r="24" fill="#fbbf24" />
                    <line x1="-108" y1="0" x2="108" y2="0" stroke="#b45309" strokeWidth="8" />
                    <line x1="0" y1="-108" x2="0" y2="108" stroke="#b45309" strokeWidth="8" />
                    <line x1="-76" y1="-76" x2="76" y2="76" stroke="#b45309" strokeWidth="7" />
                    <line x1="76" y1="-76" x2="-76" y2="76" stroke="#b45309" strokeWidth="7" />
                  </g>
                </g>
                <g transform={`translate(778, ${(908 + horseBob).toFixed(2)}) rotate(${(horseBob * 0.4).toFixed(2)})`} opacity="0.76" fill="#e2e8f0">
                  <path d="M 40 240 C 30 160, 70 110, 120 110 C 160 60, 185 30, 215 48 C 232 62, 218 92, 188 106 L 195 240 L 164 240 L 160 165 L 92 170 L 82 240 Z" />
                </g>
              </g>
            )}

            {envKind === "scifi_cosmos" && (
              <g opacity="0.72" stroke="#a855f7" strokeWidth="2">
                <line x1="-100" y1="1260" x2="1180" y2="1260" />
                <line x1="540" y1="1080" x2="-120" y2="1800" />
                <line x1="540" y1="1080" x2="1200" y2="1800" />
              </g>
            )}

            {envKind === "noir_city" && (
              <g opacity="0.82">
                <rect x="40" y="420" width="160" height="840" fill="#090f1d" stroke={horizonCol} strokeWidth="2" opacity="0.55" />
                <rect x="240" y="540" width="140" height="720" fill="#0d1526" />
                <rect x="700" y="490" width="170" height="770" fill="#0c1322" />
                <rect x="890" y="380" width="150" height="880" fill="#090f1d" stroke={horizonCol} strokeWidth="2" opacity="0.45" />
              </g>
            )}
          </g>

          {/* Animated Walking / Talking / Action Characters */}
          {actorIds.length === 1 && (() => {
            const ch = castMap[actorIds[0]];
            const tr = inferCharacterVisuals(ch, resolvedIdx);
            return (
              <AnimatedStoryActor
                character={ch}
                traits={tr}
                seed={resolvedIdx}
                cx={540}
                cy={framing === "closeup" ? 1050 : 980}
                scale={2.55 * closeMult}
                facing={resolvedIdx % 2 === 1 ? "left" : "right"}
                frame={frame}
                relFrame={relFrame}
                durFrames={durFrames}
                isSpeaking={isSpeaking}
                speechAmp={speechAmp}
                expression={shot.expression || tr.expression}
                actionMode={beatAction}
                uid={uid}
              />
            );
          })()}

          {actorIds.length >= 2 && (() => {
            const leftCh = castMap[actorIds[0]];
            const rightCh = castMap[actorIds[1]];
            const leftTr = inferCharacterVisuals(leftCh, 0);
            const rightTr = inferCharacterVisuals(rightCh, 1);
            const leftSp = speakerId === leftCh.id;
            const rightSp = speakerId === rightCh.id || (!leftSp && speakerId !== leftCh.id);
            return (
              <>
                <AnimatedStoryActor
                  character={leftCh}
                  traits={leftTr}
                  seed={0}
                  cx={345}
                  cy={975}
                  scale={leftSp ? 2.48 : 2.24}
                  facing="right"
                  frame={frame}
                  relFrame={relFrame}
                  durFrames={durFrames}
                  isSpeaking={isSpeaking && leftSp}
                  speechAmp={speechAmp}
                  expression={leftSp ? shot.expression || leftTr.expression : leftTr.expression}
                  actionMode={leftSp ? beatAction : "speak_gesture"}
                  uid={uid}
                />
                <AnimatedStoryActor
                  character={rightCh}
                  traits={rightTr}
                  seed={1}
                  cx={735}
                  cy={1015}
                  scale={rightSp ? 2.42 : 2.18}
                  facing="left"
                  frame={frame}
                  relFrame={relFrame}
                  durFrames={durFrames}
                  isSpeaking={isSpeaking && rightSp}
                  speechAmp={speechAmp}
                  expression={rightSp ? shot.expression || rightTr.expression : rightTr.expression}
                  actionMode={rightSp ? beatAction : beatAction === "kneel" ? "kneel" : "speak_gesture"}
                  uid={uid}
                />
              </>
            );
          })()}

          <rect x="0" y="1320" width="1080" height="600" fill={`url(#botFade_${uid})`} />
        </svg>
      </div>

      <AnimatedAtmosphereOverlay frame={frame} isGoldMythic={isGoldMythic} isCrimson={isCrimson} />
    </div>
  );
};
