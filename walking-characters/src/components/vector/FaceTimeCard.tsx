import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { ArticulatedCharacter } from './ArticulatedCharacter';
import { ViralPuppet } from './ViralPuppet';
import { getSamViseme } from '../../utils/rhubarbSync';

interface FaceTimeCardProps {
  scale?: number;
  useViralPuppet?: boolean;
}

export const FaceTimeCard: React.FC<FaceTimeCardProps> = ({ scale = 1.0, useViralPuppet = true }) => {
  const frame = useCurrentFrame();

  // Call duration seconds
  const callSec = Math.floor((frame - 450) / 30);
  const timeStr = `00:${callSec < 10 ? '0' : ''}${Math.max(0, callSec)}`;

  // Rain particle positions
  const rainDrops = Array.from({ length: 12 }).map((_, i) => ({
    x: ((i * 37 + frame * 3) % 280),
    y: ((i * 49 + frame * 12) % 360),
    len: 12 + (i % 4) * 4,
  }));

  return (
    <div
      style={{
        width: 320 * scale,
        height: 420 * scale,
        background: 'linear-gradient(180deg, #1E1B4B 0%, #0F172A 100%)',
        borderRadius: '32px',
        border: '4px solid #38BDF8',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9), 0 0 30px rgba(56, 189, 248, 0.4)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflow: 'hidden',
        zIndex: 40,
      }}
    >
      {/* 1. Header: Caller Info & Call Timer */}
      <div
        style={{
          width: '100%',
          padding: '16px 20px',
          background: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          zIndex: 10,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: '16px', fontFamily: 'system-ui' }}>
            SAM (BEST FRIEND)
          </span>
          <span style={{ color: '#38BDF8', fontSize: '12px', fontWeight: 600, letterSpacing: '1px' }}>
            FACETIME VIDEO • {timeStr}
          </span>
        </div>
        <div
          style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            backgroundColor: '#22C55E',
            boxShadow: '0 0 10px #22C55E',
          }}
        />
      </div>

      {/* 2. Video Feed: Sam Crying Outside in Rain */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-end',
          overflow: 'hidden',
        }}
      >
        {/* Dark Rain Window Backdrop */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle at 50% 30%, #312E81 0%, #090D16 85%)',
          }}
        />

        {/* Rain Streaks */}
        {rainDrops.map((drop, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${drop.x}px`,
              top: `${drop.y}px`,
              width: '2px',
              height: `${drop.len}px`,
              backgroundColor: 'rgba(186, 230, 253, 0.55)',
              transform: 'rotate(15deg)',
              pointerEvents: 'none',
              zIndex: 5,
            }}
          />
        ))}

        {/* Eviction Notice Tape Tag in Background */}
        <div
          style={{
            position: 'absolute',
            top: '75px',
            left: '18px',
            padding: '4px 10px',
            background: 'rgba(239, 68, 68, 0.85)',
            border: '1px solid #FFFFFF',
            borderRadius: '6px',
            color: '#FFFFFF',
            fontSize: '11px',
            fontWeight: 800,
            fontFamily: 'monospace',
            transform: 'rotate(-5deg)',
            zIndex: 6,
          }}
        >
          EVICTION NOTICE
        </div>

        {/* Sam Character In Distress */}
        {useViralPuppet ? (
          <div
            style={{
              position: 'absolute',
              top: '50px',
              left: '50%',
              transform: 'translateX(-50%) scale(0.46)',
              transformOrigin: 'top center',
              zIndex: 4,
            }}
          >
            <ViralPuppet
              preset="sam"
              emotion="crying_distress"
              viseme={getSamViseme(frame)}
              lookTarget={{ x: 0, y: -0.15 }}
              action="shivering"
              actionProgress={((frame - 450) % 45) / 45}
              sceneTint="#38BDF8"
              tintIntensity={0.25}
              speechEnergy={0.8}
            />
          </div>
        ) : (
          <div style={{ transform: 'scale(1.15) translateY(25px)', zIndex: 4 }}>
            <ArticulatedCharacter
              preset="sam"
              emotion="crying"
              isSpeaking={true}
              scale={0.75}
              lookTarget={{ x: 0, y: -0.1 }}
            />
          </div>
        )}
      </div>

      {/* 3. Footer: Call Action Buttons */}
      <div
        style={{
          position: 'absolute',
          bottom: '16px',
          width: '88%',
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(10px)',
          padding: '10px 16px',
          borderRadius: '24px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          zIndex: 10,
        }}
      >
        {/* Mute button */}
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '16px' }}>🎙️</span>
        </div>
        {/* End Call red button */}
        <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 15px rgba(239, 68, 68, 0.5)' }}>
          <span style={{ fontSize: '20px', color: '#FFF' }}>📞</span>
        </div>
        {/* Speaker button */}
        <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ fontSize: '16px' }}>🔊</span>
        </div>
      </div>
    </div>
  );
};
