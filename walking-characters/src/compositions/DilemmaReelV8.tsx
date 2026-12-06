import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate, Audio, staticFile } from 'remotion';
import { ViralPuppet, PuppetEmotion, PuppetViseme, PuppetAction } from '../components/vector/ViralPuppet';
import { TopHUD } from '../components/vector/TopHUD';
import { PhoneScreen } from '../components/vector/PhoneScreen';
import { RoomBackground } from '../components/vector/RoomBackground';
import { FaceTimeCard } from '../components/vector/FaceTimeCard';
import { WarningModal } from '../components/vector/WarningModal';
import wordData from '../data/word_timestamps.json';

// Exact Whisper Word-Aligned Subtitle Chunks
interface SubChunk {
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  words: string[];
}

const WHISPER_CHUNKS: SubChunk[] = wordData.chunks;

export const DilemmaReelV8: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Directorial Shot Segments (43s = 1290 frames @ 30fps)
  const shot =
    frame < 95 ? 1 :    // Hook: App appears (€1 balance)
    frame < 240 ? 2 :   // Escalation: Midnight doubling (€512)
    frame < 450 ? 3 :   // Milestone: Day 11, retirement dream (€1,024)
    frame < 660 ? 4 :   // Crisis: Sam calls on FaceTime in rain (Eviction)
    frame < 870 ? 5 :   // Moral Dilemma: Mia enters + Critical Warning modal
    frame < 1080 ? 6 :  // Decision: Alex sends €800, balance crashes to €224
    7;                  // Twist & Payoff: 10x Compassion Multiplier (€2,240)

  const shotStart =
    shot === 1 ? 0 :
    shot === 2 ? 95 :
    shot === 3 ? 240 :
    shot === 4 ? 450 :
    shot === 5 ? 660 :
    shot === 6 ? 870 : 1080;

  const shotDuration =
    shot === 1 ? 95 :
    shot === 2 ? 145 :
    shot === 3 ? 210 :
    shot === 4 ? 210 :
    shot === 5 ? 210 :
    shot === 6 ? 210 : 210;

  const shotProgress = Math.min(1.0, Math.max(0.0, (frame - shotStart) / shotDuration));

  // 2. Smootherstep Kinematic Camera: u³(u(6u-15)+10)
  const u = shotProgress;
  const smoothU = u * u * u * (u * (u * 6 - 15) + 10);
  const creepZoom = 1.0 + shotProgress * 0.05;

  // 3. 4-Frame White Flash Transition after Hook
  const isFlashHook = frame >= 92 && frame <= 98;
  const flashOpacity = isFlashHook ? Math.max(0, 1.0 - (frame - 92) / 6) : 0;

  // 4. Sign-Flipping Impact Kicks
  const isKick1 = frame >= 450 && frame < 482;
  const kick1Damp = isKick1 ? Math.exp(-((frame - 450) / 32) * 4.5) : 0;
  const kick1X = isKick1 ? Math.sin((frame - 450) * 1.8) * 22 * kick1Damp : 0;
  const kick1Y = isKick1 ? Math.cos((frame - 450) * 1.5) * 15 * kick1Damp : 0;

  const isKick2 = frame >= 975 && frame < 1008;
  const kick2Damp = isKick2 ? Math.exp(-((frame - 975) / 33) * 4.5) : 0;
  const kick2X = isKick2 ? Math.sin((frame - 975) * 2.2) * 26 * kick2Damp : 0;
  const kick2Y = isKick2 ? Math.cos((frame - 975) * 1.8) * 18 * kick2Damp : 0;

  const cameraShakeX = kick1X + kick2X;
  const cameraShakeY = kick1Y + kick2Y;

  // 5. Tension Dutch Roll Tilt
  const dutchTilt =
    shot === 4 ? -3.5 :
    shot === 5 ? 3.0 :
    shot === 6 ? -1.8 : 0.0;

  // 6. Thin-Lens Bokeh Depth-of-Field (DoF) on Background
  const dofBlur =
    shot === 4 || shot === 5 ? 9.0 :
    shot === 6 ? 7.5 :
    shot === 3 ? 5.0 : 2.0;

  // 7. Dynamic Balance Calculation
  const balance =
    shot === 1 ? 1 :
    shot === 2 ? Math.min(512, Math.floor(Math.pow(2, interpolate(frame, [95, 235], [0, 9], { extrapolateRight: 'clamp' })))) :
    shot <= 5 ? 1024 :
    shot === 6 ? (frame < 978 ? 1024 : 224) :
    2240;

  const isCrisis = shot === 4 || shot === 5;
  const isGolden = shot === 7;
  const isSent = (shot === 6 && frame >= 978) || shot === 7;

  // 8. Whisper Word-Aligned Subtitle Lookup
  const currentChunk = WHISPER_CHUNKS.find(c => frame >= c.startFrame && frame <= c.endFrame);
  const subSpring = currentChunk
    ? spring({
        frame: frame - currentChunk.startFrame,
        fps,
        config: { damping: 11, stiffness: 280 },
      })
    : 1;

  const isSpeaking = Boolean(currentChunk);

  // Dynamic Viseme based on vocal phonemes
  const speechViseme: PuppetViseme = !isSpeaking
    ? 'idle'
    : frame % 6 < 3
    ? 'open_ah'
    : 'wide_ee';

  // 9. Hero Alex: Nuanced Emotion Matrix & Staging
  let alexEmotion: PuppetEmotion = 'neutral';
  let alexViseme: PuppetViseme = speechViseme;
  let alexAction: PuppetAction = 'holding_phone';
  let alexLookTarget = { x: 0.12, y: 0.42 };
  let alexPhoneAccent = `€${balance}.00`;
  let alexTint = '#38BDF8';
  let alexTintIntensity = 0.15;
  let alexActionProgress = shotProgress;
  let alexLeft = '50%';
  let alexScale = 1.52;

  if (shot === 1) {
    alexEmotion = frame < 50 ? 'calculating' : 'smug_grin';
    alexAction = 'holding_phone';
    alexLookTarget = { x: 0.12, y: 0.42 };
    alexPhoneAccent = '€1.00';
    alexTint = '#38BDF8';
    alexTintIntensity = 0.2;
    alexLeft = '50%';
  } else if (shot === 2) {
    alexEmotion = frame < 150 ? 'calculating' : 'manic_joy';
    alexAction = 'holding_phone';
    alexLookTarget = frame < 150 ? { x: 0.0, y: -0.35 } : { x: 0.15, y: 0.4 };
    alexPhoneAccent = `€${balance}.00`;
    alexTint = '#FACC15';
    alexTintIntensity = 0.35;
    alexLeft = '50%';
  } else if (shot === 3) {
    alexEmotion = frame < 360 ? 'smug_grin' : 'calculating';
    alexAction = 'holding_phone';
    alexLookTarget = { x: -0.22, y: -0.25 };
    alexPhoneAccent = '€1,024.00';
    alexTint = '#22C55E';
    alexTintIntensity = 0.28;
    alexLeft = '50%';
  } else if (shot === 4) {
    alexEmotion = 'panic_sweat';
    alexViseme = isSpeaking ? 'open_ah' : 'tremble_frown';
    alexAction = 'holding_phone';
    alexLookTarget = { x: 0.72, y: -0.28 }; // looking right at Sam's FaceTime card
    alexPhoneAccent = 'CALL: SAM';
    alexTint = '#EF4444';
    alexTintIntensity = 0.45;
    alexLeft = '26%';
  } else if (shot === 5) {
    alexEmotion = frame < 750 ? 'guilty_look' : 'defeated';
    alexViseme = 'teeth_grit';
    alexAction = 'head_in_hands';
    alexLookTarget = { x: 0.45, y: 0.15 }; // guilty glance towards Mia
    alexTint = '#EF4444';
    alexTintIntensity = 0.42;
    alexLeft = '28%';
  } else if (shot === 6) {
    const isTapping = frame >= 955 && frame <= 985;
    alexEmotion = frame < 978 ? 'panic_sweat' : 'relieved_smile';
    alexAction = isTapping ? 'tapping_screen' : 'holding_phone';
    alexActionProgress = isTapping ? (frame - 955) / 30 : shotProgress;
    alexLookTarget = { x: 0.62, y: 0.32 };
    alexPhoneAccent = frame < 978 ? 'SEND €800' : 'SENT €800';
    alexTint = frame < 978 ? '#EF4444' : '#22C55E';
    alexTintIntensity = frame < 978 ? 0.35 : 0.25;
    alexLeft = '24%';
  } else {
    // Shot 7: Golden Payoff
    alexEmotion = 'manic_joy';
    alexViseme = isSpeaking ? 'wide_ee' : 'open_ah';
    alexAction = 'holding_phone';
    alexLookTarget = { x: 0.0, y: 0.32 };
    alexPhoneAccent = '€2,240.00';
    alexTint = '#F59E0B';
    alexTintIntensity = 0.52;
    alexLeft = '50%';
  }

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
      {/* 3-STEM BROADCAST AUDIO MASTER (-14.5 LUFS) */}
      <Audio src={staticFile('audio/dilemma/dilemma_master_mix.mp3')} />

      {/* ============================================================== */}
      {/* PASS 1: BACKGROUND ROOM WITH THIN-LENS DEPTH-OF-FIELD (DoF)    */}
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
      {/* PASS 2: LIVING DUST MOTES IN VOLUMETRIC LIGHT BEAMS            */}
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
          const moteX = (i * 73 + frame * 0.45) % 1080;
          const moteY = (i * 109 + Math.sin(frame * 0.04 + i) * 35 + frame * 0.25) % 1920;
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
      {/* SHOT 2: GLOWING DIGITAL MIDNIGHT CLOCK DISPLAY                 */}
      {/* ============================================================== */}
      {shot === 2 && (
        <div
          style={{
            position: 'absolute',
            top: '210px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid #38BDF8',
            borderRadius: '20px',
            padding: '12px 28px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 0 35px rgba(56, 189, 248, 0.4)',
            zIndex: 45,
          }}
        >
          <span style={{ fontSize: '28px' }}>⏰</span>
          <span
            style={{
              fontFamily: 'monospace',
              fontSize: '36px',
              fontWeight: 900,
              color: '#38BDF8',
              letterSpacing: '3px',
              textShadow: '0 0 15px #38BDF8',
            }}
          >
            {frame < 150 ? '11:59:59 PM' : '12:00:00 AM'}
          </span>
          <span style={{ color: '#FACC15', fontWeight: 800, fontSize: '16px' }}>
            {frame >= 150 ? '⚡ DOUBLING!' : 'WAITING...'}
          </span>
        </div>
      )}

      {/* ============================================================== */}
      {/* SHOT 3: RETIREMENT MILESTONE TARGET CARD                       */}
      {/* ============================================================== */}
      {shot === 3 && (
        <div
          style={{
            position: 'absolute',
            top: '210px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2px solid #22C55E',
            borderRadius: '20px',
            padding: '12px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            boxShadow: '0 0 35px rgba(34, 197, 94, 0.35)',
            zIndex: 45,
          }}
        >
          <span style={{ color: '#86EFAC', fontSize: '13px', fontWeight: 800, letterSpacing: '2px' }}>
            RETIREMENT PROGRESSION (DAY 11 / 20)
          </span>
          <span style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: 900, marginTop: '4px' }}>
            GOAL: €1,000,000.00 IN 9 DAYS
          </span>
        </div>
      )}

      {/* ============================================================== */}
      {/* FOREGROUND HERO: ALEX (PRODUCTION VIRAL PUPPET ENGINE)         */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          bottom: '0%',
          left: alexLeft,
          transform: 'translateX(-50%)',
          transformOrigin: 'bottom center',
          transition: 'left 0.4s ease',
          zIndex: 22,
        }}
      >
        <ViralPuppet
          preset="alex"
          emotion={alexEmotion}
          viseme={alexViseme}
          lookTarget={alexLookTarget}
          action={alexAction}
          actionProgress={alexActionProgress}
          sceneTint={alexTint}
          tintIntensity={alexTintIntensity}
          speechEnergy={isSpeaking ? 0.8 : 0}
          phoneScreenAccent={alexPhoneAccent}
          scale={alexScale}
        />
      </div>

      {/* ============================================================== */}
      {/* SHOT 4: SAM'S FACETIME VIDEO CALL CARD (EVICTION IN THE RAIN)  */}
      {/* ============================================================== */}
      {shot === 4 && (
        <div
          style={{
            position: 'absolute',
            top: '23%',
            right: '8%',
            transform: 'scale(1.15) rotate(2deg)',
            zIndex: 35,
            filter: 'drop-shadow(0 20px 40px rgba(0,0,0,0.85))',
          }}
        >
          <FaceTimeCard scale={1.0} useViralPuppet={true} />
        </div>
      )}

      {/* ============================================================== */}
      {/* SHOT 5: MIA ENTERING ROOM & WARNING MODAL                     */}
      {/* ============================================================== */}
      {shot === 5 && (
        <>
          {/* Mia Confronting Alex (Accusing Arm Pose) */}
          <div
            style={{
              position: 'absolute',
              bottom: '0%',
              left: '74%',
              transform: 'translateX(-50%)',
              transformOrigin: 'bottom center',
              zIndex: 24,
            }}
          >
            <ViralPuppet
              preset="mia"
              emotion="angry_glare"
              viseme={isSpeaking ? 'open_ah' : 'teeth_grit'}
              lookTarget={{ x: -0.65, y: 0.15 }}
              action="pointing_accusingly"
              actionProgress={shotProgress}
              sceneTint="#EF4444"
              tintIntensity={0.35}
              speechEnergy={0.8}
              scale={1.48}
              flipX={true}
            />
          </div>

          {/* Alarming Critical Warning Modal */}
          <div
            style={{
              position: 'absolute',
              top: '22%',
              left: '50%',
              transform: 'translateX(-50%) scale(1.08)',
              zIndex: 48,
            }}
          >
            <WarningModal scale={1.0} />
          </div>
        </>
      )}

      {/* ============================================================== */}
      {/* SHOT 6: COMPACT PHONE PAYMENT CONFIRMATION CARD (Unoccluded)   */}
      {/* ============================================================== */}
      {shot === 6 && (
        <div
          style={{
            position: 'absolute',
            bottom: '16%',
            right: '6%',
            transform: 'scale(0.82) rotate(-2deg)',
            transformOrigin: 'bottom right',
            filter: 'drop-shadow(0 25px 50px rgba(0, 0, 0, 0.85))',
            zIndex: 35,
          }}
        >
          <PhoneScreen
            balance={balance}
            recipientName="Sam (Urgent Rent)"
            isSent={isSent}
            transferAmount={800}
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
      {/* WHISPER-ALIGNED KINETIC POP SUBTITLES (Physical Audio Sync)    */}
      {/* ============================================================== */}
      {currentChunk && (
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
              background: 'rgba(0, 0, 0, 0.82)',
              backdropFilter: 'blur(8px)',
              padding: '16px 32px',
              borderRadius: '24px',
              border: '2px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 14px 44px rgba(0, 0, 0, 0.95)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '14px',
            }}
          >
            {currentChunk.words.map((w, idx) => {
              const cleanWord = w.toUpperCase().replace(/[.,!?;:"]/g, '');
              const isHighlight =
                cleanWord === 'APP' ||
                cleanWord === 'PHONE' ||
                cleanWord === 'DOUBLES' ||
                cleanWord === 'MIDNIGHT' ||
                cleanWord === 'RETIRED' ||
                cleanWord === 'CRYING' ||
                cleanWord === 'LOCKS' ||
                cleanWord === 'EVICTED' ||
                cleanWord === 'SEND' ||
                cleanWord === 'FOREVER' ||
                cleanWord === 'GOLD' ||
                cleanWord === '10X' ||
                cleanWord === 'COMPASSION' ||
                cleanWord.includes('1024') ||
                cleanWord.includes('224') ||
                cleanWord.includes('800');

              return (
                <span
                  key={idx}
                  style={{
                    fontFamily: 'Impact, "Arial Black", sans-serif',
                    fontSize: '52px',
                    fontWeight: 900,
                    letterSpacing: '2px',
                    textTransform: 'uppercase',
                    color: isHighlight ? '#FACC15' : '#FFFFFF',
                    WebkitTextStroke: '4px #000000',
                    paintOrder: 'stroke fill',
                    textShadow: '0 8px 25px rgba(0, 0, 0, 0.95), 0 0 20px rgba(250, 204, 21, 0.5)',
                  }}
                >
                  {w.toUpperCase()}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
