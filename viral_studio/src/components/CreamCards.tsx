import React from "react";
import { Easing, interpolate, spring, useVideoConfig } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { StoryShot } from "../types/episode";

const PAPER_BG = "#F3EFE4";
const INK = "#161322";
const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);

const MaskedLine: React.FC<{ relFrame: number; delay?: number; children: React.ReactNode }> = ({
  relFrame,
  delay = 0,
  children,
}) => {
  const t = Math.max(0, relFrame - delay);
  const prog = interpolate(t, [0, 13], [0, 1], {
    easing: EASE_OUT_EXPO,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ overflow: "hidden", display: "flex", justifyContent: "center" }}>
      <div
        style={{
          transform: `translateY(${interpolate(prog, [0, 1], [108, 0])}%)`,
          opacity: interpolate(prog, [0, 0.25, 1], [0, 1, 1]),
        }}
      >
        {children}
      </div>
    </div>
  );
};

export const CreamStatView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.creamStat;
  if (!data) return null;

  const rel = Math.max(0, frame - shot.startFrame);
  const pop = spring({ frame: rel, fps, config: { damping: 14, stiffness: 185 } });
  const lit = data.progressCount ?? 0;
  const maxSegs = data.progressMax ?? 14;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: PAPER_BG,
        backgroundImage: "radial-gradient(circle at 50% 38%, #fbf9f3 0%, #ede7d8 100%)",
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "140px 88px 340px 88px",
        gap: 24,
      }}
    >
      <MaskedLine relFrame={rel} delay={0}>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: 6,
            color: "#6b7280",
            textTransform: "uppercase",
            textAlign: "center",
          }}
        >
          {data.eyebrow}
        </div>
      </MaskedLine>

      {data.badgePill && (
        <div
          style={{
            backgroundColor: data.badgePill.color,
            color: "#ffffff",
            fontFamily: FONT_DISPLAY,
            fontSize: 54,
            fontWeight: 700,
            padding: "10px 44px",
            borderRadius: 12,
            boxShadow: "0 12px 30px rgba(0,0,0,0.12)",
            transform: `rotate(-3deg) scale(${pop})`,
          }}
        >
          {data.badgePill.text}
        </div>
      )}

      <MaskedLine relFrame={rel} delay={2}>
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: data.heroValue.length > 6 ? 120 : 192,
            fontWeight: 700,
            color: data.heroColor ?? INK,
            letterSpacing: -5,
            lineHeight: 0.96,
            textAlign: "center",
          }}
        >
          {data.heroValue}
        </div>
      </MaskedLine>

      {data.subValue && (
        <MaskedLine relFrame={rel} delay={5}>
          <div
            style={{
              fontFamily: FONT_MONO,
              fontSize: 28,
              fontWeight: 800,
              color: "#52525b",
              letterSpacing: 3,
              textTransform: "uppercase",
              textAlign: "center",
            }}
          >
            {data.subValue}
          </div>
        </MaskedLine>
      )}

      {lit > 0 && (
        <div style={{ display: "flex", gap: 6, marginTop: 14, flexWrap: "wrap", justifyContent: "center" }}>
          {Array.from({ length: maxSegs }).map((_, idx) => {
            const on = idx < lit;
            const segPop = spring({ frame: Math.max(0, rel - idx * 2), fps, config: { damping: 14, stiffness: 200 } });
            return (
              <div
                key={idx}
                style={{
                  width: 34,
                  height: 36,
                  borderRadius: 5,
                  backgroundColor: on ? "#22c55e" : "#e5e7eb",
                  border: `2.5px solid ${INK}`,
                  transform: `scale(${segPop})`,
                }}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export const EmailCardView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.emailCard;
  if (!data) return null;

  const rel = Math.max(0, frame - shot.startFrame);
  const cardPop = spring({ frame: rel, fps, config: { damping: 14, stiffness: 165 } });
  const stampStart = data.stampFrame ?? shot.startFrame + 20;
  const stampRel = Math.max(0, frame - stampStart);
  const stampPop = spring({ frame: stampRel, fps, config: { damping: 11, stiffness: 230 } });
  const showStamp = frame >= stampStart;
  const stampCol = data.stampColor ?? "#dc2626";
  // Impact jolt when stamp slams onto card
  const slamShake = showStamp && stampRel < 5 ? Math.sin(stampRel * 2.4) * 5 : 0;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: PAPER_BG,
        backgroundImage: "radial-gradient(circle at 50% 42%, #fbf9f3 0%, #ede7d8 100%)",
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "130px 84px 330px 84px",
        gap: 28,
      }}
    >
      <MaskedLine relFrame={rel} delay={0}>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: 5,
            color: "#71717a",
            textTransform: "uppercase",
          }}
        >
          {data.eyebrow}
        </div>
      </MaskedLine>

      <div
        style={{
          width: "100%",
          backgroundColor: "#ffffff",
          borderRadius: 28,
          border: "2.5px solid #dfd8c8",
          boxShadow: "0 28px 65px rgba(0,0,0,0.09)",
          overflow: "hidden",
          transform: `translate(${slamShake}px, ${interpolate(cardPop, [0, 1], [34, 0])}px) scale(${cardPop})`,
        }}
      >
        <div
          style={{
            backgroundColor: "#f7f4ec",
            padding: "16px 28px",
            borderBottom: "2px solid #ebe6db",
            display: "flex",
            justifyContent: "space-between",
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 800,
            letterSpacing: 2,
            color: "#71717a",
          }}
        >
          <span>{data.from.toUpperCase()}</span>
          <span>12:00 PM</span>
        </div>

        <div style={{ padding: "42px 34px 48px 34px", textAlign: "center" }}>
          <MaskedLine relFrame={rel} delay={3}>
            <div
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: 58,
                fontWeight: 700,
                color: INK,
                lineHeight: 1.08,
                letterSpacing: -1,
              }}
            >
              {data.subject}
            </div>
          </MaskedLine>

          {showStamp && (
            <div style={{ marginTop: 34, display: "flex", justifyContent: "center" }}>
              <div
                style={{
                  border: `5px solid ${stampCol}`,
                  backgroundColor: `${stampCol}14`,
                  color: stampCol,
                  fontFamily: FONT_MONO,
                  padding: "12px 44px",
                  borderRadius: 12,
                  fontSize: 56,
                  fontWeight: 800,
                  letterSpacing: 5,
                  transform: `rotate(-7deg) scale(${interpolate(stampPop, [0, 1], [1.65, 1])})`,
                  opacity: stampPop,
                }}
              >
                {data.stampText}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const MathForkView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.mathFork;
  if (!data) return null;

  const rel = Math.max(0, frame - shot.startFrame);
  const popA = spring({ frame: rel, fps, config: { damping: 14, stiffness: 155 } });
  const popB = spring({ frame: Math.max(0, rel - 10), fps, config: { damping: 14, stiffness: 155 } });

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: PAPER_BG,
        backgroundImage: "radial-gradient(circle at 50% 42%, #fbf9f3 0%, #ede7d8 100%)",
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "130px 84px 320px 84px",
        gap: 30,
      }}
    >
      <MaskedLine relFrame={rel} delay={0}>
        <div style={{ fontFamily: FONT_MONO, fontSize: 20, fontWeight: 800, letterSpacing: 5, color: "#71717a" }}>
          {data.eyebrow}
        </div>
      </MaskedLine>

      {[
        { card: data.optionA, pop: popA },
        { card: data.optionB, pop: popB },
      ].map(({ card, pop }, idx) => (
        <div
          key={idx}
          style={{
            width: "100%",
            backgroundColor: "#ffffff",
            borderRadius: 26,
            border: "2.5px solid #dfd8c8",
            padding: "28px 30px 34px 30px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.07)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            opacity: pop,
            transform: `translateY(${interpolate(pop, [0, 1], [28, 0])}px)`,
          }}
        >
          <div
            style={{
              backgroundColor: card.color,
              color: "#ffffff",
              fontFamily: FONT_MONO,
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 3,
              padding: "7px 32px",
              borderRadius: 10,
              transform: `rotate(${idx === 0 ? -2 : 2}deg)`,
              marginBottom: 6,
            }}
          >
            {card.tag}
          </div>
          {card.lines.slice(0, 2).map((ln, lIdx) => (
            <div
              key={lIdx}
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: 42,
                fontWeight: 700,
                color: lIdx === 1 ? card.color : INK,
                textAlign: "center",
              }}
            >
              {ln}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
