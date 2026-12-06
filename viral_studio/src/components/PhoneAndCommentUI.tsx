import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { StoryShot } from "../types/episode";

const TypingBubble: React.FC<{ frame: number }> = ({ frame }) => {
  const dot = (i: number) => 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(frame / 4 - i * 0.9));
  return (
    <div
      style={{
        alignSelf: "flex-start",
        backgroundColor: "#e5e7eb",
        borderRadius: 24,
        padding: "16px 22px",
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          style={{
            width: 11,
            height: 11,
            borderRadius: 6,
            backgroundColor: "#6b7280",
            opacity: dot(i),
          }}
        />
      ))}
    </div>
  );
};

export const PhoneUiView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.phoneUi;
  if (!data) return null;

  const rel = Math.max(0, frame - shot.startFrame);
  const phonePop = spring({ frame: rel, fps, config: { damping: 13, stiffness: 175 } });
  const accent = data.accent ?? "#e11d74";

  if (data.mode === "notification") {
    const pulseGlow = 0.34 + 0.14 * Math.sin(frame * 0.25);
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(circle at 50% 42%, ${accent}${Math.round(pulseGlow * 255).toString(16).padStart(2, "0")} 0%, #140d21 50%, #07050c 88%)`,
          fontFamily: FONT_UI,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "130px 104px 310px 104px",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            maxHeight: 1080,
            background: "linear-gradient(165deg, #1b1730 0%, #0f172a 55%, #1f1024 100%)",
            borderRadius: 56,
            border: "14px solid #18181b",
            boxShadow: `0 35px 95px ${accent}44`,
            display: "flex",
            flexDirection: "column",
            padding: "18px 28px 34px 28px",
            position: "relative",
            overflow: "hidden",
            transform: `translateY(${interpolate(phonePop, [0, 1], [54, 0])}px) scale(${interpolate(phonePop, [0, 1], [0.92, 1])})`,
          }}
        >
          <div style={{ width: 170, height: 34, borderRadius: 20, backgroundColor: "#09090b", margin: "0 auto 24px auto", flexShrink: 0 }} />

          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <div style={{ fontFamily: FONT_MONO, fontSize: 18, color: "#cbd5e1", letterSpacing: 2, fontWeight: 700 }}>
              SATURDAY · STADIUM LIVE
            </div>
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 126, fontWeight: 700, color: "#ffffff", lineHeight: 0.96, marginTop: 8 }}>
              8:43
            </div>
          </div>

          <div
            style={{
              width: "100%",
              backgroundColor: "rgba(248, 250, 252, 0.96)",
              borderRadius: 28,
              padding: "26px 26px",
              display: "flex",
              alignItems: "center",
              gap: 20,
              border: `3px solid ${accent}`,
              boxShadow: `0 20px 55px ${accent}50`,
            }}
          >
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: 18,
                backgroundColor: accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontFamily: FONT_MONO,
                fontSize: 30,
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {data.appName.slice(0, 2).toUpperCase()}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 16, fontWeight: 800, color: "#64748b", letterSpacing: 2 }}>
                {data.appName.toUpperCase()} · NOW
              </div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 38, fontWeight: 700, color: "#0f172a", lineHeight: 1.08 }}>
                {data.primaryText}
              </div>
              {data.secondaryText && (
                <div style={{ fontFamily: FONT_MONO, fontSize: 20, fontWeight: 800, color: accent, marginTop: 2 }}>
                  {data.secondaryText.toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tapStart = data.tapFrame ?? shot.startFrame + 28;
  const isTapped = frame >= tapStart;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(circle at 50% 45%, #2b1840 0%, #0d0914 75%)",
        fontFamily: FONT_UI,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "130px 104px 310px 104px",
      }}
    >
      <div
        style={{
          width: "100%",
          height: "100%",
          maxHeight: 1080,
          backgroundColor: data.mode === "imessage" ? "#ffffff" : "#111622",
          borderRadius: 56,
          border: "14px solid #18181b",
          boxShadow: "0 35px 90px rgba(0,0,0,0.7)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          position: "relative",
          transform: `translateY(${interpolate(phonePop, [0, 1], [60, 0])}px) scale(${interpolate(phonePop, [0, 1], [0.92, 1])})`,
        }}
      >
        <div style={{ width: 170, height: 34, borderRadius: 20, backgroundColor: "#09090b", margin: "16px auto 10px auto", flexShrink: 0 }} />

        {data.mode === "imessage" ? (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "8px 28px 24px 28px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, paddingBottom: 16, borderBottom: "2px solid #f1f5f9" }}>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: accent,
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: FONT_DISPLAY,
                    fontSize: 27,
                    fontWeight: 700,
                  }}
                >
                  {(data.contactName ?? "S")[0]}
                </div>
                <div>
                  <div style={{ fontSize: 30, fontWeight: 800, color: "#0f172a" }}>{data.contactName ?? data.appName}</div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 16, color: "#64748b", fontWeight: 700 }}>{data.contactSub ?? "NOW"}</div>
                </div>
              </div>

              <div style={{ textAlign: "center", marginTop: 18, fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: "#94a3b8" }}>
                TODAY 8:43 PM · READ
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 20 }}>
                {(data.messages ?? []).slice(0, 4).map((msg, idx) => {
                  const mStart = shot.startFrame + (msg.delayFrames ?? idx * 22);
                  const typingDur = msg.sender === "them" ? (msg.typingFrames ?? 12) : 0;
                  const typingStart = Math.max(shot.startFrame, mStart - typingDur);
                  if (frame < typingStart) return null;
                  if (frame < mStart) return <TypingBubble key={`typ_${idx}`} frame={frame} />;

                  const mPop = spring({ frame: frame - mStart, fps, config: { damping: 14, stiffness: 175 } });
                  const isMe = msg.sender === "me";
                  return (
                    <div
                      key={idx}
                      style={{
                        alignSelf: isMe ? "flex-end" : "flex-start",
                        position: "relative",
                        backgroundColor: isMe ? "#0A84FF" : "#e5e7eb",
                        color: isMe ? "#ffffff" : "#111827",
                        padding: "18px 26px",
                        borderRadius: 26,
                        maxWidth: "86%",
                        fontSize: 33,
                        fontWeight: 700,
                        lineHeight: 1.24,
                        transform: `translateY(${interpolate(mPop, [0, 1], [18, 0])}px) scale(${mPop})`,
                        transformOrigin: isMe ? "right bottom" : "left bottom",
                      }}
                    >
                      {msg.text}
                      {msg.reaction && frame >= mStart + 8 && (
                        <span
                          style={{
                            position: "absolute",
                            top: -16,
                            right: isMe ? undefined : -10,
                            left: isMe ? -10 : undefined,
                            backgroundColor: "#ef4444",
                            color: "#fff",
                            fontSize: 19,
                            padding: "4px 10px",
                            borderRadius: 99,
                            fontWeight: 800,
                            border: "2px solid #fff",
                          }}
                        >
                          {msg.reaction}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                border: "2.5px solid #cbd5e1",
                borderRadius: 999,
                padding: "12px 14px 12px 24px",
                backgroundColor: "#f8fafc",
              }}
            >
              <span style={{ fontSize: 23, color: "#94a3b8", fontWeight: 600 }}>iMessage</span>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: "#0A84FF",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 22,
                  fontWeight: 900,
                }}
              >
                ↑
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "36px 32px 52px 32px" }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 5, color: "#94a3b8", fontWeight: 700 }}>
                {data.appName.toUpperCase()}
              </div>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 78, fontWeight: 700, color: "#ffffff", letterSpacing: -2, marginTop: 22 }}>
                {data.balance ?? "$10,000"}
              </div>
            </div>

            <div style={{ width: "100%", backgroundColor: "#1b2234", borderRadius: 24, padding: "24px 22px", textAlign: "center", border: "2px solid #2b354f" }}>
              <div style={{ fontFamily: FONT_DISPLAY, fontSize: 32, fontWeight: 700, color: "#f8fafc" }}>{data.primaryText}</div>
            </div>

            <div style={{ width: "100%", position: "relative" }}>
              <div
                style={{
                  width: "100%",
                  backgroundColor: accent,
                  color: "#ffffff",
                  padding: "22px 0",
                  borderRadius: 46,
                  fontFamily: FONT_DISPLAY,
                  fontSize: 34,
                  fontWeight: 700,
                  letterSpacing: 3,
                  textAlign: "center",
                  transform: `scale(${isTapped ? 0.94 : 1})`,
                }}
              >
                {data.ctaLabel ?? "SEND"}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const CommentCardOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const c = shot.commentCard;
  if (!c) return null;

  const pop = spring({ frame: Math.max(0, frame - shot.startFrame), fps, config: { damping: 14, stiffness: 165 } });
  return (
    <div
      style={{
        position: "absolute",
        top: 235,
        left: 90,
        right: 90,
        backgroundColor: "#f8fafc",
        borderRadius: 24,
        border: "4px solid #1e293b",
        fontFamily: FONT_UI,
        padding: "24px 28px",
        boxShadow: "0 20px 55px rgba(0,0,0,0.45)",
        transform: `scale(${pop})`,
        zIndex: 25,
      }}
    >
      <div style={{ fontSize: 33, fontWeight: 800, color: "#0f172a", lineHeight: 1.25 }}>
        {c.commentText}
      </div>
      <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 18, fontWeight: 800, color: "#64748b" }}>
        <span>TOP COMMENT · {c.username}</span>
        <span style={{ color: "#e11d48", fontSize: 22 }}>♥ {c.likes}</span>
      </div>
    </div>
  );
};
