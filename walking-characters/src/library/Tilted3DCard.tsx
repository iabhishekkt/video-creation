import React from 'react';
import { useCurrentFrame, spring, interpolate, useVideoConfig } from 'remotion';

export interface Tilted3DCardProps {
  kicker?: string;
  title: string;
  valueText?: string;
  bodyText?: string;
  badgeText?: string;
  accentColor?: string; // e.g. #38BDF8 or #EF4444 or #10B981
  tiltAngleX?: number; // e.g. 8 deg
  tiltAngleY?: number; // e.g. -12 deg
  width?: number; // default 760
  delayFrames?: number;
}

export const Tilted3DCard: React.FC<Tilted3DCardProps> = ({
  kicker,
  title,
  valueText,
  bodyText,
  badgeText,
  accentColor = '#38BDF8',
  tiltAngleX = 6,
  tiltAngleY = -8,
  width = 760,
  delayFrames = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const adjustedFrame = Math.max(0, frame - delayFrames);
  const cardSpring = spring({
    frame: adjustedFrame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
  });

  // Subtle breathing float on perspective axes
  const floatY = Math.sin(frame / 20) * 8;
  const floatRotate = Math.cos(frame / 25) * 1.5;

  return (
    <div
      style={{
        perspective: 1200,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        width: '100%',
      }}
    >
      <div
        style={{
          width,
          padding: '36px 44px',
          borderRadius: 28,
          backgroundColor: 'rgba(12, 17, 29, 0.94)',
          border: `2px solid ${accentColor}55`,
          boxShadow: `0 30px 80px rgba(0, 0, 0, 0.85), 0 0 40px ${accentColor}22`,
          backdropFilter: 'blur(20px)',
          transformStyle: 'preserve-3d',
          transform: `
            scale(${interpolate(cardSpring, [0, 1], [0.85, 1])})
            translateY(${floatY + (1 - cardSpring) * 60}px)
            rotateX(${tiltAngleX}deg)
            rotateY(${tiltAngleY + floatRotate}deg)
          `,
          opacity: cardSpring,
        }}
      >
        {/* Top Rail: Kicker & Badge */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 20,
          }}
        >
          {kicker && (
            <span
              style={{
                fontFamily: '"JetBrains Mono", Courier, monospace',
                fontSize: 18,
                fontWeight: 700,
                color: accentColor,
                letterSpacing: 2,
              }}
            >
              {kicker.toUpperCase()}
            </span>
          )}

          {badgeText && (
            <span
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 16,
                fontWeight: 900,
                padding: '6px 16px',
                borderRadius: 12,
                backgroundColor: accentColor,
                color: '#000000',
                letterSpacing: 1,
                boxShadow: `0 0 16px ${accentColor}`,
              }}
            >
              {badgeText.toUpperCase()}
            </span>
          )}
        </div>

        {/* Card Title */}
        <h2
          style={{
            fontFamily: 'Inter, system-ui, sans-serif',
            fontSize: 44,
            fontWeight: 900,
            color: '#FFFFFF',
            margin: '0 0 14px 0',
            lineHeight: 1.15,
            letterSpacing: -0.5,
          }}
        >
          {title}
        </h2>

        {/* Giant Hero Value if present */}
        {valueText && (
          <div
            style={{
              fontFamily: '"JetBrains Mono", Courier, monospace',
              fontSize: 64,
              fontWeight: 900,
              color: accentColor,
              margin: '12px 0 16px 0',
              textShadow: `0 0 24px ${accentColor}88`,
            }}
          >
            {valueText}
          </div>
        )}

        {/* Descriptive Body */}
        {bodyText && (
          <p
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 24,
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.8)',
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            {bodyText}
          </p>
        )}
      </div>
    </div>
  );
};
