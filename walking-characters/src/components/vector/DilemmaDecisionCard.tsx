import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

interface DilemmaDecisionCardProps {
  isTapping?: boolean;
  tapProgress?: number;
  scale?: number;
}

export const DilemmaDecisionCard: React.FC<DilemmaDecisionCardProps> = ({
  isTapping = false,
  tapProgress = 0,
  scale = 1.0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardSpring = spring({
    frame: frame - 660,
    fps,
    config: { damping: 11, stiffness: 220 },
  });

  const buttonPulse = 1.0 + Math.sin(frame * 0.25) * 0.04;
  const isSent = frame >= 972;

  return (
    <div
      style={{
        transform: `scale(${cardSpring * scale})`,
        transformOrigin: 'center center',
        background: 'rgba(15, 10, 20, 0.94)',
        border: '3px solid #EF4444',
        borderRadius: '32px',
        padding: '24px 28px',
        boxShadow:
          '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(239, 68, 68, 0.45)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '540px',
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      {/* 1. URGENT WARNING BANNER */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: 'rgba(239, 68, 68, 0.25)',
          border: '1px solid #EF4444',
          borderRadius: '16px',
          padding: '6px 16px',
          marginBottom: '14px',
        }}
      >
        <span style={{ fontSize: '18px' }}>⚠️</span>
        <span
          style={{
            color: '#F87171',
            fontSize: '13px',
            fontWeight: 900,
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          PERMANENT PENALTY WARNING
        </span>
      </div>

      {/* 2. TITLE */}
      <div
        style={{
          color: '#FFFFFF',
          fontSize: '24px',
          fontWeight: 900,
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center',
        }}
      >
        SEND €800 TO SAVE SAM?
      </div>

      {/* 3. RULE BREAKDOWN */}
      <div
        style={{
          background: 'rgba(0, 0, 0, 0.5)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '18px',
          padding: '12px 18px',
          margin: '14px 0',
          width: '100%',
          textAlign: 'center',
        }}
      >
        <div style={{ color: '#94A3B8', fontSize: '14px', fontWeight: 600 }}>
          Withdrawing any money will
        </div>
        <div
          style={{
            color: '#EF4444',
            fontSize: '18px',
            fontWeight: 900,
            letterSpacing: '1px',
            marginTop: '2px',
          }}
        >
          CANCEL ALL FUTURE DOUBLING!
        </div>
      </div>

      {/* 4. CURRENT VS REMAINING */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          width: '100%',
          padding: '0 10px',
          marginBottom: '16px',
        }}
      >
        <div style={{ textAlign: 'left' }}>
          <div style={{ color: '#64748B', fontSize: '12px', fontWeight: 700 }}>
            CURRENT BALANCE
          </div>
          <div
            style={{
              color: '#34D399',
              fontSize: '24px',
              fontWeight: 900,
              fontFamily: 'Impact',
            }}
          >
            €1,024.00
          </div>
        </div>

        <div style={{ color: '#64748B', fontSize: '24px', alignSelf: 'center' }}>
          ➔
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ color: '#64748B', fontSize: '12px', fontWeight: 700 }}>
            AFTER TRANSFER
          </div>
          <div
            style={{
              color: isSent ? '#EF4444' : '#F59E0B',
              fontSize: '24px',
              fontWeight: 900,
              fontFamily: 'Impact',
            }}
          >
            €224.00
          </div>
        </div>
      </div>

      {/* 5. BIG ACTION BUTTON */}
      <div
        style={{
          width: '100%',
          transform: `scale(${isSent ? 0.95 : buttonPulse})`,
          transition: 'transform 0.1s ease',
          background: isSent
            ? '#16A34A'
            : 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
          borderRadius: '20px',
          padding: '16px 0',
          textAlign: 'center',
          boxShadow: isSent
            ? '0 0 30px rgba(34, 197, 94, 0.7)'
            : '0 10px 25px rgba(239, 68, 68, 0.5)',
          border: '2px solid rgba(255, 255, 255, 0.3)',
        }}
      >
        <span
          style={{
            color: '#FFFFFF',
            fontSize: '26px',
            fontWeight: 900,
            fontFamily: 'Impact, "Arial Black", sans-serif',
            letterSpacing: '2px',
          }}
        >
          {isSent ? '✓ €800 SENT TO SAM' : '🔴 SACRIFICE & SEND €800'}
        </span>
      </div>
    </div>
  );
};
