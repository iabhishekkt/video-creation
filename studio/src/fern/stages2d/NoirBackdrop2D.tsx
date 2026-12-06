import React from "react";
import { Easing, interpolate } from "remotion";
import { noise2D } from "@remotion/noise";
import { FernCameraPreset, FernMood, FernSetKind } from "../types";

const MOOD_PALETTES: Record<
  FernMood,
  { skyTop: string; skyBot: string; key: string; rim: string; haze: string; fogAlpha: number }
> = {
  cold_cyan: { skyTop: "#060b14", skyBot: "#0f1c2e", key: "#38bdf8", rim: "#7dd3fc", haze: "#0ea5e9", fogAlpha: 0.24 },
  crimson_alert: { skyTop: "#10060a", skyBot: "#240a12", key: "#ef4444", rim: "#fca5a5", haze: "#dc2626", fogAlpha: 0.26 },
  amber_street: { skyTop: "#0e0a06", skyBot: "#1f160c", key: "#f59e0b", rim: "#fde68a", haze: "#d97706", fogAlpha: 0.24 },
  noir_void: { skyTop: "#05070c", skyBot: "#0e131e", key: "#94a3b8", rim: "#e2e8f0", haze: "#475569", fogAlpha: 0.2 },
};

export type NoirBackdrop2DProps = {
  set: FernSetKind;
  mood?: FernMood;
  cameraPreset?: FernCameraPreset;
  frame?: number;
  relFrame?: number;
  durFrames?: number;
  screenData?: { title: string; value: string; sub: string; accent?: string } | null;
  locationStates?: Record<string, boolean>;
};

