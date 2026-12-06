import React from 'react';

interface TopHUDProps {
  balance: number;
  day?: number;
  multiplierText?: string;
  statusText?: string;
  isCrisis?: boolean;
}

export const TopHUD: React.FC<TopHUDProps> = ({
  balance,
  day = 11,
  multiplierText = 'x2 TOMORROW',
  statusText = 'TONIGHT',
  isCrisis = false,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: '60px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '92%',
        display: 'flex',
        justifyContent: 'space-between',
        gap: '12px',
        zIndex: 50,
      }}
    >
      {/* 1. BALANCE CARD */}
      <div
        style={{
          flex: 1.3,
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '2px solid rgba(56, 189, 248, 0.35)',
          borderRadius: '16px',
          padding: '12px 18px',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5), 0 0 15px rgba(56, 189, 248, 0.15)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}
      >
        <span
          style={{
            fontSize: '18px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 800,
            letterSpacing: '2px',
            color: '#94A3B8',
            textTransform: 'uppercase',
          }}
        >
          BALANCE
        </span>
        <span
          style={{
            fontSize: '44px',
            fontFamily: 'Impact, "Montserrat Black", Arial Black, sans-serif',
            letterSpacing: '1px',
            color: '#38BDF8',
            marginTop: '2px',
            textShadow: '0 0 20px rgba(56, 189, 248, 0.6)',
          }}
        >
          €{balance.toLocaleString()}
        </span>
      </div>

      {/* 2. DAY / MULTIPLIER CARD */}
      <div
        style={{
          flex: 1,
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '2px solid rgba(244, 114, 182, 0.35)',
          borderRadius: '16px',
          padding: '12px 18px',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}
      >
        <span
          style={{
            fontSize: '18px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 800,
            letterSpacing: '2px',
            color: '#94A3B8',
            textTransform: 'uppercase',
          }}
        >
          DAY
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
          <span
            style={{
              fontSize: '44px',
              fontFamily: 'Impact, "Montserrat Black", Arial Black, sans-serif',
              color: '#FFFFFF',
            }}
          >
            {day}
          </span>
          <span
            style={{
              fontSize: '16px',
              fontFamily: 'system-ui, sans-serif',
              fontWeight: 800,
              background: '#DB2777',
              color: '#FFFFFF',
              padding: '4px 8px',
              borderRadius: '8px',
              letterSpacing: '0.5px',
            }}
          >
            {multiplierText}
          </span>
        </div>
      </div>

      {/* 3. DEADLINE / STATUS CARD */}
      <div
        style={{
          flex: 0.9,
          background: isCrisis ? 'rgba(153, 27, 27, 0.9)' : 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: isCrisis ? '2px solid #EF4444' : '2px solid rgba(148, 163, 184, 0.35)',
          borderRadius: '16px',
          padding: '12px 16px',
          boxShadow: isCrisis ? '0 0 25px rgba(239, 68, 68, 0.5)' : '0 8px 30px rgba(0, 0, 0, 0.5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
        }}
      >
        <span
          style={{
            fontSize: '18px',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontWeight: 800,
            letterSpacing: '2px',
            color: isCrisis ? '#FCA5A5' : '#94A3B8',
            textTransform: 'uppercase',
          }}
        >
          DEADLINE
        </span>
        <span
          style={{
            fontSize: '36px',
            fontFamily: 'Impact, "Montserrat Black", Arial Black, sans-serif',
            color: isCrisis ? '#FEF2F2' : '#F1F5F9',
            marginTop: '4px',
            letterSpacing: '1px',
          }}
        >
          {statusText}
        </span>
      </div>
    </div>
  );
};
