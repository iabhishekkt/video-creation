import React from 'react';
import { useCurrentFrame } from 'remotion';

// ============================================================================
// 1. FULL ARCHITECTURAL BEDROOM ENVIRONMENT (Day / Night / Cyberpunk)
// ============================================================================
export interface BedroomProps {
  variant?: 'cyber_neon' | 'cozy_night';
  clockTime?: string;
  lampOn?: boolean;
}

export const ArchitecturalBedroom: React.FC<BedroomProps> = ({
  variant = 'cyber_neon',
  clockTime = '09:00',
  lampOn = true,
}) => {
  const frame = useCurrentFrame();
  const lampFlicker = Math.sin(frame * 0.1) * 0.03 + 0.97;
  const starTwinkle = Math.sin(frame * 0.15) * 0.2 + 0.8;

  const isNeon = variant === 'cyber_neon';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1340,
        overflow: 'hidden',
        backgroundColor: '#121622',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 1080 1340" width="100%" height="100%">
        <defs>
          {/* Wall Paint Gradient */}
          <linearGradient id="backWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B2234" />
            <stop offset="60%" stopColor="#151A28" />
            <stop offset="100%" stopColor="#0E121C" />
          </linearGradient>

          {/* Wooden Floor Planks Gradient */}
          <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1A202C" />
            <stop offset="40%" stopColor="#141824" />
            <stop offset="100%" stopColor="#0A0D14" />
          </linearGradient>

          {/* Night Sky Outside Window */}
          <linearGradient id="nightSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#060A18" />
            <stop offset="65%" stopColor="#101832" />
            <stop offset="100%" stopColor="#1E2A4A" />
          </linearGradient>

          {/* Bed Duvet Gradient */}
          <linearGradient id="bedDuvetGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isNeon ? '#312E81' : '#1E3A5F'} />
            <stop offset="100%" stopColor={isNeon ? '#1E1B4B' : '#0F2338'} />
          </linearGradient>

          {/* Volumetric Lamp Cone */}
          <linearGradient id="lampConeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(254, 240, 138, 0.45)" />
            <stop offset="50%" stopColor="rgba(251, 191, 36, 0.15)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>

          {/* Neon Window Spill */}
          <radialGradient id="windowNeonGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor={isNeon ? 'rgba(236, 72, 153, 0.35)' : 'rgba(96, 165, 250, 0.25)'} />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
        </defs>

        {/* ============================================================== */}
        {/* 1. BACK WALL & PERSPECTIVE ROOM ARCHITECTURE                   */}
        {/* ============================================================== */}
        {/* Back Wall */}
        <rect x="0" y="0" width="1080" height="980" fill="url(#backWallGrad)" />

        {/* Wallpaper Vertical Accent Pinstripes */}
        {Array.from({ length: 18 }).map((_, i) => (
          <line
            key={`stripe-${i}`}
            x1={i * 60 + 30}
            y1="0"
            x2={i * 60 + 30}
            y2="980"
            stroke="rgba(255, 255, 255, 0.03)"
            strokeWidth="2"
          />
        ))}

        {/* Crown Ceiling Moulding */}
        <rect x="0" y="0" width="1080" height="22" fill="#252D42" />
        <line x1="0" y1="22" x2="1080" y2="22" stroke="#0E121C" strokeWidth="3" />

        {/* Left Perspective Wall (Angled Corner Line) */}
        <path d="M 0 0 L 160 180 L 160 980 L 0 980 Z" fill="rgba(0, 0, 0, 0.25)" />
        <line x1="160" y1="180" x2="160" y2="980" stroke="rgba(255, 255, 255, 0.08)" strokeWidth="2" />

        {/* ============================================================== */}
        {/* 2. FLOOR & BASEBOARD MOULDING                                  */}
        {/* ============================================================== */}
        {/* Baseboard */}
        <rect x="0" y="960" width="1080" height="30" fill="#0B0E17" />
        <line x1="0" y1="960" x2="1080" y2="960" stroke="#252D42" strokeWidth="3" />
        <line x1="0" y1="990" x2="1080" y2="990" stroke="#000000" strokeWidth="3" />

        {/* Perspective Wooden Floor */}
        <rect x="0" y="990" width="1080" height="350" fill="url(#floorGrad)" />

        {/* Wooden Floor Perspective Planks */}
        {[-200, 100, 360, 600, 840, 1100, 1340].map((px, i) => (
          <line
            key={`plank-${i}`}
            x1={540 + (px - 540) * 0.4}
            y1="990"
            x2={px}
            y2="1340"
            stroke="rgba(255, 255, 255, 0.05)"
            strokeWidth="3"
          />
        ))}

        {/* Large Geometric Area Rug */}
        <ellipse cx="540" cy="1160" rx="440" ry="120" fill="#182030" stroke="#2A364F" strokeWidth="4" />
        <ellipse cx="540" cy="1160" rx="390" ry="100" fill="#131926" stroke="rgba(236, 72, 153, 0.25)" strokeWidth="3" />

        {/* ============================================================== */}
        {/* 3. THE CITY WINDOW (Right Wall: Night Sky, Moon, Buildings)    */}
        {/* ============================================================== */}
        <g transform="translate(710, 140)">
          {/* Outer Window Frame */}
          <rect x="0" y="0" width="310" height="480" rx="16" fill="#0B0E18" stroke="#2D3748" strokeWidth="8" />
          {/* Glass Area */}
          <rect x="14" y="14" width="282" height="452" rx="8" fill="url(#nightSkyGrad)" />

          {/* Twinkling Stars Outside */}
          {[
            { cx: 40, cy: 50, r: 2.5 },
            { cx: 130, cy: 35, r: 1.8 },
            { cx: 210, cy: 70, r: 2.2 },
            { cx: 80, cy: 110, r: 1.5 },
            { cx: 250, cy: 120, r: 2.0 },
          ].map((st, idx) => (
            <circle
              key={idx}
              cx={st.cx}
              cy={st.cy}
              r={st.r}
              fill="#FFFFFF"
              opacity={starTwinkle * (0.6 + idx * 0.08)}
            />
          ))}

          {/* Glowing Full Moon */}
          <circle cx="220" cy="80" r="32" fill="#F8FAFC" opacity="0.95" />
          <circle cx="220" cy="80" r="42" fill="none" stroke="rgba(248, 250, 252, 0.2)" strokeWidth="6" />

          {/* Distant City Skyline Silhouettes */}
          <path
            d="M 14 380 L 45 380 L 45 320 L 80 320 L 80 350 L 115 350 L 115 290 L 155 290 L 155 340 L 195 340 L 195 305 L 235 305 L 235 360 L 296 360 L 296 466 L 14 466 Z"
            fill="#080C16"
          />
          {/* Midground Skyline */}
          <path
            d="M 14 410 L 65 410 L 65 355 L 105 355 L 105 390 L 140 390 L 140 335 L 175 335 L 175 380 L 220 380 L 220 345 L 270 345 L 296 345 L 296 466 L 14 466 Z"
            fill="#0D1322"
          />

          {/* Tiny Lit Yellow Windows in Skyline */}
          {[
            [50, 335], [58, 335], [125, 310], [135, 310], [145, 310],
            [165, 355], [175, 355], [205, 320], [215, 320], [245, 360]
          ].map(([wx, wy], idx) => (
            <rect key={idx} x={wx} y={wy} width="4" height="6" fill="#FDE047" opacity="0.75" />
          ))}

          {/* Window Glass Cross Mullions */}
          <line x1="155" y1="14" x2="155" y2="466" stroke="#1E2638" strokeWidth="8" />
          <line x1="14" y1="240" x2="296" y2="240" stroke="#1E2638" strokeWidth="8" />

          {/* Window Blinds Slats Overlay */}
          {Array.from({ length: 11 }).map((_, i) => (
            <line
              key={`blind-${i}`}
              x1="18"
              y1={i * 40 + 26}
              x2="292"
              y2={i * 40 + 26}
              stroke={isNeon ? '#EC4899' : 'rgba(148, 163, 184, 0.45)'}
              strokeWidth="5"
              opacity={isNeon ? 0.8 : 0.55}
            />
          ))}

          {/* Window Sill */}
          <rect x="-12" y="476" width="334" height="22" rx="4" fill="#1A2234" stroke="#2D3748" strokeWidth="2" />
        </g>

        {/* Ambient Room Glow Spill from Window */}
        <ellipse cx="865" cy="480" rx="380" ry="420" fill="url(#windowNeonGlow)" />

        {/* ============================================================== */}
        {/* 4. THE COZY BED (Left Background)                              */}
        {/* ============================================================== */}
        <g transform="translate(30, 680)">
          {/* Wooden Headboard */}
          <rect x="0" y="0" width="310" height="280" rx="16" fill="#1E293B" stroke="#0F172A" strokeWidth="6" />
          <rect x="16" y="16" width="278" height="120" rx="8" fill="#151E2E" />

          {/* White Fluffy Pillows */}
          <g transform="translate(25, 105)">
            {/* Left Pillow */}
            <rect x="0" y="0" width="115" height="70" rx="16" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="4" />
            <path d="M 20 35 Q 57 45 95 35" stroke="#CBD5E1" strokeWidth="3" fill="none" />
            {/* Right Pillow */}
            <rect x="135" y="0" width="115" height="70" rx="16" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="4" />
            <path d="M 155 35 Q 192 45 230 35" stroke="#CBD5E1" strokeWidth="3" fill="none" />
          </g>

          {/* Bed Base & Mattress */}
          <rect x="10" y="170" width="320" height="130" rx="12" fill="#0F172A" />

          {/* Thick Folded Duvet / Blanket */}
          <rect x="10" y="160" width="320" height="140" rx="16" fill="url(#bedDuvetGrad)" stroke="#1E1B4B" strokeWidth="5" />
          {/* Duvet Top Fold Layer */}
          <path
            d="M 10 160 Q 170 190 330 160 L 330 210 Q 170 240 10 210 Z"
            fill={isNeon ? '#4338CA' : '#2563EB'}
            stroke="#1E1B4B"
            strokeWidth="4"
          />
        </g>

        {/* ============================================================== */}
        {/* 5. BEDSIDE NIGHTSTAND & GLOWING WARM LAMP (Right Wall)         */}
        {/* ============================================================== */}
        <g transform="translate(790, 690)">
          {/* Volumetric Lamp Light Cone downward onto table & floor */}
          {lampOn && (
            <polygon
              points="65,40 -60,340 190,340"
              fill="url(#lampConeGrad)"
              opacity={lampFlicker}
            />
          )}

          {/* Nightstand Table */}
          <rect x="10" y="130" width="130" height="180" rx="12" fill="#1C2436" stroke="#0F172A" strokeWidth="5" />
          {/* Drawer 1 */}
          <rect x="20" y="145" width="110" height="65" rx="6" fill="#151C2C" stroke="#252F46" strokeWidth="2" />
          <rect x="65" y="172" width="20" height="6" rx="3" fill="#FBBF24" />
          {/* Drawer 2 */}
          <rect x="20" y="225" width="110" height="70" rx="6" fill="#151C2C" stroke="#252F46" strokeWidth="2" />
          <rect x="65" y="255" width="20" height="6" rx="3" fill="#FBBF24" />

          {/* Modern Lamp on Top of Nightstand */}
          {/* Lamp Base */}
          <ellipse cx="75" cy="128" rx="26" ry="8" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          {/* Lamp Stand Rod */}
          <line x1="75" y1="128" x2="75" y2="45" stroke="#FBBF24" strokeWidth="6" strokeLinecap="round" />
          {/* Lamp Shade (Conical) */}
          <polygon points="45,45 105,45 115,10 35,10" fill={lampOn ? '#FEF08A' : '#64748B'} stroke={lampOn ? '#F59E0B' : '#475569'} strokeWidth="3" />
          <ellipse cx="75" cy="45" rx="30" ry="9" fill={lampOn ? '#FDE047' : '#475569'} />

          {/* Small Digital Clock on Nightstand (Dynamic Clock Time) */}
          <rect x="18" y="96" width="48" height="28" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="2" />
          <text x="42" y="115" fill="#22C55E" fontSize="10" fontWeight="bold" fontFamily="monospace" textAnchor="middle">
            {clockTime}
          </text>
        </g>

        {/* ============================================================== */}
        {/* 6. WALL SHELF WITH BOOKS & TRAILING PLANT (Left Wall)          */}
        {/* ============================================================== */}
        <g transform="translate(60, 220)">
          {/* Floating Wood Shelf */}
          <rect x="0" y="0" width="310" height="18" rx="4" fill="#3E2723" stroke="#1A110F" strokeWidth="3" />
          {/* Wall brackets */}
          <polygon points="30,18 45,18 30,48" fill="#1A110F" />
          <polygon points="265,18 280,18 265,48" fill="#1A110F" />

          {/* Books on Shelf */}
          {/* Book 1 (Blue) */}
          <rect x="35" y="-60" width="18" height="60" rx="3" fill="#2563EB" stroke="#1D4ED8" strokeWidth="2" />
          {/* Book 2 (Red) */}
          <rect x="55" y="-55" width="16" height="55" rx="3" fill="#DC2626" stroke="#B91C1C" strokeWidth="2" />
          {/* Book 3 (Emerald leaning) */}
          <g transform="translate(74, 0) rotate(14 0 0)">
            <rect x="0" y="-52" width="16" height="52" rx="3" fill="#059669" stroke="#047857" strokeWidth="2" />
          </g>

          {/* Potted Trailing Ivy Plant */}
          <g transform="translate(210, -32)">
            {/* Terracotta Pot */}
            <polygon points="10,32 35,32 40,0 5,0" fill="#EA580C" stroke="#9A3412" strokeWidth="2" />
            {/* Green Leaves Bunch */}
            <circle cx="22" cy="-6" r="14" fill="#16A34A" />
            <circle cx="12" cy="-2" r="10" fill="#22C55E" />
            <circle cx="32" cy="-2" r="10" fill="#15803D" />
            {/* Trailing Leaves Draping Down Shelf */}
            <path d="M 12 18 Q 8 38 14 55 Q 18 70 12 85" fill="none" stroke="#22C55E" strokeWidth="3" strokeLinecap="round" />
            <circle cx="14" cy="38" r="4" fill="#16A34A" />
            <circle cx="10" cy="55" r="4.5" fill="#22C55E" />
            <circle cx="16" cy="72" r="3.5" fill="#15803D" />
            <circle cx="12" cy="85" r="4" fill="#22C55E" />
          </g>
        </g>

        {/* ============================================================== */}
        {/* 7. FRAMED MODERN ART POSTER (Center-Top Wall)                  */}
        {/* ============================================================== */}
        <g transform="translate(425, 150)">
          {/* Sleek Black Frame */}
          <rect x="0" y="0" width="230" height="290" rx="8" fill="#0F172A" stroke="#334155" strokeWidth="6" />
          {/* Poster Inner Mat */}
          <rect x="14" y="14" width="202" height="262" fill="#1E293B" />
          {/* Retro Neon Sun Graphic */}
          <circle cx="115" cy="115" r="48" fill="#F59E0B" opacity="0.9" />
          {/* Mountain Silhouettes */}
          <polygon points="30,230 115,135 200,230" fill="#3B82F6" opacity="0.85" />
          <polygon points="95,230 150,165 210,230" fill="#1D4ED8" opacity="0.9" />
          {/* Horizon Lines */}
          <line x1="20" y1="230" x2="210" y2="230" stroke="#EC4899" strokeWidth="3" />
          <line x1="30" y1="240" x2="200" y2="240" stroke="#EC4899" strokeWidth="2" opacity="0.7" />
          <line x1="45" y1="248" x2="185" y2="248" stroke="#EC4899" strokeWidth="1.5" opacity="0.4" />
        </g>
      </svg>
    </div>
  );
};

