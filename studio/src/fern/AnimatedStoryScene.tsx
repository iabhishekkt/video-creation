import React from "react";
import { noise2D } from "@remotion/noise";
import { Easing, interpolate, spring, Img } from "remotion";
import { StoryFace } from "./StoryFace";
import { StoryProp, Flood } from "./StoryInserts";
import { resolveFernAsset } from "./stageMeta";
import { castSeed, inferCharacterVisuals, resolveShotCastIds, VisualTraitsResolved } from "./storyArt";
import { FernCharacterDef, FernEpisodeManifest, FernShotSpec } from "./types";

export type BeatActionMode =
  | "walk"
  | "charge"
  | "kneel"
  | "hand_raise"
  | "bow_aim"
  | "paint"
  | "point_reveal"
  | "speak_gesture";

export type WorldEnvKind =
  | "vedic_kurukshetra"
  | "ancient_battlefield"
  | "greek_studio"
  | "sea_galilee"
  | "biblical_city"
  | "desert_sinai"
  | "forest_campfire"
  | "scifi_cosmos"
  | "ocean_pier"
  | "noir_city";

export function inferBeatAction(shot: FernShotSpec, resolvedIdx: number): BeatActionMode {
  const txt = `${shot.sceneDirective || shot.scenePrompt || ""}`.toLowerCase();
  if (/\bkneel|\bbows? down|\bdrops to|\bpray|\bfalls to|\bgrief|\bweep/.test(txt)) return "kneel";
  if (/\bcharge|\bclash|\bstrike|\battack|\bfight|\bclash|\brushe/.test(txt)) return "charge";
  if (/\bgandiva|\baim|\bshoot|\barrow|\bbow\b/.test(txt)) return "bow_aim";
  if (/\bpaint|\bbrush|\bcanvas|\bcurtain|\bdraw\b/.test(txt)) return "paint";
  if (/\brais|\bextend|\blift|\bcalm|\bpeace|\bbless|\bcommand|\bpart/.test(txt)) return "hand_raise";
  if (/\bpoint|\breveal|\bshow|\blook|\bturn/.test(txt)) return "point_reveal";
  if (/\bwalk|\bstep|\bstride|\bapproach|\benter|\bjourney|\bmarch|\btravel/.test(txt)) return "walk";
  return "speak_gesture";
}

export function inferWorldEnvironment(blob: string, domain: VisualTraitsResolved["domain"]): WorldEnvKind {
  if (domain === "vedic" || /\bkurukshetra|\bchariot|\bmahabharat|\bgita|\bkrishna|\barjun/.test(blob)) {
    return "vedic_kurukshetra";
  }
  if (/\bbattlefield|\barmy|\bsoldier|\bwar\b|\bphalanx|\blegion|\bspear|\bsword|\bknight|\bbattle|\bcavalry/.test(blob)) {
    return "ancient_battlefield";
  }
  if (domain === "greek_roman" || /\bgreek|\bzeuxis|\bparrhasius|\bpaint|\bcanvas|\bcurtain|\bgallery|\bstudio|\bathens|\bmarble|\bcolumn/.test(blob)) {
    return "greek_studio";
  }
  if (/\bsea\b|\bgalilee|\bboat\b|\bflood\b|\bstorm|\bshipwreck/.test(blob)) {
    return "sea_galilee";
  }
  if (/\bpier\b|\bbeach\b|\bocean\b|\bsunset\b|\bwave|\bcoast/.test(blob)) {
    return "ocean_pier";
  }
  if (/\bcampfire|\bforest|\bwoods|\bjungle|\btree|\bfirefly|\bbonfire|\bpine/.test(blob)) {
    return "forest_campfire";
  }
  if (/\bdesert|\bdunes|\bsinai|\bwilderness|\bbethlehem|\bsand/.test(blob)) {
    return "desert_sinai";
  }
  if (domain === "biblical" || /\bjerusalem|\bnazareth|\bolive|\bstone arch|\btemple|\bpalace|\bshrine/.test(blob)) {
    return "biblical_city";
  }
  if (domain === "scifi" || /\bspace|\bgalaxy|\bplanet|\bnebula|\bcyber|\bstarship|\bairlock|\balien|\borbit/.test(blob)) {
    return "scifi_cosmos";
  }
  return "noir_city";
}

/* ── Animated Background Soldiers / Army for Battlefield Scenes ── */
const BattlefieldArmyLayer: React.FC<{ frame: number; panX: number; isVedic: boolean }> = ({ frame, panX, isVedic }) => {
  const soldiers = Array.from({ length: 14 }).map((_, i) => {
    const leftSide = i < 7;
    const laneIdx = i % 7;
    const baseX = leftSide ? 35 + laneIdx * 56 : 690 + laneIdx * 56;
    const depth = laneIdx % 2 === 0 ? 0.92 : 1.06;
    const baseY = 1095 + (laneIdx % 3) * 28;
    const marchDir = leftSide ? 1 : -1;
    const walkPhase = frame * 0.22 + i * 0.9;
    const bob = Math.abs(Math.sin(walkPhase)) * 7;
    const shiftX = Math.sin(frame * 0.02 + i * 0.7) * 18 * marchDir;
    const spearTilt = -28 + Math.sin(frame * 0.14 + i * 1.1) * 10;
    const bannerWave = Math.sin(frame * 0.2 + i) * 9;
    const armorCol = leftSide ? (isVedic ? "#7c2d12" : "#334155") : isVedic ? "#4c1d95" : "#450a0a";
    const shieldCol = leftSide ? "#d97706" : "#991b1b";
    const flagCol = leftSide ? "#ea580c" : "#dc2626";
    const hasBanner = laneIdx === 1 || laneIdx === 5;
    return { i, x: baseX + shiftX, y: baseY - bob, depth, marchDir, walkPhase, spearTilt, bannerWave, armorCol, shieldCol, flagCol, hasBanner };
  });

  // Flying arrows streaking across the battlefield sky
  const arrows = Array.from({ length: 7 }).map((_, idx) => {
    const leftToRight = idx % 2 === 0;
    const cycle = ((frame * (16 + (idx % 3) * 4) + idx * 210) % 1320) - 120;
    const ax = leftToRight ? cycle : 1080 - cycle;
    const t = cycle / 1200;
    const ay = 470 + idx * 48 - Math.sin(t * Math.PI) * 110;
    const rot = leftToRight ? Math.cos(t * Math.PI) * -22 : 180 + Math.cos(t * Math.PI) * 22;
    return { idx, ax, ay, rot };
  });

  return (
    <g transform={`translate(${(-panX * 0.25).toFixed(2)}, 0)`}>
      {/* Billowing Battlefield Dust Clouds */}
      {Array.from({ length: 6 }).map((_, d) => {
        const dx = ((d * 210 + frame * 1.4) % 1320) - 120;
        const dy = 1090 + (d % 2) * 35;
        return (
          <ellipse
            key={`dust_${d}`}
            cx={dx.toFixed(1)}
            cy={dy}
            rx={155 + (d % 3) * 25}
            ry={44}
            fill="#d97706"
            opacity="0.16"
          />
        );
      })}

      {/* Flying Arrows */}
      {arrows.map((a) => (
        <g key={`arr_${a.idx}`} transform={`translate(${a.ax.toFixed(1)}, ${a.ay.toFixed(1)}) rotate(${a.rot.toFixed(1)})`} opacity="0.72">
          <line x1="-42" y1="0" x2="26" y2="0" stroke="#fef08a" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="32,0 18,-6 18,6" fill="#fde047" />
          <line x1="-42" y1="0" x2="-52" y2="-6" stroke="#f97316" strokeWidth="2.5" />
          <line x1="-42" y1="0" x2="-52" y2="6" stroke="#f97316" strokeWidth="2.5" />
        </g>
      ))}

      {/* Opposing Marching Soldiers */}
      {soldiers.map((s) => (
        <g
          key={`sol_${s.i}`}
          transform={`translate(${s.x.toFixed(1)}, ${s.y.toFixed(1)}) scale(${(s.depth * s.marchDir).toFixed(2)}, ${s.depth.toFixed(2)})`}
          opacity="0.88"
        >
          {/* Contact shadow */}
          <ellipse cx="0" cy="68" rx="22" ry="6" fill="#090b10" opacity="0.45" />
          {/* Legs */}
          <line x1="-7" y1="30" x2={(-12 + Math.sin(s.walkPhase) * 11).toFixed(1)} y2="66" stroke="#1c1917" strokeWidth="6" strokeLinecap="round" />
          <line x1="7" y1="30" x2={(12 - Math.sin(s.walkPhase) * 11).toFixed(1)} y2="66" stroke="#1c1917" strokeWidth="6" strokeLinecap="round" />
          {/* Flowing tunic/cape */}
          <polygon points="-14,-8 14,-8 18,36 -18,36" fill={s.armorCol} stroke="#090b10" strokeWidth="2.2" />
          {/* Head + Helmet */}
          <circle cx="0" cy="-22" r="12" fill="#c88d65" stroke="#090b10" strokeWidth="2.2" />
          <path d="M -13 -24 Q 0 -42 13 -24 Z" fill="#94a3b8" stroke="#090b10" strokeWidth="2" />
          <path d="M -2 -36 Q 8 -46 14 -34" fill="none" stroke={s.flagCol} strokeWidth="4" strokeLinecap="round" />
          {/* Raised Spear */}
          <g transform={`translate(12, 4) rotate(${s.spearTilt.toFixed(1)})`}>
            <line x1="0" y1="34" x2="0" y2="-76" stroke="#78350f" strokeWidth="3.5" />
            <polygon points="0,-88 -5,-72 5,-72" fill="#e2e8f0" />
          </g>
          {/* Round Shield */}
          <ellipse cx="-14" cy="14" rx="11" ry="16" fill={s.shieldCol} stroke="#fde68a" strokeWidth="2" />
          <circle cx="-14" cy="14" r="3" fill="#fef08a" />
          {/* Battle Banner Flag */}
          {s.hasBanner && (
            <g transform="translate(-12, -16)">
              <line x1="0" y1="54" x2="0" y2="-92" stroke="#573114" strokeWidth="4.2" />
              <path
                d={`M 0 -88 L 42 ${(-76 + s.bannerWave).toFixed(1)} L 0 -58 Z`}
                fill={s.flagCol}
                stroke="#fde047"
                strokeWidth="1.8"
              />
            </g>
          )}
        </g>
      ))}
    </g>
  );
};

