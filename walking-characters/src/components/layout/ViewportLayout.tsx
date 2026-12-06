import React from 'react';
import { AbsoluteFill } from 'remotion';

export interface ViewportLayoutProps {
  children?: React.ReactNode;
  hudSlot?: React.ReactNode;
  stageSlot?: React.ReactNode;
  captionSlot?: React.ReactNode;
}

/**
 * VIEWPORT LAYOUT: Strict 3-Zone 1080x1920 Framing Container
 * Eliminates character overlap with captions and prevents middle black voids.
 *
 * Zone A: y: 0px - 200px (Top HUD Safe Zone)
 * Zone B: y: 200px - 1540px (Primary Visual Stage, height: 1340px)
 * Zone C: y: 1540px - 1920px (Captions & Safe Margin Footer, height: 380px)
 */
export const ViewportLayout: React.FC<ViewportLayoutProps> = ({
  children,
  hudSlot,
  stageSlot,
  captionSlot,
}) => {
  return (
    <AbsoluteFill
      style={{
        width: 1080,
        height: 1920,
        backgroundColor: '#070A12',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ============================================================== */}
      {/* ZONE B: PRIMARY VISUAL STAGE (y: 200px to 1540px | height: 1340px) */}
      {/* ============================================================== */}
      <div
        id="zone-b-visual-stage"
        style={{
          position: 'absolute',
          top: 200,
          left: 0,
          width: 1080,
          height: 1340,
          zIndex: 10,
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        {stageSlot}
      </div>

      {/* ============================================================== */}
      {/* ZONE A: TOP HUD SAFE ZONE (y: 0px to 200px | height: 200px)    */}
      {/* ============================================================== */}
      <div
        id="zone-a-top-hud"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: 1080,
          height: 200,
          zIndex: 50,
          pointerEvents: 'none',
        }}
      >
        {hudSlot}
      </div>

      {/* ============================================================== */}
      {/* ZONE C: CAPTION & SAFE FOOTER (y: 1540px to 1920px | height: 380px) */}
      {/* ============================================================== */}
      <div
        id="zone-c-caption-footer"
        style={{
          position: 'absolute',
          top: 1540,
          left: 0,
          width: 1080,
          height: 380,
          zIndex: 90,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          paddingTop: 30,
          pointerEvents: 'none',
        }}
      >
        {captionSlot}
      </div>

      {/* Any persistent overlays/audio passed as children */}
      {children}
    </AbsoluteFill>
  );
};
