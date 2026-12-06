import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  Audio,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  spring,
} from 'remotion';
import specData from '../data/episode_zero_hour.json';
import captionPagesData from '../data/zh_caption_pages.json';
import tsData from '../data/zh_timestamps.json';
import {
  ArchitecturalStreet,
  ArchitecturalHallway,
  ArchitecturalServerRoom,
} from '../components/environment/VectorRoomEnvironments';
import {
  SmartphoneBankAlertStage,
  GpsCorridorRadarStage,
  ServerDrainTerminalStage,
} from '../components/viral/ThrillerMotionStages';
import { TopHudBar } from '../components/viral/ViralStoryEngine';

interface CaptionWord {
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
  words: CaptionWord[];
}

export const ZeroHourMasterComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeSec = frame / fps;
  const spec = specData;
  const captionPages = captionPagesData as CaptionPage[];
  const totalFrames = Math.round(spec.totalDurationSec * fps);

  // Active Caption Page
  const activePage = captionPages.find(
    (p) => frame >= p.startFrame && frame < p.endFrame
  );

  return (
    <AbsoluteFill
      style={{
        width: 1080,
        height: 1920,
        backgroundColor: '#05070E',
        overflow: 'hidden',
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* ============================================================== */}
      {/* ZONE A: TOP HUD SAFE ZONE (y: 0 to 200px)                      */}
      {/* ============================================================== */}
      {spec.beats.map((beat) => {
        const fromFrame = Math.round(beat.startSec * fps);
        const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));
        return (
          <Sequence key={`hud-${beat.id}`} from={fromFrame} durationInFrames={durationFrames}>
            <TopHudBar
              mode="double_tomorrow"
              col1Label={beat.hud.col1.label}
              col1Val={beat.hud.col1.value}
              col2Label={beat.hud.col2.label}
              col2Val={beat.hud.col2.value}
              col3Label={beat.hud.col3.label}
              col3Val={beat.hud.col3.value}
              popBadge={beat.hud.popBadge}
            />
          </Sequence>
        );
      })}

      {/* ============================================================== */}
      {/* ZONE B: PRIMARY VISUAL STAGE (y: 200px to 1540px)              */}
      {/* ============================================================== */}
      <div
        id="zone-b-visual-stage"
        style={{
          position: 'absolute',
          top: 200,
          left: 0,
          width: 1080,
          height: 1340,
          zIndex: 10,
          overflow: 'hidden',
        }}
      >
        {spec.beats.map((beat) => {
          const fromFrame = Math.round(beat.startSec * fps);
          const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));

          return (
            <Sequence key={`stage-${beat.id}`} from={fromFrame} durationInFrames={durationFrames}>
              <ThrillerStageBeat beat={beat} durationFrames={durationFrames} />
            </Sequence>
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* ZONE C: KINETIC DETERMINISTIC CAPTION STREAM (y: 1540 to 1920) */}
      {/* ============================================================== */}
      {activePage && (
        <div
          style={{
            position: 'absolute',
            bottom: 85,
            left: '50%',
            transform: 'translateX(-50%)',
            maxWidth: 960,
            width: '92%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(9, 13, 22, 0.95)',
            border: '2px solid rgba(255, 255, 255, 0.18)',
            borderRadius: 24,
            padding: '16px 28px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9)',
            zIndex: 80,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              alignItems: 'center',
              rowGap: 8,
              columnGap: 14,
            }}
          >
            {activePage.words.map((w, idx) => {
              const isActive = currentTimeSec >= w.startSec && currentTimeSec <= w.endSec;
              let textColor = '#FFFFFF';
              if (isActive) {
                textColor = '#FACC15'; // Electric Gold active syllable pulse
              } else if (w.isHighlight) {
                textColor = '#38BDF8'; // Electric Cyan trigger highlight
              }

              return (
                <span
                  key={idx}
                  style={{
                    display: 'inline-block',
                    margin: '0 0.12em',
                    color: textColor,
                    fontSize: 40,
                    fontWeight: 900,
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                    textShadow: isActive
                      ? '0 0 20px rgba(250, 204, 21, 0.9), 0 2px 4px #000'
                      : '0 2px 8px rgba(0,0,0,0.95)',
                    transform: isActive ? 'scale(1.10)' : 'scale(1.0)',
                    transition: 'transform 0.08s ease',
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 0. AUDIO LAYER: Voice + Synth Bed + SFX Cues                  */}
      {/* ============================================================== */}
      {/* Master Voiceover */}
      <Audio src={staticFile(spec.audioFile)} volume={1.0} />

      {/* Continuous Dark Synth Tension Bed */}
      <Audio src={staticFile('audio/sfx/dark_tension_bed.wav')} volume={0.22} />

      {/* Climax Sub-Bass Heartbeat & Clock Ticks (Beats 4 & 5) */}
      <Sequence from={Math.round(spec.beats[3].startSec * fps)} durationInFrames={totalFrames}>
        <Audio src={staticFile('audio/sfx/climax_tension_loop.wav')} volume={0.36} />
      </Sequence>

      {/* SFX Cues */}
      {spec.beats.map((beat) =>
        beat.sfxCues.map((cue: any, idx: number) => {
          const cueFromFrame = Math.round((beat.startSec + cue.offsetSec) * fps);
          return (
            <Sequence
              key={`sfx-${beat.id}-${idx}`}
              from={cueFromFrame}
              durationInFrames={35}
            >
              <Audio
                src={staticFile(`audio/sfx/${cue.sfxId}.wav`)}
                volume={cue.volume ?? 0.85}
              />
            </Sequence>
          );
        })
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// SUB-COMPONENT: THRILLER STAGE BEAT (Diegetic UI over Architectural Worlds)
// ============================================================================
const ThrillerStageBeat: React.FC<{
  beat: any;
  durationFrames: number;
}> = ({ beat, durationFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  switch (beat.sceneType) {
    // ------------------------------------------------------------------------
    // BEAT 1: Smartphone Lockscreen & Wire Alert (00:00 - 00:07.8)
    // ------------------------------------------------------------------------
    case 'phone_alert':
      return (
        <AbsoluteFill>
          {/* Blurred Rainy Street Background */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              filter: 'blur(8px) brightness(0.42)',
              transform: 'scale(1.05)',
            }}
          >
            <ArchitecturalStreet />
          </div>
          {/* Foreground Smartphone UI */}
          <SmartphoneBankAlertStage durationFrames={durationFrames} />
        </AbsoluteFill>
      );

    // ------------------------------------------------------------------------
    // BEAT 2: Tactical Corridor 4 Signal Radar Map (00:07.8 - 00:16.5)
    // ------------------------------------------------------------------------
    case 'corridor_radar':
      return (
        <AbsoluteFill>
          {/* Blurred Hallway Background */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              filter: 'blur(10px) brightness(0.38)',
              transform: 'scale(1.05)',
            }}
          >
            <ArchitecturalHallway doorAjar={frame >= 120} />
          </div>
          {/* Foreground Tactical Floorplan Radar */}
          <GpsCorridorRadarStage durationFrames={durationFrames} />
        </AbsoluteFill>
      );

    // ------------------------------------------------------------------------
    // BEAT 3: Server Room Exploit Terminal & Dossier (00:16.5 - 00:24.8)
    // ------------------------------------------------------------------------
    case 'server_drain':
      return (
        <AbsoluteFill>
          {/* Architectural Server Room Background framing the sides */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              filter: 'brightness(0.55)',
            }}
          >
            <ArchitecturalServerRoom />
          </div>
          {/* Foreground 2-Card Identity & Siphon Terminal */}
          <ServerDrainTerminalStage durationFrames={durationFrames} />
        </AbsoluteFill>
      );

    // ------------------------------------------------------------------------
    // BEAT 4: Climax Option A vs Option B Decision Cards (00:24.8 - 00:34.0)
    // ------------------------------------------------------------------------
    case 'decision_cards':
      return (
        <AbsoluteFill>
          {/* Blurred Dark Server Room Background */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              filter: 'blur(22px) brightness(0.24)',
              transform: 'scale(1.06)',
            }}
          >
            <ArchitecturalServerRoom />
          </div>

          {/* Centered Decision Cards inside CSS Flexbox */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 28,
              padding: '0 48px',
              boxSizing: 'border-box',
              zIndex: 30,
            }}
          >
            <div
              style={{
                color: '#38BDF8',
                fontSize: 26,
                fontWeight: 900,
                letterSpacing: 4,
                textTransform: 'uppercase',
                textShadow: '0 0 20px rgba(56, 189, 248, 0.7)',
                marginBottom: 4,
              }}
            >
              {beat.decisionCards.header || 'THE 30-MINUTE DEADLINE'}
            </div>

            <DecisionCardItem
              card={beat.decisionCards.cardA}
              revealDelay={6}
              fps={fps}
              frame={frame}
            />
            <DecisionCardItem
              card={beat.decisionCards.cardB}
              revealDelay={22}
              fps={fps}
              frame={frame}
            />
          </div>
        </AbsoluteFill>
      );

    // ------------------------------------------------------------------------
    // BEAT 5: Climax Final Voting Poll Screen (00:34.0 - 00:42.48)
    // ------------------------------------------------------------------------
    case 'voting_poll':
      return (
        <AbsoluteFill>
          {/* Blurred Dark Server Room Background */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              filter: 'blur(22px) brightness(0.24)',
              transform: 'scale(1.06)',
            }}
          >
            <ArchitecturalServerRoom />
          </div>

          {/* Centered Voting Poll inside CSS Flexbox */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              gap: 24,
              padding: '0 48px',
              boxSizing: 'border-box',
              zIndex: 30,
            }}
          >
            <div
              style={{
                color: '#FBBF24',
                fontSize: 30,
                fontWeight: 900,
                letterSpacing: 4,
                textTransform: 'uppercase',
                textShadow: '0 0 24px rgba(251, 191, 36, 0.8)',
                marginBottom: 6,
              }}
            >
              {beat.poll.header}
            </div>

            <PollButtonItem
              option={beat.poll.optionA}
              revealDelay={6}
              fps={fps}
              frame={frame}
            />
            <PollButtonItem
              option={beat.poll.optionB}
              revealDelay={20}
              fps={fps}
              frame={frame}
            />

            <div
              style={{
                marginTop: 12,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                border: '2px solid rgba(255, 255, 255, 0.35)',
                borderRadius: 22,
                padding: '18px 40px',
                color: '#FFFFFF',
                fontSize: 28,
                fontWeight: 900,
                letterSpacing: 2,
                textTransform: 'uppercase',
                boxShadow: '0 10px 35px rgba(0, 0, 0, 0.8)',
              }}
            >
              {beat.poll.cta}
            </div>
          </div>
        </AbsoluteFill>
      );

    default:
      return null;
  }
};

// ============================================================================
// SUB-COMPONENT: DECISION CARD ITEM
// ============================================================================
const DecisionCardItem: React.FC<{
  card: any;
  revealDelay: number;
  fps: number;
  frame: number;
}> = ({ card, revealDelay, fps, frame }) => {
  const pop = spring({ frame: frame - revealDelay, fps, config: { damping: 13, stiffness: 180 } });
  if (frame < revealDelay) return null;

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: '28px 36px',
        border: `4px solid ${card.color}`,
        boxShadow: `0 20px 50px ${card.color}50, 0 10px 20px rgba(0,0,0,0.6)`,
        transform: `scale(${pop})`,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ color: card.color, fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
        {card.badge}
      </div>
      <div style={{ color: '#0F172A', fontSize: 40, fontWeight: 900, marginTop: 8 }}>
        {card.title}
      </div>
      <div style={{ color: '#475569', fontSize: 24, fontWeight: 600, marginTop: 8 }}>
        {card.subtitle}
      </div>
    </div>
  );
};

// ============================================================================
// SUB-COMPONENT: POLL BUTTON ITEM
// ============================================================================
const PollButtonItem: React.FC<{
  option: any;
  revealDelay: number;
  fps: number;
  frame: number;
}> = ({ option, revealDelay, fps, frame }) => {
  const pop = spring({ frame: frame - revealDelay, fps, config: { damping: 13, stiffness: 180 } });
  const pulse = 1.0 + Math.sin(frame * 0.25) * 0.025;
  if (frame < revealDelay) return null;

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: option.color,
        borderRadius: 24,
        padding: '28px 36px',
        color: '#FFFFFF',
        boxShadow: `0 20px 50px ${option.color}60, 0 10px 20px rgba(0,0,0,0.6)`,
        transform: `scale(${pop * pulse})`,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ fontSize: 40, fontWeight: 900 }}>{option.title}</div>
    </div>
  );
};