// ============================================================================
// 2. APARTMENT HALLWAY & DOORWAY ENVIRONMENT (Sam's Knock)
// ============================================================================
export interface HallwayProps {
  roomNumber?: string;
}

export const ArchitecturalHallway: React.FC<HallwayProps> = ({
  roomNumber = '402',
}) => {
  const frame = useCurrentFrame();
  const lightBreathe = Math.sin(frame * 0.1) * 0.05 + 0.95;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1340,
        overflow: 'hidden',
        backgroundColor: '#111827',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 1080 1340" width="100%" height="100%">
        <defs>
          <linearGradient id="hallwayWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1F2937" />
            <stop offset="60%" stopColor="#111827" />
            <stop offset="100%" stopColor="#0B0F19" />
          </linearGradient>

          <radialGradient id="porchLightGlow" cx="50%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="35%" stopColor="#F59E0B" />
            <stop offset="70%" stopColor="#B45309" />
            <stop offset="100%" stopColor="#451A03" />
          </radialGradient>

          <linearGradient id="sconceConeDown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(251, 191, 36, 0.45)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>

          <linearGradient id="carpetRunnerGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7F1D1D" />
            <stop offset="100%" stopColor="#450A0A" />
          </linearGradient>
        </defs>

        {/* Back Hallway Wall */}
        <rect x="0" y="0" width="1080" height="980" fill="url(#hallwayWallGrad)" />

        {/* Left & Right One-Point Perspective Hallway Walls */}
        <polygon points="0,0 200,140 200,980 0,980" fill="rgba(0,0,0,0.35)" />
        <line x1="200" y1="140" x2="200" y2="980" stroke="#374151" strokeWidth="2" />

        <polygon points="1080,0 880,140 880,980 1080,980" fill="rgba(0,0,0,0.35)" />
        <line x1="880" y1="140" x2="880" y2="980" stroke="#374151" strokeWidth="2" />

        {/* Baseboard Mouldings */}
        <rect x="0" y="960" width="1080" height="28" fill="#030712" />
        <line x1="0" y1="960" x2="1080" y2="960" stroke="#374151" strokeWidth="3" />

        {/* Hallway Floor */}
        <rect x="0" y="988" width="1080" height="352" fill="#0F172A" />

        {/* Red Carpet Runner Perspective */}
        <polygon points="360,988 720,988 880,1340 200,1340" fill="url(#carpetRunnerGrad)" stroke="#F59E0B" strokeWidth="4" />
        {/* Carpet Border Lines */}
        <line x1="380" y1="988" x2="230" y2="1340" stroke="#FDE68A" strokeWidth="2" opacity="0.6" />
        <line x1="700" y1="988" x2="850" y2="1340" stroke="#FDE68A" strokeWidth="2" opacity="0.6" />

        {/* Left & Right Wall Sconce Lamps with Volumetric Light Cones */}
        {/* Left Sconce */}
        <g transform="translate(100, 380)">
          <polygon points="10,15 -35,160 55,160" fill="url(#sconceConeDown)" opacity={lightBreathe} />
          <rect x="0" y="0" width="20" height="30" rx="4" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        </g>
        {/* Right Sconce */}
        <g transform="translate(960, 380)">
          <polygon points="10,15 -35,160 55,160" fill="url(#sconceConeDown)" opacity={lightBreathe} />
          <rect x="0" y="0" width="20" height="30" rx="4" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
        </g>

        {/* ============================================================== */}
        {/* CENTERPIECE: OPEN APARTMENT DOORFRAME & WARM INTERIOR GLOW     */}
        {/* ============================================================== */}
        <g transform="translate(240, 100)">
          {/* Heavy Mahogany Door Frame */}
          <rect
            x="0"
            y="0"
            width="600"
            height="888"
            rx="24"
            fill="#2A1810"
            stroke="#5C2D16"
            strokeWidth="36"
          />

          {/* Golden Warm Interior Light Spill */}
          <rect x="18" y="18" width="564" height="852" rx="14" fill="url(#porchLightGlow)" opacity="0.95" />

          {/* Doorway Interior Depth Trim */}
          <rect
            x="36"
            y="36"
            width="528"
            height="816"
            rx="12"
            fill="none"
            stroke="rgba(92, 45, 22, 0.45)"
            strokeWidth="10"
          />

          {/* Doorway Floor Threshold Line */}
          <line x1="0" y1="875" x2="600" y2="875" stroke="#3E1C0B" strokeWidth="16" />

          {/* Brass Apartment Number Plaque */}
          <rect x="250" y="45" width="100" height="36" rx="6" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <text x="300" y="70" fill="#451A03" fontSize="20" fontWeight="900" textAnchor="middle" fontFamily="sans-serif">
            {roomNumber}
          </text>
        </g>
      </svg>
    </div>
  );
};

