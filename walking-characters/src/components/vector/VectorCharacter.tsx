import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type CharacterEmotion = 'neutral' | 'smug' | 'shocked' | 'angry' | 'crying' | 'happy';
export type CharacterPreset = 'alex' | 'sam' | 'mia';

interface VectorCharacterProps {
  preset: CharacterPreset;
  emotion?: CharacterEmotion;
  isSpeaking?: boolean;
  scale?: number;
  flipX?: boolean;
}

export const VectorCharacter: React.FC<VectorCharacterProps> = ({
  preset,
  emotion = 'neutral',
  isSpeaking = false,
  scale = 1.0,
  flipX = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Breathing / idle body bobbing
  const breathe = Math.sin((frame / fps) * Math.PI * 1.5) * 5;
  
  // Head speaking bob & slight tilt
  const speakBounce = isSpeaking ? Math.abs(Math.sin(frame * 0.45)) * 7 : 0;
  const headTilt = isSpeaking ? Math.sin(frame * 0.25) * 2 : 0;
  
  // Natural eye blink: blinks for 3 frames every 90 frames (~3 sec)
  const blinkCycle = frame % 90;
  const isBlinking = blinkCycle > 86 && blinkCycle <= 89;

  // Mouth animation when speaking
  const mouthOpen = isSpeaking ? (Math.sin(frame * 0.75) > 0 ? 14 : 5) : 0;

  // Tear drop sliding down for crying emotion
  const tearY = (frame * 3.5) % 55;

  // Colors per character
  const config = {
    alex: {
      skin: '#EAE6DF',
      skinShadow: '#D8D1C7',
      hoodie: '#23272F',
      hoodieShadow: '#16181D',
      hoodieDrawstring: '#94A3B8',
      hair: '#1E293B',
      hasCap: true,
      hasPonytail: false,
      earrings: false,
    },
    sam: {
      skin: '#FDF0D5',
      skinShadow: '#ECC8AF',
      hoodie: '#831843',
      hoodieShadow: '#4C0519',
      hoodieDrawstring: '#FBCFE8',
      hair: '#662E1C',
      hasCap: false,
      hasPonytail: false,
      earrings: false,
    },
    mia: {
      skin: '#FEF3C7',
      skinShadow: '#FDE68A',
      hoodie: '#9D174D',
      hoodieShadow: '#700B33',
      hoodieDrawstring: '#FDF2F8',
      hair: '#1E1B4B',
      hasCap: false,
      hasPonytail: true,
      earrings: true,
    },
  }[preset];

  return (
    <div
      style={{
        width: 480 * scale,
        height: 680 * scale,
        position: 'relative',
        transform: `scaleX(${flipX ? -1 : 1}) translateY(${breathe - speakBounce}px) rotate(${headTilt}deg)`,
        transformOrigin: 'bottom center',
      }}
    >
      <svg
        viewBox="0 0 480 680"
        width="100%"
        height="100%"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <filter id={`charShadow_${preset}`} x="-20%" y="-10%" width="140%" height="130%">
            <feDropShadow dx="0" dy="16" stdDeviation="14" floodColor="#000000" floodOpacity="0.55" />
          </filter>
          <linearGradient id={`hoodieGrad_${preset}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={config.hoodie} />
            <stop offset="100%" stopColor={config.hoodieShadow} />
          </linearGradient>
          <linearGradient id={`skinGrad_${preset}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={config.skin} />
            <stop offset="100%" stopColor={config.skinShadow} />
          </linearGradient>
        </defs>

        {/* 1. Ponytail (Behind head if Mia) */}
        {config.hasPonytail && (
          <g transform="translate(350, 220) rotate(-15)">
            <path
              d="M 0 0 C 50 -40 110 15 95 85 C 80 135 25 155 -10 135 C 15 100 25 55 0 0 Z"
              fill={config.hair}
              stroke="#111827"
              strokeWidth="6"
            />
          </g>
        )}

        {/* 2. Hoodie Body & Shoulders */}
        <g id="body" filter={`url(#charShadow_${preset})`}>
          {/* Main torso / wide shoulders */}
          <path
            d="M 60 680 C 60 480 105 375 240 375 C 375 375 420 480 420 680 Z"
            fill={`url(#hoodieGrad_${preset})`}
            stroke="#111827"
            strokeWidth="8"
            strokeLinejoin="round"
          />

          {/* Folded Hood Collar / Neck Wrap */}
          <ellipse
            cx="240"
            cy="390"
            rx="145"
            ry="55"
            fill={config.hoodieShadow}
            stroke="#111827"
            strokeWidth="7"
          />

          {/* Inner hood shadow crescent */}
          <path
            d="M 125 390 Q 240 435 355 390 Q 240 410 125 390 Z"
            fill="#0F1117"
            opacity="0.35"
          />

          {/* Hoodie twin drawstrings */}
          <path
            d="M 190 405 C 190 485 180 545 175 580"
            stroke={config.hoodieDrawstring}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="175" cy="582" r="5" fill={config.hoodieDrawstring} stroke="#111827" strokeWidth="2" />

          <path
            d="M 290 405 C 290 485 300 545 305 580"
            stroke={config.hoodieDrawstring}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="305" cy="582" r="5" fill={config.hoodieDrawstring} stroke="#111827" strokeWidth="2" />
        </g>

        {/* 3. Ears on sides of head */}
        <g id="ears">
          <ellipse cx="98" cy="285" rx="14" ry="20" fill={config.skin} stroke="#111827" strokeWidth="6" />
          <ellipse cx="382" cy="285" rx="14" ry="20" fill={config.skin} stroke="#111827" strokeWidth="6" />
          {config.earrings && (
            <circle cx="98" cy="298" r="10" fill="none" stroke="#EAB308" strokeWidth="4" />
          )}
        </g>

        {/* 4. The Bean / Egg Head */}
        <g id="head">
          {/* Head base shape - authentic bean contour with rounded jaw */}
          <path
            d="M 240 105 C 360 105 385 195 385 285 C 385 375 330 405 240 405 C 150 405 95 375 95 285 C 95 195 120 105 240 105 Z"
            fill={`url(#skinGrad_${preset})`}
            stroke="#111827"
            strokeWidth="8"
            strokeLinejoin="round"
          />

          {/* Hair / Headwear */}
          {config.hasCap ? (
            /* Backwards / Sideways Baseball Cap for Alex */
            <g id="cap">
              {/* Cap crown */}
              <path
                d="M 102 245 C 88 135 165 95 240 95 C 325 95 382 145 378 245 C 340 215 150 215 102 245 Z"
                fill="#1E293B"
                stroke="#111827"
                strokeWidth="8"
              />
              {/* Cap panel seam */}
              <path d="M 240 95 Q 240 160 238 218" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
              {/* Cap Visor / Brim sticking out horizontally */}
              <path
                d="M 360 200 C 435 200 455 235 415 255 C 375 255 350 225 360 200 Z"
                fill="#0F172A"
                stroke="#111827"
                strokeWidth="7"
              />
              {/* Cap Top Button */}
              <ellipse cx="240" cy="94" rx="12" ry="7" fill="#0F172A" stroke="#111827" strokeWidth="4" />
            </g>
          ) : preset === 'sam' ? (
            /* Spiky boy hair for Sam */
            <g id="spikyHair">
              <path
                d="M 102 240 C 85 150 145 95 240 85 C 335 95 390 160 378 240 
                   L 350 205 L 330 230 L 295 195 L 260 225 L 225 190 L 190 220 L 155 200 L 130 235 Z"
                fill={config.hair}
                stroke="#111827"
                strokeWidth="7"
                strokeLinejoin="round"
              />
            </g>
          ) : (
            /* Styled bangs & hairline for Mia */
            <g id="miaHair">
              <path
                d="M 98 245 C 92 130 165 85 240 85 C 315 85 388 130 382 245 
                   C 350 180 300 195 265 180 C 220 205 175 180 120 225 Z"
                fill={config.hair}
                stroke="#111827"
                strokeWidth="7"
                strokeLinejoin="round"
              />
            </g>
          )}

          {/* 5. Facial Features (Expressions) */}
          <g id="face" transform={`translate(0, ${speakBounce * 0.25})`}>
            {/* EYEBROWS */}
            {emotion === 'angry' ? (
              // Furrowed sharp angry eyebrows (\ /)
              <g stroke="#111827" strokeWidth="7" strokeLinecap="round">
                <path d="M 170 220 L 220 242" />
                <path d="M 310 220 L 260 242" />
              </g>
            ) : emotion === 'shocked' ? (
              // High curved shocked eyebrows
              <g stroke="#111827" strokeWidth="6" strokeLinecap="round" fill="none">
                <path d="M 170 205 Q 195 188 220 205" />
                <path d="M 260 205 Q 285 188 310 205" />
              </g>
            ) : emotion === 'crying' ? (
              // Sad tilted upward center eyebrows (/ \)
              <g stroke="#111827" strokeWidth="6" strokeLinecap="round" fill="none">
                <path d="M 170 225 Q 195 208 220 215" />
                <path d="M 310 225 Q 285 208 260 215" />
              </g>
            ) : (
              // Neutral / calm eyebrows
              <g stroke="#111827" strokeWidth="6" strokeLinecap="round" fill="none">
                <path d="M 175 220 Q 195 214 218 220" />
                <path d="M 262 220 Q 285 214 305 220" />
              </g>
            )}

            {/* EYES */}
            {isBlinking ? (
              // Flat line blink eyelids
              <g stroke="#111827" strokeWidth="6" strokeLinecap="round">
                <line x1="180" y1="255" x2="215" y2="255" />
                <line x1="265" y1="255" x2="300" y2="255" />
              </g>
            ) : emotion === 'shocked' ? (
              // Wide oval shocked eyes with specular dot
              <g>
                <ellipse cx="198" cy="255" rx="20" ry="25" fill="#111827" />
                <circle cx="204" cy="248" r="7" fill="#FFFFFF" />
                <ellipse cx="282" cy="255" rx="20" ry="25" fill="#111827" />
                <circle cx="288" cy="248" r="7" fill="#FFFFFF" />
              </g>
            ) : (
              // Classic bean-head oval eyes with clean highlight
              <g>
                <ellipse cx="198" cy="255" rx="15" ry="19" fill="#111827" />
                <circle cx="203" cy="249" r="5" fill="#FFFFFF" />
                <ellipse cx="282" cy="255" rx="15" ry="19" fill="#111827" />
                <circle cx="287" cy="249" r="5" fill="#FFFFFF" />
              </g>
            )}

            {/* Crying Tears & Blush */}
            {emotion === 'crying' && (
              <g id="tears">
                {/* Cheerful pink blush circles */}
                <ellipse cx="165" cy="285" rx="18" ry="10" fill="#FB7185" opacity="0.7" />
                <ellipse cx="315" cy="285" rx="18" ry="10" fill="#FB7185" opacity="0.7" />
                {/* Streaming tears with specular shine */}
                <path
                  d={`M 198 ${270 + tearY} C 185 ${290 + tearY} 185 ${310 + tearY} 198 ${315 + tearY} C 210 ${310 + tearY} 210 ${290 + tearY} 198 ${270 + tearY}`}
                  fill="#38BDF8"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                />
                <circle cx="195" cy={285 + tearY} r="3" fill="#FFFFFF" opacity="0.8" />

                <path
                  d={`M 282 ${275 + tearY} C 270 ${295 + tearY} 270 ${315 + tearY} 282 ${320 + tearY} C 295 ${315 + tearY} 295 ${295 + tearY} 282 ${275 + tearY}`}
                  fill="#38BDF8"
                  stroke="#0284C7"
                  strokeWidth="2.5"
                />
                <circle cx="279" cy={290 + tearY} r="3" fill="#FFFFFF" opacity="0.8" />
              </g>
            )}

            {/* MOUTH */}
            {emotion === 'shocked' ? (
              // Wide open 'O' shaped mouth
              <ellipse
                cx="240"
                cy={318 + mouthOpen * 0.3}
                rx="16"
                ry={20 + mouthOpen * 0.4}
                fill="#111827"
              />
            ) : emotion === 'crying' ? (
              // Trembling downturned wavy sad mouth
              <path
                d="M 218 330 Q 240 310 262 330"
                stroke="#111827"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />
            ) : emotion === 'smug' ? (
              // Asymmetric confident smirk mouth
              <path
                d="M 215 318 Q 240 322 268 306"
                stroke="#111827"
                strokeWidth="6"
                strokeLinecap="round"
                fill="none"
              />
            ) : emotion === 'happy' ? (
              // Big joyful open smile mouth
              <path
                d="M 215 315 Q 240 342 265 315 Z"
                fill="#E11D48"
                stroke="#111827"
                strokeWidth="5"
              />
            ) : isSpeaking ? (
              // Dynamic talking open mouth
              <ellipse
                cx="240"
                cy="318"
                rx={14 + mouthOpen * 0.3}
                ry={5 + mouthOpen}
                fill="#111827"
              />
            ) : (
              // Neutral straight calm line mouth
              <line x1="222" y1="318" x2="258" y2="318" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
            )}
          </g>
        </g>
      </svg>
    </div>
  );
};
