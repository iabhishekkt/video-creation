import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from 'remotion';
import { EnvironmentPreset } from '../../types/episodeSchema';
import { MinimalBeanCharacter } from '../viral/ViralStoryEngine';
import { CaptionPage } from '../../utils/captionEngine';
import {
  SkullIcon,
  CarIcon,
  BriefcaseIcon,
  WarningIcon,
  LockIcon,
  SignalBarsIcon,
  WifiIcon,
  BatteryIcon,
} from './SvgIcons';
import {
  ArchitecturalBedroom,
  ArchitecturalHallway,
  ArchitecturalOffice,
  ArchitecturalStreet,
  ArchitecturalStudio,
} from '../environment/VectorRoomEnvironments';
import { CharacterStage25D } from '../../library/CharacterStage25D';

// ============================================================================
// 1. ENVIRONMENT BACKDROPS (Architectural 2D Vector Rooms - Never Black Void)
// ============================================================================
export interface EnvironmentDecorProps {
  clockTime?: string;
  lampOn?: boolean;
  roomNumber?: string;
}

export const EnvironmentBackdrop: React.FC<{
  preset: EnvironmentPreset;
  decor?: EnvironmentDecorProps;
}> = ({ preset, decor }) => {
  switch (preset) {
    case 'bedroom_neon':
      return (
        <ArchitecturalBedroom
          variant="cyber_neon"
          clockTime={decor?.clockTime}
          lampOn={decor?.lampOn}
        />
      );
    case 'hallway_door':
      return <ArchitecturalHallway roomNumber={decor?.roomNumber} />;
    case 'street_night':
      return <ArchitecturalStreet />;
    case 'office':
      return <ArchitecturalOffice />;
    case 'studio_spotlight':
    default:
      return <ArchitecturalStudio />;
  }
};

// ============================================================================
// 2. CHARACTER STAGE WITH FLOATING NOUN CALLOUTS (Fix 2: 2.5s Event Density)
// ============================================================================
export interface FloatingBadgeItem {
  text: string;
  icon?: 'car' | 'job' | 'warning';
  color?: string;
  triggerFrame: number;
  position?: 'left' | 'right';
}

