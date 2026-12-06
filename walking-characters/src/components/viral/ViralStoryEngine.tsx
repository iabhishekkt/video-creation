import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from 'remotion';
import {
  ArchitecturalBedroom,
  ArchitecturalHallway,
} from '../environment/VectorRoomEnvironments';

// ============================================================================
// 1. BEDROOM ENVIRONMENT BACKGROUND (Architectural 2D Vector Set)
// ============================================================================
export const BedroomBackground: React.FC = () => {
  return (
    <AbsoluteFill style={{ overflow: 'hidden', pointerEvents: 'none' }}>
      <ArchitecturalBedroom variant="cyber_neon" />
    </AbsoluteFill>
  );
};

// ============================================================================
// 2. DOORWAY ENVIRONMENT BACKGROUND (Architectural Hallway & Door Set)
// ============================================================================
export const DoorwayBackground: React.FC = () => {
  return (
    <AbsoluteFill style={{ overflow: 'hidden', pointerEvents: 'none' }}>
      <ArchitecturalHallway />
    </AbsoluteFill>
  );
};

// ============================================================================
// 3. PERSISTENT TOP HUD BAR (Never collides with character or cards)
// ============================================================================
export const TopHudBar: React.FC<{
  mode?: 'double_tomorrow' | 'james_glowup';
  col1Label: string;
  col1Val: string;
  col2Label: string;
  col2Val: string;
  col3Label?: string;
  col3Val?: string;
  popBadge?: { text: string; color?: string };
}> = ({
  mode = 'double_tomorrow',
  col1Label,
  col1Val,
  col2Label,
  col2Val,
  col3Label,
  col3Val,
  popBadge,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const badgePop = spring({ frame, fps, config: { damping: 12, stiffness: 220 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 48,
        left: 36,
        right: 36,
        display: 'flex',
        gap: 16,
        zIndex: 50,
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <div
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 18, 28, 0.94)',
          border: '2px solid rgba(255,255,255,0.12)',
          borderRadius: 20,
          padding: '16px 24px',
        }}
      >
        <div style={{ color: '#94A3B8', fontSize: 20, fontWeight: 700, letterSpacing: 1.5 }}>
          {col1Label}
        </div>
        <div
          style={{
            color: mode === 'james_glowup' ? '#FBBF24' : '#FFFFFF',
            fontSize: 42,
            fontWeight: 900,
            marginTop: 4,
          }}
        >
          {col1Val}
        </div>
      </div>

      <div
        style={{
          flex: 1.3,
          backgroundColor: 'rgba(15, 18, 28, 0.94)',
          border: '2px solid rgba(255,255,255,0.12)',
          borderRadius: 20,
          padding: '16px 24px',
          position: 'relative',
        }}
      >
        <div style={{ color: '#94A3B8', fontSize: 20, fontWeight: 700, letterSpacing: 1.5 }}>
          {col2Label}
        </div>
        <div
          style={{
            color: mode === 'james_glowup' ? '#22C55E' : '#F43F5E',
            fontSize: 42,
            fontWeight: 900,
            marginTop: 4,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span>{col2Val}</span>
          {popBadge && (
            <span
              style={{
                backgroundColor: popBadge.color || '#22C55E',
                color: '#FFFFFF',
                fontSize: 22,
                fontWeight: 900,
                padding: '4px 12px',
                borderRadius: 12,
                transform: `scale(${badgePop}) translateY(${interpolate(badgePop, [0, 1], [-10, 0])}px)`,
                boxShadow: '0 4px 14px rgba(34, 197, 94, 0.45)',
              }}
            >
              {popBadge.text}
            </span>
          )}
        </div>
      </div>

      {col3Label && (
        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 18, 28, 0.94)',
            border: '2px solid rgba(255,255,255,0.12)',
            borderRadius: 20,
            padding: '16px 24px',
          }}
        >
          <div style={{ color: '#94A3B8', fontSize: 20, fontWeight: 700, letterSpacing: 1.5 }}>
            {col3Label}
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 42, fontWeight: 900, marginTop: 4 }}>
            {col3Val}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. MINIMALIST GEOMETRIC BEAN-HEAD (Exact 'video_8.mp4' Double Tomorrow Style)
// ============================================================================
export const MinimalBeanCharacter: React.FC<{
  variant?: 'alex_cap' | 'sam_spiky';
  expression?:
    | 'curious_neutral'
    | 'excited_smirk'
    | 'hyped_joy'
    | 'shock_sweat'
    | 'worried'
    | 'crying'
    | 'shock'
    | 'neutral';
  holdingPhone?: boolean;
  badgeText?: string;
  badgeSub?: string;
  isTalking?: boolean;
}> = ({
  variant = 'alex_cap',
  expression = 'neutral',
  holdingPhone = false,
  badgeText,
  badgeSub,
  isTalking = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Procedural Living Idle: Breathing & Head Bob
  const breathY = Math.sin((frame / fps) * Math.PI * 1.5) * 5;
  const headBob = Math.sin((frame / fps) * Math.PI * 0.9) * 1.6;

  // 2. Procedural Auto-Blink: Every 75 frames (2.5s), eye dips over 5 frames
  const blinkCycle = frame % 75;
  let eyeScaleY = 1.0;
  if (blinkCycle >= 70) {
    eyeScaleY = Math.abs(
      interpolate(blinkCycle, [70, 72, 74], [1.0, 0.08, 1.0], {
        extrapolateRight: 'clamp',
      })
    );
  }

  // 3. Speech-Driven Mouth Visemes Oscillation
  const talkCycle = isTalking ? Math.abs(Math.sin((frame / fps) * Math.PI * 4.0)) : 0.0;

  // 4. Animated Flowing Tears & Sweat
  const tearSlide = (frame % 45) * 0.45;
  const tearOpacity = interpolate(frame % 45, [0, 30, 44], [0.85, 0.7, 0.0], {
    extrapolateRight: 'clamp',
  });
  const sweatSlide = (frame % 40) * 0.4;
  const sweatOpacity = interpolate(frame % 40, [0, 28, 39], [0.9, 0.75, 0.0], {
    extrapolateRight: 'clamp',
  });

  return (
    <div style={{ position: 'relative', width: 700, height: 950 }}>
      {/* Pink Character Intro Tag (e.g. 'SAM - BEST FRIEND') */}
      {badgeText && (
        <div
          style={{
            position: 'absolute',
            right: -20,
            top: 260,
            backgroundColor: '#EC4899',
            color: '#FFFFFF',
            padding: '18px 34px',
            borderRadius: 16,
            zIndex: 20,
            boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
            fontFamily: 'Inter, sans-serif',
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 900, letterSpacing: 1 }}>{badgeText}</div>
          {badgeSub && (
            <div style={{ fontSize: 20, fontWeight: 700, opacity: 0.9, marginTop: 4 }}>
              {badgeSub}
            </div>
          )}
        </div>
      )}

      <svg viewBox="0 0 700 950" width="100%" height="100%">
        <defs>
          <radialGradient id="beanHeadGrad" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="65%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </radialGradient>
        </defs>

        <g transform={`translate(0, ${breathY})`}>
          {/* Hoodie Shoulders & Torso */}
          <path
            d="M 110 950 C 110 650, 210 560, 350 560 C 490 560, 590 650, 590 950 Z"
            fill={variant === 'alex_cap' ? '#3F3F37' : '#7F1D1D'}
            stroke="#0F172A"
            strokeWidth="8"
          />
          {/* Hoodie Collar Hood */}
          <ellipse
            cx="350"
            cy="555"
            rx="165"
            ry="52"
            fill={variant === 'alex_cap' ? '#272722' : '#991B1B'}
            stroke="#0F172A"
            strokeWidth="8"
          />
          {/* Drawstrings */}
          <line x1="315" y1="605" x2="315" y2="755" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />
          <line x1="385" y1="605" x2="385" y2="755" stroke="#CBD5E1" strokeWidth="7" strokeLinecap="round" />

          {/* Spherical Head (with Head Bob Tilt) */}
          <g transform={`rotate(${headBob} 350 390)`}>
            <circle
              cx="350"
              cy="390"
              r="175"
              fill="url(#beanHeadGrad)"
              stroke="#0F172A"
              strokeWidth="8"
            />

            {/* Hair / Cap Variant */}
            {variant === 'alex_cap' ? (
              <g>
                {/* Baseball Cap Dome */}
                <path
                  d="M 172 345 C 172 190, 528 190, 528 345 Z"
                  fill="#334155"
                  stroke="#0F172A"
                  strokeWidth="8"
                />
                {/* Cap Curved Brim */}
                <path
                  d="M 135 348 C 195 315, 380 315, 528 345 C 440 375, 220 380, 135 348 Z"
                  fill="#475569"
                  stroke="#0F172A"
                  strokeWidth="8"
                />
              </g>
            ) : (
              /* Sam's Brown Spiky Hair */
              <path
                d="M 195 310 L 220 205 L 265 240 L 315 170 L 355 225 L 405 175 L 440 235 L 495 210 L 505 310 C 440 265, 260 265, 195 310 Z"
                fill="#6B4423"
                stroke="#0F172A"
                strokeWidth="8"
                strokeLinejoin="round"
              />
            )}

            {/* Eyebrows per Expression State */}
            {expression === 'crying' ? (
              <>
                <path d="M 255 360 Q 285 342 310 330" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
                <path d="M 445 360 Q 415 342 390 330" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
              </>
            ) : expression === 'worried' || expression === 'shock' || expression === 'shock_sweat' ? (
              <>
                <path d="M 255 350 Q 285 330 315 345" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
                <path d="M 385 345 Q 415 330 445 350" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
              </>
            ) : expression === 'hyped_joy' ? (
              <>
                <path d="M 255 325 Q 285 310 315 328" fill="none" stroke="#0F172A" strokeWidth="9" strokeLinecap="round" />
                <path d="M 385 328 Q 415 310 445 325" fill="none" stroke="#0F172A" strokeWidth="9" strokeLinecap="round" />
              </>
            ) : expression === 'excited_smirk' ? (
              <>
                <path d="M 255 332 Q 285 318 315 334" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
                <path d="M 385 326 Q 415 312 445 322" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
              </>
            ) : (
              /* curious_neutral / neutral */
              <>
                <path d="M 255 332 Q 285 318 315 332" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
                <path d="M 385 338 Q 415 324 445 338" fill="none" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
              </>
            )}

            {/* Simple Oval Eyes with Procedural Auto-Blink */}
            <g transform={`translate(0, 395) scale(1, ${eyeScaleY}) translate(0, -395)`}>
              <ellipse cx="290" cy="395" rx="14" ry="20" fill="#0F172A" />
              <ellipse cx="410" cy="395" rx="14" ry="20" fill="#0F172A" />
              <circle cx="285" cy="388" r="5" fill="#FFFFFF" />
              <circle cx="405" cy="388" r="5" fill="#FFFFFF" />
            </g>

            {/* Blush & Animated Falling Tears for Crying State */}
            {expression === 'crying' && (
              <>
                <ellipse cx="265" cy="430" rx="22" ry="10" fill="#F43F5E" opacity="0.55" />
                <ellipse cx="435" cy="430" rx="22" ry="10" fill="#F43F5E" opacity="0.55" />
                <g transform={`translate(0, ${tearSlide})`} opacity={tearOpacity}>
                  <path
                    d="M 255 435 C 242 465, 242 485, 255 485 C 268 485, 268 465, 255 435 Z"
                    fill="#BAE6FD"
                    stroke="#0F172A"
                    strokeWidth="5"
                  />
                  <path
                    d="M 445 435 C 432 465, 432 485, 445 485 C 458 485, 458 465, 445 435 Z"
                    fill="#BAE6FD"
                    stroke="#0F172A"
                    strokeWidth="5"
                  />
                </g>
              </>
            )}

            {/* Animated Sweat Drop for Worried / Shock State */}
            {(expression === 'worried' || expression === 'shock_sweat') && (
              <g transform={`translate(0, ${sweatSlide})`} opacity={sweatOpacity}>
                <path
                  d="M 485 355 C 472 385, 472 405, 485 405 C 498 405, 498 385, 485 355 Z"
                  fill="#BAE6FD"
                  stroke="#0F172A"
                  strokeWidth="5"
                />
              </g>
            )}

            {/* Mouth Shapes with Talking Visemes Oscillation */}
            {expression === 'hyped_joy' ? (
              /* Big open joyful mouth with tongue */
              <g>
                <path
                  d="M 314 455 Q 350 515 386 455 Z"
                  fill="#991B1B"
                  stroke="#0F172A"
                  strokeWidth="7"
                />
                <ellipse cx="350" cy="490" rx="18" ry="10" fill="#F43F5E" />
              </g>
            ) : expression === 'excited_smirk' ? (
              /* Confident upturned smirk */
              <path
                d="M 318 458 Q 352 488 384 450"
                fill="none"
                stroke="#0F172A"
                strokeWidth="8"
                strokeLinecap="round"
              />
            ) : expression === 'shock' || expression === 'shock_sweat' ? (
              /* Shocked open mouth gasp */
              <ellipse
                cx="350"
                cy="468"
                rx="20"
                ry={24 + talkCycle * 8}
                fill="#7F1D1D"
                stroke="#0F172A"
                strokeWidth="7"
              />
            ) : expression === 'worried' ? (
              /* Nervous wavy mouth */
              <path
                d="M 322 472 Q 338 460 350 472 Q 364 484 378 470"
                fill="none"
                stroke="#0F172A"
                strokeWidth="8"
                strokeLinecap="round"
              />
            ) : expression === 'crying' ? (
              /* Quivering sad mouth */
              <path
                d="M 320 482 Q 350 456 380 482"
                fill="none"
                stroke="#0F172A"
                strokeWidth="8"
                strokeLinecap="round"
              />
            ) : (
              /* curious_neutral / neutral: Slight open speaking mouth */
              <ellipse
                cx="350"
                cy="465"
                rx="16"
                ry={10 + talkCycle * 8}
                fill="#27272A"
                stroke="#0F172A"
                strokeWidth="6"
              />
            )}
          </g>

          {/* Held Phone & Rounded Mitten Hands */}
          {holdingPhone && (
            <g transform="translate(0, 20)">
              <rect
                x="265"
                y="560"
                width="170"
                height="290"
                rx="26"
                fill="#1E293B"
                stroke="#0F172A"
                strokeWidth="8"
              />
              <rect
                x="315"
                y="655"
                width="70"
                height="70"
                rx="16"
                fill="#EC4899"
              />
              <ellipse
                cx="255"
                cy="795"
                rx="58"
                ry="85"
                transform="rotate(-12 255 795)"
                fill="#CBD5E1"
                stroke="#0F172A"
                strokeWidth="8"
              />
              <ellipse
                cx="445"
                cy="795"
                rx="58"
                ry="85"
                transform="rotate(12 445 795)"
                fill="#CBD5E1"
                stroke="#0F172A"
                strokeWidth="8"
              />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};

// ============================================================================
// 5. FULL-SCREEN CREAM INFOGRAPHIC CUTAWAY (Fix 1: Math & Penalty Slide)
// ============================================================================
export const FullScreenMathSlide: React.FC<{
  mode: 'blocks' | 'comparison';
  dayLabel?: string;
  amountLabel?: string;
  stampText?: string;
  leftTitle?: string;
  leftCalc?: string;
  leftResult?: string;
  leftPenalty?: string;
  rightTitle?: string;
  rightCalc?: string;
  rightTomorrow?: string;
  rightFuture?: string;
}> = ({
  mode,
  dayLabel = 'DAY 7',
  amountLabel = '€128',
  stampText = 'NOT FUNNY YET',
  leftTitle = 'HELP SAM',
  leftCalc = '€1,024 − €800 = €224 left',
  leftPenalty = 'Withdrawal Penalty: Reset to €1.00 💀',
  rightTitle = 'WAIT 7 DAYS',
  rightCalc = '€1,024 tonight',
  rightTomorrow = 'Tomorrow: €2,048',
  rightFuture = 'Day 17: €65,536',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#F5F3EB',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Inter, sans-serif',
        padding: 64,
      }}
    >
      {mode === 'blocks' ? (
        <>
          <div style={{ color: '#64748B', fontSize: 24, letterSpacing: 4, fontWeight: 700 }}>
            EVERY MORNING • ×2
          </div>
          <div style={{ color: '#EC4899', fontSize: 34, fontWeight: 900, marginTop: 18 }}>
            {dayLabel}
          </div>
          <div style={{ color: '#0F172A', fontSize: 130, fontWeight: 900, margin: '12px 0 40px' }}>
            {amountLabel}
          </div>

          {/* 128 Green Blocks Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(16, 1fr)',
              gap: 8,
              width: '100%',
              maxWidth: 860,
            }}
          >
            {Array.from({ length: 128 }).map((_, i) => (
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

          {/* Pink Stamp */}
          <div
            style={{
              marginTop: 70,
              border: '5px solid #EC4899',
              color: '#EC4899',
              padding: '14px 42px',
              borderRadius: 12,
              fontSize: 40,
              fontWeight: 900,
              letterSpacing: 3,
              transform: `scale(${interpolate(pop, [0, 1], [1.6, 1])}) rotate(-3deg)`,
            }}
          >
            {stampText}
          </div>
        </>
      ) : (
        /* HELP vs WAIT Math Comparison Slide (FIX 1: Strictly Solves the Math Contradiction) */
        <div style={{ width: '100%', maxWidth: 880 }}>
          <div
            style={{
              textAlign: 'center',
              color: '#64748B',
              fontSize: 26,
              letterSpacing: 4,
              fontWeight: 800,
              marginBottom: 36,
            }}
          >
            THE MATH • IN YOUR APP
          </div>

          {/* Card 1: HELP SAM (With Explicit Bold Red Reset Penalty) */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 28,
              padding: '40px 36px',
              textAlign: 'center',
              border: '3px solid #E2E8F0',
              marginBottom: 32,
              boxShadow: '0 16px 40px rgba(0,0,0,0.06)',
            }}
          >
            <span
              style={{
                backgroundColor: '#EC4899',
                color: '#FFFFFF',
                padding: '10px 32px',
                borderRadius: 12,
                fontSize: 34,
                fontWeight: 900,
                display: 'inline-block',
                transform: 'rotate(-2deg)',
              }}
            >
              {leftTitle}
            </span>
            <div style={{ fontSize: 50, fontWeight: 900, color: '#0F172A', marginTop: 22 }}>
              {leftCalc}
            </div>
            {/* Bold Crimson Penalty Box - ZERO green text! */}
            <div
              style={{
                marginTop: 20,
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '2px solid rgba(239, 68, 68, 0.35)',
                borderRadius: 16,
                padding: '14px 24px',
                display: 'inline-block',
                color: '#DC2626',
                fontSize: 32,
                fontWeight: 900,
                letterSpacing: 0.5,
              }}
            >
              {leftPenalty}
            </div>
          </div>

          {/* Card 2: WAIT 7 DAYS (Compounds to €65,536 on Day 17-18) */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 28,
              padding: '40px 36px',
              textAlign: 'center',
              border: '3px solid #E2E8F0',
              boxShadow: '0 16px 40px rgba(0,0,0,0.06)',
            }}
          >
            <span
              style={{
                backgroundColor: '#0F172A',
                color: '#FFFFFF',
                padding: '10px 32px',
                borderRadius: 12,
                fontSize: 34,
                fontWeight: 900,
                display: 'inline-block',
                transform: 'rotate(-2deg)',
              }}
            >
              {rightTitle}
            </span>
            <div style={{ fontSize: 48, fontWeight: 900, color: '#0F172A', marginTop: 22 }}>
              {rightCalc}
            </div>
            <div style={{ fontSize: 44, fontWeight: 900, color: '#EC4899', marginTop: 12 }}>
              {rightTomorrow}
            </div>
            <div
              style={{
                fontSize: 52,
                fontWeight: 900,
                color: '#16A34A',
                marginTop: 14,
                textShadow: '0 2px 10px rgba(22, 163, 74, 0.25)',
              }}
            >
              {rightFuture}
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ============================================================================
// 6. FULL-SCREEN PHONE APP / NOTIFICATION SLIDE (Fix 4: Centered Lockscreen Chassis)
// ============================================================================
export const FullScreenPhoneSlide: React.FC<{
  title?: string;
  depositText?: string;
  subText?: string;
  iconBg?: string;
  iconSymbol?: string;
}> = ({
  title = 'DOUBLE TOMORROW • NOW',
  depositText = '+ €1.00 deposited',
  subText = 'Your account doubles every day at 9:00 AM',
  iconBg = '#EC4899',
  iconSymbol = '×2',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slideIn = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#090B12',
        background: 'radial-gradient(circle at 50% 50%, #17182E 0%, #06080E 100%)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      {/* Centered Smartphone Chassis */}
      <div
        style={{
          width: 720,
          height: 1280,
          borderRadius: 64,
          border: '14px solid #334155',
          background: 'linear-gradient(180deg, #1E1B4B 0%, #0F172A 100%)',
          boxShadow: '0 30px 100px rgba(0,0,0,0.85), 0 0 50px rgba(99, 102, 241, 0.25)',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '24px 36px',
          overflow: 'hidden',
        }}
      >
        {/* Dynamic Island / Speaker Notch */}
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
            marginBottom: 44,
          }}
        >
          <div style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: '#1E293B' }} />
          <div style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: '#0284C7', opacity: 0.8 }} />
        </div>

        {/* Lockscreen Date & Clock */}
        <div style={{ color: '#94A3B8', fontSize: 24, fontWeight: 700, letterSpacing: 1 }}>
          Friday, November 14
        </div>
        <div
          style={{
            color: '#FFFFFF',
            fontSize: 112,
            fontWeight: 900,
            letterSpacing: -2,
            marginTop: 4,
          }}
        >
          09:00
        </div>

        {/* Spring Notification Pop Banner */}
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
          {/* App Icon */}
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: 22,
              backgroundColor: iconBg,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              color: '#FFFFFF',
              fontSize: 38,
              fontWeight: 900,
              boxShadow: `0 8px 24px ${iconBg}60`,
              flexShrink: 0,
            }}
          >
            {iconSymbol}
          </div>

          {/* Notification Text */}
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
              {title}
            </div>
            <div
              style={{
                color: '#0F172A',
                fontSize: 40,
                fontWeight: 900,
                marginTop: 4,
              }}
            >
              {depositText}
            </div>
            {subText && (
              <div style={{ color: '#475569', fontSize: 18, fontWeight: 600, marginTop: 4 }}>
                {subText}
              </div>
            )}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ============================================================================
