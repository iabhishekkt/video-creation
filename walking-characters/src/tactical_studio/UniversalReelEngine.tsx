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
import episodeSpec from '../data/active_episode.json';
import tsData from '../data/tactical_timestamps.json';
import captionPagesData from '../data/tactical_captions.json';
import { StylizedActor } from './StylizedActor';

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

const words: WordToken[] = tsData.words;
const captionPages: CaptionPage[] = captionPagesData as CaptionPage[];

// Millisecond-accurate word lookup (two-pass: exact match first, then startsWith)
export const getWordFrame = (
  targetWord: string,
  fps: number,
  fallbackSec: number,
  occurrence = 0
): number => {
  const cleanTarget = targetWord.replace(/[^\w]/g, '').toLowerCase();
  let count = 0;
  // Pass 1: exact match
  for (const w of words) {
    const cleanWord = w.text.replace(/[^\w]/g, '').toLowerCase();
    if (cleanWord === cleanTarget) {
      if (count === occurrence) {
        return Math.round(w.startSec * fps);
      }
      count++;
    }
  }
  // Pass 2: prefix match (e.g. "vent," -> "vent")
  count = 0;
  for (const w of words) {
    const cleanWord = w.text.replace(/[^\w]/g, '').toLowerCase();
    if (cleanWord.startsWith(cleanTarget)) {
      if (count === occurrence) {
        return Math.round(w.startSec * fps);
      }
      count++;
    }
  }
  return Math.round(fallbackSec * fps);
};

export const UniversalReelEngine: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Calculate beat boundary frames dynamically from words
  const beat1Start = 0;
  const beat2Start = getWordFrame('Ninety-nine', fps, 7.62);
  const beat3Start = getWordFrame('Even', fps, 16.02);
  const beat4Start = getWordFrame('win', fps, 24.2);
  const beat5Start = getWordFrame('Second', fps, 32.9);
  const beat6Start = getWordFrame('Where', fps, 42.44); // Exact word-locked timing: zero empty wait!

  // Determine active beat & theme
  let activeTheme = 'obsidian';
  let secCode = '// SEC_01 · THE $100M CONTRACT';
  let rightMetric = 'AGENTS: 10,000';

  if (frame >= beat6Start) {
    activeTheme = 'obsidian';
    secCode = '// SEC_06 · FINAL VERDICT';
    rightMetric = 'TIMER: 00:00:00';
  } else if (frame >= beat5Start) {
    activeTheme = 'obsidian';
    secCode = '// SEC_05 · THE BLIND SPOT';
    rightMetric = 'DISTANCE: 0.0M';
  } else if (frame >= beat4Start) {
    activeTheme = 'editorial_paper';
    secCode = '// SEC_04 · DECOY SINKHOLE';
    rightMetric = 'BURNED: 20 HRS';
  } else if (frame >= beat3Start) {
    activeTheme = 'obsidian';
    secCode = '// SEC_03 · THERMAL & K9 TRACE';
    rightMetric = 'DELTA: +1.8°C';
  } else if (frame >= beat2Start) {
    activeTheme = 'editorial_paper';
    secCode = '// SEC_02 · 99% FAILURE ZONES';
    rightMetric = 'AVG FAIL: 12M';
  }

  const isPaperTheme = activeTheme === 'editorial_paper';

  // Smooth cinematic camera breathing
  const camScale = interpolate(
    Math.sin((frame / fps) * Math.PI * 0.45),
    [-1, 1],
    [1.0, 1.018]
  );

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
            ? 'rgba(244, 241, 234, 0.96)'
            : 'rgba(7, 11, 20, 0.94)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: isPaperTheme ? '#EF4444' : '#38BDF8',
              boxShadow: isPaperTheme
                ? '0 0 12px #EF4444'
                : '0 0 12px #38BDF8',
            }}
          />
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: 2,
              color: isPaperTheme ? '#0F172A' : '#38BDF8',
            }}
          >
            {secCode}
          </span>
        </div>

        <div
          style={{
            padding: '8px 20px',
            borderRadius: 999,
            border: isPaperTheme ? '1.5px solid #0F172A' : '1.5px solid #EF4444',
            backgroundColor: isPaperTheme ? '#0F172A' : 'rgba(239,68,68,0.12)',
          }}
        >
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: 2,
              color: isPaperTheme ? '#F4F1EA' : '#F87171',
            }}
          >
            {rightMetric}
          </span>
        </div>
      </div>

      {/* ================================================================== */}
      {/* ROW 2 (130px - 1540px): ISOLATED 1410PX VISUAL STAGE              */}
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
        {frame < beat2Start && <Stage1BountyContract fps={fps} frame={frame} />}
        {frame >= beat2Start && frame < beat3Start && (
          <Stage2BlueprintRadar fps={fps} frame={frame} startFrame={beat2Start} />
        )}
        {frame >= beat3Start && frame < beat4Start && (
          <Stage3ForensicLayers fps={fps} frame={frame} startFrame={beat3Start} />
        )}
        {frame >= beat4Start && frame < beat5Start && (
          <Stage4UndergroundLoupe fps={fps} frame={frame} startFrame={beat4Start} />
        )}
        {frame >= beat5Start && frame < beat6Start && (
          <Stage5Confrontation fps={fps} frame={frame} startFrame={beat5Start} beat6Start={beat6Start} />
        )}
        {frame >= beat6Start && (
          <Stage6BinaryVerdict fps={fps} frame={frame} startFrame={beat6Start} />
        )}
      </div>

      {/* ================================================================== */}
      {/* ROW 3 (1540px - 1920px): PERMANENTLY FIXED CAPTION SAFE ZONE       */}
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
        <UniversalCaptionBar fps={fps} frame={frame} isPaper={isPaperTheme} />
      </div>

      {/* AUDIO TRACKS */}
      <Audio src={staticFile('audio/tactical_narration.wav')} volume={1.0} />
      <Audio src={staticFile('audio/tactical_soundscape.wav')} volume={0.75} />
    </AbsoluteFill>
  );
};

