import React from 'react';
import { useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';

export interface ChartDataPoint {
  day: number;
  value: number;
  label: string;
}

export interface AnimatedChartStageProps {
  title?: string;
  points?: ChartDataPoint[];
  accentColor?: string; // default #22C55E
  showGrid?: boolean;
}

const DEFAULT_POINTS: ChartDataPoint[] = [
  { day: 1, value: 1, label: '€1' },
  { day: 7, value: 64, label: '€64' },
  { day: 11, value: 1024, label: '€1,024' },
  { day: 14, value: 8192, label: '€8,192' },
  { day: 16, value: 32768, label: '€32,768' },
  { day: 17, value: 65536, label: '€65,536' },
];

export const AnimatedChartStage: React.FC<AnimatedChartStageProps> = ({
  title = 'EXPONENTIAL COMPOUNDING TRAJECTORY',
  points = DEFAULT_POINTS,
  accentColor = '#22C55E',
  showGrid = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const chartSpring = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
  });

  const width = 840;
  const height = 480;
  const padX = 70;
  const padY = 50;

  const maxVal = Math.max(...points.map((p) => p.value));
  const maxDay = Math.max(...points.map((p) => p.day));

  // Map data to SVG coordinates
  const svgPoints = points.map((p) => {
    const x = padX + ((p.day - 1) / (maxDay - 1)) * (width - 2 * padX);
    // Log scale for visible J-curve
    const normalized = Math.log10(p.value) / Math.log10(maxVal);
    const y = height - padY - normalized * (height - 2 * padY);
    return { ...p, x, y };
  });

  // Build path d
  const pathD = svgPoints.reduce((acc, curr, idx) => {
    return idx === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
  }, '');

  // Progress of drawing
  const drawProgress = interpolate(frame, [10, 50], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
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
      {title && (
        <div
          style={{
            fontFamily: '"JetBrains Mono", Courier, monospace',
            fontSize: 22,
            fontWeight: 800,
            color: accentColor,
            letterSpacing: 2,
            marginBottom: 24,
            textAlign: 'center',
          }}
        >
          // {title.toUpperCase()}
        </div>
      )}

      {/* Chart Box */}
      <div
        style={{
          width,
          height,
          position: 'relative',
          backgroundColor: 'rgba(9, 14, 26, 0.94)',
          border: '2px solid rgba(255, 255, 255, 0.14)',
          borderRadius: 24,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85)',
          overflow: 'hidden',
          transform: `scale(${interpolate(chartSpring, [0, 1], [0.92, 1])})`,
          opacity: chartSpring,
        }}
      >
        <svg width={width} height={height} style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={accentColor} stopOpacity={0.35} />
              <stop offset="100%" stopColor={accentColor} stopOpacity={0.0} />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {showGrid &&
            [0.25, 0.5, 0.75].map((frac, idx) => {
              const y = padY + frac * (height - 2 * padY);
              return (
                <line
                  key={`grid-${idx}`}
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                />
              );
            })}

          {/* Area fill */}
          <path
            d={`${pathD} L ${width - padX} ${height - padY} L ${padX} ${height - padY} Z`}
            fill="url(#chartGradient)"
            opacity={drawProgress}
          />

          {/* Glowing Stroke Path */}
          <path
            d={pathD}
            fill="none"
            stroke={accentColor}
            strokeWidth={5}
            strokeDasharray={1200}
            strokeDashoffset={1200 * (1 - drawProgress)}
            style={{
              filter: `drop-shadow(0 0 12px ${accentColor})`,
            }}
          />

          {/* Interactive milestone dots */}
          {svgPoints.map((pt, idx) => {
            const isVisible = drawProgress >= (idx / (svgPoints.length - 1)) * 0.9;
            if (!isVisible) return null;

            return (
              <g key={`pt-${idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={8}
                  fill="#FFFFFF"
                  stroke={accentColor}
                  strokeWidth={4}
                  style={{ filter: `drop-shadow(0 0 10px ${accentColor})` }}
                />
              </g>
            );
          })}
        </svg>

        {/* Milestone Callout Tags */}
        {svgPoints.map((pt, idx) => {
          const isVisible = drawProgress >= (idx / (svgPoints.length - 1)) * 0.9;
          if (!isVisible) return null;

          return (
            <div
              key={`label-${idx}`}
              style={{
                position: 'absolute',
                left: pt.x,
                top: pt.y - 48,
                transform: 'translateX(-50%)',
                backgroundColor: 'rgba(5, 8, 16, 0.92)',
                border: `1.5px solid ${accentColor}`,
                borderRadius: 8,
                padding: '4px 10px',
                whiteSpace: 'nowrap',
                boxShadow: `0 4px 14px rgba(0,0,0,0.8)`,
              }}
            >
              <span
                style={{
                  fontFamily: '"JetBrains Mono", Courier, monospace',
                  fontSize: 16,
                  fontWeight: 900,
                  color: '#FFFFFF',
                }}
              >
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
