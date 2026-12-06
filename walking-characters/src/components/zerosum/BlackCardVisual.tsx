import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

interface BlackCardVisualProps {
  scale?: number;
}

export const BlackCardVisual: React.FC<BlackCardVisualProps> = ({ scale = 1.0 }) => {
  const frame = useCurrentFrame();
  const shimmer = (frame * 6) % 500 - 150;

  return (
    <div
      style={{
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
        width: '560px',
        height: '350px',
        borderRadius: '24px',
        background: 'linear-gradient(135deg, #11141B 0%, #06080D 60%, #151A24 100%)',
        border: '2px solid rgba(245, 158, 11, 0.45)',
        boxShadow:
          '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 45px rgba(245, 158, 11, 0.25), inset 0 0 20px rgba(0, 0, 0, 0.8)',
        position: 'relative',
        padding: '30px 36px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {/* Metallic Sheen Sweep */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: `${shimmer}px`,
          width: '80px',
          height: '100%',
          background: 'linear-gradient(90deg, transparent, rgba(245, 158, 11, 0.2), transparent)',
          transform: 'skewX(-25deg)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Header: Card Title & Contactless Icon */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '14px',
              height: '14px',
              borderRadius: '50%',
              background: '#F59E0B',
              boxShadow: '0 0 12px #F59E0B',
            }}
          />
          <span
            style={{
              color: '#F59E0B',
              fontSize: '18px',
              fontWeight: 900,
              letterSpacing: '3px',
              fontFamily: 'monospace',
            }}
          >
            THE ZERO-SUM CARD
          </span>
        </div>
        <span style={{ color: '#94A3B8', fontSize: '20px', letterSpacing: '2px' }}>
          📶
        </span>
      </div>

      {/* EMV Chip & Hologram */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginTop: '10px' }}>
        <div
          style={{
            width: '64px',
            height: '48px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #FDE68A 0%, #D97706 100%)',
            border: '1.5px solid #78350F',
            boxShadow: 'inset 0 0 8px rgba(0,0,0,0.5)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ position: 'absolute', top: '15px', left: 0, right: 0, height: '1px', background: '#78350F' }} />
          <div style={{ position: 'absolute', top: '32px', left: 0, right: 0, height: '1px', background: '#78350F' }} />
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: '31px', width: '1px', background: '#78350F' }} />
        </div>
        <span
          style={{
            color: '#64748B',
            fontSize: '14px',
            fontWeight: 800,
            letterSpacing: '2px',
            fontFamily: 'monospace',
          }}
        >
          TITANIUM EDITION
        </span>
      </div>

      {/* Embossed Card Numbers */}
      <div
        style={{
          color: '#E2E8F0',
          fontSize: '28px',
          fontWeight: 800,
          letterSpacing: '6px',
          fontFamily: 'monospace',
          textShadow: '0 2px 4px rgba(0, 0, 0, 0.9)',
        }}
      >
        •••• •••• •••• 8800
      </div>

      {/* Bottom Footer: Card Rules & Limits */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          borderTop: '1px solid rgba(255, 255, 255, 0.1)',
          paddingTop: '14px',
        }}
      >
        <div>
          <div style={{ color: '#64748B', fontSize: '11px', fontWeight: 800, letterSpacing: '1px' }}>
            AUTHORIZED USER
          </div>
          <div style={{ color: '#F8FAFC', fontSize: '16px', fontWeight: 900, letterSpacing: '2px', fontFamily: 'monospace' }}>
            BEARER ONLY
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: '#F59E0B', fontSize: '11px', fontWeight: 800, letterSpacing: '1px' }}>
            UNCONDITIONAL LIMIT
          </div>
          <div style={{ color: '#F59E0B', fontSize: '18px', fontWeight: 900, letterSpacing: '1px', fontFamily: 'monospace' }}>
            $50,000.00
          </div>
        </div>
      </div>
    </div>
  );
};
