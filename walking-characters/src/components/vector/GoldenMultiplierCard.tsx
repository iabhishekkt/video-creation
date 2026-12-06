import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

interface GoldenMultiplierCardProps {
  scale?: number;
}

export const GoldenMultiplierCard: React.FC<GoldenMultiplierCardProps> = ({
  scale = 1.0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({
    frame: frame - 1141,
    fps,
    config: { damping: 10, stiffness: 240 },
  });

  const rayAngle = ((frame - 1141) * 2) % 360;

  return (
    <div
      style={{
        transform: `scale(${cardSpring * scale})`,
        transformOrigin: 'center center',
        background: 'linear-gradient(180deg, #271A05 0%, #150E02 100%)',
        border: '3px solid #F59E0B',
        borderRadius: '36px',
        padding: '28px 36px',
        boxShadow:
          '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 50px rgba(245, 158, 11, 0.6), inset 0 0 30px rgba(245, 158, 11, 0.2)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '580px',
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* Background Rotating Sunburst Rays */}
      <div
        style={{
          position: 'absolute',
          top: '-50%',
          left: '-50%',
          width: '200%',
          height: '200%',
          background:
            'repeating-conic-gradient(from 0deg, rgba(245, 158, 11, 0.08) 0deg 15deg, transparent 15deg 30deg)',
          transform: `rotate(${rayAngle}deg)`,
          pointerEvents: 'none',
        }}
      />

      {/* Top Floating Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: 'rgba(245, 158, 11, 0.25)',
          border: '1px solid #F59E0B',
          borderRadius: '20px',
          padding: '6px 20px',
          marginBottom: '14px',
          boxShadow: '0 0 20px rgba(245, 158, 11, 0.4)',
        }}
      >
        <span style={{ fontSize: '20px' }}>🌟</span>
        <span
          style={{
            color: '#FDE047',
            fontSize: '14px',
            fontWeight: 900,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          SECRET KARMA BONUS ACTIVATED
        </span>
      </div>

      {/* Headline */}
      <div
        style={{
          color: '#FFFFFF',
          fontSize: '28px',
          fontWeight: 900,
          fontFamily: 'Impact, Arial Black, sans-serif',
          letterSpacing: '1px',
          textAlign: 'center',
          textShadow: '0 0 20px rgba(253, 224, 71, 0.8)',
        }}
      >
        COMPASSION MULTIPLIER UNLOCKED!
      </div>

      {/* Subtext */}
      <div
        style={{
          color: '#FDE68A',
          fontSize: '15px',
          fontWeight: 700,
          letterSpacing: '1px',
          marginTop: '6px',
          textTransform: 'uppercase',
        }}
      >
        You chose friendship over greed.
      </div>

      {/* Big Multiplier Callout */}
      <div
        style={{
          fontSize: '84px',
          fontWeight: 900,
          fontFamily: 'Impact, "Arial Black", sans-serif',
          color: '#FDE047',
          letterSpacing: '3px',
          textShadow:
            '0 0 30px #F59E0B, 0 0 60px rgba(245, 158, 11, 0.8), 0 4px 8px #000000',
          margin: '12px 0 6px 0',
        }}
      >
        10X TOMORROW
      </div>

      {/* Target Balance Progression */}
      <div
        style={{
          background: 'rgba(0, 0, 0, 0.6)',
          border: '1px solid rgba(253, 224, 71, 0.3)',
          borderRadius: '18px',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
        }}
      >
        <span
          style={{
            color: '#94A3B8',
            fontSize: '20px',
            fontWeight: 800,
            fontFamily: 'Impact',
          }}
        >
          €224.00
        </span>
        <span style={{ color: '#FDE047', fontSize: '24px', fontWeight: 900 }}>
          ──►
        </span>
        <span
          style={{
            color: '#34D399',
            fontSize: '26px',
            fontWeight: 900,
            fontFamily: 'Impact',
            textShadow: '0 0 15px #34D399',
          }}
        >
          €2,240.00!
        </span>
      </div>
    </div>
  );
};
