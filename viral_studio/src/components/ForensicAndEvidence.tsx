import React from "react";
import { Easing, Img, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../fonts";
import { StoryShot } from "../types/episode";

const INK = "#161322";
const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);

export const ForensicReplayView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.forensicReplay;
  const rel = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const progress = Math.min(1, rel / dur);

  // Micro broadcast zoom into the ambiguous hand/eye frame
  const zoom = interpolate(progress, [0, 1], [1.03, 1.15], {
    easing: Easing.inOut(Easing.ease),
    extrapolateRight: "clamp",
  });
  const blink = Math.floor(rel / 10) % 2 === 0 ? 1 : 0.3;
  const frameNum = 41 + Math.floor(rel * 0.25);

  const pin1 = data?.leftPin;
  const pin2 = data?.rightPin;
  const p1Pop = spring({ frame: Math.max(0, rel - 4), fps, config: { damping: 12, stiffness: 220 } });
  const p2Start = Math.max(12, Math.floor(dur * 0.42));
  const p2Pop = spring({ frame: Math.max(0, rel - p2Start), fps, config: { damping: 12, stiffness: 220 } });

  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: "#07050c", overflow: "hidden", fontFamily: FONT_UI }}>
      {shot.backdropImage && (
        <Img
          src={staticFile(shot.backdropImage)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${zoom})`,
            transformOrigin: "50% 44%",
            filter: "contrast(1.08) saturate(1.12)",
          }}
        />
      )}

      {/* Subtle broadcast CRT scanlines + vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 6px)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(7,5,12,0.72) 0%, rgba(7,5,12,0.05) 22%, rgba(7,5,12,0.08) 65%, rgba(7,5,12,0.88) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Camera viewfinder corner brackets inside 900x1400 safe zone */}
      <div
        style={{
          position: "absolute",
          top: 195,
          left: 88,
          right: 88,
          bottom: 390,
          border: "2px solid rgba(255,255,255,0.22)",
          borderRadius: 18,
          pointerEvents: "none",
        }}
      />

      {/* Top REPLAY telemetry bar */}
      <div
        style={{
          position: "absolute",
          top: 215,
          left: 112,
          right: 112,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 20,
        }}
      >
        <div
          style={{
            backgroundColor: "#dc2626",
            color: "#ffffff",
            padding: "8px 20px",
            borderRadius: 10,
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: 2,
            display: "flex",
            alignItems: "center",
            gap: 10,
            boxShadow: "0 10px 28px rgba(220,38,38,0.45)",
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#ffffff", opacity: blink }} />
          <span>{data?.speedTag ?? "0.25x REPLAY"}</span>
        </div>

        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            border: "2px solid rgba(255,255,255,0.2)",
            color: "#f8fafc",
            padding: "8px 18px",
            borderRadius: 10,
            fontFamily: FONT_MONO,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 1.5,
          }}
        >
          {data?.timerTag ?? `FRM 00${frameNum} · CAM A`}
        </div>
      </div>

      {/* Pin 1 (Left / Red forensic target reticle) */}
      {pin1 && rel >= 4 && (
        <div
          style={{
            position: "absolute",
            left: `${pin1.xPct}%`,
            top: `${pin1.yPct}%`,
            transform: `translate(-50%, -50%) scale(${p1Pop})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            zIndex: 24,
          }}
        >
          <div
            style={{
              backgroundColor: pin1.color ?? "#ef4444",
              color: "#ffffff",
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 800,
              padding: "8px 18px",
              borderRadius: 10,
              border: "3px solid #ffffff",
              boxShadow: "0 12px 30px rgba(0,0,0,0.6)",
              whiteSpace: "nowrap",
            }}
          >
            {pin1.label}
          </div>
          <div
            style={{
              width: 112,
              height: 112,
              borderRadius: 56,
              border: `5px solid ${pin1.color ?? "#ef4444"}`,
              boxShadow: `0 0 28px ${pin1.color ?? "#ef4444"}aa`,
              backgroundColor: "rgba(255,255,255,0.06)",
            }}
          />
        </div>
      )}

      {/* Pin 2 (Right / Cyan forensic target reticle) */}
      {pin2 && rel >= p2Start && (
        <div
          style={{
            position: "absolute",
            left: `${pin2.xPct}%`,
            top: `${pin2.yPct}%`,
            transform: `translate(-50%, -50%) scale(${p2Pop})`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            zIndex: 25,
          }}
        >
          <div
            style={{
              backgroundColor: pin2.color ?? "#38bdf8",
              color: "#090d16",
              fontFamily: FONT_MONO,
              fontSize: 22,
              fontWeight: 800,
              padding: "8px 18px",
              borderRadius: 10,
              border: "3px solid #ffffff",
              boxShadow: "0 12px 30px rgba(0,0,0,0.6)",
              whiteSpace: "nowrap",
            }}
          >
            {pin2.label}
          </div>
          <div
            style={{
              width: 118,
              height: 118,
              borderRadius: 59,
              border: `5px solid ${pin2.color ?? "#38bdf8"}`,
              boxShadow: `0 0 28px ${pin2.color ?? "#38bdf8"}aa`,
              backgroundColor: "rgba(255,255,255,0.06)",
            }}
          />
        </div>
      )}

      {/* Bottom scrub timeline */}
      <div
        style={{
          position: "absolute",
          bottom: 405,
          left: 112,
          right: 112,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          zIndex: 22,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 16, fontWeight: 700, color: "#cbd5e1" }}>
          <span>FRAME SCRUB</span>
          <span>ZOOM ×4</span>
        </div>
        <div style={{ width: "100%", height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
          <div
            style={{
              width: `${Math.round(progress * 100)}%`,
              height: "100%",
              backgroundColor: "#facc15",
            }}
          />
        </div>
      </div>
    </div>
  );
};

