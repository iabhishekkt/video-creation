import React from 'react';
import { interpolate } from 'remotion';

export type JohnEmotion = 'neutral' | 'curious' | 'relieved' | 'shock' | 'torment';

export interface JohnRigProps {
  emotion?: JohnEmotion;
  eyeGaze?: { x: number; y: number }; // -1 to 1 (x: left/right, y: up/down)
  isBlinking?: boolean;
  mouthOpen?: number; // 0 (closed) to 1 (wide open speech)
  breathPhase?: number; // Sine phase for breathing cycle
  phoneGlowColor?: string; // e.g. '#38BDF8', '#10B981', '#EF4444'
  phoneGlowIntensity?: number; // 0 to 1
  scale?: number;
}

export const JohnRig: React.FC<JohnRigProps> = ({
  emotion = 'neutral',
  eyeGaze = { x: 0, y: 0.5 }, // Default: looking down at phone
  isBlinking = false,
  mouthOpen = 0,
  breathPhase = 0,
  phoneGlowColor = '#38BDF8',
  phoneGlowIntensity = 0.8,
  scale = 1.0,
}) => {
  // 1. Organic Breathing Physics (Torso & Head Follow-Through)
  const breathY = Math.sin(breathPhase) * 3;
  const breathScaleY = 1 + Math.sin(breathPhase) * 0.015;
  const headFollowY = Math.sin(breathPhase - 0.5) * 1.5;

  // 2. Emotion Specific Variables
  let browLeftY = 0;
  let browRightY = 0;
  let browAngleLeft = 0;
  let browAngleRight = 0;
  let pupilScale = 1.0;
  let showSweat = false;
  let blushOpacity = 0;

  switch (emotion) {
    case 'curious':
      browLeftY = -4;
      browRightY = -10; // Cocked eyebrow
      browAngleRight = -8;
      break;
    case 'relieved':
      browLeftY = -2;
      browRightY = -2;
      blushOpacity = 0.45;
      break;
    case 'shock':
      browLeftY = -14;
      browRightY = -14;
      browAngleLeft = 12;
      browAngleRight = -12;
      pupilScale = 0.7; // Constricted shocked pupils
      showSweat = true;
      break;
    case 'torment':
      browLeftY = 4;
      browRightY = 4;
      browAngleLeft = -15; // Heavily furrowed brows
      browAngleRight = 15;
      pupilScale = 0.85;
      showSweat = true;
      break;
    case 'neutral':
    default:
      browLeftY = 0;
      browRightY = 0;
      break;
  }

  // 3. Eye Gaze Clamping (Pupil offsets)
  const pupilOffsetX = eyeGaze.x * 9;
  const pupilOffsetY = eyeGaze.y * 7;

  // 4. Dynamic Mouth Geometry based on speech (mouthOpen: 0 to 1)
  const mouthHeight = interpolate(mouthOpen, [0, 1], [4, 28]);
  const mouthWidth = interpolate(mouthOpen, [0, 1], [24, 38]);
  const mouthCornerY = interpolate(mouthOpen, [0, 1], [0, 5]);

  return (
    <div
      style={{
        width: 540 * scale,
        height: 620 * scale,
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
        pointerEvents: 'none',
      }}
    >
      <svg
        viewBox="0 0 540 620"
        style={{
          width: '100%',
          height: '100%',
          overflow: 'visible',
          filter: 'drop-shadow(0 20px 35px rgba(0, 0, 0, 0.75))',
        }}
      >
        <defs>
          {/* Gradients for Dimensional Studio Shading */}
          <linearGradient id="johnSkinGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF1E6" />
            <stop offset="65%" stopColor="#FDE2D0" />
            <stop offset="100%" stopColor="#E8BF9E" />
          </linearGradient>

          <linearGradient id="johnNeckShadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BA8A6A" />
            <stop offset="100%" stopColor="#D9A884" />
          </linearGradient>

          <linearGradient id="johnHoodieGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="45%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          <linearGradient id="johnCapGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>

          {/* Dynamic Light Cone Projected from Smartphone Screen */}
          <radialGradient id="screenLightBeam" cx="50%" cy="100%" r="90%">
            <stop offset="0%" stopColor={phoneGlowColor} stopOpacity={0.45 * phoneGlowIntensity} />
            <stop offset="50%" stopColor={phoneGlowColor} stopOpacity={0.18 * phoneGlowIntensity} />
            <stop offset="100%" stopColor={phoneGlowColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ============================================================== */}
        {/* LAYER 1: TORSO & HOODIE (WITH BREATHING SQUASH & STRETCH)     */}
        {/* ============================================================== */}
        <g
          id="john-torso"
          transform={`translate(0, ${breathY}) scale(1, ${breathScaleY})`}
          style={{ transformOrigin: '270px 520px' }}
        >
          {/* Outer Shoulders & Body Silhouette */}
          <path
            d="M 120 620 L 120 460 C 120 405, 175 365, 235 360 L 305 360 C 365 365, 420 405, 420 460 L 420 620 Z"
            fill="url(#johnHoodieGrad)"
            stroke="#020617"
            strokeWidth="5"
          />

          {/* Hoodie Collar Overlap / Pockets */}
          <path
            d="M 195 380 Q 270 425 345 380 Q 315 440 270 445 Q 225 440 195 380 Z"
            fill="#090E17"
            stroke="#020617"
            strokeWidth="4"
          />

          {/* Drawstrings Hanging Down */}
          <path d="M 235 415 Q 232 465 228 505" stroke="#64748B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M 305 415 Q 308 465 312 505" stroke="#64748B" strokeWidth="4" strokeLinecap="round" fill="none" />

          {/* Neck with Drop Shadow */}
          <path
            d="M 235 330 L 235 380 Q 270 395 305 380 L 305 330 Z"
            fill="url(#johnNeckShadow)"
            stroke="#020617"
            strokeWidth="4"
          />
        </g>

        {/* ============================================================== */}
        {/* LAYER 2: HEAD RIG & FACIAL FEATURES                           */}
        {/* ============================================================== */}
        <g
          id="john-head"
          transform={`translate(0, ${headFollowY})`}
          style={{ transformOrigin: '270px 300px' }}
        >
          {/* Head Base with Anatomical Jaw Contour */}
          <path
            d="M 175 230 C 170 145, 370 145, 365 230 C 365 285, 340 330, 270 335 C 200 330, 175 285, 175 230 Z"
            fill="url(#johnSkinGrad)"
            stroke="#020617"
            strokeWidth="5"
          />

          {/* Ears with Inner Shadow */}
          <path d="M 170 230 C 158 215, 158 250, 172 258 Z" fill="#E8BF9E" stroke="#020617" strokeWidth="4" />
          <path d="M 370 230 C 382 215, 382 250, 368 258 Z" fill="#E8BF9E" stroke="#020617" strokeWidth="4" />

          {/* Backwards Cap (Structured Crown & Reverse Visor Arc) */}
          <path
            d="M 160 215 C 160 120, 380 120, 380 215 C 380 225, 365 230, 270 230 C 175 230, 160 225, 160 215 Z"
            fill="url(#johnCapGrad)"
            stroke="#020617"
            strokeWidth="5"
          />
          {/* Back Snapback Closure Notch */}
          <rect x="252" y="212" width="36" height="15" rx="6" fill="#090E17" stroke="#020617" strokeWidth="3" />
          <circle cx="262" cy="219" r="2.5" fill="#64748B" />
          <circle cx="270" cy="219" r="2.5" fill="#64748B" />
          <circle cx="278" cy="219" r="2.5" fill="#64748B" />

          {/* Hair Sideburns Peeking Out */}
          <path d="M 178 220 L 184 250 L 195 235 Z" fill="#1E293B" />
          <path d="M 362 220 L 356 250 L 345 235 Z" fill="#1E293B" />

          {/* Subtle Cheek Blush (Relief) */}
          {blushOpacity > 0 && (
            <>
              <ellipse cx="205" cy="275" rx="18" ry="9" fill="#F43F5E" opacity={blushOpacity} />
              <ellipse cx="335" cy="275" rx="18" ry="9" fill="#F43F5E" opacity={blushOpacity} />
            </>
          )}

          {/* Sweat Drops (Shock / Torment) */}
          {showSweat && (
            <g transform="translate(345, 195)">
              <path
                d="M 0 0 C 4 6, 8 10, 8 15 C 8 20, 3 24, -2 24 C -7 24, -12 20, -12 15 C -12 10, -5 6, 0 0 Z"
                fill="#38BDF8"
                opacity="0.9"
                stroke="#0284C7"
                strokeWidth="1.5"
              />
              <circle cx="-3" cy="18" r="2.5" fill="#FFFFFF" opacity="0.8" />
            </g>
          )}

          {/* Eyebrows (Dynamic Angles & Height) */}
          <g transform={`translate(210, ${218 + browLeftY}) rotate(${browAngleLeft})`}>
            <path d="M -24 0 Q 0 -6 24 2" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          </g>
          <g transform={`translate(330, ${218 + browRightY}) rotate(${browAngleRight})`}>
            <path d="M -24 2 Q 0 -6 24 0" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          </g>

          {/* ============================================================== */}
          {/* EYES RIG (WITH PROCEDURAL BLINK & GAZE TRACKING)              */}
          {/* ============================================================== */}
          {/* LEFT EYE */}
          <g transform="translate(212, 245)">
            {isBlinking ? (
              // Closed Blink Arc
              <path d="M -18 2 Q 0 8 18 2" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            ) : (
              // Open Stylized Eye
              <>
                <ellipse cx="0" cy="0" rx="20" ry="14" fill="#FFFFFF" stroke="#020617" strokeWidth="3.5" />
                {/* Iris & Pupil Gaze */}
                <g transform={`translate(${pupilOffsetX}, ${pupilOffsetY}) scale(${pupilScale})`}>
                  <circle cx="0" cy="0" r="9.5" fill="#0F172A" />
                  <circle cx="0" cy="0" r="4.5" fill="#020617" />
                  {/* Eye Catchlight / Specular Sparkle */}
                  <circle cx="-3.5" cy="-3.5" r="3" fill="#FFFFFF" />
                  <circle cx="3" cy="3" r="1.5" fill="#FFFFFF" opacity="0.7" />
                </g>
              </>
            )}
          </g>

          {/* RIGHT EYE */}
          <g transform="translate(328, 245)">
            {isBlinking ? (
              // Closed Blink Arc
              <path d="M -18 2 Q 0 8 18 2" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            ) : (
              // Open Stylized Eye
              <>
                <ellipse cx="0" cy="0" rx="20" ry="14" fill="#FFFFFF" stroke="#020617" strokeWidth="3.5" />
                {/* Iris & Pupil Gaze */}
                <g transform={`translate(${pupilOffsetX}, ${pupilOffsetY}) scale(${pupilScale})`}>
                  <circle cx="0" cy="0" r="9.5" fill="#0F172A" />
                  <circle cx="0" cy="0" r="4.5" fill="#020617" />
                  {/* Eye Catchlight / Specular Sparkle */}
                  <circle cx="-3.5" cy="-3.5" r="3" fill="#FFFFFF" />
                  <circle cx="3" cy="3" r="1.5" fill="#FFFFFF" opacity="0.7" />
                </g>
              </>
            )}
          </g>

          {/* Graphic Nose Notch */}
          <path d="M 270 256 L 265 272 L 273 273" stroke="#BA8A6A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

          {/* ============================================================== */}
          {/* MOUTH RIG (AUDIO SPEECH VISEME LIP SYNC)                       */}
          {/* ============================================================== */}
          <g transform="translate(270, 298)">
            {mouthOpen <= 0.08 ? (
              // Rest Closed Mouth Line
              <path
                d={
                  emotion === 'torment'
                    ? 'M -16 5 Q 0 -3 16 5' // Gritted frown
                    : emotion === 'relieved'
                    ? 'M -16 -2 Q 0 5 16 -2' // Subtle smile
                    : 'M -16 0 Q 0 2 16 0' // Neutral line
                }
                stroke="#0F172A"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              // Spoken Phoneme Cavity
              <g>
                <path
                  d={`M ${-mouthWidth / 2} 0 Q 0 ${-mouthCornerY} ${mouthWidth / 2} 0 Q 0 ${mouthHeight * 1.5} ${-mouthWidth / 2} 0 Z`}
                  fill="#450A0A"
                  stroke="#020617"
                  strokeWidth="3.5"
                />
                {/* Upper Teeth Highlight */}
                <path
                  d={`M ${-mouthWidth * 0.35} 0 Q 0 4 ${mouthWidth * 0.35} 0 Q 0 7 ${-mouthWidth * 0.35} 0 Z`}
                  fill="#FFFFFF"
                />
              </g>
            )}
          </g>
        </g>

        {/* ============================================================== */}
        {/* LAYER 3: HANDS HOLDING GLOWING SMARTPHONE                      */}
        {/* ============================================================== */}
        <g id="john-hands-phone" transform="translate(270, 480)">
          {/* Projected Screen Light Cone onto John */}
          <polygon
            points="-180 -180, 180 -180, 80 0, -80 0"
            fill="url(#screenLightBeam)"
            pointerEvents="none"
          />

          {/* Smartphone Body */}
          <rect
            x="-72"
            y="-40"
            width="144"
            height="180"
            rx="18"
            fill="#020617"
            stroke="#1E293B"
            strokeWidth="5"
          />

          {/* Glowing Screen Content */}
          <rect
            x="-64"
            y="-32"
            width="128"
            height="164"
            rx="12"
            fill="#090E17"
          />
          <rect
            x="-64"
            y="-32"
            width="128"
            height="164"
            rx="12"
            fill={phoneGlowColor}
            opacity={0.22 * phoneGlowIntensity}
          />

          {/* Articulated Left Fingers Wrapped Around Phone */}
          <g transform="translate(-76, 20)">
            <ellipse cx="6" cy="0" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
            <ellipse cx="6" cy="18" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
            <ellipse cx="6" cy="36" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
            <ellipse cx="6" cy="54" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
          </g>

          {/* Articulated Right Fingers Wrapped Around Phone */}
          <g transform="translate(76, 20)">
            <ellipse cx="-6" cy="0" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
            <ellipse cx="-6" cy="18" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
            <ellipse cx="-6" cy="36" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
            <ellipse cx="-6" cy="54" rx="10" ry="6" fill="#FDE2D0" stroke="#020617" strokeWidth="3" />
          </g>
        </g>
      </svg>
    </div>
  );
};
