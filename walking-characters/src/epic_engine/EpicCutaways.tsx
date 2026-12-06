import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

// ============================================================================
// 1. ANCIENT SCROLL BANNER (Palm-Leaf / Golden Manuscript Slats)
// ============================================================================
export const AncientScrollBanner: React.FC<{
  title: string;
  subtitle: string;
  citation?: string;
}> = ({ title, subtitle, citation = 'Source: Valmiki Ramayana • Yuddha Kanda' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 170 } });
  const tilt = Math.sin(frame * 0.05) * 1.5;

  return (
    <div
      style={{
        position: 'absolute',
        top: 220,
        left: '50%',
        transform: `translateX(-50%) scale(${pop}) rotate(${tilt}deg)`,
        width: 920,
        zIndex: 50,
      }}
    >
      {/* Palm-Leaf Ancient Manuscript Box */}
      <div
        style={{
          background: 'linear-gradient(135deg, #78350F 0%, #B45309 35%, #D97706 70%, #78350F 100%)',
          borderRadius: 20,
          border: '4px solid #FEF08A',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(250, 204, 21, 0.4)',
          padding: '24px 36px',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        {/* Decorative Crimson Cord Bindings on Left & Right */}
        <div style={{ position: 'absolute', left: 24, top: 0, bottom: 0, width: 8, backgroundColor: '#DC2626' }} />
        <div style={{ position: 'absolute', right: 24, top: 0, bottom: 0, width: 8, backgroundColor: '#DC2626' }} />

        {/* Header Ribbon */}
        <div
          style={{
            color: '#FEF08A',
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: 4,
            textTransform: 'uppercase',
            textShadow: '0 2px 4px #000',
            marginBottom: 8,
          }}
        >
          {title}
        </div>

        {/* Main Golden Title */}
        <div
          style={{
            color: '#FFFFFF',
            fontSize: 46,
            fontWeight: 900,
            letterSpacing: 2,
            textTransform: 'uppercase',
            textShadow: '0 4px 16px rgba(0, 0, 0, 0.9)',
          }}
        >
          {subtitle}
        </div>

        {/* Citation Tag */}
        <div
          style={{
            marginTop: 12,
            color: '#FDE68A',
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          {citation}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. ARMY COUNTER STAGE (Giant Gold Counter + Falling Vanara Grid)
// ============================================================================
export const ArmyCounterStage: React.FC<{
  currentCountCrore: number; // e.g. 67
  isFallen?: boolean; // true = falling unconscious (-90deg), false = standing (0deg)
}> = ({ currentCountCrore = 67, isFallen = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Animated rolling counter up to currentCountCrore
  const rawNum = interpolate(frame, [10, 80], [1, currentCountCrore], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const displayNum = Math.round(rawNum);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 180,
        zIndex: 40,
      }}
    >
      {/* Giant Gold Rolling Counter */}
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div
          style={{
            fontSize: 128,
            fontWeight: 900,
            color: '#FACC15',
            lineHeight: 1,
            letterSpacing: -2,
            textShadow: '0 0 35px rgba(250, 204, 21, 0.8), 0 4px 8px #000',
            fontFamily: 'monospace',
          }}
        >
          {displayNum} CRORE
        </div>
        <div
          style={{
            fontSize: 28,
            fontWeight: 900,
            color: '#F87171',
            letterSpacing: 4,
            textTransform: 'uppercase',
            marginTop: 12,
            textShadow: '0 2px 8px #000',
          }}
        >
          FALLEN IN A SINGLE NIGHT
        </div>
      </div>

      {/* 5x5 Grid of Mini Warrior Silhouettes (25 units) */}
      <div
        style={{
          width: 880,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: '3px solid rgba(250, 204, 21, 0.35)',
          borderRadius: 28,
          padding: '24px 32px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)',
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          rowGap: 24,
          columnGap: 16,
          justifyItems: 'center',
        }}
      >
        {Array.from({ length: 25 }).map((_, idx) => {
          // Staggered fall animation
          const fallDelay = idx * 2.5;
          const fallProgress = interpolate(frame - fallDelay, [0, 25], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const warriorAngle = isFallen ? fallProgress * -90 : 0;
          const warriorOpacity = isFallen ? 1.0 - fallProgress * 0.4 : 1.0;

          return (
            <div
              key={`warrior-${idx}`}
              style={{
                transform: `rotate(${warriorAngle}deg)`,
                transformOrigin: 'bottom center',
                opacity: warriorOpacity,
                transition: 'transform 0.1s ease',
              }}
            >
              {/* Mini Vanara Warrior SVG */}
              <svg width="60" height="75" viewBox="0 0 60 75">
                {/* Crown/Headband */}
                <polygon points="18,12 42,12 30,0" fill="#FACC15" />
                {/* Head */}
                <circle cx="30" cy="20" r="14" fill="#D97706" />
                {/* Body */}
                <rect x="20" y="32" width="20" height="28" rx="6" fill="#DC2626" />
                {/* Spear */}
                <line x1="42" y1="5" x2="42" y2="70" stroke="#FEF08A" strokeWidth="2.5" />
                <polygon points="40,5 44,5 42,0" fill="#EF4444" />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. DOTTED JOURNEY MAP STAGE (Himalayas to Lanka Flight Arc)
// ============================================================================
export const DottedJourneyMapStage: React.FC<{
  flightProgress: number; // 0.0 to 1.0
}> = ({ flightProgress }) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'absolute',
        top: 200,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 920,
        height: 1040,
        backgroundColor: 'rgba(9, 14, 25, 0.94)',
        border: '3px solid rgba(56, 189, 248, 0.4)',
        borderRadius: 36,
        padding: '28px 36px',
        boxSizing: 'border-box',
        boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(56, 189, 248, 0.25)',
        zIndex: 50,
      }}
    >
      {/* Map Header */}
      <div
        style={{
          borderBottom: '2px solid rgba(255, 255, 255, 0.12)',
          paddingBottom: 16,
          marginBottom: 20,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ color: '#38BDF8', fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
            CELESTIAL JOURNEY MAP // SANJEEVANI ROUTE
          </div>
          <div style={{ color: '#94A3B8', fontSize: 16, fontWeight: 700, marginTop: 4 }}>
            TOTAL DISTANCE: 3,000+ KILOMETERS BEFORE SUNRISE
          </div>
        </div>
        <div
          style={{
            backgroundColor: 'rgba(56, 189, 248, 0.2)',
            border: '2px solid #38BDF8',
            borderRadius: 14,
            padding: '6px 16px',
            color: '#38BDF8',
            fontSize: 15,
            fontWeight: 900,
          }}
        >
          FLIGHT ACTIVE
        </div>
      </div>

      {/* Vector Map Canvas */}
      <div style={{ flex: 1, position: 'relative' }}>
        <svg viewBox="0 0 850 780" width="100%" height="100%">
          {/* Top Destination Node: MOUNT DRONAGIRI (HIMALAYAS) */}
          <g transform="translate(425, 120)">
            {/* Snow Peaks */}
            <polygon points="-80,60 80,60 0,-40" fill="#1E293B" stroke="#38BDF8" strokeWidth="3" />
            <polygon points="-30,0 30,0 0,-40" fill="#F8FAFC" />
            <circle cx="0" cy="80" r="14" fill="#38BDF8" filter="drop-shadow(0 0 10px #38BDF8)" />
            <text x="0" y="115" fill="#38BDF8" fontSize="22" fontWeight="900" textAnchor="middle">
              MOUNT DRONAGIRI (HIMALAYA)
            </text>
            <text x="0" y="140" fill="#94A3B8" fontSize="15" fontWeight="700" textAnchor="middle">
              SANJEEVANI HERB SANCTUARY
            </text>
          </g>

          {/* Bottom Departure Node: LANKA BATTLEFIELD */}
          <g transform="translate(425, 640)">
            <circle cx="0" cy="0" r="18" fill="#EF4444" filter="drop-shadow(0 0 12px #EF4444)" />
            <circle cx="0" cy="0" r="8" fill="#FFFFFF" />
            <text x="0" y="40" fill="#F87171" fontSize="24" fontWeight="900" textAnchor="middle">
              LANKA BATTLEFIELD
            </text>
            <text x="0" y="65" fill="#94A3B8" fontSize="15" fontWeight="700" textAnchor="middle">
              67 CRORE WARRIORS UNCONSCIOUS
            </text>
          </g>

          {/* Dotted Curved Flight Path */}
          <path
            d="M 425 640 Q 220 380 425 140"
            fill="none"
            stroke="rgba(250, 204, 21, 0.4)"
            strokeWidth="6"
            strokeDasharray="14 10"
          />

          {/* Glowing Animated Hanuman Tracker along Arc */}
          {(() => {
            // Quadratic Bezier interpolation: B(t) = (1-t)^2 * P0 + 2(1-t)t * P1 + t^2 * P2
            const t = flightProgress;
            const p0x = 425, p0y = 640;
            const p1x = 220, p1y = 380;
            const p2x = 425, p2y = 140;
            const curX = Math.pow(1 - t, 2) * p0x + 2 * (1 - t) * t * p1x + Math.pow(t, 2) * p2x;
            const curY = Math.pow(1 - t, 2) * p0y + 2 * (1 - t) * t * p1y + Math.pow(t, 2) * p2y;

            return (
              <g transform={`translate(${curX}, ${curY})`}>
                <circle cx="0" cy="0" r="22" fill="#FACC15" filter="drop-shadow(0 0 16px #FACC15)" />
                <circle cx="0" cy="0" r="10" fill="#FFFFFF" />
                <text x="32" y="8" fill="#FDE047" fontSize="18" fontWeight="900" fontFamily="sans-serif">
                  HANUMAN IN FLIGHT
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// 4. MEDALLION GRID STAGE (4 Celestial Herbs of Dronagiri)
// ============================================================================
export const MedallionGridStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const herbs = [
    {
      name: 'MRITASANJIVANI',
      desc: 'Revives the dead and unconscious',
      icon: '🌿',
      delay: 5,
      color: '#10B981',
    },
    {
      name: 'VISHALYAKARANI',
      desc: 'Extracts deeply embedded arrows & spears',
      icon: '✨',
      delay: 20,
      color: '#38BDF8',
    },
    {
      name: 'SUVARNAKARANI',
      desc: 'Restores natural skin color and vitality',
      icon: '☀️',
      delay: 35,
      color: '#FACC15',
    },
    {
      name: 'SANDHANI',
      desc: 'Rejoins severed bones and wounds instantly',
      icon: '🛡️',
      delay: 50,
      color: '#A855F7',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        top: 200,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 920,
        zIndex: 50,
      }}
    >
      {/* Title */}
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <div style={{ color: '#FACC15', fontSize: 32, fontWeight: 900, letterSpacing: 3 }}>
          THE 4 CELESTIAL HERBS
        </div>
        <div style={{ color: '#94A3B8', fontSize: 18, fontWeight: 700, marginTop: 4 }}>
          IDENTIFIED BY JAMBAVAN ON MOUNT DRONAGIRI
        </div>
      </div>

      {/* 2x2 Grid of Glowing Medallions */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 22,
        }}
      >
        {herbs.map((h, i) => {
          const pop = spring({
            frame: frame - h.delay,
            fps,
            config: { damping: 12, stiffness: 180 },
          });
          if (frame < h.delay) return null;

          return (
            <div
              key={`herb-card-${i}`}
              style={{
                backgroundColor: 'rgba(9, 14, 25, 0.94)',
                border: `3px solid ${h.color}`,
                borderRadius: 24,
                padding: '24px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                boxShadow: `0 16px 40px ${h.color}35`,
                transform: `scale(${pop})`,
              }}
            >
              {/* Medallion Circle */}
              <div
                style={{
                  width: 76,
                  height: 76,
                  borderRadius: '50%',
                  backgroundColor: `${h.color}25`,
                  border: `3px solid ${h.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 34,
                  marginBottom: 14,
                  boxShadow: `0 0 20px ${h.color}`,
                }}
              >
                {h.icon}
              </div>

              {/* Herb Name */}
              <div
                style={{
                  color: '#FFFFFF',
                  fontSize: 22,
                  fontWeight: 900,
                  letterSpacing: 1.5,
                  marginBottom: 6,
                }}
              >
                {h.name}
              </div>

              {/* Herb Purpose */}
              <div
                style={{
                  color: '#CBD5E1',
                  fontSize: 15,
                  fontWeight: 600,
                  lineHeight: 1.3,
                }}
              >
                {h.desc}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 5. CHARACTER INTRO TAG (Clean Lower-Third Slider)
// ============================================================================
export const CharacterIntroTag: React.FC<{
  name: string;
  role: string;
}> = ({ name, role }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slide = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 360,
        left: 48,
        transform: `translateX(${(1 - slide) * -120}px)`,
        opacity: slide,
        backgroundColor: 'rgba(15, 23, 42, 0.92)',
        borderLeft: '6px solid #FACC15',
        borderTop: '1px solid rgba(255, 255, 255, 0.15)',
        borderRight: '1px solid rgba(255, 255, 255, 0.15)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
        borderRadius: '0 18px 18px 0',
        padding: '16px 28px',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.8)',
        zIndex: 60,
      }}
    >
      <div style={{ color: '#FACC15', fontSize: 26, fontWeight: 900, letterSpacing: 2 }}>
        {name}
      </div>
      <div style={{ color: '#E2E8F0', fontSize: 17, fontWeight: 700, marginTop: 4 }}>
        {role}
      </div>
    </div>
  );
};

// ============================================================================
// 6. BATTLEFIELD ARMY GRID (Vanara Warriors Rising Cheering)
// ============================================================================
export const BattlefieldRevivalGrid: React.FC<{
  revivalProgress: number; // 0.0 (lying) -> 1.0 (standing upright cheering)
}> = ({ revivalProgress }) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 220,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 960,
        display: 'grid',
        gridTemplateColumns: 'repeat(6, 1fr)',
        rowGap: 16,
        columnGap: 14,
        zIndex: 35,
      }}
    >
      {Array.from({ length: 18 }).map((_, idx) => {
        const warriorDelay = (idx % 6) * 0.08;
        const p = Math.max(0, Math.min(1, (revivalProgress - warriorDelay) / 0.6));
        const angle = interpolate(p, [0, 1], [-90, 0]);
        const cheeringY = p >= 0.9 ? Math.sin((frame + idx * 5) * 0.3) * 8 : 0;

        return (
          <div
            key={`revived-${idx}`}
            style={{
              transform: `rotate(${angle}deg) translateY(${cheeringY}px)`,
              transformOrigin: 'bottom center',
              textAlign: 'center',
            }}
          >
            <svg width="70" height="90" viewBox="0 0 60 75">
              <polygon points="18,12 42,12 30,0" fill="#FACC15" />
              <circle cx="30" cy="20" r="14" fill="#F59E0B" />
              <rect x="20" y="32" width="20" height="28" rx="6" fill="#F97316" />
              {/* Hands raised in cheer if revived */}
              {p >= 0.7 && (
                <>
                  <line x1="16" y1="36" x2="6" y2="15" stroke="#F59E0B" strokeWidth="4" />
                  <line x1="44" y1="36" x2="54" y2="15" stroke="#F59E0B" strokeWidth="4" />
                </>
              )}
            </svg>
          </div>
        );
      })}
    </div>
  );
};

// ============================================================================
// 7. OCEAN RAKSHASA PARADOX STAGE (Mid-Roll Paradox Hook)
// ============================================================================
export const OceanRakshasaParadoxStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 170 } });
  const waveCycle = Math.sin(frame * 0.12) * 12;

  return (
    <div
      style={{
        position: 'absolute',
        top: 180,
        left: '50%',
        transform: `translateX(-50%) scale(${pop})`,
        width: 920,
        height: 1050,
        backgroundColor: 'rgba(5, 11, 26, 0.95)',
        border: '3px solid #EF4444',
        borderRadius: 36,
        padding: '32px 36px',
        boxSizing: 'border-box',
        boxShadow: '0 25px 70px rgba(0, 0, 0, 0.98), 0 0 45px rgba(239, 68, 68, 0.3)',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Paradox Header */}
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div
          style={{
            color: '#EF4444',
            fontSize: 24,
            fontWeight: 900,
            letterSpacing: 3,
            textTransform: 'uppercase',
          }}
        >
          THE HIDDEN MYSTERY // VALMIKI RAMAYANA
        </div>
        <div
          style={{
            color: '#FFFFFF',
            fontSize: 40,
            fontWeight: 900,
            letterSpacing: 1.5,
            lineHeight: 1.2,
            marginTop: 8,
            textShadow: '0 4px 14px rgba(0,0,0,0.9)',
          }}
        >
          WHY DIDN'T SANJEEVANI REVIVE THE RAKSHASAS?
        </div>
      </div>

      {/* Ocean Abyss Vector Graphic */}
      <div
        style={{
          flex: 1,
          position: 'relative',
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: '#030712',
          border: '2px solid rgba(239, 68, 68, 0.4)',
        }}
      >
        <svg viewBox="0 0 850 480" width="100%" height="100%">
          <defs>
            <linearGradient id="oceanDepthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="40%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
            <linearGradient id="bloodTide" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7F1D1D" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#991B1B" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#7F1D1D" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Deep Ocean Water Background */}
          <rect x="0" y="0" width="850" height="480" fill="url(#oceanDepthGrad)" />

          {/* Churning Waves */}
          <path
            d={`M 0 160 Q 212 ${140 + waveCycle} 425 160 T 850 160 L 850 480 L 0 480 Z`}
            fill="#0369A1"
            opacity="0.3"
          />
          <path
            d={`M 0 200 Q 212 ${220 - waveCycle} 425 200 T 850 200 L 850 480 L 0 480 Z`}
            fill="#0C4A6E"
            opacity="0.5"
          />
          <path
            d={`M 0 240 Q 212 ${230 + waveCycle * 0.7} 425 240 T 850 240 L 850 480 L 0 480 Z`}
            fill="url(#bloodTide)"
          />

          {/* Falling / Sinking Demon Silhouettes Cast into Depth */}
          {[
            { x: 260, startY: 80, delay: 0, rot: 45 },
            { x: 425, startY: 40, delay: 15, rot: -75 },
            { x: 590, startY: 90, delay: 28, rot: 110 },
          ].map((item, idx) => {
            const sink = interpolate(frame - item.delay, [0, 45], [0, 240], {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            });
            const curY = item.startY + sink;
            const op = interpolate(sink, [0, 220], [1, 0.2]);

            return (
              <g
                key={`sink-demon-${idx}`}
                transform={`translate(${item.x}, ${curY}) rotate(${item.rot + frame * 0.5})`}
                opacity={op}
              >
                {/* Sinking Rakshasa Silhouette */}
                <polygon points="0,-24 -14,14 14,14" fill="#1E293B" stroke="#DC2626" strokeWidth="1.5" />
                <circle cx="0" cy="-6" r="12" fill="#334155" />
                <rect x="-8" y="4" width="16" height="24" rx="4" fill="#1E293B" />
                {/* Red Glowing Demon Eyes sinking */}
                <circle cx="-4" cy="-7" r="2" fill="#EF4444" />
                <circle cx="4" cy="-7" r="2" fill="#EF4444" />
                {/* Water Splash Ripples */}
                {curY > 180 && (
                  <ellipse cx="0" cy="18" rx="28" ry="6" fill="none" stroke="#38BDF8" strokeWidth="2" opacity="0.6" />
                )}
              </g>
            );
          })}

          {/* Ocean Water Crest Highlights */}
          <line x1="0" y1="200" x2="850" y2="200" stroke="#38BDF8" strokeWidth="2" strokeDasharray="16 12" opacity="0.4" />
        </svg>

        {/* Secret Decree Alert Card */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: 24,
            right: 24,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '2px solid #F59E0B',
            borderRadius: 18,
            padding: '16px 24px',
            textAlign: 'center',
          }}
        >
          <div style={{ color: '#FACC15', fontSize: 17, fontWeight: 900, letterSpacing: 2 }}>
            RAVANA'S RUTHLESS SECRET DECREE
          </div>
          <div style={{ color: '#F8FAFC', fontSize: 22, fontWeight: 800, marginTop: 4 }}>
            "Throw every fallen Rakshasa into the ocean instantly so Rama never knows our true casualties!"
          </div>
        </div>
      </div>
    </div>
  );
};
