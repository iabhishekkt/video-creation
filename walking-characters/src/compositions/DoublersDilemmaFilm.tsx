import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Audio,
  staticFile,
} from 'remotion';
import {
  ViralPuppet,
  PuppetEmotion,
  PuppetViseme,
  PuppetAction,
} from '../components/vector/ViralPuppet';
import { TopHUD } from '../components/vector/TopHUD';
import { RoomBackground } from '../components/vector/RoomBackground';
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

export const DoublersDilemmaFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --------------------------------------------------------------------------
  // 1. GLOBAL CAMERA GRAMMAR & LENS TRANSFORM ENGINE
  // --------------------------------------------------------------------------
  let cameraScale = 1.2;
  let cameraX = 0;
  let cameraY = 0;
  let cameraRotate = 0;
  let letterboxHeight = 0;

  if (frame < 43) {
    // Scene 1A: Macro ECU on Alex's right eye
    cameraScale = interpolate(frame, [0, 42], [2.6, 2.9]);
    cameraX = -60;
    cameraY = -220;
    letterboxHeight = 140;
  } else if (frame < 95) {
    // Scene 1B: Whip-pull to Low-Angle Hero Shot (-3.5° Dutch Tilt)
    const pull = spring({
      frame: frame - 43,
      fps,
      config: { damping: 12, stiffness: 200 },
    });
    cameraScale = interpolate(pull, [0, 1], [2.9, 1.25]);
    cameraX = interpolate(pull, [0, 1], [-60, 0]);
    cameraY = interpolate(pull, [0, 1], [-220, 0]);
    cameraRotate = interpolate(pull, [0, 1], [0, -3.5]);
    letterboxHeight = interpolate(pull, [0, 1], [140, 0]);
  } else if (frame < 240) {
    // Scene 2: Midnight punch-zooms on doubling beats + dopamine push-in
    const punch =
      frame === 118 || frame === 132 || frame === 146 ? 0.08 : 0;
    cameraScale =
      interpolate(frame, [95, 240], [1.25, 1.45]) + punch;
    cameraX = 0;
    cameraY = 0;
    cameraRotate = interpolate(frame, [95, 240], [-3.5, 0]);
  } else if (frame < 450) {
    // Scene 3: Two-Shot Wide -> Tight Choker Warning at f346
    cameraScale = frame < 346 ? 1.05 : 1.25;
    cameraX = frame < 346 ? interpolate(frame, [240, 345], [-20, 20]) : -30;
    cameraY = 0;
  } else if (frame < 660) {
    // Scene 4: Clock Snap -> 50/50 Diagonal Split Screen
    cameraScale = 1.0;
    cameraX = 0;
    cameraY = 40;
  } else if (frame < 870) {
    // Scene 5: Pressure Cooker Strobe & Dutch Tilt
    cameraScale = 1.22;
    cameraX = 0;
    cameraY = 30;
    cameraRotate = frame > 830 ? 6 : 0;
  } else if (frame < 1080) {
    // Scene 6: Macro 2mm Hover -> Impact Shockwave at f972
    if (frame < 936) {
      cameraScale = 1.45;
      cameraY = 60;
    } else if (frame < 966) {
      cameraScale = 1.8;
      cameraY = -120;
    } else {
      const impact =
        frame >= 972
          ? Math.exp(-Math.pow((frame - 972) * 0.25, 2)) * 0.18
          : 0;
      cameraScale = 1.22 + impact;
      cameraY = 0;
    }
  } else {
    // Scene 7: Transcendence Ascension -> Seamless Loop Match back to Eye ECU
    if (frame < 1246) {
      cameraScale = interpolate(frame, [1080, 1245], [1.1, 1.45]);
      cameraY = -20;
    } else {
      const loopProgress = (frame - 1246) / 44;
      cameraScale = interpolate(loopProgress, [0, 1], [1.45, 2.6]);
      cameraX = interpolate(loopProgress, [0, 1], [0, -60]);
      cameraY = interpolate(loopProgress, [0, 1], [-20, -220]);
      letterboxHeight = interpolate(loopProgress, [0, 1], [0, 140]);
    }
  }

  // --------------------------------------------------------------------------
  // 2. COLOR BIBLE & EMOTIONAL LIGHTING STATE
  // --------------------------------------------------------------------------
  let bgHex = '#070A12';
  let sceneTint = '#10B981';
  let tintIntensity = 0.45;

  if (frame >= 72 && frame < 80) {
    sceneTint = '#EF4444';
    tintIntensity = 0.75;
  } else if (frame >= 95 && frame < 346) {
    bgHex = '#0F172A';
    sceneTint = '#F59E0B';
    tintIntensity = interpolate(frame, [95, 240], [0.2, 0.65], {
      extrapolateRight: 'clamp',
    });
  } else if (frame >= 346 && frame < 660) {
    bgHex = '#111827';
    sceneTint = '#38BDF8';
    tintIntensity = 0.35;
  } else if (frame >= 660 && frame < 972) {
    // 2Hz Emergency Crimson Strobe
    const strobe = Math.sin(frame * 0.45) > 0;
    bgHex = strobe ? '#2A0810' : '#090D16';
    sceneTint = '#FF1744';
    tintIntensity = strobe ? 0.8 : 0.35;
  } else if (frame >= 972 && frame < 975) {
    // 3-Frame White Sacrifice Flash
    bgHex = '#FFFFFF';
    sceneTint = '#FFFFFF';
    tintIntensity = 0.95;
  } else if (frame >= 975 && frame < 1141) {
    // Cold Ash Ruin
    bgHex = '#1E293B';
    sceneTint = '#475569';
    tintIntensity = 0.2;
  } else if (frame >= 1141 && frame < 1266) {
    // 10X Transcendence Gold
    bgHex = '#271A05';
    sceneTint = '#F59E0B';
    tintIntensity = 0.8;
  } else if (frame >= 1266) {
    // Seamless Loop Crossfade to Frame 0 Indigo/Emerald
    bgHex = '#070A12';
    sceneTint = '#10B981';
    tintIntensity = 0.45;
  }

  // --------------------------------------------------------------------------
  // 3. DYNAMIC BALANCE CALCULATION
  // --------------------------------------------------------------------------
  const balance =
    frame < 95
      ? 1
      : frame < 240
      ? Math.min(512, Math.floor(Math.pow(2, interpolate(frame, [95, 235], [0, 9], { extrapolateRight: 'clamp' }))))
      : frame < 972
      ? 1024
      : frame < 1141
      ? 224
      : 2240;

  const isCrisis = frame >= 496 && frame < 972;
  const isGolden = frame >= 1141;

  // --------------------------------------------------------------------------
  // 4. WHISPER WORD-ALIGNED SUBTITLE LOOKUP
  // --------------------------------------------------------------------------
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

  // --------------------------------------------------------------------------
  // 5. ALEX PUPPET STATE MATRIX
  // --------------------------------------------------------------------------
  let alexEmotion: PuppetEmotion = 'wide_shock';
  let alexViseme: PuppetViseme = 'open_ah';
  let alexAction: PuppetAction = 'holding_phone';
  let alexLook = { x: 0, y: 0.65 };
  let alexTapProgress = 0;

  if (frame >= 43 && frame < 72) {
    alexEmotion = 'calculating';
    alexViseme = 'wide_ee';
    alexLook = { x: Math.sin(frame * 0.5) * 0.35, y: 0.5 };
  } else if (frame >= 72 && frame < 95) {
    alexEmotion = 'panic_sweat';
    alexViseme = 'teeth_grit';
    alexLook = { x: 0, y: 0 };
  } else if (frame >= 95 && frame < 206) {
    alexEmotion = 'smug_grin';
    alexViseme = speechViseme;
    alexLook = { x: 0.15, y: 0.45 };
  } else if (frame >= 206 && frame < 346) {
    alexEmotion = 'manic_joy';
    alexViseme = 'wide_ee';
    alexLook = { x: 0.3, y: -0.35 };
  } else if (frame >= 346 && frame < 496) {
    alexEmotion = 'guilty_look';
    alexViseme = 'idle';
    alexLook = { x: 0.75, y: -0.15 };
  } else if (frame >= 496 && frame < 660) {
    alexEmotion = 'panic_sweat';
    alexViseme = 'round_oh';
    alexLook = { x: 0.75, y: -0.65 };
  } else if (frame >= 660 && frame < 870) {
    alexEmotion = 'crying_distress';
    alexViseme = 'teeth_grit';
    alexAction = 'head_in_hands';
    alexLook = { x: frame % 30 < 15 ? 0.8 : 0, y: frame % 30 < 15 ? -0.2 : -0.85 };
  } else if (frame >= 870 && frame < 972) {
    alexEmotion = frame < 936 ? 'desperate_plea' : 'relieved_smile';
    alexViseme = 'idle';
    alexAction = 'tapping_screen';
    // 2mm trembling hover right before contact at 0.50
    alexTapProgress = 0.38 + Math.sin(frame * 1.8) * 0.04;
    alexLook = { x: 0, y: 0.6 };
  } else if (frame >= 972 && frame < 1141) {
    alexEmotion = 'defeated';
    alexViseme = frame < 1010 ? 'open_ah' : 'idle';
    alexAction = 'tapping_screen';
    alexTapProgress = interpolate(frame, [972, 1000], [0.5, 1.0], {
      extrapolateRight: 'clamp',
    });
    alexLook = { x: 0, y: 0.7 };
  } else if (frame >= 1141 && frame < 1246) {
    alexEmotion = frame < 1180 ? 'wide_shock' : 'relieved_smile';
    alexViseme = speechViseme;
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: 0.45 };
  } else if (frame >= 1246) {
    alexEmotion = 'wide_shock';
    alexViseme = 'open_ah';
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: 0.65 };
  }

  // --------------------------------------------------------------------------
  // 6. PER-SCENE TYPOGRAPHY SAFE ZONES
  // --------------------------------------------------------------------------
  let subY = '80%';
  let subRotate = 0;
  let subAlign = 'center';

  if (frame < 43) {
    // Above macro eye in upper letterbox
    subY = '16%';
  } else if (frame >= 496 && frame < 660) {
    // Below characters in lower safe zone
    subY = '84%';
  } else if (frame >= 660 && frame < 870) {
    // Lower safe zone below confronting characters
    subY = '84%';
  } else if (frame >= 870 && frame < 972) {
    subY = '84%';
  } else if (frame >= 1141 && frame < 1246) {
    subY = '80%';
  } else if (frame >= 1246) {
    subY = '16%';
  }

  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: 'hidden' }}>
      {/* 3-STEM BROADCAST MASTER AUDIO (-14.5 LUFS) */}
      <Audio src={staticFile('audio/dilemma/dilemma_master_mix.mp3')} />

      {/* BACKGROUND ROOM WITH THIN-LENS DEPTH-OF-FIELD */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          filter: `blur(${frame >= 496 && frame < 972 ? 8 : 3}px)`,
          transform: 'scale(1.06)',
          zIndex: 1,
        }}
      >
        <RoomBackground mood={isCrisis ? 'alarm' : isGolden ? 'golden' : 'dark'} />
      </div>

      {/* LIVING DUST MOTES IN VOLUMETRIC LIGHT */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      >
        {Array.from({ length: 16 }).map((_, i) => {
          const moteX = (i * 73 + frame * 0.4) % 1080;
          const moteY = (i * 109 + Math.sin(frame * 0.04 + i) * 35 + frame * 0.2) % 1920;
          const moteSize = 2.5 + (i % 3) * 1.5;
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
                opacity: 0.25 + 0.2 * Math.sin(frame * 0.08 + i),
              }}
            />
          );
        })}
      </div>

      {/* TOP GLASSMORPHIC STATUS HUD */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 60 }}>
        <TopHUD
          balance={balance}
          day={frame < 240 ? 1 : 11}
          multiplierText={isGolden ? '10x MULTIPLIER UNLOCKED' : isCrisis ? 'DO NOT WITHDRAW' : 'x2 TOMORROW'}
          statusText={isGolden ? 'BONUS ACTIVE' : isCrisis ? 'DEADLINE ALERT' : 'AT MIDNIGHT'}
          isCrisis={isCrisis}
        />
      </div>

      {/* SCENE 2: DIGITAL WALL CLOCK DISPLAY */}
      {frame >= 95 && frame < 240 && (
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
            zIndex: 55,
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

      {/* SCENE 3: RETIREMENT PROGRESSION WALL CHART */}
      {frame >= 240 && frame < 450 && (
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
            zIndex: 55,
          }}
        >
          <span style={{ color: '#86EFAC', fontSize: '13px', fontWeight: 800, letterSpacing: '2px' }}>
            RETIREMENT PROGRESSION (DAY 11 / 20)
          </span>
          <span style={{ color: '#FFFFFF', fontSize: '24px', fontWeight: 900, marginTop: '4px' }}>
            DAY 11: €1,024 ──► DAY 20: €1,048,576
          </span>
        </div>
      )}

      {/* SCENE 5: CRITICAL WARNING MODAL */}
      {frame >= 660 && frame < 870 && (
        <div
          style={{
            position: 'absolute',
            top: '22%',
            left: '50%',
            transform: 'translateX(-50%) scale(1.08)',
            zIndex: 55,
          }}
        >
          <WarningModal scale={1.0} />
        </div>
      )}

      {/* ============================================================== */}
      {/* CAMERA RIG CONTAINER (ARGON CINEMATIC TRANSFORM ENGINE)       */}
      {/* ============================================================== */}
      <AbsoluteFill
        style={{
          transform: `translate(${cameraX}px, ${cameraY}px) scale(${cameraScale}) rotate(${cameraRotate}deg)`,
          transformOrigin: 'center center',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20,
        }}
      >
        {/* ZONE A: ALEX (PRIMARY PROTAGONIST) */}
        <div
          style={{
            position: 'absolute',
            left: (frame >= 240 && frame < 450) || (frame >= 660 && frame < 870) ? 50 : 190,
            bottom: 120,
            transition: 'left 0.4s ease',
          }}
        >
          <ViralPuppet
            preset="alex"
            emotion={alexEmotion}
            viseme={alexViseme}
            lookTarget={alexLook}
            action={alexAction}
            actionProgress={alexTapProgress}
            sceneTint={sceneTint}
            tintIntensity={tintIntensity}
            phoneScreenAccent={frame >= 1141 ? '€2,240.00' : `€${balance}.00`}
            speechEnergy={isSpeaking ? 0.8 : 0.15}
          />
        </div>

        {/* ZONE B: MIA (THRESHOLD OF CALCULATION — SCENES 3, 5, 6, 7) */}
        {frame >= 240 && (frame < 450 || frame >= 660) && (
          <div
            style={{
              position: 'absolute',
              right: 20,
              bottom: 150,
            }}
          >
            <ViralPuppet
              preset="mia"
              emotion={
                frame >= 972
                  ? 'wide_shock'
                  : frame >= 660
                  ? 'betrayed_rage'
                  : 'angry_glare'
              }
              viseme={
                frame >= 660 && frame < 755
                  ? 'open_ah'
                  : frame >= 346 && frame < 440
                  ? 'teeth_grit'
                  : 'idle'
              }
              lookTarget={{ x: -0.85, y: 0.25 }}
              action={
                frame >= 972 && frame < 1141
                  ? 'head_in_hands'
                  : 'pointing_accusingly'
              }
              actionProgress={interpolate(frame % 45, [0, 45], [0.2, 1.0])}
              sceneTint={sceneTint}
              tintIntensity={tintIntensity}
              flipX
              scale={0.95}
            />
          </div>
        )}
      </AbsoluteFill>

      {/* ============================================================== */}
      {/* ZONE C: SAM'S FREEZING ALLEY SPLIT-SCREEN (SCENES 4 & 5)      */}
      {/* ============================================================== */}
      <Sequence from={496} durationInFrames={374}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: 760,
            backgroundColor: '#082F49',
            clipPath: 'polygon(0 0, 100% 0, 100% 78%, 0 98%)',
            borderBottom: '8px solid #E0F2FE',
            overflow: 'hidden',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9)',
            zIndex: 40,
          }}
        >
          {/* Rain streaks in alley */}
          {Array.from({ length: 14 }).map((_, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${((i * 47 + frame * 3.5) % 1080)}px`,
                top: `${((i * 59 + frame * 14) % 760)}px`,
                width: '2px',
                height: '18px',
                backgroundColor: 'rgba(186, 230, 253, 0.55)',
                transform: 'rotate(-18deg)',
                pointerEvents: 'none',
              }}
            />
          ))}

          {/* EVICTION NOTICE TAPE TAG */}
          <div
            style={{
              position: 'absolute',
              top: '110px',
              left: '40px',
              padding: '6px 14px',
              background: 'rgba(239, 68, 68, 0.92)',
              border: '2px solid #FFFFFF',
              borderRadius: '8px',
              color: '#FFFFFF',
              fontSize: '14px',
              fontWeight: 900,
              fontFamily: 'monospace',
              transform: 'rotate(-6deg)',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.6)',
              zIndex: 45,
            }}
          >
            FINAL EVICTION — LOCKOUT IN 60s
          </div>

          {/* Sam Weeping in Freezing Rain */}
          <div style={{ position: 'absolute', right: 80, top: -60 }}>
            <ViralPuppet
              preset="sam"
              emotion={frame < 756 ? 'crying_distress' : 'sobbing_collapse'}
              viseme={frame % 10 < 5 ? 'open_ah' : 'tremble_frown'}
              lookTarget={{ x: -0.75, y: 0.65 }}
              action="shivering"
              actionProgress={(frame % 20) / 20}
              sceneTint="#0284C7"
              tintIntensity={0.65}
              flipX
              scale={0.88}
            />
          </div>
        </div>
      </Sequence>

      {/* ============================================================== */}
      {/* SCENE 7: CELESTIAL GOLDEN CELEBRATION BURST                   */}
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
            zIndex: 45,
          }}
        >
          {Array.from({ length: 28 }).map((_, i) => {
            const angle = (i / 28) * Math.PI * 2;
            const dist = interpolate(frame - 1141, [0, 140], [30, 750 + (i % 5) * 80]);
            const pX = 540 + Math.cos(angle) * dist;
            const pY = 960 + Math.sin(angle) * dist;
            const pSize = 14 + (i % 4) * 9;
            const pOpacity = interpolate(frame - 1141, [0, 25, 110, 149], [0, 1, 0.95, 0]);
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
      {/* CINEMATIC MACRO LETTERBOX BARS (SCENE 1A & 7C LOOP MATCH)      */}
      {/* ============================================================== */}
      {letterboxHeight > 0 && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              width: '100%',
              height: letterboxHeight,
              backgroundColor: '#000000',
              zIndex: 80,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              width: '100%',
              height: letterboxHeight,
              backgroundColor: '#000000',
              zIndex: 80,
            }}
          />
        </>
      )}

      {/* ============================================================== */}
      {/* WHISPER-ALIGNED KINETIC POP SUBTITLES (PER-SCENE SAFE ZONES)   */}
      {/* ============================================================== */}
      {currentChunk && (
        <div
          style={{
            position: 'absolute',
            top: subY,
            left: 0,
            width: '100%',
            display: 'flex',
            justifyContent: subAlign,
            alignItems: 'center',
            padding: '0 40px',
            transform: `scale(${subSpring}) rotate(${subRotate}deg)`,
            transformOrigin: 'center center',
            zIndex: 75,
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
                cleanWord === 'MILLIONAIRE' ||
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
    </AbsoluteFill>
  );
};

export default DoublersDilemmaFilm;
