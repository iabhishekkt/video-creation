import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion';

interface CinematicOpticsProps {
  children: React.ReactNode;
  panicIntensity?: number; // 0.0 to 1.0
  rackFocusBlurPx?: number; // Simulates shallow depth of field
}

export const CinematicOpticsLayer: React.FC<CinematicOpticsProps> = ({
  children,
  panicIntensity = 0,
  rackFocusBlurPx = 0,
}) => {
  const frame = useCurrentFrame();

  // Heartbeat-synced chromatic split & vignette constriction during crisis beats
  const pulse = Math.pow(Math.sin(frame * 0.35), 4) * panicIntensity;
  const rgbOffset = Math.round(pulse * 9);

  const filterStyle = useMemo(() => {
    const filters: string[] = [];
    if (rackFocusBlurPx > 0) {
      filters.push(`blur(${rackFocusBlurPx.toFixed(1)}px)`);
    }
    if (panicIntensity > 0) {
      const contrast = interpolate(panicIntensity, [0, 1], [1.0, 1.18]);
      const saturate = interpolate(panicIntensity, [0, 1], [1.0, 1.25]);
      filters.push(`contrast(${contrast}) saturate(${saturate})`);
    }
    return filters.length > 0 ? filters.join(' ') : undefined;
  }, [rackFocusBlurPx, panicIntensity]);

  return (
    <AbsoluteFill style={{ filter: filterStyle }}>
      {children}

      {/* Anamorphic RGB Split & Vignette Overlay */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          boxShadow: `inset 0 0 ${120 + pulse * 90}px rgba(0, 0, 0, ${
            0.55 + panicIntensity * 0.3
          })`,
          mixBlendMode: 'multiply',
          zIndex: 80,
        }}
      />

      {/* Dynamic Chromatic Edge Fringing on Drama Impacts */}
      {rgbOffset > 1 && (
        <AbsoluteFill
          style={{
            pointerEvents: 'none',
            borderLeft: `${rgbOffset}px solid rgba(255, 23, 68, 0.35)`,
            borderRight: `${rgbOffset}px solid rgba(56, 189, 248, 0.35)`,
            mixBlendMode: 'screen',
            zIndex: 81,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export default CinematicOpticsLayer;
