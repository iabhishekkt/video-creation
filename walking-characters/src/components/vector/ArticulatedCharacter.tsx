import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type CharacterEmotion = 'neutral' | 'smug' | 'shocked' | 'angry' | 'crying' | 'happy';
export type CharacterPreset = 'alex' | 'sam' | 'mia';

interface ArticulatedCharacterProps {
  preset: CharacterPreset;
  emotion?: CharacterEmotion;
  isSpeaking?: boolean;
  scale?: number;
  flipX?: boolean;
  lookTarget?: { x: number; y: number }; // Relative pupil look direction (-1 to 1)
  handTapping?: boolean;
}

export const ArticulatedCharacter: React.FC<ArticulatedCharacterProps> = ({
  preset,
  emotion = 'neutral',
  isSpeaking = false,
  scale = 1.0,
  flipX = false,
  lookTarget = { x: 0, y: 0 },
  handTapping = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 1. Organic Chest Breathing (Expands Torso Independently)
  const breathCycle = (frame / fps) * Math.PI * 1.8;
  const chestScaleY = 1.0 + Math.sin(breathCycle) * 0.022;
  const chestScaleX = 1.0 - Math.sin(breathCycle) * 0.012;
  const torsoBob = Math.sin(breathCycle) * 3.5;

  // 2. Decoupled Head Motion (Tilt & Speak Bob)
  const speakBounce = isSpeaking ? Math.abs(Math.sin(frame * 0.52)) * 8 : 0;
  const headBob = torsoBob * 0.8 + speakBounce;
  const headTilt = isSpeaking 
    ? Math.sin(frame * 0.28) * 3.5 
    : (emotion === 'shocked' ? -4 : emotion === 'crying' ? 5 : 0);

  // 3. Natural Eye Blink Cycle (3-frame arc every 85 frames)
  const blinkCycle = frame % 85;
  const isBlinking = blinkCycle > 81 && blinkCycle <= 84;

  // 4. Smooth Mouth Visemes (Closed, Half, Wide, Trembling)
  let mouthHeight = 4;
  let mouthWidth = 32;
  let mouthRadius = 4;
  if (isSpeaking) {
    const mouthPhase = Math.sin(frame * 0.85);
    mouthHeight = mouthPhase > 0.3 ? 20 : mouthPhase > -0.3 ? 12 : 5;
    mouthWidth = mouthPhase > 0.3 ? 36 : 28;
    mouthRadius = 12;
  } else if (emotion === 'shocked') {
    mouthHeight = 24;
    mouthWidth = 24;
    mouthRadius = 12;
  } else if (emotion === 'crying') {
    mouthHeight = 8;
    mouthWidth = 34;
    mouthRadius = 2; // Trembling frown
  } else if (emotion === 'happy' || emotion === 'smug') {
    mouthHeight = 14;
    mouthWidth = 38;
    mouthRadius = 8;
  }

  // 5. Crying Tears with Gravity Acceleration and Specular Reflection
  const tearProgress = (frame * 3.8) % 65;
  const tearOpacity = tearProgress < 10 ? tearProgress / 10 : tearProgress > 50 ? (65 - tearProgress) / 15 : 1.0;

  // 6. Hand Tapping & Tremble
  const handTremble = emotion === 'shocked' || emotion === 'crying' ? Math.sin(frame * 1.4) * 2.5 : 0;
  const tapRecoil = handTapping ? Math.sin(frame * 1.8) * 14 : 0;

  // Palette configs per character
  const config = {
    alex: {
      skin: '#EAE6DF',
      skinShadow: '#D4CBBF',
      hoodie: '#1E293B',
      hoodieHighlight: '#334155',
      hoodieShadow: '#0F172A',
      hoodieDrawstring: '#94A3B8',
      hair: '#0F172A',
      hasCap: true,
      hasPonytail: false,
      earrings: false,
      pupilColor: '#0F172A',
    },
    sam: {
      skin: '#FDF0D5',
      skinShadow: '#ECC8AF',
      hoodie: '#831843',
      hoodieHighlight: '#9D174D',
      hoodieShadow: '#4C0519',
      hoodieDrawstring: '#FBCFE8',
      hair: '#78350F',
      hasCap: false,
      hasPonytail: false,
      earrings: false,
      pupilColor: '#451A03',
    },
    mia: {
      skin: '#FEF3C7',
      skinShadow: '#FDE68A',
      hoodie: '#BE185D',
      hoodieHighlight: '#DB2777',
      hoodieShadow: '#831843',
      hoodieDrawstring: '#FDF2F8',
      hair: '#1E1B4B',
      hasCap: false,
      hasPonytail: true,
      earrings: true,
      pupilColor: '#1E1B4B',
    },
  }[preset];

  // Dynamic pupil offset based on lookTarget
  const pupilOffsetX = lookTarget.x * 6;
  const pupilOffsetY = lookTarget.y * 5;

  return (
    <div
      style={{
        position: 'relative',
        width: '420px',
        height: '620px',
        transform: `scale(${scale}) scaleX(${flipX ? -1 : 1})`,
        transformOrigin: 'bottom center',
        filter: 'drop-shadow(0 20px 35px rgba(0, 0, 0, 0.75))',
      }}
    >
      <svg
        viewBox="0 0 420 620"
        style={{ width: '100%', height: '100%', overflow: 'visible' }}
      >
        <defs>
          {/* Gradients for volume and lighting */}
          <linearGradient id={`${preset}-torsoGrad`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={config.hoodieHighlight} />
            <stop offset="35%" stopColor={config.hoodie} />
            <stop offset="100%" stopColor={config.hoodieShadow} />
          </linearGradient>
          <radialGradient id={`${preset}-headGrad`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor={config.skin} />
            <stop offset="85%" stopColor={config.skin} />
            <stop offset="100%" stopColor={config.skinShadow} />
          </radialGradient>
          <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* ============================================================== */}
        {/* LAYER 1: TORSO & SHOULDERS (Independent Breathing Expansion)  */}
        {/* ============================================================== */}
        <g
          transform={`translate(210, 480) scale(${chestScaleX}, ${chestScaleY}) translate(-210, -480) translate(0, ${torsoBob})`}
        >
          {/* Main Hoodie Body */}
          <path
            d="M 120 400 C 130 350, 160 330, 210 330 C 260 330, 290 350, 300 400 L 325 590 C 325 615, 305 620, 280 620 L 140 620 C 115 620, 95 615, 95 590 Z"
            fill={`url(#${preset}-torsoGrad)`}
            stroke="#0A0C10"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Hoodie Kangaroo Pocket */}
          <path
            d="M 145 490 L 275 490 L 265 570 L 155 570 Z"
            fill={config.hoodieShadow}
            stroke="#0A0C10"
            strokeWidth="4"
            opacity="0.85"
          />

          {/* Hoodie Drawstrings with Physics Sway */}
          <path
            d={`M 195 345 Q ${193 + Math.sin(frame * 0.1) * 3} 410, ${195 + Math.sin(frame * 0.12) * 5} 440`}
            stroke={config.hoodieDrawstring}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={195 + Math.sin(frame * 0.12) * 5} cy="442" r="4.5" fill="#E2E8F0" />

          <path
            d={`M 225 345 Q ${227 - Math.sin(frame * 0.1) * 3} 410, ${225 - Math.sin(frame * 0.12) * 5} 440`}
            stroke={config.hoodieDrawstring}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={225 - Math.sin(frame * 0.12) * 5} cy="442" r="4.5" fill="#E2E8F0" />
        </g>

        {/* ============================================================== */}
        {/* LAYER 2: HEAD & EXPRESSIVE FACE (Decoupled Tilt & Bob)         */}
        {/* ============================================================== */}
        <g
          transform={`translate(210, 240) rotate(${headTilt}) translate(-210, -240) translate(0, ${headBob})`}
        >
          {/* Hair back layer (Ponytail for Mia) */}
          {config.hasPonytail && (
            <g>
              <path
                d="M 270 200 C 340 180, 360 250, 350 310 C 330 330, 290 280, 275 240 Z"
                fill={config.hair}
                stroke="#0A0C10"
                strokeWidth="5"
              />
              <circle cx="280" cy="220" r="8" fill="#EC4899" />
            </g>
          )}

          {/* Neck with Shadow */}
          <path
            d="M 190 300 L 190 350 L 230 350 L 230 300 Z"
            fill={config.skinShadow}
            stroke="#0A0C10"
            strokeWidth="4"
          />

          {/* Iconic Bean-Head Shape with Saturated Volume */}
          <ellipse
            cx="210"
            cy="225"
            rx="88"
            ry="98"
            fill={`url(#${preset}-headGrad)`}
            stroke="#0A0C10"
            strokeWidth="6"
          />

          {/* Ears with Inner Depth */}
          <g>
            <ellipse cx="118" cy="228" rx="14" ry="18" fill={config.skin} stroke="#0A0C10" strokeWidth="4.5" />
            <path d="M 122 222 C 117 226, 117 232, 122 236" stroke={config.skinShadow} strokeWidth="3" fill="none" strokeLinecap="round" />
            {config.earrings && (
              <circle cx="116" cy="242" r="4" fill="#F59E0B" stroke="#0A0C10" strokeWidth="2" />
            )}

            <ellipse cx="302" cy="228" rx="14" ry="18" fill={config.skin} stroke="#0A0C10" strokeWidth="4.5" />
            <path d="M 298 222 C 303 226, 303 232, 298 236" stroke={config.skinShadow} strokeWidth="3" fill="none" strokeLinecap="round" />
            {config.earrings && (
              <circle cx="304" cy="242" r="4" fill="#F59E0B" stroke="#0A0C10" strokeWidth="2" />
            )}
          </g>

          {/* Alex's Backwards Cap with 3D Seams */}
          {config.hasCap && (
            <g>
              {/* Cap backward visor */}
              <path
                d="M 260 160 C 315 155, 335 185, 300 200 C 265 205, 250 180, 260 160 Z"
                fill="#0F172A"
                stroke="#0A0C10"
                strokeWidth="5"
              />
              {/* Cap dome */}
              <path
                d="M 128 190 C 130 130, 160 115, 210 115 C 260 115, 290 130, 292 190 Z"
                fill="#1E293B"
                stroke="#0A0C10"
                strokeWidth="5"
              />
              {/* Cap center button */}
              <ellipse cx="210" cy="116" rx="7" ry="4" fill="#38BDF8" stroke="#0A0C10" strokeWidth="2.5" />
              {/* Cap stitch seam */}
              <path d="M 210 118 L 210 188" stroke="#334155" strokeWidth="3" strokeDasharray="3,3" />
            </g>
          )}

          {/* Mia's Front Bangs Hair */}
          {config.hasPonytail && (
            <path
              d="M 132 190 C 145 130, 210 125, 288 190 C 270 170, 240 160, 210 165 C 180 160, 150 170, 132 190 Z"
              fill={config.hair}
              stroke="#0A0C10"
              strokeWidth="5"
            />
          )}

          {/* Sam's Curly Hair */}
          {preset === 'sam' && (
            <g fill={config.hair} stroke="#0A0C10" strokeWidth="4.5">
              <circle cx="150" cy="140" r="24" />
              <circle cx="180" cy="125" r="26" />
              <circle cx="215" cy="122" r="28" />
              <circle cx="250" cy="130" r="26" />
              <circle cx="275" cy="145" r="22" />
            </g>
          )}

          {/* Eyebrows (Dynamic Angle & Tremble) */}
          <g stroke="#0A0C10" strokeWidth="5.5" strokeLinecap="round" fill="none">
            {emotion === 'angry' ? (
              <>
                <path d="M 160 185 L 195 198" />
                <path d="M 260 185 L 225 198" />
              </>
            ) : emotion === 'shocked' ? (
              <>
                <path d="M 160 175 Q 178 165, 195 178" />
                <path d="M 225 178 Q 242 165, 260 175" />
              </>
            ) : emotion === 'crying' ? (
              <>
                <path d={`M 160 188 Q 178 198, 195 186`} />
                <path d={`M 225 186 Q 242 198, 260 188`} />
              </>
            ) : (
              <>
                <path d="M 162 186 Q 178 180, 194 186" />
                <path d="M 226 186 Q 242 180, 258 186" />
              </>
            )}
          </g>

          {/* EYES & DYNAMIC PUPILS (Tracking Target) */}
          {isBlinking ? (
            // Blinking Eyelid Arc
            <g stroke="#0A0C10" strokeWidth="5.5" strokeLinecap="round" fill="none">
              <path d="M 165 215 Q 180 224, 195 215" />
              <path d="M 225 215 Q 240 224, 255 215" />
            </g>
          ) : (
            // Open Expressive Eyes
            <g>
              {/* Left Eye White */}
              <ellipse cx="180" cy="214" rx="16" ry={emotion === 'shocked' ? 20 : 16} fill="#FFFFFF" stroke="#0A0C10" strokeWidth="4.5" />
              {/* Left Pupil + Specular Sparkle */}
              <circle cx={180 + pupilOffsetX} cy={214 + pupilOffsetY} r={emotion === 'shocked' ? 7 : 9} fill={config.pupilColor} />
              <circle cx={180 + pupilOffsetX + 3} cy={214 + pupilOffsetY - 3} r="3" fill="#FFFFFF" />

              {/* Right Eye White */}
              <ellipse cx="240" cy="214" rx="16" ry={emotion === 'shocked' ? 20 : 16} fill="#FFFFFF" stroke="#0A0C10" strokeWidth="4.5" />
              {/* Right Pupil + Specular Sparkle */}
              <circle cx={240 + pupilOffsetX} cy={214 + pupilOffsetY} r={emotion === 'shocked' ? 7 : 9} fill={config.pupilColor} />
              <circle cx={240 + pupilOffsetX + 3} cy={214 + pupilOffsetY - 3} r="3" fill="#FFFFFF" />
            </g>
          )}

          {/* Cheeks: Soft Blushing */}
          {(emotion === 'crying' || emotion === 'happy') && (
            <g fill="#F43F5E" opacity="0.38">
              <ellipse cx="158" cy="235" rx="14" ry="8" />
              <ellipse cx="262" cy="235" rx="14" ry="8" />
            </g>
          )}

          {/* STREAMING TEARS FOR CRYING (With Gravity & Droplets) */}
          {emotion === 'crying' && (
            <g>
              {/* Left Tear stream */}
              <path
                d={`M 178 228 Q 174 ${235 + tearProgress * 0.5}, ${176 + Math.sin(frame * 0.2) * 2} ${240 + tearProgress}`}
                stroke="#38BDF8"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                opacity={tearOpacity}
              />
              <circle cx={176 + Math.sin(frame * 0.2) * 2} cy={240 + tearProgress} r="4.5" fill="#38BDF8" opacity={tearOpacity} />
              <circle cx={177} cy={238 + tearProgress} r="1.5" fill="#FFFFFF" opacity={tearOpacity} />

              {/* Right Tear stream */}
              <path
                d={`M 242 228 Q 246 ${235 + tearProgress * 0.5}, ${244 - Math.sin(frame * 0.2) * 2} ${240 + tearProgress}`}
                stroke="#38BDF8"
                strokeWidth="5"
                strokeLinecap="round"
                fill="none"
                opacity={tearOpacity}
              />
              <circle cx={244 - Math.sin(frame * 0.2) * 2} cy={240 + tearProgress} r="4.5" fill="#38BDF8" opacity={tearOpacity} />
              <circle cx={245} cy={238 + tearProgress} r="1.5" fill="#FFFFFF" opacity={tearOpacity} />
            </g>
          )}

          {/* Nose */}
          <path d="M 210 224 L 206 235 L 214 235" stroke="#0A0C10" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />

          {/* DYNAMIC MOUTH VISEME */}
          <g>
            <rect
              x={210 - mouthWidth / 2}
              y={260 - mouthHeight / 2}
              width={mouthWidth}
              height={mouthHeight}
              rx={mouthRadius}
              fill={isSpeaking || emotion === 'shocked' ? '#881337' : '#0A0C10'}
              stroke="#0A0C10"
              strokeWidth="4"
            />
            {/* Inner Teeth highlight when open */}
            {(isSpeaking || emotion === 'shocked') && mouthHeight > 10 && (
              <path
                d={`M ${210 - mouthWidth / 2 + 5} ${260 - mouthHeight / 2 + 2} L ${210 + mouthWidth / 2 - 5} ${260 - mouthHeight / 2 + 2}`}
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            )}
          </g>
        </g>

        {/* ============================================================== */}
        {/* LAYER 3: HANDS & GESTURES (Phone Hold & Tap Action)            */}
        {/* ============================================================== */}
        {preset === 'alex' && (
          <g transform={`translate(${handTremble}, ${tapRecoil})`}>
            {/* Left Holding Hand (Thumb over phone edge) */}
            <g transform="translate(110, 430)">
              <ellipse cx="20" cy="20" rx="16" ry="14" fill={config.skin} stroke="#0A0C10" strokeWidth="4.5" />
              <rect x="12" y="8" width="16" height="24" rx="8" fill={config.skin} stroke="#0A0C10" strokeWidth="4" />
            </g>

            {/* Right Tapping Hand (Index Finger extended) */}
            <g transform="translate(260, 420)">
              <ellipse cx="20" cy="25" rx="18" ry="16" fill={config.skin} stroke="#0A0C10" strokeWidth="4.5" />
              {/* Extended Index Finger pointing towards phone */}
              <path
                d="M 12 20 L -18 20 C -24 20, -24 10, -18 10 L 14 10 Z"
                fill={config.skin}
                stroke="#0A0C10"
                strokeWidth="4"
              />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};
