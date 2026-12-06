import React from "react";
import { evolvePath } from "@remotion/paths";
import { FERN_FONTS } from "../fonts";
import { FernStoryInsert } from "../types";

export const XrayMapPinInsert: React.FC<{
  insert: FernStoryInsert;
  relFrame: number;
}> = ({ insert, relFrame }) => {
  const prog = Math.min(1, Math.max(0, relFrame / 22));
  const pathD = "M 190 480 L 340 340 L 580 340 L 720 190";
  const ev = evolvePath(prog, pathD);

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 25 }}>
      <svg width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
        <g transform="translate(80, 290)">
          <path
            d={pathD}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={ev.strokeDasharray}
            strokeDashoffset={ev.strokeDashoffset}
          />
          <circle cx="190" cy="480" r="14" fill="#38bdf8" />
          <circle cx="720" cy="190" r={16 + (relFrame % 18) * 0.8} fill="none" stroke="#ef4444" strokeWidth={4} opacity={0.85} />
          <circle cx="720" cy="190" r="11" fill="#ef4444" />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          top: 410,
          right: 110,
          backgroundColor: "rgba(9,13,22,0.92)",
          border: "2px solid #ef4444",
          borderRadius: 6,
          padding: "10px 18px",
        }}
      >
        <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 16, color: "#94a3b8" }}>
          {insert.title || "SIGNAL VECTOR"}
        </div>
        <div style={{ fontFamily: FERN_FONTS.display, fontSize: 34, fontWeight: 900, color: "#ffffff" }}>
          {insert.clueLabel || "SECTOR B2 EXIT"}
        </div>
      </div>
    </div>
  );
};
