import React from "react";
import { castSeed, inferCharacterVisuals } from "../fern/storyArt";
import { AnimatedStoryActor } from "../fern/AnimatedStoryScene";
import { FernCharacterDef, WorldStyleBible } from "../fern/types";

export const CastAvatar: React.FC<{
  character: FernCharacterDef;
  size?: number;
  worldStyleBible?: WorldStyleBible;
  seed?: number;
  episodeId?: string;
}> = ({ character, size = 44, worldStyleBible, episodeId }) => {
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

  const seed = castSeed(character,episodeId);
  const traits = inferCharacterVisuals(character,seed,worldStyleBible);
  const finalSrc = hasRealRaster && !imgErr ? customUrl : "";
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
    <svg role="img" aria-label={character.name} width={size} height={size}
      style={{flexShrink:0, borderRadius:10, background:"#17253d",border:"1px solid "+accent}}
      viewBox={traits.garmentStyle==="alien_carapace"?"-100 -90 200 200":"-114 -190 228 228"}>
      <AnimatedStoryActor character={character} traits={traits} seed={seed} cx={0} cy={0} scale={1}
        facing="right" frame={0} relFrame={0} durFrames={1} isSpeaking={false} speechAmp={0}
        expression={traits.expression} actionMode="speak_gesture" uid={"avatar"+seed}/>
    </svg>
  );
};
