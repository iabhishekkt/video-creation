import React from 'react';
import { useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';

export type CharacterCast = 'alex_cap' | 'sam_spiky' | 'landlord_old';
export type CameraShotAngle =
  | 'medium_center'
  | 'closeup_face'
  | 'over_shoulder_phone'
  | 'side_profile_knock'
  | 'two_shot_doorway';

export type CharacterPose =
  | 'holding_phone'
  | 'pointing'
  | 'shocked'
  | 'thinking'
  | 'door_knock'
  | 'idle_breathing';

export type FacialExpression = 'curious' | 'smirking' | 'hyped' | 'panicked' | 'stern' | 'desperate';

export interface Character25DProps {
  cast?: CharacterCast;
  pose?: CharacterPose;
  expression?: FacialExpression;
  shotAngle?: CameraShotAngle;
  lookX?: number; // -1 (left) to +1 (right)
  lookY?: number; // -1 (up) to +1 (down, e.g. at phone)
  headTilt?: number; // rotation in degrees
  floatingBadges?: Array<{
    text: string;
    color: string;
    position?: 'top_right' | 'top_left' | 'side_right' | 'side_left';
  }>;
}

/**
 * 2.5D Cel-Shaded Articulated Character Rig
 * Supports eye tracking, head rotation, multi-angle camera shots, and cast variations.
 */
export const CharacterStage25D: React.FC<Character25DProps> = ({
  cast = 'alex_cap',
  pose = 'holding_phone',
  expression = 'curious',
  shotAngle = 'medium_center',
  lookX = 0,
  lookY = 0.35, // default looking slightly down at phone
  headTilt = 0,
  floatingBadges = [],
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Breathing & Idle Physics (Sine oscillations)
  const breathY = Math.sin((frame / fps) * 2.5) * 5;
  const chestExpansion = 1 + Math.sin((frame / fps) * 2.5) * 0.015;

  // Auto-Blink Cycle (Every 2.5s = 75 frames; blinks on frames 0..5)
  const blinkCycle = frame % 75;
  const isBlinking = blinkCycle >= 70 && blinkCycle <= 74;

  // Camera Shot Framing presets
  const getCameraTransform = () => {
    switch (shotAngle) {
      case 'closeup_face':
        return 'scale(1.55) translateY(140px)';
      case 'over_shoulder_phone':
        return 'scale(1.28) translate(-110px, 60px) rotate(-3deg)';
      case 'side_profile_knock':
        return 'scale(1.15) translate(-140px, 40px)';
      case 'two_shot_doorway':
        return 'scale(0.95) translateY(20px)';
      case 'medium_center':
      default:
        return 'scale(1.08) translateY(20px)';
    }
  };

  // Color schemes per cast
  const getCastColors = () => {
    switch (cast) {
      case 'sam_spiky':
        return {
          skin: '#FCD34D',
          skinShadow: '#F59E0B',
          outfit: '#DC2626', // Red jacket
          outfitTrim: '#991B1B',
          hair: '#78350F',
          outline: '#1F2937',
        };
      case 'landlord_old':
        return {
          skin: '#E2E8F0',
          skinShadow: '#CBD5E1',
          outfit: '#475569', // Slate suspender shirt
          outfitTrim: '#1E293B',
          hair: '#94A3B8',
          outline: '#0F172A',
        };
      case 'alex_cap':
      default:
        return {
          skin: '#FFFFFF',
          skinShadow: '#CBD5E1',
          outfit: '#374151', // Dark charcoal hoodie
          outfitTrim: '#1F2937',
          hair: '#1E293B', // Dark Cap
          outline: '#0F172A',
        };
    }
  };

  const colors = getCastColors();

  // Eye and Pupil Offsets calculated from lookX / lookY
  const pupilOffsetX = lookX * 14;
  const pupilOffsetY = lookY * 10;

  // Expression Eyebrow Angles
  const getEyebrowOffset = () => {
    switch (expression) {
      case 'panicked':
      case 'desperate':
        return { lRot: 18, rRot: -18, lY: -8, rY: -8 };
      case 'smirking':
      case 'hyped':
        return { lRot: -10, rRot: -4, lY: -4, rY: -10 };
      case 'stern':
        return { lRot: -15, rRot: 15, lY: 4, rY: 4 };
      case 'curious':
      default:
        return { lRot: -6, rRot: 6, lY: 0, rY: 0 };
    }
  };

  const brows = getEyebrowOffset();

  // Non-colliding vertical badge rail coordinates
  // Strictly placed outside the face exclusion zone (x: 220..860, y: 320..960)
  const getBadgeStyle = (idx: number, pos?: string) => {
    const baseTop = 340 + idx * 75;
    if (pos === 'top_left' || pos === 'side_left') {
      return { left: 48, top: baseTop };
    }
    return { right: 48, top: baseTop };
  };

  return (
    <div
      style={{
        position: 'relative',
        width: 1080,
        height: 1200,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Dynamic Camera Shot Container */}
      <div
        style={{
          position: 'relative',
          width: 800,
          height: 1000,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: getCameraTransform(),
          transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* CHARACTER RIG SVG */}
        <svg
          width="620"
          height="820"
          viewBox="0 0 620 820"
          style={{
            transform: `translateY(${breathY}px)`,
            filter: 'drop-shadow(0 25px 50px rgba(0, 0, 0, 0.85))',
          }}
        >
          <defs>
            {/* Cel Shading Gradient */}
            <linearGradient id="celSkinGrad" x1="30%" y1="20%" x2="70%" y2="90%">
              <stop offset="65%" stopColor={colors.skin} />
              <stop offset="100%" stopColor={colors.skinShadow} />
            </linearGradient>

            {/* Phone Screen Glow */}
            <radialGradient id="screenGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#EC4899" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#EC4899" stopOpacity="0.0" />
            </radialGradient>
          </defs>

          {/* 1. TORSO & HOODIE (Zone B Body) */}
          <g transform={`scale(${chestExpansion}) translate(${(1 - chestExpansion) * 310}, 0)`}>
            {/* Hoodie Body Capsule */}
            <path
              d="M 180 500 C 180 430, 440 430, 440 500 L 480 820 L 140 820 Z"
              fill={colors.outfit}
              stroke={colors.outline}
              strokeWidth="10"
              strokeLinejoin="round"
            />
            {/* Collar / Neck Trim */}
            <path
              d="M 230 460 C 270 510, 350 510, 390 460 C 350 480, 270 480, 230 460 Z"
              fill={colors.outfitTrim}
              stroke={colors.outline}
              strokeWidth="6"
            />
          </g>

          {/* 2. ARTICULATED HEAD WITH 2.5D ROTATION & TILT */}
          <g
            transform={`
              translate(${lookX * 18}, ${lookY * 12})
              rotate(${headTilt}, 310, 310)
            `}
          >
            {/* Head Base Sphere */}
            <circle
              cx="310"
              cy="310"
              r="140"
              fill="url(#celSkinGrad)"
              stroke={colors.outline}
              strokeWidth="10"
            />

            {/* Hair / Headgear */}
            {cast === 'alex_cap' && (
              <g id="alex_cap_mesh">
                {/* Cap Dome */}
                <path
                  d="M 175 280 C 185 170, 435 170, 445 280 Z"
                  fill="#1E293B"
                  stroke={colors.outline}
                  strokeWidth="10"
                />
                {/* Cap Visor with Perspective Angle */}
                <ellipse
                  cx="310"
                  cy="290"
                  rx="155"
                  ry="32"
                  fill="#0F172A"
                  stroke={colors.outline}
                  strokeWidth="8"
                />
              </g>
            )}

            {cast === 'sam_spiky' && (
              <g id="sam_spiky_hair">
                <path
                  d="M 170 260 L 210 160 L 250 220 L 310 130 L 370 220 L 410 150 L 450 260 Z"
                  fill={colors.hair}
                  stroke={colors.outline}
                  strokeWidth="10"
                />
              </g>
            )}

            {cast === 'landlord_old' && (
              <g id="landlord_hair">
                {/* Gray side tufts */}
                <path
                  d="M 160 300 C 150 250, 180 230, 200 270 Z"
                  fill={colors.hair}
                  stroke={colors.outline}
                  strokeWidth="8"
                />
                <path
                  d="M 460 300 C 470 250, 440 230, 420 270 Z"
                  fill={colors.hair}
                  stroke={colors.outline}
                  strokeWidth="8"
                />
                {/* Eyeglass rim */}
                <circle cx="260" cy="320" r="32" fill="none" stroke="#F59E0B" strokeWidth="5" />
                <circle cx="360" cy="320" r="32" fill="none" stroke="#F59E0B" strokeWidth="5" />
                <line x1="292" y1="320" x2="328" y2="320" stroke="#F59E0B" strokeWidth="5" />
              </g>
            )}

            {/* EYEBROWS */}
            <g>
              <line
                x1={240}
                y1={270 + brows.lY}
                x2={280}
                y2={270 + brows.lY}
                stroke={colors.outline}
                strokeWidth="7"
                strokeLinecap="round"
                transform={`rotate(${brows.lRot}, 260, ${270 + brows.lY})`}
              />
              <line
                x1={340}
                y1={270 + brows.rY}
                x2={380}
                y2={270 + brows.rY}
                stroke={colors.outline}
                strokeWidth="7"
                strokeLinecap="round"
                transform={`rotate(${brows.rRot}, 360, ${270 + brows.rY})`}
              />
            </g>

            {/* EYES & BLINKING */}
            {isBlinking ? (
              // Closed Eyelids
              <g>
                <path
                  d="M 240 320 Q 260 330 280 320"
                  fill="none"
                  stroke={colors.outline}
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M 340 320 Q 360 330 380 320"
                  fill="none"
                  stroke={colors.outline}
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </g>
            ) : (
              // Open Sclera & Pupils with Eye-Tracking Look Vectors
              <g>
                {/* Left Eye */}
                <ellipse cx="260" cy="320" rx="20" ry="24" fill="#FFFFFF" stroke={colors.outline} strokeWidth="6" />
                <circle
                  cx={260 + pupilOffsetX}
                  cy={320 + pupilOffsetY}
                  r="9"
                  fill="#0F172A"
                />
                {/* Right Eye */}
                <ellipse cx="360" cy="320" rx="20" ry="24" fill="#FFFFFF" stroke={colors.outline} strokeWidth="6" />
                <circle
                  cx={360 + pupilOffsetX}
                  cy={320 + pupilOffsetY}
                  r="9"
                  fill="#0F172A"
                />
              </g>
            )}

            {/* MOUTH (Dynamic by Expression) */}
            <g>
              {expression === 'panicked' || expression === 'desperate' ? (
                // Open O-gasp
                <ellipse cx="310" cy="385" rx="18" ry="24" fill="#991B1B" stroke={colors.outline} strokeWidth="6" />
              ) : expression === 'smirking' || expression === 'hyped' ? (
                // Confident smirk
                <path
                  d="M 285 380 Q 320 405 345 375"
                  fill="none"
                  stroke={colors.outline}
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              ) : (
                // Curious small rounded mouth
                <circle cx="310" cy="380" r="10" fill="#1F2937" stroke={colors.outline} strokeWidth="4" />
              )}
            </g>
          </g>

          {/* 3. ARMS & PROPS (Phone / Knocking / Pointing) */}
          {pose === 'holding_phone' && (
            <g id="holding_phone_hands">
              {/* Smartphone Chassis */}
              <rect
                x="250"
                y="520"
                width="120"
                height="210"
                rx="22"
                fill="#0F172A"
                stroke="#334155"
                strokeWidth="7"
              />
              {/* Screen Glow */}
              <rect x="260" y="535" width="100" height="180" rx="14" fill="#1E293B" />
              <rect x="285" y="580" width="50" height="50" rx="12" fill="#EC4899" />
              <circle cx="310" cy="605" r="70" fill="url(#screenGlow)" />

              {/* Hands / Thumbs wrapping phone */}
              <ellipse
                cx="240"
                cy="640"
                rx="35"
                ry="55"
                fill={colors.skin}
                stroke={colors.outline}
                strokeWidth="8"
              />
              <ellipse
                cx="380"
                cy="640"
                rx="35"
                ry="55"
                fill={colors.skin}
                stroke={colors.outline}
                strokeWidth="8"
              />
            </g>
          )}

          {pose === 'door_knock' && (
            <g id="door_knock_arm">
              {/* Raised clenched fist knocking right */}
              <path
                d="M 380 540 C 440 500, 480 440, 520 430"
                fill="none"
                stroke={colors.outfit}
                strokeWidth="48"
                strokeLinecap="round"
              />
              <circle cx="530" cy="425" r="32" fill={colors.skin} stroke={colors.outline} strokeWidth="7" />
            </g>
          )}

          {pose === 'pointing' && (
            <g id="pointing_arm">
              <path
                d="M 380 540 C 440 510, 500 480, 550 460"
                fill="none"
                stroke={colors.outfit}
                strokeWidth="44"
                strokeLinecap="round"
              />
              <circle cx="560" cy="455" r="26" fill={colors.skin} stroke={colors.outline} strokeWidth="6" />
            </g>
          )}
        </svg>
      </div>

      {/* NON-COLLIDING VERTICAL BADGE STACK RAIL */}
      {floatingBadges.map((badge, idx) => {
        const badgePos = getBadgeStyle(idx, badge.position);
        return (
          <div
            key={`char-badge-${idx}`}
            style={{
              position: 'absolute',
              ...badgePos,
              padding: '10px 22px',
              borderRadius: 16,
              backgroundColor: 'rgba(11, 16, 28, 0.94)',
              border: `2px solid ${badge.color}`,
              boxShadow: `0 12px 30px rgba(0, 0, 0, 0.8), 0 0 18px ${badge.color}33`,
              backdropFilter: 'blur(12px)',
              zIndex: 75,
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <span
              style={{
                fontFamily: '"JetBrains Mono", Courier, monospace',
                fontSize: 18,
                fontWeight: 900,
                color: badge.color,
                letterSpacing: 1.5,
              }}
            >
              {badge.text.toUpperCase()}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Corner Presenter: Compact 2.5D narrator avatar positioned in the corner of data/chart slides
 */
export const CornerPresenter: React.FC<{
  cast?: CharacterCast;
  expression?: FacialExpression;
  side?: 'left' | 'right';
}> = ({ cast = 'alex_cap', expression = 'smirking', side = 'right' }) => {
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 180,
        [side]: 30,
        width: 240,
        height: 240,
        zIndex: 60,
        transform: side === 'left' ? 'scaleX(-1)' : 'none',
      }}
    >
      <CharacterStage25D
        cast={cast}
        expression={expression}
        shotAngle="closeup_face"
        lookX={side === 'right' ? -0.4 : 0.4}
        lookY={0}
      />
    </div>
  );
};
