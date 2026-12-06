import React from "react";
import { NoirPuppet2D } from "../fern/puppet2d";
import { FernCharacterDef } from "../fern/types";

export const CastAvatar: React.FC<{ character: FernCharacterDef; size?: number }> = ({
  character,
  size = 44,
}) => {
  const [imgErr, setImgErr] = React.useState(false);

  if (character.mugshotUrl && !imgErr) {
    return (
      <img
        src={character.mugshotUrl}
        alt={character.name}
        width={size}
        height={size}
        onError={() => setImgErr(true)}
        style={{
          borderRadius: 10,
          objectFit: "cover",
          background: "radial-gradient(circle at 50% 25%, #1e293b 0%, #090d16 100%)",
          border: `1.5px solid ${character.accentColor || "rgba(148,163,184,0.28)"}`,
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        overflow: "hidden",
        background: "radial-gradient(circle at 50% 25%, #1e293b 0%, #090d16 100%)",
        border: `1.5px solid ${character.accentColor || "rgba(148,163,184,0.28)"}`,
        flexShrink: 0,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
    >
      <NoirPuppet2D character={character} framing="mugshot" width={size} height={size} />
    </div>
  );
};
