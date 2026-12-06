import React from "react";
import { Composition } from "remotion";
import { ViralShortScene } from "./ViralShortScene";
import manifestRaw from "./data/episode_manifest.json";
import { ViralEpisodeManifest } from "./types/episode";

const manifest = manifestRaw as unknown as ViralEpisodeManifest;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ViralReelMaster"
      component={ViralShortScene}
      durationInFrames={Math.max(30, manifest.totalFrames)}
      fps={manifest.fps || 30}
      width={manifest.width || 1080}
      height={manifest.height || 1920}
    />
  );
};