export const EvidenceBoardView: React.FC<{ shot: StoryShot; frame: number }> = ({ shot, frame }) => {
  const { fps } = useVideoConfig();
  const data = shot.evidenceBoard;
  if (!data) return null;

  const rel = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const popA = spring({ frame: rel, fps, config: { damping: 14, stiffness: 175 } });
  const popB = spring({ frame: Math.max(0, rel - 10), fps, config: { damping: 14, stiffness: 175 } });
  const stampStart = data.stampFrame ?? shot.startFrame + Math.floor(dur * 0.56);
  const showStamp = frame >= stampStart;
  const stampRel = Math.max(0, frame - stampStart);
  const stampPop = spring({ frame: stampRel, fps, config: { damping: 10, stiffness: 250 } });
  const jolt = showStamp && stampRel < 5 ? Math.sin(stampRel * 2.5) * 6 : 0;
  const stampCol = data.stampColor ?? "#dc2626";

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#F3EFE4",
        backgroundImage:
          "linear-gradient(rgba(22,19,34,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(22,19,34,0.05) 1px, transparent 1px)",
        backgroundSize: "48px 48px",
        fontFamily: FONT_UI,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "160px 80px 330px 80px",
        gap: 24,
        transform: `translateX(${jolt}px)`,
      }}
    >
      {/* Top dossier header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "3px solid #161322", paddingBottom: 14 }}>
        <span style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 800, letterSpacing: 2, color: INK }}>
          {data.eyebrow}
        </span>
        <span
          style={{
            backgroundColor: INK,
            color: "#facc15",
            fontFamily: FONT_MONO,
            fontSize: 18,
            fontWeight: 800,
            padding: "6px 14px",
            borderRadius: 8,
          }}
        >
          {data.headerRight ?? "TIMELINE CHECK"}
        </span>
      </div>

      {/* Row A */}
      {[
        { row: data.rowA, pop: popA },
        { row: data.rowB, pop: popB },
      ].map(({ row, pop }, idx) => (
        <div
          key={idx}
          style={{
            backgroundColor: "#ffffff",
            border: `4px solid ${INK}`,
            borderRadius: 24,
            padding: "26px 28px",
            boxShadow: `8px 10px 0px ${row.accent}33`,
            transform: `translateY(${interpolate(pop, [0, 1], [28, 0])}px)`,
            opacity: pop,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span
              style={{
                backgroundColor: row.accent,
                color: "#ffffff",
                fontFamily: FONT_MONO,
                fontSize: 20,
                fontWeight: 800,
                padding: "6px 16px",
                borderRadius: 8,
                letterSpacing: 1.5,
              }}
            >
              {row.tag}
            </span>
            <span style={{ fontFamily: FONT_MONO, fontSize: 18, fontWeight: 700, color: "#64748b" }}>
              EXHIBIT #{idx + 1}
            </span>
          </div>
          <div style={{ fontFamily: FONT_DISPLAY, fontSize: 44, fontWeight: 700, color: INK, lineHeight: 1.08 }}>
            “{row.quote}”
          </div>
          <div
            style={{
              marginTop: 4,
              backgroundColor: "#fef08a",
              borderLeft: `6px solid ${row.accent}`,
              padding: "8px 14px",
              fontFamily: FONT_MONO,
              fontSize: 21,
              fontWeight: 800,
              color: INK,
            }}
          >
            {row.proof}
          </div>
        </div>
      ))}

      {/* Slam Stamp */}
      {showStamp && (
        <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}>
          <div
            style={{
              border: `6px solid ${stampCol}`,
              backgroundColor: "#ffffff",
              color: stampCol,
              fontFamily: FONT_DISPLAY,
              fontSize: 54,
              fontWeight: 700,
              letterSpacing: 3,
              padding: "10px 36px",
              borderRadius: 14,
              boxShadow: "0 16px 36px rgba(220,38,38,0.22)",
              transform: `rotate(-4deg) scale(${interpolate(stampPop, [0, 1], [1.6, 1], { easing: EASE_OUT_EXPO })})`,
              opacity: stampPop,
            }}
          >
            {data.stampText}
          </div>
        </div>
      )}
    </div>
  );
};
