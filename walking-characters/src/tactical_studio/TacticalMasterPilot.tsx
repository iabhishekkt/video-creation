import React from 'react';
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from 'remotion';
import tsData from '../data/tactical_timestamps.json';
import captionPagesData from '../data/tactical_captions.json';

interface WordToken {
  text: string;
  startSec: number;
  endSec: number;
  isHighlight?: boolean;
}

interface CaptionPage {
  pageIndex: number;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  fullText: string;
  words: WordToken[];
}

const WORDS: WordToken[] = (tsData as any).words || [];
const PAGES: CaptionPage[] = (captionPagesData as any) || [];

/** Looks up the exact frame a target word is spoken in the ground-truth transcript */
function wordFrame(target: string, fps: number, fallbackSec: number, occurrence = 0): number {
  const cleanTarget = target.replace(/[^\w]/g, '').toLowerCase();
  let seen = 0;
  for (const w of WORDS) {
    const cleanW = w.text.replace(/[^\w]/g, '').toLowerCase();
    if (cleanW === cleanTarget || cleanW.includes(cleanTarget)) {
      if (seen === occurrence) {
        return Math.round(w.startSec * fps);
      }
      seen++;
    }
  }
  return Math.round(fallbackSec * fps);
}

export const TacticalMasterPilot: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Exact word-driven beat cut frames
  const beat2Start = wordFrame('Ninety', fps, 7.5);
  const beat3Start = wordFrame('Even', fps, 16.0);
  const beat4Start = wordFrame('weaponize', fps, 24.0) - 18;
  const beat5Start = wordFrame('Second', fps, 32.0);
  const beat6Start = wordFrame('Twenty-four', fps, 39.0);

  const isPaperTheme =
    (frame >= beat2Start && frame < beat3Start) ||
    (frame >= beat4Start && frame < beat5Start);

  // Continuous subtle camera breathing + beat transition punch
  const camScale = 1.0 + Math.sin(frame * 0.04) * 0.012;

  // Section Telemetry Metadata
  let secCode = '// SEC_01 · THE $100M CONTRACT';
  let rightMetric = 'AGENTS: 10,000';
  if (frame >= beat6Start) {
    secCode = '// SEC_06 · FINAL VERDICT';
    rightMetric = 'TIMER: 00:00:00';
  } else if (frame >= beat5Start) {
    secCode = '// SEC_05 · THE BLIND SPOT';
    rightMetric = 'DISTANCE: 0.0M';
  } else if (frame >= beat4Start) {
    secCode = '// SEC_04 · DECOY SINKHOLE';
    rightMetric = 'BURNED: 20 HRS';
  } else if (frame >= beat3Start) {
    secCode = '// SEC_03 · THERMAL & K9 TRACE';
    rightMetric = 'DELTA: +1.8°C';
  } else if (frame >= beat2Start) {
    secCode = '// SEC_02 · 99% FAILURE ZONES';
    rightMetric = 'AVG FAIL: 12M';
  }

  return (
    <AbsoluteFill
      style={{
        width: 1080,
        height: 1920,
        display: 'grid',
        gridTemplateRows: '130px 1410px 380px',
        backgroundColor: isPaperTheme ? '#F4F1EA' : '#070B14',
        color: isPaperTheme ? '#0F172A' : '#F8FAFC',
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        overflow: 'hidden',
      }}
    >
      {/* BACKGROUND DRAFTING / BLUEPRINT GRID */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: isPaperTheme
            ? 'linear-gradient(to right, rgba(15,23,42,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.06) 1px, transparent 1px)'
            : 'linear-gradient(to right, rgba(56,189,248,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.07) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          pointerEvents: 'none',
        }}
      />

      {/* ================================================================== */}
      {/* ROW 1 (0px - 130px): NON-COLLIDING SINGLE-LINE TELEMETRY HEADER    */}
      {/* ================================================================== */}
      <div
        style={{
          zIndex: 30,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 48px',
          borderBottom: isPaperTheme
            ? '2px solid rgba(15,23,42,0.12)'
            : '2px solid rgba(56,189,248,0.18)',
          backgroundColor: isPaperTheme
            ? 'rgba(244,241,234,0.92)'
            : 'rgba(7,11,20,0.92)',
        }}
      >
        <div
          style={{
            fontFamily: 'monospace',
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: 2,
            color: isPaperTheme ? '#334155' : '#38BDF8',
          }}
        >
          {secCode}
        </div>
        <div
          style={{
            backgroundColor: isPaperTheme ? '#0F172A' : 'rgba(239,68,68,0.18)',
            border: isPaperTheme ? 'none' : '2px solid #EF4444',
            color: isPaperTheme ? '#F8FAFC' : '#FCA5A5',
            padding: '10px 24px',
            borderRadius: 999,
            fontFamily: 'monospace',
            fontSize: 24,
            fontWeight: 900,
            letterSpacing: 1.5,
          }}
        >
          {rightMetric}
        </div>
      </div>

      {/* ================================================================== */}
      {/* ROW 2 (130px - 1540px): MAIN TACTICAL VISUAL STAGE                 */}
      {/* ================================================================== */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          transform: `scale(${camScale})`,
          transformOrigin: 'center center',
        }}
      >
        {frame < beat2Start && <Beat1ContractStage fps={fps} frame={frame}/>}
        {frame >= beat2Start && frame < beat3Start && (
          <Beat2FloorplanRadarStage fps={fps} frame={frame} startFrame={beat2Start}/>
        )}
        {frame >= beat3Start && frame < beat4Start && (
          <Beat3ExplodedDriveStage fps={fps} frame={frame} startFrame={beat3Start}/>
        )}
        {frame >= beat4Start && frame < beat5Start && (
          <Beat4DecoySafeLoupeStage fps={fps} frame={frame} startFrame={beat4Start}/>
        )}
        {frame >= beat5Start && frame < beat6Start && (
          <Beat5CommanderVestStage fps={fps} frame={frame} startFrame={beat5Start}/>
        )}
        {frame >= beat6Start && (
          <Beat6SplitVerdictStage fps={fps} frame={frame} startFrame={beat6Start}/>
        )}
      </div>

      {/* ================================================================== */}
      {/* ROW 3 (1540px - 1920px): UN-GLUEABLE FLEXBOX CAPTION SAFE ZONE     */}
      {/* ================================================================== */}
      <div
        style={{
          zIndex: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '0 44px 40px 44px',
        }}
      >
        <TacticalCaptionBar fps={fps} frame={frame} isPaper={isPaperTheme}/>
      </div>

      {/* MASTER AUDIO TRACKS */}
      <Audio src={staticFile("audio/tactical_narration.wav")} volume={1.0}/>
      <Audio src={staticFile("audio/tactical_soundscape.wav")} volume={0.75}/>
    </AbsoluteFill>
  );
};

