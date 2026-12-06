import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FERN_FONTS } from "../fonts";
import { FernStoryInsert } from "../types";

export const CctvFeedInsert: React.FC<{
  insert: FernStoryInsert;
  relFrame: number;
}> = ({ insert, relFrame }) => {
  const frame = useCurrentFrame();
  const blink = Math.floor(frame / 10) % 2 === 0;
  const sec = (frame / 30).toFixed(2);
  const pulseW = interpolate(relFrame % 30, [0, 15, 30], [1, 1.04, 1]);

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 25 }}>
      {/* Scanline grain + camera tube vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.2) 0px, rgba(0,0,0,0.2) 2px, transparent 2px, transparent 6px), radial-gradient(circle at 50% 45%, transparent 45%, rgba(0,0,0,0.68) 100%)",
        }}
      />

      {/* Top Viewfinder Framing Corner Brackets inside 900x1400 safe band */}
      <div
        style={{
          position: "absolute",
          top: 200,
          left: 84,
          right: 84,
          bottom: 430,
          border: "1px solid rgba(56, 189, 248, 0.25)",
        }}
      >
        <div style={{ position: "absolute", top: -2, left: -2, width: 34, height: 34, borderTop: "4px solid #38bdf8", borderLeft: "4px solid #38bdf8" }} />
        <div style={{ position: "absolute", top: -2, right: -2, width: 34, height: 34, borderTop: "4px solid #38bdf8", borderRight: "4px solid #38bdf8" }} />
        <div style={{ position: "absolute", bottom: -2, left: -2, width: 34, height: 34, borderBottom: "4px solid #38bdf8", borderLeft: "4px solid #38bdf8" }} />
        <div style={{ position: "absolute", bottom: -2, right: -2, width: 34, height: 34, borderBottom: "4px solid #38bdf8", borderRight: "4px solid #38bdf8" }} />

        {/* Live REC Indicator + Timecode */}
        <div
          style={{
            padding: "16px 22px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: FERN_FONTS.mono,
            fontSize: 22,
            fontWeight: 600,
            color: "#e2e8f0",
            textShadow: "0 2px 8px rgba(0,0,0,0.9)",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: blink ? "#ef4444" : "rgba(239,68,68,0.2)",
              }}
            />
            {insert.title || "CAM 04 // BODYCAM"}
          </span>
          <span style={{ color: "#38bdf8" }}>T+{sec}s</span>
        </div>

        {/* Center Target Acquisition Box */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "42%",
            width: 310,
            height: 310,
            transform: `translate(-50%, -50%) scale(${pulseW})`,
            border: "2px dashed rgba(239,68,68,0.85)",
            backgroundColor: "rgba(239,68,68,0.06)",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: -34,
              left: 0,
              backgroundColor: "#ef4444",
              color: "#ffffff",
              fontFamily: FERN_FONTS.mono,
              fontSize: 18,
              fontWeight: 600,
              padding: "3px 12px",
            }}
          >
            {insert.subtitle || "MOTION DETECTED"}
          </span>
        </div>
      </div>
    </div>
  );
};
