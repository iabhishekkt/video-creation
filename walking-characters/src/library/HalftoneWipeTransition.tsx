import React from 'react';
import { useCurrentFrame, interpolate, spring, useVideoConfig } from 'remotion';

export interface CameraRigProps {
  children: React.ReactNode;
  mode?: 'push_in' | 'pull_out' | 'drift_up' | 'impact_shake' | 'static';
  durationInFrames: number;
  maxScale?: number;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  children,
  mode = 'push_in',
  durationInFrames,
  maxScale = 1.07,
}) => {
  const frame = useCurrentFrame();

  let scale = 1.0;
  let translateY = 0;
  let translateX = 0;

  if (mode === 'push_in') {
    scale = interpolate(frame, [0, durationInFrames], [1.0, maxScale], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (mode === 'pull_out') {
    scale = interpolate(frame, [0, durationInFrames], [maxScale, 1.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (mode === 'drift_up') {
    scale = 1.04;
    translateY = interpolate(frame, [0, durationInFrames], [0, -32], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (mode === 'impact_shake') {
    const shakeProgress = interpolate(frame, [0, 8], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    scale = 1.0 + shakeProgress * 0.04;
    translateX = Math.sin(frame * 4) * 8 * shakeProgress;
    translateY = Math.cos(frame * 5) * 6 * shakeProgress;
  }

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        transform: `scale(${scale}) translate(${translateX}px, ${translateY}px)`,
        transformOrigin: '50% 50%',
        transition: 'none',
      }}
    >
      {children}
    </div>
  );
};

export interface HalftoneWipeProps {
  progress: number; // 0 (hidden) to 1 (fully covered)
  dotColor?: string;
}

export const HalftoneWipeTransition: React.FC<HalftoneWipeProps> = ({
  progress,
  dotColor = '#38BDF8',
}) => {
  if (progress <= 0 || progress >= 1) return null;

  const dotRadius = interpolate(progress, [0, 0.5, 1], [0, 28, 0]);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 99,
      }}
    >
      <svg width="1080" height="1920">
        <defs>
          <pattern id="halftone-pattern" width="48" height="48" patternUnits="userSpaceOnUse">
            <circle cx="24" cy="24" r={dotRadius} fill={dotColor} />
          </pattern>
        </defs>
        <rect width="1080" height="1920" fill="url(#halftone-pattern)" opacity={0.85} />
      </svg>
    </div>
  );
};
