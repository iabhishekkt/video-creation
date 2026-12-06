import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ViralPuppet, PuppetEmotion, PuppetViseme, PuppetAction } from '../components/vector/ViralPuppet';
import { RoomBackground } from '../components/vector/RoomBackground';
import { DoublerAppCard } from '../components/vector/DoublerAppCard';
import { FaceTimeCard } from '../components/vector/FaceTimeCard';
import { DilemmaDecisionCard } from '../components/vector/DilemmaDecisionCard';
import { GoldenMultiplierCard } from '../components/vector/GoldenMultiplierCard';
import { KineticCaption } from '../components/KineticCaption';
import { getAlexViseme, getSamViseme } from '../utils/rhubarbSync';

export const DilemmaMasterpieceV13: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --------------------------------------------------------------------------
  // 1. DYNAMIC BALANCE STATE
  // --------------------------------------------------------------------------
  let balance = 1;
  if (frame < 95) {
    balance = 1;
  } else if (frame < 240) {
    // Fast doubling counter across 145 frames
    const step = Math.min(10, Math.floor((frame - 95) / 14.5));
    balance = Math.pow(2, step);
  } else if (frame < 972) {
    balance = 1024;
  } else {
    balance = 224; // Sacrificed 800 to save Sam
  }

  // --------------------------------------------------------------------------
  // 2. CAMERA FRAMING & MOTIONS (SMOOTH & STABLE)
  // --------------------------------------------------------------------------
  let cameraScale = 1.0;
  let cameraY = 0;

  if (frame < 95) {
    // Scene 1: Gentle curiosity push-in
    cameraScale = interpolate(frame, [0, 95], [1.0, 1.04]);
  } else if (frame < 246) {
    // Scene 2: Holding steady on exponential growth
    cameraScale = 1.04;
  } else if (frame < 456) {
    // Scene 3: Alex's monologue push-in
    cameraScale = interpolate(frame, [246, 456], [1.04, 1.08]);
    cameraY = interpolate(frame, [246, 456], [0, 15]);
  } else if (frame < 666) {
    // Scene 4: Emergency Call 2-shot
    cameraScale = 1.02;
    cameraY = 10;
  } else if (frame < 876) {
    // Scene 5: Dilemma agonizing zoom
    cameraScale = interpolate(frame, [666, 876], [1.02, 1.06]);
    cameraY = 15;
  } else if (frame < 1086) {
    // Scene 6: Push-in to tap button, then settle
    if (frame < 972) {
      cameraScale = interpolate(frame, [876, 971], [1.06, 1.14]);
      cameraY = interpolate(frame, [876, 971], [15, 25]);
    } else {
      cameraScale = 1.1;
      cameraY = 15;
    }
  } else {
    // Scene 7: Golden Multiplier cinematic climax zoom
    cameraScale = interpolate(frame, [1086, 1290], [1.05, 1.18]);
    cameraY = interpolate(frame, [1086, 1290], [15, -10]);
  }

  // --------------------------------------------------------------------------
  // 3. COLOR PALETTE & LIGHTING AMBIENCE
  // --------------------------------------------------------------------------
  let bgMood: 'dark' | 'alarm' | 'golden' = 'dark';
  let sceneTint = '#10B981';
  let tintIntensity = 0.35;

  if (frame < 246) {
    bgMood = 'dark';
    sceneTint = '#10B981';
    tintIntensity = 0.35;
  } else if (frame < 456) {
    bgMood = 'dark';
    sceneTint = '#38BDF8';
    tintIntensity = 0.35;
  } else if (frame < 666) {
    bgMood = 'alarm';
    sceneTint = '#0284C7';
    tintIntensity = 0.45;
  } else if (frame < 876) {
    bgMood = 'alarm';
    sceneTint = '#EF4444';
    tintIntensity = 0.55;
  } else if (frame < 972) {
    bgMood = 'alarm';
    sceneTint = '#F59E0B';
    tintIntensity = 0.4;
  } else if (frame < 1086) {
    bgMood = 'dark';
    sceneTint = '#64748B';
    tintIntensity = 0.3;
  } else {
    bgMood = 'golden';
    sceneTint = '#F59E0B';
    tintIntensity = 0.65;
  }

  // --------------------------------------------------------------------------
  // 4. ALEX CHARACTER KINEMATICS & STORY POSE PROGRESSION
  // --------------------------------------------------------------------------
  let alexEmotion: PuppetEmotion = 'neutral';
  let alexViseme: PuppetViseme = 'idle';
  let alexAction: PuppetAction = 'holding_phone';
  let alexLook = { x: 0, y: 0.5 }; // Looking down at phone
  let alexTapProgress = 0;
  let alexLeftPos = 210; // Centered base position

  if (frame < 95) {
    // Scene 1: Discovers the app
    alexEmotion = 'calculating';
    alexViseme = 'idle';
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: 0.55 };
    alexLeftPos = 210;
  } else if (frame < 246) {
    // Scene 2: Watches balance skyrocket
    alexEmotion = 'smug_grin';
    alexViseme = 'idle';
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: 0.5 };
    alexLeftPos = 210;
  } else if (frame < 456) {
    // Scene 3: Alex speaks his ambition
    alexEmotion = 'smug_grin';
    alexViseme = getAlexViseme(frame);
    alexAction = 'holding_phone';
    // Glances up with ambition, then back to phone
    alexLook = frame > 340 && frame < 400 ? { x: 0.35, y: -0.35 } : { x: 0, y: 0.45 };
    alexLeftPos = 210;
  } else if (frame < 666) {
    // Scene 4: Sam calls on FaceTime
    alexEmotion = frame < 520 ? 'wide_shock' : 'panic_sweat';
    alexViseme = 'idle';
    alexAction = 'holding_phone';
    // Staged to the left, looking directly at Sam's FaceTime card on the right
    alexLook = { x: 0.65, y: -0.35 };
    alexLeftPos = 60;
  } else if (frame < 876) {
    // Scene 5: The brutal dilemma
    alexEmotion = 'defeated';
    alexViseme = 'idle';
    alexAction = 'head_in_hands';
    alexLook = { x: 0, y: 0.2 };
    alexLeftPos = 210;
  } else if (frame < 1086) {
    // Scene 6: The decision & sacrifice tap
    alexLeftPos = 210;
    if (frame < 972) {
      alexEmotion = 'relieved_smile';
      alexViseme = 'idle';
      alexAction = 'tapping_screen';
      alexLook = { x: 0, y: 0.6 };
      alexTapProgress = interpolate(frame, [940, 972], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    } else {
      // Sent: slumps in sacrifice
      alexEmotion = 'numb_hollow';
      alexViseme = 'idle';
      alexAction = 'holding_phone';
      alexLook = { x: 0, y: 0.4 };
    }
  } else {
    // Scene 7: Golden Payoff! Disbelief & manic joy straight at camera
    alexEmotion = 'manic_joy';
    alexViseme = 'idle';
    alexAction = 'holding_phone';
    alexLook = { x: 0, y: -0.1 }; // Direct eye contact with the viewer!
    alexLeftPos = 210;
  }

  // --------------------------------------------------------------------------
  // 5. DRAMATIC IMPACT FLASHES
  // --------------------------------------------------------------------------
  // Sacrifice contact impact flash at frame 972
  let flashOpacity = 0;
  if (frame >= 972 && frame <= 978) {
    flashOpacity = interpolate(frame, [972, 978], [0.85, 0]);
  }
  // Golden transformation flash at frame 1140
  if (frame >= 1140 && frame <= 1148) {
    flashOpacity = Math.max(flashOpacity, interpolate(frame, [1140, 1148], [0.95, 0]));
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#070A12', overflow: 'hidden' }}>
      {/* 1. MASTER CINEMATIC AUDIO STEM */}
      <Audio src={staticFile('audio/dilemma/final_master_mix.mp3')} volume={1.0} />

      {/* 2. ATMOSPHERIC ROOM BACKGROUND */}
      <RoomBackground mood={bgMood} />

      {/* 3. SCENE LIGHTING GLOW LAYER */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 65%, ${sceneTint}33 0%, transparent 70%)`,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
          zIndex: 5,
        }}
      />

      {/* 4. CAMERA RIG CONTAINER */}
      <AbsoluteFill
        style={{
          transform: `translate(0px, ${cameraY}px) scale(${cameraScale})`,
          transformOrigin: 'center center',
          zIndex: 20,
        }}
      >
        {/* SCENES 1, 2, 3: DOUBLER APP CARD */}
        {frame < 456 && (
          <div
            style={{
              position: 'absolute',
              top: '180px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 35,
            }}
          >
            <DoublerAppCard
              scene={frame < 95 ? 1 : frame < 246 ? 2 : 3}
              balance={balance}
              scale={1.0}
            />
          </div>
        )}

        {/* SCENE 4: EMERGENCY FACETIME CALL FROM SAM (TOP RIGHT, ZERO OVERLAP WITH ALEX) */}
        {frame >= 456 && frame < 666 && (
          <div
            style={{
              position: 'absolute',
              top: '180px',
              right: '60px',
              zIndex: 45,
            }}
          >
            <FaceTimeCard scale={1.22} useViralPuppet />
          </div>
        )}

        {/* SCENES 5 & 6: DILEMMA DECISION CARD */}
        {frame >= 666 && frame < 1086 && (
          <div
            style={{
              position: 'absolute',
              top: '170px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
            }}
          >
            <DilemmaDecisionCard
              isTapping={frame >= 940 && frame <= 972}
              tapProgress={alexTapProgress}
              scale={1.0}
            />
          </div>
        )}

        {/* SCENE 7: GOLDEN MULTIPLIER PAYOFF CARD */}
        {frame >= 1086 && (
          <div
            style={{
              position: 'absolute',
              top: '170px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
            }}
          >
            <GoldenMultiplierCard scale={1.05} />
          </div>
        )}

        {/* ALEX PUPPET (GROUNDED, CLEAN STAGING, ZERO JITTER) */}
        <div
          style={{
            position: 'absolute',
            left: alexLeftPos,
            bottom: 210,
            transition: 'left 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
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
            phoneScreenAccent={frame >= 1086 ? '#F59E0B' : `€${balance}.00`}
            speechEnergy={alexViseme !== 'idle' ? 0.85 : 0.0}
            scale={1.0}
          />
        </div>
      </AbsoluteFill>

      {/* 5. DRAMATIC IMPACT FLASH OVERLAY */}
      {flashOpacity > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: frame >= 1140 ? '#F59E0B' : '#FFFFFF',
            opacity: flashOpacity,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
            zIndex: 90,
          }}
        />
      )}

      {/* 6. CLEAN, CONTIGUOUS KINETIC SUBTITLES (LOWER THIRD SAFE ZONE) */}
      <KineticCaption />
    </AbsoluteFill>
  );
};
