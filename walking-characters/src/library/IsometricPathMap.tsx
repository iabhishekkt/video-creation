import React from 'react';
import { useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';

export interface PathNode {
  id: string;
  x: number;
  y: number;
  label: string;
  subLabel?: string;
  isUnlocked?: boolean;
}

export interface IsometricPathMapProps {
  nodes: PathNode[];
  title?: string;
  activeNodeIndex?: number;
}

export const IsometricPathMap: React.FC<IsometricPathMapProps> = ({
  nodes,
  title = '// COMPOUNDING TRAJECTORY MAP',
  activeNodeIndex = 2,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const mapSpring = spring({
    frame,
    fps,
    config: { damping: 15, mass: 0.9, stiffness: 110 },
  });

  const progress = interpolate(frame, [10, 60], [0, activeNodeIndex], {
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
        perspective: 1100,
      }}
    >
      {title && (
        <div
          style={{
            fontFamily: '"JetBrains Mono", Courier, monospace',
            fontSize: 22,
            fontWeight: 800,
            color: '#38BDF8',
            letterSpacing: 2,
            marginBottom: 30,
            textAlign: 'center',
          }}
        >
          {title}
        </div>
      )}

      {/* Isometric Canvas */}
      <div
        style={{
          width: 820,
          height: 640,
          position: 'relative',
          transform: `
            rotateX(42deg)
            rotateZ(-28deg)
            scale(${interpolate(mapSpring, [0, 1], [0.85, 1])})
          `,
          transformStyle: 'preserve-3d',
          backgroundColor: 'rgba(8, 12, 22, 0.7)',
          border: '2px solid rgba(56, 189, 248, 0.25)',
          borderRadius: 32,
          boxShadow: '0 40px 100px rgba(0, 0, 0, 0.9)',
          overflow: 'hidden',
        }}
      >
        {/* Isometric Grid Lines */}
        <svg
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <defs>
            <pattern id="iso-grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke="rgba(255, 255, 255, 0.05)"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#iso-grid)" />

          {/* Glowing connecting route */}
          {nodes.map((node, i) => {
            if (i === 0) return null;
            const prev = nodes[i - 1];
            const isDrawn = progress >= i - 0.2;
            return (
              <line
                key={`line-${i}`}
                x1={prev.x}
                y1={prev.y}
                x2={node.x}
                y2={node.y}
                stroke={isDrawn ? '#38BDF8' : 'rgba(255, 255, 255, 0.15)'}
                strokeWidth={isDrawn ? 6 : 2}
                strokeDasharray={isDrawn ? 'none' : '6 6'}
                style={{
                  filter: isDrawn ? 'drop-shadow(0 0 10px #38BDF8)' : 'none',
                  transition: 'stroke 0.3s ease',
                }}
              />
            );
          })}
        </svg>

        {/* Nodes */}
        {nodes.map((node, idx) => {
          const isActive = idx <= activeNodeIndex;
          const isPulse = idx === Math.floor(progress);

          return (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                left: node.x - 24,
                top: node.y - 24,
                width: 48,
                height: 48,
                borderRadius: '50%',
                backgroundColor: isActive ? '#38BDF8' : '#1E293B',
                border: `3px solid ${isActive ? '#FFFFFF' : 'rgba(255,255,255,0.2)'}`,
                boxShadow: isActive ? '0 0 24px #38BDF8' : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `scale(${isPulse ? 1.25 : 1.0})`,
                transition: 'transform 0.15s ease',
              }}
            >
              <span
                style={{
                  fontFamily: '"JetBrains Mono", Courier, monospace',
                  fontWeight: 900,
                  fontSize: 18,
                  color: isActive ? '#000000' : 'rgba(255,255,255,0.5)',
                }}
              >
                {idx + 1}
              </span>

              {/* Floating label tag */}
              <div
                style={{
                  position: 'absolute',
                  top: 54,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  whiteSpace: 'nowrap',
                  backgroundColor: 'rgba(5, 8, 16, 0.95)',
                  border: '1.5px solid rgba(255,255,255,0.18)',
                  padding: '6px 14px',
                  borderRadius: 10,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    fontFamily: 'Inter, system-ui, sans-serif',
                    fontSize: 16,
                    fontWeight: 800,
                    color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                  }}
                >
                  {node.label}
                </div>
                {node.subLabel && (
                  <div
                    style={{
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: 12,
                      color: isActive ? '#FACC15' : 'rgba(255,255,255,0.4)',
                    }}
                  >
                    {node.subLabel}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