// ============================================================================
// BEAT 1: $100M GOLD MICRO-DRIVE & 10,000 FBI AGENT GRID (OBSIDIAN THEME)
// ============================================================================
const Beat1ContractStage: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const fHundred = wordFrame('hundred', fps, 1.8);
  const fSixty = wordFrame('sixty', fps, 3.3);
  const fTen = wordFrame('ten', fps, 4.1);

  const cardPop = spring({ frame, fps, config: { damping: 13, stiffness: 160 } });
  const timerPop = spring({ frame: Math.max(0, frame - fSixty), fps, config: { damping: 12, stiffness: 180 } });
  const gridProgress = interpolate(frame, [fTen, fTen + 45], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const moneyVal = Math.round(
    interpolate(frame, [0, fHundred + 12], [0, 100], { extrapolateRight: 'clamp' })
  );

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '44px 56px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      {/* 1. Hero Bounty Card + 3D Gold USB Schematic */}
      <div
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          border: '3px solid #FACC15',
          borderRadius: 28,
          padding: '36px 40px',
          boxShadow: '0 24px 60px rgba(250, 204, 21, 0.18)',
          transform: `scale(${cardPop})`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ color: '#FDE047', fontSize: 22, fontWeight: 800, letterSpacing: 3 }}>
            CLASSIFIED BOUNTY // TAX-FREE
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 86, fontWeight: 900, letterSpacing: -2, marginTop: 8 }}>
            ${moneyVal},000,000
          </div>
          <div style={{ color: '#94A3B8', fontSize: 24, fontWeight: 600, marginTop: 6 }}>
            TARGET ASSET: 24K GOLD CRYPTO MICRO-DRIVE
          </div>
        </div>

        {/* Vector Gold Micro-Drive Icon */}
        <svg width="160" height="210" viewBox="0 0 160 210">
          <rect x="30" y="15" width="100" height="55" rx="8" fill="#E2E8F0" stroke="#0F172A" strokeWidth="6" />
          <rect x="48" y="30" width="22" height="25" fill="#0F172A" />
          <rect x="90" y="30" width="22" height="25" fill="#0F172A" />
          <rect x="18" y="65" width="124" height="130" rx="18" fill="#FACC15" stroke="#FEF08A" strokeWidth="5" />
          <circle cx="80" cy="130" r="28" fill="#CA8A04" />
          <path d="M 68 130 L 78 140 L 95 118" fill="none" stroke="#FEF08A" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </div>

      {/* 2. 60-Minute Prep Countdown Pill */}
      <div
        style={{
          display: 'flex',
          gap: 24,
          opacity: frame >= fSixty - 5 ? 1 : 0.15,
          transform: `scale(${frame >= fSixty - 5 ? timerPop : 0.95})`,
        }}
      >
        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(239, 68, 68, 0.14)',
            border: '2px solid #EF4444',
            borderRadius: 22,
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ color: '#FCA5A5', fontSize: 20, fontWeight: 800, letterSpacing: 2 }}>
              HEAD START WINDOW
            </div>
            <div style={{ color: '#FFFFFF', fontSize: 54, fontWeight: 900, fontFamily: 'monospace' }}>
              00:60:00
            </div>
          </div>
          <div
            style={{
              backgroundColor: '#EF4444',
              color: '#FFFFFF',
              padding: '12px 24px',
              borderRadius: 12,
              fontSize: 26,
              fontWeight: 900,
            }}
          >
            RAID IMMINENT
          </div>
        </div>
      </div>

      {/* 3. 10,000 FBI Agents Tactical Radar Matrix */}
      <div
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          border: '2px solid rgba(56, 189, 248, 0.3)',
          borderRadius: 28,
          padding: '32px 36px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 22 }}>
          <div style={{ color: '#38BDF8', fontSize: 26, fontWeight: 900, letterSpacing: 2 }}>
            DEPLOYMENT MATRIX // 1 DOT = 100 AGENTS
          </div>
          <div style={{ color: '#EF4444', fontSize: 48, fontWeight: 900, fontFamily: 'monospace' }}>
            {(Math.round(gridProgress) * 100).toLocaleString()} AGENTS
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(20, 1fr)',
            gap: 10,
          }}
        >
          {Array.from({ length: 100 }).map((_, idx) => {
            const active = idx < gridProgress;
            return (
              <div
                key={idx}
                style={{
                  height: 28,
                  borderRadius: 6,
                  backgroundColor: active ? '#EF4444' : 'rgba(148, 163, 184, 0.12)',
                  boxShadow: active ? '0 0 12px rgba(239, 68, 68, 0.65)' : 'none',
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// BEAT 2: FLOORPLAN BLUEPRINT & 3 RADAR ROOM LOCKS (EDITORIAL PAPER THEME)
// ============================================================================
const Beat2FloorplanRadarStage: React.FC<{ frame: number; fps: number; startFrame: number }> = ({
  frame,
  fps,
  startFrame,
}) => {
  const fVent = wordFrame('vent', fps, 10.5);
  const fOutlet = wordFrame('outlet', fps, 11.6);
  const fToilet = wordFrame('toilet', fps, 12.8);
  const fRadar = wordFrame('radar', fps, 14.2);

  const localFrame = frame - startFrame;
  const sweepAngle = (localFrame * 3.2) % 360;

  const targets = [
    {
      id: '01 // HVAC AIR VENT',
      room: 'NORTH DUCT',
      x: 250,
      y: 360,
      triggerFrame: fVent,
      stamp: 'FOUND: 4 MIN',
    },
    {
      id: '02 // FALSE WALL OUTLET',
      room: 'MASTER WALL',
      x: 710,
      y: 440,
      triggerFrame: fOutlet,
      stamp: 'FOUND: 6 MIN',
    },
    {
      id: '03 // CERAMIC TOILET TANK',
      room: 'BATHROOM BAY',
      x: 310,
      y: 820,
      triggerFrame: fToilet,
      stamp: 'FOUND: 9 MIN',
    },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 52px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      {/* Editorial Header */}
      <div>
        <div style={{ color: '#DC2626', fontSize: 24, fontWeight: 900, letterSpacing: 3 }}>
          STATISTICAL OUTCOME // 99% ELIMINATED
        </div>
        <div style={{ fontSize: 64, fontWeight: 900, color: '#0F172A', lineHeight: 1.08, marginTop: 6 }}>
          Why Amateur Spots Fail in{' '}
          <span style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', color: '#DC2626' }}>
            12 Minutes
          </span>
        </div>
      </div>

      {/* Architectural Floorplan Blueprint SVG */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 1080,
          backgroundColor: '#0F172A',
          borderRadius: 28,
          border: '6px solid #1E293B',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 960 1080">
          {/* Blueprint Room Walls */}
          <rect x="60" y="60" width="840" height="960" fill="none" stroke="#38BDF8" strokeWidth="6" />
          <line x1="480" y1="60" x2="480" y2="620" stroke="#38BDF8" strokeWidth="5" />
          <line x1="60" y1="620" x2="900" y2="620" stroke="#38BDF8" strokeWidth="5" />
          <line x1="540" y1="620" x2="540" y2="1020" stroke="#38BDF8" strokeWidth="5" />

          {/* Room Labels */}
          <text x="100" y="120" fill="rgba(56,189,248,0.5)" fontSize="24" fontFamily="monospace" fontWeight="700">
            SECTOR A // HVAC & LIVING
          </text>
          <text x="520" y="120" fill="rgba(56,189,248,0.5)" fontSize="24" fontFamily="monospace" fontWeight="700">
            SECTOR B // ELECTRICAL WALL
          </text>
          <text x="100" y="680" fill="rgba(56,189,248,0.5)" fontSize="24" fontFamily="monospace" fontWeight="700">
            SECTOR C // PLUMBING & BATH
          </text>
          <text x="580" y="680" fill="rgba(56,189,248,0.5)" fontSize="24" fontFamily="monospace" fontWeight="700">
            SECTOR D // ENTRY CORRIDOR
          </text>

          {/* Rotating GPR Radar Sweep Cone */}
          <g transform={`translate(480, 540) rotate(${sweepAngle})`}>
            <polygon points="0,0 -220,-600 220,-600" fill="rgba(239, 68, 68, 0.16)" />
            <line x1="0" y1="0" x2="0" y2="-600" stroke="#EF4444" strokeWidth="4" />
          </g>

          {/* Expanding GPR Sonar Rings on word 'radar' */}
          {frame >= fRadar &&
            [0, 1, 2].map((rIdx) => {
              const rProgress = ((frame - fRadar + rIdx * 12) % 45) / 45;
              return (
                <circle
                  key={rIdx}
                  cx="480"
                  cy="540"
                  r={rProgress * 460}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="5"
                  opacity={1 - rProgress}
                />
              );
            })}

          {/* 3 Word-Locked Target Locks */}
          {targets.map((t) => {
            const active = frame >= t.triggerFrame;
            if (!active) return null;
            const pop = spring({
              frame: frame - t.triggerFrame,
              fps,
              config: { damping: 11, stiffness: 200 },
            });
            return (
              <g key={t.id} transform={`translate(${t.x}, ${t.y}) scale(${pop})`}>
                <circle cx="0" cy="0" r="64" fill="rgba(239, 68, 68, 0.24)" stroke="#EF4444" strokeWidth="5" />
                <line x1="-85" y1="0" x2="85" y2="0" stroke="#EF4444" strokeWidth="3" />
                <line x1="0" y1="-85" x2="0" y2="85" stroke="#EF4444" strokeWidth="3" />
                <rect x="-135" y="-125" width="270" height="46" rx="8" fill="#EF4444" />
                <text x="0" y="-94" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900">
                  {t.id}
                </text>
                <rect x="-115" y="75" width="230" height="48" rx="10" fill="#FEF08A" stroke="#0F172A" strokeWidth="4" />
                <text x="0" y="107" textAnchor="middle" fill="#0F172A" fontSize="25" fontWeight="900">
                  {t.stamp}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

// ============================================================================
// BEAT 3: EXPLODED 3-LAYER MICRO-DRIVE SCHEMATIC (OBSIDIAN THEME)
// ============================================================================
const Beat3ExplodedDriveStage: React.FC<{ frame: number; fps: number; startFrame: number }> = ({
  frame,
  fps,
  startFrame,
}) => {
  const fHeat = wordFrame('heat', fps, 18.0);
  const fTrace = wordFrame('trace', fps, 19.0);
  const fBackyard = wordFrame('backyard', fps, 20.5);
  const fFreeze = wordFrame('freeze', fps, 21.6);

  const explode = spring({
    frame: frame - startFrame,
    fps,
    config: { damping: 14, stiffness: 120 },
  });

  const layers = [
    {
      num: '01',
      title: '24K GOLD RF SHELL',
      sub: 'Reflects 2.4GHz ground-penetrating radar',
      color: '#FACC15',
      active: true,
    },
    {
      num: '02',
      title: 'LITHIUM NAND CORE (+1.8°C)',
      sub: 'Emits continuous infrared micro-heat plume',
      color: '#EF4444',
      active: frame >= fHeat - 6,
    },
    {
      num: '03',
      title: 'EPOXY SOLDER FLUX',
      sub: 'Releases volatile molecules detected by K9 units',
      color: '#38BDF8',
      active: frame >= fTrace - 6,
    },
  ];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '40px 52px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      <div>
        <div style={{ color: '#EF4444', fontSize: 22, fontWeight: 800, letterSpacing: 3 }}>
          FORENSIC VULNERABILITY ANALYSIS
        </div>
        <div style={{ color: '#FFFFFF', fontSize: 58, fontWeight: 900, marginTop: 6 }}>
          3 Signatures You Cannot Hide
        </div>
      </div>

      {/* Exploded 3-Layer Stack */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        {layers.map((layer, idx) => {
          const offset = (idx - 1) * interpolate(explode, [0, 1], [0, 12]);
          return (
            <div
              key={layer.num}
              style={{
                backgroundColor: layer.active ? 'rgba(15, 23, 42, 0.95)' : 'rgba(15, 23, 42, 0.4)',
                border: `3px solid ${layer.active ? layer.color : '#334155'}`,
                borderRadius: 24,
                padding: '32px 36px',
                transform: `translateY(${offset}px)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: layer.active ? `0 16px 40px ${layer.color}26` : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 18,
                    backgroundColor: layer.color,
                    color: '#0F172A',
                    fontSize: 34,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'monospace',
                  }}
                >
                  {layer.num}
                </div>
                <div>
                  <div style={{ color: '#FFFFFF', fontSize: 36, fontWeight: 900 }}>{layer.title}</div>
                  <div style={{ color: '#94A3B8', fontSize: 24, fontWeight: 600, marginTop: 6 }}>
                    {layer.sub}
                  </div>
                </div>
              </div>
              <div
                style={{
                  color: layer.color,
                  fontFamily: 'monospace',
                  fontSize: 24,
                  fontWeight: 900,
                }}
              >
                {layer.active ? '[DETECTED]' : '[SCANNING]'}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Outdoor / Freezer Failure Pills */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div
          style={{
            backgroundColor: frame >= fBackyard ? 'rgba(239, 68, 68, 0.18)' : 'rgba(15,23,42,0.5)',
            border: `2px solid ${frame >= fBackyard ? '#EF4444' : '#334155'}`,
            borderRadius: 20,
            padding: '24px 28px',
          }}
        >
          <div style={{ color: '#FCA5A5', fontSize: 20, fontWeight: 800 }}>TRAP A // BACKYARD SOIL</div>
          <div style={{ color: '#FFFFFF', fontSize: 30, fontWeight: 900, marginTop: 6 }}>
            3D Soil Density Anomaly
          </div>
        </div>

        <div
          style={{
            backgroundColor: frame >= fFreeze ? 'rgba(56, 189, 248, 0.18)' : 'rgba(15,23,42,0.5)',
            border: `2px solid ${frame >= fFreeze ? '#38BDF8' : '#334155'}`,
            borderRadius: 20,
            padding: '24px 28px',
          }}
        >
          <div style={{ color: '#7DD3FC', fontSize: 20, fontWeight: 800 }}>TRAP B // BLOCK OF ICE</div>
          <div style={{ color: '#FFFFFF', fontSize: 30, fontWeight: 900, marginTop: 6 }}>
            FLIR Thermal Core Contrast
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// BEAT 4: 8X MAGNIFYING LOUPE & -6 FT DECOY SAFE (EDITORIAL PAPER THEME)
// ============================================================================
const Beat4DecoySafeLoupeStage: React.FC<{ frame: number; fps: number; startFrame: number }> = ({
  frame,
  fps,
  startFrame,
}) => {
  const fSafe = wordFrame('safe', fps, 27.2);
  const fTwenty = wordFrame('twenty', fps, 30.2);

  const loupeY = interpolate(frame, [startFrame, fSafe + 10], [260, 620], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const hoursBurned = Math.round(
    interpolate(frame, [fSafe, fTwenty + 15], [0, 20], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  );

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 52px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      <div>
        <div style={{ color: '#059669', fontSize: 24, fontWeight: 900, letterSpacing: 3 }}>
          THE 1% GRANDMASTER PLAYBOOK // STEP 01
        </div>
        <div style={{ fontSize: 62, fontWeight: 900, color: '#0F172A', lineHeight: 1.08, marginTop: 6 }}>
          Weaponize{' '}
          <span style={{ fontFamily: 'Georgia, serif', fontStyle: 'italic', color: '#059669' }}>
            False Positives
          </span>
        </div>
      </div>

      {/* Underground Sub-Surface Cross-Section Diagram */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 820,
          backgroundColor: '#0F172A',
          borderRadius: 28,
          border: '6px solid #1E293B',
          overflow: 'hidden',
        }}
      >
        <svg width="100%" height="100%" viewBox="0 0 960 820">
          {/* Patio Concrete Surface */}
          <rect x="0" y="140" width="960" height="45" fill="#475569" />
          <text x="40" y="120" fill="#38BDF8" fontSize="24" fontFamily="monospace" fontWeight="800">
            0.0 FT // REINFORCED CONCRETE PATIO SLAB
          </text>

          {/* Soil Depth Strata Lines */}
          {[300, 460, 620].map((yVal, idx) => (
            <g key={yVal}>
              <line x1="0" y1={yVal} x2="960" y2={yVal} stroke="rgba(148,163,184,0.22)" strokeDasharray="10 10" strokeWidth="3" />
              <text x="40" y={yVal - 14} fill="#94A3B8" fontSize="22" fontFamily="monospace" fontWeight="700">
                -{(idx + 1) * 2}.0 FT SUB-SURFACE
              </text>
            </g>
          ))}

          {/* 400-LB Decoy Steel Safe at -6.0 FT */}
          <g transform="translate(330, 520)">
            <rect x="0" y="0" width="300" height="210" rx="20" fill="#1E293B" stroke="#FACC15" strokeWidth="6" />
            <circle cx="150" cy="105" r="52" fill="none" stroke="#FACC15" strokeWidth="6" />
            <text x="150" y="255" textAnchor="middle" fill="#FDE047" fontSize="26" fontWeight="900">
              400 LB DECOY STEEL SAFE (EMPTY)
            </text>
          </g>

          {/* Animated 8X Optical Loupe Ring */}
          <g transform={`translate(480, ${loupeY})`}>
            <circle cx="0" cy="0" r="155" fill="rgba(16, 185, 129, 0.14)" stroke="#10B981" strokeWidth="8" />
            <rect x="-140" y="-195" width="280" height="44" rx="10" fill="#10B981" />
            <text x="0" y="-165" textAnchor="middle" fill="#0F172A" fontSize="22" fontWeight="900" fontFamily="monospace">
              GPR LOCK • ZOOM ×8
            </text>
          </g>
        </svg>
      </div>

      {/* FBI Time Drain Progress Meter */}
      <div
        style={{
          backgroundColor: '#0F172A',
          borderRadius: 24,
          padding: '28px 36px',
          color: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ color: '#34D399', fontSize: 20, fontWeight: 800, letterSpacing: 2 }}>
            EXCAVATION & DRILLING DELAY
          </div>
          <div style={{ fontSize: 44, fontWeight: 900, marginTop: 4 }}>
            {hoursBurned} / 24 HOURS BURNED
          </div>
        </div>
        <div
          style={{
            backgroundColor: '#10B981',
            color: '#0F172A',
            padding: '14px 28px',
            borderRadius: 14,
            fontSize: 32,
            fontWeight: 900,
          }}
        >
          83% TIME WASTED
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// BEAT 5: COMMANDER'S TACTICAL VEST BLIND SPOT (OBSIDIAN THEME)
// ============================================================================
const Beat5CommanderVestStage: React.FC<{ frame: number; fps: number; startFrame: number }> = ({
  frame,
  fps,
  startFrame,
}) => {
  const fBattery = wordFrame('battery', fps, 34.2);
  const fVest = wordFrame('vest', fps, 36.2);

  const lockPop = spring({
    frame: Math.max(0, frame - fVest),
    fps,
    config: { damping: 12, stiffness: 180 },
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '38px 52px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      <div>
        <div style={{ color: '#38BDF8', fontSize: 22, fontWeight: 800, letterSpacing: 3 }}>
          THE 1% GRANDMASTER PLAYBOOK // STEP 02
        </div>
        <div style={{ color: '#FFFFFF', fontSize: 56, fontWeight: 900, marginTop: 6 }}>
          The Moving Blind Spot
        </div>
      </div>

      {/* Tactical Vest Schematic + Lead Battery Callout */}
      <div
        style={{
          position: 'relative',
          height: 920,
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          border: '3px solid rgba(56, 189, 248, 0.35)',
          borderRadius: 28,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <svg width="880" height="840" viewBox="0 0 880 840">
          {/* Geometric Tactical Plate Carrier Vest Silhouette */}
          <path
            d="M 280 110 L 360 110 L 390 190 L 490 190 L 520 110 L 600 110 L 650 280 L 610 730 L 270 730 L 230 280 Z"
            fill="#1E293B"
            stroke="#38BDF8"
            strokeWidth="5"
          />
          {/* MOLLE Webbing Grid Lines */}
          {[340, 420, 500, 580].map((yLine) => (
            <line key={yLine} x1="280" y1={yLine} x2="600" y2={yLine} stroke="#334155" strokeWidth="8" strokeDasharray="36 14" />
          ))}

          {/* FBI Chest Patch */}
          <rect x="330" y="225" width="220" height="75" rx="10" fill="#0F172A" stroke="#FACC15" strokeWidth="4" />
          <text x="440" y="276" textAnchor="middle" fill="#FACC15" fontSize="44" fontWeight="900" fontFamily="monospace">
            FBI LEAD
          </text>

          {/* Clipped Radio Battery Pack on Chest */}
          <g transform={`translate(440, 460) scale(${frame >= fBattery - 5 ? 1.08 : 0.95})`}>
            <rect x="-110" y="-70" width="220" height="140" rx="18" fill="#064E3B" stroke="#10B981" strokeWidth="6" />
            <text x="0" y="-12" textAnchor="middle" fill="#A7F3D0" fontSize="22" fontWeight="800" fontFamily="monospace">
              LEAD-LINED BATTERY
            </text>
            <text x="0" y="28" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="900">
              $100M DRIVE INSIDE
            </text>
          </g>

          {/* Green Reticle Lock on word 'vest' */}
          {frame >= fVest && (
            <g transform={`translate(440, 460) scale(${lockPop})`}>
              <circle cx="0" cy="0" r="165" fill="none" stroke="#10B981" strokeWidth="6" strokeDasharray="18 10" />
              <rect x="-190" y="130" width="380" height="54" rx="12" fill="#10B981" />
              <text x="0" y="166" textAnchor="middle" fill="#0F172A" fontSize="26" fontWeight="900">
                THE HUNTER NEVER SEARCHES HIMSELF
              </text>
            </g>
          )}
        </svg>
      </div>

      <div
        style={{
          backgroundColor: 'rgba(16, 185, 129, 0.16)',
          border: '2px solid #10B981',
          borderRadius: 20,
          padding: '22px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ color: '#A7F3D0', fontSize: 24, fontWeight: 800, fontFamily: 'monospace' }}>
          RF & THERMAL SHIELDING: 100%
        </span>
        <span style={{ color: '#FFFFFF', fontSize: 28, fontWeight: 900 }}>
          STATUS: UNDETECTED
        </span>
      </div>
    </div>
  );
};

// ============================================================================
// BEAT 6: INTERACTIVE SPLIT VERDICT POLL (OBSIDIAN THEME)
// ============================================================================
const Beat6SplitVerdictStage: React.FC<{ frame: number; fps: number; startFrame: number }> = ({
  frame,
  fps,
  startFrame,
}) => {
  const fOptA = wordFrame('Option', fps, 41.0, 0);
  const fOptB = wordFrame('Option', fps, 42.5, 1);

  const popA = spring({ frame: Math.max(0, frame - fOptA + 8), fps, config: { damping: 12, stiffness: 170 } });
  const popB = spring({ frame: Math.max(0, frame - fOptB + 8), fps, config: { damping: 12, stiffness: 170 } });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '44px 52px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div style={{ color: '#10B981', fontSize: 24, fontWeight: 900, letterSpacing: 3 }}>
          24:00:00 EXPIRED // $100,000,000 UNLOCKED
        </div>
        <div style={{ color: '#FFFFFF', fontSize: 64, fontWeight: 900, marginTop: 10 }}>
          WHERE DO YOU HIDE IT?
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
        {/* Option A Card */}
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.96)',
            border: '4px solid #F59E0B',
            borderRadius: 28,
            padding: '40px 44px',
            transform: `scale(${popA})`,
            boxShadow: '0 20px 50px rgba(245, 158, 11, 0.22)',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              backgroundColor: '#F59E0B',
              color: '#0F172A',
              padding: '8px 24px',
              borderRadius: 10,
              fontSize: 24,
              fontWeight: 900,
            }}
          >
            OPTION A // THE SINKHOLE
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 46, fontWeight: 900, marginTop: 18 }}>
            6-Foot Patio Decoy Safe
          </div>
          <div style={{ color: '#CBD5E1', fontSize: 26, fontWeight: 600, marginTop: 8 }}>
            Burn 20 hours of FBI excavation time with heavy steel decoys.
          </div>
        </div>

        {/* Option B Card */}
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.96)',
            border: '4px solid #10B981',
            borderRadius: 28,
            padding: '40px 44px',
            transform: `scale(${popB})`,
            boxShadow: '0 20px 50px rgba(16, 185, 129, 0.22)',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              backgroundColor: '#10B981',
              color: '#0F172A',
              padding: '8px 24px',
              borderRadius: 10,
              fontSize: 24,
              fontWeight: 900,
            }}
          >
            OPTION B // THE BLIND SPOT
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 46, fontWeight: 900, marginTop: 18 }}>
            Commander's Vest Battery
          </div>
          <div style={{ color: '#CBD5E1', fontSize: 26, fontWeight: 600, marginTop: 8 }}>
            Clip the lead-shielded drive directly onto the lead investigator.
          </div>
        </div>
      </div>

      <div
        style={{
          backgroundColor: '#FACC15',
          color: '#0F172A',
          textAlign: 'center',
          padding: '24px',
          borderRadius: 20,
          fontSize: 32,
          fontWeight: 900,
          letterSpacing: 1.5,
        }}
      >
        COMMENT "A" OR "B" BELOW
      </div>
    </div>
  );
};

// ============================================================================
// UN-GLUEABLE FLEX-GAP CAPTION BAR (ROW 3 SAFE ZONE)
// ============================================================================
const TacticalCaptionBar: React.FC<{ frame: number; fps: number; isPaper: boolean }> = ({
  frame,
  fps,
  isPaper,
}) => {
  const currentSec = frame / fps;
  const activePage =
    PAGES.find((p) => frame >= p.startFrame && frame < p.endFrame) ||
    PAGES[PAGES.length - 1];

  if (!activePage) return null;

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: isPaper ? '#0F172A' : 'rgba(15, 23, 42, 0.94)',
        border: '2px solid rgba(255,255,255,0.14)',
        borderRadius: 26,
        padding: '26px 36px',
        boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 18,
        rowGap: 10,
      }}
    >
      {activePage.words.map((w, idx) => {
        const isCurrent = currentSec >= w.startSec && currentSec <= w.endSec + 0.04;
        return (
          <span
            key={idx}
            style={{
              display: 'inline-block',
              fontSize: 44,
              fontWeight: 900,
              textTransform: 'uppercase',
              color: isCurrent
                ? '#FACC15'
                : w.isHighlight
                ? '#38BDF8'
                : '#FFFFFF',
              transform: isCurrent ? 'scale(1.10)' : 'scale(1.0)',
              textShadow: isCurrent ? '0 0 24px rgba(250, 204, 21, 0.55)' : 'none',
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
