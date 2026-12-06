import React from 'react';
import { useCurrentFrame } from 'remotion';

export type ActorRole =
  | 'protagonist'
  | 'fbi_commander'
  | 'swat_agent'
  | 'friend_distress'
  | 'noir_mastermind';

export type ActorExpression =
  | 'smirk'
  | 'sweat_panic'
  | 'shock'
  | 'calculating'
  | 'neutral'
  | 'stern';

export type HeldItem = 'gold_drive' | 'phone' | 'cash_stack' | 'battery';

export interface StylizedActorProps {
  role: ActorRole;
  expression?: ActorExpression;
  heldItem?: HeldItem;
  lookX?: number; // -1 to 1
  lookY?: number; // -1 to 1
  scale?: number;
  flipX?: boolean;
  style?: React.CSSProperties;
}

/**
 * StylizedActor: Bounded, proportionate vector character component.
 * Strict Bounding Law: Native box is 240x320 with viewBox="0 0 240 320".
 * Designed to sit seamlessly inside tactical cards, pods, and confrontation stages.
 */
export const StylizedActor: React.FC<StylizedActorProps> = ({
  role = 'protagonist',
  expression = 'neutral',
  heldItem,
  lookX = 0,
  lookY = 0,
  scale = 1.0,
  flipX = false,
  style,
}) => {
  const frame = useCurrentFrame();

  // Subtle breathing oscillation
  const breathY = Math.sin(frame * 0.08) * 2;
  const eyeBlink = frame % 90 < 4; // Blinks every 3 seconds

  // Clamped pupil offsets
  const px = Math.max(-5, Math.min(5, lookX * 5));
  const py = Math.max(-4, Math.min(4, lookY * 4));

  // Sweat drop animation for panic
  const sweatOffset = (frame * 3.5) % 36;

  return (
    <div
      style={{
        width: 240 * scale,
        height: 320 * scale,
        position: 'relative',
        display: 'inline-block',
        transform: flipX ? 'scaleX(-1)' : 'none',
        pointerEvents: 'none',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 240 320"
        width="100%"
        height="100%"
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Shading Gradients */}
          <radialGradient id="skinGrad" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="70%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
          <radialGradient id="commanderSkin" cx="45%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#FED7AA" />
            <stop offset="85%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#9A3412" />
          </radialGradient>
          <linearGradient id="hoodieGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="vestGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090D16" />
          </linearGradient>
          <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="50%" stopColor="#EAB308" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>
          <filter id="glowCyan" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* ============================================================== */}
        {/* ROLE 1: PROTAGONIST (Sweating/Panicked or Smirking Genius)      */}
        {/* ============================================================== */}
        {role === 'protagonist' && (
          <g transform={`translate(0, ${breathY})`}>
            {/* Torso: Tech Hoodie */}
            <path
              d="M 50 210 Q 120 185 190 210 L 205 315 L 35 315 Z"
              fill="url(#hoodieGrad)"
              stroke="#475569"
              strokeWidth="2.5"
            />
            {/* Hoodie V-Neck & Zipper */}
            <path d="M 100 200 L 120 250 L 140 200" fill="#1E293B" />
            <line x1="120" y1="250" x2="120" y2="315" stroke="#64748B" strokeWidth="2.5" strokeDasharray="4 3" />
            {/* Drawstrings */}
            <path d="M 105 210 Q 102 245 106 260" stroke="#F8FAFC" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <path d="M 135 210 Q 138 245 134 260" stroke="#F8FAFC" strokeWidth="2.5" fill="none" strokeLinecap="round" />

            {/* Neck */}
            <rect x="105" y="145" width="30" height="30" rx="6" fill="#F59E0B" />

            {/* Head Sphere */}
            <circle cx="120" cy="115" r="46" fill="url(#skinGrad)" stroke="#B45309" strokeWidth="2.5" />

            {/* Hair / Dark Cap */}
            <path
              d="M 74 110 C 72 70, 168 70, 166 110 C 160 85, 80 85, 74 110 Z"
              fill="#0F172A"
            />
            <path
              d="M 68 108 Q 120 92 172 108 Q 185 116 195 118 Q 170 128 155 118 Z"
              fill="#1E293B"
              stroke="#334155"
              strokeWidth="1.5"
            />

            {/* Ears */}
            <circle cx="73" cy="120" r="9" fill="#F59E0B" />
            <circle cx="167" cy="120" r="9" fill="#F59E0B" />

            {/* Eyes & Eyebrows based on Expression */}
            {expression === 'sweat_panic' ? (
              <>
                {/* Worried raised eyebrows */}
                <path d="M 90 98 Q 102 90 114 96" stroke="#0F172A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                <path d="M 126 96 Q 138 90 150 98" stroke="#0F172A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                {/* Wide panicked eyes */}
                <ellipse cx="102" cy="112" rx="9" ry="11" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <ellipse cx="138" cy="112" rx="9" ry="11" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <circle cx={102 + px} cy={112 + py} r="4.5" fill="#0F172A" />
                <circle cx={138 + px} cy={112 + py} r="4.5" fill="#0F172A" />
                <circle cx={100 + px} cy={110 + py} r="1.5" fill="#FFFFFF" />
                <circle cx={136 + px} cy={110 + py} r="1.5" fill="#FFFFFF" />
                {/* Trembling nervous mouth */}
                <path d="M 104 140 Q 112 144 120 140 Q 128 136 136 140" stroke="#9A3412" strokeWidth="3" fill="none" strokeLinecap="round" />
                {/* Falling Sweat Drop */}
                <path
                  d={`M 160 ${105 + sweatOffset} C 164 ${108 + sweatOffset}, 166 ${113 + sweatOffset}, 164 ${116 + sweatOffset} C 162 ${118 + sweatOffset}, 158 ${118 + sweatOffset}, 156 ${116 + sweatOffset} Z`}
                  fill="#38BDF8"
                  opacity="0.9"
                />
              </>
            ) : expression === 'smirk' ? (
              <>
                {/* Confident angled eyebrows */}
                <path d="M 90 94 L 112 98" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M 128 98 L 150 92" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
                {/* Smug half-lidded eyes */}
                <path d="M 92 110 Q 102 105 112 110" stroke="#0F172A" strokeWidth="3" fill="none" strokeLinecap="round" />
                <circle cx={102 + px} cy={111 + py} r="3.5" fill="#0F172A" />
                <path d="M 128 110 Q 138 105 148 110" stroke="#0F172A" strokeWidth="3" fill="none" strokeLinecap="round" />
                <circle cx={138 + px} cy={111 + py} r="3.5" fill="#0F172A" />
                {/* Smirk curved mouth */}
                <path d="M 108 138 Q 120 140 134 133" stroke="#9A3412" strokeWidth="3.5" fill="none" strokeLinecap="round" />
              </>
            ) : expression === 'shock' ? (
              <>
                <path d="M 90 90 Q 102 85 114 90" stroke="#0F172A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                <path d="M 126 90 Q 138 85 150 90" stroke="#0F172A" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                <ellipse cx="102" cy="110" rx="10" ry="12" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <ellipse cx="138" cy="110" rx="10" ry="12" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
                <circle cx={102} cy={110} r="4" fill="#0F172A" />
                <circle cx={138} cy={110} r="4" fill="#0F172A" />
                {/* Open O-mouth */}
                <ellipse cx="120" cy="142" rx="9" ry="13" fill="#78350F" stroke="#B45309" strokeWidth="2" />
              </>
            ) : (
              <>
                {/* Neutral / Calculating */}
                <path d="M 92 96 L 112 96" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
                <path d="M 128 96 L 148 96" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
                {!eyeBlink ? (
                  <>
                    <ellipse cx="102" cy="110" rx="7" ry="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
                    <ellipse cx="138" cy="110" rx="7" ry="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
                    <circle cx={102 + px} cy={110 + py} r="3.5" fill="#0F172A" />
                    <circle cx={138 + px} cy={110 + py} r="3.5" fill="#0F172A" />
                  </>
                ) : (
                  <>
                    <line x1="95" y1="110" x2="109" y2="110" stroke="#0F172A" strokeWidth="2.5" />
                    <line x1="131" y1="110" x2="145" y2="110" stroke="#0F172A" strokeWidth="2.5" />
                  </>
                )}
                <line x1="110" y1="138" x2="130" y2="138" stroke="#9A3412" strokeWidth="3" strokeLinecap="round" />
              </>
            )}
          </g>
        )}

        {/* ============================================================== */}
        {/* ROLE 2: FBI COMMANDER (Stern, Tactical Vest, Aviator Sunglasses) */}
        {/* ============================================================== */}
        {role === 'fbi_commander' && (
          <g transform={`translate(0, ${breathY * 0.7})`}>
            {/* Tactical Vest Shoulders & Plate Carrier */}
            <path
              d="M 38 215 L 75 165 L 165 165 L 202 215 L 210 315 L 30 315 Z"
              fill="url(#vestGrad)"
              stroke="#38BDF8"
              strokeWidth="2.5"
            />
            {/* MOLLE Webbing Straps */}
            <line x1="50" y1="240" x2="190" y2="240" stroke="#334155" strokeWidth="3.5" strokeDasharray="14 8" />
            <line x1="50" y1="265" x2="190" y2="265" stroke="#334155" strokeWidth="3.5" strokeDasharray="14 8" />
            <line x1="50" y1="290" x2="190" y2="290" stroke="#334155" strokeWidth="3.5" strokeDasharray="14 8" />

            {/* High-Visibility Yellow FBI LEAD Patch */}
            <rect x="70" y="195" width="100" height="30" rx="5" fill="#0F172A" stroke="#FACC15" strokeWidth="2" />
            <text
              x="120"
              y="216"
              fill="#FACC15"
              fontFamily="monospace"
              fontWeight="900"
              fontSize="14"
              textAnchor="middle"
              letterSpacing="2"
            >
              FBI LEAD
            </text>

            {/* Strong Square Neck & Jawline */}
            <rect x="100" y="130" width="40" height="38" rx="6" fill="#EA580C" />
            <path
              d="M 75 105 C 75 70, 165 70, 165 105 C 165 145, 140 160, 120 160 C 100 160, 75 145, 75 105 Z"
              fill="url(#commanderSkin)"
              stroke="#7C2D12"
              strokeWidth="2"
            />

            {/* Military Crew Cut Hair */}
            <path d="M 73 95 C 75 60, 165 60, 167 95 Z" fill="#1E293B" />

            {/* Radio Earpiece Wire */}
            <path d="M 165 110 Q 180 135 170 170" stroke="#38BDF8" strokeWidth="2" fill="none" strokeDasharray="2 2" />

            {/* Dark Tactical Aviators with Specular Glare Streak */}
            <path
              d="M 82 98 Q 102 96 116 100 Q 118 120 102 124 Q 84 122 82 98 Z"
              fill="#0F172A"
              stroke="#38BDF8"
              strokeWidth="2"
            />
            <path
              d="M 124 100 Q 138 96 158 98 Q 156 122 138 124 Q 122 120 124 100 Z"
              fill="#0F172A"
              stroke="#38BDF8"
              strokeWidth="2"
            />
            <line x1="116" y1="102" x2="124" y2="102" stroke="#38BDF8" strokeWidth="2.5" />
            {/* White diagonal specular glare streaks */}
            <line x1="90" y1="101" x2="106" y2="121" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.85" strokeLinecap="round" />
            <line x1="132" y1="101" x2="148" y2="121" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.85" strokeLinecap="round" />

            {/* Stern Stubble & Mouth Line */}
            <line x1="106" y1="142" x2="134" y2="142" stroke="#451A03" strokeWidth="3.5" strokeLinecap="round" />
          </g>
        )}

        {/* ============================================================== */}
        {/* ROLE 3: SWAT AGENT (Matte Helmet, Glowing Visor / Scanner)       */}
        {/* ============================================================== */}
        {role === 'swat_agent' && (
          <g transform={`translate(0, ${breathY})`}>
            {/* Torso */}
            <path d="M 45 200 L 80 160 L 160 160 L 195 200 L 200 315 L 40 315 Z" fill="#090D16" stroke="#475569" strokeWidth="2" />
            {/* Tactical Helmet */}
            <path d="M 68 115 C 65 60, 175 60, 172 115 L 168 135 L 72 135 Z" fill="#1E293B" stroke="#64748B" strokeWidth="2.5" />
            {/* Helmet Mount NVG Bracket */}
            <rect x="108" y="72" width="24" height="16" rx="3" fill="#475569" />

            {/* Glowing Night-Vision Visor (Cyan Glow) */}
            <rect
              x="82"
              y="102"
              width="76"
              height="22"
              rx="6"
              fill="#06B6D4"
              stroke="#67E8F9"
              strokeWidth="2"
              filter="url(#glowCyan)"
            />
            {/* Dual Visor Sensor Dots */}
            <circle cx="102" cy="113" r="4" fill="#FFFFFF" />
            <circle cx="138" cy="113" r="4" fill="#FFFFFF" />

            {/* Balaclava / Mouth Cover */}
            <path d="M 80 130 Q 120 155 160 130 L 155 160 L 85 160 Z" fill="#0F172A" />

            {/* Scanning Radar Device in Hands with Translucent Cone */}
            <rect x="90" y="220" width="60" height="40" rx="6" fill="#1E293B" stroke="#06B6D4" strokeWidth="2" />
            <circle cx="120" cy="240" r="12" fill="#0F172A" stroke="#06B6D4" strokeWidth="1.5" />
            <line x1="120" y1="240" x2={120 + Math.sin(frame * 0.15) * 10} y2={240 - Math.cos(frame * 0.15) * 10} stroke="#EF4444" strokeWidth="2" />
            {/* Sensor Cone */}
            <polygon
              points={`120,260 ${40 + Math.sin(frame * 0.1) * 15},315 ${200 + Math.sin(frame * 0.1) * 15},315`}
              fill="rgba(6, 182, 212, 0.18)"
            />
          </g>
        )}

        {/* ============================================================== */}
        {/* ROLE 4: FRIEND IN DISTRESS                                      */}
        {/* ============================================================== */}
        {role === 'friend_distress' && (
          <g transform={`translate(0, ${breathY})`}>
            <path d="M 50 205 Q 120 190 190 205 L 200 315 L 40 315 Z" fill="#4338CA" stroke="#6366F1" strokeWidth="2" />
            <circle cx="120" cy="115" r="44" fill="url(#skinGrad)" stroke="#B45309" strokeWidth="2" />
            {/* Messy Disheveled Hair */}
            <path d="M 70 110 C 65 60, 175 60, 170 110 C 150 90, 90 90, 70 110 Z" fill="#312E81" />
            <path d="M 68 85 L 80 100 L 95 80 L 110 95 L 130 75 L 145 95 L 165 80 L 172 105" stroke="#312E81" strokeWidth="6" fill="none" />
            {/* Worried Angled Eyebrows */}
            <path d="M 90 92 Q 104 84 114 92" stroke="#1E1B4B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M 126 92 Q 136 84 150 92" stroke="#1E1B4B" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            {/* Big Teary Eyes */}
            <ellipse cx="102" cy="110" rx="9" ry="11" fill="#FFFFFF" />
            <ellipse cx="138" cy="110" rx="9" ry="11" fill="#FFFFFF" />
            <circle cx={102} cy={110} r="4.5" fill="#1E1B4B" />
            <circle cx={138} cy={110} r="4.5" fill="#1E1B4B" />
            {/* Tear running down cheek */}
            <circle cx="146" cy={118 + sweatOffset} r="3" fill="#38BDF8" opacity="0.85" />
            {/* Trembling Worried Mouth */}
            <path d="M 106 138 Q 120 134 134 138" stroke="#9A3412" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        )}

        {/* ============================================================== */}
        {/* ROLE 5: NOIR MASTERMIND                                         */}
        {/* ============================================================== */}
        {role === 'noir_mastermind' && (
          <g transform={`translate(0, ${breathY})`}>
            {/* Trenchcoat Silhouette with Popped Collar */}
            <path d="M 35 210 L 80 160 L 160 160 L 205 210 L 215 315 L 25 315 Z" fill="#020617" stroke="#334155" strokeWidth="2.5" />
            <path d="M 65 170 L 90 220 L 120 180 L 150 220 L 175 170" fill="#0F172A" stroke="#475569" strokeWidth="2" />
            {/* Head Silhouette */}
            <circle cx="120" cy="120" r="42" fill="#020617" />
            {/* Fedora Hat */}
            <ellipse cx="120" cy="98" rx="72" ry="12" fill="#0F172A" stroke="#334155" strokeWidth="2" />
            <path d="M 70 96 C 75 55, 165 55, 170 96 Z" fill="#020617" stroke="#334155" strokeWidth="2" />
            <rect x="75" y="88" width="90" height="8" fill="#DC2626" />
            {/* Piercing Glowing White Glasses */}
            <rect x="86" y="112" width="28" height="12" rx="2" fill="#FFFFFF" filter="url(#glowCyan)" />
            <rect x="126" y="112" width="28" height="12" rx="2" fill="#FFFFFF" filter="url(#glowCyan)" />
            <line x1="114" y1="118" x2="126" y2="118" stroke="#FFFFFF" strokeWidth="2.5" />
          </g>
        )}

        {/* ============================================================== */}
        {/* PROPS / HELD ITEMS                                             */}
        {/* ============================================================== */}
        {heldItem === 'gold_drive' && (
          <g transform="translate(145, 205)">
            {/* Golden USB Micro-Drive */}
            <rect x="0" y="0" width="46" height="65" rx="8" fill="url(#goldGrad)" stroke="#FEF08A" strokeWidth="2" />
            <rect x="12" y="-14" width="22" height="16" rx="2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
            <rect x="16" y="-11" width="5" height="6" fill="#0F172A" />
            <rect x="25" y="-11" width="5" height="6" fill="#0F172A" />
            {/* Glowing Keyhole / Circuit Chip */}
            <circle cx="23" cy="28" r="9" fill="#0F172A" />
            <circle cx="23" cy="28" r="6" fill="#FACC15" />
            <text x="23" y="52" fill="#713F12" fontSize="9" fontWeight="900" textAnchor="middle" fontFamily="monospace">
              $100M
            </text>
          </g>
        )}

        {heldItem === 'battery' && (
          <g transform="translate(135, 200)">
            {/* Lead-Lined Battery Pack */}
            <rect x="0" y="0" width="56" height="70" rx="8" fill="#047857" stroke="#34D399" strokeWidth="2.5" />
            <rect x="18" y="-8" width="20" height="9" rx="2" fill="#94A3B8" />
            <rect x="8" y="14" width="40" height="26" rx="4" fill="#064E3B" />
            <text x="28" y="31" fill="#6EE7B7" fontSize="10" fontWeight="900" textAnchor="middle" fontFamily="monospace">
              LEAD
            </text>
            <text x="28" y="58" fill="#A7F3D0" fontSize="8" fontWeight="800" textAnchor="middle" fontFamily="monospace">
              SHIELD
            </text>
          </g>
        )}

        {heldItem === 'phone' && (
          <g transform="translate(140, 200)">
            <rect x="0" y="0" width="42" height="74" rx="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
            <rect x="4" y="6" width="34" height="62" rx="4" fill="#0284C7" />
            <circle cx="21" cy="24" r="9" fill="#EF4444" />
            <text x="21" y="27" fill="#FFFFFF" fontSize="10" fontWeight="900" textAnchor="middle">
              !
            </text>
            <text x="21" y="54" fill="#FFFFFF" fontSize="8" fontWeight="800" textAnchor="middle" fontFamily="sans-serif">
              ALERT
            </text>
          </g>
        )}

        {heldItem === 'cash_stack' && (
          <g transform="translate(130, 215)">
            <rect x="0" y="8" width="60" height="34" rx="4" fill="#15803D" stroke="#86EFAC" strokeWidth="2" />
            <rect x="4" y="0" width="60" height="34" rx="4" fill="#16A34A" stroke="#BBF7D0" strokeWidth="2" />
            <rect x="28" y="0" width="12" height="34" fill="#0F172A" opacity="0.65" />
            <circle cx="16" cy="17" r="7" fill="#22C55E" />
            <text x="16" y="21" fill="#FFFFFF" fontSize="11" fontWeight="900" textAnchor="middle">
              $
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
