import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  Audio,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from 'remotion';
import specData from '../data/episode_time_broker.json';
import captionPagesData from '../data/tb_caption_pages.json';

interface CaptionWord {
  text: string;
  startSec: number;
  endSec: number;
  isHighlight?: boolean;
}

interface CaptionPage {
  pageIndex: number;
  beatId: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  fullText: string;
  words: CaptionWord[];
}

export const CyberpunkTimeBrokerComposition: React.FC = () => {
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
        backgroundColor: '#05070F',
        overflow: 'hidden',
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}
    >
      {/* ============================================================== */}
      {/* 1. CINEMATIC SCENE PLate LAYER (Ken Burns Parallax)            */}
      {/* ============================================================== */}
      {spec.beats.map((beat, bIdx) => {
        const fromFrame = Math.round(beat.startSec * fps);
        const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));

        return (
          <Sequence key={`plate-${beat.id}`} from={fromFrame} durationInFrames={durationFrames}>
            <CinematicScenePlate
              imagePath={beat.imageAsset}
              durationFrames={durationFrames}
              bIdx={bIdx}
              beatId={beat.id}
            />
          </Sequence>
        );
      })}

      {/* ============================================================== */}
      {/* 2. ATMOSPHERIC SCI-FI OVERLAYS (Scanlines, Neon Fog, Grain)     */}
      {/* ============================================================== */}
      <AtmosphericCyberpunkVFX />

      {/* ============================================================== */}
      {/* 3. TOP CYBERPUNK HUD BAR                                      */}
      {/* ============================================================== */}
      {spec.beats.map((beat) => {
        const fromFrame = Math.round(beat.startSec * fps);
        const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));

        return (
          <Sequence key={`hud-${beat.id}`} from={fromFrame} durationInFrames={durationFrames}>
            <CyberpunkTopHUD hud={beat.hudState} />
          </Sequence>
        );
      })}

      {/* ============================================================== */}
      {/* 4. BEAT 4 & 5 INTERACTIVE HOLOGRAM STAGE (Decision & Poll)     */}
      {/* ============================================================== */}
      {spec.beats.map((beat) => {
        if (beat.id === 'beat_04_biocore') {
          const fromFrame = Math.round(beat.startSec * fps);
          const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));
          return (
            <Sequence key="stage-decision-cards" from={fromFrame} durationInFrames={durationFrames}>
              <HolographicDecisionCards />
            </Sequence>
          );
        }
        if (beat.id === 'beat_05_poll') {
          const fromFrame = Math.round(beat.startSec * fps);
          const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));
          return (
            <Sequence key="stage-binary-poll" from={fromFrame} durationInFrames={durationFrames}>
              <CyberpunkPollClimax />
            </Sequence>
          );
        }
        return null;
      })}

      {/* ============================================================== */}
      {/* 5. KINETIC DETERMINISTIC CAPTION STREAM                        */}
      {/* ============================================================== */}
      {activePage && (
        <div
          style={{
            position: 'absolute',
            bottom: 90,
            left: '50%',
            transform: 'translateX(-50%)',
            maxWidth: 920,
            width: '90%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(5, 7, 18, 0.94)',
            border: '2px solid rgba(34, 211, 238, 0.45)',
            borderRadius: 24,
            padding: '16px 28px',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9), 0 0 25px rgba(34, 211, 238, 0.25)',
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
                textColor = '#22D3EE'; // Electric Cyan active pulse
              } else if (w.isHighlight) {
                textColor = '#F43F5E'; // Crimson alert highlight
              }

              return (
                <span
                  key={idx}
                  style={{
                    display: 'inline-block',
                    margin: '0 0.14em',
                    color: textColor,
                    fontSize: 38,
                    fontWeight: 900,
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                    textShadow: isActive
                      ? '0 0 20px rgba(34, 211, 238, 0.9), 0 2px 4px #000'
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
      {/* 6. AUDIO LANDSCAPE: Narration + Synth Bed + SFX Cues          */}
      {/* ============================================================== */}
      {/* Master Voiceover Narration */}
      <Audio src={staticFile(spec.audioFile)} volume={1.0} />

      {/* Continuous Dark Synth Tension Bed */}
      <Audio src={staticFile('audio/sfx/dark_tension_bed.wav')} volume={0.22} />

      {/* Climax Sub-Bass Pulse in Beats 4 & 5 */}
      <Sequence from={Math.round(spec.beats[3].startSec * fps)} durationInFrames={totalFrames}>
        <Audio src={staticFile('audio/sfx/climax_tension_loop.wav')} volume={0.35} />
      </Sequence>

      {/* SFX Cues */}
      {spec.beats.map((beat) =>
        beat.sfxCues.map((cue, idx) => {
          const cueFromFrame = Math.round((beat.startSec + cue.offsetSec) * fps);
          return (
            <Sequence
              key={`sfx-${beat.id}-${idx}`}
              from={cueFromFrame}
              durationInFrames={35}
            >
              <Audio
                src={staticFile(`audio/sfx/${cue.sfxId}.wav`)}
                volume={cue.volume ?? 0.8}
              />
            </Sequence>
          );
        })
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// SUB-COMPONENT: CINEMATIC SCENE PLATE (Parallax Motion + Eye Reticle)
// ============================================================================
const CinematicScenePlate: React.FC<{
  imagePath: string;
  durationFrames: number;
  bIdx: number;
  beatId: string;
}> = ({ imagePath, durationFrames, bIdx, beatId }) => {
  const frame = useCurrentFrame();

  // Ken Burns Camera Kinetics
  const scale = interpolate(frame, [0, durationFrames], [1.0, 1.09], {
    extrapolateRight: 'clamp',
  });
  const translateY = interpolate(
    frame,
    [0, durationFrames],
    bIdx % 2 === 0 ? [0, -30] : [-30, 0],
    { extrapolateRight: 'clamp' }
  );

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <Img
        src={staticFile(imagePath)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${scale}) translateY(${translateY}px)`,
        }}
      />

      {/* Special Cybernetic HUD Overlay on Kaelen's Portrait */}
      {beatId === 'beat_02_kaelen' && (
        <div
          style={{
            position: 'absolute',
            top: 760,
            right: 280,
            width: 140,
            height: 140,
            border: '2px dashed #22D3EE',
            borderRadius: '50%',
            transform: `rotate(${frame * 2}deg)`,
            boxShadow: '0 0 25px rgba(34, 211, 238, 0.6)',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: 10,
              height: 10,
              backgroundColor: '#22D3EE',
              borderRadius: '50%',
              transform: 'translate(-50%, -50%)',
              boxShadow: '0 0 15px #22D3EE',
            }}
          />
        </div>
      )}

      {/* Glitch Strobe on Murder Playback */}
      {beatId === 'beat_03_terminal' && frame % 12 < 2 && (
        <AbsoluteFill
          style={{
            backgroundColor: 'rgba(244, 63, 94, 0.15)',
            mixBlendMode: 'color-dodge',
          }}
        />
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// SUB-COMPONENT: ATMOSPHERIC CYBERPUNK VFX
// ============================================================================
const AtmosphericCyberpunkVFX: React.FC = () => {
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 30 }}>
      {/* Subtle CRT Scanlines */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 2px, transparent 2px, transparent 4px)',
          opacity: 0.6,
        }}
      />
      {/* Neon Vignette Border */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: 'inset 0 0 160px rgba(5, 7, 20, 0.95), inset 0 0 60px rgba(34, 211, 238, 0.12)',
        }}
      />
    </AbsoluteFill>
  );
};

// ============================================================================
// SUB-COMPONENT: CYBERPUNK TOP HUD BAR
// ============================================================================
const CyberpunkTopHUD: React.FC<{
  hud: { sector: string; time: string; alert: string };
}> = ({ hud }) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1080,
        height: 190,
        padding: '30px 48px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 50,
        background: 'linear-gradient(180deg, rgba(5,7,18,0.92) 0%, rgba(5,7,18,0) 100%)',
        pointerEvents: 'none',
      }}
    >
      <div>
        <div style={{ color: '#64748B', fontSize: 20, fontWeight: 800, letterSpacing: 3 }}>
          {hud.sector}
        </div>
        <div style={{ color: '#22D3EE', fontSize: 28, fontWeight: 900, marginTop: 4, letterSpacing: 2 }}>
          {hud.time}
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'rgba(244, 63, 94, 0.18)',
          border: '2px solid #F43F5E',
          borderRadius: 14,
          padding: '10px 22px',
          color: '#F43F5E',
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 2,
          boxShadow: '0 0 20px rgba(244, 63, 94, 0.4)',
          opacity: frame % 20 < 15 ? 1.0 : 0.4,
        }}
      >
        {hud.alert}
      </div>
    </div>
  );
};

// ============================================================================
// SUB-COMPONENT: HOLOGRAPHIC DECISION CARDS (Beat 4)
// ============================================================================
const HolographicDecisionCards: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const popA = spring({ frame: frame - 5, fps, config: { damping: 13, stiffness: 180 } });
  const popB = spring({ frame: frame - 45, fps, config: { damping: 13, stiffness: 180 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 280,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 920,
        zIndex: 45,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
      }}
    >
      <div
        style={{
          color: '#22D3EE',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 4,
          textTransform: 'uppercase',
          marginBottom: 10,
          textShadow: '0 0 15px #22D3EE',
        }}
      >
        // TEMPORAL JUMP SELECTION //
      </div>

      {/* Card A: PURGE MEMORY */}
      {frame >= 5 && (
        <div
          style={{
            width: '100%',
            backgroundColor: 'rgba(6, 182, 212, 0.12)',
            border: '2px solid #06B6D4',
            borderRadius: 22,
            padding: '28px 36px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.8), 0 0 25px rgba(6, 182, 212, 0.3)',
            transform: `scale(${popA})`,
          }}
        >
          <div style={{ color: '#06B6D4', fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
            OPTION A: EMERGENCY PURGE
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 40, fontWeight: 900, marginTop: 8 }}>
            FLEE AS A GHOST
          </div>
          <div style={{ color: '#94A3B8', fontSize: 22, fontWeight: 600, marginTop: 8 }}>
            Wipe your memories • Vanish from Neo-Tokyo forever
          </div>
        </div>
      )}

      {/* Card B: STAND & FIGHT */}
      {frame >= 45 && (
        <div
          style={{
            width: '100%',
            backgroundColor: 'rgba(244, 63, 94, 0.12)',
            border: '2px solid #F43F5E',
            borderRadius: 22,
            padding: '28px 36px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.8), 0 0 25px rgba(244, 63, 94, 0.3)',
            transform: `scale(${popB})`,
          }}
        >
          <div style={{ color: '#F43F5E', fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
            OPTION B: STAND & FIGHT
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 40, fontWeight: 900, marginTop: 8 }}>
            FACE YOUR EXECUTIONER
          </div>
          <div style={{ color: '#94A3B8', fontSize: 22, fontWeight: 600, marginTop: 8 }}>
            Draw plasma blade at 03:45 AM • Try to defeat fate
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// SUB-COMPONENT: CYBERPUNK POLL CLIMAX (Beat 5)
// ============================================================================
const CyberpunkPollClimax: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const popA = spring({ frame: frame - 8, fps, config: { damping: 13, stiffness: 180 } });
  const popB = spring({ frame: frame - 28, fps, config: { damping: 13, stiffness: 180 } });

  const pulseA = 1.0 + Math.sin(frame * 0.25) * 0.03;
  const pulseB = 1.0 + Math.cos(frame * 0.25) * 0.03;

  return (
    <div
      style={{
        position: 'absolute',
        top: 260,
        left: '50%',
        transform: 'translateX(-50%)',
        width: 920,
        zIndex: 45,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 26,
      }}
    >
      <div
        style={{
          color: '#FBBF24',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 4,
          textTransform: 'uppercase',
          textShadow: '0 0 15px rgba(251, 191, 36, 0.6)',
        }}
      >
        // WHAT WOULD YOU DO? //
      </div>

      <div style={{ color: '#FFFFFF', fontSize: 52, fontWeight: 900, textAlign: 'center', letterSpacing: 1 }}>
        CHOOSE YOUR TIMELINE
      </div>

      {/* Button A */}
      {frame >= 8 && (
        <div
          style={{
            width: '100%',
            backgroundColor: '#06B6D4',
            borderRadius: 22,
            padding: '28px 36px',
            color: '#05070F',
            boxShadow: '0 16px 40px rgba(6, 182, 212, 0.6)',
            transform: `scale(${popA * pulseA})`,
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 900 }}>[A] RUN & PURGE MEMORY</div>
          <div style={{ fontSize: 24, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
            Survive as a ghost • Give up your identity
          </div>
        </div>
      )}

      {/* Button B */}
      {frame >= 28 && (
        <div
          style={{
            width: '100%',
            backgroundColor: '#F43F5E',
            borderRadius: 22,
            padding: '28px 36px',
            color: '#FFFFFF',
            boxShadow: '0 16px 40px rgba(244, 63, 94, 0.6)',
            transform: `scale(${popB * pulseB})`,
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 900 }}>[B] STAND & FIGHT FATE</div>
          <div style={{ fontSize: 24, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
            Draw blade at 03:45 AM • Risk fatal timeline
          </div>
        </div>
      )}

      {/* Comment CTA Bar */}
      <div
        style={{
          marginTop: 10,
          backgroundColor: 'rgba(255,255,255,0.08)',
          border: '2px solid rgba(255,255,255,0.2)',
          borderRadius: 18,
          padding: '14px 34px',
          color: '#FFFFFF',
          fontSize: 26,
          fontWeight: 900,
          letterSpacing: 2,
        }}
      >
        VOTE NOW: COMMENT "A" OR "B" BELOW
      </div>
    </div>
  );
};