// ============================================================================
// 3. ARCHITECTURAL MODERN OFFICE ENVIRONMENT
// ============================================================================
export const ArchitecturalOffice: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1340,
        overflow: 'hidden',
        backgroundColor: '#0F172A',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 1080 1340" width="100%" height="100%">
        <defs>
          <linearGradient id="officeWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="officeFloorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id="monitorGlow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>

        {/* Back Wall */}
        <rect x="0" y="0" width="1080" height="980" fill="url(#officeWallGrad)" />

        {/* Acoustic Wood Slat Panels on Right Wall */}
        {Array.from({ length: 12 }).map((_, i) => (
          <rect
            key={`slat-${i}`}
            x={760 + i * 26}
            y="60"
            width="14"
            height="900"
            rx="4"
            fill="#B45309"
            stroke="#78350F"
            strokeWidth="1.5"
            opacity="0.85"
          />
        ))}

        {/* Large Whiteboard on Left Wall */}
        <g transform="translate(60, 160)">
          <rect x="0" y="0" width="280" height="380" rx="12" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="6" />
          {/* Diagrams / Sticky Notes */}
          <rect x="30" y="40" width="60" height="40" rx="4" fill="#FEF08A" stroke="#FACC15" strokeWidth="2" />
          <rect x="110" y="40" width="60" height="40" rx="4" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="2" />
          <rect x="190" y="40" width="60" height="40" rx="4" fill="#BBF7D0" stroke="#4ADE80" strokeWidth="2" />
          {/* Flowchart Lines */}
          <line x1="60" y1="80" x2="60" y2="130" stroke="#64748B" strokeWidth="3" />
          <line x1="60" y1="130" x2="140" y2="130" stroke="#64748B" strokeWidth="3" />
          <rect x="110" y="150" width="120" height="50" rx="6" fill="#F1F5F9" stroke="#64748B" strokeWidth="3" />
          <line x1="14" y1="360" x2="266" y2="360" stroke="#CBD5E1" strokeWidth="8" strokeLinecap="round" />
        </g>

        {/* Baseboard & Carpet Floor */}
        <rect x="0" y="960" width="1080" height="28" fill="#020617" />
        <rect x="0" y="988" width="1080" height="352" fill="url(#officeFloorGrad)" />

        {/* Office Desk (Right Side) */}
        <g transform="translate(680, 720)">
          <rect x="0" y="120" width="360" height="22" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="4" />
          <rect x="20" y="142" width="18" height="180" fill="#475569" />
          <rect x="320" y="142" width="18" height="180" fill="#475569" />
          {/* Dual Ultrawide Monitor */}
          <rect x="40" y="10" width="180" height="105" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="4" />
          <rect x="46" y="16" width="168" height="93" rx="4" fill="url(#monitorGlow)" opacity="0.6" />
          <rect x="120" y="115" width="20" height="10" fill="#64748B" />
          <rect x="100" y="122" width="60" height="6" rx="2" fill="#475569" />
        </g>

        {/* Large Potted Monstera Plant (Left Corner) */}
        <g transform="translate(60, 760)">
          {/* Ceramic Pot */}
          <polygon points="30,220 110,220 125,120 15,120" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="4" />
          {/* Large Monstera Leaves */}
          <path d="M 70 120 Q 30 50 10 20 Q 50 40 70 120 Z" fill="#15803D" stroke="#0F172A" strokeWidth="3" />
          <path d="M 70 120 Q 110 40 140 10 Q 110 50 70 120 Z" fill="#16A34A" stroke="#0F172A" strokeWidth="3" />
          <path d="M 70 120 Q 80 10 70 -30 Q 60 20 70 120 Z" fill="#22C55E" stroke="#0F172A" strokeWidth="3" />
        </g>
      </svg>
    </div>
  );
};

