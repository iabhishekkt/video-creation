import React from "react";
import { spring, useVideoConfig } from "remotion";
import { evolvePath } from "@remotion/paths";
import { FERN_FONTS } from "../fonts";
import { NoirPuppet2D } from "../puppet2d";
import { FernCharacterDef, FernStoryInsert } from "../types";

export const CorkboardLinkInsert: React.FC<{
  insert: FernStoryInsert;
  cast: Record<string, FernCharacterDef>;
  relFrame: number;
}> = ({ insert, cast, relFrame }) => {
  const { fps } = useVideoConfig();
  const keys = Object.keys(cast);
  const castA = cast[insert.fromCastId || keys[0]] || Object.values(cast)[0];
  const castB = cast[insert.toCastId || keys[1] || keys[0]] || Object.values(cast)[0];

  const cardSp = spring({ frame: relFrame, fps, config: { damping: 18, stiffness: 180 } });
  const tString = Math.min(1, Math.max(0, (relFrame - 6) / 18));
  const rawPath = "M 225 225 C 360 310, 480 150, 620 225";
  const evolved = evolvePath(tString, rawPath);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "rgba(5,7,12,0.62)",
        display: "flex",
        justifyContent: "center",
        paddingTop: 250,
        zIndex: 27,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 860,
          height: 460,
          backgroundColor: "#1d1612",
          border: "8px solid #3d2c20",
          borderRadius: 6,
          boxShadow: "0 30px 70px rgba(0,0,0,0.88)",
          position: "relative",
          transform: `scale(${0.92 + cardSp * 0.08})`,
          opacity: Math.min(1, relFrame / 5),
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 16,
            left: 24,
            fontFamily: FERN_FONTS.mono,
            fontSize: 18,
            fontWeight: 600,
            color: "#fbbf24",
            letterSpacing: "0.08em",
          }}
        >
          {insert.title || "CONNECTION MAPPED"}
        </div>

        {/* Left Suspect Photo Card */}
        <div
          style={{
            position: "absolute",
            left: 55,
            top: 86,
            width: 240,
            backgroundColor: "#f3efe4",
            padding: "12px 12px 18px",
            transform: "rotate(-4deg)",
            boxShadow: "0 14px 30px rgba(0,0,0,0.65)",
          }}
        >
          <div style={{ height: 170, backgroundColor: castA?.coatColor || "#222b3a", overflow: "hidden", position: "relative" }}>
            {castA ? <NoirPuppet2D character={castA} framing="mugshot" width={216} height={170} /> : null}
          </div>
          <div style={{ fontFamily: FERN_FONTS.display, fontSize: 32, fontWeight: 900, color: "#111", marginTop: 8 }}>
            {(castA?.name || "SUBJECT A").toUpperCase()}
          </div>
        </div>

        {/* Right Suspect/Clue Card */}
        <div
          style={{
            position: "absolute",
            right: 55,
            top: 86,
            width: 240,
            backgroundColor: "#f3efe4",
            padding: "12px 12px 18px",
            transform: "rotate(3.5deg)",
            boxShadow: "0 14px 30px rgba(0,0,0,0.65)",
          }}
        >
          <div style={{ height: 170, backgroundColor: castB?.coatColor || "#473b2f", overflow: "hidden", position: "relative" }}>
            {castB ? <NoirPuppet2D character={castB} framing="mugshot" expression="suspicious" width={216} height={170} /> : null}
          </div>
          <div style={{ fontFamily: FERN_FONTS.display, fontSize: 32, fontWeight: 900, color: "#111", marginTop: 8 }}>
            {(castB?.name || "SUBJECT B").toUpperCase()}
          </div>
        </div>

        {/* Animated Red Yarn String via @remotion/paths */}
        <svg width="860" height="460" style={{ position: "absolute", inset: 0 }}>
          <path
            d={rawPath}
            fill="none"
            stroke="#ef4444"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={evolved.strokeDasharray}
            strokeDashoffset={evolved.strokeDashoffset}
          />
          <circle cx="225" cy="225" r="10" fill="#ef4444" />
          <circle cx="620" cy="225" r="10" fill="#ef4444" />
        </svg>

        {insert.clueLabel && (
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: 36,
              transform: "translateX(-50%)",
              backgroundColor: "#ef4444",
              color: "#ffffff",
              fontFamily: FERN_FONTS.sans,
              fontSize: 26,
              fontWeight: 800,
              padding: "8px 22px",
              borderRadius: 6,
            }}
          >
            {insert.clueLabel}
          </div>
        )}
      </div>
    </div>
  );
};
