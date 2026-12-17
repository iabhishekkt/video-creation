import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { DocumentDataSpec } from "../types";

export const DocumentCard: React.FC<{
  data?: DocumentDataSpec | null;
  relFrame: number;
  fallbackText?: string;
  fallbackHeader?: string;
}> = ({ data, relFrame, fallbackText, fallbackHeader }) => {
  const { fps } = useVideoConfig();
  const pop = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.7 },
  });
  const stampPop = spring({
    frame: Math.max(0, relFrame - 10),
    fps,
    config: { damping: 12, stiffness: 260, mass: 0.6 },
  });

  const subject = data?.subject || fallbackHeader || "RECORD NOTE";
  const body = data?.body || fallbackText || "Every detail changed right after this message arrived.";
  const highlight = (data?.highlightQuote || "").trim();
  const kindLabel = (data?.kind || "note").toUpperCase();

  const renderHighlightedBody = () => {
    if (!highlight || !body.toLowerCase().includes(highlight.toLowerCase())) {
      return body;
    }
    const idx = body.toLowerCase().indexOf(highlight.toLowerCase());
    const pre = body.slice(0, idx);
    const match = body.slice(idx, idx + highlight.length);
    const post = body.slice(idx + highlight.length);
    return (
      <>
        {pre}
        <span style={{ backgroundColor: "#fde047", color: "#0f172a", padding: "2px 8px", borderRadius: 6 }}>
          {match}
        </span>
        {post}
      </>
    );
  };

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#f3efe4",
        justifyContent: "center",
        alignItems: "center",
        padding: "180px 76px 390px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 830,
          backgroundColor: "#ffffff",
          borderRadius: 24,
          border: "2px solid rgba(15,23,42,0.12)",
          boxShadow: "0 28px 65px rgba(15,23,42,0.15)",
          padding: "36px 40px 42px",
          transform: `translateY(${interpolate(pop, [0, 1], [32, 0]).toFixed(1)}px) scale(${(0.93 + pop * 0.07).toFixed(4)})`,
          opacity: pop,
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "2px solid rgba(15,23,42,0.08)",
            paddingBottom: 16,
            marginBottom: 22,
          }}
        >
          <div>
            <span
              style={{
                fontFamily: FERN_FONTS.mono,
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "#2563eb",
              }}
            >
              {kindLabel}
            </span>
            {data?.from && (
              <div style={{ fontFamily: FERN_FONTS.sans, fontSize: 22, fontWeight: 600, color: "#475569", marginTop: 4 }}>
                From: {data.from}
              </div>
            )}
          </div>
          {data?.stampText && (
            <div
              style={{
                border: "3.5px solid #dc2626",
                color: "#dc2626",
                fontFamily: FERN_FONTS.mono,
                fontSize: 22,
                fontWeight: 900,
                padding: "6px 16px",
                borderRadius: 8,
                transform: `rotate(-4deg) scale(${(1.25 - stampPop * 0.25).toFixed(3)})`,
                opacity: stampPop,
              }}
            >
              {data.stampText}
            </div>
          )}
        </div>

        <div
          style={{
            fontFamily: FERN_FONTS.display,
            fontSize: 44,
            fontWeight: 900,
            lineHeight: 1.06,
            color: "#0f172a",
            marginBottom: 18,
          }}
        >
          {subject}
        </div>

        <div
          style={{
            fontFamily: FERN_FONTS.sans,
            fontSize: 32,
            fontWeight: 500,
            lineHeight: 1.42,
            color: "#1e293b",
          }}
        >
          {renderHighlightedBody()}
        </div>
      </div>
    </AbsoluteFill>
  );
};
