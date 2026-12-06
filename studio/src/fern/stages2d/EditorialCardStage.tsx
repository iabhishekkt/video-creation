import React from "react";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { FernEditorialCard } from "../types";

const shouldRenderCounter = (counterTo?: string): boolean => {
  const s = (counterTo || "").trim();
  if (!s) return false;
  if (/[$€£%:]/.test(s)) return true;
  const num = parseFloat(s.replace(/[^0-9.-]/g, ""));
  return !Number.isNaN(num) && Math.abs(num) >= 10;
};

const formatCounterValue = (fromRaw: string, toRaw: string, progress: number): string => {
  const fromClean = (fromRaw || "").replace(/[^0-9.-]/g, "");
  const toClean = (toRaw || "").replace(/[^0-9.-]/g, "");
  const fNum = parseFloat(fromClean);
  const tNum = parseFloat(toClean);
  if (Number.isNaN(fNum) || Number.isNaN(tNum)) {
    return progress < 0.5 ? fromRaw : toRaw;
  }
  const cur = fNum + (tNum - fNum) * progress;
  const prefixMatch = toRaw.match(/^([^0-9-]*)/);
  const suffixMatch = toRaw.match(/([^0-9.]*)$/);
  const prefix = prefixMatch ? prefixMatch[1] : "";
  const suffix = suffixMatch ? suffixMatch[1] : "";
  const rounded = Number.isInteger(tNum) ? Math.round(cur) : Number(cur.toFixed(1));
  const useCommas = toRaw.includes(",") || Math.abs(rounded) >= 1000 || Math.abs(tNum) >= 1000;
  const numStr = useCommas ? rounded.toLocaleString("en-US") : String(rounded);
  return `${prefix}${numStr}${suffix}`;
};

