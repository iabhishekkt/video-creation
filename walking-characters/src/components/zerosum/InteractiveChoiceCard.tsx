import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

interface InteractiveChoiceCardProps {
  scale?: number;
}

export const InteractiveChoiceCard: React.FC<InteractiveChoiceCardProps> = ({ scale = 1.0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Entrance spring at frame 1590
  const cardSpring = spring({
    frame: frame - 1590,
    fps,
    config: { damping: 11, stiffness: 220 },
  });

  return (
    <div
      style={{
        transform: `scale(${cardSpring * scale})`,
        transformOrigin: 'center center',
        width: '580px',
        background: 'rgba(11, 15, 25, 0.96)',
        border: '3px solid #F59E0B',
        borderRadius: '36px',
        padding: '28px 32px',
        boxShadow:
          '0 30px 80px rgba(0, 0, 0, 0.98), 0 0 50px rgba(245, 158, 11, 0.35)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '20px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 1. Header Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(239, 68, 68, 0.25)',
          border: '1px solid #EF4444',
          borderRadius: '16px',
          padding: '6px 18px',
        }}
      >
        <span style={{ fontSize: '16px' }}>⚠️</span>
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
          DEADLINE: 9:00 AM TOMORROW
        </span>
      </div>

      {/* 2. Main Title */}
      <div
        style={{
          color: '#FFFFFF',
          fontSize: '32px',
          fontWeight: 900,
          fontFamily: 'system-ui, sans-serif',
          letterSpacing: '1px',
          textAlign: 'center',
        }}
      >
        WHAT ARE YOU DOING?
      </div>

      {/* 3. Button A: Red Choice */}
      <div
        style={{
          width: '100%',
          background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
          borderRadius: '20px',
          padding: '16px 20px',
          border: '2px solid #F87171',
          boxShadow: '0 8px 25px rgba(220, 38, 38, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              background: '#FFFFFF',
              color: '#DC2626',
              fontSize: '18px',
              fontWeight: 900,
              padding: '2px 10px',
              borderRadius: '8px',
            }}
          >
            A
          </span>
          <span style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: 900, fontFamily: 'system-ui, sans-serif' }}>
            REVERSE & FACE PRISON
          </span>
        </div>
        <div style={{ color: '#FECACA', fontSize: '13px', fontWeight: 600, paddingLeft: '40px' }}>
          • Dad's pension fully restored ($38,560)<br />
          • You must repay $38.4K by 9:00 AM or face fraud charges
        </div>
      </div>

      {/* 4. Button B: Blue Choice */}
      <div
        style={{
          width: '100%',
          background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
          borderRadius: '20px',
          padding: '16px 20px',
          border: '2px solid #60A5FA',
          boxShadow: '0 8px 25px rgba(37, 99, 235, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span
            style={{
              background: '#FFFFFF',
              color: '#2563EB',
              fontSize: '18px',
              fontWeight: 900,
              padding: '2px 10px',
              borderRadius: '8px',
            }}
          >
            B
          </span>
          <span style={{ color: '#FFFFFF', fontSize: '20px', fontWeight: 900, fontFamily: 'system-ui, sans-serif' }}>
            KEEP & DRAIN PENSION
          </span>
        </div>
        <div style={{ color: '#BFDBFE', fontSize: '13px', fontWeight: 600, paddingLeft: '40px' }}>
          • You walk away 100% debt-free<br />
          • Dad's life savings hit $0 before his heart surgery
        </div>
      </div>

      {/* 5. Sticky Call to Action Footer */}
      <div
        style={{
          width: '100%',
          background: 'rgba(0, 0, 0, 0.6)',
          borderRadius: '16px',
          padding: '12px 16px',
          textAlign: 'center',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div style={{ color: '#F59E0B', fontSize: '14px', fontWeight: 900, letterSpacing: '1px' }}>
          COMMENT "REVERSE" OR "KEEP"
        </div>
        <div style={{ color: '#94A3B8', fontSize: '12px', fontWeight: 700, marginTop: '2px' }}>
          The majority vote decides Episode Two.
        </div>
      </div>
    </div>
  );
};
