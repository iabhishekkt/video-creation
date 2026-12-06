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
import { FaceTimeCard } from '../components/vector/FaceTimeCard';
import { DoublerAppCard } from '../components/vector/DoublerAppCard';
import { DilemmaDecisionCard } from '../components/vector/DilemmaDecisionCard';
import { GoldenMultiplierCard } from '../components/vector/GoldenMultiplierCard';
import { KineticCaption } from '../components/KineticCaption';
import { getAlexViseme, getSamViseme, getMiaViseme } from '../utils/rhubarbSync';

export const DilemmaMasterpieceV10: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --------------------------------------------------------------------------
  // 1. DYNAMIC BALANCE TRACKER (DISCRETE REALISTIC EXPONENTIAL DOUBLING)
  // --------------------------------------------------------------------------
  let balance = 1;
  if (frame < 95) {
    balance = 1;
  } else if (frame < 120) {
    balance = 2;
  } else if (frame < 135) {
    balance = 4;
  } else if (frame < 150) {
    balance = 8;
  } else if (frame < 165) {
    balance = 16;
  } else if (frame < 180) {
    balance = 32;
  } else if (frame < 195) {
    balance = 64;
  } else if (frame < 210) {
    balance = 128;
  } else if (frame < 225) {
    balance = 256;
  } else if (frame < 240) {
    balance = 512;
  } else if (frame < 972) {
    balance = 1024;
  } else if (frame < 1141) {
    balance = 224;
  } else {
    balance = 2240;
  }

  const isCrisis = frame >= 450 && frame < 972;
  const isGolden = frame >= 1141;

  // --------------------------------------------------------------------------
  // 2. CAMERA ENGINE & CINEMATIC FRAMING (ARGON 3D STAGE)
  // --------------------------------------------------------------------------
  let cameraScale = 1.0;
  let cameraX = 0;
  let cameraY = 0;
  let cameraRotate = 0;
  let letterboxHeight = 0;

  if (frame < 43) {
    // Scene 1A: Tense close-up on Alex holding glowing phone
    cameraScale = interpolate(frame, [0, 42], [1.35, 1.45]);
    cameraY = -40;
    letterboxHeight = 100;
  } else if (frame < 95) {
    // Scene 1B: Whip-pull to reveal the Doubler App
    const pull = spring({
      frame: frame - 43,
      fps,
      config: { damping: 12, stiffness: 220 },
    });
    cameraScale = interpolate(pull, [0, 1], [1.45, 1.0]);
    cameraY = interpolate(pull, [0, 1], [-40, 0]);
    cameraRotate = interpolate(pull, [0, 1], [0, -2.5]);
    letterboxHeight = interpolate(pull, [0, 1], [100, 0]);
  } else if (frame < 240) {
    // Scene 2: Doubling push-in with discrete punch on midnight
    const punch = frame >= 148 && frame <= 154 ? 0.05 : 0;
    cameraScale = interpolate(frame, [95, 240], [1.0, 1.15]) + punch;
    cameraRotate = interpolate(frame, [95, 240], [-2.5, 0]);
  } else if (frame < 450) {
    // Scene 3: Clean two-shot wide
    cameraScale = 1.0;
    cameraX = 0;
    cameraY = 0;
  } else if (frame < 660) {
    // Scene 4: Emergency Call Stage
    cameraScale = 1.02;
    cameraY = 20;
  } else if (frame < 870) {
    // Scene 5: Dilemma Pressure Cooker
    cameraScale = 1.08;
    cameraY = 30;
    cameraRotate = frame > 820 ? Math.sin(frame * 0.3) * 1.5 : 0;
  } else if (frame < 1080) {
    // Scene 6: Macro Push into Send Button & Impact at f972
    if (frame < 972) {
      cameraScale = interpolate(frame, [870, 971], [1.08, 1.25]);
      cameraY = 40;
    } else {
      // Impact camera shake after send
      const impactAge = frame - 972;
      const shake =
        impactAge < 20 ? Math.sin(impactAge * 1.5) * Math.exp(-impactAge * 0.2) * 14 : 0;
      cameraScale = 1.12;
      cameraX = shake;
      cameraY = 0;
    }
  } else {
    // Scene 7: Celestial Golden Ascension & Match Cut
    if (frame < 1246) {
      cameraScale = interpolate(frame, [1080, 1245], [1.0, 1.25]);
    } else {
      // Loop match cut zooming into Alex's golden eye
      const loopProgress = (frame - 1246) / 44;
      cameraScale = interpolate(loopProgress, [0, 1], [1.25, 2.2]);
      cameraY = interpolate(loopProgress, [0, 1], [0, -180]);
      letterboxHeight = interpolate(loopProgress, [0, 1], [0, 100]);
    }
  }

  // --------------------------------------------------------------------------
  // 3. COLOR PALETTE & LIGHTING AMBIENCE
  // --------------------------------------------------------------------------
  let bgHex = '#070A12';
  let sceneTint = '#10B981';
  let tintIntensity = 0.35;

  if (frame >= 95 && frame < 240) {
    bgHex = '#0F172A';
    sceneTint = '#38BDF8';
    tintIntensity = 0.45;
  } else if (frame >= 240 && frame < 450) {
    bgHex = '#0B132B';
    sceneTint = '#10B981';
    tintIntensity = 0.4;
  } else if (frame >= 450 && frame < 660) {
    bgHex = '#0B1528';
    sceneTint = '#0284C7';
    tintIntensity = 0.5;
  } else if (frame >= 660 && frame < 972) {
    // Emergency Red Strobe
    const redStrobe = Math.sin(frame * 0.5) > 0;
    bgHex = redStrobe ? '#250810' : '#0B0F19';
    sceneTint = '#EF4444';
    tintIntensity = redStrobe ? 0.75 : 0.35;
  } else if (frame >= 972 && frame < 975) {
    // 3-Frame Pure White Sacrifice Flash
    bgHex = '#FFFFFF';
    sceneTint = '#FFFFFF';
    tintIntensity = 1.0;
  } else if (frame >= 975 && frame < 1141) {
    // Cold Ash Despair
    bgHex = '#111827';
    sceneTint = '#475569';
    tintIntensity = 0.25;
  } else if (frame >= 1141) {
    // 10X Transcendence Radiant Gold
    bgHex = '#241604';
    sceneTint = '#F59E0B';
    tintIntensity = 0.85;
  }

  // --------------------------------------------------------------------------
  // 4. RHUBARB LIP-SYNC & PUPPET ACTING STATES
  // --------------------------------------------------------------------------
  // Alex Acting State
  let alexEmotion: PuppetEmotion = 'wide_shock';
  let alexViseme: PuppetViseme = 'idle';
  let alexAction: PuppetAction = 'holding_phone';
  let alexLook = { x: 0, y: 0.65 };
  let alexTapProgress = 0;

  if (frame < 95) {
    // Scene 1: Disbelief as app appears
    alexEmotion = 'wide_shock';
    alexViseme = 'idle';
    alexLook = { x: 0, y: 0.65 };
  } else if (frame < 240) {
    // Scene 2: Greedy delight as balance doubles
    alexEmotion = frame < 150 ? 'calculating' : 'smug_grin';
    alexViseme = 'idle';
    alexLook = { x: 0.2, y: 0.4 };
  } else if (frame < 450) {
    // Scene 3: Alex speaks his dream! EXACT Rhubarb phonemes!
    alexEmotion = 'manic_joy';
    alexViseme = getAlexViseme(frame);
    alexLook = { x: 0.4, y: -0.2 };
  } else if (frame < 660) {
    // Scene 4: Sam calls! Alex in frozen panic
    alexEmotion = 'panic_sweat';
    alexViseme = 'idle';
    alexLook = { x: 0.65, y: -0.7 }; // Looking up-right at Sam's call card!
  } else if (frame < 870) {
    // Scene 5: Confrontation agony!
    alexEmotion = 'crying_distress';
    alexViseme = 'teeth_grit';
    alexAction = 'head_in_hands';
    alexLook = { x: Math.sin(frame * 0.2) * 0.5, y: -0.3 };
  } else if (frame < 972) {
    // Scene 6: Trembling finger over SEND button
    alexEmotion = frame < 930 ? 'desperate_plea' : 'relieved_smile';
    alexViseme = 'idle';
    alexAction = 'tapping_screen';
    alexTapProgress = interpolate(frame, [870, 971], [0.2, 0.95]);
    alexLook = { x: 0, y: 0.6 };
  } else if (frame < 1141) {
    // Defeated silence
    alexEmotion = 'defeated';
    alexViseme = 'idle';
    alexAction = 'tapping_screen';
    alexTapProgress = 1.0;
    alexLook = { x: 0, y: 0.65 };
  } else {
    // Scene 7: Golden ecstasy!
    alexEmotion = frame < 1180 ? 'wide_shock' : 'relieved_smile';
    alexViseme = 'idle';
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: 0.35 };
  }

  // Mia Acting State (Scenes 3, 5, 6, 7)
  let miaEmotion: PuppetEmotion = 'neutral';
  let miaViseme: PuppetViseme = 'idle';
  let miaAction: PuppetAction = 'idle';

  if (frame >= 240 && frame < 450) {
    // Scene 3: Entering room, proud of Alex
    miaEmotion = 'relieved_smile';
    miaViseme = 'idle';
    miaAction = 'idle';
  } else if (frame >= 660 && frame < 870) {
    // Scene 5: Mia screaming at Alex! EXACT Rhubarb phonemes!
    miaEmotion = 'betrayed_rage';
    miaViseme = getMiaViseme(frame);
    miaAction = 'pointing_accusingly';
  } else if (frame >= 870 && frame < 972) {
    // Scene 6: Watching Alex with tense breath
    miaEmotion = 'angry_glare';
    miaViseme = 'idle';
    miaAction = 'pointing_accusingly';
  } else if (frame >= 972 && frame < 1141) {
    // Sacrificed! Shocked silence
    miaEmotion = 'wide_shock';
    miaViseme = 'idle';
    miaAction = 'head_in_hands';
  } else if (frame >= 1141) {
    // Golden multiplier celebration!
    miaEmotion = 'manic_joy';
    miaViseme = 'idle';
    miaAction = 'idle';
  }

  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: 'hidden' }}>
      {/* 1. BROADCAST 3-STEM MASTER AUDIO */}
      <Audio src={staticFile('audio/dilemma/dilemma_master_mix.mp3')} />

      {/* 2. LIVING ATMOSPHERIC ROOM BACKGROUND */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          filter: `blur(${frame >= 450 && frame < 972 ? 6 : 2}px)`,
          transform: 'scale(1.05)',
          zIndex: 1,
        }}
      >
        <RoomBackground mood={isCrisis ? 'alarm' : isGolden ? 'golden' : 'dark'} />
      </div>

      {/* 3. VOLUMETRIC DUST MOTES */}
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
        {Array.from({ length: 18 }).map((_, i) => {
          const mX = (i * 67 + frame * 0.45) % 1080;
          const mY = (i * 97 + Math.sin(frame * 0.04 + i) * 30 + frame * 0.25) % 1920;
          const mSize = 2.5 + (i % 3) * 1.5;
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: `${mX}px`,
                top: `${mY}px`,
                width: `${mSize}px`,
                height: `${mSize}px`,
                borderRadius: '50%',
                backgroundColor: isGolden ? '#FDE047' : '#FFFFFF',
                boxShadow: isGolden
                  ? '0 0 10px #F59E0B'
                  : '0 0 8px rgba(255, 255, 255, 0.7)',
                opacity: 0.25 + 0.2 * Math.sin(frame * 0.08 + i),
              }}
            />
          );
        })}
      </div>

      {/* 4. TOP STATUS HUD */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 70 }}>
        <TopHUD
          balance={balance}
          day={frame < 240 ? 1 : 11}
          multiplierText={
            isGolden
              ? '✨ 10X MULTIPLIER UNLOCKED'
              : isCrisis
              ? 'DO NOT WITHDRAW'
              : 'x2 TOMORROW'
          }
          statusText={
            isGolden ? 'BONUS ACTIVE' : isCrisis ? 'DEADLINE ALERT' : 'AT MIDNIGHT'
          }
          isCrisis={isCrisis}
        />
      </div>

      {/* 5. CAMERA RIG CONTAINER (ARGON 3D STAGE) */}
      <AbsoluteFill
        style={{
          transform: `translate(${cameraX}px, ${cameraY}px) scale(${cameraScale}) rotate(${cameraRotate}deg)`,
          transformOrigin: 'center center',
          zIndex: 20,
        }}
      >
        {/* ============================================================== */}
        {/* SCENE 1, 2, 3: DOUBLER APP FLOATING CARD IN UPPER CENTER      */}
        {/* ============================================================== */}
        {frame < 450 && (
          <div
            style={{
              position: 'absolute',
              top: '200px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 35,
            }}
          >
            <DoublerAppCard
              scene={frame < 95 ? 1 : frame < 240 ? 2 : 3}
              balance={balance}
            />
          </div>
        )}

        {/* ============================================================== */}
        {/* SCENE 4: EMERGENCY FACETIME CALL FROM SAM (TOP RIGHT)         */}
        {/* ============================================================== */}
        {frame >= 450 && frame < 660 && (
          <div
            style={{
              position: 'absolute',
              top: '190px',
              right: '60px',
              zIndex: 45,
            }}
          >
            <FaceTimeCard scale={1.22} useViralPuppet />
          </div>
        )}

        {/* ============================================================== */}
        {/* SCENE 5: CENTRAL DILEMMA DECISION CARD                        */}
        {/* ============================================================== */}
        {frame >= 660 && frame < 870 && (
          <div
            style={{
              position: 'absolute',
              top: '240px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
            }}
          >
            <DilemmaDecisionCard />
          </div>
        )}

        {/* ============================================================== */}
        {/* SCENE 7: CELESTIAL GOLDEN MULTIPLIER PAYOFF CARD              */}
        {/* ============================================================== */}
        {frame >= 1141 && (
          <div
            style={{
              position: 'absolute',
              top: '220px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
            }}
          >
            <GoldenMultiplierCard scale={1.05} />
          </div>
        )}

        {/* ============================================================== */}
        {/* ZONE A: ALEX (PRIMARY PROTAGONIST - PERFECT SPATIAL STAGING)   */}
        {/* ============================================================== */}
        <div
          style={{
            position: 'absolute',
            // In 2-character scenes (3, 5, 6, 7), Alex stays firmly on camera LEFT!
            left:
              frame >= 240 && frame < 450
                ? 40
                : frame >= 450 && frame < 660
                ? 60
                : frame >= 660
                ? 30
                : 220,
            bottom: 240,
            transition: 'left 0.3s ease',
            zIndex: 30,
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
            phoneScreenAccent={isGolden ? '#F59E0B' : `€${balance}.00`}
            speechEnergy={alexViseme !== 'idle' ? 0.85 : 0.1}
            scale={frame >= 240 ? 0.92 : 1.0}
          />
        </div>

        {/* ============================================================== */}
        {/* ZONE B: MIA (CALCULATING ADVISOR - ALWAYS CAMERA RIGHT)        */}
        {/* ============================================================== */}
        {frame >= 240 && (
          <div
            style={{
              position: 'absolute',
              right: 30, // Firmly staged on camera RIGHT with 220px separation!
              bottom: 240,
              zIndex: 29,
            }}
          >
            <ViralPuppet
              preset="mia"
              emotion={miaEmotion}
              viseme={miaViseme}
              lookTarget={{ x: -0.75, y: 0.35 }}
              action={miaAction}
              actionProgress={interpolate(frame % 30, [0, 30], [0.2, 1.0])}
              sceneTint={sceneTint}
              tintIntensity={tintIntensity}
              flipX // Faces toward Alex on the left!
              scale={0.92}
            />
          </div>
        )}
      </AbsoluteFill>

      {/* ================================================================ */}
      {/* 6. CINEMATIC MACRO LETTERBOX BARS                                */}
      {/* ================================================================ */}
      {letterboxHeight > 0 && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 0,
              width: '100%',
              height: letterboxHeight,
              backgroundColor: '#000000',
              zIndex: 85,
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: 0,
              width: '100%',
              height: letterboxHeight,
              backgroundColor: '#000000',
              zIndex: 85,
            }}
          />
        </>
      )}

      {/* ================================================================ */}
      {/* 7. KINETIC HIGH-VOLTAGE SUBTITLES (EXACT SYNC, SPEAKER COLORS)    */}
      {/* ================================================================ */}
      <KineticCaption bottom={120} />
    </AbsoluteFill>
  );
};

export default DilemmaMasterpieceV10;
