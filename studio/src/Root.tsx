import React from "react";
import { Composition } from "remotion";
import { ToonShortMaster } from "./ToonShortScene";
import { FernStyleTest } from "./FernTestScene";
import { FernMasterScene } from "./fern/FernMasterScene";
import { FernCoverScene } from "./fern/FernCoverScene";
import { FernEpisodeManifest } from "./fern/types";
import manifestRaw from "./data/episode_manifest.json";
import fernManifestRaw from "./data/fern_test_manifest.json";
import fernMasterRaw from "./data/fern_master_manifest.json";
import { EpisodeManifest } from "./types/episode";

const manifest = manifestRaw as unknown as EpisodeManifest;
const fernManifest = fernManifestRaw as { totalFrames: number; fps: number };
const fernMaster = fernMasterRaw as unknown as FernEpisodeManifest;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ToonShortMaster"
        component={ToonShortMaster}
        durationInFrames={Math.max(30, manifest.totalFrames)}
        fps={manifest.fps || 30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FernStyleTest"
        component={FernStyleTest}
        durationInFrames={Math.max(30, fernManifest.totalFrames || 186)}
        fps={fernManifest.fps || 30}
        width={1080}
        height={1920}
      />
      <Composition
        id="FernMaster"
        component={FernMasterScene}
        durationInFrames={Math.max(30, fernMaster.totalFrames || 181)}
        fps={fernMaster.fps || 30}
        width={1080}
        height={1920}
        defaultProps={{ manifest: fernMaster }}
        calculateMetadata={({ props }) => {
          const m = (props as { manifest?: FernEpisodeManifest })?.manifest ?? fernMaster;
          return {
            durationInFrames: Math.max(30, m.totalFrames || 181),
            fps: m.fps || 30,
          };
        }}
      />
      <Composition
        id="FernCover"
        component={FernCoverScene}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ manifest: fernMaster }}
      />
    </>
  );
};
