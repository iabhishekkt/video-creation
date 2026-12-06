import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { NoirPuppet2D } from "../puppet2d";
import { FernCharacterDef, FernCommentCard, FernExpression, FernMood } from "../types";

const REALISTIC_HANDLES = ["@marcus_k99", "@elena.v", "@devon_reads", "@samira.tx", "@jay_m04"];

const resolveCommentHandle = (raw?: string, frame = 0): string => {
  const s = (raw || "").trim();
  if (!s || s === "@viewer_handle" || s === "@top_comment" || s === "@top_viewer") {
    return REALISTIC_HANDLES[Math.abs(Math.floor(frame / 17)) % REALISTIC_HANDLES.length];
  }
  return s;
};

export const CommentSpotlightStage: React.FC<{
  comment: FernCommentCard;
  relFrame: number;
  frame?: number;
  character?: FernCharacterDef;
  expression?: FernExpression;
  mood?: FernMood;
  isSpeaking?: boolean;
  speechAmp?: number;
}> = ({
  comment,
  relFrame,
  frame = 0,
  character,
  expression = "suspicious",
  mood = "cold_cyan",
  isSpeaking = false,
  speechAmp = 0,
}) => {
  const { fps } = useVideoConfig();
  const cardSp = spring({ frame: relFrame, fps, config: { damping: 16, stiffness: 185, mass: 0.72 } });
  const slideY = interpolate(cardSp, [0, 1], [64, 0]);
  const handle = resolveCommentHandle(comment.username, frame);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      {/* Reacting Lead Character Visibly Responding Below the Comment */}
      {character && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 185,
            width: 640,
            height: 920,
            transform: "translateX(-50%)",
          }}
        >
          <NoirPuppet2D
            character={character}
            expression={expression}
            poseGesture={expression === "shocked" ? "hands_raised_shock" : "hand_on_chin"}
            framing="medium"
            mood={mood}
            frame={frame}
            isSpeaking={isSpeaking}
            speechAmp={speechAmp}
            accessoryOverride="none"
            lookAt="camera"
            facing="right"
          />
        </div>
      )}

      {/* Floating Comment Reply Overlay */}
      <div
        style={{
          position: "absolute",
          top: 235,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 840,
            backgroundColor: "rgba(15, 19, 28, 0.94)",
            border: "1.5px solid rgba(255,255,255,0.16)",
            borderLeft: "6px solid #ff5722",
            borderRadius: 24,
            padding: "26px 32px",
            boxShadow: "0 32px 76px rgba(0,0,0,0.88)",
            transform: `translateY(${slideY}px) scale(${0.93 + cardSp * 0.07})`,
            opacity: Math.min(1, relFrame / 5),
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  backgroundColor: comment.avatarBg || "#ff5722",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: FERN_FONTS.sans,
                  fontWeight: 800,
                  fontSize: 22,
                  color: "#ffffff",
                }}
              >
                {handle.replace("@", "").slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontFamily: FERN_FONTS.sans, fontSize: 25, fontWeight: 700, color: "#f8fafc" }}>
                  {handle}
                </div>
                <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 15, color: "#94a3b8" }}>
                  PINNED COMMENT
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "rgba(239,68,68,0.18)",
                border: "1px solid rgba(239,68,68,0.45)",
                color: "#fca5a5",
                fontFamily: FERN_FONTS.mono,
                fontSize: 19,
                fontWeight: 600,
                padding: "6px 14px",
                borderRadius: 20,
              }}
            >
              ♥ {comment.likes || "18.4K"}
            </div>
          </div>

          <div
            style={{
              fontFamily: FERN_FONTS.sans,
              fontSize: 36,
              fontWeight: 700,
              lineHeight: 1.24,
              color: "#ffffff",
            }}
          >
            “{comment.text || "Look closer at the timestamp before he walked in."}”
          </div>
        </div>
      </div>
    </div>
  );
};
