import React from "react";
import { FernCharacterDef, WorldStyleBible } from "../fern/types";
import { inferCharacterVisuals, renderCharacterPortraitSvg, svgToDataUrl } from "../fern/storyArt";

export const CastAvatar: React.FC<{
  character: FernCharacterDef;
  size?: number;
  worldStyleBible?: WorldStyleBible;
  seed?: number;
}> = ({ character, size = 44, worldStyleBible, seed = 0 }) => {
  const [imgErr, setImgErr] = React.useState(false);

  const customUrl = character.referenceImageUrl || character.mugshotUrl || "";
  const traits = React.useMemo(
    () => inferCharacterVisuals(character, seed),
    [
      character.name,
      character.role,
      character.archetype,
      character.physicalTraits,
      character.signatureAttire,
      character.customPrompt,
      character.customPromptNotes,
      character.skinTone,
      character.coatColor,
      character.eyewear,
      character.hairStyle,
      JSON.stringify(character.iconicMarkers || []),
      seed,
    ]
  );

  const fallbackPortraitUrl = React.useMemo(
    () => svgToDataUrl(renderCharacterPortraitSvg(character, seed, worldStyleBible)),
    [character, seed, worldStyleBible]
  );

  React.useEffect(() => {
    setImgErr(false);
  }, [customUrl]);

  const finalSrc = customUrl && !imgErr ? customUrl : fallbackPortraitUrl;

  return (
    <img
      src={finalSrc}
      alt={character.name}
      width={size}
      height={size}
      onError={() => {
        if (customUrl && !imgErr) setImgErr(true);
      }}
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        objectFit: "cover",
        background: "radial-gradient(circle at 50% 25%, #1e293b 0%, #090d16 100%)",
        border: `1.5px solid ${traits.accentColor || character.accentColor || "rgba(148,163,184,0.28)"}`,
        flexShrink: 0,
      }}
    />
  );
};
