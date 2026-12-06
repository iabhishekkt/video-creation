import React from 'react';
import { useCurrentFrame, spring, interpolate, useVideoConfig } from 'remotion';

export interface DeviceMockupStageProps {
  timeText?: string;
  appTitle?: string;
  notificationHeader: string;
  notificationBody: string;
  accentColor?: string; // e.g. #38BDF8 or #EC4899
  bannerSubtext?: string;
}

export const DeviceMockupStage: React.FC<DeviceMockupStageProps> = ({
  timeText = '09:00',
  appTitle = 'DOUBLE TOMORROW',
  notificationHeader,
  notificationBody,
  accentColor = '#EC4899',
  bannerSubtext,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneSpring = spring({
    frame,
    fps,
    config: { damping: 14, mass: 0.8, stiffness: 120 },
  });

  const bannerSpring = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 13, mass: 0.7, stiffness: 130 },
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
      }}
    >
      {/* Smartphone Chassis */}
      <div
        style={{
          width: 520,
          height: 820,
          borderRadius: 56,
          backgroundColor: '#05070D',
          border: '7px solid #232B3E',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.95), 0 0 35px rgba(56, 189, 248, 0.15)',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${interpolate(phoneSpring, [0, 1], [0.92, 1])})`,
          opacity: phoneSpring,
        }}
      >
        {/* Dynamic Island / Speaker Notch */}
        <div
          style={{
            marginTop: 16,
            width: 140,
            height: 32,
            backgroundColor: '#000000',
            borderRadius: 20,
            border: '1.5px solid rgba(255, 255, 255, 0.1)',
            zIndex: 10,
          }}
        />

        {/* Lockscreen Time */}
        <div
          style={{
            marginTop: 40,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 88,
              fontWeight: 800,
              color: '#FFFFFF',
              letterSpacing: -2,
              lineHeight: 1,
            }}
          >
            {timeText}
          </div>
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 18,
              fontWeight: 600,
              color: 'rgba(255, 255, 255, 0.6)',
              marginTop: 6,
            }}
          >
            Tuesday, November 11
          </div>
        </div>

        {/* Push Notification Banner */}
        <div
          style={{
            marginTop: 70,
            width: 460,
            padding: '20px 24px',
            backgroundColor: 'rgba(18, 24, 38, 0.94)',
            border: `2px solid ${accentColor}88`,
            borderRadius: 24,
            boxShadow: `0 16px 40px rgba(0, 0, 0, 0.8), 0 0 20px ${accentColor}33`,
            transform: `
              translateY(${interpolate(bannerSpring, [0, 1], [-40, 0])}px)
              scale(${interpolate(bannerSpring, [0, 1], [0.9, 1])})
            `,
            opacity: bannerSpring,
            backdropFilter: 'blur(20px)',
          }}
        >
          {/* App Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 10,
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: accentColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: `0 0 10px ${accentColor}`,
              }}
            >
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  backgroundColor: '#FFFFFF',
                }}
              />
            </div>
            <span
              style={{
                fontFamily: '"JetBrains Mono", Courier, monospace',
                fontSize: 15,
                fontWeight: 800,
                color: accentColor,
                letterSpacing: 1,
              }}
            >
              {appTitle.toUpperCase()}
            </span>
            <span
              style={{
                marginLeft: 'auto',
                fontFamily: 'Inter, sans-serif',
                fontSize: 13,
                color: 'rgba(255, 255, 255, 0.4)',
              }}
            >
              NOW
            </span>
          </div>

          {/* Notification Header */}
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 22,
              fontWeight: 800,
              color: '#FFFFFF',
              marginBottom: 4,
            }}
          >
            {notificationHeader}
          </div>

          {/* Notification Body */}
          <div
            style={{
              fontFamily: 'Inter, system-ui, sans-serif',
              fontSize: 17,
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.8)',
              lineHeight: 1.3,
            }}
          >
            {notificationBody}
          </div>

          {bannerSubtext && (
            <div
              style={{
                marginTop: 8,
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 13,
                color: '#FACC15',
              }}
            >
              {bannerSubtext}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
