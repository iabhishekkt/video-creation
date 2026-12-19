import React from "react";
import { noise2D } from "@remotion/noise";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { inferCharacterVisuals, resolveShotCastIds, VisualTraitsResolved } from "./storyArt";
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
  const txt = `${shot.sceneDirective || ""} ${shot.scenePrompt || ""} ${shot.worldBackdrop || ""}`.toLowerCase();
  if (/\bkneel|\bbow\b|\bdrops to|\bpray|\bfalls to|\bgrief|\bweep/.test(txt)) return "kneel";
  if (/\bcharge|\bclash|\bstrike|\battack|\bfight|\bclash|\bbattle|\brushe/.test(txt)) return "charge";
  if (/\bgandiva|\baim|\bshoot|\barrow|\bbow\b/.test(txt)) return "bow_aim";
  if (/\bpaint|\bbrush|\bcanvas|\bcurtain|\bdraw\b/.test(txt)) return "paint";
  if (/\brais|\bextend|\blift|\bcalm|\bpeace|\bbless|\bcommand|\bpart/.test(txt)) return "hand_raise";
  if (/\bpoint|\breveal|\bshow|\blook|\bturn/.test(txt)) return "point_reveal";
  if (/\bwalk|\bstep|\bstride|\bapproach|\benter|\bjourney|\bmarch|\btravel/.test(txt)) return "walk";
  return resolvedIdx % 3 === 0 ? "walk" : "speak_gesture";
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
  const travelAmt = isCharging ? 85 : isWalking ? 56 : 0;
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
  const eyeScaleY = isBlinking ? 0.1 : expression === "shocked" ? 1.2 : 1.0;
  const eyeGlanceX = noise2D(`eye_${seed}`, frame * 0.04, seed) * 2.2;

  const osc = Math.abs(Math.sin(frame * 0.68 + seed * 0.9));
  const viseme = !isSpeaking ? 0 : talkPulse * 0.6 + osc * 0.4 < 0.3 ? 1 : talkPulse * 0.6 + osc * 0.4 < 0.65 ? 2 : 3;

  const featherSway = Math.sin(frame * 0.12 + seed) * 4.8 + headNod * 0.5;
  const capeWave = Math.sin(frame * 0.14 + seed) * (isCharging ? 20 : 11);
  const haloRotate = (frame * 0.45 + seed * 30) % 360;
  const haloPulse = 0.86 + 0.14 * Math.sin(frame * 0.1 + seed) + (isSpeaking ? 0.12 * talkPulse : 0);

  const leadArmDeg =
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
      <g transform={`translate(62, ${(28 + chestDy * 0.8).toFixed(2)}) rotate(${leadArmDeg.toFixed(2)}, 0, 0)`}>
        <path
          d="M -18 4 C 8 24, 24 62, 16 96 C 12 108, -6 108, -8 92 C -6 66, -10 34, -22 14 Z"
          fill={traits.garmentPrimary}
          stroke="#090b10"
          strokeWidth="2.8"
        />
        <circle cx="4" cy="99" r="11.5" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.4" />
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
          <path d="M -38 -62 C -38 -26, -16 -14, 0 -14 C 16 -14, 38 -26, 38 -62 C 26 -38, -26 -38, -38 -62 Z" fill={traits.hairColor} opacity="0.92" />
        )}

        {traits.hairStyle === "wavy_long" ? (
          <path d="M -46 -88 C -48 -134, 48 -134, 46 -88 C 32 -106, 12 -102, 0 -92 C -14 -104, -32 -104, -46 -88 Z" fill={traits.hairColor} stroke="#090b10" strokeWidth="3" />
        ) : traits.hairStyle === "slick_back" ? (
          <path d="M -44 -86 C -42 -136, 44 -136, 44 -86 C 30 -106, -30 -106, -44 -86 Z" fill={traits.hairColor} stroke="#090b10" strokeWidth="3" />
        ) : (
          <path d="M -45 -88 C -44 -134, 44 -134, 45 -88 L 30 -102 L 16 -88 L 0 -104 L -16 -88 L -32 -102 Z" fill={traits.hairColor} stroke="#090b10" strokeWidth="3" />
        )}

        {traits.hasTilak && (
          <>
            <path d="M -5 -96 L -4 -82 L 0 -79 L 4 -82 L 5 -96" fill="none" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="0" cy="-86" rx="1.6" ry="4" fill="#ef4444" />
          </>
        )}

        {traits.hasLaurel && (
          <path d="M -42 -96 Q 0 -116 42 -96" fill="none" stroke="#eab308" strokeWidth="5.5" strokeDasharray="8 5" strokeLinecap="round" />
        )}

        {/* Eyes */}
        <g transform={`translate(-18, -73) scale(1, ${eyeScaleY.toFixed(2)})`}>
          <ellipse cx={eyeGlanceX} cy="0" rx="6.4" ry="7.4" fill="#0b0f19" />
          {!isBlinking && <circle cx={eyeGlanceX - 1.6} cy="-2.5" r="2.2" fill="#ffffff" />}
        </g>
        <g transform={`translate(18, -73) scale(1, ${eyeScaleY.toFixed(2)})`}>
          <ellipse cx={eyeGlanceX} cy="0" rx="6.4" ry="7.4" fill="#0b0f19" />
          {!isBlinking && <circle cx={eyeGlanceX - 1.6} cy="-2.5" r="2.2" fill="#ffffff" />}
        </g>

        <path d={expression === "conflicted" || expression === "guilty" ? "M -28 -84 Q -18 -92 -8 -88" : "M -28 -86 Q -18 -90 -8 -85"} fill="none" stroke="#090b10" strokeWidth="3.2" strokeLinecap="round" />
        <path d={expression === "conflicted" || expression === "guilty" ? "M 8 -88 Q 18 -92 28 -84" : "M 8 -85 Q 18 -90 28 -86"} fill="none" stroke="#090b10" strokeWidth="3.2" strokeLinecap="round" />

        {traits.eyewear === "visor" && (
          <rect x="-38" y="-92" width="76" height="34" rx="14" fill="rgba(56,189,248,0.28)" stroke="#38bdf8" strokeWidth="3.2" />
        )}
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
              d={traits.expression === "serene" ? "M -9 -1 Q 0 4 9 -1" : expression === "conflicted" ? "M -9 2 Q 0 -3 9 2" : "M -9 0 Q 0 2 9 0"}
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

        {traits.hasHelmetPlume && (
          <g transform="translate(0, -104)">
            <path d="M -46 6 Q 0 -58 46 6 Z" fill="#94a3b8" stroke="#0f172a" strokeWidth="3" />
            <path d="M -18 -26 Q 0 -64 26 -24" fill="none" stroke="#dc2626" strokeWidth="14" strokeLinecap="round" />
          </g>
        )}

        {traits.hasCrown && !traits.hasHelmetPlume && (
          <g transform="translate(0, -112)">
            <path d="M -38 14 L -30 -18 L -14 -6 L 0 -28 L 14 -6 L 30 -18 L 38 14 Z" fill={`url(#goldGrad_${uid})`} stroke="#422006" strokeWidth="2.5" strokeLinejoin="round" />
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
  const actorIds = resolveShotCastIds(shot, castMap);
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
  const uid = `anim_${resolvedIdx}`;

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

  const speakerId = shot.speakerCastId || actorIds[0];
  const framing = shot.framing || (actorIds.length <= 1 ? "closeup" : "two_shot");
  const enterZoom = spring({ frame: Math.max(0, relFrame), fps, config: { damping: 18, stiffness: 120 } });
  const closeMult = framing === "closeup" ? 1.18 : framing === "medium" ? 1.02 : 0.94;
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

          {/* Story-Driven Animated Characters (1, 2, or 3 actors simultaneously!) */}
          {actorIds.length === 1 && (() => {
            const ch = castMap[actorIds[0]];
            const tr = inferCharacterVisuals(ch, resolvedIdx, artBible);
            return (
              <AnimatedStoryActor
                character={ch}
                traits={tr}
                seed={resolvedIdx}
                cx={540}
                cy={framing === "closeup" ? 1050 : 980}
                scale={2.48 * closeMult}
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

          {actorIds.length === 2 && (() => {
            const leftCh = castMap[actorIds[0]];
            const rightCh = castMap[actorIds[1]];
            const leftTr = inferCharacterVisuals(leftCh, 0, artBible);
            const rightTr = inferCharacterVisuals(rightCh, 1, artBible);
            const leftSp = speakerId === leftCh.id;
            const rightSp = speakerId === rightCh.id || (!leftSp && speakerId !== leftCh.id);
            return (
              <>
                <AnimatedStoryActor
                  character={leftCh}
                  traits={leftTr}
                  seed={0}
                  cx={330}
                  cy={975}
                  scale={leftSp ? 2.42 : 2.18}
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
                  cx={750}
                  cy={1010}
                  scale={rightSp ? 2.38 : 2.14}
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

          {actorIds.length >= 3 && (
            <>
              <AnimatedStoryActor
                character={castMap[actorIds[2]]}
                traits={inferCharacterVisuals(castMap[actorIds[2]], 2, artBible)}
                seed={2}
                cx={540}
                cy={940}
                scale={1.92}
                facing="right"
                frame={frame}
                relFrame={relFrame}
                durFrames={durFrames}
                isSpeaking={isSpeaking && speakerId === actorIds[2]}
                speechAmp={speechAmp}
                expression={shot.expression || inferCharacterVisuals(castMap[actorIds[2]], 2, artBible).expression}
                actionMode={speakerId === actorIds[2] ? beatAction : "speak_gesture"}
                uid={uid}
              />
              <AnimatedStoryActor
                character={castMap[actorIds[0]]}
                traits={inferCharacterVisuals(castMap[actorIds[0]], 0, artBible)}
                seed={0}
                cx={275}
                cy={1015}
                scale={2.24}
                facing="right"
                frame={frame}
                relFrame={relFrame}
                durFrames={durFrames}
                isSpeaking={isSpeaking && speakerId === actorIds[0]}
                speechAmp={speechAmp}
                expression={shot.expression || inferCharacterVisuals(castMap[actorIds[0]], 0, artBible).expression}
                actionMode={speakerId === actorIds[0] ? beatAction : "speak_gesture"}
                uid={uid}
              />
              <AnimatedStoryActor
                character={castMap[actorIds[1]]}
                traits={inferCharacterVisuals(castMap[actorIds[1]], 1, artBible)}
                seed={1}
                cx={805}
                cy={1015}
                scale={2.22}
                facing="left"
                frame={frame}
                relFrame={relFrame}
                durFrames={durFrames}
                isSpeaking={isSpeaking && speakerId === actorIds[1]}
                speechAmp={speechAmp}
                expression={shot.expression || inferCharacterVisuals(castMap[actorIds[1]], 1, artBible).expression}
                actionMode={speakerId === actorIds[1] ? beatAction : "speak_gesture"}
                uid={uid}
              />
            </>
          )}

          <rect x="0" y="1320" width="1080" height="600" fill={`url(#botFade_${uid})`} />
        </svg>
      </div>

      <AnimatedAtmosphereOverlay frame={frame} isGoldMythic={isGoldMythic} isCrimson={isCrimson} />
    </div>
  );
};
