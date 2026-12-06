import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

// ============================================================================
// 1. TWILIGHT CELESTIAL SKY (Hanuman Flight & Himalayan Horizon)
// ============================================================================
export const TwilightCelestialSky: React.FC<{ children?: React.ReactNode }> = ({
  children,
}) => {
  const frame = useCurrentFrame();
  const sunburstRotate = frame * 0.15;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1920,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #090C1F 0%, #151838 45%, #241A4A 80%, #3B1C4D 100%)',
      }}
    >
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <defs>
          {/* Celestial Golden Sunburst Gradient */}
          <radialGradient id="sunburstGlow" cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.28" />
            <stop offset="40%" stopColor="#F59E0B" stopOpacity="0.12" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          {/* Himalayan Mountain Ridge Gradient */}
          <linearGradient id="mountainRidgeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="60%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          {/* Golden Cloud Gradient */}
          <linearGradient id="celestialCloudGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(254, 240, 138, 0.18)" />
            <stop offset="50%" stopColor="rgba(245, 158, 11, 0.25)" />
            <stop offset="100%" stopColor="rgba(254, 240, 138, 0.18)" />
          </linearGradient>
        </defs>

        {/* 1. Rotating Celestial 24-Ray Sunburst */}
        <g transform={`translate(540, 680) rotate(${sunburstRotate})`}>
          {Array.from({ length: 24 }).map((_, i) => (
            <polygon
              key={`sunburst-${i}`}
              points="-18,0 18,0 0,-1400"
              fill="#FDE047"
              opacity="0.04"
              transform={`rotate(${(i * 360) / 24})`}
            />
          ))}
        </g>
        <rect width="1080" height="1920" fill="url(#sunburstGlow)" />

        {/* 2. Twinkling Celestial Stars */}
        {[
          { cx: 120, cy: 180, r: 2.5, phase: 0 },
          { cx: 340, cy: 90, r: 1.8, phase: 1.2 },
          { cx: 520, cy: 220, r: 3.0, phase: 2.1 },
          { cx: 780, cy: 140, r: 2.0, phase: 0.8 },
          { cx: 950, cy: 280, r: 2.2, phase: 1.7 },
          { cx: 180, cy: 420, r: 1.5, phase: 2.5 },
          { cx: 880, cy: 480, r: 2.4, phase: 0.3 },
          { cx: 420, cy: 380, r: 1.8, phase: 1.9 },
          { cx: 640, cy: 460, r: 2.8, phase: 3.0 },
        ].map((st, sIdx) => {
          const twinkle = Math.sin(frame * 0.1 + st.phase) * 0.4 + 0.6;
          return (
            <circle
              key={`star-${sIdx}`}
              cx={st.cx}
              cy={st.cy}
              r={st.r}
              fill="#FFFFFF"
              opacity={twinkle}
            />
          );
        })}

        {/* 3. Golden Full Moon in Upper Right */}
        <g transform="translate(860, 260)">
          <circle cx="0" cy="0" r="75" fill="#FEF08A" opacity="0.9" />
          <circle cx="0" cy="0" r="95" fill="#FEF08A" opacity="0.18" />
          <circle cx="0" cy="0" r="125" fill="#FEF08A" opacity="0.08" />
        </g>

        {/* 4. Distant Snow-Capped Himalayan Mountain Silhouettes */}
        <g transform="translate(0, 1320)">
          {/* Back Ridge */}
          <polygon
            points="0,600 0,220 180,110 380,240 600,80 820,200 1080,90 1080,600"
            fill="#1E293B"
            opacity="0.8"
          />
          {/* Front Ridge with Crisp Mountain Cuts */}
          <polygon
            points="0,600 0,340 220,180 480,320 720,160 940,290 1080,210 1080,600"
            fill="url(#mountainRidgeGrad)"
          />
          {/* Snow Highlights */}
          <polygon points="220,180 260,230 200,240 180,210" fill="#F8FAFC" opacity="0.6" />
          <polygon points="720,160 760,220 690,230" fill="#F8FAFC" opacity="0.6" />
        </g>

        {/* 5. Drifting Celestial Mist Clouds */}
        <g transform={`translate(${Math.sin(frame * 0.02) * 30}, 1180)`}>
          <ellipse cx="200" cy="0" rx="320" ry="45" fill="url(#celestialCloudGrad)" />
          <ellipse cx="780" cy="40" rx="380" ry="55" fill="url(#celestialCloudGrad)" />
        </g>
      </svg>
      {children}
    </div>
  );
};

