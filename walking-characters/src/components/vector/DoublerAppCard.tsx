import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

interface DoublerAppCardProps {
  scene: 1 | 2 | 3 | 5 | 6 | 7;
  balance: number;
  scale?: number;
}

export const DoublerAppCard: React.FC<DoublerAppCardProps> = ({
  scene,
  balance,
  scale = 1.0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Stable position - no floating bob
  const floatY = 0;

  // Pop-in spring
  const cardSpring = spring({
    frame: scene === 1 ? frame : frame - (scene === 2 ? 95 : scene === 3 ? 240 : 0),
    fps,
    config: { damping: 12, stiffness: 220 },
  });

  return (
    <div
      style={{
        transform: `translateY(${floatY}px) scale(${cardSpring * scale})`,
        transformOrigin: 'center center',
        background: 'rgba(11, 15, 25, 0.94)',
        border: '3px solid #10B981',
        borderRadius: '32px',
        padding: '24px 32px',
        boxShadow:
          '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 35px rgba(16, 185, 129, 0.35)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '560px',
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Radiant Glow Sweep */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: `${(frame * 8) % 800 - 200}px`,
          width: '80px',
          height: '100%',
          background:
            'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.15), transparent)',
          transform: 'skewX(-25deg)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(16, 185, 129, 0.2)',
          border: '1px solid #10B981',
          borderRadius: '20px',
          padding: '6px 18px',
          marginBottom: '14px',
        }}
      >
        <span style={{ fontSize: '18px' }}>⚡</span>
        <span
          style={{
            color: '#34D399',
            fontSize: '14px',
            fontWeight: 800,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          {scene === 1
            ? 'MYSTERIOUS APP INSTALLED'
            : scene === 2
            ? 'MIDNIGHT DOUBLER ACTIVE'
            : 'DAY 11 / 20 PROGRESS'}
        </span>
      </div>

      {/* App Title & Icon */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          marginBottom: '12px',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #10B981, #047857)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 15px rgba(16, 185, 129, 0.6)',
            fontSize: '26px',
          }}
        >
          📈
        </div>
        <div
          style={{
            color: '#FFFFFF',
            fontSize: '28px',
            fontWeight: 900,
            letterSpacing: '1px',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          THE DOUBLER
        </div>
      </div>

      {/* Live Balance Counter */}
      <div
        style={{
          fontSize: '76px',
          fontWeight: 900,
          fontFamily: 'Impact, "Arial Black", sans-serif',
          color: '#34D399',
          letterSpacing: '2px',
          textShadow: '0 0 25px rgba(52, 211, 153, 0.6)',
          lineHeight: '1',
          margin: '8px 0',
        }}
      >
        €{balance.toLocaleString()}.00
      </div>

      {/* Subtitle / Mechanic Description */}
      <div
        style={{
          color: '#94A3B8',
          fontSize: '16px',
          fontWeight: 700,
          letterSpacing: '1.5px',
          textTransform: 'uppercase',
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        {scene === 1 && 'EVERY MIDNIGHT • DOUBLES AUTOMATICALLY'}
        {scene === 2 && '⚡ MULTIPLYING 2X EVERY 24 HOURS ⚡'}
        {scene === 3 && '🎯 TARGET: €1,048,576 IN 9 DAYS (RETIRED)'}
      </div>
    </div>
  );
};
