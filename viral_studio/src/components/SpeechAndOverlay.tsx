import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { FONT_CAPTION, FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { CaptionPage, CharacterDef, StoryShot } from "../types/episode";
import { PropArt2D } from "./PropArt2D";
import { IllustratedActor } from "./IllustratedActor";

export const TopTrackerHud: React.FC<{ shot: StoryShot }> = ({ shot }) => {
  const pills = shot.hudPills;
  if (!pills || pills.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 124,
        left: 72,
        right: 72,
        display: "flex",
        justifyContent: pills.length === 1 ? "center" : "space-between",
        gap: 12,
        zIndex: 30,
        pointerEvents: "none",
      }}
    >
      {pills.slice(0, 3).map((p, idx) => (
        <div
          key={idx}
          style={{
            backgroundColor: "rgba(14, 12, 24, 0.82)",
            border: "1.5px solid rgba(255,255,255,0.16)",
            borderRadius: 999,
            padding: "9px 22px",
            display: "flex",
            alignItems: "center",
            gap: 10,
            backdropFilter: "blur(8px)",
            boxShadow: "0 8px 22px rgba(0,0,0,0.4)",
          }}
        >
          <div style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: p.accent ?? "#ffffff" }} />
          <span style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: "#94a3b8", letterSpacing: 1 }}>
            {p.label.toUpperCase()}
          </span>
          <span style={{ fontFamily: FONT_DISPLAY, fontSize: 25, fontWeight: 700, color: p.accent ?? "#ffffff" }}>
            {p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export const ZoomBubbleOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const zb = shot.zoomBubble;
  if (!zb) return null;

  const start = zb.appearFrame ?? shot.startFrame + 8;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 12, stiffness: 185 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 285,
        left: "50%",
        transform: `translate(-50%, 0) scale(${pop})`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        zIndex: 24,
      }}
    >
      <div
        style={{
          width: 264,
          height: 264,
          borderRadius: 132,
          backgroundColor: "#d9f0ea",
          border: "8px solid #161322",
          boxShadow: "0 20px 55px rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <PropArt2D kind={zb.prop} size={184} badgeText={zb.badge} />
      </div>
      {zb.label && (
        <div
          style={{
            backgroundColor: "#161322",
            color: "#fde047",
            border: "2.5px solid #f43f5e",
            borderRadius: 999,
            padding: "9px 28px",
            fontFamily: FONT_MONO,
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: 1.5,
            whiteSpace: "nowrap",
            boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
          }}
        >
          {zb.label}
        </div>
      )}
    </div>
  );
};

export const SpeechBubbleOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const sb = shot.speechBubble;
  if (!sb) return null;

  const start = sb.appearFrame ?? shot.startFrame + 6;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 12, stiffness: 205 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 235,
        left: 90,
        right: 90,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: `scale(${pop})`,
        zIndex: 28,
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          border: "6px solid #161322",
          borderRadius: 34,
          padding: "22px 34px",
          fontFamily: FONT_DISPLAY,
          fontSize: 48,
          fontWeight: 700,
          color: "#161322",
          textAlign: "center",
          lineHeight: 1.12,
          boxShadow: "0 18px 44px rgba(0,0,0,0.45)",
        }}
      >
        {sb.text}
      </div>
      <svg width="56" height="34" viewBox="0 0 56 34" style={{ marginTop: -4 }}>
        <polygon points="10,0 46,0 28,32" fill="#ffffff" stroke="#161322" strokeWidth="6" strokeLinejoin="round" />
        <line x1="12" y1="2" x2="44" y2="2" stroke="#ffffff" strokeWidth="7" />
      </svg>
    </div>
  );
};

