import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { evolvePath } from "@remotion/paths";
import { FERN_FONTS } from "../fonts";
import { NoirPuppet2D } from "../puppet2d";
import { FernCharacterDef, FernMood, FernSetKind, FernStoryInsert } from "../types";
import { NoirBackdrop2D } from "./NoirBackdrop2D";

export const EvidenceBoardStage: React.FC<{
  insert?: FernStoryInsert | null;
  cast: Record<string, FernCharacterDef>;
  mood?: FernMood;
  relFrame: number;
}> = ({ insert, cast, mood = "amber_street", relFrame }) => {
  const { fps } = useVideoConfig();
  const keys = Object.keys(cast);
  const castA = cast[insert?.fromCastId || keys[0]] || Object.values(cast)[0];
  const castB = cast[insert?.toCastId || keys[1] || keys[0]] || Object.values(cast)[0];

  const cardSp = spring({ frame: relFrame, fps, config: { damping: 16, stiffness: 175 } });
  const tString = Math.min(1, Math.max(0, (relFrame - 5) / 18));
  const rawPath = "M 235 280 C 375 390, 525 180, 675 280";
  const evolved = evolvePath(tString, rawPath);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#14100d",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        paddingBottom: 240,
      }}
    >
      {/* Corkboard Container */}
      <div
        style={{
          width: 900,
          height: 620,
          backgroundColor: "#241b15",
          backgroundImage: "radial-gradient(rgba(255,255,255,0.04) 1px, transparent 0)",
          backgroundSize: "18px 18px",
          border: "10px solid #3d2c20",
          borderRadius: 10,
          boxShadow: "0 34px 80px rgba(0,0,0,0.88)",
          position: "relative",
          transform: `scale(${0.92 + cardSp * 0.08})`,
          opacity: Math.min(1, relFrame / 5),
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 20,
            left: 28,
            fontFamily: FERN_FONTS.mono,
            fontSize: 21,
            fontWeight: 600,
            color: "#fbbf24",
            letterSpacing: "0.09em",
          }}
        >
          {insert?.title || "FORENSIC LINK BOARD"}
        </div>

        {/* Left Suspect Polaroid */}
        <div
          style={{
            position: "absolute",
            left: 58,
            top: 102,
            width: 280,
            backgroundColor: "#F4F1E8",
            padding: "14px 14px 20px",
            transform: "rotate(-4.5deg)",
            boxShadow: "0 18px 38px rgba(0,0,0,0.7)",
          }}
        >
          <div style={{ height: 220, backgroundColor: "#0e1522", overflow: "hidden", position: "relative" }}>
            {castA ? (
              <NoirPuppet2D character={castA} framing="mugshot" expression="suspicious" mood={mood} width={252} height={220} />
            ) : null}
          </div>
          <div style={{ fontFamily: FERN_FONTS.display, fontSize: 36, fontWeight: 900, color: "#111318", marginTop: 10 }}>
            {(castA?.name || "SUBJECT A").toUpperCase()}
          </div>
        </div>

        {/* Right Suspect Polaroid */}
        <div
          style={{
            position: "absolute",
            right: 58,
            top: 102,
            width: 280,
            backgroundColor: "#F4F1E8",
            padding: "14px 14px 20px",
            transform: "rotate(4deg)",
            boxShadow: "0 18px 38px rgba(0,0,0,0.7)",
          }}
        >
          <div style={{ height: 220, backgroundColor: "#0e1522", overflow: "hidden", position: "relative" }}>
            {castB ? (
              <NoirPuppet2D character={castB} framing="mugshot" expression="guilty" mood={mood} width={252} height={220} />
            ) : null}
          </div>
          <div style={{ fontFamily: FERN_FONTS.display, fontSize: 36, fontWeight: 900, color: "#111318", marginTop: 10 }}>
            {(castB?.name || "SUBJECT B").toUpperCase()}
          </div>
        </div>

        {/* Animated Red Yarn Connection String */}
        <svg width="900" height="620" style={{ position: "absolute", inset: 0 }}>
          <path
            d={rawPath}
            fill="none"
            stroke="#ef4444"
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={evolved.strokeDasharray}
            strokeDashoffset={evolved.strokeDashoffset}
          />
          <circle cx="235" cy="280" r="12" fill="#dc2626" stroke="#facc15" strokeWidth="3" />
          <circle cx="675" cy="280" r="12" fill="#dc2626" stroke="#facc15" strokeWidth="3" />
        </svg>

        {insert?.clueLabel && (
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: 34,
              transform: "translateX(-50%)",
              backgroundColor: "#dc2626",
              color: "#ffffff",
              fontFamily: FERN_FONTS.display,
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: "0.04em",
              padding: "8px 26px",
              borderRadius: 6,
              boxShadow: "0 10px 24px rgba(0,0,0,0.55)",
              whiteSpace: "nowrap",
            }}
          >
            {insert.clueLabel.toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
};

