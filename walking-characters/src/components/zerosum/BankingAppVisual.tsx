import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

interface BankingAppVisualProps {
  scene: 2 | 3;
  scale?: number;
}

export const BankingAppVisual: React.FC<BankingAppVisualProps> = ({ scene, scale = 1.0 }) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
        width: '540px',
        background: '#090D16',
        border: scene === 3 ? '3px solid #EF4444' : '3px solid #38BDF8',
        borderRadius: '36px',
        padding: '24px 28px',
        boxShadow:
          scene === 3
            ? '0 25px 70px rgba(0, 0, 0, 0.95), 0 0 45px rgba(239, 68, 68, 0.45)'
            : '0 25px 70px rgba(0, 0, 0, 0.95), 0 0 35px rgba(56, 189, 248, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 1. Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              backgroundColor: scene === 3 ? '#EF4444' : '#22C55E',
              boxShadow: scene === 3 ? '0 0 10px #EF4444' : '0 0 10px #22C55E',
            }}
          />
          <span style={{ color: '#94A3B8', fontSize: '13px', fontWeight: 800, letterSpacing: '1px' }}>
            SECURE LEDGER APP • LIVE FEED
          </span>
        </div>
        <span style={{ color: '#64748B', fontSize: '12px', fontWeight: 700, fontFamily: 'monospace' }}>
          {scene === 3 ? 'CRISIS DETECTED' : 'CARD LINKED'}
        </span>
      </div>

      {/* 2. Total Balance Card */}
      <div
        style={{
          background: 'rgba(255, 255, 255, 0.04)',
          borderRadius: '20px',
          padding: '18px 22px',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div style={{ color: '#94A3B8', fontSize: '12px', fontWeight: 800, letterSpacing: '1.5px' }}>
          TOTAL TRANSACTIONS SPENT
        </div>
        <div
          style={{
            color: scene === 3 ? '#EF4444' : '#FFFFFF',
            fontSize: '38px',
            fontWeight: 900,
            letterSpacing: '1px',
            fontFamily: 'monospace',
            marginTop: '4px',
          }}
        >
          {scene === 3 ? '$38,400.00' : '$12,400.00'}
        </div>
      </div>

      {/* 3. SCENE 3: FATAL SOURCING REVEAL */}
      {scene === 3 ? (
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '2px solid #EF4444',
            borderRadius: '20px',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '18px' }}>⚠️</span>
            <span
              style={{
                color: '#F87171',
                fontSize: '13px',
                fontWeight: 900,
                letterSpacing: '1px',
                textTransform: 'uppercase',
                fontFamily: 'system-ui, sans-serif',
              }}
            >
              SECRET DEDUCTION SOURCE REVEALED
            </span>
          </div>

          <div style={{ color: '#E2E8F0', fontSize: '18px', fontWeight: 900, fontFamily: 'system-ui, sans-serif' }}>
            MARCUS VANCE (FATHER'S PENSION)
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid rgba(239, 68, 68, 0.3)',
              paddingTop: '8px',
              marginTop: '4px',
            }}
          >
            <span style={{ color: '#CBD5E1', fontSize: '13px', fontWeight: 600 }}>PENSION REMAINING:</span>
            <span style={{ color: '#EF4444', fontSize: '20px', fontWeight: 900, fontFamily: 'monospace' }}>
              $160.00
            </span>
          </div>

          <div style={{ color: '#F87171', fontSize: '12px', fontWeight: 700, fontStyle: 'italic' }}>
            * Scheduled heart surgery payment will decline tomorrow.
          </div>
        </div>
      ) : (
        /* SCENE 2: RECENT TRANSACTION FEED */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ color: '#64748B', fontSize: '11px', fontWeight: 800, letterSpacing: '1px' }}>
            RECENT APPROVED SWIPES
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '12px',
              padding: '10px 14px',
            }}
          >
            <div>
              <div style={{ color: '#FFFFFF', fontSize: '14px', fontWeight: 700 }}>ATM Cash Withdrawal</div>
              <div style={{ color: '#64748B', fontSize: '11px' }}>4x $100 bills • Approved</div>
            </div>
            <span style={{ color: '#22C55E', fontSize: '16px', fontWeight: 800, fontFamily: 'monospace' }}>
              +$500.00
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '12px',
              padding: '10px 14px',
            }}
          >
            <div>
              <div style={{ color: '#FFFFFF', fontSize: '14px', fontWeight: 700 }}>Apartment Rent Paid</div>
              <div style={{ color: '#64748B', fontSize: '11px' }}>Full month payment</div>
            </div>
            <span style={{ color: '#F87171', fontSize: '16px', fontWeight: 800, fontFamily: 'monospace' }}>
              -$1,800.00
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '12px',
              padding: '10px 14px',
            }}
          >
            <div>
              <div style={{ color: '#FFFFFF', fontSize: '14px', fontWeight: 700 }}>Credit Card Balance Payoff</div>
              <div style={{ color: '#64748B', fontSize: '11px' }}>Zero interest debt cleared</div>
            </div>
            <span style={{ color: '#F87171', fontSize: '16px', fontWeight: 800, fontFamily: 'monospace' }}>
              -$4,200.00
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
