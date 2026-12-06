import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { JohnRig, JohnEmotion } from '../components/character/JohnRig';
import timestampsData from '../data/zerosum_word_timestamps.json';

export const JohnAnimatedEpisode: React.FC = () => {
  const frame = useCurrentFrame();

  // --------------------------------------------------------------------------
  // 1. PROCEDURAL BLINK CYCLE (Blinks every ~3.5 seconds for 4 frames)
  // --------------------------------------------------------------------------
  const blinkInterval = 105; // 3.5s @ 30fps
  const blinkPhase = frame % blinkInterval;
  const isBlinking = blinkPhase >= 100 && blinkPhase <= 104;

  // --------------------------------------------------------------------------
  // 2. BREATHING CYCLE (Continuous sine physics)
  // --------------------------------------------------------------------------
  const breathPhase = frame * 0.08;

  // --------------------------------------------------------------------------
  // 3. AUDIO-DRIVEN LIP SYNC
  // --------------------------------------------------------------------------
  const currentTimeSec = frame / 30;
  const activeWord = (timestampsData.words as Array<{ word: string; start: number; end: number }>).find(
    (w) => currentTimeSec >= w.start && currentTimeSec <= w.end
  );
  // When speaking, mouth pulses naturally between 0.35 and 0.85
  const mouthOpen = activeWord
    ? 0.35 + 0.5 * Math.abs(Math.sin(frame * 0.45))
    : 0;

  // --------------------------------------------------------------------------
  // 4. DRAMATIC BEAT STATE MACHINE
  // --------------------------------------------------------------------------
  let emotion: JohnEmotion = 'neutral';
  let phoneGlowColor = '#38BDF8';
  let eyeGaze = { x: 0, y: 0.55 }; // Looking down at phone
  let hudText = 'DAY 01 • CARD ACTIVE';
  let hudAccent = '#38BDF8';

  if (frame < 520) {
    // Scene 1: Discovery & Wonder
    emotion = 'curious';
    phoneGlowColor = '#38BDF8';
    eyeGaze = { x: 0, y: 0.55 };
    hudText = '3:00 AM • CARD ACTIVE';
    hudAccent = '#38BDF8';
  } else if (frame < 1050) {
    // Scene 2: Relief & Success
    emotion = 'relieved';
    phoneGlowColor = '#10B981';
    eyeGaze = { x: 0.1, y: 0.4 };
    hudText = 'DAY 04 • SPENT: $12,400';
    hudAccent = '#10B981';
  } else if (frame < 1590) {
    // Scene 3: Fatal Crisis Alert
    emotion = 'shock';
    phoneGlowColor = '#EF4444';
    eyeGaze = { x: 0, y: 0.2 }; // Eyes wide looking slightly up from phone
    hudText = 'CRISIS • DAD PENSION: $160';
    hudAccent = '#EF4444';
  } else {
    // Scene 4: Tormented Dilemma Choice
    emotion = 'torment';
    phoneGlowColor = '#F59E0B';
    eyeGaze = { x: 0, y: 0.65 };
    hudText = 'DEADLINE: 9:00 AM TOMORROW';
    hudAccent = '#F59E0B';
  }

  // --------------------------------------------------------------------------
  // 5. CAMERA MOTION (Organic handheld float + push-in)
  // --------------------------------------------------------------------------
  const cameraPush = interpolate(frame, [0, 900], [1.0, 1.05], {
    extrapolateRight: 'clamp',
  });
  const cameraDriftX = Math.sin(frame * 0.03) * 3;
  const cameraDriftY = Math.cos(frame * 0.025) * 2;

  // Find active caption text
  const currentChunk = timestampsData.chunks.find(
    (c) => frame >= c.startFrame && frame < c.endFrame
  );

  return (
    <AbsoluteFill style={{ backgroundColor: '#000000', overflow: 'hidden' }}>
      {/* ============================================================== */}
      {/* 1. CAMERA RIG (PARALLAX + DRIFT)                              */}
      {/* ============================================================== */}
      <AbsoluteFill
        style={{
          transform: `scale(${cameraPush}) translate(${cameraDriftX}px, ${cameraDriftY}px)`,
          transformOrigin: 'center 60%',
        }}
      >
        {/* ASSET LAYER 0: THE HIGH-RESOLUTION ENVIRONMENT PLATE */}
        <Img
          src={staticFile('scenes/john_room_bg.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />

        {/* Diegetic Warm Ambient Glow from Desk Lamp */}
        <div
          style={{
            position: 'absolute',
            bottom: '220px',
            left: '120px',
            width: '380px',
            height: '380px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(251, 146, 60, 0.22) 0%, rgba(251, 146, 60, 0) 70%)',
            mixBlendMode: 'screen',
            pointerEvents: 'none',
          }}
        />

        {/* ASSET LAYER 1: JOHN CHARACTER RIG (SEATED BEHIND DESK) */}
        <div
          style={{
            position: 'absolute',
            bottom: '310px',
            left: '50%',
            transform: 'translateX(-48%)',
            zIndex: 15,
          }}
        >
          <JohnRig
            emotion={emotion}
            eyeGaze={eyeGaze}
            isBlinking={isBlinking}
            mouthOpen={mouthOpen}
            breathPhase={breathPhase}
            phoneGlowColor={phoneGlowColor}
            phoneGlowIntensity={0.85}
            scale={1.35}
          />
        </div>
      </AbsoluteFill>

      {/* ============================================================== */}
      {/* 2. MINIMALIST TOP PILL HUD (SAFE NOTCH ZONE)                  */}
      {/* ============================================================== */}
      <div
        style={{
          position: 'absolute',
          top: '75px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          background: 'rgba(3, 7, 18, 0.82)',
          border: `1.5px solid ${hudAccent}`,
          borderRadius: '999px',
          padding: '12px 30px',
          boxShadow: `0 8px 32px rgba(0,0,0,0.7), 0 0 20px ${hudAccent}30`,
          backdropFilter: 'blur(12px)',
          zIndex: 50,
        }}
      >
        <div
          style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            backgroundColor: hudAccent,
            boxShadow: `0 0 10px ${hudAccent}`,
          }}
        />
        <span
          style={{
            color: '#F8FAFC',
            fontSize: '26px',
            fontWeight: 800,
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          {hudText}
        </span>
      </div>

      {/* ============================================================== */}
      {/* 3. CONTIGUOUS KINETIC CAPTIONS (LOWER THIRD SAFE ZONE)        */}
      {/* ============================================================== */}
      {currentChunk && (
        <div
          style={{
            position: 'absolute',
            bottom: '75px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'rgba(2, 6, 23, 0.85)',
            border: '1.5px solid rgba(255, 255, 255, 0.15)',
            borderRadius: '24px',
            padding: '14px 32px',
            boxShadow: '0 16px 40px rgba(0,0,0,0.9)',
            backdropFilter: 'blur(10px)',
            maxWidth: '920px',
            zIndex: 60,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: '12px',
            }}
          >
            {currentChunk.words.map((w, idx) => {
              const isActive = activeWord && activeWord.word.toLowerCase() === w.toLowerCase();
              return (
                <span
                  key={idx}
                  style={{
                    color: isActive ? '#FACC15' : '#FFFFFF',
                    fontSize: '36px',
                    fontWeight: 900,
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    textShadow: isActive
                      ? '0 0 18px rgba(250, 204, 21, 0.9), 0 2px 4px #000'
                      : '0 2px 6px rgba(0,0,0,0.95)',
                    transform: isActive ? 'scale(1.08)' : 'scale(1.0)',
                    transition: 'transform 0.08s ease',
                  }}
                >
                  {w}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