export const CctvFreezeStage: React.FC<{
  set: FernSetKind;
  mood?: FernMood;
  insert?: FernStoryInsert | null;
  character: FernCharacterDef;
  relFrame: number;
  frame: number;
  hudLeft?: string;
}> = ({ set, mood = "cold_cyan", insert, character, relFrame, frame, hudLeft }) => {
  const zoomScale = interpolate(relFrame, [0, 35], [1.0, 1.18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const blink = Math.floor(frame / 10) % 2 === 0;
  const sec = (frame / 30).toFixed(2);
  const pulseW = interpolate(relFrame % 28, [0, 14, 28], [1, 1.05, 1]);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", filter: "contrast(1.18) saturate(0.28)" }}>
      {/* Scaled Freeze-Frame Surveillance Feed */}
      <div style={{ position: "absolute", inset: 0, transform: `scale(${zoomScale})`, transformOrigin: "50% 42%" }}>
        <NoirBackdrop2D set={set} mood={mood} frame={frame} relFrame={relFrame} />
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 360,
            width: 560,
            height: 820,
            transform: "translateX(-50%)",
          }}
        >
          <NoirPuppet2D character={character} expression="suspicious" framing="medium" mood={mood} frame={frame} accessoryOverride="none" />
        </div>
      </div>

      {/* Scanlines & CRT Dark Edge */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "repeating-linear-gradient(0deg, rgba(0,0,0,0.24) 0px, rgba(0,0,0,0.24) 2px, transparent 2px, transparent 6px), radial-gradient(circle at 50% 45%, transparent 45%, rgba(0,0,0,0.72) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Safe-Zone CCTV Bracket & Target Reticle */}
      <div
        style={{
          position: "absolute",
          top: 210,
          left: 84,
          right: 84,
          bottom: 440,
          border: "1.5px solid rgba(226,232,240,0.28)",
          pointerEvents: "none",
        }}
      >
        <div style={{ position: "absolute", top: -2, left: -2, width: 34, height: 34, borderTop: "4px solid #ef4444", borderLeft: "4px solid #ef4444" }} />
        <div style={{ position: "absolute", top: -2, right: -2, width: 34, height: 34, borderTop: "4px solid #ef4444", borderRight: "4px solid #ef4444" }} />
        <div style={{ position: "absolute", bottom: -2, left: -2, width: 34, height: 34, borderBottom: "4px solid #ef4444", borderLeft: "4px solid #ef4444" }} />
        <div style={{ position: "absolute", bottom: -2, right: -2, width: 34, height: 34, borderBottom: "4px solid #ef4444", borderRight: "4px solid #ef4444" }} />

        <div
          style={{
            padding: "16px 22px",
            display: "flex",
            justifyContent: "space-between",
            fontFamily: FERN_FONTS.mono,
            fontSize: 21,
            fontWeight: 600,
            color: "#f8fafc",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: blink ? "#ef4444" : "rgba(239,68,68,0.22)" }} />
            {insert?.title || hudLeft || "CCTV · FRAME FREEZE"}
          </span>
          <span style={{ color: "#38bdf8" }}>0.25X · T+{sec}S</span>
        </div>

        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "43%",
            width: 320,
            height: 320,
            transform: `translate(-50%, -50%) scale(${pulseW})`,
            border: "3px dashed rgba(239,68,68,0.92)",
            backgroundColor: "rgba(239,68,68,0.08)",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: -36,
              left: 0,
              backgroundColor: "#ef4444",
              color: "#ffffff",
              fontFamily: FERN_FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              padding: "4px 12px",
            }}
          >
            {insert?.subtitle || "PLAYBACK PAUSED"}
          </span>
        </div>
      </div>
    </div>
  );
};
