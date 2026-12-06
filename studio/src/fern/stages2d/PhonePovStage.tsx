import React from "react";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { NoirPuppet2D } from "../puppet2d";
import { FernCharacterDef, FernMood, FernStoryInsert } from "../types";

const formatRoll = (fromStr: string, toStr: string, p: number) => {
  const f = parseFloat(fromStr.replace(/[^0-9.-]/g, ""));
  const t = parseFloat(toStr.replace(/[^0-9.-]/g, ""));
  if (Number.isNaN(f) || Number.isNaN(t)) return p < 0.5 ? fromStr : toStr;
  const val = Math.round(f + (t - f) * p);
  const pre = (toStr.match(/^([^0-9-]*)/) || ["", ""])[1];
  const suf = (toStr.match(/([^0-9.]*)$/) || ["", ""])[1];
  const needCommas = toStr.includes(",") || Math.abs(t) >= 1000 || Math.abs(val) >= 1000;
  return `${pre}${needCommas ? val.toLocaleString("en-US") : val}${suf}`;
};

export const PhonePovStage: React.FC<{
  insert: FernStoryInsert;
  cast: Record<string, FernCharacterDef>;
  mood?: FernMood;
  relFrame: number;
  durFrames?: number;
  frame: number;
}> = ({ insert, cast, mood = "cold_cyan", relFrame, durFrames = 90, frame }) => {
  const { fps } = useVideoConfig();
  const safeDur = Math.max(30, durFrames);
  const phoneSp = spring({ frame: relFrame, fps, config: { damping: 16, stiffness: 170, mass: 0.72 } });
  const phoneY = interpolate(phoneSp, [0, 1], [108, 0]);
  const floatScale = interpolate(relFrame, [0, safeDur], [1.0, 1.035], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const isAlert = insert.phoneMode === "app_alert";

  const senderKey = insert.fromCastId || insert.sender || "";
  const senderDef = cast[senderKey] || Object.values(cast)[0];
  const displayName = insert.sender || senderDef?.name || "Unknown Contact";
  const messages =
    insert.messages && insert.messages.length > 0
      ? insert.messages
      : [
          { sender: displayName, text: insert.title || "Did you transfer the money?", time: "", incoming: true },
          { sender: "Me", text: insert.subtitle || "Don't touch the account.", time: "", incoming: false },
        ];

  const showTyping = !isAlert && relFrame >= 3 && relFrame < 14;
  const showMsg1 = relFrame >= 14;
  const showMsg2 = relFrame >= 30;
  const m1Sp = spring({ frame: Math.max(0, relFrame - 14), fps, config: { damping: 14, stiffness: 220, mass: 0.65 } });
  const m2Sp = spring({ frame: Math.max(0, relFrame - 30), fps, config: { damping: 14, stiffness: 220, mass: 0.65 } });
  const rollEndF = Math.max(24, Math.floor(safeDur * 0.65));
  const balProg = interpolate(relFrame, [8, rollEndF], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const balanceHitPulse =
    balProg >= 0.96 ? 0.55 + 0.45 * Math.sin((relFrame - rollEndF) * 0.45) : 0;
  const rippleScale = interpolate(relFrame % 42, [0, 42], [0.4, 2.2]);
  const rippleOp = interpolate(relFrame % 42, [0, 42], [0.65, 0]);
  const glowColor =
    mood === "crimson_alert" || balanceHitPulse > 0.1
      ? "rgba(239, 68, 68, 0.28)"
      : mood === "amber_street"
        ? "rgba(245, 158, 11, 0.24)"
        : "rgba(56, 189, 248, 0.24)";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        paddingTop: 40,
        paddingBottom: 290,
        pointerEvents: "none",
      }}
    >
      {/* Ambient Screen Backlight Aura */}
      <div
        style={{
          position: "absolute",
          width: 820,
          height: 820,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 65%)`,
          transform: `scale(${floatScale.toFixed(4)})`,
        }}
      />
      {/* Sleek Dark Smartphone Bezel */}
      <div
        style={{
          width: 780,
          borderRadius: 48,
          backgroundColor: "#090b10",
          border: `6px solid ${balanceHitPulse > 0.2 ? "rgba(239,68,68,0.65)" : "#272d3d"}`,
          boxShadow: "0 40px 90px rgba(0,0,0,0.88), inset 0 0 0 2px rgba(255,255,255,0.08)",
          overflow: "hidden",
          transform: `translateY(${phoneY}px) scale(${((0.92 + phoneSp * 0.08) * floatScale).toFixed(4)})`,
          opacity: Math.min(1, relFrame / 5),
        }}
      >
        {/* Dynamic Island Notch */}
        <div style={{ display: "flex", justifyContent: "center", paddingTop: 18, paddingBottom: 10, backgroundColor: "#0f131c" }}>
          <div style={{ width: 176, height: 34, borderRadius: 18, backgroundColor: "#000000" }} />
        </div>

        {isAlert ? (
          <div style={{ padding: "32px 38px 34px", minHeight: 560, display: "flex", flexDirection: "column", justifyContent: "space-between", background: "linear-gradient(180deg, #0f131c 0%, #070a10 100%)", position: "relative" }}>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                <span
                  style={{
                    fontFamily: FERN_FONTS.mono,
                    fontSize: 18,
                    color: "#94a3b8",
                    letterSpacing: "0.08em",
                  }}
                >
                  {insert.alertApp || "SECURITY ALERT · LIVE"}
                </span>
                <span
                  style={{
                    backgroundColor: mood === "crimson_alert" ? "rgba(239,68,68,0.22)" : "rgba(56,189,248,0.2)",
                    color: mood === "crimson_alert" ? "#f87171" : "#38bdf8",
                    border: `1px solid ${mood === "crimson_alert" ? "#ef4444" : "#38bdf8"}`,
                    padding: "4px 12px",
                    borderRadius: 20,
                    fontFamily: FERN_FONTS.mono,
                    fontSize: 16,
                    fontWeight: 700,
                  }}
                >
                  {insert.badgeText || insert.stamp || "VERIFIED"}
                </span>
              </div>

              <div style={{ fontFamily: FERN_FONTS.display, fontSize: 64, fontWeight: 900, color: "#f8fafc", lineHeight: 1.0 }}>
                {insert.title || "ACCESS OVERRIDE DETECTED"}
              </div>
              {insert.subtitle && (
                <div style={{ fontFamily: FERN_FONTS.sans, fontSize: 28, color: "#cbd5e1", marginTop: 14, lineHeight: 1.35 }}>
                  {insert.subtitle}
                </div>
              )}

              {insert.balanceTo && (
                <div
                  style={{
                    marginTop: 34,
                    padding: "26px 28px",
                    borderRadius: 18,
                    backgroundColor: balanceHitPulse > 0.1 ? `rgba(127, 29, 29, ${(0.35 + balanceHitPulse * 0.25).toFixed(2)})` : "rgba(30,41,59,0.55)",
                    border: `2px solid ${balanceHitPulse > 0.1 ? "#ef4444" : "rgba(148,163,184,0.24)"}`,
                    boxShadow: balanceHitPulse > 0.1 ? `0 0 28px rgba(239,68,68,${(0.35 + balanceHitPulse * 0.35).toFixed(2)})` : undefined,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontFamily: FERN_FONTS.mono, fontSize: 19, color: balanceHitPulse > 0.1 ? "#fecaca" : "#94a3b8" }}>
                    UPDATED BALANCE
                  </span>
                  <span style={{ fontFamily: FERN_FONTS.display, fontSize: 62, fontWeight: 900, color: balanceHitPulse > 0.1 ? "#fca5a5" : "#facc15" }}>
                    {formatRoll(insert.balanceFrom || "0", insert.balanceTo, balProg)}
                  </span>
                </div>
              )}
            </div>

            {/* Bottom Home Bar + Stylized Tap Ripple */}
            <div style={{ display: "flex", justifyContent: "center", paddingTop: 28 }}>
              <div style={{ width: 220, height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.28)" }} />
            </div>
            <div
              style={{
                position: "absolute",
                right: 78,
                bottom: 54,
                width: 44,
                height: 44,
                borderRadius: 22,
                border: "3px solid #38bdf8",
                transform: `scale(${rippleScale})`,
                opacity: rippleOp,
              }}
            />
          </div>
        ) : (
          <>
            {/* iMessage Contact Header */}
            <div
              style={{
                padding: "16px 28px 20px",
                backgroundColor: "#141822",
                borderBottom: "1px solid rgba(255,255,255,0.08)",
                display: "flex",
                alignItems: "center",
                gap: 18,
              }}
            >
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 34,
                  backgroundColor: senderDef?.coatColor || "#1e293b",
                  border: "2px solid rgba(255,255,255,0.22)",
                  overflow: "hidden",
                  flexShrink: 0,
                }}
              >
                {senderDef ? (
                  <NoirPuppet2D character={senderDef} framing="mugshot" mood={mood} width={68} height={68} />
                ) : null}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: FERN_FONTS.sans, fontSize: 30, fontWeight: 700, color: "#f8fafc" }}>
                  {displayName}
                </div>
                <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 16, color: "#94a3b8" }}>
                  iMessage
                </div>
              </div>
              {messages[0]?.time && (
                <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 17, color: "#38bdf8" }}>
                  {messages[0].time}
                </div>
              )}
            </div>

            {/* Thread Messages */}
            <div
              style={{
                padding: "28px 28px 34px",
                background: "linear-gradient(180deg, #0b0e14 0%, #0e121b 100%)",
                display: "flex",
                flexDirection: "column",
                gap: 18,
                minHeight: 340,
              }}
            >
              {showTyping && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    backgroundColor: "#242936",
                    borderRadius: 22,
                    padding: "16px 22px",
                    display: "inline-flex",
                    gap: 8,
                  }}
                >
                  {[0, 1, 2].map((d) => {
                    const dotOp = 0.35 + 0.65 * Math.max(0, Math.sin((frame + d * 4) * 0.45));
                    return <span key={d} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#cbd5e1", opacity: dotOp }} />;
                  })}
                </div>
              )}

              {showMsg1 && messages[0] && (
                <div
                  style={{
                    alignSelf: "flex-start",
                    maxWidth: "84%",
                    backgroundColor: "#242936",
                    color: "#f8fafc",
                    borderRadius: "24px 24px 24px 6px",
                    padding: "18px 24px",
                    fontFamily: FERN_FONTS.sans,
                    fontSize: 31,
                    fontWeight: 500,
                    lineHeight: 1.28,
                    transform: `translateY(${(1 - m1Sp) * 26}px) scale(${0.92 + m1Sp * 0.08})`,
                    opacity: m1Sp,
                  }}
                >
                  {messages[0].text}
                </div>
              )}

              {showMsg2 && messages[1] && (
                <div style={{ alignSelf: "flex-end", maxWidth: "84%", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                  <div
                    style={{
                      backgroundColor: "#0a84ff",
                      color: "#ffffff",
                      borderRadius: "24px 24px 6px 24px",
                      padding: "18px 24px",
                      fontFamily: FERN_FONTS.sans,
                      fontSize: 31,
                      fontWeight: 600,
                      lineHeight: 1.28,
                      transform: `translateY(${(1 - m2Sp) * 26}px) scale(${0.92 + m2Sp * 0.08})`,
                      opacity: m2Sp,
                    }}
                  >
                    {messages[1].text}
                  </div>
                  <span style={{ fontFamily: FERN_FONTS.mono, fontSize: 16, color: "#64748b" }}>
                    Read {messages[1].time || "02:15 AM"}
                  </span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