// ============================================================================
// 2. BATTLEFIELD LANKA (War Crimson Sky & Golden Palace Silhouettes)
// ============================================================================
export const BattlefieldLanka: React.FC<{ children?: React.ReactNode }> = ({
  children,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1920,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #1C0507 0%, #3B0D11 40%, #5E1418 75%, #7C2D12 100%)',
      }}
    >
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <defs>
          <radialGradient id="warSmokeGlow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.25" />
            <stop offset="60%" stopColor="#7C2D12" stopOpacity="0.15" />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="palaceGoldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="50%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#1E0B08" />
          </linearGradient>

          <linearGradient id="battlegroundGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2E0A0D" />
            <stop offset="100%" stopColor="#0B0304" />
          </linearGradient>
        </defs>

        {/* War Crimson Atmospheric Glow */}
        <circle cx="540" cy="700" r="800" fill="url(#warSmokeGlow)" />

        {/* Blood-Red War Moon */}
        <g transform="translate(220, 300)">
          <circle cx="0" cy="0" r="68" fill="#EF4444" opacity="0.85" />
          <circle cx="0" cy="0" r="90" fill="#EF4444" opacity="0.2" />
        </g>

        {/* Floating Rising Ash/Embers */}
        {Array.from({ length: 28 }).map((_, idx) => {
          const rawY = 1920 - ((frame * 2.2 + idx * 80) % 1920);
          const x = (idx * 43) % 1080;
          const drift = Math.sin((frame + idx * 10) * 0.05) * 20;
          return (
            <circle
              key={`ember-${idx}`}
              cx={x + drift}
              cy={rawY}
              r={1.5 + (idx % 3)}
              fill="#FDE047"
              opacity={0.65}
            />
          );
        })}

        {/* Silhouettes of the Golden Palace of Lanka on Midground (y: 1100 to 1450) */}
        <g transform="translate(0, 1140)">
          {/* Main Royal Domes & Arches */}
          {/* Center Grand Dome */}
          <path
            d="M 440 320 C 440 180, 500 120, 540 80 C 580 120, 640 180, 640 320 Z"
            fill="url(#palaceGoldGrad)"
          />
          {/* Spire & Waving Red Flag */}
          <line x1="540" y1="80" x2="540" y2="20" stroke="#FDE047" strokeWidth="4" />
          <polygon
            points={`540,20 ${540 + Math.sin(frame * 0.2) * 5 + 40},32 540,44`}
            fill="#EF4444"
          />

          {/* Left Wing Palaces */}
          <path d="M 120 320 C 120 220, 170 160, 210 130 C 250 160, 300 220, 300 320 Z" fill="#92400E" />
          <line x1="210" y1="130" x2="210" y2="70" stroke="#F59E0B" strokeWidth="3" />
          <polygon points="210,70 240,80 210,90" fill="#EF4444" />

          {/* Right Wing Palaces */}
          <path d="M 780 320 C 780 220, 830 160, 870 130 C 910 160, 960 220, 960 320 Z" fill="#92400E" />
          <line x1="870" y1="130" x2="870" y2="70" stroke="#F59E0B" strokeWidth="3" />
          <polygon points="870,70 900,80 870,90" fill="#EF4444" />

          {/* Glowing Windows */}
          <rect x="520" y="220" width="40" height="60" rx="20" fill="#FEF08A" opacity="0.7" />
          <rect x="195" y="240" width="30" height="45" rx="15" fill="#FEF08A" opacity="0.6" />
          <rect x="855" y="240" width="30" height="45" rx="15" fill="#FEF08A" opacity="0.6" />
        </g>

        {/* Rocky Lanka Battlefield Ground (y: 1450 to 1920) */}
        <polygon points="0,1920 0,1460 320,1430 700,1460 1080,1420 1080,1920" fill="url(#battlegroundGrad)" />
      </svg>
      {children}
    </div>
  );
};

// ============================================================================
// 3. CURTAIN WIPE TRANSITION (Smooth 10-Frame Scene Transition)
// ============================================================================
export const CurtainWipeTransition: React.FC<{
  progress: number; // 0.0 to 1.0
  direction?: 'horizontal' | 'vertical';
}> = ({ progress, direction = 'horizontal' }) => {
  if (progress <= 0 || progress >= 1.0) return null;

  const curtainWidth = interpolate(progress, [0, 0.5, 1.0], [0, 540, 0]);

  if (direction === 'horizontal') {
    return (
      <div style={{ position: 'absolute', inset: 0, zIndex: 100, pointerEvents: 'none' }}>
        {/* Left Curtain */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: curtainWidth,
            backgroundColor: '#0F172A',
            borderRight: '4px solid #FACC15',
          }}
        />
        {/* Right Curtain */}
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: curtainWidth,
            backgroundColor: '#0F172A',
            borderLeft: '4px solid #FACC15',
          }}
        />
      </div>
    );
  }

  return null;
};