/* ── Main Articulated Story Character Rig ── */
type AnimatedActorProps = {
  fps?: number;
  handoff?: "give" | "receive";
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

export const AnimatedStoryActor: React.FC<AnimatedActorProps> = ({
  character,
  fps = 30,
  handoff,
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


  const enterSp = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 140, mass: 0.8 },
  });
  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));

  const isWalking = actionMode === "walk";
  const isCharging = actionMode === "charge";
  const isKneeling = actionMode === "kneel";
  const isPainting = actionMode === "paint";
  const isPointing = actionMode === "point_reveal";
  const isBowAim = actionMode === "bow_aim";

  const strideSpeed = isCharging ? 0.36 : 0.24;
  const walkCycle = frame * strideSpeed + seed * 1.5;
  const legStrideL = isWalking || isCharging ? Math.sin(walkCycle) * (isCharging ? 32 : 24) : isKneeling ? -44 : 0;
  const legStrideR = isWalking || isCharging ? -Math.sin(walkCycle) * (isCharging ? 32 : 24) : isKneeling ? 24 : 0;
  const walkBobY = isWalking || isCharging ? -Math.abs(Math.sin(walkCycle)) * (isCharging ? 15 : 10) : isKneeling ? 48 * enterSp : 0;
  const travelAmt = isCharging ? 270 : isWalking ? 178 : 0;
  const walkTravelX = travelAmt > 0 ? interpolate(progress, [0, 1], [-travelAmt * 0.65, travelAmt * 0.65]) * (facing === "left" ? -1 : 1) : 0;

  const breath = Math.sin(frame * 0.085 + seed * 1.3);
  const chestDy = breath * 4.0;
  const bodySwayX = noise2D(`sway_${seed}`, frame * 0.025, seed) * 3.8;
  const bodyLeanDeg = isCharging ? 11 : isKneeling ? 7 * enterSp : 0;
  const talkPulse = isSpeaking ? Math.max(0.3, speechAmp || 0.55) : 0;

  const headNod = isSpeaking
    ? Math.sin(frame * 0.22 + seed) * (3.0 * talkPulse)
    : isKneeling
      ? 12 * enterSp
      : Math.sin(frame * 0.055 + seed) * 1.5;
  const headShiftY = isSpeaking ? Math.abs(Math.sin(frame * 0.24)) * -2.8 * talkPulse : chestDy * 0.65;

  const blinkPhase = Math.abs(frame + seed * 23) % 94;
  const isBlinking = blinkPhase >= 88 && blinkPhase <= 91;

  const eyeGlanceX = noise2D(`eye_${seed}`, frame * 0.04, seed) * 2.2;

  const osc = Math.abs(Math.sin(frame * 0.68 + seed * 0.9));
  const viseme = !isSpeaking ? 0 : talkPulse * 0.6 + osc * 0.4 < 0.3 ? 1 : talkPulse * 0.6 + osc * 0.4 < 0.65 ? 2 : 3;


  const capeWave = Math.sin(frame * 0.14 + seed) * (isCharging ? 20 : 11);
  const haloRotate = (frame * 0.45 + seed * 30) % 360;
  const haloPulse = 0.86 + 0.14 * Math.sin(frame * 0.1 + seed) + (isSpeaking ? 0.12 * talkPulse : 0);

  const reach = Math.sin(Math.PI*.5*Math.min(1,progress*2.25));
  const leadArmDeg = handoff ? -10 - 22*reach + (handoff==="give"? Math.max(0,progress-.68)*59:0) :
    actionMode === "hand_raise"
      ? interpolate(enterSp, [0, 1], [-18, -78]) + Math.sin(frame * 0.12) * 5
      : isBowAim
        ? -58 + Math.sin(frame * 0.11) * 4
        : isCharging
          ? -84 + Math.sin(frame * 0.35 + seed) * 38
          : isPainting
            ? -56 + Math.sin(frame * 0.26) * 22
            : isPointing
              ? -64 + Math.sin(frame * 0.1) * 5
              : isWalking
                ? -Math.sin(walkCycle) * 22
                : isKneeling
                  ? -34 + Math.sin(frame * 0.08) * 3
                  : -18 + Math.sin(frame * 0.14 + seed) * (isSpeaking ? 15 : 4);

  const backArmDeg = isWalking || isCharging ? Math.sin(walkCycle) * 24 : isKneeling ? -24 : Math.sin(frame * 0.09 + seed) * 5;
  const flipScale = facing === "left" ? -1 : 1;
  const robeHemSway = isWalking || isCharging ? Math.sin(walkCycle) * 11 : Math.sin(frame * 0.08) * 2.5;

  // Arrow release animation on bow_aim
  const arrowCycle = (relFrame % 36) / 36;
  const showFlyingArrow = isBowAim && traits.hasBowQuiver && arrowCycle > 0.18;
  const arrowFlyX = showFlyingArrow ? interpolate(arrowCycle, [0.18, 1], [65, 520]) : 0;

  // Special Rocky / Geometric Alien silhouette
  if (traits.garmentStyle === "alien_carapace") {
    const legSwing = Math.sin(frame * 0.22 + seed) * 10;
    return (
      <g transform={`translate(${(cx + walkTravelX + bodySwayX).toFixed(2)}, ${(cy + walkBobY + 25).toFixed(2)}) scale(${(scale * flipScale).toFixed(3)}, ${scale.toFixed(3)})`}>
        <ellipse cx="0" cy="145" rx="92" ry="18" fill="#090b10" opacity="0.48" />
        {[-66, -34, 0, 34, 66].map((lx, li) => (
          <path
            key={`aleg_${li}`}
            d={`M ${lx * 0.4} 38 Q ${lx * 1.15} 82 ${(lx + (li % 2 === 0 ? legSwing : -legSwing)).toFixed(1)} 140`}
            fill="none"
            stroke="#44403c"
            strokeWidth="16"
            strokeLinecap="round"
          />
        ))}
        <polygon points="0,-54 58,-18 46,48 0,70 -46,48 -58,-18" fill="#78716c" stroke="#1c1917" strokeWidth="4" />
        <polygon points="0,-42 40,-12 28,28 0,44 -28,28 -40,-12" fill="#57534e" />
        {/* Expressive harmonic glow vents */}
        <circle cx="-18" cy="0" r={6 + (isSpeaking ? talkPulse * 4 : 0)} fill="#fde047" opacity="0.88" />
        <circle cx="18" cy="0" r={6 + (isSpeaking ? talkPulse * 4 : 0)} fill="#fde047" opacity="0.88" />
        <polygon points="0,-24 12,-4 0,10 -12,-4" fill="#d6d3d1" opacity="0.7" />
      </g>
    );
  }

  return (
    <g
      transform={`translate(${(cx + walkTravelX + bodySwayX).toFixed(2)}, ${(cy + walkBobY).toFixed(2)}) scale(${(scale * flipScale).toFixed(3)}, ${scale.toFixed(3)}) rotate(${bodyLeanDeg.toFixed(1)})`}
    >
      {/* Grounded contact shadow */}
      <ellipse cx="0" cy={isKneeling ? 175 : 226} rx="78" ry="15" fill="#05070c" opacity="0.52" />

      {/* Flowing Cape */}
      {traits.hasCape && (
        <path
          d={`M -48 16 C -84 78, ${(-102 + capeWave).toFixed(1)} 150, ${(-84 + capeWave * 1.2).toFixed(1)} 206 L ${(16 + capeWave * 0.4).toFixed(1)} 192 C -2 126, -12 58, -10 14 Z`}
          fill={traits.capeColor}
          stroke="#090b10"
          strokeWidth="2.8"
          opacity="0.93"
        />
      )}

      {/* Sacred Halo / Aura */}
      {traits.hasHalo && (
        <g transform={`translate(0, -78) rotate(${haloRotate.toFixed(2)})`} opacity={Math.min(1, haloPulse)}>
          <circle cx="0" cy="0" r="118" fill={`url(#haloGrad_${uid})`} />
          {traits.domain === "vedic" ? (
            <circle cx="0" cy="0" r="82" fill="none" stroke="#fde68a" strokeWidth="2.6" strokeDasharray="6 8" opacity="0.82" />
          ) : (
            <circle cx="0" cy="0" r="86" fill="none" stroke="#fef08a" strokeWidth="3.2" opacity="0.62" />
          )}
        </g>
      )}

      {/* Bow Quiver on Back */}
      {traits.hasBowQuiver && (
        <g transform={`translate(-34, ${(-38 + chestDy * 0.5).toFixed(2)}) rotate(-16)`}>
          <rect x="-8" y="-58" width="18" height="72" rx="5" fill="#78350f" stroke="#18120c" strokeWidth="2.6" />
          <line x1="-2" y1="-74" x2="-4" y2="-56" stroke="#fde68a" strokeWidth="2.5" />
          <polygon points="-2,-78 -6,-70 2,-70" fill="#fef08a" />
          <line x1="6" y1="-72" x2="4" y2="-56" stroke="#fde68a" strokeWidth="2.5" />
          <polygon points="6,-76 2,-68 10,-68" fill="#fef08a" />
        </g>
      )}

      {/* Articulated Legs */}
      <g transform="translate(0, 128)">
        <g transform={`translate(-22, 0) rotate(${legStrideL.toFixed(2)}, 0, 0)`}>
          <rect x="-13" y="0" width="26" height="92" rx="11" fill={traits.domain === "biblical" || traits.domain === "greek_roman" ? "#451a03" : "#111827"} stroke="#090b10" strokeWidth="3" />
          <ellipse cx="4" cy="94" rx="18" ry="8" fill="#29170b" stroke="#090b10" strokeWidth="2.5" />
        </g>
        <g transform={`translate(22, 0) rotate(${legStrideR.toFixed(2)}, 0, 0)`}>
          <rect x="-13" y="0" width="26" height="92" rx="11" fill={traits.domain === "biblical" || traits.domain === "greek_roman" ? "#5c260a" : "#1e293b"} stroke="#090b10" strokeWidth="3" />
          <ellipse cx="4" cy="94" rx="18" ry="8" fill="#29170b" stroke="#090b10" strokeWidth="2.5" />
        </g>
        {(traits.garmentStyle === "biblical_robe" || traits.garmentStyle === "mythic_silk" || traits.garmentStyle === "greek_chiton") && (
          <path
            d={`M -62 -2 C -68 42, ${(-76 + robeHemSway).toFixed(1)} 78, ${(-70 + robeHemSway).toFixed(1)} 92 L ${(70 + robeHemSway).toFixed(1)} 92 C ${(76 + robeHemSway).toFixed(1)} 78, 68 42, 62 -2 Z`}
            fill={traits.garmentPrimary}
            stroke="#120d08"
            strokeWidth="3"
            opacity="0.96"
          />
        )}
      </g>

      {/* Articulated Rear Arm + Shield / Palette / Scroll */}
      <g transform={`translate(-62, ${(28 + chestDy * 0.6).toFixed(2)}) rotate(${backArmDeg.toFixed(2)}, 0, 0)`}>
        <path
          d="M 8 0 C -14 28, -22 68, -12 104 C -8 114, 10 112, 12 96 C 14 68, 18 32, 22 6 Z"
          fill={traits.garmentSecondary}
          stroke="#090b10"
          strokeWidth="2.8"
        />
        <circle cx="0" cy="105" r="11" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.4" />
        {traits.hasSpearShield && (
          <g transform="translate(-14, 72)">
            <ellipse cx="0" cy="0" rx="22" ry="34" fill="#991b1b" stroke="#fbbf24" strokeWidth="4" />
            <circle cx="0" cy="0" r="7" fill="#fde047" />
          </g>
        )}
        {traits.hasPalette && (
          <g transform="translate(-12, 98)">
            <ellipse cx="0" cy="0" rx="22" ry="14" fill="#a16207" stroke="#271406" strokeWidth="2.5" />
            <circle cx="-8" cy="-4" r="3.4" fill="#ef4444" />
            <circle cx="2" cy="-5" r="3.4" fill="#3b82f6" />
            <circle cx="10" cy="2" r="3.4" fill="#facc15" />
          </g>
        )}
        {traits.hasScroll && !traits.hasPalette && (
          <g transform="translate(-4, 96) rotate(-18)">
            <rect x="-18" y="-7" width="36" height="14" rx="4" fill="#f5e6c8" stroke="#78350f" strokeWidth="2.2" />
          </g>
        )}
      </g>

      {/* Breathing Torso + Domain-Authentic Attire */}
      <g transform={`translate(0, ${chestDy.toFixed(2)})`}>
        {traits.garmentStyle === "biblical_robe" ? (
          <>
            <path d="M -78 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 78 140 Z" fill={traits.garmentPrimary} stroke="#1c1917" strokeWidth="3.2" />
            <path d="M -64 12 C -24 46, 20 92, 60 140 L 78 140 C 74 70, 62 24, 34 8 Z" fill={traits.garmentSecondary} opacity="0.92" stroke="#1c1917" strokeWidth="2.5" />
            <path d="M -26 10 Q 0 28 26 10" fill="none" stroke="#d6d3d1" strokeWidth="4" />
          </>
        ) : traits.garmentStyle === "greek_chiton" ? (
          <>
            <path d="M -78 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 78 140 Z" fill={traits.garmentPrimary} stroke="#1c1917" strokeWidth="3.2" />
            <path d="M -52 10 L 58 134" stroke={traits.garmentSecondary} strokeWidth="20" opacity="0.9" />
            <path d="M -74 94 L 74 94" stroke="#fbbf24" strokeWidth="6" />
          </>
        ) : traits.garmentStyle === "roman_armor" ? (
          <>
            <path d="M -82 140 C -84 58, -68 16, -34 6 L 34 6 C 68 16, 84 58, 82 140 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="3.4" />
            <path d="M -54 14 L 54 134" stroke="#991b1b" strokeWidth="20" opacity="0.92" />
            <circle cx="0" cy="52" r="13" fill="#fbbf24" stroke="#422006" strokeWidth="2.4" />
          </>
        ) : traits.garmentStyle === "mythic_silk" ? (
          <>
            <path d="M -78 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 78 140 Z" fill={traits.garmentPrimary} stroke="#120d08" strokeWidth="3.4" />
            <path d="M -64 12 C -24 46, 20 92, 60 140 L 78 140 C 74 70, 62 24, 34 8 Z" fill={traits.garmentSecondary} opacity="0.88" stroke="#120d08" strokeWidth="2.5" />
            <path d="M-58 18L57 139 M-38 19L73 132" fill="none" stroke="#ffc658" strokeWidth="3"/>
            <path d="M-58 33Q-62 83 -44 137H-76Q-76 47 -58 33" fill="#260d37" opacity=".26"/>
            <path d="M-48 15L63 134" stroke="#ffcd5e" strokeWidth="5" strokeDasharray="3 8"/>
            <path d="M -30 8 C -16 32, 16 32, 30 8" fill="none" stroke="#fde047" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M -26 12 C -18 82, 18 82, 26 12" fill="none" stroke="#fef08a" strokeWidth="3.8" strokeDasharray="5 4" />
          </>
        ) : traits.garmentStyle === "warrior_armor" ? (
          <>
            <path d="M -82 140 C -84 58, -68 16, -34 6 L 34 6 C 68 16, 84 58, 82 140 Z" fill={traits.garmentPrimary} stroke="#120d08" strokeWidth="3.4" />
            <path d="M -80 20 Q -52 -6 -32 18 L -38 48 Q -62 44 -80 20 Z" fill="#fbbf24" stroke="#120d08" strokeWidth="2.8" />
            <path d="M 80 20 Q 52 -6 32 18 L 38 48 Q 62 44 80 20 Z" fill="#fbbf24" stroke="#120d08" strokeWidth="2.8" />
            <path d="M -50 24 L 52 132" stroke="#991b1b" strokeWidth="18" opacity="0.88" />
            <circle cx="0" cy="54" r="14" fill="#fde047" stroke="#120d08" strokeWidth="2.5" />
          </>
        ) : traits.garmentStyle === "spacesuit" ? (
          <>
            <path d="M -82 140 C -84 58, -68 16, -34 6 L 34 6 C 68 16, 84 58, 82 140 Z" fill={traits.garmentPrimary} stroke="#0f172a" strokeWidth="3.4" />
            <rect x="-32" y="34" width="64" height="44" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.6" />
            <circle cx="-12" cy="56" r="5" fill="#22c55e" />
            <circle cx="6" cy="56" r="5" fill="#38bdf8" />
            <rect x="18" y="48" width="8" height="16" rx="2" fill="#f97316" />
          </>
        ) : (
          <>
            <path d="M -80 140 C -82 60, -68 18, -32 8 L 32 8 C 68 18, 82 60, 80 140 Z" fill={traits.garmentPrimary} stroke="#090b10" strokeWidth="3.4" />
            <polygon points="-24,10 24,10 0,68" fill="#0f172a" stroke="#090b10" strokeWidth="2.5" />
            <path d="M -32 8 L -50 42 L -14 66 L 0 42 Z" fill={traits.garmentSecondary} stroke="#090b10" strokeWidth="2.6" />
            <path d="M 32 8 L 50 42 L 14 66 L 0 42 Z" fill={traits.garmentSecondary} stroke="#090b10" strokeWidth="2.6" />
          </>
        )}
      </g>

      {/* Articulated Leading Arm + Story Weapon / Tool */}
      <g transform={`translate(51, ${(33 + chestDy * 0.8).toFixed(2)}) rotate(${leadArmDeg.toFixed(2)}, 0, 0)`}>
        <path
          d="M-18 4 Q-21 -16 -5 -17 Q10 -18 15 -3 Q22 40 16 86 Q7 95 -9 88 Q-9 41 -18 4Z"
          fill={traits.garmentPrimary}
          stroke="#090b10"
          strokeWidth="2.8"
        />
        <path d="M-15 3Q3 13 15 2 M-10 78Q4 83 17 78" stroke={traits.accentColor} strokeWidth="4" fill="none"/>
        <path d="M-8 87Q-19 100 -8 108 Q8 123 16 103 L16 88Z" fill={traits.skinBase} stroke="#201526" strokeWidth="2.4"/>
        <path d="M-6 104L-2 110 M1 105L5 111" stroke={traits.skinShadow} strokeWidth="1.6"/>
        {handoff && (handoff==="give" ? progress<.55 : progress>=.55) && <g transform={`translate(4 96) rotate(${-leadArmDeg})`}>
          <path d="M0 1V-37M-2 -6H14M-2 -16H8" stroke="#6e3019" strokeWidth="13"/>
          <path d="M0 1V-37M-2 -6H14M-2 -16H8" stroke="#ffdb68" strokeWidth="8"/>
          <circle cy="-49" r="14" fill="#007784" stroke="#ffe07b" strokeWidth="7"/>
          <circle cy="-51" r="4" fill="#ffffff"/>
        </g>}
        {traits.hasBowQuiver && (
          <g transform="translate(14, 78) rotate(30)">
            <path d="M 0 68 Q 34 0 0 -68" fill="none" stroke="#f59e0b" strokeWidth="5.8" strokeLinecap="round" />
            <line x1="0" y1="68" x2="0" y2="-68" stroke="#fef3c7" strokeWidth="1.8" />
          </g>
        )}
        {traits.hasSword && (
          <g transform="translate(10, 92) rotate(52)">
            <rect x="-12" y="-6" width="24" height="8" rx="2" fill="#f59e0b" stroke="#271406" strokeWidth="2" />
            <polygon points="-5,-6 5,-6 2,-98 0,-112 -2,-98" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          </g>
        )}
        {traits.hasSpearShield && !traits.hasSword && (
          <g transform="translate(10, 74) rotate(52)">
            <line x1="0" y1="42" x2="0" y2="-135" stroke="#78350f" strokeWidth="6" />
            <polygon points="0,-152 -8,-128 8,-128" fill="#e2e8f0" stroke="#0f172a" strokeWidth="2" />
          </g>
        )}
        {traits.hasPaintbrush && (
          <g transform="translate(10, 92) rotate(60)">
            <rect x="-3" y="-64" width="6" height="72" rx="2" fill="#92400e" stroke="#271406" strokeWidth="1.6" />
            <path d="M -5 -64 L 5 -64 L 2 -82 L -2 -82 Z" fill={traits.accentColor} />
          </g>
        )}
        {traits.hasStaff && (
          <g transform="translate(8, 22) rotate(12)">
            <rect x="-4" y="-130" width="8" height="240" rx="4" fill="#78350f" stroke="#271406" strokeWidth="2.2" />
            <path d="M -4 -130 Q 12 -148 22 -126" fill="none" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
          </g>
        )}
        {traits.hasHalo && actionMode === "hand_raise" && (
          <circle cx="4" cy="99" r={24 + Math.sin(frame * 0.25) * 6} fill="#fde047" opacity="0.38" />
        )}
      </g>

      {/* Fired Streaking Arrow during bow_aim */}
      {showFlyingArrow && (
        <g transform={`translate(${arrowFlyX.toFixed(1)}, 10)`}>
          <line x1="-54" y1="0" x2="26" y2="0" stroke="#fef08a" strokeWidth="4" strokeLinecap="round" />
          <polygon points="34,0 18,-7 18,7" fill="#fbbf24" />
        </g>
      )}

      {/* Bansuri Flute */}
      {traits.hasFlute && (
        <g transform={`translate(6, ${(22 + chestDy * 0.9).toFixed(2)}) rotate(${(-16 + Math.sin(frame * 0.09) * 3.5).toFixed(2)})`}>
          <rect x="-74" y="-5" width="148" height="10" rx="5" fill="#fde047" stroke="#713f12" strokeWidth="2.2" />
          <circle cx="-35" cy="0" r="2" fill="#422006" />
          <circle cx="-18" cy="0" r="2" fill="#422006" />
          <circle cx="-1" cy="0" r="2" fill="#422006" />
          <circle cx="16" cy="0" r="2" fill="#422006" />
        </g>
      )}

      <rect x="-17" y={-40+headShiftY} width="34" height="55" rx="9" fill={traits.skinShadow} stroke="#201526" strokeWidth="3"/>
      <g transform={`translate(0 ${headShiftY - 5}) rotate(${headNod} 0 -40) scale(${1.04+(seed%5)*.025} 1.09)`}>
        <StoryFace character={character} traits={traits} seed={seed} frame={frame}
          expression={expression} viseme={viseme} blink={isBlinking} glance={eyeGlanceX}/>
      </g>
    </g>
  );
};

