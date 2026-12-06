import React from "react";
import { AbsoluteFill } from "remotion";
import { FERN_FONTS, ensureFernFontsLoaded } from "./fonts";
import { NoirPuppet2D } from "./puppet2d";
import { NoirBackdrop2D } from "./stages2d/NoirBackdrop2D";
import { FernEpisodeManifest } from "./types";

ensureFernFontsLoaded();

export const FernCoverScene: React.FC<{ manifest: FernEpisodeManifest }> = ({ manifest }) => {
  const shot = manifest.shots?.[0];
  const epNum = manifest.episodeNumber ?? 1;
  const partBadge = `PART ${String(epNum).padStart(2, "0")}`;
  const headline = (manifest.coverHeadline || manifest.title || "THE MISSING FILE").toUpperCase();

  if (!shot) {
    return <AbsoluteFill style={{ backgroundColor: "#05070c" }} />;
  }

  const heroId = shot.speakerCastId || shot.actors?.[0]?.castId;
  const heroChar = (heroId && manifest.cast?.[heroId]) || Object.values(manifest.cast || {})[0];
  const moodRim =
    shot.mood === "crimson_alert"
      ? "rgba(239,68,68,0.34)"
      : shot.mood === "amber_street"
        ? "rgba(245,158,11,0.32)"
        : "rgba(56,189,248,0.32)";

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070c", fontFamily: FERN_FONTS.sans }}>
      {/* Moody 2.5D Noir Environment Backdrop (clean ambient walls, zero leaked screenData text) */}
      <NoirBackdrop2D
        set={shot.set}
        mood={shot.mood}
        cameraPreset="low_hero"
        frame={18}
        relFrame={18}
        screenData={null}
      />

      {/* Dramatic Rim Spotlight Behind Hero Portrait */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 410,
          width: 780,
          height: 780,
          transform: "translateX(-50%)",
          background: `radial-gradient(circle, ${moodRim} 0%, transparent 66%)`,
          pointerEvents: "none",
        }}
      />

      {/* Graphic-Novel Close-Up Hero Character */}
      {heroChar && (
        <div
          style={{
            position: "absolute",
            left: "50%",
            bottom: 430,
            width: 780,
            height: 1020,
            transform: "translateX(-50%)",
            pointerEvents: "none",
          }}
        >
          <NoirPuppet2D
            character={heroChar}
            expression={shot.expression || (shot.mood === "crimson_alert" ? "shocked" : "suspicious")}
            poseGesture={shot.expression === "shocked" ? "hands_raised_shock" : "hand_on_chin"}
            framing="closeup"
            mood={shot.mood}
            frame={18}
            accessoryOverride="none"
            width={780}
            height={1020}
          />
        </div>
      )}

      {/* Dark Scrim for High-CTR 9:16 & 1:1 Center-Crop Contrast */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(5,7,12,0.48) 0%, rgba(5,7,12,0.08) 30%, rgba(5,7,12,0.34) 55%, rgba(5,7,12,0.94) 76%, rgba(5,7,12,0.99) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* 1:1 Center-Crop Safe Poster Typography (y: 420..1500) */}
      <div
        style={{
          position: "absolute",
          left: 88,
          right: 88,
          bottom: 440,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 16,
          zIndex: 20,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            backgroundColor: "#ff4d00",
            color: "#ffffff",
            padding: "8px 24px",
            borderRadius: 6,
            fontFamily: FERN_FONTS.display,
            fontSize: 42,
            fontWeight: 900,
            letterSpacing: "0.06em",
            boxShadow: "0 14px 36px rgba(255,77,0,0.45)",
          }}
        >
          {partBadge}
        </div>

        <div
          style={{
            fontFamily: FERN_FONTS.display,
            fontSize: headline.length > 26 ? 88 : 106,
            fontWeight: 900,
            lineHeight: 0.94,
            letterSpacing: "-0.02em",
            color: "#f8fafc",
            textShadow: "0 10px 36px rgba(0,0,0,0.95), 0 3px 8px rgba(0,0,0,0.95)",
            maxWidth: 900,
          }}
        >
          {headline}
        </div>

        {manifest.title && manifest.title.trim().toUpperCase() !== headline.trim() && (
          <div
            style={{
              fontFamily: FERN_FONTS.mono,
              fontSize: 22,
              fontWeight: 600,
              letterSpacing: "0.14em",
              color: "rgba(226,232,240,0.88)",
              backgroundColor: "rgba(9,13,22,0.78)",
              border: "1px solid rgba(255,255,255,0.18)",
              padding: "6px 18px",
              borderRadius: 4,
            }}
          >
            {manifest.title.toUpperCase().slice(0, 34)}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
