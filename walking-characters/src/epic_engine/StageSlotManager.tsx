import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import {
  ToonCharacterRig,
  ToonPreset,
  ToonPose,
} from './ToonCharacterRig';

export const HORIZON_Y = 1360; // Locked Ground Plane Y coordinate (Viewport 1080x1920)

export type StageSlotType =
  | 'center_hero'
  | 'stage_left'
  | 'stage_right'
  | 'elevated_left'
  | 'elevated_right'
  | 'aerial_traverse'
  | 'ground_fallen';

export type SupportPropType = 'chariot' | 'stone_balcony' | 'cloud_pedestal' | 'none';

export interface StageSlotProps {
  slot: StageSlotType;
  preset: ToonPreset;
  pose?: ToonPose;
  action?: string;
  flipX?: boolean;
  lookTarget?: { x: number; y: number };
  multiHeadCount?: 1 | 10;
  supportProp?: SupportPropType;
  aerialProgress?: number; // 0.0 to 1.0 for aerial_traverse
  style?: React.CSSProperties;
}

/**
 * MODULE 1: Deterministic Stage Slot Manager (Variable-Width Ink Canvas Engine)
 * Enforces:
 * - 0% raw (x, y, scale) guessing in scene definitions
 * - Locked Ground Plane Physics (HORIZON_Y = 1360px)
 * - Locked Hero Proportions ($3.5-4.0 HH$, superellipse bean heads)
 * - Canvas2D variable-width ink rendering via ToonCharacterRig
 * - Automatic Ground Support Prop for elevated slots (zero floating characters)
 * - Safe Aerial Traverse bounds ([240px -> 840px] x [460px -> 600px], zero edge clipping)
 */