export const AnimatedAtmosphereOverlay: React.FC<{
  frame: number;
  isGoldMythic: boolean;
  isCrimson: boolean;
}> = ({ frame, isGoldMythic, isCrimson }) => {
  const moteColor = isGoldMythic ? "#fef08a" : isCrimson ? "#fecaca" : "#e0f2fe";
  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 48%, rgba(4,6,11,0.28) 100%)",
        }}
      />
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        {Array.from({ length: 20 }).map((_, i) => {
          const baseX = (i * 197 + 90) % 1000;
          const speed = 1.0 + (i % 4) * 0.48;
          const y = 1880 - ((frame * speed + i * 137) % 1920);
          const driftX = Math.sin(frame * 0.025 + i * 1.7) * 22;
          const r = 1.6 + (i % 4) * 0.45;
          const op = 0.14 + 0.12 * Math.abs(Math.sin(frame * 0.045 + i * 0.9));
          return <circle key={i} cx={(baseX + driftX).toFixed(1)} cy={y.toFixed(1)} r={r.toFixed(2)} fill={moteColor} opacity={op.toFixed(3)} />;
        })}
      </svg>
    </div>
  );
};

type SceneProps = {
  shot: FernShotSpec;
  manifest: FernEpisodeManifest;
  resolvedIdx: number;
  frame: number;
  relFrame: number;
  durFrames: number;
  isSpeaking: boolean;
  speechAmp: number;
};

