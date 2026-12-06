import React from "react";
import { Img, interpolate, spring, staticFile, useVideoConfig } from "remotion";
import { noise2D } from "@remotion/noise";
import { evolvePath } from "@remotion/paths";
import { ActorPlacement, CharacterDef } from "../types/episode";
import { ToonCharacter2D } from "./ToonCharacter2D";

/**
 * Resolves bespoke illustrated sprite cutouts (extracted clean RGBA from art_v3/)
 * and adds organic noise2D acting motion, rim lighting, word-synced energy, and SVG FX.
 */
export const resolveActorSprite = (charDef: CharacterDef, pose: ActorPlacement): string | null => {
  if (pose.spriteSrc) return pose.spriteSrc;
  const isDread =
    pose.expr === "worried" ||
    pose.expr === "crying" ||
    pose.expr === "exhausted" ||
    pose.expr === "angry" ||
    pose.sweat;

  if (charDef.id === "you" || charDef.hair === "cap") {
    return isDread ? "art_v3/char_protagonist_dread.png" : "art_v3/char_protagonist_panic.png";
  }
  if (isDread && charDef.spriteDread) return charDef.spriteDread;
  if (charDef.spriteIdle) return charDef.spriteIdle;
  return null;
};

export const IllustratedActor: React.FC<{
  charDef: CharacterDef;
  pose: ActorPlacement;
  frame: number;
  shotStartFrame?: number;
  mouthOpen?: number;
  compact?: boolean;
}> = ({ charDef, pose, frame, shotStartFrame = 0, mouthOpen = 0, compact = false }) => {
  const { fps } = useVideoConfig();
  const sprite = resolveActorSprite(charDef, pose);

  if (!sprite || pose.facing === "back_shoulder") {
    return <ToonCharacter2D charDef={charDef} pose={pose} frame={frame} mouthOpen={mouthOpen} />;
  }

  const rel = Math.max(0, frame - shotStartFrame);
  const enterSpring = spring({
    frame: rel,
    fps,
    config: { damping: 14, stiffness: 185, mass: 0.72 },
  });

  const isPanic = pose.expr === "shock" || pose.expr === "worried" || pose.expr === "angry" || pose.sweat;
  const driftX = noise2D(`act_x_${charDef.id}`, frame * 0.032, 0) * (isPanic ? 7.5 : 3.5);
  const driftY = noise2D(`act_y_${charDef.id}`, 0, frame * 0.04) * (isPanic ? 5.5 : 4.2);
  const microTilt = noise2D(`act_r_${charDef.id}`, frame * 0.028, 7) * (isPanic ? 1.5 : 0.7);
  const speakBounce = mouthOpen > 0.1 ? -mouthOpen * 4.5 : 0;

  const isRedGlow = sprite.includes("dread") || pose.expr === "angry" || pose.expr === "worried";
  const glowColor = isRedGlow ? "rgba(244, 63, 94, 0.52)" : "rgba(56, 189, 248, 0.45)";
  const sizePx = compact ? 510 : 720;

  // Hand-drawn comic shock sparks via @remotion/paths evolvePath
  const sparkDraw = evolvePath(Math.min(1, interpolate(rel, [2, 18], [0, 1], { extrapolateRight: "clamp" })), "M 0 38 L 16 14 L 8 14 L 24 -8");

  return (
    <div
      style={{
        position: "relative",
        width: sizePx,
        height: sizePx,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        transform: `translate(${driftX}px, ${driftY + speakBounce + interpolate(enterSpring, [0, 1], [48, 0])}px) rotate(${microTilt}deg) scale(${interpolate(enterSpring, [0, 1], [0.94, 1])})`,
        transformOrigin: "bottom center",
        pointerEvents: "none",
      }}
    >
      {/* Dynamic backlight halo synced to phone / mood energy */}
      <div
        style={{
          position: "absolute",
          width: sizePx * 0.68,
          height: sizePx * 0.68,
          bottom: sizePx * 0.06,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${glowColor} 0%, rgba(0,0,0,0) 68%)`,
          opacity: 0.68 + 0.24 * Math.sin(frame * 0.22),
          pointerEvents: "none",
        }}
      />

      <Img
        src={staticFile(sprite)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "contain",
          objectPosition: "bottom center",
          maskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 82%, transparent 100%)",
          filter: `drop-shadow(0 18px 34px rgba(0,0,0,0.68))`,
        }}
      />

      {/* Animated @remotion/paths comic shock bolts on shock/dread */}
      {isPanic && (
        <svg
          width="110"
          height="90"
          viewBox="-10 -20 90 90"
          style={{
            position: "absolute",
            top: compact ? 38 : 66,
            right: compact ? 68 : 96,
            overflow: "visible",
          }}
        >
          <path
            d="M 0 38 L 16 14 L 8 14 L 24 -8"
            fill="none"
            stroke="#facc15"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={sparkDraw.strokeDasharray}
            strokeDashoffset={sparkDraw.strokeDashoffset}
          />
          <path
            d="M 32 42 L 50 26 L 44 22 L 60 8"
            fill="none"
            stroke="#f43f5e"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={sparkDraw.strokeDasharray}
            strokeDashoffset={sparkDraw.strokeDashoffset}
          />
        </svg>
      )}
    </div>
  );
};
