import React from "react";
import { spring, useVideoConfig } from "remotion";
import { VerdictSpec } from "../types/episode";

export const VerdictPoll: React.FC<{ verdict?: VerdictSpec; frame: number }> = ({ verdict, frame }) => {
  const { fps } = useVideoConfig();
  if (!verdict || !verdict.enabled || frame < verdict.startFrame) return null;

  const rel = frame - verdict.startFrame;
  const wrapSpring = spring({ frame: rel, fps, config: { damping: 14, stiffness: 150 } });
  const optASpring = spring({
    frame: Math.max(0, frame - verdict.optionA.appearFrame),
    fps,
    config: { damping: 12, stiffness: 150 },
  });
  const optBSpring = spring({
    frame: Math.max(0, frame - verdict.optionB.appearFrame),
    fps,
    config: { damping: 12, stiffness: 150 },
  });

  const showA = frame >= verdict.optionA.appearFrame;
  const showB = frame >= verdict.optionB.appearFrame;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(180deg, rgba(6,10,20,0.82) 0%, rgba(6,10,20,0.56) 52%, rgba(6,10,20,0.22) 100%)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        padding: "115px 52px 320px 52px",
        gap: 20,
        zIndex: 25,
        opacity: wrapSpring,
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            fontFamily: "monospace",
            fontSize: 18,
            fontWeight: 900,
            letterSpacing: 2.5,
            color: "#38bdf8",
            marginBottom: 8,
          }}
        >
          // FINAL VERDICT
        </div>
        <div style={{ fontSize: 52, fontWeight: 900, color: "#ffffff", lineHeight: 1.12 }}>
          {verdict.question}
        </div>
      </div>

      {showA && (
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.94)",
            border: "3px solid #f97316",
            borderRadius: 22,
            padding: "24px 30px",
            transform: `scale(${optASpring})`,
            boxShadow: "0 18px 46px rgba(249, 115, 22, 0.25)",
          }}
        >
          <div
            style={{
              display: "inline-block",
              padding: "5px 14px",
              borderRadius: 8,
              backgroundColor: "#f97316",
              color: "#0f172a",
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: 1.5,
              marginBottom: 10,
            }}
          >
            {verdict.optionA.tag}
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: "#ffffff" }}>{verdict.optionA.title}</div>
          <div style={{ fontSize: 19, color: "#cbd5e1", marginTop: 6 }}>{verdict.optionA.sub}</div>
        </div>
      )}

      {showB && (
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.94)",
            border: "3px solid #10b981",
            borderRadius: 22,
            padding: "24px 30px",
            transform: `scale(${optBSpring})`,
            boxShadow: "0 18px 46px rgba(16, 185, 129, 0.25)",
          }}
        >
          <div
            style={{
              display: "inline-block",
              padding: "5px 14px",
              borderRadius: 8,
              backgroundColor: "#10b981",
              color: "#0f172a",
              fontWeight: 900,
              fontSize: 15,
              letterSpacing: 1.5,
              marginBottom: 10,
            }}
          >
            {verdict.optionB.tag}
          </div>
          <div style={{ fontSize: 34, fontWeight: 900, color: "#ffffff" }}>{verdict.optionB.title}</div>
          <div style={{ fontSize: 19, color: "#cbd5e1", marginTop: 6 }}>{verdict.optionB.sub}</div>
        </div>
      )}

      <div
        style={{
          marginTop: "auto",
          backgroundColor: "#facc15",
          borderRadius: 18,
          padding: "18px 0",
          textAlign: "center",
          boxShadow: "0 12px 36px rgba(250, 204, 21, 0.3)",
        }}
      >
        <span style={{ fontFamily: "monospace", fontSize: 24, fontWeight: 900, color: "#0f172a", letterSpacing: 2 }}>
          {verdict.cta}
        </span>
      </div>
    </div>
  );
};