export function usesPalace(shot: FernShotSpec, manifest: FernEpisodeManifest) {
  return /palace|hill city|bell tower|rajasthan|fortress|maharaja/i.test([shot.worldBackdrop,shot.sceneDirective,manifest.worldStyleBible?.environmentArchetype].join(" "))
    && !/space|modern|noir|greek|roman|biblical|sci-fi/i.test(manifest.worldStyleBible?.artDirection || "");
}
export function storyBackdrop(shot: FernShotSpec, manifest: FernEpisodeManifest) {
  if (!usesPalace(shot, manifest)) return "";
  return /street flood|flooded street|flood swallowing|monsoon/i.test(shot.sceneDirective || "")
    ? "fern_assets/env/flood-street.png" : "fern_assets/env/moon-palace.png";
}

export function backdropScale(shot: FernShotSpec, frame: number) {
  if (shot.cameraMotion?.startsWith("static")) return 1;
  const progress = Math.min(1,Math.max(0,(frame-shot.startFrame)/Math.max(1,shot.endFrame-shot.startFrame)));
  return (shot.shotScale==="closeup_emotion"?1.42:shot.shotScale==="two_shot"?1.14:1)+progress*.09;
}

export function AnimatedStoryScene(props: SceneProps) {
  const {shot, manifest} = props;
  const plate = storyBackdrop(shot,manifest);
  return <>
    {plate && <Img src={resolveFernAsset(plate)} style={{transform:`scale(${backdropScale(shot,props.frame)})`,position:"absolute",width:"100%",height:"100%",objectFit:"cover"}}/>}
    <StoryFrame {...props}/>
  </>;
}

