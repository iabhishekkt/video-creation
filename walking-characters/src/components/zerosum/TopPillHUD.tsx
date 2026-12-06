import React from 'react';

interface TopPillHUDProps {
  status: string;
  statusColor?: string;
  spent: string;
  time: string;
}

export const TopPillHUD: React.FC<TopPillHUDProps> = ({
  status,
  statusColor = '#22C55E',
  spent,
  time,
}) => {
  return (
    <div
      style={{
        position: 'absolute',
        top: '65px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '920px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: '12px',
        zIndex: 50,
      }}
    >
      {/* 1. Status Pill */}
      <div
        style={{
          flex: 1,
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: `2px solid ${statusColor}55`,
          borderRadius: '999px',
          padding: '12px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div
          style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            backgroundColor: statusColor,
            boxShadow: `0 0 10px ${statusColor}`,
          }}
        />
        <span
          style={{
            color: '#F8FAFC',
            fontSize: '15px',
            fontWeight: 800,
            letterSpacing: '1px',
            textTransform: 'uppercase',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}
        >
          {status}
        </span>
      </div>

      {/* 2. Spent Pill */}
      <div
        style={{
          flex: 1.2,
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '2px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '999px',
          padding: '12px 22px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
        }}
      >
        <span
          style={{
            color: '#94A3B8',
            fontSize: '14px',
            fontWeight: 700,
            marginRight: '6px',
            fontFamily: 'monospace',
          }}
        >
          SPENT:
        </span>
        <span
          style={{
            color: '#FFFFFF',
            fontSize: '18px',
            fontWeight: 900,
            letterSpacing: '0.5px',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          {spent}
        </span>
      </div>

      {/* 3. Time Pill */}
      <div
        style={{
          flex: 1,
          background: 'rgba(15, 23, 42, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '2px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '999px',
          padding: '12px 20px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
        }}
      >
        <span
          style={{
            color: '#F1F5F9',
            fontSize: '15px',
            fontWeight: 800,
            letterSpacing: '1.5px',
            fontFamily: 'monospace',
          }}
        >
          {time}
        </span>
      </div>
    </div>
  );
};
