import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, Audio, staticFile } from 'remotion';
import { ArticulatedCharacter } from '../components/vector/ArticulatedCharacter';
import { TopHUD } from '../components/vector/TopHUD';
import { PhoneScreen } from '../components/vector/PhoneScreen';
import { RoomBackground } from '../components/vector/RoomBackground';

// High-Retention Single & Double Word Kinetic Typography (Strict 2026 Style Bible)
const VIRAL_SUBTITLES = [
  // Shot 1: 0 - 90 (The Hook)
  { text: "A MYSTERIOUS", start: 6, end: 30, highlight: "MYSTERIOUS" },
  { text: "APP APPEARED", start: 30, end: 58, highlight: "APP" },
  { text: "ON ALEX'S PHONE", start: 58, end: 86, highlight: "PHONE" },

  // Shot 2: 90 - 240 (The Escalation)
  { text: "EVERY NIGHT", start: 96, end: 132, highlight: "NIGHT" },
  { text: "AT MIDNIGHT,", start: 132, end: 168, highlight: "MIDNIGHT" },
  { text: "HIS MONEY DOUBLES", start: 168, end: 204, highlight: "DOUBLES" },
  { text: "AUTOMATICALLY.", start: 204, end: 236, highlight: "AUTOMATICALLY" },

  // Shot 3: 240 - 450 (The Milestone)
  { text: "DAY 11:", start: 246, end: 284, highlight: "DAY 11" },
  { text: "€1,024 EUROS.", start: 284, end: 345, highlight: "€1,024" },
  { text: "TWO WEEKS", start: 345, end: 390, highlight: "TWO WEEKS" },
  { text: "UNTIL RETIREMENT.", start: 390, end: 442, highlight: "RETIREMENT" },

  // Shot 4: 450 - 660 (The Crisis)
  { text: "THEN SAM CALLED:", start: 454, end: 502, highlight: "SAM" },
  { text: "'ALEX, THE LANDLORD", start: 502, end: 555, highlight: "LANDLORD" },
  { text: "CHANGED THE LOCKS!'", start: 555, end: 602, highlight: "LOCKS!" },
  { text: "'WE GET EVICTED TONIGHT!'", start: 602, end: 652, highlight: "EVICTED" },

  // Shot 5: 660 - 870 (The Moral Confrontation)
  { text: "MIA GLARED:", start: 665, end: 708, highlight: "GLARED" },
  { text: "'SEND IT RIGHT NOW!'", start: 708, end: 765, highlight: "SEND IT" },
  { text: "BUT WITHDRAWING A CENT", start: 765, end: 815, highlight: "A CENT" },
  { text: "STOPS IT FOREVER.", start: 815, end: 862, highlight: "FOREVER" },

  // Shot 6: 870 - 1080 (The Decisive Choice)
  { text: "HE LOOKS AT HIS FUTURE...", start: 875, end: 938, highlight: "FUTURE" },
  { text: "AND PRESSES SEND.", start: 938, end: 1070, highlight: "SEND" },

  // Shot 7: 1080 - 1290 (The Twist & Multiplier Payoff)
  { text: "BALANCE DROPS TO €224.", start: 1085, end: 1142, highlight: "€224" },
  { text: "THEN THE APP FLASHES GOLD:", start: 1142, end: 1205, highlight: "GOLD" },
  { text: "'COMPASSION MULTIPLIER: 10X!'", start: 1205, end: 1285, highlight: "10X!" },
];

