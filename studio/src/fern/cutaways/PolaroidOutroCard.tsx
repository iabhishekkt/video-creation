import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { resolveFernAsset } from "../stageMeta";
import { PolaroidDataSpec } from "../types";

export const PolaroidOutroCard: React.FC<{
  data?: PolaroidDataSpec | null;
  imageUrl?: string;
  relFrame: number;
  fallbackQuestion?: string;
  fallbackCaption?: string;
}> = ({ data, imageUrl, relFrame, fallbackQuestion, fallbackCaption }) => {
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 14, stiffness: 180, mass: 0.8 },
  });
  const rot = interpolate(pop, [0, 1], [-8, -2.5]);

  const caption = data?.caption || fallbackCaption || "UNTIL THE NEXT CHAPTER";
  const question = data?.question || fallbackQuestion || "What would you have done right here?";
  const dateLabel = data?.dateLabel || "COMMENT BELOW";

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 38%, #1f2937 0%, #090d16 82%)",
        justifyContent: "center",
        alignItems: "center",
        padding: "160px 88px 400px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 740,
          backgroundColor: "#faf7f0",
          borderRadius: 12,
          padding: "28px 28px 44px",
          boxShadow: "0 36px 84px rgba(0,0,0,0.65)",
          transform: `rotate(${rot.toFixed(2)}deg) scale(${(0.9 + pop * 0.1).toFixed(4)})`,
          opacity: pop,
        }}
      >
        <div
          style={{
            width: "100%",
            aspectRatio: "4 / 3",
            borderRadius: 6,
            overflow: "hidden",
            background: "linear-gradient(135deg, #1e293b 0%, #334155 100%)",
            position: "relative",
          }}
        >
          {imageUrl && !imageUrl.endsWith(".svg") ? (
            <Img
              src={resolveFernAsset(imageUrl)}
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
                fontFamily: FERN_FONTS.display,
                fontSize: 44,
                fontWeight: 900,
                color: "rgba(255,255,255,0.85)",
                textAlign: "center",
                padding: 32,
              }}
            >
              {caption}
            </div>
          )}
        </div>

        <div style={{ marginTop: 26, textAlign: "center" }}>
          <div
            style={{
              fontFamily: FERN_FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#dc2626",
              textTransform: "uppercase",
            }}
          >
            {dateLabel}
          </div>
          <div
            style={{
              fontFamily: FERN_FONTS.display,
              fontSize: 42,
              fontWeight: 900,
              lineHeight: 1.12,
              color: "#0f172a",
              marginTop: 10,
            }}
          >
            {question}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