export const StageSlot: React.FC<StageSlotProps> = ({
  slot,
  preset,
  pose = 'standing',
  action = 'idle',
  flipX,
  lookTarget,
  multiHeadCount = 1,
  supportProp = 'none',
  aerialProgress = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  // Map semantic slot and props to ToonPose
  let resolvedPose: ToonPose = pose;
  if (slot === 'ground_fallen') {
    resolvedPose = 'fallen_on_ground';
  } else if (slot === 'aerial_traverse') {
    resolvedPose = 'flying';
  } else if (multiHeadCount === 10 || preset === 'ravana') {
    resolvedPose = 'ten_headed';
  } else if (action === 'shoot_bow' || pose === 'drawing_bow') {
    resolvedPose = 'drawing_bow';
  }

  // Determine flipX: for elevated_left drawing bow, flip so bow points toward center/right
  let resolvedFlipX = flipX ?? false;
  if (flipX === undefined && slot === 'elevated_left' && resolvedPose === 'drawing_bow') {
    resolvedFlipX = true;
  }

  // Compute deterministic positioning and scale based on semantic slot
  let containerStyle: React.CSSProperties = {};
  let targetHeight = 720;
  let defaultSupport: SupportPropType = supportProp;

  switch (slot) {
    case 'center_hero':
      targetHeight = 720;
      containerStyle = {
        position: 'absolute',
        left: '50%',
        bottom: 1920 - HORIZON_Y - 18, // Soles at 97.5% touch HORIZON_Y (1360px) exactly
        transform: 'translateX(-50%)',
        zIndex: 30,
      };
      break;

    case 'stage_left':
      targetHeight = 690;
      containerStyle = {
        position: 'absolute',
        left: '26%',
        bottom: 1920 - HORIZON_Y - 17,
        transform: 'translateX(-50%)',
        zIndex: 28,
      };
      break;

    case 'stage_right':
      targetHeight = 690;
      containerStyle = {
        position: 'absolute',
        left: '74%',
        bottom: 1920 - HORIZON_Y - 17,
        transform: 'translateX(-50%)',
        zIndex: 28,
      };
      break;

    case 'elevated_left':
      targetHeight = 650;
      if (defaultSupport === 'none') defaultSupport = 'chariot';
      containerStyle = {
        position: 'absolute',
        left: '24%',
        bottom: 760, // Elevated well above ground
        transform: 'translateX(-50%)',
        zIndex: 32,
      };
      break;

    case 'elevated_right':
      targetHeight = 650;
      if (defaultSupport === 'none') defaultSupport = 'chariot';
      containerStyle = {
        position: 'absolute',
        left: '76%',
        bottom: 760,
        transform: 'translateX(-50%)',
        zIndex: 32,
      };
      break;

    case 'aerial_traverse':
      targetHeight = 560;
      // Interpolate strictly inside safe viewport bounds: X [240 -> 840], Y [600 -> 460]
      const aerialX = interpolate(aerialProgress, [0, 1], [240, 840], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      const aerialY = interpolate(aerialProgress, [0, 1], [600, 460], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      containerStyle = {
        position: 'absolute',
        left: aerialX,
        top: aerialY,
        transform: 'translate(-50%, -50%)',
        zIndex: 35,
      };
      break;

    case 'ground_fallen':
      targetHeight = 600;
      containerStyle = {
        position: 'absolute',
        left: '52%',
        bottom: 1920 - HORIZON_Y - 36, // Contact shadow at y=940 rests on HORIZON_Y on right flank
        transform: 'translateX(-50%)',
        zIndex: 25,
      };
      break;
  }

  // ToonCharacterRig base dimensions in Canvas2D: 600 x 1000
  // Locked Scale Factor = targetHeight / 1000
  const lockedScale = Number((targetHeight / 1000).toFixed(3));

  return (
    <div style={{ ...containerStyle, ...style }}>
      {/* 1. Grounding Support Prop (Mounted beneath feet if elevated) */}
      {defaultSupport !== 'none' && (
        <div
          style={{
            position: 'absolute',
            top: targetHeight * 0.975 - 35,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: -1,
          }}
        >
          {defaultSupport === 'chariot' && <ChariotPlatform />}
          {defaultSupport === 'stone_balcony' && <StoneBalcony />}
          {defaultSupport === 'cloud_pedestal' && <CloudPedestal />}
        </div>
      )}

      {/* 2. Character Rig with Locked Scale & Ink Outlines */}
      <ToonCharacterRig
        preset={preset}
        pose={resolvedPose}
        action={action}
        scale={lockedScale}
        flipX={resolvedFlipX}
      />
    </div>
  );
};

// ============================================================================
// GROUNDING SUPPORT PROPS (Prevents Floating Characters in Elevated Slots)
// ============================================================================

export const ChariotPlatform: React.FC = () => {
  return (
    <svg width="340" height="120" viewBox="0 0 340 120" style={{ overflow: 'visible' }}>
      {/* Golden Chariot Chassis */}
      <polygon points="30,40 310,40 280,110 60,110" fill="#78350F" stroke="#FACC15" strokeWidth="4" />
      {/* Front War Ram Guard */}
      <polygon points="0,50 30,30 30,70" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
      {/* Royal Balustrade Spikes */}
      {Array.from({ length: 9 }).map((_, i) => (
        <polygon key={i} points={`${55 + i * 28},40 ${65 + i * 28},10 ${75 + i * 28},40`} fill="#FDE047" stroke="#B45309" strokeWidth="1" />
      ))}
      {/* Spoked Solar Wheel */}
      <circle cx="170" cy="110" r="32" fill="#1E293B" stroke="#FACC15" strokeWidth="4" />
      <circle cx="170" cy="110" r="12" fill="#FACC15" />
      {Array.from({ length: 8 }).map((_, i) => (
        <line
          key={i}
          x1="170"
          y1="110"
          x2={170 + Math.cos((i * Math.PI) / 4) * 32}
          y2={110 + Math.sin((i * Math.PI) / 4) * 32}
          stroke="#FDE047"
          strokeWidth="2.5"
        />
      ))}
    </svg>
  );
};

export const StoneBalcony: React.FC = () => {
  return (
    <svg width="320" height="110" viewBox="0 0 320 110">
      {/* Ancient Dravidian Carved Stone Platform */}
      <rect x="20" y="20" width="280" height="30" rx="4" fill="#334155" stroke="#94A3B8" strokeWidth="3" />
      {/* Carved Corbels */}
      <polygon points="40,50 90,50 65,95" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
      <polygon points="230,50 280,50 255,95" fill="#1E293B" stroke="#64748B" strokeWidth="2" />
      {/* Balustrade Pillars */}
      {Array.from({ length: 7 }).map((_, i) => (
        <rect key={i} x={42 + i * 36} y="0" width="16" height="20" rx="3" fill="#475569" stroke="#94A3B8" strokeWidth="1.5" />
      ))}
    </svg>
  );
};

export const CloudPedestal: React.FC = () => {
  return (
    <svg width="340" height="100" viewBox="0 0 340 100">
      {/* Celestial Mist Cloud */}
      <ellipse cx="170" cy="50" rx="140" ry="28" fill="#F8FAFC" opacity="0.3" filter="blur(6px)" />
      <ellipse cx="170" cy="45" rx="110" ry="22" fill="#38BDF8" opacity="0.45" />
      <circle cx="110" cy="40" r="30" fill="#E0F2FE" opacity="0.8" />
      <circle cx="230" cy="40" r="30" fill="#E0F2FE" opacity="0.8" />
      <circle cx="170" cy="35" r="36" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
};

// ============================================================================
// HARDCODED NON-OVERLAPPING UI RAILS
// ============================================================================

/**
 * Top Title Rail: Reserved exclusively for scene headers and counters.
 * Hardcoded bounds: y: 90px – 220px. Strictly above all character heads.
 */
export const TopTitleRail: React.FC<{
  title: string;
  subtitle?: string;
  counterText?: string;
}> = ({ title, subtitle, counterText }) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 100,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 960,
        textAlign: 'center',
        zIndex: 50,
        pointerEvents: 'none',
      }}
    >
      {counterText && (
        <div
          style={{
            fontSize: 72,
            fontWeight: 900,
            color: '#FACC15',
            fontFamily: 'monospace',
            letterSpacing: -1,
            lineHeight: 1,
            marginBottom: 8,
            textShadow: '0 0 30px rgba(250, 204, 21, 0.7), 0 3px 6px #000',
          }}
        >
          {counterText}
        </div>
      )}
      <div
        style={{
          color: '#FACC15',
          fontSize: 48,
          fontWeight: 900,
          letterSpacing: 3,
          textTransform: 'uppercase',
          textShadow: '0 0 25px rgba(250, 204, 21, 0.75), 0 4px 8px #000',
        }}
      >
        {title}
      </div>
      {subtitle && (
        <div
          style={{
            color: '#E2E8F0',
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 2,
            marginTop: 6,
            textTransform: 'uppercase',
            textShadow: '0 2px 6px #000',
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
};

/**
 * Lower-Third Badge Rail: Reserved exclusively for Character Intro Tags and Citations.
 * Hardcoded bounds: y: 1390px – 1510px (strictly below HORIZON_Y foot line = 1360px).
 * Mathematically impossible to collide with character heads, faces, or torsos!
 */
export const LowerThirdBadgeRail: React.FC<{
  title: string;
  subtitle: string;
}> = ({ title, subtitle }) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: 1390, // Strictly BELOW feet (HORIZON_Y = 1360)
        left: 56,
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        borderLeft: '6px solid #FACC15',
        borderTop: '1px solid rgba(255, 255, 255, 0.15)',
        borderRight: '1px solid rgba(255, 255, 255, 0.15)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
        borderRadius: '0 18px 18px 0',
        padding: '16px 28px',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.85)',
        zIndex: 60,
      }}
    >
      <div style={{ color: '#FACC15', fontSize: 26, fontWeight: 900, letterSpacing: 2 }}>
        {title}
      </div>
      <div style={{ color: '#E2E8F0', fontSize: 17, fontWeight: 700, marginTop: 4 }}>
        {subtitle}
      </div>
    </div>
  );
};