export const DilemmaReelV5: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Shot Segments
  const shot =
    frame < 90 ? 1 :
    frame < 240 ? 2 :
    frame < 450 ? 3 :
    frame < 660 ? 4 :
    frame < 870 ? 5 :
    frame < 1080 ? 6 : 7;

  const shotStart =
    shot === 1 ? 0 :
    shot === 2 ? 90 :
    shot === 3 ? 240 :
    shot === 4 ? 450 :
    shot === 5 ? 660 :
    shot === 6 ? 870 : 1080;

  const shotDuration =
    shot === 1 ? 90 :
    shot === 2 ? 150 :
    shot === 3 ? 210 :
    shot === 4 ? 210 :
    shot === 5 ? 210 :
    shot === 6 ? 210 : 210;

  const shotProgress = (frame - shotStart) / shotDuration;

  // 2. Smootherstep Kinematic Camera: u³(u(6u-15)+10)
  const u = Math.min(1.0, Math.max(0.0, shotProgress));
  const smoothU = u * u * u * (u * (u * 6 - 15) + 10);
  const creepZoom = 1.0 + shotProgress * 0.058;

  // 3. 4-Frame White Flash Transition after the Hook (Frames 88-92)
  const isFlashHook = frame >= 87 && frame <= 93;
  const flashOpacity = isFlashHook ? Math.max(0, 1.0 - (frame - 87) / 5) : 0;

  // 4. Sign-Flipping Impact Kicks
  const isKick1 = frame >= 450 && frame < 482;
  const kick1Damp = isKick1 ? Math.exp(-((frame - 450) / 32) * 4.5) : 0;
  const kick1X = isKick1 ? Math.sin((frame - 450) * 1.8) * 19 * kick1Damp : 0;
  const kick1Y = isKick1 ? Math.cos((frame - 450) * 1.5) * 13 * kick1Damp : 0;

  const isKick2 = frame >= 975 && frame < 1008;
  const kick2Damp = isKick2 ? Math.exp(-((frame - 975) / 33) * 4.5) : 0;
  const kick2X = isKick2 ? Math.sin((frame - 975) * 2.2) * 24 * kick2Damp : 0;
  const kick2Y = isKick2 ? Math.cos((frame - 975) * 1.8) * 16 * kick2Damp : 0;

  const cameraShakeX = kick1X + kick2X;
  const cameraShakeY = kick1Y + kick2Y;

  // 5. Tension Dutch Roll Tilt
  const dutchTilt =
    shot === 4 ? -3.8 :
    shot === 5 ? 3.2 :
    shot === 6 ? -1.9 : 0.0;

  // 6. Thin-Lens Bokeh Depth-of-Field (DoF) on Background
  const dofBlur =
    shot === 4 || shot === 5 ? 9.5 :
    shot === 6 ? 8.0 :
    shot === 3 ? 5.5 : 2.5;

  // 7. Dynamic Balance Calculation
  const balance =
    shot === 1 ? 1 :
    shot === 2 ? Math.min(512, Math.floor(Math.pow(2, interpolate(frame, [90, 240], [0, 9], { extrapolateRight: 'clamp' })))) :
    shot <= 5 ? 1024 :
    shot === 6 ? (frame < 978 ? 1024 : 224) :
    2240;

  const isCrisis = shot === 4 || shot === 5;
  const isGolden = shot === 7;
  const isSent = (shot === 6 && frame >= 978) || shot === 7;

  // 8. Character Look Targets & Emotions
  const alexEmotion =
    shot <= 2 ? 'neutral' :
    shot === 3 ? 'smug' :
    shot === 4 ? 'shocked' :
    shot === 5 ? 'shocked' :
    shot === 6 ? (frame < 978 ? 'shocked' : 'neutral') :
    'happy';

  const alexLookTarget =
    shot === 4 ? { x: 0.45, y: -0.28 } :
    shot === 5 ? { x: -0.42, y: 0.12 } :
    { x: 0.12, y: 0.38 };

  // 9. Active Subtitle Pop
  const currentSub = VIRAL_SUBTITLES.find(s => frame >= s.start && frame < s.end);
  const subSpring = currentSub
    ? spring({
        frame: frame - currentSub.start,
        fps,
        config: { damping: 11, stiffness: 260 },
      })
    : 1;

  // 10. Ambient Light Temperature LUT
  const colorTempOverlay =
    shot === 4 ? 'rgba(239, 68, 68, 0.14)' :
    shot === 5 ? 'rgba(244, 63, 94, 0.11)' :
    shot === 7 ? 'rgba(245, 158, 11, 0.18)' :
    'rgba(56, 189, 248, 0.05)';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        backgroundColor: '#040711',
        overflow: 'hidden',
        transform: `translate(${cameraShakeX}px, ${cameraShakeY}px) rotate(${dutchTilt}deg) scale(${creepZoom})`,
        transformOrigin: 'center center',
      }}
    >
      {/* 3-STEM BROADCAST AUDIO MASTER MIX (-14.5 LUFS) */}
      <Audio src={staticFile('audio/dilemma/dilemma_master_mix.mp3')} />

      {/* ============================================================== */}
      {/* PASS 1: BACKGROUND WITH THIN-LENS DEPTH-OF-FIELD (DoF)         */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          filter: `blur(${dofBlur}px)`,
          transform: 'scale(1.05)',
          zIndex: 1,
        }}
      >
        <RoomBackground mood={isCrisis ? 'alarm' : isGolden ? 'golden' : 'dark'} />
      </div>

      {/* ============================================================== */}
      {/* PASS 2: FLOATING LIVING DUST MOTES IN VOLUMETRIC LIGHT BEAM     */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 6,
        }}
      >
        {Array.from({ length: 18 }).map((_, i) => {
          const moteX = ((i * 73 + frame * 0.45) % 1080);
          const moteY = ((i * 109 + Math.sin(frame * 0.04 + i) * 35 + frame * 0.25) % 1920);
          const moteSize = 2.5 + (i % 3) * 1.5;
          const moteOpacity = 0.25 + 0.2 * Math.sin(frame * 0.08 + i);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${moteX}px`,
                top: `${moteY}px`,
                width: `${moteSize}px`,
                height: `${moteSize}px`,
                borderRadius: '50%',
                backgroundColor: isGolden ? '#FDE047' : '#FFFFFF',
                boxShadow: '0 0 6px rgba(255, 255, 255, 0.7)',
                opacity: moteOpacity,
              }}
            />
          );
        })}
      </div>

      {/* ============================================================== */}
      {/* PASS 3: VOLUMETRIC WINDOW LIGHT BEAM                           */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: '65%',
          height: '100%',
          background: isGolden
            ? 'linear-gradient(225deg, rgba(245, 158, 11, 0.38) 0%, transparent 75%)'
            : isCrisis
            ? 'linear-gradient(225deg, rgba(239, 68, 68, 0.32) 0%, transparent 75%)'
            : 'linear-gradient(225deg, rgba(225, 29, 72, 0.22) 0%, transparent 75%)',
          mixBlendMode: 'screen',
          pointerEvents: 'none',
          zIndex: 8,
        }}
      />

      {/* ============================================================== */}
      {/* TOP GLASSMORPHIC STATUS HUD                                    */}
      {/* ============================================================== */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 50 }}>
        <TopHUD
          balance={balance}
          day={shot <= 2 ? 1 : 11}
          multiplierText={isGolden ? '10x MULTIPLIER UNLOCKED' : isCrisis ? 'DO NOT WITHDRAW' : 'x2 TOMORROW'}
          statusText={isGolden ? 'BONUS ACTIVE' : isCrisis ? 'DEADLINE ALERT' : 'AT MIDNIGHT'}
          isCrisis={isCrisis}
        />
      </div>

      {/* ============================================================== */}
      {/* FOREGROUND ARTICULATED CHARACTERS                              */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          bottom: '2%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-end',
          zIndex: 20,
        }}
      >
        {/* SHOTS 1, 2, 3, 6, 7: Alex */}
        {(shot <= 3 || shot >= 6) && (
          <div
            style={{
              position: 'relative',
              transform: `scale(1.75) translateY(${shot >= 6 ? '15px' : '0px'})`,
              transformOrigin: 'bottom center',
              zIndex: 22,
            }}
          >
            <ArticulatedCharacter
              preset="alex"
              emotion={alexEmotion}
              isSpeaking={shot === 3}
              scale={1.0}
              lookTarget={alexLookTarget}
              handTapping={shot === 6 && frame >= 960 && frame < 990}
            />
          </div>
        )}

        {/* SHOT 4: Sam Crying in Crisis */}
        {shot === 4 && (
          <div
            style={{
              position: 'relative',
              transform: 'scale(1.85) translateY(20px)',
              transformOrigin: 'bottom center',
              zIndex: 25,
            }}
          >
            <ArticulatedCharacter
              preset="sam"
              emotion="crying"
              isSpeaking={true}
              scale={1.0}
              lookTarget={{ x: 0, y: -0.2 }}
            />
          </div>
        )}

        {/* SHOT 5: Mia Glare */}
        {shot === 5 && (
          <div
            style={{
              position: 'relative',
              transform: 'scale(1.85) translateY(18px)',
              transformOrigin: 'bottom center',
              zIndex: 25,
            }}
          >
            <ArticulatedCharacter
              preset="mia"
              emotion="angry"
              isSpeaking={true}
              scale={1.0}
              lookTarget={{ x: 0.35, y: 0.1 }}
            />
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* SMARTPHONE UI OVERLAY (Shots 1, 2, 6)                         */}
      {/* ============================================================== */}
      {(shot <= 2 || shot === 6) && (
        <div
          style={{
            position: 'absolute',
            bottom: shot === 6 ? '7%' : '11%',
            right: shot === 6 ? '9%' : '8%',
            transform: `scale(${shot === 6 ? 1.25 : 1.05}) rotate(${shot === 6 ? -3 : 2}deg)`,
            transformOrigin: 'bottom right',
            filter: 'drop-shadow(0 25px 50px rgba(0, 0, 0, 0.85))',
            zIndex: 35,
          }}
        >
          <PhoneScreen
            balance={balance}
            recipientName={shot === 6 ? 'Sam (Urgent Rent)' : 'Alex Savings'}
            isSent={isSent}
            transferAmount={800}
            showTapHand={false}
          />
        </div>
      )}

      {/* ============================================================== */}
      {/* GOLDEN STAR CELEBRATION BURST (Shot 7 Payoff)                  */}
      {/* ============================================================== */}
      {isGolden && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 40,
          }}
        >
          {Array.from({ length: 28 }).map((_, i) => {
            const angle = (i / 28) * Math.PI * 2;
            const dist = interpolate(frame - 1080, [0, 180], [40, 780 + (i % 5) * 80]);
            const pX = 540 + Math.cos(angle) * dist;
            const pY = 960 + Math.sin(angle) * dist;
            const pSize = 14 + (i % 4) * 9;
            const pOpacity = interpolate(frame - 1080, [0, 25, 150, 210], [0, 1, 0.92, 0]);
            return (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  left: `${pX}px`,
                  top: `${pY}px`,
                  width: `${pSize}px`,
                  height: `${pSize}px`,
                  borderRadius: '50%',
                  background: '#FDE047',
                  boxShadow: '0 0 25px #F59E0B, 0 0 12px #FFFFFF',
                  opacity: pOpacity,
                }}
              />
            );
          })}
        </div>
      )}

      {/* ============================================================== */}
      {/* PASS 4: COLOR TEMPERATURE GRADE                                */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: colorTempOverlay,
          mixBlendMode: 'color',
          pointerEvents: 'none',
          zIndex: 42,
        }}
      />

      {/* ============================================================== */}
      {/* PASS 5: CINEMATIC VIGNETTE                                     */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'radial-gradient(circle at 50% 50%, transparent 55%, rgba(0, 0, 0, 0.88) 100%)',
          pointerEvents: 'none',
          zIndex: 45,
        }}
      />

      {/* ============================================================== */}
      {/* 4-FRAME WHITE FLASH TRANSITION AFTER HOOK                      */}
      {/* ============================================================== */}
      {flashOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundColor: '#FFFFFF',
            opacity: flashOpacity,
            pointerEvents: 'none',
            zIndex: 90,
          }}
        />
      )}

      {/* ============================================================== */}
      {/* VIRAL HIGH-RETENTION KINETIC SUBTITLES                         */}
      {/* ============================================================== */}
      {currentSub && (
        <div
          style={{
            position: 'absolute',
            bottom: '21%',
            left: 0,
            width: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 40px',
            transform: `scale(${subSpring})`,
            transformOrigin: 'center center',
            zIndex: 70,
          }}
        >
          <div
            style={{
              background: 'rgba(0, 0, 0, 0.78)',
              backdropFilter: 'blur(8px)',
              padding: '16px 30px',
              borderRadius: '22px',
              border: '2px solid rgba(255, 255, 255, 0.18)',
              boxShadow: '0 14px 44px rgba(0, 0, 0, 0.95)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            {currentSub.text.split(' ').map((word, wIdx) => {
              const isHighlight = currentSub.highlight && word.toUpperCase().includes(currentSub.highlight.toUpperCase());
              return (
                <span
                  key={wIdx}
                  style={{
                    fontFamily: 'Impact, "Arial Black", sans-serif',
                    fontSize: '50px',
                    fontWeight: 900,
                    letterSpacing: '2.5px',
                    textTransform: 'uppercase',
                    color: isHighlight ? '#FACC15' : '#FFFFFF',
                    WebkitTextStroke: '4px #000000',
                    paintOrder: 'stroke fill',
                    textShadow: '0 8px 25px rgba(0, 0, 0, 0.95), 0 0 20px rgba(250, 204, 21, 0.5)',
                  }}
                >
                  {word}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
