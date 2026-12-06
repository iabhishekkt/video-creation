import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';

export const CinematicSceneTest: React.FC = () => {
  const frame = useCurrentFrame();

  // Subtle cinematic push-in (no distortion, 100% stable)
  const scale = interpolate(frame, [0, 90], [1.0, 1.04]);
  const translateY = interpolate(frame, [0, 90], [0, -15]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* 1. MASTER CINEMATIC AI PLATE */}
      <AbsoluteFill
        style={{
          transform: `scale(${scale}) translateY(${translateY}px)`,
          transformOrigin: 'center center',
        }}
      >
        <Img
          src={staticFile('scenes/scene_01_hook.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        {/* Diegetic pulsing glow on the card */}
        <div
          style={{
            position: 'absolute',
            bottom: '21%',
            right: '18%',
            width: '280px',
            height: '160px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, rgba(56, 189, 248, 0) 70%)',
            mixBlendMode: 'screen',
            opacity: interpolate(Math.sin(frame * 0.1), [-1, 1], [0.6, 1.0]),
            pointerEvents: 'none',
          }}
        />
      </AbsoluteFill>

      {/* 2. TOP & BOTTOM VIGNETTE / SCRIM FOR READABILITY */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(3, 7, 18, 0.75) 0%, rgba(3, 7, 18, 0) 20%, rgba(3, 7, 18, 0) 75%, rgba(3, 7, 18, 0.85) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* 3. MINIMALIST TOP PILL HUD (SAFE NOTCH ZONE) */}
      <div
        style={{
          position: 'absolute',
          top: '75px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          background: 'rgba(5, 10, 20, 0.85)',
          border: '1.5px solid rgba(56, 189, 248, 0.4)',
          borderRadius: '999px',
          padding: '12px 32px',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.7), 0 0 20px rgba(56, 189, 248, 0.2)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <span
          style={{
            color: '#38BDF8',
            fontSize: '24px',
            fontWeight: 800,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          ● CARD ACTIVE
        </span>
        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '24px' }}>|</span>
        <span
          style={{
            color: '#FFFFFF',
            fontSize: '26px',
            fontWeight: 900,
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          LIMIT: $50,000
        </span>
      </div>

      {/* 4. CONTIGUOUS KINETIC SUBTITLES (BOTTOM SAFE ZONE) */}
      <div
        style={{
          position: 'absolute',
          bottom: '90px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          background: 'rgba(4, 7, 15, 0.82)',
          border: '1.5px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '24px',
          padding: '14px 32px',
          boxShadow: '0 16px 40px rgba(0,0,0,0.9)',
          backdropFilter: 'blur(10px)',
          maxWidth: '880px',
        }}
      >
        <span
          style={{
            color: '#FFFFFF',
            fontSize: '36px',
            fontWeight: 900,
            fontFamily: 'system-ui, -apple-system, sans-serif',
            letterSpacing: '1px',
            textTransform: 'uppercase',
            textShadow: '0 2px 8px rgba(0,0,0,0.95)',
          }}
        >
          AT 3:00 AM,{' '}
          <span style={{ color: '#FACC15', textShadow: '0 0 16px rgba(250, 204, 21, 0.8)' }}>
            A JET-BLACK CARD
          </span>{' '}
          APPEARS.
        </span>
      </div>
    </AbsoluteFill>
  );
};
