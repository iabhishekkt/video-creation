import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { resolveFernAsset } from "../stageMeta";
import { MediaPlayerDataSpec } from "../types";

export const MediaPlayerCard: React.FC<{
  data?: MediaPlayerDataSpec | null;
  backdropUrl?: string;
  frame: number;
  relFrame: number;
  durFrames: number;
  fallbackTitle?: string;
}> = ({ data, backdropUrl, frame, relFrame, durFrames, fallbackTitle }) => {
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 200, mass: 0.7 },
  });
  const slideY = interpolate(pop, [0, 1], [36, 0]);

  const title = data?.title || fallbackTitle || "Featured Track";
  const artist = data?.artist || "Original Session";
  const subtitle = data?.subtitle || "NOW PLAYING";
  const accent = data?.accentColor || "#fbbf24";
  const durationLabel = data?.durationLabel || "03:42";
  const basePct = Number(data?.progressPct ?? 38);
  const livePct = Math.min(96, basePct + (relFrame / Math.max(1, durFrames)) * 26);

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 35%, #1d2638 0%, #090d16 78%, #04060b 100%)",
        justifyContent: "center",
        alignItems: "center",
        padding: "200px 88px 400px",
      }}
    >
      {/* Subtle blurred cover art ambient background */}
      {backdropUrl && !backdropUrl.endsWith(".svg") && (
        <Img
          src={resolveFernAsset(backdropUrl)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.24,
            filter: "blur(28px) saturate(1.25)",
          }}
        />
      )}

      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 780,
          borderRadius: 34,
          backgroundColor: "rgba(15, 23, 42, 0.86)",
          backdropFilter: "blur(18px)",
          border: "1.5px solid rgba(255,255,255,0.16)",
          boxShadow: "0 36px 80px rgba(0,0,0,0.68)",
          padding: "36px 36px 40px",
          opacity: pop,
          transform: `translateY(${slideY.toFixed(1)}px) scale(${(0.95 + pop * 0.05).toFixed(4)})`,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span
            style={{
              fontFamily: FERN_FONTS.mono,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: accent,
              textTransform: "uppercase",
            }}
          >
            {subtitle}
          </span>
          {/* Animated EQ bars */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 5, height: 24 }}>
            {[0, 1, 2, 3, 4].map((b) => {
              const h = 8 + Math.abs(Math.sin(frame * 0.22 + b * 1.15)) * 16;
              return (
                <div
                  key={b}
                  style={{
                    width: 5,
                    height: h,
                    borderRadius: 3,
                    backgroundColor: accent,
                  }}
                />
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          {/* Spinning vinyl / square sleeve */}
          <div
            style={{
              width: 170,
              height: 170,
              borderRadius: 24,
              background: `linear-gradient(135deg, ${accent} 0%, #1e293b 100%)`,
              position: "relative",
              overflow: "hidden",
              flexShrink: 0,
              boxShadow: "0 16px 36px rgba(0,0,0,0.5)",
            }}
          >
            {backdropUrl && !backdropUrl.endsWith(".svg") ? (
              <Img
                src={resolveFernAsset(backdropUrl)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `rotate(${(frame * 2.2) % 360}deg)`,
                }}
              >
                <div
                  style={{
                    width: 118,
                    height: 118,
                    borderRadius: "50%",
                    border: "14px solid rgba(15,23,42,0.88)",
                    boxShadow: "inset 0 0 0 18px rgba(255,255,255,0.14)",
                  }}
                />
              </div>
            )}
          </div>

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontFamily: FERN_FONTS.display,
                fontSize: 44,
                fontWeight: 800,
                lineHeight: 1.08,
                color: "#f8fafc",
              }}
            >
              {title}
            </div>
            <div
              style={{
                fontFamily: FERN_FONTS.sans,
                fontSize: 26,
                fontWeight: 500,
                color: "#94a3b8",
                marginTop: 8,
              }}
            >
              {artist}
            </div>
          </div>
        </div>

        {/* Scrubber */}
        <div>
          <div
            style={{
              height: 10,
              borderRadius: 99,
              backgroundColor: "rgba(255,255,255,0.14)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${livePct.toFixed(1)}%`,
                height: "100%",
                backgroundColor: accent,
                borderRadius: 99,
              }}
            />
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 10,
              fontFamily: FERN_FONTS.mono,
              fontSize: 16,
              color: "#94a3b8",
            }}
          >
            <span>01:{String(Math.floor((livePct / 100) * 58)).padStart(2, "0")}</span>
            <span>{durationLabel}</span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
