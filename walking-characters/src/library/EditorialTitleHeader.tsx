import React from 'react';
import { useCurrentFrame, spring, interpolate, useVideoConfig } from 'remotion';

export interface EditorialTitleHeaderProps {
  categoryTag?: string; // e.g. "// THE ARCHITECTURE OF CASINOS"
  mainTitle: string; // e.g. "WHY CASINOS NEVER HAVE CLOCKS"
  subtitle?: string; // e.g. "ENGINEERED PSYCHOLOGY & CIRCADIAN LOCK"
  accentColor?: string; // default #38BDF8
}

export const EditorialTitleHeader: React.FC<EditorialTitleHeaderProps> = ({
  categoryTag = '// DIRECTIVE',
  mainTitle,
  subtitle,
  accentColor = '#38BDF8',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
  });

  const lineWidth = interpolate(frame, [5, 25], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        padding: '0 40px',
        maxWidth: 960,
        margin: '0 auto',
      }}
    >
      {/* Category / System Tag */}
      <div
        style={{
          fontFamily: '"JetBrains Mono", Courier, monospace',
          fontSize: 22,
          fontWeight: 700,
          color: accentColor,
          letterSpacing: 3,
          marginBottom: 12,
          opacity: titleSpring,
          transform: `translateY(${(1 - titleSpring) * -15}px)`,
        }}
      >
        {categoryTag.toUpperCase()}
      </div>

      {/* Main Massive Editorial Title */}
      <h1
        style={{
          fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
          fontSize: 64,
          fontWeight: 900,
          color: '#FFFFFF',
          lineHeight: 1.08,
          letterSpacing: -1,
          margin: 0,
          textTransform: 'uppercase',
          textShadow: '0 8px 30px rgba(0, 0, 0, 0.85)',
          opacity: titleSpring,
          transform: `scale(${interpolate(titleSpring, [0, 1], [0.92, 1])})`,
        }}
      >
        {mainTitle}
      </h1>

      {/* Dynamic Animated Line Indicator */}
      <div
        style={{
          width: `${lineWidth}%`,
          maxWidth: 420,
          height: 4,
          backgroundColor: accentColor,
          borderRadius: 2,
          marginTop: 18,
          marginBottom: subtitle ? 14 : 0,
          boxShadow: `0 0 16px ${accentColor}`,
        }}
      />

      {/* Optional Subtitle */}
      {subtitle && (
        <p
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 26,
            fontWeight: 500,
            color: 'rgba(255, 255, 255, 0.72)',
            margin: 0,
            letterSpacing: 0.5,
            opacity: interpolate(frame, [15, 30], [0, 1], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            }),
          }}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
};
