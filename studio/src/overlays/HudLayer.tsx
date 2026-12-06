import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { ShotSpec } from "../types/episode";

export const HudLayer: React.FC<{ shot: ShotSpec; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const hud = shot.hudPill;
  if (!hud) return null;

  const pop = spring({
    frame: frame - shot.startFrame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });
  const accent = hud.accent ?? "#38bdf8";

  return (
    <div
      style={{
        position: "absolute",
        top: 52,
        left: 44,
        right: 44,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "flex-start",
        pointerEvents: "none",
        opacity: interpolate(pop, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(pop, [0, 1], [-14, 0])}px)`,
        zIndex: 20,
      }}
    >
      {/* Left Pill */}
      <div
        style={{
          backgroundColor: "rgba(9, 13, 24, 0.84)",
          border: `1.5px solid ${accent}`,
          borderRadius: 14,
          padding: "10px 18px",
          backdropFilter: "blur(8px)",
          boxShadow: "0 10px 26px rgba(0,0,0,0.45)",
        }}
      >
        <div
          style={{
            fontFamily: "monospace",
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: 1.5,
            color: accent,
            textTransform: "uppercase",
          }}
        >
          {hud.leftLabel}
        </div>
        <div
          style={{
            fontSize: 28,
            fontWeight: 900,
            color: "#ffffff",
            marginTop: 2,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {hud.leftValue}
        </div>
      </div>

      {/* Right Pill (optional) */}
      {hud.rightLabel && hud.rightValue && (
        <div
          style={{
            backgroundColor: "rgba(9, 13, 24, 0.84)",
            border: "1.5px solid rgba(255,255,255,0.22)",
            borderRadius: 14,
            padding: "10px 18px",
            backdropFilter: "blur(8px)",
            textAlign: "right",
            boxShadow: "0 10px 26px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              fontFamily: "monospace",
              fontSize: 14,
              fontWeight: 800,
              letterSpacing: 1.5,
              color: "#94a3b8",
              textTransform: "uppercase",
            }}
          >
            {hud.rightLabel}
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: "#facc15",
              marginTop: 2,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {hud.rightValue}
          </div>
        </div>
      )}
    </div>
  );
};