// ============================================================================
// 4. ARCHITECTURAL NIGHT CITY STREET ENVIRONMENT
// ============================================================================
export const ArchitecturalStreet: React.FC = () => {
  const frame = useCurrentFrame();
  const starTwinkle = Math.sin(frame * 0.12) * 0.2 + 0.8;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1340,
        overflow: 'hidden',
        backgroundColor: '#030712',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 1080 1340" width="100%" height="100%">
        <defs>
          <linearGradient id="streetSkyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#050816" />
            <stop offset="60%" stopColor="#0B132B" />
            <stop offset="100%" stopColor="#1C2541" />
          </linearGradient>
          <linearGradient id="lampConeStreet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(253, 224, 71, 0.45)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="1080" height="850" fill="url(#streetSkyGrad)" />

        {/* Stars */}
        {[
          [80, 70], [180, 120], [320, 50], [550, 90], [750, 60], [920, 110]
        ].map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r="2.2" fill="#FFFFFF" opacity={starTwinkle} />
        ))}

        {/* Distant City Silhouette */}
        <path
          d="M 0 650 L 60 650 L 60 520 L 140 520 L 140 580 L 220 580 L 220 480 L 320 480 L 320 600 L 450 600 L 450 490 L 580 490 L 580 620 L 720 620 L 720 470 L 850 470 L 850 560 L 980 560 L 980 500 L 1080 500 L 1080 850 L 0 850 Z"
          fill="#0F172A"
        />

        {/* Brick Building Facade (Left Side) */}
        <g transform="translate(0, 350)">
          <rect x="0" y="0" width="360" height="580" fill="#3B1D1D" stroke="#1C0D0D" strokeWidth="6" />
          {/* Windows */}
          <rect x="40" y="60" width="90" height="130" rx="8" fill="#FEF08A" opacity="0.85" />
          <rect x="180" y="60" width="90" height="130" rx="8" fill="#1E293B" />
          <rect x="40" y="250" width="90" height="130" rx="8" fill="#1E293B" />
          <rect x="180" y="250" width="90" height="130" rx="8" fill="#FEF08A" opacity="0.7" />
        </g>

        {/* Concrete Sidewalk & Curb */}
        <rect x="0" y="930" width="1080" height="140" fill="#334155" />
        <line x1="0" y1="930" x2="1080" y2="930" stroke="#64748B" strokeWidth="4" />
        {/* Sidewalk Slab Seams */}
        {[200, 480, 760, 1020].map((cx, i) => (
          <line key={i} x1={cx} y1="930" x2={cx - 40} y2="1070" stroke="#1E293B" strokeWidth="3" />
        ))}

        {/* Asphalt Road */}
        <rect x="0" y="1070" width="1080" height="270" fill="#0F172A" />
        <line x1="0" y1="1070" x2="1080" y2="1070" stroke="#CBD5E1" strokeWidth="8" />
        {/* Double Yellow Lines */}
        <line x1="0" y1="1200" x2="1080" y2="1200" stroke="#FACC15" strokeWidth="5" strokeDasharray="50 30" />

        {/* Tall Vintage Street Lamppost (Right Side) */}
        <g transform="translate(850, 360)">
          {/* Volumetric Streetlight Cone down to sidewalk */}
          <polygon points="40,110 -180,680 260,680" fill="url(#lampConeStreet)" opacity="0.6" />
          {/* Cast Iron Pole */}
          <rect x="34" y="110" width="14" height="460" fill="#1E293B" stroke="#020617" strokeWidth="3" />
          {/* Base */}
          <polygon points="15,570 67,570 54,540 28,540" fill="#020617" />
          {/* Ornate Arm */}
          <path d="M 40 120 C 40 40, -10 30, -10 60 L -10 80" fill="none" stroke="#1E293B" strokeWidth="8" />
          {/* Glowing Lantern */}
          <polygon points="-24,80 4,80 -2,115 -18,115" fill="#FEF08A" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="-10" cy="95" r="28" fill="#FDE047" opacity="0.5" />
        </g>
      </svg>
    </div>
  );
};

