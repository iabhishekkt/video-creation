import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fonts";
import { ChartDataSpec } from "../types";

export const AnimatedChartCard: React.FC<{
  data?: ChartDataSpec | null;
  relFrame: number;
  durFrames: number;
  fallbackTitle?: string;
}> = ({ data, relFrame, durFrames, fallbackTitle }) => {
  const { fps } = useVideoConfig();
  const cardPop = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 200, mass: 0.7 },
  });

  const points =
    data?.points && data.points.length >= 2
      ? data.points
      : [
          { label: "START", value: 18 },
          { label: "STALL", value: 14 },
          { label: "TURN", value: 52 },
          { label: "PEAK", value: 94 },
        ];

  const chartW = 700;
  const chartH = 320;
  const padX = 56;
  const padY = 38;
  const minVal = Math.min(...points.map((p) => p.value), 0);
  const maxVal = Math.max(...points.map((p) => p.value), 100);
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((p, idx) => {
    const x = padX + (idx / Math.max(1, points.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - ((p.value - minVal) / span) * (chartH - padY * 2);
    return { ...p, x, y };
  });

  const pathD = coords.map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
  const totalLen = 1100;
  const drawT = interpolate(relFrame, [4, Math.min(durFrames - 6, 36)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const dashOffset = totalLen * (1 - drawT);

  const peakCoord = coords.reduce((best, cur) => (cur.value >= best.value ? cur : best), coords[0]);
  const ringT = interpolate(relFrame, [18, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#f3efe4",
        justifyContent: "center",
        alignItems: "center",
        padding: "180px 76px 390px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 840,
          backgroundColor: "#fbf8f1",
          borderRadius: 28,
          border: "2px solid rgba(15,23,42,0.12)",
          boxShadow: "0 26px 64px rgba(15,23,42,0.14)",
          padding: "36px 36px 32px",
          transform: `scale(${(0.92 + cardPop * 0.08).toFixed(4)})`,
          opacity: cardPop,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16 }}>
          <div>
            <div
              style={{
                fontFamily: FERN_FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "#64748b",
                textTransform: "uppercase",
              }}
            >
              {data?.subtitle || "TREND SNAPSHOT"}
            </div>
            <div
              style={{
                fontFamily: FERN_FONTS.display,
                fontSize: 52,
                fontWeight: 900,
                lineHeight: 1.02,
                color: "#0f172a",
                marginTop: 6,
                textTransform: "uppercase",
              }}
            >
              {data?.title || fallbackTitle || "THE TURNING POINT"}
            </div>
          </div>

          {data?.highlightRank && (
            <div
              style={{
                border: "3px solid #dc2626",
                color: "#dc2626",
                fontFamily: FERN_FONTS.display,
                fontSize: 38,
                fontWeight: 900,
                padding: "8px 18px",
                borderRadius: 16,
                transform: `rotate(-3deg) scale(${(0.7 + ringT * 0.3).toFixed(3)})`,
                opacity: 0.3 + ringT * 0.7,
                flexShrink: 0,
              }}
            >
              {data.highlightRank}
            </div>
          )}
        </div>

        <svg viewBox={`0 0 ${chartW} ${chartH}`} style={{ width: "100%", height: "auto", marginTop: 22 }}>
          {/* Horizontal editorial gridlines */}
          {[0.2, 0.5, 0.8].map((r, gi) => (
            <line
              key={gi}
              x1={padX - 18}
              x2={chartW - padX + 18}
              y1={padY + r * (chartH - padY * 2)}
              y2={padY + r * (chartH - padY * 2)}
              stroke="rgba(15,23,42,0.1)"
              strokeDasharray="6 6"
              strokeWidth="2"
            />
          ))}

          {/* Animated trend line */}
          <path
            d={pathD}
            fill="none"
            stroke="#0f172a"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={totalLen}
            strokeDashoffset={dashOffset}
          />

          {/* Data nodes */}
          {coords.map((c, ci) => (
            <g key={ci} opacity={drawT > ci / Math.max(1, coords.length) ? 1 : 0.25}>
              <circle cx={c.x} cy={c.y} r="9" fill="#fbf8f1" stroke="#0f172a" strokeWidth="5" />
              <text
                x={c.x}
                y={chartH - 8}
                textAnchor="middle"
                fill="#475569"
                fontSize="20"
                fontFamily={FERN_FONTS.mono}
                fontWeight="700"
              >
                {c.label}
              </text>
            </g>
          ))}

          {/* Hand-drawn red oval ring around peak */}
          <ellipse
            cx={peakCoord.x}
            cy={peakCoord.y}
            rx="34"
            ry="26"
            fill="none"
            stroke="#dc2626"
            strokeWidth="5"
            strokeDasharray="200"
            strokeDashoffset={200 * (1 - ringT)}
          />
        </svg>

        {data?.highlightLabel && (
          <div
            style={{
              marginTop: 8,
              textAlign: "right",
              fontFamily: FERN_FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              color: "#dc2626",
            }}
          >
            {data.highlightLabel}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
