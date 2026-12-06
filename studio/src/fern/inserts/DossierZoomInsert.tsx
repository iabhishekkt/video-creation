import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { FernStoryInsert } from "../types";

export const DossierZoomInsert: React.FC<{
  insert: FernStoryInsert;
  relFrame: number;
}> = ({ insert, relFrame }) => {
  const { fps } = useVideoConfig();
  const cardSp = spring({ frame: relFrame, fps, config: { damping: 16, stiffness: 170, mass: 0.75 } });
  const stampSp = spring({ frame: Math.max(0, relFrame - 12), fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
  const hlPct = interpolate(relFrame, [6, 24], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const headline = insert.title || "BADGE #4419 USED 3 MINUTES AFTER LOCKDOWN";
  const spanText = insert.highlightText || headline.split(" ").slice(-3).join(" ");
  const idx = headline.toUpperCase().indexOf(spanText.toUpperCase());

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "rgba(5,7,12,0.5)",
        display: "flex",
        justifyContent: "center",
        paddingTop: 265,
        zIndex: 27,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 820,
          height: "fit-content",
          backgroundColor: "#f3efe4",
          color: "#111318",
          padding: "36px 40px 42px",
          borderRadius: 6,
          boxShadow: "0 30px 70px rgba(0,0,0,0.85)",
          transform: `translateY(${(1 - cardSp) * 70}px) rotate(-1.5deg)`,
          opacity: Math.min(1, relFrame / 5),
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderBottom: "2px solid rgba(17,19,24,0.16)",
            paddingBottom: 14,
            marginBottom: 20,
            fontFamily: FERN_FONTS.mono,
            fontSize: 20,
            fontWeight: 600,
            color: "#525866",
          }}
        >
          <span>{insert.subtitle || "EXHIBIT B · TRANSIT RECORD"}</span>
          <span>SEC-02 // VERIFIED</span>
        </div>

        <div
          style={{
            fontFamily: FERN_FONTS.display,
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.02,
            letterSpacing: "-0.015em",
            color: "#111318",
          }}
        >
          {idx >= 0 ? (
            <>
              {headline.slice(0, idx)}
              <span style={{ position: "relative", display: "inline-block", padding: "0 8px" }}>
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 6,
                    bottom: 6,
                    width: `${hlPct}%`,
                    backgroundColor: "#fde047",
                    zIndex: 0,
                  }}
                />
                <span style={{ position: "relative", zIndex: 1 }}>{headline.slice(idx, idx + spanText.length)}</span>
              </span>
              {headline.slice(idx + spanText.length)}
            </>
          ) : (
            headline
          )}
        </div>

        {/* Slammed Red Forensic Stamp */}
        <div
          style={{
            position: "absolute",
            right: 36,
            bottom: -18,
            border: "5px solid #dc2626",
            color: "#dc2626",
            backgroundColor: "rgba(243,239,228,0.92)",
            fontFamily: FERN_FONTS.display,
            fontSize: 40,
            fontWeight: 900,
            letterSpacing: "0.08em",
            padding: "4px 20px",
            transform: `rotate(-7deg) scale(${relFrame >= 12 ? 1.8 - stampSp * 0.8 : 0})`,
            opacity: relFrame >= 12 ? 1 : 0,
          }}
        >
          {insert.stamp || "MATCHED"}
        </div>
      </div>
    </div>
  );
};
