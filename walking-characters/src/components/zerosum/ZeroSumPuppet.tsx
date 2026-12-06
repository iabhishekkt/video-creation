import React from 'react';

export type ZeroSumPose = 'curious' | 'relieved' | 'shock' | 'torment';

interface ZeroSumPuppetProps {
  pose: ZeroSumPose;
  scale?: number;
}

export const ZeroSumPuppet: React.FC<ZeroSumPuppetProps> = ({ pose, scale = 1.0 }) => {
  return (
    <div
      style={{
        transform: `scale(${scale})`,
        transformOrigin: 'bottom center',
        width: '500px',
        height: '620px',
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-end',
      }}
    >
      <svg
        width="500"
        height="620"
        viewBox="0 0 500 620"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <filter id="puppet-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="12" stdDeviation="16" floodColor="#000000" floodOpacity="0.65" />
          </filter>
        </defs>

        <g filter="url(#puppet-shadow)">
          {/* 1. TORSO & HOODIE */}
          <path
            d="M 115 490 C 115 410, 175 385, 250 385 C 325 385, 385 410, 385 490 L 395 620 L 105 620 Z"
            fill="#1E293B"
            stroke="#0F172A"
            strokeWidth="5"
            strokeLinejoin="round"
          />

          {/* Hoodie Pocket Kangaroo Pouch */}
          <path
            d="M 165 545 L 335 545 L 325 620 L 175 620 Z"
            fill="#0F172A"
            stroke="#090D16"
            strokeWidth="4"
          />

          {/* Hoodie Drawstrings */}
          <line x1="225" y1="400" x2="225" y2="480" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <line x1="275" y1="400" x2="275" y2="470" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />

          {/* 2. HEAD (Clean White Round Minimalist Cartoon Head) */}
          <circle
            cx="250"
            cy="285"
            r="125"
            fill="#F8FAFC"
            stroke="#0F172A"
            strokeWidth="5.5"
          />

          {/* 3. BACKWARDS BASEBALL CAP (Enclosing head perfectly) */}
          {/* Cap Dome */}
          <path
            d="M 122 255 C 122 135, 378 135, 378 255 Z"
            fill="#0F172A"
            stroke="#090D16"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          {/* Cap Turned-Back Brim */}
          <path
            d="M 118 252 C 95 256, 95 272, 125 275 L 375 275 C 405 272, 405 256, 382 252 Z"
            fill="#1E293B"
            stroke="#090D16"
            strokeWidth="4.5"
          />
          {/* Cap Seams */}
          <line x1="250" y1="140" x2="250" y2="255" stroke="#334155" strokeWidth="3" />
          <line x1="185" y1="165" x2="155" y2="255" stroke="#334155" strokeWidth="2.5" />
          <line x1="315" y1="165" x2="345" y2="255" stroke="#334155" strokeWidth="2.5" />
          {/* Top Button */}
          <circle cx="250" cy="140" r="7" fill="#0F172A" stroke="#334155" strokeWidth="2" />

          {/* 4. EYES, BROWS & EXPRESSIONS (PROPORTIONED IN LOWER FACE) */}
          {pose === 'curious' && (
            <g>
              {/* Eyebrows */}
              <path d="M 180 290 Q 205 278 225 292" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M 275 294 Q 295 296 320 292" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
              {/* Eyes */}
              <circle cx="205" cy="318" r="14" fill="#0F172A" />
              <circle cx="202" cy="315" r="4.5" fill="#FFFFFF" />
              <circle cx="295" cy="318" r="14" fill="#0F172A" />
              <circle cx="292" cy="315" r="4.5" fill="#FFFFFF" />
              {/* Mouth */}
              <path d="M 235 358 Q 250 366 265 358" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" fill="none" />
            </g>
          )}

          {pose === 'relieved' && (
            <g>
              {/* Eyebrows */}
              <path d="M 180 292 Q 205 284 225 292" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M 275 292 Q 295 284 320 292" stroke="#0F172A" strokeWidth="5.5" strokeLinecap="round" />
              {/* Happy closed arc eyes */}
              <path d="M 192 320 Q 205 304 218 320" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" fill="none" />
              <path d="M 282 320 Q 295 304 308 320" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" fill="none" />
              {/* Cheeks */}
              <ellipse cx="180" cy="336" rx="14" ry="7" fill="#F43F5E" fillOpacity="0.4" />
              <ellipse cx="320" cy="336" rx="14" ry="7" fill="#F43F5E" fillOpacity="0.4" />
              {/* Smile */}
              <path d="M 230 354 Q 250 380 270 354 Z" fill="#7F1D1D" stroke="#0F172A" strokeWidth="4.5" />
              <path d="M 235 356 Q 250 362 265 356" fill="#FFFFFF" />
            </g>
          )}

          {pose === 'shock' && (
            <g>
              {/* Slanted alarmed brows */}
              <path d="M 180 282 Q 205 296 225 300" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
              <path d="M 275 300 Q 295 296 320 282" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
              {/* Huge round white eyes with tiny terrified pupils */}
              <circle cx="205" cy="320" r="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4.5" />
              <circle cx="205" cy="320" r="7" fill="#0F172A" />
              <circle cx="295" cy="320" r="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4.5" />
              <circle cx="295" cy="320" r="7" fill="#0F172A" />
              {/* Sweat droplets */}
              <path d="M 155 295 C 145 295, 145 310, 155 317 C 165 310, 165 295, 155 295 Z" fill="#38BDF8" />
              <path d="M 345 290 C 338 290, 338 303, 345 309 C 352 303, 352 290, 345 290 Z" fill="#38BDF8" />
              {/* Dropped jaw open "O" mouth */}
              <ellipse cx="250" cy="370" rx="16" ry="22" fill="#0F172A" stroke="#0F172A" strokeWidth="4" />
            </g>
          )}

          {pose === 'torment' && (
            <g>
              {/* Agonized inner-up brows */}
              <path d="M 180 295 Q 205 282 225 286" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
              <path d="M 275 286 Q 295 282 320 295" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
              {/* Trembling gritted eyes */}
              <path d="M 190 320 L 220 320" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
              <path d="M 280 320 L 310 320" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
              {/* Gritted teeth mouth */}
              <rect x="225" y="356" width="50" height="22" rx="6" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4.5" />
              <line x1="237" y1="356" x2="237" y2="378" stroke="#0F172A" strokeWidth="2.5" />
              <line x1="250" y1="356" x2="250" y2="378" stroke="#0F172A" strokeWidth="2.5" />
              <line x1="263" y1="356" x2="263" y2="378" stroke="#0F172A" strokeWidth="2.5" />
            </g>
          )}

          {/* 5. FOREGROUND HANDS HOLDING PHONE */}
          <g transform="translate(250, 495)">
            {/* Phone Body */}
            <rect
              x="-60"
              y="-40"
              width="120"
              height="180"
              rx="16"
              fill="#020617"
              stroke="#475569"
              strokeWidth="4"
            />
            {/* Glowing Screen Bevel */}
            <rect
              x="-54"
              y="-34"
              width="108"
              height="168"
              rx="12"
              fill={pose === 'shock' || pose === 'torment' ? '#EF4444' : '#10B981'}
              fillOpacity="0.25"
            />
            {/* Hands clutching edges */}
            <circle cx="-58" cy="20" r="16" fill="#F8FAFC" stroke="#0F172A" strokeWidth="4" />
            <circle cx="-58" cy="50" r="16" fill="#F8FAFC" stroke="#0F172A" strokeWidth="4" />
            <circle cx="58" cy="20" r="16" fill="#F8FAFC" stroke="#0F172A" strokeWidth="4" />
            <circle cx="58" cy="50" r="16" fill="#F8FAFC" stroke="#0F172A" strokeWidth="4" />
          </g>
        </g>
      </svg>
    </div>
  );
};