// ============================================================================
// STAGE 1: BOUNTY CONTRACT + INTEGRATED PANICKED PROTAGONIST
// ============================================================================
const Stage1BountyContract: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const cardScale = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });

  // Word-locked rolling counter
  const hundredFrame = getWordFrame('hundred', fps, 1.8);
  const rollProgress = interpolate(frame - hundredFrame, [0, 22], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const currentCount = Math.round(rollProgress * 100000000);
  const formattedCount = `$${currentCount.toLocaleString('en-US')}`;

  // 10,000 FBI agent grid
  const thousandFrame = getWordFrame('thousand', fps, 4.2);
  const agentActiveCount = Math.min(
    100,
    Math.max(0, Math.round(interpolate(frame - thousandFrame, [0, 25], [0, 100], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })))
  );

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '36px 48px',
        transform: `scale(${cardScale})`,
        transformOrigin: 'center center',
      }}
    >
      {/* TOP: CLASSIFIED BOUNTY CARD */}
      <div
        style={{
          backgroundColor: '#0B132B',
          border: '2px solid #FACC15',
          borderRadius: 24,
          padding: '24px 32px',
          boxShadow: '0 20px 60px rgba(250, 204, 21, 0.18)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 900,
              color: '#FACC15',
              letterSpacing: 2,
            }}
          >
            CLASSIFIED BOUNTY // TAX-FREE
          </span>
          <div
            style={{
              fontSize: 66,
              fontWeight: 900,
              letterSpacing: -1.5,
              color: '#FFFFFF',
              margin: '6px 0',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {formattedCount}
          </div>
          <span
            style={{
              fontSize: 19,
              fontWeight: 700,
              color: '#94A3B8',
              letterSpacing: 1,
            }}
          >
            TARGET ASSET: 24K GOLD CRYPTO MICRO-DRIVE
          </span>
        </div>

        {/* Vector Gold Micro-Drive Icon */}
        <div
          style={{
            width: 100,
            height: 120,
            backgroundColor: '#FACC15',
            borderRadius: 18,
            border: '3px solid #FEF08A',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 35px rgba(250, 204, 21, 0.55)',
          }}
        >
          <div
            style={{
              width: 48,
              height: 22,
              backgroundColor: '#FFFFFF',
              borderRadius: 6,
              marginBottom: 10,
              display: 'flex',
              gap: 8,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <div style={{ width: 8, height: 10, backgroundColor: '#0B132B' }} />
            <div style={{ width: 8, height: 10, backgroundColor: '#0B132B' }} />
          </div>
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
            <path
              d="M 5 13 L 9 17 L 19 7"
              stroke="#0B132B"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>

      {/* MIDDLE SPLIT ROW: PANICKED PROTAGONIST IN AVATAR POD + RAID TIMER */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '280px 1fr',
          gap: 24,
          alignItems: 'center',
        }}
      >
        {/* Left: Glass Pod with Stylized Panicked Protagonist holding Gold Drive */}
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(56, 189, 248, 0.45)',
            borderRadius: 24,
            padding: '16px 12px 10px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
          }}
        >
          <div
            style={{
              fontFamily: 'monospace',
              fontSize: 13,
              fontWeight: 800,
              color: '#38BDF8',
              letterSpacing: 1.5,
              marginBottom: 8,
            }}
          >
            // ASSET CARRIER
          </div>
          <StylizedActor
            role="protagonist"
            expression="sweat_panic"
            heldItem="gold_drive"
            lookX={Math.sin(frame * 0.1) * 0.7}
            lookY={0.3}
            scale={0.92}
          />
        </div>

        {/* Right: Head Start & Raid Imminent */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.88)',
              border: '2px solid rgba(239, 68, 68, 0.35)',
              borderRadius: 20,
              padding: '24px 28px',
            }}
          >
            <span
              style={{
                fontFamily: 'monospace',
                fontSize: 16,
                fontWeight: 900,
                color: '#EF4444',
                letterSpacing: 2,
              }}
            >
              HEAD START WINDOW
            </span>
            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: '#F87171',
                fontFamily: 'monospace',
                margin: '6px 0',
              }}
            >
              00 : 60 : 00
            </div>
            <div
              style={{
                display: 'inline-block',
                padding: '6px 16px',
                borderRadius: 8,
                backgroundColor: 'rgba(239, 68, 68, 0.22)',
                color: '#FCA5A5',
                fontSize: 14,
                fontWeight: 900,
                letterSpacing: 1.5,
              }}
            >
              RAID IMMINENT
            </div>
          </div>

          <div
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              border: '1.5px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 16,
              padding: '16px 20px',
            }}
          >
            <span style={{ fontSize: 16, fontWeight: 700, color: '#94A3B8' }}>
              PROTOCOL: 99% LOSE IN 12 MINUTES
            </span>
          </div>
        </div>
      </div>

      {/* BOTTOM: 10,000 AGENTS GRID */}
      <div
        style={{
          backgroundColor: '#0B132B',
          border: '2px solid rgba(56, 189, 248, 0.25)',
          borderRadius: 24,
          padding: '24px 32px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: 16,
            alignItems: 'baseline',
          }}
        >
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 18,
              fontWeight: 800,
              color: '#38BDF8',
              letterSpacing: 1.5,
            }}
          >
            DEPLOYMENT MATRIX // 1 DOT = 100 AGENTS
          </span>
          <span
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: '#EF4444',
              fontFamily: 'monospace',
            }}
          >
            {(agentActiveCount * 100).toLocaleString('en-US')} AGENTS
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(20, 1fr)',
            gap: 6,
          }}
        >
          {Array.from({ length: 100 }).map((_, i) => {
            const isActive = i < agentActiveCount;
            return (
              <div
                key={i}
                style={{
                  height: 20,
                  borderRadius: 5,
                  backgroundColor: isActive ? '#EF4444' : '#1E293B',
                  boxShadow: isActive ? '0 0 10px rgba(239, 68, 68, 0.6)' : 'none',
                  transition: 'background-color 0.1s ease',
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
// STAGE 2: BLUEPRINT RADAR + SWAT ENTRY SCANNER + SHOCKED PROTAGONIST
// ============================================================================
const Stage2BlueprintRadar: React.FC<{
  frame: number;
  fps: number;
  startFrame: number;
}> = ({ frame, fps, startFrame }) => {
  const relFrame = frame - startFrame;
  const stageSpring = spring({ frame: relFrame, fps, config: { damping: 14 } });

  const radarAngle = (relFrame * 5.5) % 360;

  const ventLock = relFrame >= getWordFrame('vent', fps, 10.5) - startFrame;
  const outletLock = relFrame >= getWordFrame('outlet', fps, 11.6) - startFrame;
  const toiletLock = relFrame >= getWordFrame('toilet', fps, 12.8) - startFrame;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 48px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transform: `scale(${stageSpring})`,
      }}
    >
      {/* HEADER WITH SHOCKED REACTION BADGE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: 20,
              fontWeight: 900,
              color: '#EF4444',
              letterSpacing: 2,
            }}
          >
            STATISTICAL OUTCOME // 99% ELIMINATED
          </span>
          <h2
            style={{
              fontSize: 54,
              fontWeight: 900,
              color: '#0F172A',
              margin: '8px 0 0 0',
              lineHeight: 1.15,
            }}
          >
            Why Amateur Spots Fail in{' '}
            <span style={{ color: '#EF4444', fontFamily: 'serif', fontStyle: 'italic' }}>
              12 Minutes
            </span>
          </h2>
        </div>

        {/* Reaction Pod: Protagonist shocked */}
        <div
          style={{
            backgroundColor: '#0F172A',
            border: '2px solid #EF4444',
            borderRadius: 18,
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          }}
        >
          <StylizedActor role="protagonist" expression="shock" scale={0.42} />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 11, fontWeight: 900, color: '#F87171', fontFamily: 'monospace' }}>
              CARRIER
            </span>
            <span style={{ fontSize: 13, fontWeight: 900, color: '#FFFFFF' }}>
              COMPROMISED
            </span>
          </div>
        </div>
      </div>

      {/* BLUEPRINT FLOORPLAN WITH ROTATING RADAR SWEEP & SWAT AGENT */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 820,
          backgroundColor: '#070E1E',
          borderRadius: 24,
          border: '3px solid #0284C7',
          boxShadow: '0 24px 60px rgba(2, 132, 199, 0.22)',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gridTemplateRows: '1fr 1fr',
          padding: 24,
          gap: 16,
        }}
      >
        {/* ROTATING RADAR SWEEP BEAM */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `conic-gradient(from ${radarAngle}deg at 50% 50%, rgba(239, 68, 68, 0.35) 0deg, transparent 65deg, transparent 360deg)`,
          }}
        />

        {/* SECTOR A: HVAC AIR VENT */}
        <div
          style={{
            border: '2px solid #0284C7',
            borderRadius: 16,
            padding: 18,
            position: 'relative',
            backgroundColor: 'rgba(2, 132, 199, 0.05)',
          }}
        >
          <span style={{ fontFamily: 'monospace', fontSize: 15, color: '#38BDF8', fontWeight: 800 }}>
            SECTOR A // HVAC & LIVING
          </span>
          {ventLock && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                01 // HVAC AIR VENT
              </div>
              <svg width="90" height="90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" stroke="#EF4444" strokeWidth="3" fill="none" />
                <line x1="50" y1="5" x2="50" y2="95" stroke="#EF4444" strokeWidth="2.5" />
                <line x1="5" y1="50" x2="95" y2="50" stroke="#EF4444" strokeWidth="2.5" />
              </svg>
              <div
                style={{
                  backgroundColor: '#FEF08A',
                  color: '#0F172A',
                  padding: '4px 12px',
                  borderRadius: 6,
                  fontSize: 16,
                  fontWeight: 900,
                }}
              >
                FOUND: 4 MIN
              </div>
            </div>
          )}
        </div>

        {/* SECTOR B: WALL OUTLET */}
        <div
          style={{
            border: '2px solid #0284C7',
            borderRadius: 16,
            padding: 18,
            position: 'relative',
            backgroundColor: 'rgba(2, 132, 199, 0.05)',
          }}
        >
          <span style={{ fontFamily: 'monospace', fontSize: 15, color: '#38BDF8', fontWeight: 800 }}>
            SECTOR B // ELECTRICAL WALL
          </span>
          {outletLock && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                02 // FALSE WALL OUTLET
              </div>
              <svg width="90" height="90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" stroke="#EF4444" strokeWidth="3" fill="none" />
                <line x1="50" y1="5" x2="50" y2="95" stroke="#EF4444" strokeWidth="2.5" />
                <line x1="5" y1="50" x2="95" y2="50" stroke="#EF4444" strokeWidth="2.5" />
              </svg>
              <div
                style={{
                  backgroundColor: '#FEF08A',
                  color: '#0F172A',
                  padding: '4px 12px',
                  borderRadius: 6,
                  fontSize: 16,
                  fontWeight: 900,
                }}
              >
                FOUND: 6 MIN
              </div>
            </div>
          )}
        </div>

        {/* SECTOR C: TOILET TANK */}
        <div
          style={{
            border: '2px solid #0284C7',
            borderRadius: 16,
            padding: 18,
            position: 'relative',
            backgroundColor: 'rgba(2, 132, 199, 0.05)',
          }}
        >
          <span style={{ fontFamily: 'monospace', fontSize: 15, color: '#38BDF8', fontWeight: 800 }}>
            SECTOR C // PLUMBING & BATH
          </span>
          {toiletLock && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  padding: '6px 14px',
                  borderRadius: 8,
                  fontSize: 16,
                  fontWeight: 900,
                  marginBottom: 8,
                }}
              >
                03 // TOILET TANK
              </div>
              <svg width="90" height="90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" stroke="#EF4444" strokeWidth="3" fill="none" />
                <line x1="50" y1="5" x2="50" y2="95" stroke="#EF4444" strokeWidth="2.5" />
                <line x1="5" y1="50" x2="95" y2="50" stroke="#EF4444" strokeWidth="2.5" />
              </svg>
              <div
                style={{
                  backgroundColor: '#FEF08A',
                  color: '#0F172A',
                  padding: '4px 12px',
                  borderRadius: 6,
                  fontSize: 16,
                  fontWeight: 900,
                }}
              >
                FOUND: 11 MIN
              </div>
            </div>
          )}
        </div>

        {/* SECTOR D: ENTRY CORRIDOR WITH ACTIVE SWAT AGENT SCANNING */}
        <div
          style={{
            border: '2px solid #0284C7',
            borderRadius: 16,
            padding: 18,
            position: 'relative',
            backgroundColor: 'rgba(2, 132, 199, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontFamily: 'monospace', fontSize: 15, color: '#38BDF8', fontWeight: 800 }}>
            SECTOR D // ENTRY CORRIDOR
          </span>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <StylizedActor role="swat_agent" scale={0.78} />
          </div>
        </div>
      </div>

      <div style={{ height: 10 }} />
    </div>
  );
};

