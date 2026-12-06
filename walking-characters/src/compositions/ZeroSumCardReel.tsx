import React from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { TopPillHUD } from '../components/zerosum/TopPillHUD';
import { BlackCardVisual } from '../components/zerosum/BlackCardVisual';
import { BankingAppVisual } from '../components/zerosum/BankingAppVisual';
import { InteractiveChoiceCard } from '../components/zerosum/InteractiveChoiceCard';
import { ZeroSumPuppet, ZeroSumPose } from '../components/zerosum/ZeroSumPuppet';
import { ZeroSumCaption } from '../components/zerosum/ZeroSumCaption';

export const ZeroSumCardReel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // --------------------------------------------------------------------------
  // 1. SCENE STATE MACHINE
  // --------------------------------------------------------------------------
  // Scene 1: 0 - 520 frames (0.0s - 17.4s) -> Discovery of Black Card
  // Scene 2: 521 - 1050 frames (17.4s - 35.0s) -> ATM testing & Debt Freedom
  // Scene 3: 1051 - 1590 frames (35.0s - 53.0s) -> Fatal Sourcing Reveal
  // Scene 4: 1591 - 2500 frames (53.0s - 83.3s) -> The Agonizing Voting Fork

  let hudStatus = 'CARD ACTIVE';
  let hudStatusColor = '#22C55E';
  let hudSpent = '$0.00';
  let hudTime = '3:00 AM';
  let puppetPose: ZeroSumPose = 'curious';
  let bgMoodColor = '#0F172A';
  let cameraScale = 1.0;
  let cameraY = 0;

  if (frame < 521) {
    // Scene 1: Discovery
    hudStatus = 'CARD ACTIVE';
    hudStatusColor = '#22C55E';
    hudSpent = '$0.00';
    hudTime = '3:00 AM';
    puppetPose = 'curious';
    bgMoodColor = '#090D16';
    cameraScale = interpolate(frame, [0, 520], [1.0, 1.03]);
  } else if (frame < 1051) {
    // Scene 2: Testing & Spending
    hudStatus = 'CARD ACTIVE';
    hudStatusColor = '#38BDF8';
    hudSpent = '$12,400.00';
    hudTime = 'DAY 4';
    puppetPose = 'relieved';
    bgMoodColor = '#061325';
    cameraScale = 1.03;
  } else if (frame < 1591) {
    // Scene 3: Fatal Sourcing Alert
    hudStatus = 'CRISIS ALERT';
    hudStatusColor = '#EF4444';
    hudSpent = '$38,400.00';
    hudTime = '11:58 PM';
    puppetPose = 'shock';
    bgMoodColor = '#1A070B';
    cameraScale = interpolate(frame, [1051, 1590], [1.03, 1.08]);
    cameraY = interpolate(frame, [1051, 1590], [0, 15]);
  } else {
    // Scene 4: Final Voting Dilemma Fork
    hudStatus = 'DEADLINE IMMINENT';
    hudStatusColor = '#F59E0B';
    hudSpent = '$38,400.00';
    hudTime = '11:59 PM';
    puppetPose = 'torment';
    bgMoodColor = '#1C1004';
    cameraScale = interpolate(frame, [1591, 2400], [1.05, 1.12]);
    cameraY = 15;
  }

  // --------------------------------------------------------------------------
  // 2. IMPACT FLASH AT DISCOVERY (Frame 1051)
  // --------------------------------------------------------------------------
  let alertFlash = 0;
  if (frame >= 1051 && frame <= 1060) {
    alertFlash = interpolate(frame, [1051, 1060], [0.8, 0]);
  }

  return (
    <AbsoluteFill style={{ backgroundColor: bgMoodColor, overflow: 'hidden' }}>
      {/* 1. MASTER AUDIO TRACK */}
      <Audio src={staticFile('audio/zerosum/zerosum_master.mp3')} volume={1.0} />

      {/* 2. ATMOSPHERIC KITCHEN BACKGROUND */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 32%, ${
            frame >= 1051 ? 'rgba(239, 68, 68, 0.22)' : 'rgba(56, 189, 248, 0.16)'
          } 0%, #030712 65%)`,
          zIndex: 1,
        }}
      >
        {/* Subtle Ambient Floor Glow */}
        <div
          style={{
            position: 'absolute',
            bottom: '50px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '650px',
            height: '250px',
            borderRadius: '50%',
            background: frame >= 1051 ? 'rgba(239, 68, 68, 0.08)' : 'rgba(56, 189, 248, 0.08)',
            filter: 'blur(60px)',
            pointerEvents: 'none',
          }}
        />
      </AbsoluteFill>

      {/* 3. TOP PILL HUD */}
      <TopPillHUD
        status={hudStatus}
        statusColor={hudStatusColor}
        spent={hudSpent}
        time={hudTime}
      />

      {/* 4. CAMERA RIG & CENTER CARDS */}
      <AbsoluteFill
        style={{
          transform: `translate(0px, ${cameraY}px) scale(${cameraScale})`,
          transformOrigin: 'center center',
          zIndex: 20,
        }}
      >
        {/* SCENE 1: THE BLACK CARD APPEARANCE */}
        {frame < 521 && (
          <div
            style={{
              position: 'absolute',
              top: '185px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 35,
            }}
          >
            <BlackCardVisual scale={1.0} />
          </div>
        )}

        {/* SCENES 2 & 3: MOBILE BANKING APP FEED & DEDUCTION REVEAL */}
        {frame >= 521 && frame < 1591 && (
          <div
            style={{
              position: 'absolute',
              top: '180px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 35,
            }}
          >
            <BankingAppVisual scene={frame < 1051 ? 2 : 3} scale={1.0} />
          </div>
        )}

        {/* SCENE 4: THE INTERACTIVE CHOICE CARD */}
        {frame >= 1591 && (
          <div
            style={{
              position: 'absolute',
              top: '170px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
            }}
          >
            <InteractiveChoiceCard scale={1.0} />
          </div>
        )}

        {/* HERO CHARACTER (GROUNDED AT MID-LOWER ZONE, NO JITTER) */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            bottom: '220px',
            zIndex: 30,
          }}
        >
          <ZeroSumPuppet pose={puppetPose} scale={1.08} />
        </div>
      </AbsoluteFill>

      {/* 5. IMPACT FLASH */}
      {alertFlash > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: '#EF4444',
            opacity: alertFlash,
            mixBlendMode: 'screen',
            pointerEvents: 'none',
            zIndex: 90,
          }}
        />
      )}

      {/* 6. CONTIGUOUS KINETIC CAPTIONS (LOWER THIRD SAFE ZONE) */}
      <ZeroSumCaption />
    </AbsoluteFill>
  );
};
