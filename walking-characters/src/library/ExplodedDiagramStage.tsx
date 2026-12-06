import React from 'react';
import { useCurrentFrame, spring, interpolate, useVideoConfig } from 'remotion';

export interface DiagramLayer {
  id: string;
  label: string;
  description: string;
  accentColor: string;
}

export interface ExplodedDiagramStageProps {
  layers: DiagramLayer[];
  title?: string;
  spreadDistance?: number; // default 140px
}

export const ExplodedDiagramStage: React.FC<ExplodedDiagramStageProps> = ({
  layers,
  title = 'STRUCTURAL DECONSTRUCTION',
  spreadDistance = 150,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const explosionSpring = spring({
    frame,
    fps,
    config: { damping: 16, mass: 1.0, stiffness: 100 },
  });

  const centerIndex = (layers.length - 1) / 2;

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
      {/* Stage Header */}
      {title && (
        <div
          style={{
            fontFamily: '"JetBrains Mono", Courier, monospace',
            fontSize: 22,
            fontWeight: 800,
            color: '#38BDF8',
            letterSpacing: 3,
            marginBottom: 40,
            textAlign: 'center',
          }}
        >
          // {title.toUpperCase()}
        </div>
      )}

      {/* Exploded Stack */}
      <div
        style={{
          position: 'relative',
          width: 820,
          height: 600,
          perspective: 1000,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {layers.map((layer, idx) => {
          const offsetMultiplier = idx - centerIndex;
          const targetY = offsetMultiplier * spreadDistance;
          const currentY = interpolate(explosionSpring, [0, 1], [0, targetY]);

          const layerDelay = idx * 4;
          const itemSpring = spring({
            frame: Math.max(0, frame - layerDelay),
            fps,
            config: { damping: 14, mass: 0.8, stiffness: 120 },
          });

          return (
            <div
              key={layer.id}
              style={{
                position: 'absolute',
                width: 760,
                padding: '24px 32px',
                borderRadius: 20,
                backgroundColor: 'rgba(11, 16, 28, 0.92)',
                border: `2px solid ${layer.accentColor}`,
                boxShadow: `0 20px 50px rgba(0, 0, 0, 0.75), 0 0 25px ${layer.accentColor}33`,
                transform: `
                  translateY(${currentY}px)
                  rotateX(12deg)
                  scale(${interpolate(itemSpring, [0, 1], [0.92, 1])})
                `,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backdropFilter: 'blur(14px)',
                zIndex: layers.length - idx,
              }}
            >
              {/* Left: Tag + Name */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: layer.accentColor,
                    color: '#000000',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: '"JetBrains Mono", Courier, monospace',
                    fontWeight: 900,
                    fontSize: 22,
                  }}
                >
                  0{idx + 1}
                </div>
                <div>
                  <div
                    style={{
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 28,
                      fontWeight: 800,
                      color: '#FFFFFF',
                      letterSpacing: -0.5,
                    }}
                  >
                    {layer.label}
                  </div>
                  <div
                    style={{
                      fontFamily: 'Inter, system-ui, sans-serif',
                      fontSize: 18,
                      color: 'rgba(255, 255, 255, 0.65)',
                    }}
                  >
                    {layer.description}
                  </div>
                </div>
              </div>

              {/* Status indicator line */}
              <div
                style={{
                  width: 80,
                  height: 4,
                  backgroundColor: layer.accentColor,
                  borderRadius: 2,
                  boxShadow: `0 0 12px ${layer.accentColor}`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