// ============================================================================
// 5. ARCHITECTURAL STUDIO SPOTLIGHT ENVIRONMENT
// ============================================================================
export const ArchitecturalStudio: React.FC = () => {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1340,
        overflow: 'hidden',
        backgroundColor: '#090D16',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 1080 1340" width="100%" height="100%">
        <defs>
          <radialGradient id="stageGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.25)" />
            <stop offset="100%" stopColor="transparent" />
          </radialGradient>
          <linearGradient id="spotCone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.35)" />
            <stop offset="100%" stopColor="transparent" />
          </linearGradient>
        </defs>

        {/* Acoustic Soundproof Wall Grid */}
        <rect x="0" y="0" width="1080" height="980" fill="#0F172A" />
        {Array.from({ length: 9 }).map((_, r) =>
          Array.from({ length: 9 }).map((_, c) => (
            <rect
              key={`grid-${r}-${c}`}
              x={c * 120 + 10}
              y={r * 110 + 10}
              width="100"
              height="90"
              rx="12"
              fill="#1E293B"
              opacity="0.35"
            />
          ))
        )}

        {/* Studio Spotlight Cone */}
        <polygon points="540,0 120,1050 960,1050" fill="url(#spotCone)" opacity="0.5" />

        {/* Reflective Studio Floor */}
        <rect x="0" y="980" width="1080" height="360" fill="#070A10" />
        <ellipse cx="540" cy="1120" rx="460" ry="140" fill="url(#stageGlow)" />
        <ellipse cx="540" cy="1120" rx="380" ry="100" fill="none" stroke="#38BDF8" strokeWidth="4" opacity="0.4" />
      </svg>
    </div>
  );
};

