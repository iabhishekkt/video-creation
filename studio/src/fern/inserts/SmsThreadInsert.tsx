import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { NoirPuppet2D } from "../puppet2d";
import { FernCharacterDef, FernStoryInsert } from "../types";

export const SmsThreadInsert: React.FC<{
  insert: FernStoryInsert;
  cast: Record<string, FernCharacterDef>;
  relFrame: number;
}> = ({ insert, cast, relFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({ frame: relFrame, fps, config: { damping: 18, stiffness: 180, mass: 0.7 } });
  const slideY = interpolate(cardSpring, [0, 1], [64, 0]);
  const senderKey = insert.fromCastId || insert.sender || "";
  const senderDef = cast[senderKey];
  const displayName = insert.sender || senderDef?.name || "Unknown Caller";
  const avatarSrc = senderDef?.mugshotUrl || "";

  const messages =
    insert.messages && insert.messages.length > 0
      ? insert.messages
      : [
          { sender: displayName, text: insert.title || "Did you delete the 2:14 AM log?", time: "02:14 AM", incoming: true },
          { sender: "Me", text: insert.subtitle || "Wasn't me. Check badge #4419.", time: "02:15 AM", incoming: false },
        ];

  return (
    <div
      style={{
        position: "absolute",
        top: 230,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        zIndex: 28,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: 820,
          borderRadius: 28,
          backgroundColor: "#0c0d11",
          border: "1px solid rgba(255,255,255,0.14)",
          boxShadow: "0 30px 70px rgba(0,0,0,0.85)",
          overflow: "hidden",
          transform: `translateY(${slideY}px) scale(${0.94 + cardSpring * 0.06})`,
          opacity: Math.min(1, relFrame / 5),
        }}
      >
        {/* iMessage Top Contact Bar */}
        <div
          style={{
            padding: "20px 26px",
            backgroundColor: "rgba(24,25,31,0.96)",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: 62,
              height: 62,
              borderRadius: 31,
              backgroundColor: senderDef?.coatColor || "#222b3a",
              border: "2px solid rgba(255,255,255,0.2)",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FERN_FONTS.sans,
              fontWeight: 800,
              fontSize: 24,
              color: "#fff",
            }}
          >
            {senderDef ? (
              <NoirPuppet2D character={senderDef} framing="mugshot" width={62} height={62} />
            ) : (
              <span>{displayName.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: FERN_FONTS.sans, fontSize: 30, fontWeight: 700, color: "#fff" }}>
              {displayName}
            </div>
            <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 16, color: "#94a3b8" }}>
              iMessage · ENCRYPTED ARCHIVE
            </div>
          </div>
          <div
            style={{
              fontFamily: FERN_FONTS.mono,
              fontSize: 16,
              color: "#38bdf8",
              border: "1px solid rgba(56,189,248,0.45)",
              padding: "4px 12px",
              borderRadius: 99,
            }}
          >
            {messages[0]?.time || "02:14 AM"}
          </div>
        </div>

        {/* Message Bubbles */}
        <div style={{ padding: "26px 28px 34px", display: "flex", flexDirection: "column", gap: 14 }}>
          {messages.slice(0, 4).map((m, i) => {
            const enterAt = i * 16 + 4;
            const bubbleSp = spring({
              frame: Math.max(0, relFrame - enterAt),
              fps,
              config: { damping: 16, stiffness: 220, mass: 0.6 },
            });
            if (relFrame < enterAt) {
              if (i === 0 || relFrame >= enterAt - 10) {
                return (
                  <div
                    key={`typing_${i}`}
                    style={{
                      alignSelf: m.incoming !== false ? "flex-start" : "flex-end",
                      backgroundColor: "#27272e",
                      borderRadius: 20,
                      padding: "14px 20px",
                      display: "inline-flex",
                      gap: 7,
                    }}
                  >
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: "#94a3b8",
                          opacity: 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.25 + d * 1.1)),
                        }}
                      />
                    ))}
                  </div>
                );
              }
              return null;
            }
            const isSent = m.incoming === false;
            const isTail = i === messages.length - 1 || (messages[i + 1]?.incoming === false) !== isSent;
            return (
              <div
                key={i}
                style={{
                  alignSelf: isSent ? "flex-end" : "flex-start",
                  maxWidth: "78%",
                  backgroundColor: isSent ? "#0A84FF" : "#2e313a",
                  color: "#ffffff",
                  padding: "16px 22px",
                  borderRadius: 24,
                  borderBottomRightRadius: isSent && isTail ? 6 : 24,
                  borderBottomLeftRadius: !isSent && isTail ? 6 : 24,
                  fontFamily: FERN_FONTS.sans,
                  fontSize: 32,
                  fontWeight: 600,
                  lineHeight: 1.25,
                  transform: `scale(${0.86 + bubbleSp * 0.14}) translateY(${(1 - bubbleSp) * 14}px)`,
                  opacity: Math.min(1, bubbleSp * 1.4),
                }}
              >
                {m.text}
              </div>
            );
          })}
          <div
            style={{
              alignSelf: "flex-end",
              fontFamily: FERN_FONTS.sans,
              fontSize: 18,
              color: "#94a3b8",
              marginTop: 2,
            }}
          >
            Read {messages[messages.length - 1]?.time || "02:15 AM"}
          </div>
        </div>
      </div>
    </div>
  );
};