// Pure, frame-addressable SVG for the Player, Chromium and browser encoders.
export const StoryFrame: React.FC<SceneProps> = ({ shot, manifest, resolvedIdx, frame, relFrame, durFrames, isSpeaking, speechAmp }) => {
  const fps = manifest.fps || 30;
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
  const castIds = resolveShotCastIds(shot, castMap);
  const close = shot.shotScale === "closeup_emotion" || (!shot.shotScale && shot.framing==="closeup");
  const wide = shot.shotScale === "wide_establishing";
  const shoulder = shot.shotScale === "over_the_shoulder" && castIds.length>1;
  const directive = (shot.sceneDirective || shot.scenePrompt || "").toLowerCase();
  const prop = shot.shotScale === "object_macro" && directive.match(/\b(bell|key|canal|gate|ring|phone)\b/)?.[1];
  const actorIds = prop || /empty street|unoccupied|no characters|no people/.test(directive) ? [] : close ? [castIds.find(cid=>cid===shot.speakerCastId) || castIds[0]].filter(Boolean) : castIds;
  const palace = usesPalace(shot, manifest);
  const firstTraits = inferCharacterVisuals(castMap[actorIds[0]], 0, artBible);
  const envKind = inferWorldEnvironment(blob, firstTraits.domain);

  const isGoldMythic =
    envKind === "vedic_kurukshetra" ||
    envKind === "ancient_battlefield" ||
    envKind === "greek_studio" ||
    envKind === "biblical_city" ||
    envKind === "desert_sinai" ||
    envKind === "ocean_pier" ||
    /gold|myth|dawn/.test(blob);
  const isCrimson = envKind === "ancient_battlefield" || /crimson|alert|danger|blood/.test(blob);

  const skyPalette: Record<WorldEnvKind, [string, string, string, string]> = {
    vedic_kurukshetra: ["#171535", "#7c3f1d", "#f59e0b", "#2a170c"],
    ancient_battlefield: ["#1d0d14", "#6e2318", "#f97316", "#23120e"],
    greek_studio: ["#1b2b48", "#8f6940", "#fde047", "#342419"],
    sea_galilee: ["#07142b", "#13355c", "#38bdf8", "#081c36"],
    biblical_city: ["#181d38", "#6b4123", "#f59e0b", "#3d2616"],
    desert_sinai: ["#0a1026", "#4c2b1a", "#f59e0b", "#2c180b"],
    forest_campfire: ["#060d18", "#162d26", "#fb923c", "#0c1713"],
    scifi_cosmos: ["#050314", "#1b1448", "#a855f7", "#0b0a1f"],
    ocean_pier: ["#171b3d", "#8b3f44", "#fb923c", "#101b36"],
    noir_city: ["#070b14", "#0f223d", "#38bdf8", "#0b111e"],
  };
  const [skyTop, skyMid, horizonCol, groundTop] = skyPalette[envKind];
  const uid = "anim_" + React.useId().replace(/[^a-z0-9]/gi,"");

  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));
  const camZoom =
    shot.cameraMotion === "crash_zoom"
      ? interpolate(Math.min(1, relFrame / 10), [0, 1], [1.22, 1.04], { easing: Easing.out(Easing.cubic) })
      : interpolate(progress, [0, 1], [1.0, 1.09]);
  const panX =
    shot.cameraMotion === "pan_right"
      ? interpolate(progress, [0, 1], [-42, 42])
      : shot.cameraMotion === "pan_left"
        ? interpolate(progress, [0, 1], [42, -42])
        : (resolvedIdx % 2 === 0 ? 1 : -1) * interpolate(progress, [0, 1], [-22, 22]);
  const shakeX = noise2D(`camx_${resolvedIdx}`, frame * 0.04, 1) * (shot.cameraMotion === "handheld_shake" ? 12 : 3.5);
  const shakeY = noise2D(`camy_${resolvedIdx}`, frame * 0.04, 2) * (shot.cameraMotion === "handheld_shake" ? 9 : 2.5);

  const cloudDrift = ((frame * 0.55) % 1400) - 200;
  const waveShift = (frame * 3.2) % 360;
  const boatRock = Math.sin(frame * 0.09) * 4.5;
  const wheelSpin = (frame * 1.6) % 360;
  const flagWave = Math.sin(frame * 0.22) * 8;
  const horseBob = Math.sin(frame * 0.14) * 7;
  const lightningOpacity = envKind === "sea_galilee" && Math.abs(Math.sin(frame * 0.17)) > 0.96 ? 0.55 : 0;
  const curtainBillow = Math.sin(frame * 0.1) * 16;

  const speakerId = shot.speakerCastId;
  const beatAction = inferBeatAction(shot, resolvedIdx);
  const fixed = shot.cameraMotion === "static" || shot.cameraMotion === "static_cut";
  const dx = fixed ? 0 : panX + shakeX;
  const dy = fixed ? 0 : shakeY;
  const zoom = fixed ? 1 : Math.max(1+Math.abs(dx)/525, 1.01, camZoom);
  const storm = storyBackdrop(shot, manifest).endsWith("flood-street.png");
  const flood = !storm && /flood|rising water|drowning|swallowing/.test(directive);
  const handoff = /(?:give|pass|hand|offer|extend).*key/.test(directive) && actorIds.length===2;
  const lastTolls = prop==="bell" && /twice|two (last )?(rings|tolls)/.test(directive);
  const highWater = /submerge|engulf/.test(directive);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920" style={{position:"absolute",inset:0}}>
      <g transform={`translate(${540+dx} ${960+dy}) scale(${zoom}) translate(-540 -960)`}>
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
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.78" />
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

          {!palace && <>
          <rect width="1080" height="1920" fill={`url(#sky_${uid})`} />
          {lightningOpacity > 0 && <rect width="1080" height="1920" fill="#e0f2fe" opacity={lightningOpacity} />}

          {/* Far Parallax Sky / Sun / Stars / Clouds */}
          <g transform={`translate(${(-panX * 0.45).toFixed(2)}, 0)`}>
            <circle cx={resolvedIdx % 2 === 0 ? 740 : 340} cy="410" r="290" fill={`url(#sunGlow_${uid})`} opacity="0.56" />
            <ellipse cx={cloudDrift} cy="290" rx="260" ry="44" fill="#0b1020" opacity="0.32" />
            <ellipse cx={(cloudDrift + 620) % 1400} cy="360" rx="310" ry="52" fill="#0b1020" opacity="0.24" />
            {(envKind === "desert_sinai" || envKind === "scifi_cosmos" || envKind === "forest_campfire") &&
              Array.from({ length: 22 }).map((_, si) => (
                <circle
                  key={si}
                  cx={(si * 137 + 60) % 1040}
                  cy={110 + ((si * 89) % 520)}
                  r={si === 3 ? 6 : 2.5}
                  fill="#fef08a"
                  opacity={(0.35 + 0.65 * Math.abs(Math.sin(frame * 0.08 + si))).toFixed(2)}
                />
              ))}
          </g>

          {/* Animated Story World Midground */}
          <g transform={`translate(${(-panX * 0.2).toFixed(2)}, 0)`}>
            {envKind === "vedic_kurukshetra" && (
              <g>
                <path d="M -80 1160 Q 260 1090 540 1140 T 1160 1120 L 1160 1920 L -80 1920 Z" fill="#2b190d" />
                <BattlefieldArmyLayer frame={frame} panX={panX} isVedic />
                {/* Ornate Golden War Chariot with spinning wheels */}
                <g transform={`translate(50, ${(760 + horseBob * 0.35).toFixed(2)})`}>
                  <rect x="20" y="210" width="270" height="190" rx="14" fill="#45230e" stroke="#f59e0b" strokeWidth="5" />
                  <path d="M 0 215 L 40 90 L 250 90 L 290 215 Z" fill="#7c2d12" stroke="#fbbf24" strokeWidth="5" />
                  <path d="M 145 10 L 145 90" stroke="#fbbf24" strokeWidth="6" />
                  <polygon points={`145,14 242,${(44 + flagWave).toFixed(1)} 145,74`} fill="#ea580c" stroke="#fde047" strokeWidth="3" />
                  <g transform={`translate(150, 435) rotate(${wheelSpin.toFixed(1)})`}>
                    <circle cx="0" cy="0" r="108" fill="none" stroke="#d97706" strokeWidth="14" />
                    <circle cx="0" cy="0" r="24" fill="#fbbf24" />
                    <line x1="-108" y1="0" x2="108" y2="0" stroke="#b45309" strokeWidth="8" />
                    <line x1="0" y1="-108" x2="0" y2="108" stroke="#b45309" strokeWidth="8" />
                    <line x1="-76" y1="-76" x2="76" y2="76" stroke="#b45309" strokeWidth="7" />
                    <line x1="76" y1="-76" x2="-76" y2="76" stroke="#b45309" strokeWidth="7" />
                  </g>
                </g>
                {/* Rearing White Chariot Horses */}
                <g transform={`translate(795, ${(880 + horseBob).toFixed(2)}) rotate(${(horseBob * 0.45).toFixed(2)})`} opacity="0.82" fill="#e2e8f0">
                  <path d="M 40 240 C 30 160, 70 110, 120 110 C 160 60, 185 30, 215 48 C 232 62, 218 92, 188 106 L 195 240 L 164 240 L 160 165 L 92 170 L 82 240 Z" />
                </g>
              </g>
            )}

            {envKind === "ancient_battlefield" && (
              <g>
                <path d="M -80 1150 Q 280 1075 560 1135 T 1180 1110 L 1180 1920 L -80 1920 Z" fill="#23120e" />
                <BattlefieldArmyLayer frame={frame} panX={panX} isVedic={false} />
              </g>
            )}

            {envKind === "greek_studio" && (
              <g>
                {/* Marble Colonnade */}
                {[90, 860].map((cxPos, ci) => (
                  <g key={`col_${ci}`} transform={`translate(${cxPos}, 360)`}>
                    <rect x="0" y="0" width="110" height="820" fill="#d6d3d1" opacity="0.72" />
                    <rect x="-18" y="-22" width="146" height="32" rx="6" fill="#e7e5e4" opacity="0.86" />
                    <rect x="20" y="18" width="16" height="780" fill="#a8a29e" opacity="0.4" />
                    <rect x="66" y="18" width="16" height="780" fill="#a8a29e" opacity="0.4" />
                  </g>
                ))}
                {/* Wooden Easel + Billowing Purple Curtain Reveal */}
                <g transform="translate(410, 560)">
                  <line x1="20" y1="540" x2="110" y2="60" stroke="#78350f" strokeWidth="14" />
                  <line x1="240" y1="540" x2="150" y2="60" stroke="#78350f" strokeWidth="14" />
                  <rect x="20" y="95" width="220" height="295" rx="6" fill="#f5e6c8" stroke="#92400e" strokeWidth="8" />
                  {/* Animated Billowing Purple Curtain */}
                  <path
                    d={`M 20 95 L 240 95 L ${(240 + curtainBillow).toFixed(1)} 390 Q ${(130 + curtainBillow * 0.6).toFixed(1)} 365 ${(20 + curtainBillow * 0.4).toFixed(1)} 390 Z`}
                    fill="#6d28d9"
                    stroke="#3b0764"
                    strokeWidth="4"
                  />
                  <path d={`M 90 95 Q ${(102 + curtainBillow * 0.5).toFixed(1)} 240 ${(86 + curtainBillow * 0.5).toFixed(1)} 380`} stroke="#a855f7" strokeWidth="6" fill="none" opacity="0.55" />
                  <path d={`M 165 95 Q ${(180 + curtainBillow * 0.6).toFixed(1)} 240 ${(172 + curtainBillow * 0.7).toFixed(1)} 380`} stroke="#4c1d95" strokeWidth="8" fill="none" opacity="0.55" />
                </g>
                <path d="M -80 1160 L 1160 1160 L 1160 1920 L -80 1920 Z" fill="#2c1d13" />
              </g>
            )}

            {envKind === "sea_galilee" && (
              <g>
                <path
                  d={`M ${(-360 + waveShift).toFixed(1)} 1060 Q -180 1010 0 1060 T 360 1060 T 720 1060 T 1080 1060 T 1440 1060 L 1440 1920 L -360 1920 Z`}
                  fill="#0c2d52"
                  opacity="0.92"
                />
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

            {envKind === "ocean_pier" && (
              <g>
                <rect x="-80" y="980" width="1240" height="940" fill="#0f2547" />
                {[0, 1, 2, 3, 4].map((r) => (
                  <rect
                    key={`shim_${r}`}
                    x={380 + Math.sin(frame * 0.1 + r) * 35}
                    y={1020 + r * 48}
                    width={320 - r * 35}
                    height="12"
                    rx="6"
                    fill="#fb923c"
                    opacity="0.38"
                  />
                ))}
                {/* Wooden Pier Posts */}
                {[120, 290, 790, 960].map((px) => (
                  <rect key={`pier_${px}`} x={px} y="1010" width="32" height="320" fill="#2c180b" />
                ))}
                <rect x="-60" y="1140" width="1200" height="36" fill="#3e2110" />
              </g>
            )}

            {envKind === "forest_campfire" && (
              <g>
                {/* Pine silhouettes */}
                {[80, 220, 840, 980].map((tx, ti) => (
                  <polygon key={`tree_${ti}`} points={`${tx},390 ${tx - 95},1160 ${tx + 95},1160`} fill="#0a1f19" />
                ))}
                <path d="M -80 1140 Q 540 1090 1160 1140 L 1160 1920 L -80 1920 Z" fill="#0d1712" />
                {/* Animated Crackling Campfire */}
                <g transform="translate(540, 1220)">
                  <circle cx="0" cy="-20" r={90 + Math.sin(frame * 0.35) * 14} fill="#f97316" opacity="0.26" />
                  <path d={`M -34 10 Q ${(-16 + Math.sin(frame * 0.4) * 10).toFixed(1)} -90 0 -115 Q ${(16 - Math.cos(frame * 0.45) * 10).toFixed(1)} -88 34 10 Z`} fill="#f97316" />
                  <path d={`M -18 10 Q 0 ${(-72 + Math.sin(frame * 0.5) * 12).toFixed(1)} 18 10 Z`} fill="#fde047" />
                  <rect x="-46" y="4" width="92" height="16" rx="6" fill="#451a03" transform="rotate(-12)" />
                  <rect x="-46" y="4" width="92" height="16" rx="6" fill="#451a03" transform="rotate(12)" />
                </g>
              </g>
            )}

            {envKind === "biblical_city" && (
              <g opacity="0.9">
                <path d="M -80 1180 Q 260 1110 540 1150 T 1160 1130 L 1160 1920 L -80 1920 Z" fill="#2c1d12" />
                <rect x="60" y="540" width="210" height="680" fill="#4a311e" stroke="#784f2f" strokeWidth="3" />
                <path d="M 105 840 A 60 60 0 0 1 225 840 L 225 1180 L 105 1180 Z" fill="#1b120b" />
                <rect x="810" y="580" width="210" height="640" fill="#4a311e" stroke="#784f2f" strokeWidth="3" />
                <g transform={`translate(930, 820) rotate(${(Math.sin(frame * 0.08) * 3.5).toFixed(2)}, 0, 200)`}>
                  <rect x="-12" y="40" width="24" height="320" fill="#3f2716" />
                  <ellipse cx="-20" cy="30" rx="110" ry="68" fill="#3f6212" opacity="0.85" />
                </g>
                <ellipse cx="165" cy="960" rx="16" ry={32 + Math.sin(frame * 0.3) * 7} fill="#fde047" opacity="0.85" />
              </g>
            )}

            {envKind === "desert_sinai" && (
              <g>
                <path d="M -80 1120 Q 320 1000 680 1130 T 1180 1090 L 1180 1920 L -80 1920 Z" fill="#452714" />
                <path d="M -80 1220 Q 420 1140 840 1240 T 1180 1200 L 1180 1920 L -80 1920 Z" fill="#2c180b" />
              </g>
            )}

            {envKind === "scifi_cosmos" && (
              <g opacity="0.85">
                <circle cx="820" cy="460" r="175" fill="#4c1d95" opacity="0.55" />
                <ellipse cx="820" cy="460" rx="280" ry="42" fill="none" stroke="#c084fc" strokeWidth="8" opacity="0.45" transform="rotate(-14 820 460)" />
                <g stroke="#a855f7" strokeWidth="2" opacity="0.65">
                  <line x1="-100" y1="1260" x2="1180" y2="1260" />
                  <line x1="540" y1="1080" x2="-120" y2="1800" />
                  <line x1="540" y1="1080" x2="1200" y2="1800" />
                </g>
              </g>
            )}

            {envKind === "noir_city" && (
              <g opacity="0.85">
                <rect x="40" y="420" width="160" height="840" fill="#090f1d" stroke={horizonCol} strokeWidth="2" opacity="0.6" />
                <rect x="240" y="540" width="140" height="720" fill="#0d1526" />
                <rect x="700" y="490" width="170" height="770" fill="#0c1322" />
                <rect x="890" y="380" width="150" height="880" fill="#090f1d" stroke={horizonCol} strokeWidth="2" opacity="0.5" />
                {[0, 1, 2, 3, 4].map((w) => (
                  <rect key={`win_${w}`} x={82 + (w % 2) * 58} y={500 + w * 95} width="26" height="36" fill="#38bdf8" opacity={w === 2 ? 0.3 + Math.sin(frame * 0.25) * 0.2 : 0.45} />
                ))}
              </g>
            )}
          </g>

          </>}
          {palace && <rect x="-160" y="-240" width="1400" height="2400" fill="#0c0c24" opacity={prop ? .63 : close ? .39 : .17}/>}
          {storm && <g stroke="#d5f6ff">
            {Array.from({length:92},(_,i)=><path key={i} opacity=".52" strokeWidth={1+i%3}
              d={`M${((i*337-frame*13)%1300+1300)%1300} ${(i*229+frame*54)%2100-100}l-22 67`}/>)}
            <rect width="1080" height="1920" fill="#a5d9ff" opacity={.32*Math.exp(-Math.abs(relFrame-7)/2)}/>
          </g>}
          {prop && <StoryProp kind={prop} frame={relFrame*30/fps} twice={lastTolls} progress={progress} closed={/sealed|closed|locked/.test(directive)}/>}
          {actorIds.map((cid,i)=>{
            const base = castMap[cid];
            const traits = new Set(base.activeVisualTraits);
            for (const prior of manifest.shots.slice(0,resolvedIdx+1)) {
              for (const change of prior.castMutations || []) if (change.castId===cid) {
                change.removeTraits?.forEach(t=>traits.delete(t));
                change.addTraits?.forEach(t=>traits.add(t));
              }
            }
            const ch = {...base,activeVisualTraits:[...traits]};
            const seed = castSeed(ch,manifest.episodeId);
            const look = inferCharacterVisuals(ch,seed,artBible);
            const actor = shot.actors?.find(a=>a.castId===cid);
            const count = actorIds.length;
            const lead = i===0;
            const speaking = isSpeaking && speakerId===cid;
            const facingLeft = count>1 ? i===1 : (actor?.facingDeg || 0) < 0;
            const scale = (close ? 5.8 : shoulder ? (lead?3.8:5.2) : count===3 ? 1.78 : count===2 ? (wide?1.89:2.54) : wide?2.02:3.49)
              * Math.min(1.1,Math.max(.88,ch.heightScale||1));
            const x = shoulder ? (lead ? 390 : 1060) : count===1 ? 530 : count===2 ? (lead?281:795) : [205,875,540][i];
            const y = close?1260 : shoulder?(lead?1080:1360) : wide?1450-229*scale : count===1 ? 1030 : count===3 ? 1030 : 943;
            const action = actor?.mode==="walk" ? "walk" : actor?.poseGesture==="pointing" ? "point_reveal" :
              actor?.poseGesture==="hands_raised_shock" ? "hand_raise" : lead ? beatAction : "speak_gesture";
            if (shoulder && i===1) {
              // Near listener faces the subject, with the camera just behind the shoulder.
              return <g key={cid} transform={`translate(1110 ${985+Math.sin(frame*.064)*12}) rotate(6)`}>
                <path d="M-495 700 Q-460 221 -191 173 L185 200 L310 1100H-500Z" fill={look.garmentPrimary} stroke="#221329" strokeWidth="22"/>
                <path d="M-420 451Q-310 318 -95 305" stroke={look.accentColor} strokeWidth="26" fill="none"/>
                <ellipse cy="-40" rx="334" ry="389" fill={look.hairColor} stroke="#241933" strokeWidth="28"/>
                {look.hasCrown && <path d="M-332 -202L-355 -418L-194 -333L-101 -512L100 -304V-135Z" stroke="#ffc454" strokeWidth="24" fill="#d77c21"/>}
                <ellipse cx="-310" cy="81" rx="55" ry="78" fill={look.skinBase} stroke="#241933" strokeWidth="17"/>
                <path d="M-495 1130 Q-550 426 -215 180 Q-419 9 -288 -301 L-350 -407 L50 -550 L100 1200Z" fill="#150e2a" opacity=".48"/>
              </g>;
            }
            return <AnimatedStoryActor key={cid} character={ch} traits={look} seed={seed} cx={x} cy={y} scale={scale}
              facing={facingLeft?"left":"right"} frame={frame*30/fps} fps={fps} relFrame={relFrame} durFrames={durFrames}
              isSpeaking={speaking} speechAmp={speaking?speechAmp:0}
              expression={lead ? shot.expression || actor?.expression || look.expression : actor?.expression || look.expression}
              handoff={handoff ? lead ? "give":"receive" : undefined} actionMode={action} uid={uid}/>;
          })}
          {(flood || highWater) && <Flood frame={frame} level={highWater?1420-1110*progress:1540-420*progress}/>}
      </g>
      {Array.from({length:36},(_,i)=><circle key={i} cx={(i*199)%1080+18*Math.sin(frame*.028+i)} cy={1920-((i*139+frame*(1+i%4))%1920)} r={1.3+i%4} fill={isGoldMythic || palace?"#ffdf81":isCrimson?"#ff9061":"#96edff"} opacity={.38+.32*Math.sin(i+frame*.095)}/>)}
      <rect y="1260" width="1080" height="660" fill={`url(#botFade_${uid})`}/>
    </svg>
  );
};
