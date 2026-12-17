import React from "react";
import { FernCharacterDef, WorldStyleBible } from "../fern/types";

export const CastAvatar: React.FC<{
  character: FernCharacterDef;
  size?: number;
  worldStyleBible?: WorldStyleBible;
  seed?: number;
}> = ({ character, size = 44 }) => {
  const [imgErr, setImgErr] = React.useState(false);

  const customUrl = character.referenceImageUrl || character.mugshotUrl || "";

  React.useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  const initials = React.useMemo(() => {
    const words = String(character.name || "C").trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
    return (words[0] || "C").slice(0, 2).toUpperCase();
  }, [character.name]);

  const accent = character.accentColor && /^#[0-9a-f]{6}$/i.test(character.accentColor)
    ? character.accentColor
    : "#38bdf8";

  if (customUrl && !imgErr) {
    return (
      <img
        src={customUrl}
        alt={character.name}
        width={size}
        height={size}
        onError={() => setImgErr(true)}
        style={{
          width: size,
          height: size,
          borderRadius: 10,
          objectFit: "cover",
          background: "#0f172a",
          border: `1.5px solid ${accent}`,
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      aria-label={character.name}
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: "linear-gradient(145deg, rgba(30,41,59,0.92), rgba(15,23,42,0.96))",
        border: `1.5px dashed rgba(148,163,184,0.35)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.max(12, Math.round(size * 0.34)),
        fontWeight: 700,
        letterSpacing: "0.04em",
        color: accent,
        flexShrink: 0,
        userSelect: "none",
      }}
    >
      {initials}
    </div>
  );
};
