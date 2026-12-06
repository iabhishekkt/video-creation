import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface PhoneScreenProps {
  balance: number;
  transferAmount?: number;
  recipientName?: string;
  isSent?: boolean;
  scale?: number;
}

export const PhoneScreen: React.FC<PhoneScreenProps> = ({
  balance,
  transferAmount = 800,
  recipientName = 'Sam',
  isSent = false,
  scale = 1.0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Hand tap bounce animation
  const tapProgress = spring({
    frame: frame % 40,
    fps,
    config: { damping: 10, stiffness: 200 },
  });

  const buttonScale = isSent ? 0.95 : 1 + (1 - tapProgress) * 0.06;

  // Green ring pulse ripple when sent
  const rippleScale = interpolate(frame % 30, [0, 30], [1, 1.8]);
  const rippleOpacity = interpolate(frame % 30, [0, 30], [0.6, 0]);

  return (
    <div
      style={{
        width: 520 * scale,
        height: 900 * scale,
        background: '#090D16',
        borderRadius: '52px',
        border: '8px solid #1E293B',
        boxShadow: '0 30px 80px rgba(0, 0, 0, 0.9), 0 0 40px rgba(56, 189, 248, 0.25)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '34px 26px',
        overflow: 'hidden',
      }}
    >
      {/* 1. Diagonal Glass Screen Glare Overlay */}
      <div
        style={{
          position: 'absolute',
          top: '-50%',
          left: '-30%',
          width: '160%',
          height: '200%',
          background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 40%, transparent 60%)',
          pointerEvents: 'none',
          transform: 'rotate(-15deg)',
          zIndex: 30,
        }}
      />

      {/* 2. Top Phone Speaker Notch */}
      <div
        style={{
          width: '130px',
          height: '20px',
          background: '#020617',
          borderRadius: '12px',
          marginBottom: '38px',
          zIndex: 5,
        }}
      />

      {/* 3. App Header */}
      <div
        style={{
          color: '#94A3B8',
          fontSize: '22px',
          fontWeight: 800,
          letterSpacing: '3px',
          textTransform: 'uppercase',
          fontFamily: 'system-ui, sans-serif',
          zIndex: 5,
        }}
      >
        DOUBLE TOMORROW
      </div>

      {/* 4. Balance Title & Amount */}
      <div style={{ marginTop: '50px', textAlign: 'center', zIndex: 5 }}>
        <div
          style={{
            fontSize: '20px',
            fontWeight: 700,
            color: '#64748B',
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          BALANCE
        </div>
        <div
          style={{
            fontSize: '84px',
            fontWeight: 900,
            fontFamily: 'Impact, Arial Black, sans-serif',
            color: '#FFFFFF',
            letterSpacing: '1px',
            marginTop: '8px',
            textShadow: '0 0 25px rgba(255, 255, 255, 0.25)',
          }}
        >
          €{balance.toLocaleString()}
        </div>
      </div>

      {/* 5. Action / Transfer Card */}
      <div
        style={{
          width: '100%',
          marginTop: '65px',
          background: 'rgba(30, 41, 59, 0.8)',
          border: '2px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '26px',
          padding: '26px 22px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)',
          zIndex: 5,
        }}
      >
        <div
          style={{
            color: '#F8FAFC',
            fontSize: '26px',
            fontWeight: 800,
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          Send €{transferAmount} to {recipientName}
        </div>
        <div
          style={{
            color: '#94A3B8',
            fontSize: '19px',
            marginTop: '8px',
            fontFamily: 'system-ui, sans-serif',
            fontWeight: 500,
          }}
        >
          rent • tonight
        </div>
      </div>

      {/* 6. Send / Action Button */}
      <div
        style={{
          width: '100%',
          marginTop: '50px',
          transform: `scale(${buttonScale})`,
          transition: 'transform 0.1s ease',
          position: 'relative',
          zIndex: 5,
        }}
      >
        {/* Pulse Ripple when Sent */}
        {isSent && (
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: '9999px',
              border: '3px solid #22C55E',
              transform: `scale(${rippleScale})`,
              opacity: rippleOpacity,
              pointerEvents: 'none',
            }}
          />
        )}

        <div
          style={{
            background: isSent ? '#16A34A' : 'linear-gradient(180deg, #22C55E 0%, #16A34A 100%)',
            borderRadius: '9999px',
            padding: '24px 0',
            textAlign: 'center',
            boxShadow: '0 12px 30px rgba(34, 197, 94, 0.5), inset 0 2px 4px rgba(255, 255, 255, 0.4)',
            border: '2px solid rgba(255, 255, 255, 0.3)',
          }}
        >
          <span
            style={{
              color: '#FFFFFF',
              fontSize: '36px',
              fontWeight: 900,
              fontFamily: 'Impact, Arial Black, sans-serif',
              letterSpacing: '2px',
              textShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
            }}
          >
            {isSent ? '✓ SENT' : 'SEND €800'}
          </span>
        </div>
      </div>

      {/* 7. Animated Cartoon Tapping Hand */}
      <div
        style={{
          position: 'absolute',
          bottom: `${40 + (1 - tapProgress) * 40}px`,
          right: '45px',
          width: '150px',
          height: '150px',
          transform: 'rotate(-25deg)',
          pointerEvents: 'none',
          zIndex: 25,
        }}
      >
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          {/* Cartoon Hand / Pointer Glove with shading */}
          <path
            d="M 50 25 C 50 12 65 12 65 25 L 65 52 C 65 52 74 48 80 54 C 86 60 80 72 76 78 L 62 92 L 32 92 L 22 72 C 16 60 28 50 38 56 L 50 50 Z"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <path
            d="M 50 48 L 50 28 C 50 20 62 20 62 28"
            stroke="#CBD5E1"
            strokeWidth="3"
            fill="none"
          />
        </svg>
      </div>
    </div>
  );
};
