import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type ActionPrimitiveType =
  | 'projectile_strike'
  | 'foreground_elemental'
  | 'crowd_wave_reaction'
  | 'camera_focus_push';

export interface ProjectileStrikeProps {
  progress: number; // 0.0 to 1.0 across beat
  startX?: number;
  startY?: number;
  targetX?: number;
  targetY?: number;
  projectileColor?: string;
  shockwaveColor?: string;
}

export interface ForegroundElementalProps {
  type: 'ocean_waves' | 'war_embers' | 'celestial_mist';
  progress: number;
}

export interface CrowdWaveReactionProps {
  progress: number; // 0.0 to 1.0
  mode: 'falling' | 'reviving';
  totalUnits?: number;
}

export interface CameraFocusPushProps {
  progress: number;
  targetCenter?: { x: number; y: number };
  children: React.ReactNode;
}

/**
 * MODULE 4: Mandatory Kinetic Action Primitives
 * Guarantees zero static scenes by driving physical interaction layers across beat progress `p`.
 */

// 1. PROJECTILE STRIKE (Traveling energy beam/arrow -> impact -> expanding multi-ring shockwave)
export const ProjectileStrike: React.FC<ProjectileStrikeProps> = ({
  progress,
  startX = 280,
  startY = 720,
  targetX = 820,
  targetY = 1260,
  projectileColor = '#EF4444',
  shockwaveColor = '#FACC15',
}) => {
  // Flight Phase: p from 0.15 to 0.52
  const flightP = interpolate(progress, [0.15, 0.52], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const curX = interpolate(flightP, [0, 1], [startX, targetX]);
  const curY = interpolate(flightP, [0, 1], [startY, targetY]);
  const showProjectile = progress >= 0.15 && progress <= 0.54;

  // Impact & Shockwave Phase: p from 0.52 to 0.92
  const shockP = interpolate(progress, [0.52, 0.92], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shockRadius = shockP * 420;
  const shockOpacity = Math.max(0, 1.0 - shockP);

  return (
    <svg
      style={{ position: 'absolute', inset: 0, zIndex: 45, pointerEvents: 'none' }}
      viewBox="0 0 1080 1920"
    >
      <defs>
        <radialGradient id="projectileGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="40%" stopColor={projectileColor} />
          <stop offset="100%" stopColor={projectileColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Traveling Projectile */}
      {showProjectile && (
        <g transform={`translate(${curX}, ${curY})`}>
          <circle cx="0" cy="0" r="28" fill="url(#projectileGlow)" />
          <circle cx="0" cy="0" r="10" fill="#FFFFFF" />
          {/* Motion Trail */}
          <line
            x1="0"
            y1="0"
            x2={(startX - targetX) * 0.12}
            y2={(startY - targetY) * 0.12}
            stroke={projectileColor}
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>
      )}

      {/* Multi-Ring Expanding Impact Shockwave */}
      {shockP > 0 && shockP < 1 && (
        <g transform={`translate(${targetX}, ${targetY})`}>
          {/* Primary Ring */}
          <circle
            cx="0"
            cy="0"
            r={shockRadius}
            fill="none"
            stroke={shockwaveColor}
            strokeWidth="14"
            opacity={shockOpacity}
          />
          {/* Secondary Ring */}
          <circle
            cx="0"
            cy="0"
            r={shockRadius * 0.72}
            fill="none"
            stroke="#FEF08A"
            strokeWidth="8"
            opacity={shockOpacity * 0.8}
          />
          {/* Fiery Core */}
          <circle
            cx="0"
            cy="0"
            r={shockRadius * 0.4}
            fill={projectileColor}
            opacity={shockOpacity * 0.25}
          />
        </g>
      )}
    </svg>
  );
};

// 2. FOREGROUND ELEMENTAL (Rolling multi-layer ocean waves, fire embers, or drifting mist)
export const ForegroundElemental: React.FC<ForegroundElementalProps> = ({
  type,
  progress,
}) => {
  const frame = useCurrentFrame();

  if (type === 'ocean_waves') {
    const waveCycle = Math.sin(frame * 0.14) * 14;
    return (
      <div
        style={{
          position: 'absolute',
          top: 1220,
          left: 0,
          width: 1080,
          height: 320,
          zIndex: 38,
          pointerEvents: 'none',
        }}
      >
        <svg viewBox="0 0 1080 320" width="100%" height="100%">
          <defs>
            <linearGradient id="waveBloodGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284C7" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#0369A1" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </linearGradient>
          </defs>
          {/* Back Wave Layer */}
          <path
            d={`M 0 60 Q 270 ${40 + waveCycle} 540 60 T 1080 60 L 1080 320 L 0 320 Z`}
            fill="#075985"
            opacity="0.6"
          />
          {/* Front Dynamic Wave */}
          <path
            d={`M 0 110 Q 270 ${130 - waveCycle} 540 110 T 1080 110 L 1080 320 L 0 320 Z`}
            fill="url(#waveBloodGrad)"
          />
          {/* Crest Foam Highlights */}
          <line x1="0" y1="110" x2="1080" y2="110" stroke="#7DD3FC" strokeWidth="3" strokeDasharray="18 10" opacity="0.6" />
        </svg>
      </div>
    );
  }

  if (type === 'war_embers') {
    return (
      <div
        style={{
          position: 'absolute',
          top: 1220,
          left: 0,
          width: 1080,
          height: 320,
          zIndex: 38,
          pointerEvents: 'none',
        }}
      >
        <svg viewBox="0 0 1080 320" width="100%" height="100%">
          {Array.from({ length: 24 }).map((_, i) => {
            const emberX = ((i * 47 + frame * 3.2) % 1080);
            const emberY = 300 - ((i * 31 + frame * 4.5) % 300);
            const emberR = (i % 3) + 2;
            const op = Math.sin((frame + i * 10) * 0.1) * 0.4 + 0.6;
            return (
              <circle
                key={`ember-${i}`}
                cx={emberX}
                cy={emberY}
                r={emberR}
                fill={i % 2 === 0 ? '#F97316' : '#EF4444'}
                opacity={op}
                filter="drop-shadow(0 0 4px #F59E0B)"
              />
            );
          })}
        </svg>
      </div>
    );
  }

  return null;
};

// 3. CROWD WAVE REACTION (Sequential transition of 18 mini silhouettes)
export const CrowdWaveReaction: React.FC<CrowdWaveReactionProps> = ({
  progress,
  mode,
  totalUnits = 18,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'absolute',
        top: 1390, // Strictly at foot line (HORIZON_Y = 1360)
        left: '50%',
        transform: 'translateX(-50%)',
        width: 960,
        display: 'grid',
        gridTemplateColumns: 'repeat(6, 1fr)',
        rowGap: 16,
        columnGap: 14,
        zIndex: 36,
        pointerEvents: 'none',
      }}
    >
      {Array.from({ length: totalUnits }).map((_, idx) => {
        // Sequential staggered wave transition
        const unitDelay = (idx / totalUnits) * 0.65;
        const p = Math.max(0, Math.min(1, (progress - unitDelay) / 0.35));

        const angle = mode === 'falling'
          ? interpolate(p, [0, 1], [0, -90])
          : interpolate(p, [0, 1], [-90, 0]);

        const cheeringY = mode === 'reviving' && p >= 0.85 ? Math.sin((frame + idx * 5) * 0.3) * 6 : 0;

        return (
          <div
            key={`crowd-unit-${idx}`}
            style={{
              transform: `rotate(${angle}deg) translateY(${cheeringY}px)`,
              transformOrigin: 'bottom center',
              textAlign: 'center',
            }}
          >
            <svg width="60" height="75" viewBox="0 0 60 75">
              <polygon points="18,12 42,12 30,0" fill="#FACC15" />
              <circle cx="30" cy="20" r="14" fill="#F59E0B" />
              <rect x="20" y="32" width="20" height="28" rx="6" fill="#F97316" />
              {mode === 'reviving' && p >= 0.7 && (
                <>
                  <line x1="16" y1="36" x2="6" y2="15" stroke="#F59E0B" strokeWidth="4" />
                  <line x1="44" y1="36" x2="54" y2="15" stroke="#F59E0B" strokeWidth="4" />
                </>
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
};

// 4. CAMERA FOCUS PUSH (Subtle cinematic focal punch scale: 1.00 -> 1.12)
export const CameraFocusPush: React.FC<CameraFocusPushProps> = ({
  progress,
  targetCenter = { x: 540, y: 960 },
  children,
}) => {
  const scale = interpolate(progress, [0, 1], [1.0, 1.10], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1920,
        transform: `scale(${scale})`,
        transformOrigin: `${targetCenter.x}px ${targetCenter.y}px`,
      }}
    >
      {children}
    </div>
  );
};