// 7. FULL-SCREEN HIGH-CONTRAST BINARY CHOICE SLIDE (Ending A/B Poll)
// ============================================================================
export const FullScreenChoiceSlide: React.FC<{
  question?: string;
  optATitle: string;
  optASub: string;
  optBTitle: string;
  optBSub: string;
  ctaText?: string;
}> = ({
  question = 'WHAT WOULD YOU DO?',
  optATitle = 'A: GIVE €800 TONIGHT',
  optASub = 'Save your best friend, but reset streak to €1 tomorrow',
  optBTitle = 'B: LIE & WAIT 7 DAYS',
  optBSub = 'Compound to €65,000 and buy him a whole new car',
  ctaText = 'COMMENT "A" OR "B" • MAJORITY DECIDES EPISODE 2',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const popA = spring({ frame: frame - 6, fps, config: { damping: 13, stiffness: 180 } });
  const popB = spring({ frame: frame - 20, fps, config: { damping: 13, stiffness: 180 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070A12',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 48,
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <div style={{ width: '100%', maxWidth: 940 }}>
        {/* Header Warning */}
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
            marginBottom: 48,
          }}
        >
          {question}
        </div>

        {/* Option A (Red) */}
        <div
          style={{
            backgroundColor: '#DC2626',
            borderRadius: 28,
            padding: '36px 40px',
            color: '#FFFFFF',
            marginBottom: 28,
            boxShadow: '0 16px 40px rgba(220, 38, 38, 0.4)',
            transform: `scale(${Math.max(0, popA)})`,
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 900 }}>{optATitle}</div>
          <div style={{ fontSize: 24, fontWeight: 600, opacity: 0.9, marginTop: 8 }}>
            {optASub}
          </div>
        </div>

        {/* Option B (Blue) */}
        <div
          style={{
            backgroundColor: '#2563EB',
            borderRadius: 28,
            padding: '36px 40px',
            color: '#FFFFFF',
            marginBottom: 48,
            boxShadow: '0 16px 40px rgba(37, 99, 235, 0.4)',
            transform: `scale(${Math.max(0, popB)})`,
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 900 }}>{optBTitle}</div>
          <div style={{ fontSize: 24, fontWeight: 600, opacity: 0.9, marginTop: 8 }}>
            {optBSub}
          </div>
        </div>

        {/* Call to Action Bar */}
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
    </AbsoluteFill>
  );
};
