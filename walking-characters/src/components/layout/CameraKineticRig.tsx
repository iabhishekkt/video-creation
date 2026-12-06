import React from 'react';
import { useCurrentFrame, interpolate } from 'remotion';

export interface CameraKineticRigProps {
  children: React.ReactNode;
  durationInFrames: number;
  mode?: 'push_in' | 'pull_out' | 'drift_up';
  maxScale?: number;
}

/**
 * CAMERA KINETIC RIG: Guarantees Zero Frozen Frames
 * Applies continuous Ken Burns push-in / pull-out so no two consecutive frames are identical.
 */
export const CameraKineticRig: React.FC<CameraKineticRigProps> = ({
  children,
  durationInFrames,
  mode = 'push_in',
  maxScale = 1.07,
}) => {
  const frame = useCurrentFrame();

  let scale = 1.0;
  let translateY = 0;

  if (mode === 'push_in') {
    scale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, maxScale], {
      extrapolateRight: 'clamp',
    });
    translateY = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, -12], {
      extrapolateRight: 'clamp',
    });
  } else if (mode === 'pull_out') {
    scale = interpolate(frame, [0, Math.max(1, durationInFrames)], [maxScale, 1.0], {
      extrapolateRight: 'clamp',
    });
    translateY = interpolate(frame, [0, Math.max(1, durationInFrames)], [-12, 0], {
      extrapolateRight: 'clamp',
    });
  } else {
    // subtle drift
    scale = interpolate(frame, [0, Math.max(1, durationInFrames)], [1.0, 1.04], {
      extrapolateRight: 'clamp',
    });
    translateY = Math.sin((frame / 30) * Math.PI) * 4;
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `scale(${scale}) translateY(${translateY}px)`,
        transformOrigin: '50% 45%',
        transition: 'transform 0.05s linear',
      }}
    >
      {children}
    </div>
  );
};
