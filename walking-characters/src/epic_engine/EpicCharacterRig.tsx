import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type CharacterPreset =
  | 'hanuman'
  | 'lakshman'
  | 'ram'
  | 'indrajit'
  | 'jambavan'
  | 'vanara_warrior';

export type CharacterPose =
  | 'standing'
  | 'flying'
  | 'lying_unconscious'
  | 'meditating';

export type CharacterAction =
  | 'idle'
  | 'shoot_bow'
  | 'lift_mountain'
  | 'hold_torch'
  | 'hold_mace'
  | 'break_spear'
  | 'cheering';

export interface EpicCharacterProps {
  preset: CharacterPreset;
  pose?: CharacterPose;
  action?: CharacterAction;
  scale?: number;
  flipX?: boolean;
  lookTarget?: { x: number; y: number };
  multiHeadCount?: 1 | 10;
  customLeftArmAngle?: number;
  customRightArmAngle?: number;
  style?: React.CSSProperties;
}

export const EpicCharacterRig: React.FC<EpicCharacterProps> = ({
  preset = 'hanuman',
  pose = 'standing',
  action = 'idle',
  scale = 1.0,
  flipX = false,
  lookTarget = { x: 0, y: 0 },
  multiHeadCount = 1,
  customLeftArmAngle,
  customRightArmAngle,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Natural subtle breathing cycle
  const breath = Math.sin((frame / fps) * Math.PI * 1.5) * 3;
  const haloRotate = frame * 0.8; // Rotating golden chakra rays

  // Preset Colors & Attributes
  const palette = getCharacterPalette(preset);

  // Pose Transformations
  let poseRotation = 0;
  let poseTranslateY = 0;
  let poseTranslateX = 0;

  if (pose === 'flying') {
    poseRotation = -26 + Math.sin(frame * 0.1) * 3;
    poseTranslateY = Math.sin(frame * 0.12) * 16;
  } else if (pose === 'lying_unconscious') {
    poseRotation = -90;
    poseTranslateY = 120;
    poseTranslateX = -40;
  }

  // Eye Gaze
  const pupilX = Math.max(-6, Math.min(6, lookTarget.x * 6));
  const pupilY = Math.max(-4, Math.min(4, lookTarget.y * 4));

  // Arm Angles based on Action
  let leftShoulderDeg = customLeftArmAngle ?? 20;
  let leftElbowDeg = 15;
  let rightShoulderDeg = customRightArmAngle ?? -20;
  let rightElbowDeg = -15;

  if (action === 'lift_mountain') {
    // Both arms raised high supporting the mountain
    leftShoulderDeg = -135 + breath * 0.5;
    leftElbowDeg = -25;
    rightShoulderDeg = -135 + breath * 0.5;
    rightElbowDeg = 25;
  } else if (action === 'shoot_bow') {
    // Left arm extends holding bow, right arm pulls bowstring
    leftShoulderDeg = -65;
    leftElbowDeg = 10;
    rightShoulderDeg = -25;
    rightElbowDeg = 85;
  } else if (action === 'hold_mace') {
    // Right arm grips mace over shoulder
    rightShoulderDeg = -85;
    rightElbowDeg = -40;
    leftShoulderDeg = 25;
  } else if (action === 'hold_torch') {
    rightShoulderDeg = -75;
    rightElbowDeg = -30;
  } else if (action === 'cheering') {
    leftShoulderDeg = -125 + Math.sin(frame * 0.25) * 10;
    rightShoulderDeg = -125 + Math.cos(frame * 0.25) * 10;
  }

  return (
    <div
      style={{
        display: 'inline-block',
        position: 'relative',
        transform: `scale(${scale}) scaleX(${flipX ? -1 : 1}) translate(${poseTranslateX}px, ${poseTranslateY}px) rotate(${poseRotation}deg)`,
        transformOrigin: '50% 80%',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 500 750"
        width="500"
        height="750"
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Golden Crown & Ornament Gradient */}
          <linearGradient id="goldGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          {/* Deep Royal Silk Gradient */}
          <linearGradient id="dhotiGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.dhotiColor1} />
            <stop offset="100%" stopColor={palette.dhotiColor2} />
          </linearGradient>

          {/* Divine Skin Gradient */}
          <linearGradient id="skinGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.skinColor1} />
            <stop offset="100%" stopColor={palette.skinColor2} />
          </linearGradient>

          {/* Sacred Golden Halo Glow */}
          <filter id="haloGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="10" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* ============================================================== */}
        {/* 1. SACRED GOLDEN HALO / CHAKRA (Behind Head)                  */}
        {/* ============================================================== */}
        {palette.hasHalo && (
          <g transform="translate(250, 160)" filter="url(#haloGlow)">
            {/* Outer Radiance Glow */}
            <circle cx="0" cy="0" r="115" fill="#FEF08A" opacity="0.16" />
            {/* Rotating 16 Rays */}
            <g transform={`rotate(${haloRotate})`}>
              {Array.from({ length: 16 }).map((_, i) => (
                <polygon
                  key={`ray-${i}`}
                  points="-4,-95 4,-95 0,-128"
                  fill="#FACC15"
                  opacity="0.85"
                  transform={`rotate(${(i * 360) / 16})`}
                />
              ))}
              {/* Concentric Golden Rings */}
              <circle cx="0" cy="0" r="95" fill="none" stroke="#FDE047" strokeWidth="3" />
              <circle
                cx="0"
                cy="0"
                r="86"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            </g>
          </g>
        )}

        {/* ============================================================== */}
        {/* 2. HANUMAN'S TAIL (Curling Upwards with Sacred Bell)          */}
        {/* ============================================================== */}
        {preset === 'hanuman' && (
          <g transform="translate(250, 480)">
            <path
              d="M -50 0 C -180 30, -220 -180, -130 -290 C -70 -360, -20 -330, -50 -260 C -70 -220, -110 -180, -90 -80 C -80 -20, -40 20, 0 10"
              fill="none"
              stroke="#D97706"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {/* Golden Bell at Tail Tip */}
            <g transform="translate(-40, -265)">
              <circle cx="0" cy="0" r="12" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
              <polygon points="-8,4 8,4 0,16" fill="#FACC15" />
            </g>
          </g>
        )}

        {/* ============================================================== */}
        {/* 3. MULTI-HEADS FOR RAVANA (10 Heads Fan Out Symmetrically)     */}
        {/* ============================================================== */}
        {multiHeadCount === 10 && (
          <g>
            {[-4, -3, -2, -1, 1, 2, 3, 4, 5].map((idx) => {
              const hX = 250 + idx * 46;
              const hY = 175 + Math.abs(idx) * 14;
              return (
                <g key={`head-${idx}`} transform={`translate(${hX}, ${hY}) scale(0.68)`}>
                  {/* Miniature Crown */}
                  <polygon points="-28,-20 28,-20 0,-70" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
                  <circle cx="0" cy="0" r="28" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="2" />
                  {/* Red Eye Glow */}
                  <circle cx="-10" cy="-2" r="3" fill="#EF4444" />
                  <circle cx="10" cy="-2" r="3" fill="#EF4444" />
                  {/* Mustache */}
                  <path d="M -16 12 Q 0 18 16 12" stroke="#1E293B" strokeWidth="3" fill="none" />
                </g>
              );
            })}
          </g>
        )}

        {/* ============================================================== */}
        {/* 4. LEGS, DHOTI & FEET                                         */}
        {/* ============================================================== */}
        <g transform="translate(250, 470)">
          {/* Pleated Royal Dhoti */}
          <path
            d="M -75 0 C -85 110, -70 190, -45 230 L -15 230 C -25 180, -30 110, -10 30 L 10 30 C 30 110, 25 180, 15 230 L 45 230 C 70 190, 85 110, 75 0 Z"
            fill="url(#dhotiGradient)"
            stroke="#78350F"
            strokeWidth="3.5"
          />
          {/* Central Golden Pleat / Patka */}
          <path
            d="M -22 0 L 22 0 L 14 210 L -14 210 Z"
            fill="url(#goldGradient)"
            stroke="#78350F"
            strokeWidth="2.5"
          />
          {/* Golden Waist Belt / Kamarbandh */}
          <rect x="-78" y="-12" width="156" height="24" rx="8" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="3" />
          <circle cx="0" cy="0" r="14" fill="#DC2626" stroke="#FEF08A" strokeWidth="2" />

          {/* Left Foot */}
          <g transform="translate(-32, 230)">
            <ellipse cx="0" cy="12" rx="16" ry="10" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="2.5" />
            {/* Golden Anklet (Payal) */}
            <rect x="-14" y="0" width="28" height="6" rx="2" fill="url(#goldGradient)" />
          </g>

          {/* Right Foot */}
          <g transform="translate(32, 230)">
            <ellipse cx="0" cy="12" rx="16" ry="10" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="2.5" />
            <rect x="-14" y="0" width="28" height="6" rx="2" fill="url(#goldGradient)" />
          </g>
        </g>

        {/* ============================================================== */}
        {/* 5. TORSO, ARMOR & CHEST ORNAMENTS                            */}
        {/* ============================================================== */}
        <g transform={`translate(250, ${350 + breath})`}>
          {/* Main Torso Block */}
          <path
            d="M -75 -70 C -70 50, -60 110, -50 120 L 50 120 C 60 110, 70 50, 75 -70 Z"
            fill="url(#skinGradient)"
            stroke="#78350F"
            strokeWidth="3.5"
          />

          {/* Golden Shoulder Pauldrons */}
          <ellipse cx="-80" cy="-65" rx="30" ry="18" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="3" />
          <ellipse cx="80" cy="-65" rx="30" ry="18" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="3" />

          {/* Diagonal Silk Sash (Uttariya) */}
          <path
            d="M -75 -65 Q 0 20 50 120 L 68 120 Q 15 10 -60 -75 Z"
            fill={palette.sashColor}
            opacity="0.9"
            stroke="#78350F"
            strokeWidth="2"
          />

          {/* Sacred Pearl & Rudraksha Mala Garland */}
          <path
            d="M -45 -55 Q 0 45 45 -55"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="5"
            strokeDasharray="8 6"
          />
          <circle cx="0" cy="28" r="8" fill="#DC2626" stroke="#FEF08A" strokeWidth="2" />
        </g>

        {/* ============================================================== */}
        {/* 6. LEFT ARM (Joint Pivoted at Shoulder: 175, 290)              */}
        {/* ============================================================== */}
        <g transform={`translate(175, ${290 + breath}) rotate(${leftShoulderDeg})`}>
          {/* Upper Arm */}
          <path d="M -16 0 L 16 0 L 12 95 L -12 95 Z" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="3" />
          {/* Golden Bicep Band (Bajuband) */}
          <rect x="-18" y="32" width="36" height="12" rx="4" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />

          {/* Forearm & Hand Pivoted at Elbow (0, 95) */}
          <g transform={`translate(0, 95) rotate(${leftElbowDeg})`}>
            <path d="M -13 0 L 13 0 L 10 90 L -10 90 Z" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="3" />
            {/* Golden Wrist Bracelet (Kada) */}
            <rect x="-15" y="70" width="30" height="10" rx="3" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
            {/* Hand / Fist */}
            <circle cx="0" cy="98" r="14" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="2.5" />

            {/* ACTION PROP: Celestial Bow held in Left Hand */}
            {action === 'shoot_bow' && (
              <g transform="translate(0, 98) rotate(-45)">
                <path
                  d="M -8 -180 Q -60 0 -8 180"
                  fill="none"
                  stroke="url(#goldGradient)"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <line x1="-8" y1="-180" x2="-8" y2="180" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 3" />
              </g>
            )}

            {/* ACTION PROP: Mountain Peak (Lift Mountain) */}
            {action === 'lift_mountain' && (
              <g transform="translate(75, 80) scale(1.1)">
                {/* The Celestial Sanjeevani Mountain Peak */}
                <polygon
                  points="0,-220 180,60 -180,60"
                  fill="#1E293B"
                  stroke="url(#goldGradient)"
                  strokeWidth="8"
                />
                {/* Mountain Snow & Golden Divine Ridges */}
                <polygon points="0,-220 50,-120 20,-100 -20,-110 -50,-130" fill="#F8FAFC" />
                <path
                  d="M -120 30 Q -60 -40 0 -160 Q 60 -50 120 30"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="5"
                />
                {/* Glowing Golden Herbs on Mountain Slopes */}
                {[
                  { cx: -45, cy: -30 },
                  { cx: 35, cy: -50 },
                  { cx: -75, cy: 10 },
                  { cx: 65, cy: 0 },
                ].map((hb, hIdx) => (
                  <g key={`herb-${hIdx}`} transform={`translate(${hb.cx}, ${hb.cy})`}>
                    <circle cx="0" cy="0" r="12" fill="#22C55E" opacity="0.85" filter="url(#haloGlow)" />
                    <circle cx="0" cy="0" r="6" fill="#FACC15" />
                  </g>
                ))}
              </g>
            )}
          </g>
        </g>

        {/* ============================================================== */}
        {/* 7. RIGHT ARM (Joint Pivoted at Shoulder: 325, 290)             */}
        {/* ============================================================== */}
        <g transform={`translate(325, ${290 + breath}) rotate(${rightShoulderDeg})`}>
          {/* Upper Arm */}
          <path d="M -16 0 L 16 0 L 12 95 L -12 95 Z" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="3" />
          <rect x="-18" y="32" width="36" height="12" rx="4" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />

          {/* Forearm & Hand Pivoted at Elbow (0, 95) */}
          <g transform={`translate(0, 95) rotate(${rightElbowDeg})`}>
            <path d="M -13 0 L 13 0 L 10 90 L -10 90 Z" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="3" />
            <rect x="-15" y="70" width="30" height="10" rx="3" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
            <circle cx="0" cy="98" r="14" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="2.5" />

            {/* ACTION PROP: Golden Gada (Mace) for Hanuman */}
            {action === 'hold_mace' && (
              <g transform="translate(0, 95) rotate(-35)">
                {/* Mace Handle */}
                <line x1="0" y1="-120" x2="0" y2="120" stroke="url(#goldGradient)" strokeWidth="12" strokeLinecap="round" />
                {/* Mace Fluted Head */}
                <ellipse cx="0" cy="-120" rx="42" ry="46" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="4" />
                <circle cx="0" cy="-120" r="16" fill="#DC2626" />
                {/* Spire */}
                <polygon points="-8,-160 8,-160 0,-185" fill="#FACC15" />
              </g>
            )}

            {/* ACTION PROP: Flaming Torch */}
            {action === 'hold_torch' && (
              <g transform="translate(0, 95)">
                <rect x="-6" y="-80" width="12" height="120" rx="4" fill="#78350F" stroke="#451A03" strokeWidth="2" />
                {/* Flame */}
                <path
                  d="M 0 -80 C -25 -110, -15 -145, 0 -170 C 15 -145, 25 -110, 0 -80 Z"
                  fill="#F59E0B"
                  filter="url(#haloGlow)"
                />
                <circle cx="0" cy="-115" r="14" fill="#FEF08A" />
              </g>
            )}

            {/* ACTION PROP: Glowing Arrow (Shoot Bow) */}
            {action === 'shoot_bow' && (
              <g transform="translate(0, 95)">
                <line x1="-160" y1="0" x2="60" y2="0" stroke="#FDE047" strokeWidth="5" />
                <polygon points="60,-10 80,0 60,10" fill="#EF4444" />
              </g>
            )}
          </g>
        </g>

        {/* ============================================================== */}
        {/* 8. MAIN HEAD, ORNATE MUKUT & DIVINE FACE                       */}
        {/* ============================================================== */}
        <g transform={`translate(250, ${180 + breath * 0.6})`}>
          {/* Head Base */}
          <circle cx="0" cy="0" r="48" fill="url(#skinGradient)" stroke="#78350F" strokeWidth="3.5" />

          {/* Monkey Jaw / Muzzle (Hanuman specific) */}
          {preset === 'hanuman' && (
            <ellipse cx="0" cy="18" rx="34" ry="24" fill="#FDE68A" stroke="#78350F" strokeWidth="3" />
          )}

          {/* Kundal (Golden Hoop Earrings) */}
          <ellipse cx="-48" cy="8" rx="8" ry="14" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
          <ellipse cx="48" cy="8" rx="8" ry="14" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />

          {/* Forehead Sacred Tilak */}
          <g transform="translate(0, -18)">
            {/* U-Shape Tilak */}
            <path d="M -10 -15 L -10 5 Q 0 16 10 5 L 10 -15" fill="none" stroke="#FEF08A" strokeWidth="3" />
            {/* Red Kumkum / Chandan Dot */}
            <circle cx="0" cy="2" r="4.5" fill="#DC2626" />
          </g>

          {/* Expressive Arched Eyebrows */}
          <path d="M -30 -14 Q -18 -24 -6 -14" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 6 -14 Q 18 -24 30 -14" fill="none" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />

          {/* Almond Shaped Eyes */}
          {/* Left Eye */}
          <g transform="translate(-18, -4)">
            <ellipse cx="0" cy="0" rx="11" ry="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx={pupilX} cy={pupilY} r="4" fill="#1E293B" />
            <circle cx={pupilX - 1.5} cy={pupilY - 1.5} r="1.5" fill="#FFFFFF" />
          </g>
          {/* Right Eye */}
          <g transform="translate(18, -4)">
            <ellipse cx="0" cy="0" rx="11" ry="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
            <circle cx={pupilX} cy={pupilY} r="4" fill="#1E293B" />
            <circle cx={pupilX - 1.5} cy={pupilY - 1.5} r="1.5" fill="#FFFFFF" />
          </g>

          {/* Nose */}
          <path d="M 0 -2 L -3 10 L 3 10" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />

          {/* Serene / Powerful Smile */}
          <path d="M -14 26 Q 0 34 14 26" fill="none" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />

          {/* ORNATE MULTI-TIER MUKUT (CROWN) */}
          <g transform="translate(0, -42)">
            {/* Crown Base Band */}
            <rect x="-46" y="-8" width="92" height="16" rx="5" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2.5" />
            {/* Crown Ruby Jewels */}
            <circle cx="-24" cy="0" r="4" fill="#DC2626" />
            <circle cx="0" cy="0" r="5" fill="#059669" />
            <circle cx="24" cy="0" r="4" fill="#DC2626" />
            {/* Crown Spire 1 (Center Tall) */}
            <polygon points="-12,-8 12,-8 0,-70" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2.5" />
            {/* Crown Spire 2 (Left) */}
            <polygon points="-36,-8 -12,-8 -24,-48" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
            {/* Crown Spire 3 (Right) */}
            <polygon points="12,-8 36,-8 24,-48" fill="url(#goldGradient)" stroke="#78350F" strokeWidth="2" />
            {/* Top Jewel Orb */}
            <circle cx="0" cy="-70" r="5" fill="#FEF08A" stroke="#78350F" strokeWidth="1.5" />
          </g>
        </g>
      </svg>
    </div>
  );
};

// Character Presets Palettes
function getCharacterPalette(preset: CharacterPreset) {
  switch (preset) {
    case 'hanuman':
      return {
        skinColor1: '#F59E0B',
        skinColor2: '#D97706',
        dhotiColor1: '#DC2626',
        dhotiColor2: '#991B1B',
        sashColor: '#FBBF24',
        hasHalo: true,
      };
    case 'ram':
      return {
        skinColor1: '#60A5FA',
        skinColor2: '#2563EB',
        dhotiColor1: '#FBBF24',
        dhotiColor2: '#D97706',
        sashColor: '#F59E0B',
        hasHalo: true,
      };
    case 'lakshman':
      return {
        skinColor1: '#FDE68A',
        skinColor2: '#F59E0B',
        dhotiColor1: '#F59E0B',
        dhotiColor2: '#B45309',
        sashColor: '#38BDF8',
        hasHalo: true,
      };
    case 'indrajit':
      return {
        skinColor1: '#D97706',
        skinColor2: '#92400E',
        dhotiColor1: '#1E293B',
        dhotiColor2: '#0F172A',
        sashColor: '#EF4444',
        hasHalo: false,
      };
    case 'jambavan':
      return {
        skinColor1: '#475569',
        skinColor2: '#334155',
        dhotiColor1: '#78350F',
        dhotiColor2: '#451A03',
        sashColor: '#FDE047',
        hasHalo: false,
      };
    case 'vanara_warrior':
    default:
      return {
        skinColor1: '#F59E0B',
        skinColor2: '#B45309',
        dhotiColor1: '#EA580C',
        dhotiColor2: '#9A3412',
        sashColor: '#FBBF24',
        hasHalo: false,
      };
  }
}
