import React from "react";
import { renderCharacterPortraitSvg, svgToDataUrl } from "../fern/storyArt";
import { FernCharacterDef, WorldStyleBible } from "../fern/types";

export const CastAvatar: React.FC<{
  character: FernCharacterDef;
  size?: number;
  worldStyleBible?: WorldStyleBible;
  seed?: number;
}> = ({ character, size = 44, worldStyleBible, seed = 0 }) => {
  const [imgErr, setImgErr] = React.useState(false);

  const customUrl = character.referenceImageUrl || character.mugshotUrl || "";
  const hasRealRaster = Boolean(
    customUrl &&
      !/\.svg(\?|$)/i.test(customUrl) &&
      !customUrl.startsWith("data:image/svg+xml"),
  );

  React.useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  const accent =
    character.accentColor && /^#[0-9a-f]{6}$/i.test(character.accentColor)
      ? character.accentColor
      : "#38bdf8";

  const generatedAvatarUrl = React.useMemo(() => {
    try {
      return svgToDataUrl(renderCharacterPortraitSvg(character, seed, worldStyleBible));
    } catch {
      return "";
    }
  }, [
    character.name,
    character.role,
    character.physicalTraits,
    character.signatureAttire,
    character.customPrompt,
    character.customPromptNotes,
    character.baseAppearance,
    character.skinTone,
    character.coatColor,
    character.accentColor,
    character.hairStyle,
    character.outfitStyle,
    character.eyewear,
    (character.iconicMarkers || []).join("|"),
    worldStyleBible?.artDirection,
    worldStyleBible?.environmentArchetype,
    seed,
  ]);

  const finalSrc = hasRealRaster && !imgErr ? customUrl : generatedAvatarUrl;

  if (finalSrc) {
    return (
      <img
        src={finalSrc}
        alt={character.name}
        width={size}
        height={size}
        onError={() => {
          if (hasRealRaster) setImgErr(true);
        }}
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
        background: "#0f172a",
        border: `1.5px solid ${accent}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: Math.max(12, Math.round(size * 0.34)),
        fontWeight: 700,
        color: accent,
        flexShrink: 0,
      }}
    >
      {(character.name || "C").slice(0, 2).toUpperCase()}
    </div>
  );
};
