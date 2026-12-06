import React from "react";
import { ActorPlacement, CharacterDef } from "../types/episode";

const INK = "#161322";

const lighten = (hex: string, pct = 20) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) + (255 - ((n >> 16) & 255)) * (pct / 100)));
  const g = Math.min(255, Math.round(((n >> 8) & 255) + (255 - ((n >> 8) & 255)) * (pct / 100)));
  const b = Math.min(255, Math.round((n & 255) + (255 - (n & 255)) * (pct / 100)));
  return `rgb(${r},${g},${b})`;
};

export const ToonCharacter2D: React.FC<{
  charDef: CharacterDef;
  pose: ActorPlacement;
  frame: number;
  mouthOpen?: number;
}> = ({ charDef, pose, frame, mouthOpen = 0 }) => {
  const skin = charDef.skinTone ?? "#f6e7dc";
  const skinShade = "#d5c1b8";
  const hairCol = charDef.hairColor ?? "#4a3022";
  const hoodCol = charDef.hoodColor ?? "#2c353d";
  const hoodLight = lighten(hoodCol, 18);

  const blinkPhase = (frame + charDef.id.length * 19) % 92;
  const isBlinking = blinkPhase >= 89;
  const breathY = Math.sin(frame * 0.08) * 3.2;
  const isPanic = pose.expr === "shock" || pose.expr === "worried" || pose.expr === "angry" || pose.sweat;
  const shakeX = isPanic ? Math.sin(frame * 1.45) * 1.6 : 0;
  const uid = `${charDef.id}_${pose.facing ?? "front"}`;

  if (pose.facing === "back_shoulder") {
    return (
      <svg width="260" height="280" viewBox="0 0 260 280" style={{ overflow: "visible" }}>
        <path d="M22,280 C28,195 70,175 130,175 C190,175 232,195 238,280 Z" fill={hoodCol} stroke={INK} strokeWidth="6" />
        <path d="M56,120 C56,42 204,42 204,120 C204,174 176,196 130,196 C84,196 56,174 56,120 Z" fill={skinShade} stroke={INK} strokeWidth="6" />
        {charDef.hair === "cap" && (
          <path d="M54,114 C54,40 206,40 206,114 Z" fill="#1e293b" stroke={INK} strokeWidth="6" />
        )}
      </svg>
    );
  }

  const eyeShiftX = pose.facing === "left" ? -11 : pose.facing === "right" ? 11 : 0;
  const phoneBounceLit = pose.prop === "phone_glow" || pose.prop === "phone";

  const renderHairFront = () => {
    switch (charDef.hair) {
      case "cap":
        return (
          <g>
            {/* Detailed 6-panel baseball cap + curved brim highlight */}
            <path d="M62,102 C62,38 238,38 238,102 Z" fill="#1e293b" stroke={INK} strokeWidth="5.5" />
            <path d="M122,48 C126,38 174,38 178,48 L174,98 L126,98 Z" fill="#334155" />
            <circle cx="150" cy="40" r="5" fill="#475569" stroke={INK} strokeWidth="3" />
            <path d="M50,104 Q150,76 250,106 Q150,122 50,104 Z" fill="#0f172a" stroke={INK} strokeWidth="5" />
          </g>
        );
      case "beanie":
        return (
          <g>
            <path d="M64,104 C64,38 236,38 236,104 Z" fill="#334155" stroke={INK} strokeWidth="5.5" />
            <rect x="58" y="88" width="184" height="26" rx="11" fill="#1e293b" stroke={INK} strokeWidth="5" />
          </g>
        );
      case "spiky":
        return (
          <g>
            {/* Sweeping Organic Indie Anime Hair Silhouette (not geometric triangles!) */}
            <path
              d="M64,122 C54,92 66,54 102,42 C112,56 122,58 134,36 C164,34 188,48 198,66 C206,54 220,56 228,74 C244,96 240,118 236,126 C220,96 196,86 176,98 C162,84 142,82 126,98 C108,82 82,92 64,122 Z"
              fill={hairCol}
              stroke={INK}
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <path d="M108,58 Q145,46 184,64" fill="none" stroke={lighten(hairCol, 32)} strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          </g>
        );
      case "bun":
        return (
          <g>
            <circle cx="150" cy="36" r="24" fill={hairCol} stroke={INK} strokeWidth="5.5" />
            <path
              d="M62,128 C60,52 240,52 238,128 Q196,88 150,96 Q104,88 62,128 Z"
              fill={hairCol}
              stroke={INK}
              strokeWidth="5.5"
            />
          </g>
        );
      case "neat":
        return (
          <path
            d="M64,116 C60,46 240,46 236,116 Q188,82 148,92 Q104,80 64,116 Z"
            fill={hairCol}
            stroke={INK}
            strokeWidth="5.5"
          />
        );
      default:
        return null;
    }
  };

  const renderEyes = () => {
    const lx = 114 + eyeShiftX;
    const rx = 186 + eyeShiftX;
    const ey = 144;

    if (isBlinking || pose.expr === "happy_closed") {
      return (
        <g stroke={INK} strokeWidth="5.2" fill="none" strokeLinecap="round">
          <path d={`M${lx - 13},${ey + 3} Q${lx},${ey - 10} ${lx + 13},${ey + 3}`} />
          <path d={`M${rx - 13},${ey + 3} Q${rx},${ey - 10} ${rx + 13},${ey + 3}`} />
        </g>
      );
    }
    if (pose.expr === "shock") {
      return (
        <g>
          <ellipse cx={lx} cy={ey} rx="14" ry="15" fill="#ffffff" stroke={INK} strokeWidth="4.2" />
          <ellipse cx={rx} cy={ey} rx="14" ry="15" fill="#ffffff" stroke={INK} strokeWidth="4.2" />
          <circle cx={lx + eyeShiftX * 0.2} cy={ey} r="5.5" fill={INK} />
          <circle cx={rx + eyeShiftX * 0.2} cy={ey} r="5.5" fill={INK} />
          <circle cx={lx - 2} cy={ey - 3} r="2" fill="#ffffff" />
          <circle cx={rx - 2} cy={ey - 3} r="2" fill="#ffffff" />
        </g>
      );
    }
    // Tired dark under-eye crease + detailed iris & catchlight
    return (
      <g>
        {(pose.expr === "worried" || pose.expr === "exhausted") && (
          <g stroke={skinShade} strokeWidth="3.5" fill="none" strokeLinecap="round">
            <path d={`M${lx - 11},${ey + 15} Q${lx},${ey + 18} ${lx + 11},${ey + 15}`} />
            <path d={`M${rx - 11},${ey + 15} Q${rx},${ey + 18} ${rx + 11},${ey + 15}`} />
          </g>
        )}
        <ellipse cx={lx} cy={ey} rx="8.2" ry={pose.expr === "exhausted" ? 6.5 : 10.5} fill={INK} />
        <ellipse cx={rx} cy={ey} rx="8.2" ry={pose.expr === "exhausted" ? 6.5 : 10.5} fill={INK} />
        <circle cx={lx - 2.6} cy={ey - 3.6} r="2.8" fill="#ffffff" />
        <circle cx={rx - 2.6} cy={ey - 3.6} r="2.8" fill="#ffffff" />
      </g>
    );
  };

  const renderBrows = () => {
    const lx = 114 + eyeShiftX;
    const rx = 186 + eyeShiftX;
    const by = 120;
    switch (pose.expr) {
      case "worried":
      case "crying":
        return (
          <g stroke={INK} strokeWidth="5.2" strokeLinecap="round" fill="none">
            <path d={`M${lx - 15},${by + 7} Q${lx - 2},${by + 1} ${lx + 12},${by - 6}`} />
            <path d={`M${rx - 12},${by - 6} Q${rx + 2},${by + 1} ${rx + 15},${by + 7}`} />
          </g>
        );
      case "angry":
        return (
          <g stroke={INK} strokeWidth="5.5" strokeLinecap="round" fill="none">
            <path d={`M${lx - 15},${by - 6} L${lx + 13},${by + 6}`} />
            <path d={`M${rx - 13},${by + 6} L${rx + 15},${by - 6}`} />
          </g>
        );
      case "shock":
        return (
          <g stroke={INK} strokeWidth="5.2" strokeLinecap="round" fill="none">
            <path d={`M${lx - 14},${by - 10} Q${lx},${by - 18} ${lx + 14},${by - 10}`} />
            <path d={`M${rx - 14},${by - 10} Q${rx},${by - 18} ${rx + 14},${by - 10}`} />
          </g>
        );
      default:
        return (
          <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
            <path d={`M${lx - 14},${by} Q${lx},${by - 5} ${lx + 14},${by}`} />
            <path d={`M${rx - 14},${by} Q${rx},${by - 5} ${rx + 14},${by}`} />
          </g>
        );
    }
  };

  const renderMouth = () => {
    const mx = 150 + eyeShiftX * 0.7;
    const my = 190;
    if (mouthOpen > 0.28 && pose.speaking !== false) {
      const h = 6 + mouthOpen * 9;
      return <ellipse cx={mx} cy={my} rx={11 + mouthOpen * 3} ry={h} fill="#4c1d24" stroke={INK} strokeWidth="4" />;
    }
    switch (pose.expr) {
      case "shock":
      case "crying":
        return <ellipse cx={mx} cy={my + 2} rx="9.5" ry="12.5" fill="#4c1d24" stroke={INK} strokeWidth="4.2" />;
      case "worried":
      case "angry":
        return <path d={`M${mx - 14},${my + 6} Q${mx},${my - 4} ${mx + 14},${my + 6}`} fill="none" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />;
      case "smile":
      case "happy_closed":
        return <path d={`M${mx - 15},${my - 3} Q${mx},${my + 12} ${mx + 15},${my - 3}`} fill="none" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />;
      default:
        return <line x1={mx - 11} y1={my + 2} x2={mx + 11} y2={my + 2} stroke={INK} strokeWidth="4.8" strokeLinecap="round" />;
    }
  };

  const renderArmsAndProps = () => {
    const p = pose.prop ?? "none";
    if (p === "phone_glow") {
      return (
        <g transform="translate(0, 8)">
          {/* Raised shoulders & sleeves gripping glowing smartphone */}
          <path d="M52,320 C44,274 74,250 112,262 L114,312 L68,334 Z" fill={hoodCol} stroke={INK} strokeWidth="5.2" />
          <path d="M248,320 C256,274 226,250 188,262 L186,312 L232,334 Z" fill={hoodCol} stroke={INK} strokeWidth="5.2" />
          <rect x="114" y="216" width="72" height="114" rx="14" fill="#1e293b" stroke={INK} strokeWidth="5.2" />
          <rect x="120" y="224" width="60" height="96" rx="8" fill="#090d16" />
          <circle cx="150" cy="272" r="20" fill="#ec4899" opacity="0.92" />
          <path d="M153,257 L142,274 L151,274 L147,288 L159,270 L150,270 Z" fill="#ffffff" />
          <path d="M90,278 C86,254 104,244 115,254 L117,300 C102,306 92,298 90,278 Z" fill={skin} stroke={INK} strokeWidth="4.5" />
          <path d="M210,278 C214,254 196,244 185,254 L183,300 C198,306 208,298 210,278 Z" fill={skin} stroke={INK} strokeWidth="4.5" />
        </g>
      );
    }
    if (pose.expr === "shock" && p === "none") {
      // Dynamic hands raised near jaw/temples in panic!
      return (
        <g>
          <path d="M54,282 C34,250 38,200 66,184 L82,216 L68,268 Z" fill={hoodCol} stroke={INK} strokeWidth="5" />
          <path d="M246,282 C266,250 262,200 234,184 L218,216 L232,268 Z" fill={hoodCol} stroke={INK} strokeWidth="5" />
          <circle cx="68" cy="186" r="14" fill={skin} stroke={INK} strokeWidth="4.5" />
          <circle cx="232" cy="186" r="14" fill={skin} stroke={INK} strokeWidth="4.5" />
        </g>
      );
    }
    if (p === "phone") {
      return (
        <g>
          {/* Tilted arm holding glowing low-battery phone */}
          <path d="M210,248 C236,244 252,274 236,304 L196,302 Z" fill={hoodCol} stroke={INK} strokeWidth="5" />
          <g transform="translate(216, 220) rotate(10)">
            <rect x="0" y="0" width="42" height="68" rx="8" fill="#0f172a" stroke={INK} strokeWidth="4.5" />
            <rect x="5" y="7" width="32" height="50" rx="4" fill="#ef4444" opacity="0.88" />
            <text x="21" y="38" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="900">1%</text>
          </g>
        </g>
      );
    }
    if (p === "coffee_pair") {
      return (
        <g>
          {[56, 244].map((cx, i) => (
            <g key={i} transform={`translate(${cx}, 256)`}>
              <path d="M-16,-20 L16,-20 L12,24 L-12,24 Z" fill="#fef3c7" stroke={INK} strokeWidth="4" />
              <rect x="-13" y="-4" width="26" height="15" fill="#92400e" stroke={INK} strokeWidth="2.5" />
              <rect x="-19" y="-26" width="38" height="8" rx="3" fill="#fff" stroke={INK} strokeWidth="3.5" />
            </g>
          ))}
        </g>
      );
    }
    return null;
  };

  return (
    <svg width="300" height="360" viewBox="0 0 300 360" style={{ overflow: "visible" }}>
      <defs>
        <radialGradient id={`skinGrad_${uid}`} cx="42%" cy="35%" r="68%">
          <stop offset="0%" stopColor={skin} />
          <stop offset="70%" stopColor={skin} />
          <stop offset="100%" stopColor={skinShade} />
        </radialGradient>
        <linearGradient id={`hoodGrad_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={hoodLight} />
          <stop offset="100%" stopColor={hoodCol} />
        </linearGradient>
        {/* Subtle Phone Under-Glow Reflected Onto Chin & Cheeks */}
        <radialGradient id={`bounce_${uid}`} cx="50%" cy="95%" r="55%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity={phoneBounceLit ? "0.26" : "0"} />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform={`translate(${shakeX.toFixed(2)}, ${breathY.toFixed(2)})`}>
        {/* Shoulders / Layered Hoodie Torso */}
        <path
          d="M48,360 C50,248 78,220 150,220 C222,220 250,248 252,360 Z"
          fill={`url(#hoodGrad_${uid})`}
          stroke={INK}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* Neck Column & Chin Shadow */}
        <rect x="130" y="204" width="40" height="28" rx="10" fill={skinShade} stroke={INK} strokeWidth="4.5" />
        {/* Hoodie Rim Collar + Strings */}
        <path d="M92,226 Q150,262 208,226" fill="none" stroke={INK} strokeWidth="5.2" strokeLinecap="round" />
        <line x1="128" y1="244" x2="126" y2="298" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="172" y1="244" x2="174" y2="298" stroke="#e2e8f0" strokeWidth="4.5" strokeLinecap="round" />

        {/* Ears w/ Inner Curve Detail */}
        <circle cx="65" cy="146" r="15" fill={skin} stroke={INK} strokeWidth="5" />
        <path d="M61,142 Q66,146 62,152" fill="none" stroke={skinShade} strokeWidth="3" strokeLinecap="round" />
        <circle cx="235" cy="146" r="15" fill={skin} stroke={INK} strokeWidth="5" />
        <path d="M239,142 Q234,146 238,152" fill="none" stroke={skinShade} strokeWidth="3" strokeLinecap="round" />

        {/* Stylized Rounded Jaw Cartoon Head Silhouette (not a compass circle!) */}
        <path
          d="M66,134 C66,58 234,58 234,134 C234,194 198,222 150,222 C102,222 66,194 66,134 Z"
          fill={`url(#skinGrad_${uid})`}
          stroke={INK}
          strokeWidth="5.5"
        />
        <path
          d="M66,134 C66,58 234,58 234,134 C234,194 198,222 150,222 C102,222 66,194 66,134 Z"
          fill={`url(#bounce_${uid})`}
        />

        {renderHairFront()}

        {/* Rosy Blush */}
        {(charDef.blush !== false || pose.expr === "crying") && (
          <g fill="#f48fb1" opacity="0.45">
            <ellipse cx="96" cy="168" rx="14" ry="7.5" />
            <ellipse cx="204" cy="168" rx="14" ry="7.5" />
          </g>
        )}

        {(pose.tears || pose.expr === "crying") && (
          <g fill="#bae6fd" stroke={INK} strokeWidth="3">
            <path d="M98,158 C89,174 90,188 99,188 C108,188 109,174 98,158 Z" />
            <path d="M202,158 C193,174 194,188 203,188 C212,188 213,174 202,158 Z" />
          </g>
        )}

        {renderEyes()}
        {renderBrows()}
        {renderMouth()}

        {pose.sweat && (
          <path d="M222,98 C212,118 214,134 224,134 C234,134 236,118 222,98 Z" fill="#7dd3fc" stroke={INK} strokeWidth="3.5" />
        )}

        {renderArmsAndProps()}
      </g>
    </svg>
  );
};