export const CornerTagBadge: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const ct = shot.cornerTag;
  if (!ct) return null;

  const start = ct.appearFrame ?? shot.startFrame + 4;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 14, stiffness: 175 } });
  const bg = ct.accent ?? "#e11d74";

  return (
    <div
      style={{
        position: "absolute",
        bottom: 448,
        left: 72,
        backgroundColor: bg,
        padding: "12px 24px",
        borderRadius: 12,
        border: "3px solid #161322",
        boxShadow: "0 14px 36px rgba(0,0,0,0.5)",
        transform: `translateX(${interpolate(pop, [0, 1], [-80, 0])}px)`,
        opacity: pop,
        zIndex: 29,
      }}
    >
      <div style={{ fontFamily: FONT_MONO, fontSize: 15, fontWeight: 800, color: "#fff1f2", letterSpacing: 1.5 }}>
        {ct.tag.toUpperCase()}
      </div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 28, fontWeight: 700, color: "#ffffff", marginTop: 2 }}>
        {ct.text}
      </div>
    </div>
  );
};

export const GhostPhoneOverlay: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const go = shot.ghostOverlay;
  if (!go) return null;

  const start = go.appearFrame ?? shot.startFrame + 16;
  if (frame < start) return null;
  const pop = spring({ frame: frame - start, fps, config: { damping: 14, stiffness: 140 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 520,
        left: "50%",
        width: 500,
        padding: "32px 26px",
        borderRadius: 38,
        backgroundColor: "rgba(18, 16, 30, 0.52)",
        border: "3px solid rgba(255,255,255,0.22)",
        backdropFilter: "blur(6px)",
        transform: `translate(-50%, 0) scale(${pop})`,
        opacity: interpolate(pop, [0, 1], [0, 0.94]),
        textAlign: "center",
        zIndex: 26,
      }}
    >
      <div style={{ fontFamily: FONT_MONO, fontSize: 20, letterSpacing: 4, color: "#cbd5e1", fontWeight: 800 }}>
        {go.appName.toUpperCase()}
      </div>
      <div style={{ fontFamily: FONT_DISPLAY, fontSize: 78, fontWeight: 700, color: "#ffffff", marginTop: 10 }}>
        {go.mainText}
      </div>
      <div style={{ fontFamily: FONT_UI, fontSize: 24, fontWeight: 700, color: go.accent ?? "#f472b6", marginTop: 6 }}>
        {go.subText}
      </div>
    </div>
  );
};

export const SplitCompareView: React.FC<{
  shot: StoryShot;
  cast: Record<string, CharacterDef>;
  frame: number;
}> = ({ shot, cast, frame }) => {
  const sp = shot.splitCompare;
  if (!sp) return null;

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", fontFamily: FONT_UI }}>
      {[sp.left, sp.right].map((side, idx) => {
        const cDef = cast[side.actor.castId] ?? Object.values(cast)[0];
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              backgroundColor: side.bg,
              borderRight: idx === 0 ? "5px solid #fde047" : "none",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "flex-end",
              padding: "280px 18px 340px 18px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div style={{ fontFamily: FONT_DISPLAY, fontSize: 50, fontWeight: 700, color: side.accent, textAlign: "center", lineHeight: 1.05, zIndex: 5 }}>
              {side.title}
            </div>
            {side.subtitle && (
              <div
                style={{
                  fontFamily: FONT_MONO,
                  fontSize: 21,
                  fontWeight: 800,
                  color: "#e2e8f0",
                  backgroundColor: "rgba(0,0,0,0.42)",
                  padding: "7px 20px",
                  borderRadius: 999,
                  marginTop: 14,
                  textAlign: "center",
                  zIndex: 5,
                }}
              >
                {side.subtitle}
              </div>
            )}
            {cDef && (
              <div style={{ marginTop: 22, marginBottom: -30 }}>
                <IllustratedActor
                  charDef={cDef}
                  pose={side.actor}
                  frame={frame}
                  shotStartFrame={shot.startFrame}
                  compact
                />
              </div>
            )}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 225,
          left: "50%",
          transform: "translateX(-50%)",
          backgroundColor: "#0d0b14",
          border: "3px solid #facc15",
          borderRadius: 999,
          padding: "10px 36px",
          fontFamily: FONT_MONO,
          fontSize: 26,
          fontWeight: 800,
          color: "#facc15",
          letterSpacing: 2,
          whiteSpace: "nowrap",
          boxShadow: "0 12px 32px rgba(0,0,0,0.7)",
          zIndex: 10,
        }}
      >
        {sp.topPrompt}
      </div>
    </div>
  );
};

