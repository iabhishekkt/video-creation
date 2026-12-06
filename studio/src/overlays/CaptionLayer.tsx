import React from "react";
import { CaptionPage } from "../types/episode";

/**
 * Crisp outlined lower-third kinetic captions (never hides 3D world under an opaque box,
 * never glues hyphenated/long words together).
 */
export const CaptionLayer: React.FC<{
  pages: CaptionPage[];
  frame: number;
  fps: number;
}> = ({ pages, frame, fps }) => {
  const sec = frame / fps;
  const activePage =
    pages.find((p) => frame >= p.startFrame && frame < p.endFrame) ||
    pages.find((p) => sec >= (p.words[0]?.startSec ?? 0) && sec <= (p.words[p.words.length - 1]?.endSec ?? 0) + 0.12);

  if (!activePage) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 56,
        right: 56,
        bottom: 190,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: 20,
        rowGap: 8,
        pointerEvents: "none",
        zIndex: 30,
      }}
    >
      {activePage.words.map((w, idx) => {
        const isCurrent = sec >= w.startSec - 0.02 && sec <= w.endSec + 0.05;
        return (
          <span
            key={idx}
            style={{
              display: "inline-block",
              fontFamily: "'Inter', 'Montserrat', system-ui, sans-serif",
              fontSize: 52,
              fontWeight: 900,
              letterSpacing: 0.5,
              lineHeight: 1.15,
              color: isCurrent ? "#facc15" : w.isHighlight ? "#38bdf8" : "#ffffff",
              transform: isCurrent ? "scale(1.05)" : "scale(1.0)",
              margin: isCurrent ? "0 6px" : "0 2px",
              WebkitTextStroke: "4px #090d16",
              paintOrder: "stroke fill",
              textShadow: "0 6px 18px rgba(0,0,0,0.85)",
              textAlign: "center",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