export const EditorialCardStage: React.FC<{
  card: FernEditorialCard;
  relFrame: number;
  durFrames?: number;
  highlightAccent?: string;
}> = ({ card, relFrame, durFrames = 90, highlightAccent = "#fde047" }) => {
  const { fps } = useVideoConfig();
  const safeDur = Math.max(30, durFrames);

  const slideMask = interpolate(relFrame, [0, 12], [105, 0], {
    easing: Easing.out(Easing.exp),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const hlWidth = interpolate(relFrame, [7, 24], [0, 100], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const stampSp = spring({
    frame: Math.max(0, relFrame - 11),
    fps,
    config: { damping: 11, stiffness: 280, mass: 0.58 },
  });
  // Stretch counter smoothly across 60% of beat duration so it doesn't finish & freeze early
  const counterEndF = Math.max(18, Math.floor(safeDur * 0.60));
  const counterProg = interpolate(relFrame, [4, counterEndF], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Continuous subtle push-in across full beat duration (zero static freeze)
  const continuousZoom = interpolate(relFrame, [0, safeDur], [1.0, 1.045], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Secondary red marker/underline accent halfway through beat
  const midAccentStart = Math.max(14, Math.floor(safeDur * 0.45));
  const redRuleWidth = interpolate(relFrame, [midAccentStart, midAccentStart + 14], [0, 100], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle paper impact jolt when rubber stamp lands
  const stampHitJolt = relFrame >= 11 && relFrame <= 15 ? Math.sin(relFrame * 2.5) * 4 : 0;

  const headline = (card.headline || "THE NUMBERS DON'T ADD UP").toUpperCase();
  const spanText = (card.highlightSpan || "").trim();
  const idx = spanText ? headline.toUpperCase().indexOf(spanText.toUpperCase()) : -1;
  const showCounter = shouldRenderCounter(card.counterTo);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#F4F1E8",
        color: "#111318",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "210px 84px 460px",
        transform: `translateY(${stampHitJolt}px) scale(${continuousZoom.toFixed(4)})`,
      }}
    >
      {/* Subtle Paper Grain Overlay */}
      <svg
        width="1080"
        height="1920"
        style={{ position: "absolute", inset: 0, opacity: 0.08, pointerEvents: "none" }}
      >
        <filter id="paperNoise">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="1080" height="1920" filter="url(#paperNoise)" />
      </svg>

      {/* Editorial Docket Rule */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          borderTop: "3px solid #111318",
          borderBottom: "1.5px solid rgba(17,19,24,0.28)",
          padding: "16px 0",
          marginBottom: 38,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: FERN_FONTS.mono,
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: "0.08em",
          color: "#4b5563",
        }}
      >
        <span>{card.eyebrow || "CASE RECORD · EXHIBIT"}</span>
        <span>ARCHIVE REF</span>
      </div>

      {/* Masked Barlow Condensed Headline + Animated Highlighter */}
      <div style={{ overflow: "hidden", position: "relative", zIndex: 2 }}>
        <div
          style={{
            fontFamily: FERN_FONTS.display,
            fontSize: headline.length > 34 ? 76 : 92,
            fontWeight: 900,
            lineHeight: 0.96,
            letterSpacing: "-0.02em",
            color: "#111318",
            transform: `translateY(${slideMask}%)`,
          }}
        >
          {idx >= 0 ? (
            <>
              {headline.slice(0, idx)}
              <span style={{ position: "relative", display: "inline-block", padding: "0 10px" }}>
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 6,
                    bottom: 6,
                    width: `${hlWidth}%`,
                    backgroundColor: highlightAccent,
                    zIndex: 0,
                  }}
                />
                <span style={{ position: "relative", zIndex: 1 }}>
                  {headline.slice(idx, idx + spanText.length)}
                </span>
              </span>
              {headline.slice(idx + spanText.length)}
            </>
          ) : (
            headline
          )}
        </div>
      </div>

      {/* Animated Red Underline Accent Triggering Mid-Beat */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          marginTop: 22,
          height: 6,
          width: `${redRuleWidth}%`,
          backgroundColor: "#dc2626",
          borderRadius: 3,
        }}
      />

      {/* Optional Animated Numeric / Currency Counter (strictly suppressed for orphan single digits) */}
      {showCounter && (
        <div
          style={{
            position: "relative",
            zIndex: 2,
            marginTop: 32,
            display: "inline-flex",
            alignItems: "baseline",
            gap: 20,
            padding: "18px 28px",
            backgroundColor: "#111318",
            color: "#F4F1E8",
            borderRadius: 8,
            alignSelf: "flex-start",
          }}
        >
          {card.counterFrom && (
            <span
              style={{
                fontFamily: FERN_FONTS.mono,
                fontSize: 32,
                color: "#94a3b8",
                textDecoration: "line-through",
              }}
            >
              {card.counterFrom}
            </span>
          )}
          <span
            style={{
              fontFamily: FERN_FONTS.display,
              fontSize: 78,
              fontWeight: 900,
              color: "#facc15",
              letterSpacing: "-0.02em",
              lineHeight: 1,
            }}
          >
            {formatCounterValue(card.counterFrom || "0", card.counterTo || "0", counterProg)}
          </span>
        </div>
      )}

      {/* Spring-Slammed Inked Rubber Stamp */}
      {card.stampText && (
        <div
          style={{
            position: "relative",
            zIndex: 3,
            alignSelf: "flex-end",
            marginTop: 44,
            border: `7px solid ${card.stampColor || "#dc2626"}`,
            color: card.stampColor || "#dc2626",
            backgroundColor: "rgba(244,241,232,0.92)",
            fontFamily: FERN_FONTS.display,
            fontSize: 54,
            fontWeight: 900,
            letterSpacing: "0.08em",
            padding: "6px 26px",
            transform: `rotate(-6deg) scale(${relFrame >= 11 ? 1.85 - stampSp * 0.85 : 0})`,
            opacity: relFrame >= 11 ? 1 : 0,
            boxShadow: "0 12px 26px rgba(17,19,24,0.12)",
          }}
        >
          {card.stampText.toUpperCase()}
        </div>
      )}
    </div>
  );
};
