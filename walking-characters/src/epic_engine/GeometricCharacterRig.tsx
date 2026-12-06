import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type GeometricCharacterPreset =
  | 'hanuman'
  | 'lakshman'
  | 'ram'
  | 'indrajit'
  | 'ravana'
  | 'jambavan'
  | 'vanara_warrior';

export type GeometricCharacterPose =
  | 'standing'
  | 'flying'
  | 'lying_unconscious'
  | 'commanding';

export type GeometricCharacterAction =
  | 'idle'
  | 'lift_mountain'
  | 'shoot_bow'
  | 'hold_mace'
  | 'break_spear'
  | 'throw_demon'
  | 'cheering';

export interface GeometricCharacterProps {
  preset: GeometricCharacterPreset;
  pose?: GeometricCharacterPose;
  action?: GeometricCharacterAction;
  scale?: number;
  flipX?: boolean;
  lookTarget?: { x: number; y: number };
  multiHeadCount?: 1 | 10;
  customLeftArmAngle?: number;
  customRightArmAngle?: number;
  highlightAura?: boolean;
  style?: React.CSSProperties;
}

export const GeometricCharacterRig: React.FC<GeometricCharacterProps> = ({
  preset = 'hanuman',
  pose = 'standing',
  action = 'idle',
  scale = 1.0,
  flipX = false,
  lookTarget = { x: 0, y: 0 },
  multiHeadCount = 1,
  customLeftArmAngle,
  customRightArmAngle,
  highlightAura = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Natural subtle breathing cycle (2-3px vertical oscillation)
  const breath = Math.sin((frame / fps) * Math.PI * 1.6) * 2.5;
  const haloRotate = frame * 0.75; // Rotating golden chakra rays

  // Preset Colors & Attributes
  const palette = getGeometricPalette(preset);

  // Pose Transformations
  let poseRotation = 0;
  let poseTranslateY = 0;
  let poseTranslateX = 0;

  if (pose === 'flying') {
    poseRotation = -24 + Math.sin(frame * 0.1) * 3;
    poseTranslateY = Math.sin(frame * 0.12) * 14;
  } else if (pose === 'lying_unconscious') {
    poseRotation = 90;
    poseTranslateY = 70;
    poseTranslateX = 20;
  } else if (pose === 'commanding') {
    poseTranslateY = -4;
  }

  // Eye Gaze
  const pupilX = Math.max(-4, Math.min(4, lookTarget.x * 4));
  const pupilY = Math.max(-3, Math.min(3, lookTarget.y * 3));

  // Arm Angles based on Action
  let leftShoulderDeg = customLeftArmAngle ?? 16;
  let leftElbowDeg = 12;
  let rightShoulderDeg = customRightArmAngle ?? -16;
  let rightElbowDeg = -12;

  if (action === 'lift_mountain') {
    leftShoulderDeg = -138 + breath * 0.4;
    leftElbowDeg = -24;
    rightShoulderDeg = -138 + breath * 0.4;
    rightElbowDeg = 24;
  } else if (action === 'shoot_bow') {
    leftShoulderDeg = -68;
    leftElbowDeg = 8;
    rightShoulderDeg = -22;
    rightElbowDeg = 82;
  } else if (action === 'hold_mace') {
    rightShoulderDeg = -88;
    rightElbowDeg = -38;
    leftShoulderDeg = 24;
  } else if (action === 'break_spear') {
    leftShoulderDeg = -42;
    leftElbowDeg = 55;
    rightShoulderDeg = -42;
    rightElbowDeg = -55;
  } else if (action === 'throw_demon') {
    rightShoulderDeg = -120 + Math.sin(frame * 0.2) * 15;
    rightElbowDeg = 45;
    leftShoulderDeg = 30;
  } else if (action === 'cheering') {
    leftShoulderDeg = -128 + Math.sin(frame * 0.22) * 8;
    rightShoulderDeg = -128 + Math.cos(frame * 0.22) * 8;
  }

  // Spear Breaking Progress (for break_spear action)
  const spearSnapProgress = spring({
    frame: frame % 60,
    fps,
    config: { damping: 14, stiffness: 220 },
  });

  return (
    <div
      style={{
        display: 'inline-block',
        position: 'relative',
        transform: `scale(${scale}) scaleX(${flipX ? -1 : 1}) translate(${poseTranslateX}px, ${poseTranslateY}px) rotate(${poseRotation}deg)`,
        transformOrigin: '50% 85%',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 240 420"
        width="240"
        height="420"
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Sacred Golden Mukut Gradient */}
          <linearGradient id={`goldGrad-${preset}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>

          {/* Dhoti Silk Gradient */}
          <linearGradient id={`dhotiGrad-${preset}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.dhotiColor1} />
            <stop offset="100%" stopColor={palette.dhotiColor2} />
          </linearGradient>

          {/* Skin Gradient */}
          <linearGradient id={`skinGrad-${preset}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.skinColor1} />
            <stop offset="100%" stopColor={palette.skinColor2} />
          </linearGradient>

          {/* Armor Gradient */}
          <linearGradient id={`armorGrad-${preset}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.armorColor1} />
            <stop offset="100%" stopColor={palette.armorColor2} />
          </linearGradient>

          {/* Mountain Glow */}
          <linearGradient id="mtnGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="40%" stopColor="#059669" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>

          {/* Sacred Halo Glow Filter */}
          <filter id={`haloGlow-${preset}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* ============================================================== */}
        {/* FLOOR SHADOW (Base of 240x420 Grid)                             */}
        {/* ============================================================== */}
        {pose !== 'flying' && (
          <ellipse
            cx="120"
            cy="382"
            rx="52"
            ry="9"
            fill="#000000"
            opacity="0.28"
          />
        )}

        {/* ============================================================== */}
        {/* 1. SACRED HALO / CHAKRA (Centered at cx=120, cy=100, r=68)      */}
        {/* ============================================================== */}
        {palette.hasHalo && (
          <g
            transform={`translate(120, ${100 + breath * 0.3})`}
            filter={`url(#haloGlow-${preset})`}
          >
            <circle cx="0" cy="0" r="68" fill="#FEF08A" opacity="0.14" />
            <g transform={`rotate(${haloRotate})`}>
              {Array.from({ length: 12 }).map((_, i) => (
                <polygon
                  key={`ray-${i}`}
                  points="-2,-54 2,-54 0,-68"
                  fill="#FACC15"
                  opacity="0.85"
                  transform={`rotate(${(i * 360) / 12})`}
                />
              ))}
              <circle cx="0" cy="0" r="54" fill="none" stroke="#FDE047" strokeWidth="2.2" />
              <circle
                cx="0"
                cy="0"
                r="46"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            </g>
          </g>
        )}

        {/* ============================================================== */}
        {/* 2. HANUMAN'S SACRED CURLING TAIL                               */}
        {/* ============================================================== */}
        {preset === 'hanuman' && (
          <g transform={`translate(120, ${270 + breath * 0.5})`}>
            <path
              d="M -22 0 C -90 15, -110 -90, -65 -145 C -35 -180, -10 -165, -25 -130 C -35 -110, -55 -90, -45 -40 C -40 -10, -20 10, 0 5"
              fill="none"
              stroke="#D97706"
              strokeWidth="10"
              strokeLinecap="round"
            />
            {/* Golden Bell at Tail Tip */}
            <g transform="translate(-20, -132)">
              <circle cx="0" cy="0" r="5" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
              <line x1="0" y1="5" x2="0" y2="8" stroke="#FACC15" strokeWidth="1.5" />
            </g>
          </g>
        )}

        {/* ============================================================== */}
        {/* 3. MULTI-HEAD ARRAY (Ravana 10 Heads)                           */}
        {/* ============================================================== */}
        {multiHeadCount === 10 && (
          <g opacity="0.82">
            {[-4, -3, -2, -1, 1, 2, 3, 4].map((i) => {
              const xOff = 120 + i * 16;
              const yOff = 100 + Math.abs(i) * 3 + breath;
              return (
                <g
                  key={`ravana-head-${i}`}
                  transform={`translate(${xOff}, ${yOff}) scale(0.68)`}
                  transformOrigin="0 0"
                >
                  {/* Miniature Satellite Crown */}
                  <polygon
                    points="0,-52 -10,-24 10,-24"
                    fill={`url(#goldGrad-${preset})`}
                    stroke="#78350F"
                    strokeWidth="1"
                  />
                  {/* Satellite Head */}
                  <circle
                    cx="0"
                    cy="0"
                    r="20"
                    fill={`url(#skinGrad-${preset})`}
                    stroke="#1E293B"
                    strokeWidth="1.5"
                  />
                  {/* Satellite Glowing Red Eyes */}
                  <ellipse cx="-7" cy="-2" rx="3.5" ry="2" fill="#EF4444" />
                  <ellipse cx="7" cy="-2" rx="3.5" ry="2" fill="#EF4444" />
                </g>
              );
            })}
          </g>
        )}

        {/* ============================================================== */}
        {/* 4. LEGS & PLEATED DHOTI (Lower Body on Grid)                    */}
        {/* ============================================================== */}
        <g id="lower-body">
          {/* Calves & Feet */}
          <rect
            x="94"
            y="335"
            width="16"
            height="36"
            rx="6"
            fill={`url(#skinGrad-${preset})`}
            stroke="#1E293B"
            strokeWidth="1.2"
          />
          <rect
            x="130"
            y="335"
            width="16"
            height="36"
            rx="6"
            fill={`url(#skinGrad-${preset})`}
            stroke="#1E293B"
            strokeWidth="1.2"
          />
          {/* Golden Anklets (Kada/Payal) */}
          <rect
            x="92"
            y="360"
            width="20"
            height="5"
            rx="2"
            fill={`url(#goldGrad-${preset})`}
          />
          <rect
            x="128"
            y="360"
            width="20"
            height="5"
            rx="2"
            fill={`url(#goldGrad-${preset})`}
          />

          {/* Symmetrical Pleated Dhoti Polygon */}
          <polygon
            points="94,242 146,242 156,335 126,335 120,275 114,335 84,335"
            fill={`url(#dhotiGrad-${preset})`}
            stroke="#78350F"
            strokeWidth="1.6"
          />
          {/* Dhoti Pleats Detail Lines */}
          <line x1="110" y1="248" x2="104" y2="330" stroke="#FDE047" strokeWidth="1" opacity="0.6" />
          <line x1="120" y1="244" x2="120" y2="275" stroke="#FDE047" strokeWidth="1.5" opacity="0.8" />
          <line x1="130" y1="248" x2="136" y2="330" stroke="#FDE047" strokeWidth="1" opacity="0.6" />

          {/* Gold Waistband (Kamarbandh) */}
          <rect
            x="90"
            y="232"
            width="60"
            height="12"
            rx="4"
            fill={`url(#goldGrad-${preset})`}
            stroke="#78350F"
            strokeWidth="1.2"
          />
          {/* Center Gem on Belt */}
          <circle cx="120" cy="238" r="3.5" fill="#EF4444" stroke="#78350F" strokeWidth="0.8" />
        </g>

        {/* ============================================================== */}
        {/* 5. V-TAPERED TORSO & CHEST ARMOR                                */}
        {/* ============================================================== */}
        <g id="torso" transform={`translate(0, ${breath})`}>
          {/* V-Tapered Torso Trapezoid */}
          <polygon
            points="76,134 164,134 146,236 94,236"
            fill={`url(#armorGrad-${preset})`}
            stroke="#78350F"
            strokeWidth="1.8"
          />

          {/* Chest Pec Plate Division Line */}
          <path
            d="M 120 144 L 120 200 M 96 172 Q 120 184 144 172"
            fill="none"
            stroke="#B45309"
            strokeWidth="1.5"
            opacity="0.7"
          />

          {/* Yajnopavita (Sacred Golden Thread across torso) */}
          <path
            d="M 86 136 Q 120 190 142 234"
            fill="none"
            stroke="#FDE047"
            strokeWidth="2.2"
            strokeDasharray="4 2"
          />

          {/* Pearl Garland / Mala */}
          <path
            d="M 94 136 Q 120 196 146 136"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="3.2"
            strokeDasharray="3 3"
          />
          {/* Central Golden Medallion on Pendant */}
          <circle
            cx="120"
            cy="195"
            r="5"
            fill={`url(#goldGrad-${preset})`}
            stroke="#78350F"
            strokeWidth="1"
          />
        </g>

        {/* ============================================================== */}
        {/* 6. JOINT-PIVOTED CAPSULE ARMS                                   */}
        {/* ============================================================== */}
        {/* Left Arm (Shoulder Pivot at 74, 142) */}
        <g id="left-arm" transform={`translate(74, ${142 + breath})`}>
          <g transform={`rotate(${leftShoulderDeg})`}>
            {/* Upper Arm Capsule */}
            <rect
              x="-8"
              y="0"
              width="16"
              height="48"
              rx="8"
              fill={`url(#skinGrad-${preset})`}
              stroke="#1E293B"
              strokeWidth="1.2"
            />
            {/* Armlet / Keyur on Bicep */}
            <rect
              x="-9"
              y="18"
              width="18"
              height="8"
              rx="2"
              fill={`url(#goldGrad-${preset})`}
            />

            {/* Elbow Pivot at (0, 44) */}
            <g transform={`translate(0, 44) rotate(${leftElbowDeg})`}>
              {/* Forearm Capsule */}
              <rect
                x="-7"
                y="0"
                width="14"
                height="44"
                rx="7"
                fill={`url(#skinGrad-${preset})`}
                stroke="#1E293B"
                strokeWidth="1.2"
              />
              {/* Wrist Kada */}
              <rect
                x="-8"
                y="34"
                width="16"
                height="6"
                rx="2"
                fill={`url(#goldGrad-${preset})`}
              />
              {/* Hand */}
              <circle
                cx="0"
                cy="46"
                r="8"
                fill={`url(#skinGrad-${preset})`}
                stroke="#1E293B"
                strokeWidth="1.2"
              />
            </g>
          </g>
          {/* Left Pauldron (Shoulder Plate) */}
          <circle
            cx="0"
            cy="0"
            r="16"
            fill={`url(#goldGrad-${preset})`}
            stroke="#78350F"
            strokeWidth="1.5"
          />
          <circle cx="0" cy="0" r="10" fill="none" stroke="#FEF08A" strokeWidth="1" />
        </g>

        {/* Right Arm (Shoulder Pivot at 166, 142) */}
        <g id="right-arm" transform={`translate(166, ${142 + breath})`}>
          <g transform={`rotate(${rightShoulderDeg})`}>
            {/* Upper Arm Capsule */}
            <rect
              x="-8"
              y="0"
              width="16"
              height="48"
              rx="8"
              fill={`url(#skinGrad-${preset})`}
              stroke="#1E293B"
              strokeWidth="1.2"
            />
            {/* Armlet / Keyur */}
            <rect
              x="-9"
              y="18"
              width="18"
              height="8"
              rx="2"
              fill={`url(#goldGrad-${preset})`}
            />

            {/* Elbow Pivot at (0, 44) */}
            <g transform={`translate(0, 44) rotate(${rightElbowDeg})`}>
              {/* Forearm Capsule */}
              <rect
                x="-7"
                y="0"
                width="14"
                height="44"
                rx="7"
                fill={`url(#skinGrad-${preset})`}
                stroke="#1E293B"
                strokeWidth="1.2"
              />
              {/* Wrist Kada */}
              <rect
                x="-8"
                y="34"
                width="16"
                height="6"
                rx="2"
                fill={`url(#goldGrad-${preset})`}
              />
              {/* Hand */}
              <circle
                cx="0"
                cy="46"
                r="8"
                fill={`url(#skinGrad-${preset})`}
                stroke="#1E293B"
                strokeWidth="1.2"
              />
            </g>
          </g>
          {/* Right Pauldron (Shoulder Plate) */}
          <circle
            cx="0"
            cy="0"
            r="16"
            fill={`url(#goldGrad-${preset})`}
            stroke="#78350F"
            strokeWidth="1.5"
          />
          <circle cx="0" cy="0" r="10" fill="none" stroke="#FEF08A" strokeWidth="1" />
        </g>

        {/* ============================================================== */}
        {/* 7. HEAD, FACE & MUKUT CROWN (Strict 1:5.5 Ratio)                */}
        {/* ============================================================== */}
        <g id="head-group" transform={`translate(0, ${breath})`}>
          {/* Kundal (Golden Earrings) at cx=91, 149 */}
          <circle cx="91" cy="104" r="5.5" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
          <polygon points="91,109 88,116 94,116" fill="#F59E0B" />
          <circle cx="149" cy="104" r="5.5" fill="#FACC15" stroke="#78350F" strokeWidth="1" />
          <polygon points="149,109 146,116 152,116" fill="#F59E0B" />

          {/* Symmetrical Head Circle (Exactly 52px wide: r=26) */}
          <circle
            cx="120"
            cy="100"
            r="26"
            fill={`url(#skinGrad-${preset})`}
            stroke="#1E293B"
            strokeWidth="1.6"
          />

          {/* Facial Features */}
          {/* Eyebrows */}
          <path
            d="M 104 94 Q 111 91 117 94"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 123 94 Q 129 91 136 94"
            fill="none"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* Eyes with gaze tracking */}
          <g transform={`translate(${pupilX}, ${pupilY})`}>
            {/* Left Eye */}
            <ellipse cx="111" cy="99" rx="4" ry="2.6" fill="#FFFFFF" />
            <circle
              cx="111"
              cy="99"
              r="1.8"
              fill={preset === 'indrajit' || preset === 'ravana' ? '#EF4444' : '#1E293B'}
            />
            {/* Right Eye */}
            <ellipse cx="129" cy="99" rx="4" ry="2.6" fill="#FFFFFF" />
            <circle
              cx="129"
              cy="99"
              r="1.8"
              fill={preset === 'indrajit' || preset === 'ravana' ? '#EF4444' : '#1E293B'}
            />
          </g>

          {/* Tilak / Bindu */}
          {palette.hasTilak && (
            <g id="tilak">
              <path
                d="M 118 84 L 118 92 Q 120 95 122 92 L 122 84 Z"
                fill="#FEF08A"
              />
              <circle cx="120" cy="89" r="2.2" fill="#DC2626" />
            </g>
          )}

          {/* Nose & Calm Resolute Mouth */}
          <path
            d="M 120 97 L 118 105 L 122 105"
            fill="none"
            stroke="#78350F"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M 115 112 Q 120 114 125 112"
            fill="none"
            stroke="#78350F"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Symmetrical Mukut Crown (Polygon Matrix) */}
          <g id="mukut">
            {/* Left Wing Triangles */}
            <polygon
              points="96,38 86,66 108,66"
              fill={`url(#goldGrad-${preset})`}
              stroke="#78350F"
              strokeWidth="1.2"
            />
            {/* Right Wing Triangles */}
            <polygon
              points="144,38 132,66 154,66"
              fill={`url(#goldGrad-${preset})`}
              stroke="#78350F"
              strokeWidth="1.2"
            />
            {/* Center Dominant Peak Triangle */}
            <polygon
              points="120,26 104,66 136,66"
              fill={`url(#goldGrad-${preset})`}
              stroke="#78350F"
              strokeWidth="1.4"
            />
            {/* Gold Headband Base */}
            <rect
              x="88"
              y="66"
              width="64"
              height="14"
              rx="4"
              fill={`url(#goldGrad-${preset})`}
              stroke="#78350F"
              strokeWidth="1.2"
            />
            {/* Jewels on Crown */}
            <circle cx="120" cy="54" r="5" fill="#EF4444" stroke="#78350F" strokeWidth="0.8" />
            <circle cx="98" cy="58" r="3" fill="#3B82F6" stroke="#78350F" strokeWidth="0.6" />
            <circle cx="142" cy="58" r="3" fill="#3B82F6" stroke="#78350F" strokeWidth="0.6" />
          </g>
        </g>

        {/* ============================================================== */}
        {/* 8. PHYSICAL PROPS & CHOREOGRAPHED ACTIONS                       */}
        {/* ============================================================== */}
        {/* ACTION: LIFT MOUNTAIN (Hanuman carrying Dronagiri peak) */}
        {action === 'lift_mountain' && (
          <g transform={`translate(120, ${25 + breath * 0.4})`}>
            {/* Golden Celestial Mountain Silhouette */}
            <polygon
              points="-90,45 -60,-25 -20,20 15,-40 60,10 90,45"
              fill="url(#mtnGrad)"
              stroke="#FDE047"
              strokeWidth="3"
            />
            {/* Glowing Herb Clusters on Peak */}
            <circle cx="-35" cy="5" r="7" fill="#FDE047" filter={`url(#haloGlow-${preset})`} />
            <circle cx="0" cy="-15" r="9" fill="#67E8F9" filter={`url(#haloGlow-${preset})`} />
            <circle cx="35" cy="0" r="7" fill="#F472B6" filter={`url(#haloGlow-${preset})`} />
            <circle cx="55" cy="22" r="6" fill="#A7F3D0" filter={`url(#haloGlow-${preset})`} />
            {/* Radiance Aura */}
            <ellipse cx="0" cy="20" rx="95" ry="32" fill="#FDE047" opacity="0.18" />
          </g>
        )}

        {/* ACTION: SHOOT BOW (Kodanda Bow & Brahmastra Arrow) */}
        {action === 'shoot_bow' && (
          <g transform="translate(60, 110)">
            {/* Bow Arc */}
            <path
              d="M -10 -75 Q -55 25 -10 125"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Bow String */}
            <line x1="-10" y1="-75" x2="40" y2="25" stroke="#FFFFFF" strokeWidth="1.5" />
            <line x1="-10" y1="125" x2="40" y2="25" stroke="#FFFFFF" strokeWidth="1.5" />
            {/* Golden Fiery Arrow */}
            <line x1="40" y1="25" x2="-80" y2="25" stroke="#EF4444" strokeWidth="4" />
            <polygon points="-85,25 -70,20 -70,30" fill="#FACC15" />
          </g>
        )}

        {/* ACTION: HOLD MACE (Golden Gada) */}
        {action === 'hold_mace' && (
          <g transform="translate(185, 90) rotate(-35)">
            <rect x="-4" y="-80" width="8" height="120" rx="4" fill={`url(#goldGrad-${preset})`} />
            <circle cx="0" cy="-85" r="22" fill={`url(#goldGrad-${preset})`} stroke="#B45309" strokeWidth="2" />
            <line x1="-15" y1="-85" x2="15" y2="-85" stroke="#FEF08A" strokeWidth="2" />
          </g>
        )}

        {/* ACTION: BREAK SPEAR (Snapping weapon into 2 halves) */}
        {action === 'break_spear' && (
          <g transform="translate(120, 190)">
            {/* Upper Spear Segment angled */}
            <line
              x1="0"
              y1="0"
              x2="-45"
              y2="-65"
              stroke="#94A3B8"
              strokeWidth="5"
              strokeLinecap="round"
              transform={`rotate(${-15 * spearSnapProgress})`}
            />
            <polygon
              points="-48,-70 -38,-60 -52,-56"
              fill="#E2E8F0"
              transform={`rotate(${-15 * spearSnapProgress})`}
            />
            {/* Lower Spear Segment angled */}
            <line
              x1="0"
              y1="0"
              x2="45"
              y2="55"
              stroke="#94A3B8"
              strokeWidth="5"
              strokeLinecap="round"
              transform={`rotate(${20 * spearSnapProgress})`}
            />
            {/* Spark Bursts at break center */}
            <circle cx="0" cy="0" r={4 + spearSnapProgress * 6} fill="#FDE047" opacity={1 - spearSnapProgress * 0.5} />
            <line x1="-8" y1="-8" x2="8" y2="8" stroke="#EF4444" strokeWidth="2" />
            <line x1="-8" y1="8" x2="8" y2="-8" stroke="#EF4444" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
};

interface PaletteSpec {
  skinColor1: string;
  skinColor2: string;
  dhotiColor1: string;
  dhotiColor2: string;
  armorColor1: string;
  armorColor2: string;
  hasHalo: boolean;
  hasTilak: boolean;
}

function getGeometricPalette(preset: GeometricCharacterPreset): PaletteSpec {
  switch (preset) {
    case 'hanuman':
      return {
        skinColor1: '#F97316',
        skinColor2: '#EA580C',
        dhotiColor1: '#EF4444',
        dhotiColor2: '#991B1B',
        armorColor1: '#FACC15',
        armorColor2: '#B45309',
        hasHalo: true,
        hasTilak: true,
      };
    case 'lakshman':
      return {
        skinColor1: '#FED7AA',
        skinColor2: '#FDBA74',
        dhotiColor1: '#FACC15',
        dhotiColor2: '#CA8A04',
        armorColor1: '#F59E0B',
        armorColor2: '#92400E',
        hasHalo: true,
        hasTilak: true,
      };
    case 'ram':
      return {
        skinColor1: '#38BDF8',
        skinColor2: '#0284C7',
        dhotiColor1: '#FACC15',
        dhotiColor2: '#D97706',
        armorColor1: '#FDE047',
        armorColor2: '#B45309',
        hasHalo: true,
        hasTilak: true,
      };
    case 'indrajit':
      return {
        skinColor1: '#64748B',
        skinColor2: '#334155',
        dhotiColor1: '#7F1D1D',
        dhotiColor2: '#450A0A',
        armorColor1: '#334155',
        armorColor2: '#0F172A',
        hasHalo: false,
        hasTilak: false,
      };
    case 'ravana':
      return {
        skinColor1: '#475569',
        skinColor2: '#1E293B',
        dhotiColor1: '#991B1B',
        dhotiColor2: '#450A0A',
        armorColor1: '#CA8A04',
        armorColor2: '#78350F',
        hasHalo: false,
        hasTilak: false,
      };
    case 'jambavan':
      return {
        skinColor1: '#78350F',
        skinColor2: '#451A03',
        dhotiColor1: '#D97706',
        dhotiColor2: '#92400E',
        armorColor1: '#F59E0B',
        armorColor2: '#B45309',
        hasHalo: true,
        hasTilak: true,
      };
    case 'vanara_warrior':
    default:
      return {
        skinColor1: '#FB923C',
        skinColor2: '#C2410C',
        dhotiColor1: '#EA580C',
        dhotiColor2: '#9A3412',
        armorColor1: '#FACC15',
        armorColor2: '#A16207',
        hasHalo: false,
        hasTilak: true,
      };
  }
}