// ============================================================================
// 6. ARCHITECTURAL DARK SERVER SANCTUM (Humming Servers & Red Emergency Lights)
// ============================================================================
export const ArchitecturalServerRoom: React.FC = () => {
  const frame = useCurrentFrame();
  const pulseRed = Math.sin(frame * 0.18) * 0.35 + 0.65;
  const terminalBlink = frame % 20 < 10;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        width: 1080,
        height: 1340,
        overflow: 'hidden',
        backgroundColor: '#05070E',
        pointerEvents: 'none',
      }}
    >
      <svg viewBox="0 0 1080 1340" width="100%" height="100%">
        <defs>
          <linearGradient id="serverWallGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B0F19" />
            <stop offset="60%" stopColor="#060810" />
            <stop offset="100%" stopColor="#020307" />
          </linearGradient>

          <linearGradient id="metalFloorGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#080B14" />
          </linearGradient>

          <radialGradient id="emergencyRedCone" cx="50%" cy="0%" r="85%">
            <stop offset="0%" stopColor="#EF4444" stopOpacity={0.55 * pulseRed} />
            <stop offset="45%" stopColor="#991B1B" stopOpacity={0.25 * pulseRed} />
            <stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="serverChassisGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>

          <linearGradient id="termGreenGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#064E3B" />
            <stop offset="100%" stopColor="#022C22" />
          </linearGradient>

          <linearGradient id="termRedGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7F1D1D" />
            <stop offset="100%" stopColor="#450A0A" />
          </linearGradient>
        </defs>

        {/* Back Wall */}
        <rect x="0" y="0" width="1080" height="980" fill="url(#serverWallGrad)" />

        {/* Cable Trays & Overhead Conduit Pipes */}
        <rect x="0" y="40" width="1080" height="18" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
        <line x1="0" y1="49" x2="1080" y2="49" stroke="#334155" strokeWidth="4" />
        <rect x="0" y="70" width="1080" height="12" fill="#0F172A" />
        <line x1="0" y1="76" x2="1080" y2="76" stroke="#475569" strokeWidth="3" />

        {/* Emergency Beacon Light Fixture at Center Ceiling */}
        <g transform="translate(540, 30)">
          <polygon points="-40,0 40,0 28,32 -28,32" fill="#334155" stroke="#0F172A" strokeWidth="3" />
          <ellipse cx="0" cy="32" rx="28" ry="12" fill="#EF4444" stroke="#DC2626" strokeWidth="3" />
          <circle cx="0" cy="32" r="14" fill="#FCA5A5" opacity={pulseRed} />
        </g>

        {/* Red Emergency Atmospheric Glow Cone */}
        <rect x="0" y="0" width="1080" height="1100" fill="url(#emergencyRedCone)" />

        {/* LEFT MONOLITHIC SERVER BLADE RACK (x: 40 to 240) */}
        <g transform="translate(40, 110)">
          {/* Rack Cabinet Outer Frame */}
          <rect x="0" y="0" width="200" height="850" rx="8" fill="url(#serverChassisGrad)" stroke="#334155" strokeWidth="6" />
          {/* Top Rack Header Unit */}
          <rect x="8" y="10" width="184" height="40" rx="4" fill="#020617" stroke="#1E293B" strokeWidth="2" />
          <text x="100" y="36" fill="#06B6D4" fontSize="13" fontWeight="900" textAnchor="middle" letterSpacing="2" fontFamily="monospace">
            NODE-ALPHA [SEC]
          </text>

          {/* 7 Server Blade Trays */}
          {Array.from({ length: 7 }).map((_, bIdx) => {
            const bY = 60 + bIdx * 108;
            return (
              <g key={`l-blade-${bIdx}`} transform={`translate(8, ${bY})`}>
                <rect x="0" y="0" width="184" height="98" rx="4" fill="#090D16" stroke="#1E293B" strokeWidth="3" />
                {/* Horizontal Cooling Louvers */}
                <line x1="12" y1="20" x2="100" y2="20" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="32" x2="100" y2="32" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="44" x2="100" y2="44" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="56" x2="100" y2="56" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="68" x2="100" y2="68" stroke="#1E293B" strokeWidth="3" />
                {/* LED Matrix Diodes */}
                {Array.from({ length: 6 }).map((_, lIdx) => {
                  const isRedAlert = (bIdx + lIdx + Math.floor(frame / 6)) % 3 === 0;
                  const isCyanData = (bIdx * 2 + lIdx + Math.floor(frame / 4)) % 4 === 0;
                  const ledFill = isRedAlert ? '#EF4444' : isCyanData ? '#06B6D4' : '#10B981';
                  return (
                    <circle
                      key={`l-led-${lIdx}`}
                      cx={120 + (lIdx % 3) * 20}
                      cy={25 + Math.floor(lIdx / 3) * 28}
                      r="4.5"
                      fill={ledFill}
                      filter="drop-shadow(0 0 6px currentColor)"
                    />
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* RIGHT MONOLITHIC SERVER BLADE RACK (x: 840 to 1040) */}
        <g transform="translate(840, 110)">
          {/* Rack Cabinet Outer Frame */}
          <rect x="0" y="0" width="200" height="850" rx="8" fill="url(#serverChassisGrad)" stroke="#334155" strokeWidth="6" />
          {/* Top Rack Header Unit */}
          <rect x="8" y="10" width="184" height="40" rx="4" fill="#020617" stroke="#1E293B" strokeWidth="2" />
          <text x="100" y="36" fill="#EF4444" fontSize="13" fontWeight="900" textAnchor="middle" letterSpacing="2" fontFamily="monospace">
            EXPLOIT ENGINE
          </text>

          {/* 7 Server Blade Trays */}
          {Array.from({ length: 7 }).map((_, bIdx) => {
            const bY = 60 + bIdx * 108;
            return (
              <g key={`r-blade-${bIdx}`} transform={`translate(8, ${bY})`}>
                <rect x="0" y="0" width="184" height="98" rx="4" fill="#090D16" stroke="#1E293B" strokeWidth="3" />
                {/* Horizontal Cooling Louvers */}
                <line x1="12" y1="20" x2="100" y2="20" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="32" x2="100" y2="32" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="44" x2="100" y2="44" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="56" x2="100" y2="56" stroke="#1E293B" strokeWidth="3" />
                <line x1="12" y1="68" x2="100" y2="68" stroke="#1E293B" strokeWidth="3" />
                {/* LED Matrix Diodes */}
                {Array.from({ length: 6 }).map((_, lIdx) => {
                  const isBlinking = (bIdx + lIdx * 3 + Math.floor(frame / 5)) % 2 === 0;
                  const ledFill = isBlinking ? '#EF4444' : '#F59E0B';
                  return (
                    <circle
                      key={`r-led-${lIdx}`}
                      cx={120 + (lIdx % 3) * 20}
                      cy={25 + Math.floor(lIdx / 3) * 28}
                      r="4.5"
                      fill={ledFill}
                      filter="drop-shadow(0 0 6px currentColor)"
                    />
                  );
                })}
              </g>
            );
          })}
        </g>

        {/* Baseboard & Industrial Raised Grid Floor */}
        <rect x="0" y="960" width="1080" height="26" fill="#020617" />
        <rect x="0" y="986" width="1080" height="354" fill="url(#metalFloorGrad)" />

        {/* Industrial Grating Floor Grid Tiles */}
        {Array.from({ length: 7 }).map((_, i) => (
          <line
            key={`grid-x-${i}`}
            x1={i * 180}
            y1="986"
            x2={i * 180}
            y2="1340"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="3"
          />
        ))}
        {Array.from({ length: 5 }).map((_, i) => (
          <line
            key={`grid-y-${i}`}
            x1="0"
            y1={986 + i * 70}
            x2="1080"
            y2={986 + i * 70}
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="3"
          />
        ))}

        {/* CENTER WORKSTATION CONSOLE & MONITORS (x: 270 to 810) */}
        <g transform="translate(270, 710)">
          {/* Workstation Console Tabletop */}
          <polygon points="10,140 530,140 560,170 -20,170" fill="#0F172A" stroke="#334155" strokeWidth="4" />
          <rect x="-20" y="170" width="580" height="28" fill="#020617" />
          {/* Desk Pedestals */}
          <rect x="30" y="198" width="40" height="160" fill="#1E293B" stroke="#0F172A" strokeWidth="3" />
          <rect x="470" y="198" width="40" height="160" fill="#1E293B" stroke="#0F172A" strokeWidth="3" />

          {/* LEFT CURVED MONITOR: LIVE ALGORITHM CODE STREAM */}
          <g transform="translate(15, 0)">
            <rect x="0" y="0" width="240" height="140" rx="8" fill="#020617" stroke="#10B981" strokeWidth="4" />
            <rect x="6" y="6" width="228" height="128" rx="4" fill="url(#termGreenGrad)" />
            {/* Terminal Header */}
            <rect x="6" y="6" width="228" height="20" fill="#022C22" />
            <text x="14" y="20" fill="#10B981" fontSize="10" fontWeight="900" fontFamily="monospace">
              ROOT://DRAIN_CORE.SH
            </text>
            {/* Monospaced Code Text Lines */}
            <text x="14" y="44" fill="#34D399" fontSize="10" fontFamily="monospace">
              $ connect --port 8080
            </text>
            <text x="14" y="60" fill="#34D399" fontSize="10" fontFamily="monospace">
              &gt; siphon_vault(50_000_000)
            </text>
            <text x="14" y="76" fill="#34D399" fontSize="10" fontFamily="monospace">
              [OVERRIDE] 28 HOSPITALS LINKED
            </text>
            <text x="14" y="92" fill="#6EE7B7" fontSize="10" fontFamily="monospace">
              BUFFER: 87% EXECUTED...
            </text>
            <text x="14" y="108" fill={terminalBlink ? '#10B981' : 'transparent'} fontSize="11" fontFamily="monospace">
              █ READY FOR CONFIRMATION
            </text>
          </g>

          {/* RIGHT CURVED MONITOR: CRITICAL RED EMERGENCY COUNTDOWN */}
          <g transform="translate(285, 0)">
            <rect x="0" y="0" width="240" height="140" rx="8" fill="#020617" stroke="#EF4444" strokeWidth="4" />
            <rect x="6" y="6" width="228" height="128" rx="4" fill="url(#termRedGrad)" />
            {/* Monitor Header */}
            <rect x="6" y="6" width="228" height="20" fill="#450A0A" />
            <text x="14" y="20" fill="#FCA5A5" fontSize="10" fontWeight="900" fontFamily="monospace">
              CRITICAL: EXPLOIT COUNTDOWN
            </text>
            {/* Warning Text & Giant Timer */}
            <text x="120" y="52" fill="#F87171" fontSize="11" fontWeight="900" textAnchor="middle" fontFamily="monospace">
              HOSPITAL FUNDS ZERO-HOUR
            </text>
            <text x="120" y="92" fill="#FFFFFF" fontSize="28" fontWeight="900" textAnchor="middle" fontFamily="monospace" letterSpacing="3">
              00:29:59
            </text>
            <text x="120" y="118" fill="#FCA5A5" fontSize="10" fontWeight="700" textAnchor="middle" fontFamily="monospace">
              IRREVERSIBLE EXECUTION
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
};
