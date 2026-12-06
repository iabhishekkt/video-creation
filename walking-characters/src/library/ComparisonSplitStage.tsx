import React from 'react';
import { useCurrentFrame, spring, interpolate, useVideoConfig } from 'remotion';

export interface ComparisonOption {
  keyTag: string; // e.g. "OPTION A"
  headline: string; // e.g. "PAY €50,000 FIND SAM"
  subtitle: string; // e.g. "Save his life, but drop your streak"
  accentColor: string; // e.g. #EF4444
  metricValue?: string; // e.g. "-€50,000"
  metricLabel?: string; // e.g. "IMMEDIATE LOSS"
}

export interface ComparisonSplitStageProps {
  headerTitle?: string;
  optionA: ComparisonOption;
  optionB: ComparisonOption;
  deltaBadge?: string;
}

export const ComparisonSplitStage: React.FC<ComparisonSplitStageProps> = ({
  headerTitle = '// THE CRITICAL DIVERGENCE',
  optionA,
  optionB,
  deltaBadge,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const springA = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
  });

  const springB = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        padding: '0 40px',
      }}
    >
      {/* Title */}
      {headerTitle && (
        <div
          style={{
            fontFamily: '"JetBrains Mono", Courier, monospace',
            fontSize: 22,
            fontWeight: 800,
            color: '#38BDF8',
            letterSpacing: 2,
            marginBottom: 28,
            textAlign: 'center',
          }}
        >
          {headerTitle}
        </div>
      )}

      {/* Cards Container (Stacked vertically to preserve 1080x1920 mobile viewport width) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
          width: 820,
        }}
      >
        {/* Option A Card */}
        <div
          style={{
            padding: '28px 36px',
            borderRadius: 24,
            backgroundColor: 'rgba(12, 17, 28, 0.94)',
            border: `2px solid ${optionA.accentColor}`,
            boxShadow: `0 16px 45px rgba(0, 0, 0, 0.8), 0 0 25px ${optionA.accentColor}22`,
            transform: `scale(${interpolate(springA, [0, 1], [0.92, 1])})`,
            opacity: springA,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: '"JetBrains Mono", Courier, monospace',
                fontSize: 18,
                fontWeight: 900,
                color: optionA.accentColor,
                letterSpacing: 1.5,
                marginBottom: 6,
              }}
            >
              {optionA.keyTag.toUpperCase()}
            </div>
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 34,
                fontWeight: 900,
                color: '#FFFFFF',
                marginBottom: 6,
              }}
            >
              {optionA.headline}
            </div>
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 20,
                color: 'rgba(255, 255, 255, 0.7)',
              }}
            >
              {optionA.subtitle}
            </div>
          </div>

          {optionA.metricValue && (
            <div style={{ textAlign: 'right', minWidth: 160 }}>
              <div
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 36,
                  fontWeight: 900,
                  color: optionA.accentColor,
                }}
              >
                {optionA.metricValue}
              </div>
              {optionA.metricLabel && (
                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 14,
                    color: 'rgba(255,255,255,0.5)',
                  }}
                >
                  {optionA.metricLabel}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Option B Card */}
        <div
          style={{
            padding: '28px 36px',
            borderRadius: 24,
            backgroundColor: 'rgba(12, 17, 28, 0.94)',
            border: `2px solid ${optionB.accentColor}`,
            boxShadow: `0 16px 45px rgba(0, 0, 0, 0.8), 0 0 25px ${optionB.accentColor}22`,
            transform: `scale(${interpolate(springB, [0, 1], [0.92, 1])})`,
            opacity: springB,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: '"JetBrains Mono", Courier, monospace',
                fontSize: 18,
                fontWeight: 900,
                color: optionB.accentColor,
                letterSpacing: 1.5,
                marginBottom: 6,
              }}
            >
              {optionB.keyTag.toUpperCase()}
            </div>
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 34,
                fontWeight: 900,
                color: '#FFFFFF',
                marginBottom: 6,
              }}
            >
              {optionB.headline}
            </div>
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 20,
                color: 'rgba(255, 255, 255, 0.7)',
              }}
            >
              {optionB.subtitle}
            </div>
          </div>

          {optionB.metricValue && (
            <div style={{ textAlign: 'right', minWidth: 160 }}>
              <div
                style={{
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 36,
                  fontWeight: 900,
                  color: optionB.accentColor,
                }}
              >
                {optionB.metricValue}
              </div>
              {optionB.metricLabel && (
                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 14,
                    color: 'rgba(255,255,255,0.5)',
                  }}
                >
                  {optionB.metricLabel}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delta Badge if provided */}
      {deltaBadge && (
        <div
          style={{
            marginTop: 22,
            fontFamily: '"JetBrains Mono", Courier, monospace',
            fontSize: 20,
            fontWeight: 800,
            color: '#FACC15',
            backgroundColor: 'rgba(250, 204, 21, 0.12)',
            border: '1.5px solid rgba(250, 204, 21, 0.4)',
            borderRadius: 14,
            padding: '8px 20px',
            letterSpacing: 1.5,
          }}
        >
          {deltaBadge.toUpperCase()}
        </div>
      )}
    </div>
  );
};