export const ClimaxForkPills: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const cf = shot.climaxFork;
  if (!cf) return null;

  const start = cf.appearFrame ?? shot.startFrame + 8;
  const pop = spring({ frame: Math.max(0, frame - start), fps, config: { damping: 12, stiffness: 175 } });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 375,
        left: 74,
        right: 74,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        zIndex: 32,
        opacity: pop,
        transform: `scale(${pop})`,
      }}
    >
      {cf.shareHook && (
        <div
          style={{
            backgroundColor: "rgba(9, 13, 22, 0.9)",
            border: "2.5px solid #facc15",
            borderRadius: 999,
            padding: "8px 26px",
            fontFamily: FONT_MONO,
            fontSize: 20,
            fontWeight: 800,
            color: "#facc15",
            letterSpacing: 1.5,
            boxShadow: "0 10px 28px rgba(0,0,0,0.65)",
          }}
        >
          {cf.shareHook}
        </div>
      )}
      <div
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 18,
        }}
      >
        <div
          style={{
            flex: 1,
            backgroundColor: cf.leftChoice.bg,
            color: cf.leftChoice.textColor,
            padding: "22px 16px",
            borderRadius: 20,
            fontFamily: FONT_DISPLAY,
            fontSize: 32,
            fontWeight: 700,
            textAlign: "center",
            letterSpacing: 1,
            whiteSpace: "nowrap",
            boxShadow: "0 18px 40px rgba(0,0,0,0.55)",
          }}
        >
          {cf.leftChoice.label}
        </div>
        <div style={{ fontFamily: FONT_UI, fontSize: 30, fontWeight: 700, color: "#cbd5e1", fontStyle: "italic" }}>or</div>
        <div
          style={{
            flex: 1,
            backgroundColor: cf.rightChoice.bg,
            color: cf.rightChoice.textColor,
            padding: "22px 16px",
            borderRadius: 20,
            fontFamily: FONT_DISPLAY,
            fontSize: 32,
            fontWeight: 700,
            textAlign: "center",
            letterSpacing: 1,
            whiteSpace: "nowrap",
            boxShadow: "0 18px 40px rgba(0,0,0,0.55)",
          }}
        >
          {cf.rightChoice.label}
        </div>
      </div>
    </div>
  );
};

export const ViralCaptions2D: React.FC<{
  pages: CaptionPage[];
  frame: number;
  lightMode: boolean;
}> = ({ pages, frame, lightMode }) => {
  const { fps } = useVideoConfig();
  const page = pages.find((p) => frame >= p.startFrame && frame < p.endFrame);
  if (!page || page.words.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 245,
        left: 84,
        right: 84,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        columnGap: 22,
        rowGap: 6,
        zIndex: 40,
        pointerEvents: "none",
      }}
    >
      {page.words.map((w, idx) => {
        const isCurrent = frame >= w.startFrame && frame <= w.endFrame;
        const isPast = frame > w.endFrame;
        const wordPop = spring({
          frame: Math.max(0, frame - w.startFrame),
          fps,
          config: { damping: 12, stiffness: 260, mass: 0.55 },
        });
        const popScale = isCurrent ? interpolate(wordPop, [0, 1], [0.82, 1.09]) : 1;

        if (lightMode) {
          return (
            <span
              key={`${page.pageIndex}_${idx}`}
              style={{
                fontFamily: FONT_CAPTION,
                fontSize: 48,
                fontWeight: 900,
                color: isCurrent ? "#161322" : isPast ? "#52525b" : "#a1a1aa",
                transform: `scale(${popScale})`,
                display: "inline-block",
              }}
            >
              {w.text}
            </span>
          );
        }

        const color = isCurrent
          ? "#facc15"
          : w.isHighlight
          ? "#38bdf8"
          : "#ffffff";

        return (
          <span
            key={`${page.pageIndex}_${idx}`}
            style={{
              fontFamily: FONT_CAPTION,
              fontSize: 54,
              fontWeight: 900,
              letterSpacing: 0.4,
              color,
              WebkitTextStroke: "3.5px #090d16",
              paintOrder: "stroke fill",
              textShadow: "0 6px 16px rgba(0,0,0,0.92)",
              transform: `scale(${popScale})`,
              display: "inline-block",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
