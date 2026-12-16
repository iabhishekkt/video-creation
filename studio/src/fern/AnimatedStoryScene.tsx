import React from "react";
import { noise2D } from "@remotion/noise";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { inferCharacterVisuals, VisualTraitsResolved } from "./storyArt";
import { FernCharacterDef, FernEpisodeManifest, FernShotSpec } from "./types";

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
  isSpeaking: boolean;
  speechAmp: number;
  expression: string;
  gestureMode: "guiding" | "bow_hold" | "flute_play" | "thinking" | "urgent";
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
  isSpeaking,
  speechAmp,
  expression,
  gestureMode,
  uid,
}) => {
  const { fps } = useVideoConfig();

  // Smooth spring entrance on shot cut
  const enterSp = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 150, mass: 0.8 },
  });
  const enterDy = interpolate(enterSp, [0, 1], [32, 0]);

  // Continuous deterministic organic animation
  const breath = Math.sin(frame * 0.085 + seed * 1.3);
  const chestDy = breath * 4.5;
  const bodySwayX = noise2D(`sway_${seed}`, frame * 0.025, seed) * 5.0;
  const talkPulse = isSpeaking ? Math.max(0.28, speechAmp || 0.55) : 0;

  const headNod = isSpeaking
    ? Math.sin(frame * 0.22 + seed) * (2.6 * talkPulse)
    : Math.sin(frame * 0.055 + seed) * 1.4;
  const headShiftY = isSpeaking ? Math.abs(Math.sin(frame * 0.24)) * -2.8 * talkPulse : chestDy * 0.65;

  // Deterministic eye blink (~every 96 frames)
  const blinkPhase = Math.abs(frame + seed * 23) % 96;
  const isBlinking = blinkPhase >= 90 && blinkPhase <= 93;
  const eyeScaleY = isBlinking ? 0.1 : expression === "shocked" ? 1.18 : 1.0;

  // Subtle eye glance
  const eyeGlanceX = noise2D(`eye_${seed}`, frame * 0.04, seed) * 2.2;

  // Audio-synced 4-state viseme
  const osc = Math.abs(Math.sin(frame * 0.68 + seed * 0.9));
  const viseme = !isSpeaking ? 0 : talkPulse * 0.6 + osc * 0.4 < 0.3 ? 1 : talkPulse * 0.6 + osc * 0.4 < 0.65 ? 2 : 3;

  // Feather / halo / cape / arm kinetics
  const featherSway = Math.sin(frame * 0.11 + seed) * 4.2 + headNod * 0.5;
  const haloRotate = (frame * 0.45 + seed * 30) % 360;
  const haloPulse = 0.86 + 0.14 * Math.sin(frame * 0.1 + seed) + (isSpeaking ? 0.12 * talkPulse : 0);

  // Expressive arm motion
  const armWave =
    gestureMode === "guiding"
      ? -18 + Math.sin(frame * 0.13 + seed) * (isSpeaking ? 11 : 4.5)
      : gestureMode === "bow_hold"
        ? -8 + Math.sin(frame * 0.09 + seed) * 5.5
        : gestureMode === "urgent"
          ? -24 + Math.sin(frame * 0.2 + seed) * 10
          : Math.sin(frame * 0.08 + seed) * 4;

  const flipScale = facing === "left" ? -1 : 1;

  return (
    <g transform={`translate(${(cx + bodySwayX).toFixed(2)}, ${(cy + enterDy).toFixed(2)}) scale(${(scale * flipScale).toFixed(3)}, ${scale.toFixed(3)})`}>
      {/* Rotating Sacred Halo / Rim Aura */}
      {traits.hasHalo && (
        <g transform={`translate(0, -78) rotate(${haloRotate.toFixed(2)})`} opacity={Math.min(1, haloPulse)}>
          <circle cx="0" cy="0" r="114" fill={`url(#haloGrad_${uid})`} />
          <circle cx="0" cy="0" r="80" fill="none" stroke="#fde68a" strokeWidth="2.4" strokeDasharray="6 8" opacity="0.78" />
          <circle cx="0" cy="0" r="96" fill="none" stroke="#fbbf24" strokeWidth="1.4" strokeDasharray="3 12" opacity="0.52" />
        </g>
      )}

      {/* Arjuna Bow & Quiver Behind Shoulder */}
      {traits.hasBowQuiver && (
        <g transform={`translate(36, ${(-38 + chestDy * 0.5).toFixed(2)}) rotate(${(12 + armWave * 0.25).toFixed(2)})`}>
          <rect x="-8" y="-58" width="18" height="72" rx="5" fill="#78350f" stroke="#18120c" strokeWidth="2.6" />
          <line x1="-2" y1="-74" x2="-4" y2="-56" stroke="#fde68a" strokeWidth="2.5" />
          <polygon points="-2,-78 -6,-70 2,-70" fill="#fef08a" />
          <line x1="6" y1="-72" x2="4" y2="-56" stroke="#fde68a" strokeWidth="2.5" />
          <polygon points="6,-76 2,-68 10,-68" fill="#fef08a" />
        </g>
      )}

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

      {/* Articulated Rear / Supporting Arm */}
      <g transform={`translate(-62, ${(28 + chestDy * 0.6).toFixed(2)}) rotate(${(-armWave * 0.55).toFixed(2)}, 0, 0)`}>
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

      {/* Breathing Torso + Attire */}
      <g transform={`translate(0, ${chestDy.toFixed(2)})`}>
        {traits.garmentStyle === "mythic_silk" ? (
          <>
            <path
              d="M -82 145 C -86 64, -72 18, -32 8 L 32 8 C 72 18, 86 64, 82 145 Z"
              fill={traits.garmentPrimary}
              stroke="#120d08"
              strokeWidth="3.4"
            />
            <path
              d="M -68 12 C -26 48, 22 96, 62 145 L 82 145 C 78 72, 64 24, 34 8 Z"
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
              d="M -86 145 C -88 60, -70 16, -34 6 L 34 6 C 70 16, 88 60, 86 145 Z"
              fill={traits.garmentPrimary}
              stroke="#120d08"
              strokeWidth="3.4"
            />
            <path d="M -82 20 Q -54 -6 -32 18 L -38 48 Q -64 44 -82 20 Z" fill="#fbbf24" stroke="#120d08" strokeWidth="2.8" />
            <path d="M 82 20 Q 54 -6 32 18 L 38 48 Q 64 44 82 20 Z" fill="#fbbf24" stroke="#120d08" strokeWidth="2.8" />
            <path d="M -52 24 L 54 135" stroke="#991b1b" strokeWidth="18" opacity="0.88" />
            <circle cx="0" cy="54" r="14" fill="#fde047" stroke="#120d08" strokeWidth="2.5" />
          </>
        ) : (
          <>
            <path
              d="M -84 145 C -86 64, -70 18, -32 8 L 32 8 C 70 18, 86 64, 84 145 Z"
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

      {/* Articulated Leading Arm (Gesturing / Holding Flute) */}
      <g transform={`translate(62, ${(28 + chestDy * 0.8).toFixed(2)}) rotate(${armWave.toFixed(2)}, 0, 0)`}>
        <path
          d="M -18 4 C 8 24, 24 62, 16 96 C 12 108, -6 108, -8 92 C -6 66, -10 34, -22 14 Z"
          fill={traits.garmentPrimary}
          stroke="#090b10"
          strokeWidth="2.8"
        />
        <circle cx="4" cy="99" r="11.5" fill={traits.skinBase} stroke="#090b10" strokeWidth="2.4" />
        {traits.hasHalo && gestureMode === "guiding" && (
          <circle cx="4" cy="99" r="22" fill="#fde047" opacity="0.28" />
        )}
      </g>

      {/* Bansuri Bamboo Flute Sway */}
      {traits.hasFlute && (
        <g transform={`translate(6, ${(22 + chestDy * 0.9).toFixed(2)}) rotate(${(-16 + Math.sin(frame * 0.09) * 3.5).toFixed(2)})`}>
          <rect x="-74" y="-5" width="148" height="10" rx="5" fill="#fde047" stroke="#713f12" strokeWidth="2.2" />
          <circle cx="-35" cy="0" r="2" fill="#422006" />
          <circle cx="-18" cy="0" r="2" fill="#422006" />
          <circle cx="-1" cy="0" r="2" fill="#422006" />
          <circle cx="16" cy="0" r="2" fill="#422006" />
        </g>
      )}

      {/* Animated Head Group (Nod, Tilting, Speaking, Blinking) */}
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
            opacity="0.88"
          />
        )}

        {/* Front Hair */}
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

        {/* Sacred Tilak */}
        {traits.hasTilak && (
          <>
            <path d="M -5 -96 L -4 -82 L 0 -79 L 4 -82 L 5 -96" fill="none" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="0" cy="-86" rx="1.6" ry="4" fill="#ef4444" />
          </>
        )}

        {/* Animated Eyes & Expressive Brows */}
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

        {/* Audio-Synced 4-State Viseme Mouth */}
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

        {/* Crown & Swaying Peacock Feather */}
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
            <circle cx="-22" cy="16" r="3" fill="#38bdf8" />
            <circle cx="22" cy="16" r="3" fill="#38bdf8" />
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

// Floating Ember / Rain / Light Dust Particle Overlay (also reusable over raster Gemini images)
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
      {/* Sweeping Atmospheric Light Beams */}
      <g transform={`translate(${beamShift.toFixed(2)}, 0)`} opacity={0.14 * rayPulse}>
        <polygon points="840,-60 320,1520 620,1520" fill={particleColor} />
        <polygon points="620,-60 80,1520 260,1520" fill={particleColor} opacity="0.65" />
      </g>

      {/* 22 Deterministic Rising Embers / Drifting Motes / Rain Streaks */}
      {Array.from({ length: 22 }).map((_, i) => {
        const baseX = (i * 197 + 80) % 1020;
        const speed = 2.2 + (i % 5) * 0.85;
        const y = isGoldMythic
          ? 1880 - ((frame * speed + i * 110) % 1920)
          : ((frame * (speed * 2.6) + i * 95) % 1920);
        const driftX = Math.sin(frame * 0.045 + i * 1.4) * (isGoldMythic ? 34 : 10);
        const tw = 0.25 + 0.65 * Math.abs(Math.sin(frame * 0.08 + i * 0.9));
        if (isGoldMythic) {
          return (
            <circle
              key={i}
              cx={(baseX + driftX).toFixed(1)}
              cy={y.toFixed(1)}
              r={2.2 + (i % 4) * 1.4}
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
            y2={(y + 26).toFixed(1)}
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

  const isKurukshetra = /kurukshetra|chariot|ratha|battlefield|mahabharat|gita|krishna|arjuna|war|horse|dawn/.test(blob);
  const isTemplePalace = /temple|palace|throne|shrine|courtyard|sanctum|flame|diya|hall/.test(blob);
  const isGoldMythic = isKurukshetra || isTemplePalace || /myth|gold|amber|vedic|ancient|sunset/.test(blob);
  const isCrimson = /crimson|alert|danger/.test(blob);

  const skyTop = isGoldMythic ? "#131836" : isCrimson ? "#240a10" : "#070b14";
  const skyMid = isGoldMythic ? "#6b3719" : isCrimson ? "#6b1322" : "#0f223d";
  const horizonCol = isGoldMythic ? "#f59e0b" : isCrimson ? "#ef4444" : "#38bdf8";
  const groundTop = isGoldMythic ? "#3c2415" : "#0b111e";
  const uid = `anim_${resolvedIdx}`;

  // Multi-plane parallax & continuous camera kinetics
  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));
  const camZoom =
    shot.cameraMotion === "crash_zoom"
      ? interpolate(Math.min(1, relFrame / 10), [0, 1], [1.2, 1.04], { easing: Easing.out(Easing.cubic) })
      : interpolate(progress, [0, 1], [1.0, 1.09]);
  const panX =
    shot.cameraMotion === "pan_right"
      ? interpolate(progress, [0, 1], [-36, 36])
      : shot.cameraMotion === "pan_left"
        ? interpolate(progress, [0, 1], [36, -36])
        : (resolvedIdx % 2 === 0 ? 1 : -1) * interpolate(progress, [0, 1], [-18, 18]);
  const shakeX = noise2D(`camx_${resolvedIdx}`, frame * 0.04, 1) * (shot.cameraMotion === "handheld_shake" ? 12 : 4);
  const shakeY = noise2D(`camy_${resolvedIdx}`, frame * 0.04, 2) * (shot.cameraMotion === "handheld_shake" ? 9 : 3);

  // Moving chariot wheel & flapping war banners
  const wheelSpin = (frame * 1.35) % 360;
  const flagWave = Math.sin(frame * 0.22) * 7;
  const horseBob = Math.sin(frame * 0.14) * 6;
  const cloudDrift = ((frame * 0.45) % 1400) - 200;

  // Present actors + Speaker highlighting & varied shot blocking
  const castMap = manifest.cast || {};
  const rawCids =
    shot.presentCastIds && shot.presentCastIds.length > 0
      ? shot.presentCastIds
      : shot.speakerCastId && castMap[shot.speakerCastId]
        ? [shot.speakerCastId]
        : Object.keys(castMap).filter((k) => k !== "subject_01").slice(0, 2);
  const actorIds = rawCids.filter((id) => castMap[id]);
  const speakerId = shot.speakerCastId || actorIds[0];

  // Dynamic shot framing progression so consecutive beats feel visually different
  const framing = shot.framing || (actorIds.length <= 1 ? "closeup" : resolvedIdx % 3 === 1 ? "over_shoulder" : "two_shot");
  const enterZoom = spring({ frame: Math.max(0, relFrame), fps, config: { damping: 18, stiffness: 120 } });
  const closeMult = framing === "closeup" ? 1.24 : framing === "medium" ? 1.05 : 1.0;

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

          {/* Far Parallax Sun & Drifting Storm Clouds */}
          <g transform={`translate(${(-panX * 0.45).toFixed(2)}, 0)`}>
            <circle cx={resolvedIdx % 2 === 0 ? 740 : 340} cy="430" r="280" fill={`url(#sunGlow_${uid})`} opacity="0.56" />
            <ellipse cx={cloudDrift} cy="290" rx="260" ry="44" fill="#0b1020" opacity="0.34" />
            <ellipse cx={(cloudDrift + 620) % 1400} cy="360" rx="310" ry="52" fill="#0b1020" opacity="0.26" />
          </g>

          {/* Animated Scenery Layer (Parallax Midground) */}
          <g transform={`translate(${(-panX * 0.2).toFixed(2)}, 0)`}>
            {isKurukshetra ? (
              <g opacity="0.9">
                <path d="M -80 1180 Q 260 1120 540 1160 T 1160 1140 L 1160 1920 L -80 1920 Z" fill="#1f140d" />
                {/* Swaying Distant War Spears & Flags */}
                <g stroke="#2c1b10" strokeWidth="4.5" opacity="0.7" transform={`skewX(${(flagWave * 0.25).toFixed(2)})`}>
                  <line x1="760" y1="1150" x2="770" y2="960" />
                  <line x1="795" y1="1148" x2="800" y2="980" />
                  <line x1="835" y1="1146" x2="846" y2="945" />
                  <line x1="885" y1="1144" x2="890" y2="990" />
                </g>

                {/* Animated War Chariot + Rotating Spoked Wheel + Flapping Flag */}
                <g transform={`translate(76, ${(740 + horseBob * 0.35).toFixed(2)})`}>
                  <rect x="20" y="210" width="270" height="190" rx="14" fill="#45230e" stroke="#f59e0b" strokeWidth="5" />
                  <path d="M 0 215 L 40 90 L 250 90 L 290 215 Z" fill="#7c2d12" stroke="#fbbf24" strokeWidth="5" />
                  <path d="M 145 10 L 145 90" stroke="#fbbf24" strokeWidth="6" />
                  <polygon
                    points={`145,14 238,${(44 + flagWave).toFixed(1)} 145,74`}
                    fill="#ea580c"
                    stroke="#fde047"
                    strokeWidth="3"
                  />
                  {/* Turning Spoked Wheel */}
                  <g transform={`translate(150, 435) rotate(${wheelSpin.toFixed(1)})`}>
                    <circle cx="0" cy="0" r="108" fill="none" stroke="#d97706" strokeWidth="14" />
                    <circle cx="0" cy="0" r="24" fill="#fbbf24" />
                    <line x1="-108" y1="0" x2="108" y2="0" stroke="#b45309" strokeWidth="8" />
                    <line x1="0" y1="-108" x2="0" y2="108" stroke="#b45309" strokeWidth="8" />
                    <line x1="-76" y1="-76" x2="76" y2="76" stroke="#b45309" strokeWidth="7" />
                    <line x1="76" y1="-76" x2="-76" y2="76" stroke="#b45309" strokeWidth="7" />
                  </g>
                </g>

                {/* Trotting Warhorse Silhouette */}
                <g transform={`translate(778, ${(908 + horseBob).toFixed(2)}) rotate(${(horseBob * 0.4).toFixed(2)})`} opacity="0.76" fill="#e2e8f0">
                  <path d="M 40 240 C 30 160, 70 110, 120 110 C 160 60, 185 30, 215 48 C 232 62, 218 92, 188 106 L 195 240 L 164 240 L 160 165 L 92 170 L 82 240 Z" />
                  <path d="M 100 100 Q 75 50 132 32" fill="none" stroke="#94a3b8" strokeWidth="10" strokeLinecap="round" />
                </g>
              </g>
            ) : isTemplePalace ? (
              <g opacity="0.84">
                <rect x="70" y="340" width="90" height="920" fill="#2c1c12" stroke="#f59e0b" strokeWidth="3" opacity="0.55" />
                <rect x="920" y="340" width="90" height="920" fill="#2c1c12" stroke="#f59e0b" strokeWidth="3" opacity="0.55" />
                <path d="M 160 440 Q 540 180 920 440" fill="none" stroke="#f59e0b" strokeWidth="6" opacity="0.6" />
                <ellipse cx="230" cy="1180" rx="22" ry={40 + Math.sin(frame * 0.3) * 8} fill="#fde047" opacity="0.75" />
                <ellipse cx="850" cy="1180" rx="22" ry={40 + Math.cos(frame * 0.28) * 8} fill="#fde047" opacity="0.75" />
              </g>
            ) : (
              <g opacity="0.8">
                <rect x="40" y="420" width="160" height="840" fill="#090f1d" stroke={horizonCol} strokeWidth="2" opacity="0.55" />
                <rect x="240" y="540" width="140" height="720" fill="#0d1526" />
                <rect x="700" y="490" width="170" height="770" fill="#0c1322" />
                <rect x="890" y="380" width="150" height="880" fill="#090f1d" stroke={horizonCol} strokeWidth="2" opacity="0.45" />
              </g>
            )}
          </g>

          {/* Animated Articulated Characters */}
          {actorIds.length === 1 && (() => {
            const ch = castMap[actorIds[0]];
            const tr = inferCharacterVisuals(ch, resolvedIdx);
            const gMode = tr.hasFlute && resolvedIdx % 2 === 1 ? "flute_play" : tr.hasBowQuiver ? "bow_hold" : "guiding";
            return (
              <AnimatedStoryActor
                character={ch}
                traits={tr}
                seed={resolvedIdx}
                cx={540}
                cy={framing === "closeup" ? 1130 : 1080}
                scale={2.9 * closeMult}
                facing={resolvedIdx % 2 === 1 ? "left" : "right"}
                frame={frame}
                relFrame={relFrame}
                isSpeaking={isSpeaking}
                speechAmp={speechAmp}
                expression={shot.expression || tr.expression}
                gestureMode={gMode}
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
            const leftScale = (leftSp ? 2.78 : 2.48) * (framing === "over_shoulder" && rightSp ? 0.92 : 1.0);
            const rightScale = (rightSp ? 2.68 : 2.38) * (framing === "over_shoulder" && leftSp ? 0.92 : 1.0);
            return (
              <>
                <AnimatedStoryActor
                  character={leftCh}
                  traits={leftTr}
                  seed={0}
                  cx={355}
                  cy={1075}
                  scale={leftScale}
                  facing="right"
                  frame={frame}
                  relFrame={relFrame}
                  isSpeaking={isSpeaking && leftSp}
                  speechAmp={speechAmp}
                  expression={leftSp ? shot.expression || leftTr.expression : leftTr.expression}
                  gestureMode={leftTr.hasHalo ? "guiding" : "thinking"}
                  uid={uid}
                />
                <AnimatedStoryActor
                  character={rightCh}
                  traits={rightTr}
                  seed={1}
                  cx={735}
                  cy={1130}
                  scale={rightScale}
                  facing="left"
                  frame={frame}
                  relFrame={relFrame}
                  isSpeaking={isSpeaking && rightSp}
                  speechAmp={speechAmp}
                  expression={rightSp ? shot.expression || rightTr.expression : "conflicted"}
                  gestureMode={rightTr.hasBowQuiver ? "bow_hold" : "urgent"}
                  uid={uid}
                />
              </>
            );
          })()}

          <rect x="0" y="1320" width="1080" height="600" fill={`url(#botFade_${uid})`} />
        </svg>
      </div>

      {/* Moving Foreground Embers / Dust / Rain & Volumetric Light Beams */}
      <AnimatedAtmosphereOverlay frame={frame} isGoldMythic={isGoldMythic} isCrimson={isCrimson} />
    </div>
  );
};
