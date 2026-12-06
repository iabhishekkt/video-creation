import React from "react";
import { PropArtKind } from "../types/episode";

const INK = "#1b1829";

export const PropArt2D: React.FC<{ kind: PropArtKind; size?: number; badgeText?: string }> = ({
  kind,
  size = 150,
  badgeText,
}) => {
  const renderIcon = () => {
    switch (kind) {
      case "phone_alert":
        return (
          <g>
            <rect x="44" y="18" width="62" height="114" rx="12" fill="#1e293b" stroke={INK} strokeWidth="5" />
            <rect x="50" y="28" width="50" height="92" rx="6" fill="#0f172a" />
            <rect x="54" y="54" width="42" height="34" rx="8" fill="#e11d48" stroke={INK} strokeWidth="3" />
            <text x="75" y="77" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="900">!</text>
          </g>
        );
      case "cash_stack":
        return (
          <g>
            <rect x="20" y="56" width="110" height="54" rx="8" fill="#15803d" stroke={INK} strokeWidth="5" />
            <rect x="20" y="42" width="110" height="54" rx="8" fill="#22c55e" stroke={INK} strokeWidth="5" />
            <rect x="64" y="42" width="22" height="54" fill="#fef08a" stroke={INK} strokeWidth="3.5" />
            <circle cx="75" cy="69" r="13" fill="#4ade80" stroke={INK} strokeWidth="3.5" />
            <text x="75" y="74" textAnchor="middle" fill={INK} fontSize="16" fontWeight="900">$</text>
          </g>
        );
      case "coffee_pair":
        return (
          <g>
            {[48, 102].map((cx, i) => (
              <g key={i} transform={`translate(${cx}, 80)`}>
                <path d="M-18,-26 L18,-26 L13,28 L-13,28 Z" fill="#fef3c7" stroke={INK} strokeWidth="4.5" />
                <rect x="-15" y="-6" width="30" height="18" fill="#92400e" stroke={INK} strokeWidth="3" />
                <rect x="-21" y="-33" width="42" height="9" rx="4" fill="#f8fafc" stroke={INK} strokeWidth="4" />
                <path d="M-6,-42 Q-10,-52 -3,-58 M6,-40 Q2,-50 9,-56" fill="none" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
              </g>
            ))}
          </g>
        );
      case "pizza_slice":
        return (
          <g>
            <path d="M32,115 L75,26 L118,115 Z" fill="#facc15" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M27,112 Q75,130 123,112 L117,98 Q75,112 33,98 Z" fill="#d97706" stroke={INK} strokeWidth="4.5" />
            <circle cx="74" cy="70" r="10" fill="#dc2626" stroke={INK} strokeWidth="3" />
            <circle cx="58" cy="95" r="8" fill="#dc2626" stroke={INK} strokeWidth="3" />
            <circle cx="90" cy="92" r="8" fill="#dc2626" stroke={INK} strokeWidth="3" />
          </g>
        );
      case "controller":
        return (
          <g>
            <path d="M26,70 C20,48 48,40 62,54 L88,54 C102,40 130,48 124,70 L132,102 C134,116 116,122 106,108 L94,92 L56,92 L44,108 C34,122 16,116 18,102 Z" fill="#334155" stroke={INK} strokeWidth="5" />
            <path d="M40,68 H54 M47,61 V75" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" />
            <circle cx="102" cy="64" r="4.5" fill="#38bdf8" />
            <circle cx="112" cy="72" r="4.5" fill="#f43f5e" />
            <circle cx="102" cy="80" r="4.5" fill="#22c55e" />
            <circle cx="92" cy="72" r="4.5" fill="#facc15" />
          </g>
        );
      case "cracked_soap":
        return (
          <g>
            <rect x="28" y="42" width="94" height="62" rx="18" fill="#e7d39c" stroke={INK} strokeWidth="5" />
            <path d="M45,44 L62,68 L52,102 M86,44 L76,72 L98,90" fill="none" stroke="#854d0e" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case "washing_machine":
        return (
          <g>
            <rect x="28" y="20" width="94" height="110" rx="10" fill="#e2e8f0" stroke={INK} strokeWidth="5" />
            <line x1="28" y1="42" x2="122" y2="42" stroke={INK} strokeWidth="4" />
            <rect x="82" y="26" width="30" height="10" rx="3" fill="#22c55e" stroke={INK} strokeWidth="2.5" />
            <circle cx="75" cy="84" r="30" fill="#94a3b8" stroke={INK} strokeWidth="4.5" />
            <circle cx="75" cy="84" r="20" fill="#0f172a" stroke={INK} strokeWidth="3.5" />
            <ellipse cx="69" cy="86" rx="11" ry="7" fill="#fef3c7" />
          </g>
        );
      case "sticky_note":
        return (
          <g transform="rotate(-4 75 75)">
            <rect x="28" y="28" width="94" height="94" rx="4" fill="#fef08a" stroke={INK} strokeWidth="5" />
            <line x1="42" y1="54" x2="106" y2="54" stroke="#ca8a04" strokeWidth="4" strokeLinecap="round" />
            <text x="75" y="92" textAnchor="middle" fill="#dc2626" fontSize="28" fontWeight="900">{badgeText || "NO."}</text>
          </g>
        );
      case "fridge":
        return (
          <g>
            <rect x="34" y="18" width="82" height="114" rx="10" fill="#f1f5f9" stroke={INK} strokeWidth="5" />
            <line x1="34" y1="56" x2="116" y2="56" stroke={INK} strokeWidth="4" />
            <line x1="98" y1="30" x2="98" y2="46" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="98" y1="68" x2="98" y2="96" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
        );
      case "envelope":
        return (
          <g>
            <rect x="22" y="42" width="106" height="68" rx="8" fill="#ffffff" stroke={INK} strokeWidth="5" />
            <path d="M24,45 L75,84 L126,45" fill="none" stroke={INK} strokeWidth="4.5" strokeLinejoin="round" />
          </g>
        );
      case "alarm_clock":
        return (
          <g>
            <circle cx="75" cy="78" r="42" fill="#f8fafc" stroke={INK} strokeWidth="5" />
            <circle cx="75" cy="78" r="34" fill="#0f172a" />
            <text x="75" y="86" textAnchor="middle" fill="#f43f5e" fontSize="20" fontWeight="900" fontFamily="monospace">
              {badgeText || "11:14"}
            </text>
          </g>
        );
      case "car_sedan":
        return (
          <g>
            <path d="M22,86 L34,58 L102,56 L124,78 L132,96 L18,96 Z" fill="#1e293b" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
            <path d="M40,62 L96,60 L110,76 L34,76 Z" fill="#38bdf8" stroke={INK} strokeWidth="3.5" />
            <circle cx="42" cy="98" r="13" fill="#0f172a" stroke={INK} strokeWidth="4" />
            <circle cx="108" cy="98" r="13" fill="#0f172a" stroke={INK} strokeWidth="4" />
            <rect x="122" y="82" width="10" height="8" rx="2" fill="#fef08a" />
          </g>
        );
      case "key_fob":
      case "ring_box":
        return (
          <g>
            <rect x="34" y="46" width="82" height="66" rx="12" fill="#be123c" stroke={INK} strokeWidth="5" />
            <circle cx="75" cy="68" r="16" fill="none" stroke="#fde047" strokeWidth="6" />
            <polygon points="75,42 84,54 66,54" fill="#bae6fd" stroke={INK} strokeWidth="3" />
          </g>
        );
      case "dog_cute":
        return (
          <g>
            <ellipse cx="75" cy="90" rx="34" ry="20" fill="#c28550" stroke={INK} strokeWidth="4.5" />
            <circle cx="104" cy="64" r="20" fill="#c28550" stroke={INK} strokeWidth="4.5" />
            <ellipse cx="94" cy="66" rx="6" ry="12" fill="#7c4a26" stroke={INK} strokeWidth="3" />
            <circle cx="110" cy="60" r="3" fill={INK} />
            <circle cx="122" cy="66" r="4" fill={INK} />
          </g>
        );
      case "toothbrush":
        return (
          <g transform="rotate(-28 75 75)">
            <rect x="24" y="68" width="102" height="14" rx="7" fill="#38bdf8" stroke={INK} strokeWidth="4.5" />
            <rect x="92" y="52" width="30" height="16" rx="4" fill="#f8fafc" stroke={INK} strokeWidth="4" />
          </g>
        );
      case "dumbbell":
        return (
          <g>
            <rect x="44" y="69" width="62" height="12" fill="#94a3b8" stroke={INK} strokeWidth="4" />
            <rect x="28" y="48" width="18" height="54" rx="5" fill="#1e293b" stroke={INK} strokeWidth="4.5" />
            <rect x="104" y="48" width="18" height="54" rx="5" fill="#1e293b" stroke={INK} strokeWidth="4.5" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="28" y="34" width="94" height="82" rx="14" fill="#334155" stroke={INK} strokeWidth="5" />
            <circle cx="75" cy="75" r="22" fill="#facc15" stroke={INK} strokeWidth="4" />
            <text x="75" y="82" textAnchor="middle" fill={INK} fontSize="20" fontWeight="900">
              {badgeText ? badgeText.slice(0, 6) : "?"}
            </text>
          </g>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 150 150" style={{ overflow: "visible" }}>
      {renderIcon()}
    </svg>
  );
};
