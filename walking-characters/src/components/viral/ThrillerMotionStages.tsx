import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

// ============================================================================
// 1. BEAT 1: SMARTPHONE BANK ALERT STAGE (00:00 - 00:07.8)
// ============================================================================
export const SmartphoneBankAlertStage: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Subtle phone float/drift
  const phoneScale = interpolate(frame, [0, durationFrames], [0.96, 1.02], {
    extrapolateRight: 'clamp',
  });
  const phoneRotate = Math.sin(frame * 0.05) * 0.8;

  // Banking notification card springs in at t = 1.0s (frame 30)
  const notifPop = spring({
    frame: frame - 30,
    fps,
    config: { damping: 12, stiffness: 170 },
  });

  // Rolling dollar counter from $0 to -$50,000 at "Minus $50,000" (t = 4.8s to 6.2s, frames 144 to 186)
  const rawAmount = interpolate(frame, [144, 186], [0, 50000], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const formattedAmount = `-$${Math.round(rawAmount).toLocaleString('en-US')}.00`;

  // Pulse effect when amount reaches $50,000
  const isDeducted = frame >= 186;
  const pulseAlert = isDeducted ? 1.0 + Math.sin(frame * 0.3) * 0.03 : 1.0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 25,
      }}
    >
      {/* High-Contrast Smartphone Chassis */}
      <div
        style={{
          width: 680,
          height: 1140,
          borderRadius: 56,
          backgroundColor: '#090D18',
          border: '10px solid #334155',
          boxShadow:
            '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 60px rgba(56, 189, 248, 0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '24px 36px',
          boxSizing: 'border-box',
          position: 'relative',
          transform: `scale(${phoneScale * pulseAlert}) rotate(${phoneRotate}deg)`,
        }}
      >
        {/* Dynamic Island / Top Speaker Notch */}
        <div
          style={{
            width: 220,
            height: 36,
            backgroundColor: '#020617',
            borderRadius: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            boxSizing: 'border-box',
            marginBottom: 20,
          }}
        >
          <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#0F172A' }} />
          <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: '#1E293B', border: '2px solid #38BDF8' }} />
        </div>

        {/* Status Bar */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            color: '#94A3B8',
            fontSize: 20,
            fontWeight: 700,
            padding: '0 14px',
            marginBottom: 36,
          }}
        >
          <span>03:00</span>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span>5G</span>
            <div
              style={{
                width: 28,
                height: 14,
                border: '2px solid #94A3B8',
                borderRadius: 4,
                padding: 2,
              }}
            >
              <div style={{ width: '85%', height: '100%', backgroundColor: '#22C55E' }} />
            </div>
          </div>
        </div>

        {/* Lockscreen Large Clock */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div
            style={{
              fontSize: 124,
              fontWeight: 900,
              color: '#FFFFFF',
              letterSpacing: -4,
              lineHeight: 1,
              textShadow: '0 4px 20px rgba(0,0,0,0.8)',
            }}
          >
            03:00
          </div>
          <div
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: '#94A3B8',
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginTop: 10,
            }}
          >
            TUESDAY, NOVEMBER 11
          </div>
        </div>

        {/* Pop-in Crimson Banking Security Alert */}
        {frame >= 30 && (
          <div
            style={{
              width: '100%',
              backgroundColor: 'rgba(239, 68, 68, 0.14)',
              border: '3px solid #EF4444',
              borderRadius: 32,
              padding: '28px 30px',
              boxSizing: 'border-box',
              boxShadow: '0 20px 50px rgba(239, 68, 68, 0.45)',
              transform: `scale(${notifPop})`,
            }}
          >
            {/* Notification Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    backgroundColor: '#EF4444',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 20,
                  }}
                >
                  ⚠️
                </div>
                <div>
                  <div style={{ color: '#F87171', fontSize: 18, fontWeight: 900, letterSpacing: 1.5 }}>
                    VAULT BANK SECURITY
                  </div>
                  <div style={{ color: '#94A3B8', fontSize: 14, fontWeight: 600 }}>
                    PRIORITY PUSH NOTIFICATION
                  </div>
                </div>
              </div>
              <div
                style={{
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 900,
                  padding: '4px 10px',
                  borderRadius: 12,
                }}
              >
                NOW
              </div>
            </div>

            {/* Sub-Header */}
            <div style={{ color: '#CBD5E1', fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
              UNAUTHORIZED WIRE TRANSFER
            </div>

            {/* Rolling Main Value */}
            <div
              style={{
                color: '#EF4444',
                fontSize: 66,
                fontWeight: 900,
                fontFamily: 'monospace',
                letterSpacing: -1,
                marginBottom: 16,
                textShadow: '0 0 25px rgba(239, 68, 68, 0.8)',
              }}
            >
              {formattedAmount}
            </div>

            {/* Telemetry Pills */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: 'rgba(0, 0, 0, 0.45)',
                  padding: '10px 16px',
                  borderRadius: 14,
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                }}
              >
                <div
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    backgroundColor: '#EF4444',
                    boxShadow: '0 0 10px #EF4444',
                  }}
                />
                <span style={{ color: '#FCA5A5', fontSize: 16, fontWeight: 800 }}>
                  LIVE IP ORIGIN: 40 METERS AWAY
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  backgroundColor: 'rgba(0, 0, 0, 0.45)',
                  padding: '10px 16px',
                  borderRadius: 14,
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                }}
              >
                <span style={{ fontSize: 16 }}>📍</span>
                <span style={{ color: '#38BDF8', fontSize: 16, fontWeight: 800 }}>
                  LOCATION TARGET: APARTMENT COMPLEX
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 2. BEAT 2: GPS CORRIDOR RADAR STAGE (00:07.8 - 00:16.5)
// ============================================================================
export const GpsCorridorRadarStage: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Radar path progress along the hallway (0% to 100%)
  const pathProgress = interpolate(frame, [15, 110], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // At frame 120 (00:12, "The door was cracked open, glowing under red emergency lights")
  const isDoorAjar = frame >= 120;
  const redSonarScale = isDoorAjar ? ((frame - 120) * 0.08) % 1.6 : 0;
  const sonarOpacity = isDoorAjar ? Math.max(0, 1.0 - redSonarScale / 1.6) : 0;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 25,
      }}
    >
      {/* Tactical Glass Floorplan Radar Card */}
      <div
        style={{
          width: 880,
          height: 1080,
          borderRadius: 36,
          backgroundColor: 'rgba(9, 14, 25, 0.94)',
          border: '3px solid rgba(56, 189, 248, 0.4)',
          boxShadow:
            '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 50px rgba(56, 189, 248, 0.2)',
          padding: '28px 36px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
      >
        {/* Radar Card Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '2px solid rgba(255, 255, 255, 0.12)',
            paddingBottom: 18,
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ color: '#38BDF8', fontSize: 24, fontWeight: 900, letterSpacing: 2 }}>
              TACTICAL GPS TRACKER // FLOOR 4
            </div>
            <div style={{ color: '#94A3B8', fontSize: 16, fontWeight: 700, marginTop: 4 }}>
              SEARCH RADIUS: CORRIDOR 4 (RESIDENTIAL WING)
            </div>
          </div>
          <div
            style={{
              backgroundColor: isDoorAjar ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.2)',
              border: `2px solid ${isDoorAjar ? '#EF4444' : '#38BDF8'}`,
              borderRadius: 16,
              padding: '8px 18px',
              color: isDoorAjar ? '#F87171' : '#38BDF8',
              fontSize: 16,
              fontWeight: 900,
              letterSpacing: 1,
            }}
          >
            {isDoorAjar ? '● 99.8% TARGET ACQUIRED' : '● SCANNING CORRIDOR'}
          </div>
        </div>

        {/* Blueprint Floorplan Visual Map (SVG) */}
        <div style={{ flex: 1, position: 'relative', borderRadius: 20, overflow: 'hidden' }}>
          <svg viewBox="0 0 800 680" width="100%" height="100%">
            {/* Grid Pattern Background */}
            <defs>
              <pattern id="radarGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(56, 189, 248, 0.12)" strokeWidth="1.5" />
              </pattern>
            </defs>
            <rect width="800" height="680" fill="url(#radarGrid)" />

            {/* Central Corridor Hallway */}
            <rect x="260" y="80" width="280" height="520" fill="rgba(15, 23, 42, 0.6)" stroke="#334155" strokeWidth="4" />

            {/* Elevator Lobby at Bottom */}
            <rect x="280" y="520" width="240" height="70" rx="8" fill="#1E293B" stroke="#64748B" strokeWidth="3" />
            <text x="400" y="562" fill="#94A3B8" fontSize="18" fontWeight="800" textAnchor="middle" fontFamily="monospace">
              ELEVATOR LOBBY
            </text>

            {/* Left Apartment: APT 4A */}
            <g transform="translate(60, 260)">
              <rect x="0" y="0" width="180" height="200" rx="8" fill="rgba(15, 23, 42, 0.8)" stroke="#334155" strokeWidth="3" />
              <text x="90" y="90" fill="#64748B" fontSize="22" fontWeight="900" textAnchor="middle">
                APT 4A
              </text>
              <text x="90" y="125" fill="#475569" fontSize="14" fontWeight="700" textAnchor="middle">
                [NO SIGNAL]
              </text>
            </g>

            {/* Right Apartment: APT 4C */}
            <g transform="translate(560, 260)">
              <rect x="0" y="0" width="180" height="200" rx="8" fill="rgba(15, 23, 42, 0.8)" stroke="#334155" strokeWidth="3" />
              <text x="90" y="90" fill="#64748B" fontSize="22" fontWeight="900" textAnchor="middle">
                APT 4C
              </text>
              <text x="90" y="125" fill="#475569" fontSize="14" fontWeight="700" textAnchor="middle">
                [NO SIGNAL]
              </text>
            </g>

            {/* TARGET APARTMENT: APT 4B (At End of Corridor) */}
            <g transform="translate(240, 60)">
              <rect
                x="0"
                y="0"
                width="320"
                height="170"
                rx="12"
                fill={isDoorAjar ? 'rgba(239, 68, 68, 0.22)' : 'rgba(56, 189, 248, 0.15)'}
                stroke={isDoorAjar ? '#EF4444' : '#38BDF8'}
                strokeWidth={isDoorAjar ? 6 : 4}
              />
              <text
                x="160"
                y="65"
                fill={isDoorAjar ? '#EF4444' : '#38BDF8'}
                fontSize="32"
                fontWeight="900"
                textAnchor="middle"
                fontFamily="sans-serif"
              >
                APT 4B
              </text>
              <text
                x="160"
                y="105"
                fill={isDoorAjar ? '#FCA5A5' : '#94A3B8'}
                fontSize="18"
                fontWeight="800"
                textAnchor="middle"
              >
                {isDoorAjar ? '⚠️ DOOR AJAR • SIGNAL MATCH' : 'TRANSACTION ORIGIN TARGET'}
              </text>

              {/* Sonar Expanding Rings from Door 4B when Ajar */}
              {isDoorAjar && (
                <>
                  <circle
                    cx="160"
                    cy="165"
                    r={30 + redSonarScale * 90}
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="4"
                    opacity={sonarOpacity}
                  />
                  <circle
                    cx="160"
                    cy="165"
                    r={15 + redSonarScale * 45}
                    fill="none"
                    stroke="#F87171"
                    strokeWidth="3"
                    opacity={sonarOpacity * 0.8}
                  />
                </>
              )}
            </g>

            {/* Animated Radar Tracker Path (From Elevator at y:520 to Door 4B at y:230) */}
            <line
              x1="400"
              y1="520"
              x2="400"
              y2={520 - (pathProgress / 100) * 290}
              stroke="#38BDF8"
              strokeWidth="6"
              strokeDasharray="12 8"
            />

            {/* Pulsing Dot Tracker Head */}
            <circle
              cx="400"
              cy={520 - (pathProgress / 100) * 290}
              r="14"
              fill="#38BDF8"
              filter="drop-shadow(0 0 12px #38BDF8)"
            />
            <circle
              cx="400"
              cy={520 - (pathProgress / 100) * 290}
              r="6"
              fill="#FFFFFF"
            />
          </svg>
        </div>

        {/* Bottom Alert Banner */}
        <div
          style={{
            marginTop: 18,
            backgroundColor: isDoorAjar ? 'rgba(239, 68, 68, 0.25)' : 'rgba(56, 189, 248, 0.15)',
            border: `2px solid ${isDoorAjar ? '#EF4444' : '#38BDF8'}`,
            borderRadius: 20,
            padding: '16px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 26 }}>{isDoorAjar ? '🚨' : '📡'}</span>
            <div>
              <div
                style={{
                  color: isDoorAjar ? '#EF4444' : '#38BDF8',
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: 1,
                }}
              >
                {isDoorAjar ? 'DOOR 4B: CRACKED AJAR • RED STROBE' : 'CORRIDOR 4 RADAR LOCK'}
              </div>
              <div style={{ color: '#CBD5E1', fontSize: 15, fontWeight: 600 }}>
                {isDoorAjar
                  ? 'Red emergency light visible through threshold'
                  : 'Tracing wireless packet source down hallway...'}
              </div>
            </div>
          </div>
          <div
            style={{
              color: '#FFFFFF',
              fontSize: 16,
              fontWeight: 900,
              fontFamily: 'monospace',
            }}
          >
            {isDoorAjar ? 'DOOR: OPEN' : 'SIGNAL: 99%'}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. BEAT 3: SERVER EXPLOIT DRAIN TERMINAL STAGE (00:16.5 - 00:25.0)
// ============================================================================
export const ServerDrainTerminalStage: React.FC<{ durationFrames: number }> = ({
  durationFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Top Suspect Card springs in at t = 0.5s (frame 15, "Inside sat my missing brother")
  const suspectPop = spring({
    frame: frame - 12,
    fps,
    config: { damping: 13, stiffness: 180 },
  });

  // Bottom Hacker Terminal Card springs in at t = 2.0s (frame 60, "He built the algorithm...")
  const terminalPop = spring({
    frame: frame - 55,
    fps,
    config: { damping: 13, stiffness: 180 },
  });

  // Algorithm Drain Counter counts up from $32,000,000 to $50,000,000
  const drainAmount = interpolate(frame, [60, 210], [32000000, 50000000], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const drainPercent = interpolate(frame, [60, 210], [64, 98], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 24,
        padding: '0 40px',
        boxSizing: 'border-box',
        zIndex: 25,
      }}
    >
      {/* 1. TOP CARD: BROTHER IDENTITY & BIOMETRIC MATCH DOSSIER */}
      {frame >= 12 && (
        <div
          style={{
            width: '100%',
            backgroundColor: 'rgba(9, 13, 24, 0.96)',
            border: '3px solid #EF4444',
            borderRadius: 28,
            padding: '24px 30px',
            boxSizing: 'border-box',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9), 0 0 40px rgba(239, 68, 68, 0.3)',
            transform: `scale(${suspectPop})`,
          }}
        >
          {/* Dossier Header */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              paddingBottom: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 22 }}>👤</span>
              <span style={{ color: '#F87171', fontSize: 18, fontWeight: 900, letterSpacing: 2 }}>
                BIOMETRIC IDENTITY MATCH // SYSTEM OPERATOR
              </span>
            </div>
            <div
              style={{
                backgroundColor: '#EF4444',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 900,
                padding: '4px 12px',
                borderRadius: 10,
              }}
            >
              CONFIRMED
            </div>
          </div>

          {/* Dossier Content */}
          <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
            {/* Wireframe Avatar Reticle */}
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: 20,
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                border: '2px solid #38BDF8',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <div style={{ fontSize: 44 }}>👨‍💻</div>
              <div
                style={{
                  color: '#38BDF8',
                  fontSize: 11,
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  marginTop: 4,
                }}
              >
                SAMUEL VANCE
              </div>
            </div>

            {/* Suspect Details */}
            <div style={{ flex: 1 }}>
              <div style={{ color: '#FFFFFF', fontSize: 32, fontWeight: 900, letterSpacing: 1 }}>
                SAM (MISSING BROTHER)
              </div>
              <div style={{ color: '#94A3B8', fontSize: 18, fontWeight: 700, marginTop: 4 }}>
                DISAPPEARED: 3 YEARS AGO • CURRENT STATUS: ALIVE
              </div>
              <div
                style={{
                  marginTop: 10,
                  display: 'inline-block',
                  backgroundColor: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid #EF4444',
                  borderRadius: 10,
                  padding: '6px 14px',
                  color: '#FCA5A5',
                  fontSize: 15,
                  fontWeight: 900,
                }}
              >
                ⚠️ NOT KIDNAPPED — EXPLOIT ARCHITECT
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. BOTTOM CARD: LIVE ALGORITHM DRAIN TERMINAL */}
      {frame >= 55 && (
        <div
          style={{
            width: '100%',
            backgroundColor: 'rgba(5, 8, 16, 0.98)',
            border: '3px solid #10B981',
            borderRadius: 28,
            padding: '24px 30px',
            boxSizing: 'border-box',
            boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9), 0 0 40px rgba(16, 185, 129, 0.3)',
            transform: `scale(${terminalPop})`,
          }}
        >
          {/* Terminal Title Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              paddingBottom: 12,
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#EF4444' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#F59E0B' }} />
              <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#10B981' }} />
              <span
                style={{
                  color: '#10B981',
                  fontSize: 17,
                  fontWeight: 900,
                  fontFamily: 'monospace',
                  marginLeft: 8,
                }}
              >
                ROOT://SIPHON_CORE_PROTOCOL.SH
              </span>
            </div>
            <div
              style={{
                color: '#34D399',
                fontSize: 14,
                fontWeight: 900,
                fontFamily: 'monospace',
              }}
            >
              PORT 8080 • ACTIVE
            </div>
          </div>

          {/* Siphon Live Value */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ color: '#94A3B8', fontSize: 16, fontWeight: 700, letterSpacing: 1 }}>
              ACTIVE EXPLOIT SIPHON BALANCE:
            </div>
            <div
              style={{
                color: '#EF4444',
                fontSize: 60,
                fontWeight: 900,
                fontFamily: 'monospace',
                letterSpacing: 1,
                marginTop: 4,
                textShadow: '0 0 25px rgba(239, 68, 68, 0.7)',
              }}
            >
              ${Math.round(drainAmount).toLocaleString('en-US')}
            </div>
          </div>

          {/* Progress Bar */}
          <div style={{ marginBottom: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: '#6EE7B7',
                fontSize: 15,
                fontWeight: 800,
                marginBottom: 6,
                fontFamily: 'monospace',
              }}
            >
              <span>TARGET DRAIN COMPLETION</span>
              <span>{Math.round(drainPercent)}%</span>
            </div>
            <div
              style={{
                width: '100%',
                height: 16,
                backgroundColor: '#1E293B',
                borderRadius: 8,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${drainPercent}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #10B981, #EF4444)',
                  borderRadius: 8,
                }}
              />
            </div>
          </div>

          {/* Siphon Target & Overwrite Key */}
          <div
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              borderRadius: 16,
              padding: '14px 18px',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
          >
            <div style={{ color: '#FCA5A5', fontSize: 15, fontWeight: 800, fontFamily: 'monospace' }}>
              &gt; SOURCE: 14 CHILDREN'S HOSPITALS EMERGENCY ACCOUNTS
            </div>
            <div style={{ color: '#FCD34D', fontSize: 15, fontWeight: 800, fontFamily: 'monospace', marginTop: 4 }}>
              &gt; OVERRIDE KEY DRIVE: INSERTED IN TERMINAL
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
