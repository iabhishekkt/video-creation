import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

interface WarningModalProps {
  scale?: number;
}

export const WarningModal: React.FC<WarningModalProps> = ({ scale = 1.0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Pulsing red glow
  const pulse = Math.sin(frame * 0.25) * 0.15 + 0.85;

  return (
    <div
      style={{
        width: 440 * scale,
        background: 'rgba(24, 10, 16, 0.94)',
        backdropFilter: 'blur(16px)',
        borderRadius: '28px',
        border: '3px solid #EF4444',
        boxShadow: `0 25px 60px rgba(0, 0, 0, 0.95), 0 0 35px rgba(239, 68, 68, ${0.4 * pulse})`,
        padding: '24px 22px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        zIndex: 50,
      }}
    >
      {/* Hazard Warning Icon */}
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'rgba(239, 68, 68, 0.2)',
          border: '2px solid #EF4444',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          marginBottom: '12px',
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.3)',
        }}
      >
        ⚠️
      </div>

      <span
        style={{
          color: '#EF4444',
          fontFamily: 'Impact, "Arial Black", sans-serif',
          fontSize: '24px',
          letterSpacing: '2px',
          textTransform: 'uppercase',
          marginBottom: '8px',
        }}
      >
        CRITICAL WARNING
      </span>

      <span
        style={{
          color: '#FFFFFF',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '17px',
          fontWeight: 700,
          lineHeight: '1.4',
          marginBottom: '14px',
        }}
      >
        WITHDRAWING ANY AMOUNT <span style={{ color: '#FACC15' }}>PERMANENTLY CANCELS</span> THE DOUBLER.
      </span>

      <div
        style={{
          width: '100%',
          padding: '8px 12px',
          background: 'rgba(239, 68, 68, 0.15)',
          borderRadius: '12px',
          border: '1px dashed rgba(239, 68, 68, 0.5)',
          color: '#FECACA',
          fontSize: '13px',
          fontWeight: 600,
          letterSpacing: '0.5px',
        }}
      >
        STATUS: DOUBLING WILL STOP FOREVER
      </div>
    </div>
  );
};
