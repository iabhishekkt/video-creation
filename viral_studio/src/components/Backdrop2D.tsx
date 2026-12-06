import React from "react";
import { Img, OffthreadVideo, staticFile } from "remotion";
import { BackdropKind, MoodTone } from "../types/episode";

const INK = "#161322";

export const resolveBackdropPlate = (kind: BackdropKind, explicit?: string): string | null => {
  if (explicit) return explicit;
  if (kind === "bedroom") return "art_v3/bg_bedroom_night.jpg";
  if (kind === "doorway") return "art_v3/bg_doorway_tense.jpg";
  if (kind === "office" || kind === "kitchen") return "art_v3/bg_desk_night.jpg";
  return null;
};

export const Backdrop2D: React.FC<{
  kind: BackdropKind;
  backdropImage?: string;
  backdropVideo?: string;
  mood?: MoodTone;
  frame: number;
}> = ({ kind, backdropImage, backdropVideo, mood = "dark_moody", frame }) => {
  const pulse = 0.88 + 0.12 * Math.sin(frame * 0.14);
  const drift = Math.sin(frame * 0.03) * 14;
  const flashCrimson = mood === "tense_crimson" ? 0.24 + 0.16 * Math.abs(Math.sin(frame * 0.25)) : 0;

  const dustMotes = [
    { x: 640, y: 420, r: 3.5, spd: 0.9 },
    { x: 740, y: 510, r: 2.5, spd: 1.2 },
    { x: 590, y: 630, r: 4.0, spd: 0.7 },
    { x: 810, y: 460, r: 2.8, spd: 1.1 },
    { x: 520, y: 560, r: 3.0, spd: 0.8 },
  ];

  const plate = resolveBackdropPlate(kind, backdropImage);
  if ((backdropVideo || plate) && kind !== "void_glow") {
    const filterMap: Record<MoodTone, string> = {
      dark_moody: "brightness(0.90) contrast(1.06)",
      warm_morning: "brightness(0.96) contrast(1.05) sepia(0.16) saturate(1.12)",
      day_bright: "brightness(1.05) contrast(1.04)",
      tense_crimson: "brightness(0.84) contrast(1.12) saturate(1.14)",
      cream_editorial: "brightness(1.0)",
    };

    return (
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: "#090711" }}>
        {backdropVideo ? (
          <OffthreadVideo
            src={staticFile(backdropVideo)}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: filterMap[mood] ?? filterMap.dark_moody,
            }}
          />
        ) : (
          <Img
            src={staticFile(plate!)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              filter: filterMap[mood] ?? filterMap.dark_moody,
            }}
          />
        )}

        {/* Atmospheric mood tint + warm/crimson rim lighting */}
        {mood === "warm_morning" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(155deg, rgba(251,191,36,0.22) 0%, rgba(15,23,42,0.12) 55%, rgba(9,7,17,0.75) 100%)",
              pointerEvents: "none",
            }}
          />
        )}
        {flashCrimson > 0 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(circle at 50% 42%, rgba(225,29,72,${flashCrimson.toFixed(2)}) 0%, rgba(12,6,14,0.82) 78%)`,
              pointerEvents: "none",
            }}
          />
        )}

        {/* Vignette + bottom foreground readability gradient so captions pop effortlessly */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(180deg, rgba(8,6,14,0.58) 0%, rgba(8,6,14,0.06) 24%, rgba(8,6,14,0.12) 60%, rgba(8,6,14,0.88) 100%)",
            pointerEvents: "none",
          }}
        />

        {/* Floating light dust motes */}
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {dustMotes.map((d, i) => (
            <circle
              key={i}
              cx={d.x + Math.sin(frame * 0.04 * d.spd + i) * 22}
              cy={d.y + drift * d.spd}
              r={d.r}
              fill="#e0f2fe"
              opacity={0.34 * pulse}
            />
          ))}
        </svg>
      </div>
    );
  }

  const renderFallbackScene = () => {
    switch (kind) {
      case "bathroom":
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <rect width="1080" height="1920" fill="#162834" />
            <g opacity="0.22" stroke="#94a3b8" strokeWidth="2">
              {Array.from({ length: 14 }).map((_, i) => (
                <line key={`h${i}`} x1="0" y1={i * 140} x2="1080" y2={i * 140} />
              ))}
              {Array.from({ length: 9 }).map((_, i) => (
                <line key={`v${i}`} x1={i * 135} y1="0" x2={i * 135} y2="1920" />
              ))}
            </g>
            <rect x="275" y="340" width="530" height="470" rx="28" fill="#cbd5e1" stroke={INK} strokeWidth="9" />
            <rect x="302" y="366" width="476" height="418" rx="18" fill="#64748b" />
            <path d="M320,400 L430,366 L360,550 L302,510 Z" fill="#f8fafc" opacity="0.22" />
            <rect x="0" y="1390" width="1080" height="530" fill="#0f172a" />
            <rect x="250" y="1280" width="580" height="120" rx="16" fill="#e2e8f0" stroke={INK} strokeWidth="7" />
          </svg>
        );
      case "street":
      case "park":
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="skyStr" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={mood === "day_bright" ? "#0284c7" : "#111827"} />
                <stop offset="100%" stopColor={mood === "day_bright" ? "#bae6fd" : "#1e1b4b"} />
              </linearGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#skyStr)" />
            <circle cx="840" cy="360" r="68" fill={mood === "day_bright" ? "#fde047" : "#e2e8f0"} opacity="0.88" />
            <rect x="40" y="640" width="210" height="720" fill="#1e293b" stroke={INK} strokeWidth="6" />
            <rect x="280" y="510" width="240" height="850" fill="#0f172a" stroke={INK} strokeWidth="6" />
            <rect x="570" y="590" width="220" height="770" fill="#1e293b" stroke={INK} strokeWidth="6" />
            <rect x="830" y="480" width="230" height="880" fill="#0f172a" stroke={INK} strokeWidth="6" />
            <rect x="0" y="1360" width="1080" height="560" fill="#18181b" />
            <line x1="0" y1="1580" x2="1080" y2="1580" stroke="#facc15" strokeWidth="10" strokeDasharray="65 45" opacity="0.7" />
          </svg>
        );
      case "void_glow":
      default:
        return (
          <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
            <defs>
              <radialGradient id="voidBg" cx="50%" cy="46%" r="65%">
                <stop offset="0%" stopColor={mood === "tense_crimson" ? "#6b1132" : "#321a52"} />
                <stop offset="65%" stopColor="#120c1d" />
                <stop offset="100%" stopColor="#07050c" />
              </radialGradient>
            </defs>
            <rect width="1080" height="1920" fill="url(#voidBg)" />
            <circle cx="540" cy="860" r={390 * pulse} fill={mood === "tense_crimson" ? "#f43f5e" : "#8b5cf6"} opacity="0.16" />
          </svg>
        );
    }
  };

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {renderFallbackScene()}
      {flashCrimson > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: `rgba(225, 29, 72, ${flashCrimson.toFixed(2)})`,
            pointerEvents: "none",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 45%, rgba(0,0,0,0) 48%, rgba(5,4,10,0.68) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