// ============================================================================
// STAGE 3: FORENSIC 3-LAYER SCHEMATIC
// ============================================================================
const Stage3ForensicLayers: React.FC<{
  frame: number;
  fps: number;
  startFrame: number;
}> = ({ frame, fps, startFrame }) => {
  const relFrame = frame - startFrame;
  const stageSpring = spring({ frame: relFrame, fps, config: { damping: 14 } });

  const layer1Active = relFrame >= getWordFrame('lithium', fps, 16.5) - startFrame;
  const layer2Active = relFrame >= getWordFrame('heat', fps, 18.0) - startFrame;
  const layer3Active = relFrame >= getWordFrame('chemical', fps, 19.2) - startFrame;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 48px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transform: `scale(${stageSpring})`,
      }}
    >
      <div>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 20,
            fontWeight: 900,
            color: '#EF4444',
            letterSpacing: 2,
          }}
        >
          FORENSIC VULNERABILITY ANALYSIS
        </span>
        <h2
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: '#FFFFFF',
            margin: '8px 0 0 0',
          }}
        >
          3 Signatures You Cannot Hide
        </h2>
      </div>

      {/* 3 EXPLODED SCHEMATIC CARDS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Layer 1: RF Shell */}
        <div
          style={{
            backgroundColor: '#0F172A',
            border: `2px solid ${layer1Active ? '#FACC15' : 'rgba(255,255,255,0.14)'}`,
            borderRadius: 20,
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: layer1Active ? '0 10px 40px rgba(250, 204, 21, 0.2)' : 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 14,
                backgroundColor: '#FACC15',
                color: '#0F172A',
                fontWeight: 900,
                fontSize: 24,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              01
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#FFFFFF' }}>
                24K GOLD RF SHELL
              </div>
              <div style={{ fontSize: 18, color: '#94A3B8', marginTop: 4 }}>
                Reflects 2.4GHz ground-penetrating radar
              </div>
            </div>
          </div>
          <span style={{ fontFamily: 'monospace', color: '#FACC15', fontWeight: 900, fontSize: 18 }}>
            [DETECTED]
          </span>
        </div>

        {/* Layer 2: Lithium Micro-Heat */}
        <div
          style={{
            backgroundColor: '#0F172A',
            border: `2px solid ${layer2Active ? '#EF4444' : 'rgba(255,255,255,0.14)'}`,
            borderRadius: 20,
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: layer2Active ? '0 10px 40px rgba(239, 68, 68, 0.25)' : 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 14,
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 24,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              02
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#FFFFFF' }}>
                LITHIUM NAND CORE (+1.8°C)
              </div>
              <div style={{ fontSize: 18, color: '#94A3B8', marginTop: 4 }}>
                Emits continuous infrared micro-heat plume
              </div>
            </div>
          </div>
          <span style={{ fontFamily: 'monospace', color: '#EF4444', fontWeight: 900, fontSize: 18 }}>
            [DETECTED]
          </span>
        </div>

        {/* Layer 3: Chemical Solder Flux */}
        <div
          style={{
            backgroundColor: '#0F172A',
            border: `2px solid ${layer3Active ? '#38BDF8' : 'rgba(255,255,255,0.14)'}`,
            borderRadius: 20,
            padding: '24px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: layer3Active ? '0 10px 40px rgba(56, 189, 248, 0.2)' : 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div
              style={{
                width: 58,
                height: 58,
                borderRadius: 14,
                backgroundColor: '#38BDF8',
                color: '#0F172A',
                fontWeight: 900,
                fontSize: 24,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              03
            </div>
            <div>
              <div style={{ fontSize: 26, fontWeight: 900, color: '#FFFFFF' }}>
                EPOXY SOLDER FLUX
              </div>
              <div style={{ fontSize: 18, color: '#94A3B8', marginTop: 4 }}>
                Releases volatile molecules detected by K9 units
              </div>
            </div>
          </div>
          <span style={{ fontFamily: 'monospace', color: '#38BDF8', fontWeight: 900, fontSize: 18 }}>
            [DETECTED]
          </span>
        </div>
      </div>

      {/* DUAL TRAP ANOMALY BOXES */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            border: '1.5px solid rgba(255,255,255,0.12)',
            borderRadius: 16,
            padding: '20px 24px',
          }}
        >
          <div style={{ fontSize: 14, color: '#F87171', fontWeight: 900, letterSpacing: 1.5 }}>
            TRAP A // BACKYARD SOIL
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#FFFFFF', marginTop: 6 }}>
            3D Soil Density Anomaly
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            border: '1.5px solid rgba(255,255,255,0.12)',
            borderRadius: 16,
            padding: '20px 24px',
          }}
        >
          <div style={{ fontSize: 14, color: '#38BDF8', fontWeight: 900, letterSpacing: 1.5 }}>
            TRAP B // BLOCK OF ICE
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#FFFFFF', marginTop: 6 }}>
            FLIR Thermal Core Contrast
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// STAGE 4: UNDERGROUND LOUPE + SURFACE SWAT SCANNER
// ============================================================================
const Stage4UndergroundLoupe: React.FC<{
  frame: number;
  fps: number;
  startFrame: number;
}> = ({ frame, fps, startFrame }) => {
  const relFrame = frame - startFrame;
  const stageSpring = spring({ frame: relFrame, fps, config: { damping: 14 } });

  // Magnifying loupe pulse
  const loupeScale = 1.0 + Math.sin(relFrame * 0.12) * 0.06;

  // Surface SWAT scanner pacing back and forth
  const swatX = 140 + Math.sin(relFrame * 0.08) * 110;

  // Time burned counter (0 to 20 hours)
  const twentyFrame = getWordFrame('twenty', fps, 30.2);
  const burnProgress = interpolate(frame - twentyFrame, [0, 24], [0, 20], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 48px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transform: `scale(${stageSpring})`,
      }}
    >
      <div>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 20,
            fontWeight: 900,
            color: '#059669',
            letterSpacing: 2,
          }}
        >
          THE 1% GRANDMASTER PLAYBOOK // STEP 01
        </span>
        <h2
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: '#0F172A',
            margin: '8px 0 0 0',
          }}
        >
          Weaponize{' '}
          <span style={{ color: '#059669', fontFamily: 'serif', fontStyle: 'italic' }}>
            False Positives
          </span>
        </h2>
      </div>

      {/* STRATIGRAPHY CROSS-SECTION */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 820,
          backgroundColor: '#0B132B',
          borderRadius: 24,
          border: '3px solid #1E293B',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '24px 32px',
        }}
      >
        {/* SURFACE SLAB WITH SWAT SCANNER AGENT */}
        <div style={{ position: 'relative' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontFamily: 'monospace',
              fontSize: 16,
              color: '#38BDF8',
              fontWeight: 800,
              marginBottom: 8,
            }}
          >
            <span>0.0 FT // REINFORCED CONCRETE PATIO SLAB</span>
          </div>
          <div
            style={{
              width: '100%',
              height: 36,
              backgroundColor: '#334155',
              borderRadius: 8,
            }}
          />

          {/* SWAT Agent scanning from surface above the safe */}
          <div
            style={{
              position: 'absolute',
              top: -85,
              left: swatX,
              transform: 'scale(0.68)',
            }}
          >
            <StylizedActor role="swat_agent" />
          </div>
        </div>

        {/* SUB-SURFACE STRATA */}
        <div
          style={{
            borderTop: '2px dashed #475569',
            paddingTop: 12,
            fontFamily: 'monospace',
            fontSize: 16,
            color: '#64748B',
          }}
        >
          -2.0 FT SUB-SURFACE
        </div>

        <div
          style={{
            borderTop: '2px dashed #475569',
            paddingTop: 12,
            fontFamily: 'monospace',
            fontSize: 16,
            color: '#64748B',
          }}
        >
          -4.0 FT SUB-SURFACE
        </div>

        {/* 6 FEET UNDERGROUND: BURIED DECOY STEEL SAFE & 8X LOUPE */}
        <div
          style={{
            borderTop: '2px dashed #475569',
            paddingTop: 12,
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              fontFamily: 'monospace',
              fontSize: 16,
              color: '#64748B',
              width: '100%',
              marginBottom: 12,
            }}
          >
            -6.0 FT SUB-SURFACE
          </div>

          {/* 400 LB Decoy Safe Box */}
          <div
            style={{
              width: 260,
              height: 160,
              backgroundColor: 'rgba(15, 23, 42, 0.95)',
              border: '4px solid #FACC15',
              borderRadius: 18,
              boxShadow: '0 0 50px rgba(250, 204, 21, 0.35)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <div
              style={{
                width: 90,
                height: 90,
                borderRadius: '50%',
                border: '4px solid #FACC15',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#FACC15' }} />
            </div>
            <span
              style={{
                fontSize: 18,
                fontWeight: 900,
                color: '#FACC15',
                marginTop: 10,
                letterSpacing: 1,
              }}
            >
              400 LB DECOY STEEL SAFE (EMPTY)
            </span>

            {/* Magnifying Loupe Overlay */}
            <div
              style={{
                position: 'absolute',
                inset: -20,
                borderRadius: '50%',
                border: '4px solid #10B981',
                boxShadow: '0 0 40px rgba(16, 185, 129, 0.65)',
                transform: `scale(${loupeScale})`,
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'center',
                paddingTop: 10,
              }}
            >
              <div
                style={{
                  backgroundColor: '#10B981',
                  color: '#0F172A',
                  fontSize: 13,
                  fontWeight: 900,
                  padding: '3px 10px',
                  borderRadius: 6,
                  letterSpacing: 1,
                }}
              >
                GPR LOCK • ZOOM ×8
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DELAY TIME BURNED PROGRESS BAR */}
      <div
        style={{
          backgroundColor: '#0F172A',
          border: '2px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 20,
          padding: '24px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <span style={{ fontFamily: 'monospace', fontSize: 16, color: '#38BDF8', fontWeight: 800 }}>
            EXCAVATION & DRILLING DELAY
          </span>
          <div style={{ fontSize: 44, fontWeight: 900, color: '#FFFFFF', marginTop: 4 }}>
            {Math.round(burnProgress)} / 24 HOURS BURNED
          </div>
        </div>
        <div
          style={{
            padding: '12px 24px',
            borderRadius: 12,
            backgroundColor: '#10B981',
            color: '#0F172A',
            fontSize: 22,
            fontWeight: 900,
            letterSpacing: 1,
          }}
        >
          83% TIME WASTED
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// STAGE 5: CHARACTER CONFRONTATION (PROTAGONIST SMIRK vs FBI COMMANDER)
// ============================================================================
const Stage5Confrontation: React.FC<{
  frame: number;
  fps: number;
  startFrame: number;
  beat6Start: number;
}> = ({ frame, fps, startFrame, beat6Start }) => {
  const relFrame = frame - startFrame;
  const stageSpring = spring({ frame: relFrame, fps, config: { damping: 14 } });

  // Battery clip animation: slides across and clips to vest
  const vestFrame = getWordFrame('vest', fps, 36.2);
  const hasClipped = frame >= vestFrame;
  const clipProgress = interpolate(frame - vestFrame, [-15, 0], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Stamp animation on Twenty-four hours expiration (00:40–00:42)
  const twentyFourFrame = getWordFrame('Twenty-four', fps, 39.8);
  const showVictoryStamp = frame >= twentyFourFrame && frame < beat6Start;
  const stampSpring = spring({
    frame: frame - twentyFourFrame,
    fps,
    config: { damping: 10, stiffness: 200 },
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 48px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transform: `scale(${stageSpring})`,
        position: 'relative',
      }}
    >
      <div>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 20,
            fontWeight: 900,
            color: '#38BDF8',
            letterSpacing: 2,
          }}
        >
          THE 1% GRANDMASTER PLAYBOOK // STEP 02
        </span>
        <h2
          style={{
            fontSize: 56,
            fontWeight: 900,
            color: '#FFFFFF',
            margin: '8px 0 0 0',
          }}
        >
          The Moving Blind Spot
        </h2>
      </div>

      {/* MAIN CONFRONTATION ARENA: PROTAGONIST vs FBI COMMANDER */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 760,
          backgroundColor: '#0B132B',
          borderRadius: 24,
          border: '3px solid rgba(56, 189, 248, 0.35)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          padding: '0 30px',
        }}
      >
        {/* LEFT: PROTAGONIST (SMIRKING) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div
            style={{
              padding: '6px 16px',
              borderRadius: 8,
              backgroundColor: 'rgba(56, 189, 248, 0.18)',
              color: '#38BDF8',
              fontFamily: 'monospace',
              fontSize: 14,
              fontWeight: 900,
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            // TARGET ASSET
          </div>
          <StylizedActor
            role="protagonist"
            expression="smirk"
            heldItem={!hasClipped ? 'battery' : undefined}
            lookX={0.9}
            lookY={-0.2}
            scale={1.12}
          />
        </div>

        {/* ANIMATED CLIPPING BATTERY PACK TRAVELING ACROSS */}
        {!hasClipped && clipProgress > 0 && (
          <div
            style={{
              position: 'absolute',
              top: '48%',
              left: `${interpolate(clipProgress, [0, 1], [30, 64])}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 35,
            }}
          >
            <div
              style={{
                width: 60,
                height: 75,
                backgroundColor: '#047857',
                border: '3px solid #34D399',
                borderRadius: 10,
                boxShadow: '0 0 30px rgba(52, 211, 153, 0.75)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#A7F3D0',
                fontSize: 10,
                fontWeight: 900,
                fontFamily: 'monospace',
              }}
            >
              LEAD $100M
            </div>
          </div>
        )}

        {/* RIGHT: FBI COMMANDER (WITH CLIPPED BATTERY ON VEST) */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
          <div
            style={{
              padding: '6px 16px',
              borderRadius: 8,
              backgroundColor: 'rgba(239, 68, 68, 0.18)',
              color: '#F87171',
              fontFamily: 'monospace',
              fontSize: 14,
              fontWeight: 900,
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            // SEARCH COMMANDER
          </div>
          <StylizedActor
            role="fbi_commander"
            lookX={-0.8}
            lookY={0.1}
            scale={1.3}
          />

          {/* Snapped battery pack on Commander's chest */}
          {hasClipped && (
            <div
              style={{
                position: 'absolute',
                top: 250,
                left: 110,
                width: 62,
                height: 78,
                backgroundColor: '#047857',
                border: '3px solid #34D399',
                borderRadius: 10,
                boxShadow: '0 0 35px rgba(52, 211, 153, 0.85)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 25,
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 900, color: '#A7F3D0', fontFamily: 'monospace' }}>
                LEAD-LINED
              </span>
              <span style={{ fontSize: 9, fontWeight: 900, color: '#FFFFFF', fontFamily: 'monospace' }}>
                $100M SECURED
              </span>
            </div>
          )}
        </div>
      </div>

      {/* UNCLIPPED CALLOUT BANNER (Guaranteed < 820px) */}
      <div
        style={{
          width: '100%',
          maxWidth: 820,
          margin: '0 auto',
          backgroundColor: '#064E3B',
          border: '2px solid #34D399',
          borderRadius: 16,
          padding: '16px 24px',
          textAlign: 'center',
          boxShadow: '0 10px 40px rgba(52, 211, 153, 0.3)',
        }}
      >
        <div
          style={{
            fontSize: 27,
            fontWeight: 900,
            letterSpacing: 1.5,
            color: '#A7F3D0',
            textTransform: 'uppercase',
          }}
        >
          THE HUNTER NEVER SEARCHES HIMSELF
        </div>
      </div>

      {/* SHIELDING TELEMETRY CARD */}
      <div
        style={{
          backgroundColor: '#0F172A',
          border: '2px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 20,
          padding: '20px 32px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span style={{ fontFamily: 'monospace', fontSize: 18, color: '#34D399', fontWeight: 800 }}>
          RF & THERMAL SHIELDING: 100%
        </span>
        <span style={{ fontFamily: 'monospace', fontSize: 20, color: '#FFFFFF', fontWeight: 900 }}>
          STATUS: UNDETECTED
        </span>
      </div>

      {/* CELEBRATORY GREEN VICTORY STAMP (00:40–00:42) */}
      {showVictoryStamp && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            transform: `scale(${stampSpring}) rotate(-8deg)`,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(6, 78, 59, 0.94)',
              border: '6px solid #10B981',
              borderRadius: 30,
              padding: '36px 54px',
              textAlign: 'center',
              boxShadow: '0 0 90px rgba(16, 185, 129, 0.9)',
            }}
          >
            <div style={{ fontSize: 52, fontWeight: 900, color: '#34D399', letterSpacing: 2 }}>
              24:00:00 EXPIRED
            </div>
            <div style={{ fontSize: 64, fontWeight: 900, color: '#FFFFFF', marginTop: 8 }}>
              $100M BOUNTY WON!
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// STAGE 6: BINARY VERDICT CHOICE (OPTION A vs OPTION B)
// ============================================================================
const Stage6BinaryVerdict: React.FC<{
  frame: number;
  fps: number;
  startFrame: number;
}> = ({ frame, fps, startFrame }) => {
  const relFrame = frame - startFrame;
  const stageSpring = spring({ frame: relFrame, fps, config: { damping: 14 } });

  // Word-locked options (Option A springs on first "Option", Option B on second "Option")
  const optAFrame = getWordFrame('Option', fps, 43.0, 0);
  const optBFrame = getWordFrame('Option', fps, 45.0, 1);

  const optASpring = spring({
    frame: frame - optAFrame,
    fps,
    config: { damping: 12, stiffness: 140 },
  });
  const optBSpring = spring({
    frame: frame - optBFrame,
    fps,
    config: { damping: 12, stiffness: 140 },
  });

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '36px 48px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transform: `scale(${stageSpring})`,
      }}
    >
      <div>
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: 20,
            fontWeight: 900,
            color: '#10B981',
            letterSpacing: 2,
          }}
        >
          24:00:00 EXPIRED // $100,000,000 UNLOCKED
        </span>
        <h2
          style={{
            fontSize: 60,
            fontWeight: 900,
            color: '#FFFFFF',
            margin: '8px 0 0 0',
          }}
        >
          WHERE DO YOU HIDE IT?
        </h2>
      </div>

      {/* DUAL INTERACTIVE CHOICE CARDS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
        {/* OPTION A: 6-FOOT PATIO DECOY SAFE */}
        <div
          style={{
            backgroundColor: '#0F172A',
            border: '3px solid #F97316',
            borderRadius: 24,
            padding: '28px 36px',
            transform: `scale(${optASpring})`,
            boxShadow: '0 16px 50px rgba(249, 115, 22, 0.25)',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 8,
              backgroundColor: '#F97316',
              color: '#0F172A',
              fontWeight: 900,
              fontSize: 16,
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            OPTION A // THE SINKHOLE
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>
            6-Foot Patio Decoy Safe
          </div>
          <div style={{ fontSize: 20, color: '#CBD5E1', marginTop: 8 }}>
            Burn 20 hours of FBI excavation time with heavy steel decoys.
          </div>
        </div>

        {/* OPTION B: COMMANDER'S VEST BATTERY */}
        <div
          style={{
            backgroundColor: '#0F172A',
            border: '3px solid #10B981',
            borderRadius: 24,
            padding: '28px 36px',
            transform: `scale(${optBSpring})`,
            boxShadow: '0 16px 50px rgba(16, 185, 129, 0.25)',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '6px 18px',
              borderRadius: 8,
              backgroundColor: '#10B981',
              color: '#0F172A',
              fontWeight: 900,
              fontSize: 16,
              letterSpacing: 1.5,
              marginBottom: 12,
            }}
          >
            OPTION B // THE BLIND SPOT
          </div>
          <div style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>
            Commander's Vest Battery
          </div>
          <div style={{ fontSize: 20, color: '#CBD5E1', marginTop: 8 }}>
            Clip the lead-shielded drive directly onto the lead investigator.
          </div>
        </div>
      </div>

      {/* HIGH CONTRAST CTA BUTTON */}
      <div
        style={{
          width: '100%',
          backgroundColor: '#FACC15',
          borderRadius: 20,
          padding: '22px 0',
          textAlign: 'center',
          boxShadow: '0 12px 40px rgba(250, 204, 21, 0.35)',
        }}
      >
        <span
          style={{
            fontSize: 26,
            fontWeight: 900,
            color: '#0F172A',
            letterSpacing: 2,
            fontFamily: 'monospace',
          }}
        >
          COMMENT "A" OR "B" BELOW
        </span>
      </div>
    </div>
  );
};

// ============================================================================
// PERMANENTLY FIXED CAPTION COMPONENT (ZERO OVERLAPS, ZERO HYPHEN CLIPS)
// ============================================================================
const UniversalCaptionBar: React.FC<{
  frame: number;
  fps: number;
  isPaper: boolean;
}> = ({ frame, fps, isPaper }) => {
  const currentSec = frame / fps;

  // Active page lookup
  const activePage =
    captionPages.find((p) => frame >= p.startFrame && frame < p.endFrame) ||
    captionPages.find((p) => currentSec >= p.startSec && currentSec <= p.endSec) ||
    captionPages[0];

  if (!activePage) return null;

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: isPaper ? '#0F172A' : 'rgba(15, 23, 42, 0.94)',
        border: '2px solid rgba(255,255,255,0.14)',
        borderRadius: 26,
        padding: '24px 36px',
        boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 24, // Increased from 18px to guarantee space
        rowGap: 12,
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
              // Reduced scale from 1.10 to 1.04 and added margin: '0 8px' to eliminate word touch on hyphens!
              transform: isCurrent ? 'scale(1.04)' : 'scale(1.0)',
              margin: isCurrent ? '0 8px' : '0 2px',
              textShadow: isCurrent ? '0 0 20px rgba(250, 204, 21, 0.55)' : 'none',
              transition: 'transform 0.08s ease, color 0.08s ease',
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