export const NoirBackdrop2D: React.FC<NoirBackdrop2DProps> = ({
  set,
  mood = "cold_cyan",
  cameraPreset = "dolly_push",
  frame = 0,
  relFrame = 0,
  durFrames = 120,
  screenData,
  locationStates = {},
}) => {
  const pal = MOOD_PALETTES[mood] || MOOD_PALETTES.cold_cyan;
  const t = Math.min(1, Math.max(0, relFrame / Math.max(1, durFrames)));

  // Deterministic camera curves + handheld micro-drift
  const microX = noise2D("bg_x", frame * 0.025, 0.4) * 9;
  const microY = noise2D("bg_y", 0.4, frame * 0.025) * 6;
  let camScale = 1.04;
  let panX = 0;
  let panY = 0;

  if (cameraPreset === "dolly_push") {
    camScale = interpolate(t, [0, 1], [1.02, 1.12], { easing: Easing.out(Easing.quad) });
  } else if (cameraPreset === "pan_sweep") {
    camScale = 1.08;
    panX = interpolate(t, [0, 1], [-28, 28]);
  } else if (cameraPreset === "low_hero") {
    camScale = interpolate(t, [0, 1], [1.03, 1.1]);
    panY = interpolate(t, [0, 1], [14, -8]);
  } else if (cameraPreset === "over_shoulder") {
    camScale = interpolate(t, [0, 1], [1.06, 1.14]);
    panX = interpolate(t, [0, 1], [18, -10]);
  } else if (cameraPreset === "top_down_scan" || cameraPreset === "isometric_orbit") {
    camScale = interpolate(t, [0, 1], [1.0, 1.09]);
    panX = interpolate(t, [0, 1], [-14, 14]);
  }

  // Flicker deterministic noise for fluorescent lights
  const flickerVal = noise2D("tube", frame * 0.65, 1.2);
  const tubeOn = locationStates.lightsDim ? flickerVal > 0.25 : flickerVal > -0.58;
  const lampGlowOpacity = tubeOn ? (locationStates.lightsDim ? 0.45 : 0.92) : 0.22;

  // Headlight sweep wave for garage/alley/car
  const sweepProgress = ((frame % 150) / 150);
  const sweepX = interpolate(sweepProgress, [0, 1], [-360, 1440]);

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", backgroundColor: pal.skyTop }}>
      {/* LAYER 1: FAR SKY / BASE GRADIENT (0.25x Parallax) */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${(panX * 0.25 + microX * 0.35).toFixed(1)}px, ${(panY * 0.25 + microY * 0.35).toFixed(1)}px) scale(${(1 + (camScale - 1) * 0.35).toFixed(4)})`,
        }}
      >
        <defs>
          <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pal.skyTop} />
            <stop offset="58%" stopColor={pal.skyBot} />
            <stop offset="100%" stopColor="#04060b" />
          </linearGradient>
          <radialGradient id="spotHaze" cx="50%" cy="38%" r="58%">
            <stop offset="0%" stopColor={pal.haze} stopOpacity={pal.fogAlpha} />
            <stop offset="100%" stopColor={pal.skyTop} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#bgGrad)" />
        <rect width="1080" height="1920" fill="url(#spotHaze)" />

        {/* Architectural perspective grid lines on far wall */}
        <g stroke="rgba(148,163,184,0.06)" strokeWidth="2">
          <line x1="0" y1="420" x2="1080" y2="420" />
          <line x1="0" y1="780" x2="1080" y2="780" />
          <line x1="0" y1="1180" x2="1080" y2="1180" />
          <line x1="270" y1="0" x2="270" y2="1920" />
          <line x1="540" y1="0" x2="540" y2="1920" />
          <line x1="810" y1="0" x2="810" y2="1920" />
        </g>

        {/* Rooftop / Alley distant city skyline */}
        {(set === "rooftop_night" || set === "alley_street" || set === "car_interior_rain" || set === "city_block_map") && (
          <g fill="#080d17" stroke="rgba(148,163,184,0.12)" strokeWidth="2">
            <rect x="40" y="540" width="160" height="900" />
            <rect x="220" y="420" width="210" height="1020" />
            <rect x="450" y="610" width="170" height="830" />
            <rect x="640" y="380" width="200" height="1060" />
            <rect x="860" y="520" width="190" height="920" />
            {/* Blinking crimson tower beacon */}
            <circle cx="325" cy="405" r="7" fill="#ef4444" opacity={Math.floor(frame / 18) % 2 === 0 ? 0.9 : 0.25} />
            <circle cx="740" cy="365" r="8" fill={pal.key} opacity={0.75} />
          </g>
        )}
      </svg>

      {/* LAYER 2: MID ARCHITECTURE / FURNITURE / VEHICLES (0.65x Parallax) */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{
          position: "absolute",
          inset: 0,
          transform: `translate(${(panX * 0.65 + microX * 0.7).toFixed(1)}px, ${(panY * 0.65 + microY * 0.7).toFixed(1)}px) scale(${(1 + (camScale - 1) * 0.7).toFixed(4)})`,
        }}
      >
        {set === "subway_corridor" && (
          <g>
            {/* Receding concrete corridor walls & tiled ceiling */}
            <polygon points="0,0 1080,0 880,340 200,340" fill="#0c121e" stroke="#1e293b" strokeWidth="3" />
            <polygon points="0,0 200,340 200,1520 0,1920" fill="#101827" stroke="#090b10" strokeWidth="4" />
            <polygon points="1080,0 880,340 880,1520 1080,1920" fill="#0d1421" stroke="#090b10" strokeWidth="4" />
            <polygon points="200,1520 880,1520 1080,1920 0,1920" fill="#0a0f1a" stroke="#1e293b" strokeWidth="3" />
            {/* Security Gate B2 */}
            <rect x="290" y="420" width="500" height="1060" fill="#070a12" stroke="#1e293b" strokeWidth="6" />
            <rect
              x={locationStates.doorOpen ? 460 : 320}
              y="440"
              width="440"
              height="1040"
              fill="#111927"
              stroke="#090b10"
              strokeWidth="5"
            />
            <rect x="360" y="476" width="120" height="44" rx="4" fill="#1e293b" stroke="#090b10" strokeWidth="3" />
            <circle cx="384" cy="498" r="6" fill={locationStates.doorOpen ? "#22c55e" : "#ef4444"} />
            <rect x="400" y="492" width="64" height="12" rx="3" fill="#475569" />
            {/* Glowing ceiling light tubes */}
            {[110, 210, 290].map((cy, idx) => (
              <rect
                key={idx}
                x={220 + idx * 70}
                y={cy}
                width={640 - idx * 140}
                height={18 - idx * 3}
                rx="6"
                fill={pal.rim}
                opacity={lampGlowOpacity * (1 - idx * 0.16)}
              />
            ))}
            {/* Yellow floor caution band */}
            <polygon points="200,1520 265,1520 110,1920 10,1920" fill="#eab308" opacity={0.78} />
          </g>
        )}

        {set === "apartment_night" && (
          <g>
            <rect x="0" y="1380" width="1080" height="540" fill="#0c101a" />
            {/* Venetian blind window frame */}
            <rect x="80" y="250" width="540" height="820" rx="6" fill={pal.key} opacity={locationStates.lightsDim ? 0.35 : 0.72} stroke="#090b10" strokeWidth="6" />
            {Array.from({ length: 14 }).map((_, i) => (
              <rect key={i} x="76" y={270 + i * 56} width="548" height="22" fill="#0b101b" />
            ))}
            {/* Desk & glowing laptop */}
            <rect x="110" y="1240" width="520" height="190" rx="6" fill="#1b2232" stroke="#090b10" strokeWidth="5" />
            <polygon points="250,1240 430,1240 412,1105 232,1105" fill="#cbd5e1" stroke="#090b10" strokeWidth="4" />
            <polygon points="262,1228 420,1228 404,1116 246,1116" fill={pal.rim} opacity={0.85} />
            {/* Warm nightstand lamp */}
            <polygon points="780,1040 940,1040 970,1150 750,1150" fill="#fef08a" opacity={0.85} stroke="#090b10" strokeWidth="4" />
            <rect x="852" y="1150" width="16" height="120" fill="#475569" stroke="#090b10" strokeWidth="4" />
          </g>
        )}

        {set === "office_control" && (
          <g>
            {/* Elevated Wall Ambient Monitor Array (strictly driven by beat screenData if present; zero hardcoded text) */}
            <rect x="96" y="232" width="888" height="396" rx="14" fill="#080c15" stroke={pal.key} strokeWidth="5" />
            <rect x="116" y="252" width="848" height="354" rx="8" fill="#0c1322" />
            {screenData?.title && (
              <text x="152" y="306" fill={pal.rim} fontSize="24" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {screenData.title}
              </text>
            )}
            {screenData?.value && (
              <text x="152" y="400" fill="#f8fafc" fontSize="76" fontWeight="900" fontFamily="Barlow Condensed, sans-serif">
                {screenData.value}
              </text>
            )}
            {screenData?.sub && (
              <text x="152" y="446" fill={screenData.accent || pal.key} fontSize="22" fontWeight="700" fontFamily="IBM Plex Mono, monospace">
                {screenData.sub}
              </text>
            )}
            {/* Animated Ambient Signal Equalizer Bars */}
            {Array.from({ length: 18 }).map((_, i) => {
              const barH = (screenData ? 34 : 52) + Math.abs(Math.sin(frame * 0.14 + i * 0.7)) * (screenData ? 84 : 165);
              return (
                <rect
                  key={i}
                  x={152 + i * 43}
                  y={580 - barH}
                  width="26"
                  height={barH}
                  rx="3"
                  fill={screenData?.accent || pal.key}
                  opacity={screenData ? 0.85 : 0.42}
                />
              );
            })}
            {/* Foreground Console Desk Silhouette */}
            <rect x="40" y="1310" width="1000" height="610" rx="10" fill="#101624" stroke="#090b10" strokeWidth="5" />
            <rect x="120" y="1140" width="280" height="170" rx="8" fill="#172033" stroke="#090b10" strokeWidth="4" />
          </g>
        )}

        {set === "parking_garage" && (
          <g>
            {/* Sublevel Concrete Pillars with Yellow Hazard Stripes */}
            <rect x="85" y="140" width="128" height="1450" fill="#18202c" stroke="#090b10" strokeWidth="5" />
            <rect x="83" y="880" width="132" height="130" fill="#eab308" stroke="#090b10" strokeWidth="4" />
            <rect x="870" y="140" width="128" height="1450" fill="#131924" stroke="#090b10" strokeWidth="5" />
            <rect x="868" y="880" width="132" height="130" fill="#eab308" stroke="#090b10" strokeWidth="4" />
            {/* Ceiling fluorescent tube cages */}
            <rect x="260" y="170" width="560" height="24" rx="6" fill="#0f172a" stroke="#090b10" strokeWidth="4" />
            <rect x="285" y="176" width="510" height="12" rx="4" fill={pal.rim} opacity={lampGlowOpacity} />
            {/* Parked Dark Sedan + Glowing Open Trunk Silhouette */}
            <g transform="translate(390, 990)">
              <path d="M 40 240 L 120 95 L 460 95 L 550 235 L 570 385 L 20 385 Z" fill="#111622" stroke="#090b10" strokeWidth="6" />
              {/* Open trunk lid angled up */}
              <polygon points="80,180 280,16 320,38 118,195" fill="#1b2436" stroke="#090b10" strokeWidth="5" />
              {/* Amber / Crimson Open Trunk Glow */}
              <ellipse cx="195" cy="215" rx="110" ry="52" fill="#f59e0b" opacity={0.78} />
              {/* Glowing Tail Lights */}
              <rect x="34" y="255" width="76" height="26" rx="6" fill="#ef4444" />
              <rect x="470" y="255" width="76" height="26" rx="6" fill="#ef4444" />
            </g>
            {/* Yellow floor parking lines */}
            <polygon points="220,1480 270,1480 120,1920 40,1920" fill="#ca8a04" opacity={0.78} />
          </g>
        )}

        {(set === "evidence_room" || set === "interrogation_dossier") && (
          <g>
            {/* Hanging overhead lamp cone */}
            <line x1="540" y1="0" x2="540" y2="300" stroke="#1e293b" strokeWidth="8" />
            <polygon points="445,300 635,300 675,372 405,372" fill="#273142" stroke="#090b10" strokeWidth="5" />
            <polygon points="405,372 675,372 980,1420 100,1420" fill={pal.rim} opacity={0.14} />
            {/* Steel Interrogation / Case Table */}
            <rect x="110" y="1310" width="860" height="58" rx="6" fill="#232c3d" stroke="#090b10" strokeWidth="5" />
            <rect x="260" y="1265" width="210" height="45" rx="3" fill="#d97706" stroke="#090b10" strokeWidth="4" />
            <rect x="520" y="1282" width="160" height="28" rx="3" fill="#e2e8f0" stroke="#090b10" strokeWidth="4" />
          </g>
        )}

        {(set === "alley_street" || set === "car_interior_rain" || set === "rooftop_night") && (
          <g>
            {/* Streetlamp or Roof Parapet */}
            {set === "alley_street" && (
              <g>
                <rect x="860" y="260" width="28" height="1340" fill="#141a24" stroke="#090b10" strokeWidth="4" />
                <ellipse cx="780" cy="310" rx="62" ry="26" fill={pal.rim} opacity={0.9} />
                <polygon points="730,320 830,320 1020,1520 520,1520" fill={pal.key} opacity={0.11} />
              </g>
            )}
            {set === "car_interior_rain" && (
              <g>
                <path d="M 0 1320 Q 540 1240 1080 1320 L 1080 1920 L 0 1920 Z" fill="#090d16" stroke="#04060b" strokeWidth="6" />
                <rect x="190" y="1355" width="320" height="110" rx="16" fill="#0f172a" stroke={pal.key} strokeWidth="4" />
              </g>
            )}
            {set === "rooftop_night" && (
              <rect x="0" y="1380" width="1080" height="540" fill="#0f1521" stroke="#090b10" strokeWidth="5" />
            )}
          </g>
        )}

        {(set === "city_block_map" || set === "isometric_cutaway") && (
          <g opacity={0.65}>
            <g stroke={pal.key} strokeWidth="2.5" fill="rgba(15,23,42,0.75)">
              <polygon points="180,620 420,480 660,620 420,760" />
              <polygon points="180,620 420,760 420,960 180,820" />
              <polygon points="420,760 660,620 660,820 420,960" />
              <polygon points="560,780 780,650 960,760 740,890" />
            </g>
          </g>
        )}
      </svg>

      {/* LAYER 3: ANIMATED ATMOSPHERICS (Rain, Headlight Sweeps, Dust Motes) */}
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        {/* Falling Diagonal Rain Streaks for Exterior / Car */}
        {(set === "alley_street" || set === "car_interior_rain" || set === "rooftop_night" || locationStates.rainActive) && (
          <g stroke="rgba(186,230,253,0.34)" strokeWidth="2.4" strokeLinecap="round">
            {Array.from({ length: 34 }).map((_, i) => {
              const rx = ((i * 173 + frame * 11) % 1240) - 80;
              const ry = ((i * 251 + frame * 36) % 2100) - 100;
              return <line key={i} x1={rx} y1={ry} x2={rx - 18} y2={ry + 68} />;
            })}
          </g>
        )}

        {/* Passing Headlight Sweep for Garage / Alley */}
        {(set === "parking_garage" || set === "alley_street" || set === "car_interior_rain") && (
          <polygon
            points={`${sweepX},0 ${sweepX + 260},0 ${sweepX + 440},1920 ${sweepX + 180},1920`}
            fill={pal.rim}
            opacity={0.06}
          />
        )}

        {/* Floating Noir Dust Motes */}
        <g fill={pal.rim}>
          {Array.from({ length: 18 }).map((_, i) => {
            const dx = (i * 197 + Math.sin(frame * 0.02 + i) * 32) % 1080;
            const dy = (i * 271 - frame * 1.4 + 2400) % 1920;
            return <circle key={i} cx={dx} cy={dy} r={(i % 3) + 2} opacity={0.28 + (i % 3) * 0.14} />;
          })}
        </g>
      </svg>

      {/* LAYER 4: FOREGROUND PARALLAX FRAMING & ATMOSPHERIC VIGNETTE */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 42%, transparent 38%, rgba(4,6,11,0.74) 100%), linear-gradient(180deg, rgba(4,6,11,0.52) 0%, transparent 18%, transparent 72%, rgba(4,6,11,0.84) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
};
