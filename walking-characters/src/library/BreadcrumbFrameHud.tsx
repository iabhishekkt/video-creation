import React from 'react';
import { useCurrentFrame } from 'remotion';

export interface BreadcrumbFrameHudProps {
  sectionLabel: string; // e.g. "// THE STREAK CONTINGENCY"
  metricLabel?: string; // e.g. "BALANCE" or "FRAME"
  metricValue?: string; // e.g. "€32,768" or "00482"
  statusBadge?: string; // e.g. "COMPOUNDING" or "ACTIVE"
  statusColor?: string; // default #22C55E
}

export const BreadcrumbFrameHud: React.FC<BreadcrumbFrameHudProps> = ({
  sectionLabel,
  metricLabel,
  metricValue,
  statusBadge,
  statusColor = '#22C55E',
}) => {
  const frame = useCurrentFrame();

  const formattedFrame = metricValue || `FRAME: ${String(frame).padStart(5, '0')}`;

  return (
    <div
      style={{
        position: 'absolute',
        top: 140,
        left: 48,
        right: 48,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '14px 28px',
        backgroundColor: 'rgba(8, 12, 22, 0.88)',
        border: '1.5px solid rgba(255, 255, 255, 0.12)',
        borderRadius: 18,
        backdropFilter: 'blur(16px)',
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.75)',
        zIndex: 90,
      }}
    >
      {/* Left: Section Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            backgroundColor: statusColor,
            boxShadow: `0 0 10px ${statusColor}`,
            opacity: frame % 30 < 15 ? 1 : 0.6,
          }}
        />
        <span
          style={{
            fontFamily: '"JetBrains Mono", Courier, monospace',
            fontSize: 22,
            fontWeight: 800,
            color: '#FFFFFF',
            letterSpacing: 2,
          }}
        >
          {sectionLabel.toUpperCase()}
        </span>
      </div>

      {/* Right: Metric / Frame Ticker */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {statusBadge && (
          <span
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 16,
              fontWeight: 900,
              padding: '4px 12px',
              borderRadius: 8,
              backgroundColor: `${statusColor}22`,
              border: `1px solid ${statusColor}66`,
              color: statusColor,
              letterSpacing: 1,
            }}
          >
            {statusBadge.toUpperCase()}
          </span>
        )}

        <div style={{ textAlign: 'right' }}>
          {metricLabel && (
            <div
              style={{
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: 12,
                fontWeight: 700,
                color: 'rgba(255, 255, 255, 0.5)',
                letterSpacing: 1.5,
              }}
            >
              {metricLabel.toUpperCase()}
            </div>
          )}
          <div
            style={{
              fontFamily: '"JetBrains Mono", Courier, monospace',
              fontSize: 24,
              fontWeight: 900,
              color: '#FACC15',
              letterSpacing: 1,
            }}
          >
            {formattedFrame}
          </div>
        </div>
      </div>
    </div>
  );
};
