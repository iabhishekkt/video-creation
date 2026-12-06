import React from 'react';
import {
  AbsoluteFill,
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

export const DilemmaMasterpieceV11: React.FC = () => {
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
  // 2. CAMERA ENGINE & CINEMATIC FRAMING
  // --------------------------------------------------------------------------
  let cameraScale = 1.0;
  let cameraX = 0;
  let cameraY = 0;
  let cameraRotate = 0;
  let letterboxHeight = 0;

  if (frame < 43) {
    // Scene 1A: Clean tense opening framing on Alex holding phone
    cameraScale = interpolate(frame, [0, 42], [1.08, 1.15]);
    cameraY = 10;
    letterboxHeight = 80;
  } else if (frame < 95) {
    // Scene 1B: Whip-pull to hero shot
    const pull = spring({
      frame: frame - 43,
      fps,
      config: { damping: 12, stiffness: 220 },
    });
    cameraScale = interpolate(pull, [0, 1], [1.15, 1.0]);
    cameraY = interpolate(pull, [0, 1], [10, 0]);
    cameraRotate = interpolate(pull, [0, 1], [0, -2.0]);
    letterboxHeight = interpolate(pull, [0, 1], [80, 0]);
  } else if (frame < 240) {
    // Scene 2: Doubling push-in
    const punch = frame >= 148 && frame <= 154 ? 0.04 : 0;
    cameraScale = interpolate(frame, [95, 240], [1.0, 1.12]) + punch;
    cameraRotate = interpolate(frame, [95, 240], [-2.0, 0]);
  } else if (frame < 450) {
    // Scene 3: Clean solo wide for Alex's dream
    cameraScale = 1.0;
    cameraX = 0;
    cameraY = 0;
  } else if (frame < 660) {
    // Scene 4: Emergency Call Stage (Alex alone facing Sam)
    cameraScale = 1.02;
    cameraY = 15;
  } else if (frame < 870) {
    // Scene 5: Pressure Cooker with Mia
    cameraScale = 1.05;
    cameraY = 20;
    cameraRotate = frame > 820 ? Math.sin(frame * 0.3) * 1.5 : 0;
  } else if (frame < 1080) {
    // Scene 6: Macro Push into Send Button & Impact at f972
    if (frame < 972) {
      cameraScale = interpolate(frame, [870, 971], [1.05, 1.2]);
      cameraY = 30;
    } else {
      const impactAge = frame - 972;
      const shake =
        impactAge < 20
          ? Math.sin(impactAge * 1.5) * Math.exp(-impactAge * 0.2) * 12
          : 0;
      cameraScale = 1.1;
      cameraX = shake;
      cameraY = 0;
    }
  } else {
    // Scene 7: Golden Ascension & Seamless Loop Match Cut
    if (frame < 1246) {
      cameraScale = interpolate(frame, [1080, 1245], [1.0, 1.18]);
    } else {
      const loopProgress = (frame - 1246) / 44;
      cameraScale = interpolate(loopProgress, [0, 1], [1.18, 2.0]);
      cameraY = interpolate(loopProgress, [0, 1], [0, -160]);
      letterboxHeight = interpolate(loopProgress, [0, 1], [0, 80]);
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
    const redStrobe = Math.sin(frame * 0.5) > 0;
    bgHex = redStrobe ? '#250810' : '#0B0F19';
    sceneTint = '#EF4444';
    tintIntensity = redStrobe ? 0.75 : 0.35;
  } else if (frame >= 972 && frame < 975) {
    bgHex = '#FFFFFF';
    sceneTint = '#FFFFFF';
    tintIntensity = 1.0;
  } else if (frame >= 975 && frame < 1141) {
    bgHex = '#111827';
    sceneTint = '#475569';
    tintIntensity = 0.25;
  } else if (frame >= 1141) {
    bgHex = '#241604';
    sceneTint = '#F59E0B';
    tintIntensity = 0.85;
  }

  // --------------------------------------------------------------------------
  // 4. RHUBARB LIP-SYNC & PUPPET ACTING STATES
  // --------------------------------------------------------------------------
  let alexEmotion: PuppetEmotion = 'wide_shock';
  let alexViseme: PuppetViseme = 'idle';
  let alexAction: PuppetAction = 'holding_phone';
  let alexLook = { x: 0, y: 0.65 };
  let alexTapProgress = 0;

  if (frame < 95) {
    alexEmotion = 'wide_shock';
    alexViseme = 'idle';
    alexLook = { x: 0, y: 0.65 };
  } else if (frame < 240) {
    alexEmotion = frame < 150 ? 'calculating' : 'smug_grin';
    alexViseme = 'idle';
    alexLook = { x: 0.2, y: 0.4 };
  } else if (frame < 450) {
    // Alex speaks his ambition! Real Rhubarb phonemes!
    alexEmotion = 'manic_joy';
    alexViseme = getAlexViseme(frame);
    alexLook = { x: 0.35, y: -0.2 };
  } else if (frame < 660) {
    // Sam calling! Alex frozen in panic
    alexEmotion = 'panic_sweat';
    alexViseme = 'idle';
    alexLook = { x: 0.7, y: -0.7 };
  } else if (frame < 870) {
    // Confrontation agony!
    alexEmotion = 'crying_distress';
    alexViseme = 'teeth_grit';
    alexAction = 'head_in_hands';
    alexLook = { x: Math.sin(frame * 0.2) * 0.5, y: -0.3 };
  } else if (frame < 972) {
    // Trembling over send button
    alexEmotion = frame < 930 ? 'desperate_plea' : 'relieved_smile';
    alexViseme = 'idle';
    alexAction = 'tapping_screen';
    alexTapProgress = interpolate(frame, [870, 971], [0.2, 0.95]);
    alexLook = { x: 0, y: 0.6 };
  } else if (frame < 1141) {
    alexEmotion = 'defeated';
    alexViseme = 'idle';
    alexAction = 'tapping_screen';
    alexTapProgress = 1.0;
    alexLook = { x: 0, y: 0.65 };
  } else {
    // Golden celebration!
    alexEmotion = frame < 1180 ? 'wide_shock' : 'relieved_smile';
    alexViseme = 'idle';
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: 0.35 };
  }

  // Mia Acting State: Enters dramatically at Frame 660 (Scene 5)!
  let miaEmotion: PuppetEmotion = 'betrayed_rage';
  let miaViseme: PuppetViseme = 'idle';
  let miaAction: PuppetAction = 'pointing_accusingly';

  if (frame >= 660 && frame < 870) {
    // Mia shouting at Alex! Real Rhubarb phonemes!
    miaEmotion = 'betrayed_rage';
    miaViseme = getMiaViseme(frame);
    miaAction = 'pointing_accusingly';
  } else if (frame >= 870 && frame < 972) {
    miaEmotion = 'angry_glare';
    miaViseme = 'idle';
    miaAction = 'pointing_accusingly';
  } else if (frame >= 972 && frame < 1141) {
    miaEmotion = 'wide_shock';
    miaViseme = 'idle';
    miaAction = 'head_in_hands';
  } else if (frame >= 1141) {
    miaEmotion = 'manic_joy';
    miaViseme = 'idle';
    miaAction = 'idle';
  }

  // Mia entrance slide spring at Frame 660
  const miaEntrance = frame >= 660
    ? spring({
        frame: frame - 660,
        fps,
        config: { damping: 12, stiffness: 200 },
      })
    : 0;

  const miaRightPos = interpolate(miaEntrance, [0, 1], [-250, 40]);

  return (
    <AbsoluteFill style={{ backgroundColor: bgHex, overflow: 'hidden' }}>
      {/* 1. MASTER 3-STEM AUDIO */}
      <Audio src={staticFile('audio/dilemma/dilemma_master_mix.mp3')} />

      {/* 2. ROOM BACKGROUND */}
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

      {/* 3. DUST MOTES */}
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

      {/* 4. TOP HUD (Z-INDEX 70) */}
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

      {/* 5. CAMERA RIG CONTAINER */}
      <AbsoluteFill
        style={{
          transform: `translate(${cameraX}px, ${cameraY}px) scale(${cameraScale}) rotate(${cameraRotate}deg)`,
          transformOrigin: 'center center',
          zIndex: 20,
        }}
      >
        {/* ============================================================== */}
        {/* SCENES 1, 2, 3: DOUBLER APP CARD (PLACED SAFELY AT TOP 250PX)  */}
        {/* ============================================================== */}
        {frame < 450 && (
          <div
            style={{
              position: 'absolute',
              top: '250px',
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
        {/* SCENE 4: EMERGENCY FACETIME CALL (TOP RIGHT)                  */}
        {/* ============================================================== */}
        {frame >= 450 && frame < 660 && (
          <div
            style={{
              position: 'absolute',
              top: '210px',
              right: '50px',
              zIndex: 45,
            }}
          >
            <FaceTimeCard scale={1.25} useViralPuppet />
          </div>
        )}

        {/* ============================================================== */}
        {/* SCENE 5: DILEMMA DECISION CARD (CENTERED SAFELY AT TOP 240PX)  */}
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
        {/* SCENE 7: GOLDEN MULTIPLIER PAYOFF CARD (TOP 240PX)            */}
        {/* ============================================================== */}
        {frame >= 1141 && (
          <div
            style={{
              position: 'absolute',
              top: '240px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
            }}
          >
            <GoldenMultiplierCard scale={1.05} />
          </div>
        )}

        {/* ============================================================== */}
        {/* ZONE A: ALEX (CAMERA LEFT - UNCLUTTERED STAGING)               */}
        {/* ============================================================== */}
        <div
          style={{
            position: 'absolute',
            left: frame >= 660 ? 30 : frame >= 450 ? 60 : 210,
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
            scale={frame >= 660 ? 0.92 : 1.0}
          />
        </div>

        {/* ============================================================== */}
        {/* ZONE B: MIA (DRAMATIC ENTRANCE AT SCENE 5 - CAMERA RIGHT)      */}
        {/* ============================================================== */}
        {frame >= 660 && (
          <div
            style={{
              position: 'absolute',
              right: miaRightPos,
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
              flipX
              scale={0.92}
            />
          </div>
        )}
      </AbsoluteFill>

      {/* ================================================================ */}
      {/* 6. CINEMATIC LETTERBOX BARS                                      */}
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
      {/* 7. KINETIC HIGH-VOLTAGE SUBTITLES (GAPLESS SYNC & GLOW)          */}
      {/* ================================================================ */}
      <KineticCaption bottom={110} />
    </AbsoluteFill>
  );
};

export default DilemmaMasterpieceV11;