export const CharacterStage: React.FC<{
  characterId: string;
  environment: EnvironmentPreset;
  environmentProps?: EnvironmentDecorProps;
  expression: string;
  prop?: string;
  floatingDeltaText?: string;
  characterBadge?: { title: string; subtitle?: string };
  floatingBadges?: FloatingBadgeItem[];
  shotAngle?: any;
  lookX?: number;
  lookY?: number;
  useRig25D?: boolean;
}> = ({
  characterId,
  environment,
  environmentProps,
  expression,
  prop,
  floatingDeltaText,
  characterBadge,
  floatingBadges = [],
  shotAngle = 'medium_center',
  lookX,
  lookY,
  useRig25D = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const deltaPop = spring({ frame, fps, config: { damping: 12, stiffness: 200 } });

  const cast =
    characterId === 'sam_spiky' || characterId === 'sam'
      ? 'sam_spiky'
      : characterId === 'landlord_old' || characterId === 'landlord'
      ? 'landlord_old'
      : 'alex_cap';

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* 1. Backdrop with Dynamic Decor Props (Clock Time, Lamp, Room Number) */}
      <EnvironmentBackdrop preset={environment} decor={environmentProps} />

      {/* 2. Floating Delta Text (+€1, +€2) */}
      {floatingDeltaText && (
        <div
          style={{
            position: 'absolute',
            top: 280,
            left: 200,
            backgroundColor: '#22C55E',
            color: '#FFFFFF',
            fontSize: 36,
            fontWeight: 900,
            padding: '8px 22px',
            borderRadius: 16,
            boxShadow: '0 8px 24px rgba(34, 197, 94, 0.5)',
            zIndex: 30,
            transform: `scale(${deltaPop}) translateY(${interpolate(deltaPop, [0, 1], [-20, 0])}px)`,
          }}
        >
          {floatingDeltaText}
        </div>
      )}

      {/* 3. Floating Context Badges (2.5-second visual event density rule) */}
      {floatingBadges.map((badge, idx) => {
        if (frame < badge.triggerFrame) return null;
        const badgeSpring = spring({
          frame: frame - badge.triggerFrame,
          fps,
          config: { damping: 12, stiffness: 220 },
        });

        const isLeft = badge.position === 'left' || idx % 2 === 0;
        const topPos = 240 + (idx > 1 ? 90 : idx * 90);

        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              top: topPos,
              left: isLeft ? 60 : undefined,
              right: !isLeft ? 60 : undefined,
              backgroundColor: badge.color || '#EF4444',
              color: '#FFFFFF',
              borderRadius: 18,
              padding: '12px 24px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              zIndex: 35,
              boxShadow: `0 12px 30px ${badge.color || '#EF4444'}60`,
              transform: `scale(${badgeSpring}) translateY(${interpolate(badgeSpring, [0, 1], [30, 0])}px)`,
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {badge.icon === 'car' && <CarIcon size={26} color="#FFFFFF" />}
            {badge.icon === 'job' && <BriefcaseIcon size={26} color="#FFFFFF" />}
            {badge.icon === 'warning' && <WarningIcon size={26} color="#FFFFFF" />}
            <span style={{ fontSize: 28, fontWeight: 900, letterSpacing: 1 }}>{badge.text}</span>
          </div>
        );
      })}

      {/* 4. Living Character Stage: 2.5D Cel-Shaded Articulated Rig */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 20,
        }}
      >
        {useRig25D ? (
          <CharacterStage25D
            cast={cast}
            expression={expression as any}
            shotAngle={shotAngle}
            lookX={lookX ?? (prop === 'holding_phone' ? 0 : 0.25)}
            lookY={lookY ?? (prop === 'holding_phone' ? 0.35 : 0)}
            pose={prop === 'holding_phone' ? 'holding_phone' : 'idle_breathing'}
          />
        ) : (
          <MinimalBeanCharacter
            variant={cast === 'sam_spiky' ? 'sam_spiky' : 'alex_cap'}
            expression={expression as any}
            holdingPhone={prop === 'holding_phone'}
            badgeText={characterBadge?.title}
            badgeSub={characterBadge?.subtitle}
          />
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 3. DEVICE LOCKSCREEN (Upgraded iOS Micro-Details & Realistic Glass)
// ============================================================================
export const DeviceLockscreenStage: React.FC<{
  timeText: string;
  appTitle: string;
  notificationHeader: string;
  notificationBody: string;
  accentColor: string;
  iconSymbol?: string;
}> = ({
  timeText = '09:00',
  appTitle = 'DOUBLE TOMORROW • NOW',
  notificationHeader = '+ €1.00 deposited',
  notificationBody = 'Your account doubles every day at 9:00 AM',
  accentColor = '#EC4899',
  iconSymbol = '×2',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slideIn = spring({ frame: frame - 5, fps, config: { damping: 14, stiffness: 180 } });

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Cinematic Out-of-Focus Bedroom Background */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          filter: 'blur(10px) brightness(0.6)',
          transform: 'scale(1.05)',
        }}
      >
        <ArchitecturalBedroom variant="cyber_neon" />
      </div>
      <div
        style={{
          width: 720,
          height: 1240,
          borderRadius: 64,
          border: '14px solid #334155',
          background: 'linear-gradient(180deg, #1E1B4B 0%, #0F172A 100%)',
          boxShadow: '0 30px 100px rgba(0,0,0,0.85), 0 0 50px rgba(99, 102, 241, 0.25)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '18px 36px',
          overflow: 'hidden',
        }}
      >
        {/* TOP STATUS BAR: 9:00 Left, Dynamic Island Center, Battery/Wifi Right */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '4px 14px',
            color: '#FFFFFF',
            fontFamily: 'Inter, sans-serif',
            marginBottom: 28,
          }}
        >
          {/* Left Time */}
          <span style={{ fontSize: 22, fontWeight: 700 }}>9:00</span>

          {/* Dynamic Island Notch */}
          <div
            style={{
              width: 190,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#020617',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 20px',
            }}
          >
            <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#1E293B' }} />
            <div style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: '#0284C7', opacity: 0.8 }} />
          </div>

          {/* Right Icons: Signal + WiFi + Battery */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SignalBarsIcon size={18} color="#FFFFFF" />
            <WifiIcon size={18} color="#FFFFFF" />
            <span style={{ fontSize: 18, fontWeight: 700, marginLeft: 2 }}>94%</span>
            <BatteryIcon size={24} color="#FFFFFF" />
          </div>
        </div>

        {/* Lock Padlock Icon */}
        <div style={{ marginBottom: 8, opacity: 0.85 }}>
          <LockIcon size={22} color="#CBD5E1" />
        </div>

        {/* Lockscreen Date & Clock with Radial Wallpaper Glow */}
        <div style={{ color: '#94A3B8', fontSize: 24, fontWeight: 700, letterSpacing: 1 }}>
          Friday, November 14
        </div>
        <div
          style={{
            position: 'relative',
            color: '#FFFFFF',
            fontSize: 112,
            fontWeight: 900,
            letterSpacing: -2,
            marginTop: 4,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 300,
              height: 120,
              background: 'radial-gradient(circle, rgba(147, 197, 253, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />
          {timeText}
        </div>

        {/* Spring Notification Banner */}
        <div
          style={{
            marginTop: 54,
            width: '100%',
            backgroundColor: '#F5F3EB',
            borderRadius: 28,
            padding: '28px 32px',
            boxShadow: '0 20px 48px rgba(0,0,0,0.45)',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            transform: `scale(${slideIn}) translateY(${interpolate(slideIn, [0, 1], [30, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: 22,
              backgroundColor: accentColor,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              color: '#FFFFFF',
              fontSize: 38,
              fontWeight: 900,
              boxShadow: `0 8px 24px ${accentColor}60`,
              flexShrink: 0,
            }}
          >
            {iconSymbol}
          </div>
          <div style={{ flex: 1 }}>
            <div
              style={{
                color: '#64748B',
                fontSize: 19,
                fontWeight: 800,
                letterSpacing: 1.5,
                textTransform: 'uppercase',
              }}
            >
              {appTitle}
            </div>
            <div style={{ color: '#0F172A', fontSize: 40, fontWeight: 900, marginTop: 4 }}>
              {notificationHeader}
            </div>
            {notificationBody && (
              <div style={{ color: '#475569', fontSize: 18, fontWeight: 600, marginTop: 4 }}>
                {notificationBody}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Glass Home Indicator Bar */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 190,
            height: 7,
            borderRadius: 999,
            backgroundColor: 'rgba(255, 255, 255, 0.45)',
          }}
        />
      </div>
    </div>
  );
};

// ============================================================================
// 4. INFOGRAPHIC COUNTER (Responsive Block Grid inside Zone B)
// ============================================================================
export const InfographicCounterStage: React.FC<{
  theme: 'cream_paper' | 'dark_slate';
  topKicker: string;
  headlineLabel: string;
  giantValue: string;
  blockCount: number;
  stampText?: string;
}> = ({
  theme = 'cream_paper',
  topKicker,
  headlineLabel,
  giantValue,
  blockCount = 128,
  stampText = 'NOT FUNNY YET',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 20, fps, config: { damping: 12, stiffness: 160 } });

  const isDark = theme === 'dark_slate';
  const bgColor = isDark ? '#0F172A' : '#F5F3EB';
  const textColor = isDark ? '#FFFFFF' : '#0F172A';

  const cols = blockCount > 100 ? 16 : blockCount > 40 ? 10 : 8;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: bgColor,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 48,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div style={{ color: '#64748B', fontSize: 24, letterSpacing: 4, fontWeight: 700 }}>
        {topKicker}
      </div>
      <div style={{ color: '#EC4899', fontSize: 34, fontWeight: 900, marginTop: 14 }}>
        {headlineLabel}
      </div>
      <div style={{ color: textColor, fontSize: 120, fontWeight: 900, margin: '10px 0 36px' }}>
        {giantValue}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 8,
          width: '100%',
          maxWidth: 860,
        }}
      >
        {Array.from({ length: blockCount }).map((_, i) => (
          <div
            key={i}
            style={{
              height: 24,
              backgroundColor: '#86EFAC',
              border: '2px solid #1E293B',
              borderRadius: 4,
              opacity: i < frame * 6 ? 1 : 0.15,
            }}
          />
        ))}
      </div>

      {stampText && (
        <div
          style={{
            marginTop: 56,
            border: '5px solid #EC4899',
            color: '#EC4899',
            padding: '14px 42px',
            borderRadius: 12,
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: 3,
            transform: `scale(${interpolate(pop, [0, 1], [1.6, 1])}) rotate(-3deg)`,
          }}
        >
          {stampText}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. PROGRESSIVE MATH COMPARISON CARDS (Fix 1: Progressive Reveals + Rolling Ticker)
// ============================================================================
export const MathComparisonStage: React.FC<{
  headerText: string;
  cardA: {
    badge: string;
    badgeColor: string;
    line1: string;
    line2?: string;
    outcomeText: string;
    outcomeColor: string;
    isPenalty?: boolean;
  };
  cardB: {
    badge: string;
    badgeColor: string;
    line1: string;
    line2?: string;
    outcomeText: string;
    outcomeColor: string;
    isCompounding?: boolean;
  };
}> = ({ headerText, cardA, cardB }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Progressive Reveal Springs
  const popCardA = spring({ frame: frame - 2, fps, config: { damping: 13, stiffness: 180 } });
  const popPenalty = spring({ frame: frame - 20, fps, config: { damping: 12, stiffness: 220 } });
  const popCardB = spring({ frame: frame - 85, fps, config: { damping: 13, stiffness: 180 } });

  // 2. Focus Dimming on Card A when Card B appears
  const cardAOpacity = interpolate(frame, [85, 110], [1.0, 0.75], { extrapolateRight: 'clamp' });
  const cardAScale = interpolate(frame, [85, 110], [1.0, 0.96], { extrapolateRight: 'clamp' });

  // 3. Rolling Compounding Ticker (Only if explicitly enabled via cardB.isCompounding)
  const isTickerActive = cardB.isCompounding && frame >= 135;
  const tickerProgress = interpolate(frame, [135, 205], [0, 1], {
    extrapolateRight: 'clamp',
  });
  const currentCount = Math.round(interpolate(tickerProgress, [0, 1], [cardB.tickerStart ?? 1024, cardB.tickerEnd ?? 65536]));
  const formattedCount = (cardB.tickerPrefix ?? '€') + currentCount.toLocaleString('en-US');

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#F5F3EB',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 48,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div
        style={{
          color: '#64748B',
          fontSize: 26,
          letterSpacing: 4,
          fontWeight: 800,
          marginBottom: 32,
        }}
      >
        {headerText}
      </div>

      <div style={{ width: '100%', maxWidth: 880 }}>
        {/* Card A: HELP SAM (Progressive Reveal at t = 0.0s) */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            padding: '36px 32px',
            textAlign: 'center',
            border: '3px solid #E2E8F0',
            marginBottom: 28,
            boxShadow: '0 16px 40px rgba(0,0,0,0.06)',
            opacity: cardAOpacity,
            transform: `scale(${popCardA * cardAScale})`,
            transition: 'opacity 0.2s ease',
          }}
        >
          <span
            style={{
              backgroundColor: cardA.badgeColor || '#EC4899',
              color: '#FFFFFF',
              padding: '10px 32px',
              borderRadius: 12,
              fontSize: 32,
              fontWeight: 900,
              display: 'inline-block',
              transform: 'rotate(-2deg)',
            }}
          >
            {cardA.badge}
          </span>
          <div style={{ fontSize: 48, fontWeight: 900, color: '#0F172A', marginTop: 18 }}>
            {cardA.line1}
          </div>

          {/* Red Penalty Box with inline SVG Skull (Zero broken Unicode boxes!) */}
          {frame >= 20 && (
            <div
              style={{
                marginTop: 18,
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: `2px solid ${cardA.outcomeColor || '#EF4444'}`,
                borderRadius: 16,
                padding: '12px 24px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                color: cardA.outcomeColor || '#EF4444',
                fontSize: 30,
                fontWeight: 900,
                transform: `scale(${popPenalty})`,
              }}
            >
              <span>{(cardA.outcomeText || cardA.subtitle || '').replace(/[💀••]/g, '').trim()}</span>
              <SkullIcon size={30} color={cardA.outcomeColor || '#EF4444'} />
            </div>
          )}
        </div>

        {/* Card B: WAIT 7 DAYS (Progressive Reveal at t = 2.8s) */}
        {frame >= 80 && (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 28,
              padding: '36px 32px',
              textAlign: 'center',
              border: '3px solid #E2E8F0',
              boxShadow: '0 20px 48px rgba(0,0,0,0.1)',
              transform: `scale(${popCardB})`,
            }}
          >
            <span
              style={{
                backgroundColor: cardB.badgeColor || '#0F172A',
                color: '#FFFFFF',
                padding: '10px 32px',
                borderRadius: 12,
                fontSize: 32,
                fontWeight: 900,
                display: 'inline-block',
                transform: 'rotate(-2deg)',
              }}
            >
              {cardB.badge}
            </span>
            <div style={{ fontSize: 46, fontWeight: 900, color: '#0F172A', marginTop: 18 }}>
              {cardB.line1}
            </div>
            {cardB.line2 && (
              <div style={{ fontSize: 42, fontWeight: 900, color: '#EC4899', marginTop: 8 }}>
                {cardB.line2}
              </div>
            )}

            {/* Rolling Number Ticker (€1,024 -> €65,536) */}
            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: cardB.outcomeColor,
                marginTop: 12,
                textShadow: cardB.isCompounding ? '0 2px 14px rgba(22, 163, 74, 0.35)' : 'none',
              }}
            >
              {isTickerActive ? `Day 17: ${formattedCount}` : cardB.outcomeText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. PROGRESSIVE BINARY POLL ENDING STAGE (Staggered Choice Heartbeat)
// ============================================================================
export const BinaryPollEndingStage: React.FC<{
  questionHeader: string;
  optionA: { label: string; title: string; subtitle: string; color: string };
  optionB: { label: string; title: string; subtitle: string; color: string };
  ctaText?: string;
}> = ({
  questionHeader = 'WHAT WOULD YOU DO?',
  optionA,
  optionB,
  ctaText = 'COMMENT "A" OR "B" • MAJORITY DECIDES EPISODE 2',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Staggered Reveals
  const popA = spring({ frame: frame - 10, fps, config: { damping: 13, stiffness: 180 } });
  const popB = spring({ frame: frame - 38, fps, config: { damping: 13, stiffness: 180 } });

  // Pulsing scale heartbeat on choices
  const heartA = frame >= 15 && frame < 45 ? 1.0 + Math.sin(frame * 0.25) * 0.03 : 1.0;
  const heartB = frame >= 45 ? 1.0 + Math.sin(frame * 0.25) * 0.03 : 1.0;

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        backgroundColor: '#070A12',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 48,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div style={{ width: '100%', maxWidth: 940 }}>
        <div
          style={{
            textAlign: 'center',
            color: '#F59E0B',
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 4,
            marginBottom: 16,
          }}
        >
          DECISION REQUIRED
        </div>
        <div
          style={{
            textAlign: 'center',
            color: '#FFFFFF',
            fontSize: 60,
            fontWeight: 900,
            letterSpacing: 1,
            marginBottom: 44,
          }}
        >
          {questionHeader}
        </div>

        {/* Option A (Reveals at frame 10) */}
        {frame >= 10 && (
          <div
            style={{
              backgroundColor: optionA.color || '#DC2626',
              borderRadius: 28,
              padding: '36px 40px',
              color: '#FFFFFF',
              marginBottom: 26,
              boxShadow: `0 16px 40px ${optionA.color}60`,
              transform: `scale(${Math.max(0, popA) * heartA})`,
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 900 }}>{optionA.title}</div>
            <div style={{ fontSize: 24, fontWeight: 600, opacity: 0.9, marginTop: 8 }}>
              {optionA.subtitle}
            </div>
          </div>
        )}

        {/* Option B (Reveals at frame 38) */}
        {frame >= 38 && (
          <div
            style={{
              backgroundColor: optionB.color || '#2563EB',
              borderRadius: 28,
              padding: '36px 40px',
              color: '#FFFFFF',
              marginBottom: 44,
              boxShadow: `0 16px 40px ${optionB.color}60`,
              transform: `scale(${Math.max(0, popB) * heartB})`,
            }}
          >
            <div style={{ fontSize: 44, fontWeight: 900 }}>{optionB.title}</div>
            <div style={{ fontSize: 24, fontWeight: 600, opacity: 0.9, marginTop: 8 }}>
              {optionB.subtitle}
            </div>
          </div>
        )}

        {/* CTA Bar */}
        <div
          style={{
            textAlign: 'center',
            backgroundColor: 'rgba(255,255,255,0.06)',
            border: '2px solid rgba(255,255,255,0.15)',
            borderRadius: 20,
            padding: '20px 32px',
            color: '#FBBF24',
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: 2,
          }}
        >
          {ctaText}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. DETERMINISTIC CAPTION STREAM (Zone C)
// ============================================================================
export const DeterministicCaptions: React.FC<{ pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTimeSec = frame / fps;

  const activePage = pages.find((p) => frame >= p.startFrame && frame < p.endFrame);

  if (!activePage) {
    return null;
  }

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(11, 15, 25, 0.94)',
        border: '2px solid rgba(255, 255, 255, 0.16)',
        borderRadius: 22,
        padding: '12px 28px',
        boxShadow: '0 16px 40px rgba(0, 0, 0, 0.85)',
        maxWidth: 860,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          rowGap: 8,
          columnGap: 16,
        }}
      >
        {activePage.words.map((w, idx) => {
          const isActive = currentTimeSec >= w.startSec && currentTimeSec <= w.endSec;
          let color = '#FFFFFF';
          if (isActive) {
            color = '#FACC15';
          } else if (w.isCurrencyOrNumber) {
            color = '#38BDF8';
          }

          return (
            <span
              key={idx}
              style={{
                display: 'inline-block',
                margin: '0 0.16em',
                color,
                fontSize: 36,
                fontWeight: 900,
                fontFamily: 'Inter, system-ui, sans-serif',
                letterSpacing: 1,
                textTransform: 'uppercase',
                whiteSpace: w.isCurrencyOrNumber ? 'nowrap' : 'normal',
                textShadow: isActive
                  ? '0 0 18px rgba(250, 204, 21, 0.85), 0 2px 4px #000'
                  : '0 2px 6px rgba(0,0,0,0.95)',
                transform: isActive ? 'scale(1.08)' : 'scale(1.0)',
                transition: 'transform 0.08s ease',
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
