import React from "react";
import { Easing, interpolate } from "remotion";
import { evolvePath } from "@remotion/paths";
import { FERN_FONTS } from "../fonts";
import { FernMood, FernSetKind, FernStoryInsert } from "../types";

const ROUTE_POINTS: Array<[number, number]> = [
  [190, 1180],
  [420, 960],
  [420, 740],
  [760, 540],
  [820, 430],
];

const getRouteTip = (prog: number): [number, number] => {
  const segLens = ROUTE_POINTS.slice(0, -1).map((p, i) => {
    const q = ROUTE_POINTS[i + 1];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  });
  const total = segLens.reduce((a, b) => a + b, 0) || 1;
  let target = Math.max(0, Math.min(1, prog)) * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const f = Math.min(1, Math.max(0, target / Math.max(1, segLens[i])));
      return [
        ROUTE_POINTS[i][0] + (ROUTE_POINTS[i + 1][0] - ROUTE_POINTS[i][0]) * f,
        ROUTE_POINTS[i][1] + (ROUTE_POINTS[i + 1][1] - ROUTE_POINTS[i][1]) * f,
      ];
    }
    target -= segLens[i];
  }
  return ROUTE_POINTS[ROUTE_POINTS.length - 1];
};

export const TacticalMapStage: React.FC<{
  set: FernSetKind;
  mood?: FernMood;
  insert?: FernStoryInsert | null;
  hudLeft?: string;
  hudRight?: string;
  relFrame: number;
  durFrames?: number;
  frame: number;
}> = ({ set, mood = "cold_cyan", insert, hudLeft, hudRight, relFrame, durFrames = 90, frame }) => {
  const accent = mood === "crimson_alert" ? "#ef4444" : mood === "amber_street" ? "#f59e0b" : "#38bdf8";
  const pathEndF = Math.max(24, Math.floor(durFrames * 0.7));
  const prog = interpolate(relFrame, [2, pathEndF], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const routeD = "M 190 1180 L 420 960 L 420 740 L 760 540 L 820 430";
  const ev = evolvePath(prog, routeD);
  const [tipX, tipY] = getRouteTip(prog);

  // Slowly sweeping camera vision cone rotation across whole beat
  const coneDeg = -20 + Math.sin(frame * 0.055) * 28;
  const blindFlash = 0.22 + 0.32 * Math.abs(Math.sin(frame * 0.14));
  const zoneLabel = (insert?.clueLabel || "").trim().toUpperCase();

  return (
    <div style={{ position: "absolute", inset: 0, backgroundColor: "#060b14", overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="mapVig" cx="50%" cy="46%" r="60%">
            <stop offset="0%" stopColor="rgba(56,189,248,0.09)" />
            <stop offset="100%" stopColor="rgba(4,6,11,0.92)" />
          </radialGradient>
        </defs>

        <rect width="1080" height="1920" fill="url(#mapVig)" />

        {/* Blueprint Coordinate Grid */}
        <g stroke="rgba(56,189,248,0.12)" strokeWidth="1.5">
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={`h_${i}`} x1="0" y1={140 + i * 110} x2="1080" y2={140 + i * 110} />
          ))}
          {Array.from({ length: 10 }).map((_, i) => (
            <line key={`v_${i}`} x1={60 + i * 108} y1="0" x2={60 + i * 108} y2="1920" />
          ))}
        </g>

        {/* Extruded 2.5D Isometric Architectural Blocks */}
        <g stroke="rgba(56,189,248,0.45)" strokeWidth="2.5" strokeLinejoin="round">
          {/* Block A */}
          <polygon points="120,1040 360,900 540,1005 300,1145" fill="#111a2c" />
          <polygon points="120,1040 300,1145 300,1270 120,1165" fill="#0b1220" />
          <polygon points="300,1145 540,1005 540,1130 300,1270" fill="#0d1626" />

          {/* Corridor / Sector B2 Hallway */}
          <polygon points="320,660 660,465 860,580 520,775" fill="#132036" />
          <polygon points="320,660 520,775 520,860 320,745" fill="#0c1526" />
          <polygon points="520,775 860,580 860,665 520,860" fill="#0e182b" />

          {/* Control Annex */}
          <polygon points="640,360 880,220 1000,290 760,430" fill="#16233b" />
          <polygon points="640,360 760,430 760,520 640,450" fill="#0e172a" />
        </g>

        {/* Flashing Hazard Zone */}
        <g>
          <polygon
            points="580,530 810,400 920,465 690,595"
            fill="#ef4444"
            opacity={blindFlash}
            stroke="#ef4444"
            strokeWidth="3.5"
            strokeDasharray="10 6"
          />
          {zoneLabel && (
            <text
              x="748"
              y="500"
              fill="#fecaca"
              fontSize="20"
              fontWeight="700"
              textAnchor="middle"
              fontFamily="IBM Plex Mono, monospace"
            >
              {zoneLabel.slice(0, 22)}
            </text>
          )}
        </g>

        {/* Sweeping CCTV Vision Cone */}
        <g transform={`translate(280, 690) rotate(${coneDeg})`}>
          <polygon points="0,0 260,-78 260,78" fill={accent} opacity={0.18} />
          <line x1="0" y1="0" x2="260" y2="-78" stroke={accent} strokeWidth="2" opacity={0.55} />
          <line x1="0" y1="0" x2="260" y2="78" stroke={accent} strokeWidth="2" opacity={0.55} />
          <circle cx="0" cy="0" r="10" fill={accent} />
        </g>

        {/* Animated Evolving Route & Live Moving Tracker Dot */}
        <path
          d={routeD}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={ev.strokeDasharray}
          strokeDashoffset={ev.strokeDashoffset}
        />
        <circle cx="190" cy="1180" r="13" fill="#38bdf8" stroke="#090b10" strokeWidth="4" />
        <g transform={`translate(${tipX.toFixed(1)}, ${tipY.toFixed(1)})`}>
          <circle cx="0" cy="0" r={16 + (frame % 20) * 0.9} fill="none" stroke="#ef4444" strokeWidth="3.5" opacity={0.78} />
          <circle cx="0" cy="0" r="11" fill="#ef4444" stroke="#ffffff" strokeWidth="2.5" />
        </g>
      </svg>

      {/* Coordinate & Target Callout Card */}
      <div
        style={{
          position: "absolute",
          top: 230,
          left: 84,
          backgroundColor: "rgba(9,13,22,0.9)",
          border: `1.5px solid ${accent}`,
          borderLeft: `6px solid ${accent}`,
          borderRadius: 8,
          padding: "16px 24px",
          boxShadow: "0 20px 44px rgba(0,0,0,0.7)",
        }}
      >
        <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 18, color: "#94a3b8", letterSpacing: "0.08em" }}>
          {(insert?.title || hudLeft || set.replace(/_/g, " ")).toUpperCase()}
        </div>
        {(insert?.clueLabel || hudRight) && (
          <div style={{ fontFamily: FERN_FONTS.display, fontSize: 44, fontWeight: 900, color: "#f8fafc", marginTop: 4 }}>
            {(insert?.clueLabel || hudRight || "").toUpperCase()}
          </div>
        )}
      </div>
    </div>
  );
};
