import React from 'react';
import { Composition } from 'remotion';
import { JungleWalk } from './compositions/JungleWalk';
import { CinematicJungleWalk } from './compositions/CinematicJungleWalk';
import { RobloxReel } from './compositions/RobloxReel';
import { DilemmaReel } from './compositions/DilemmaReel';
import { DilemmaReelV4 } from './compositions/DilemmaReelV4';
import { DilemmaReelV5 } from './compositions/DilemmaReelV5';
import { DilemmaReelV6 } from './compositions/DilemmaReelV6';
import { DilemmaReelV7 } from './compositions/DilemmaReelV7';
import { DilemmaReelV8 } from './compositions/DilemmaReelV8';
import { DoublersDilemmaFilm } from './compositions/DoublersDilemmaFilm';
import { DilemmaMasterpieceV10 } from './compositions/DilemmaMasterpieceV10';
import { DilemmaMasterpieceV11 } from './compositions/DilemmaMasterpieceV11';
import { DilemmaMasterpieceV12 } from './compositions/DilemmaMasterpieceV12';
import { DilemmaMasterpieceV13 } from './compositions/DilemmaMasterpieceV13';
import { ZeroSumCardReel } from './compositions/ZeroSumCardReel';
import { CinematicSceneTest } from './compositions/CinematicSceneTest';
import { JohnAnimatedEpisode } from './compositions/JohnAnimatedEpisode';
import { DoubleTomorrowMaster } from './compositions/DoubleTomorrowMaster';
import { EpisodeMasterComposition } from './compositions/EpisodeMasterComposition';
import { Episode2Composition } from './compositions/Episode2Composition';
import { Episode3Composition } from './compositions/Episode3Composition';
import { LifeTransferComposition } from './compositions/LifeTransferComposition';
import { CyberpunkTimeBrokerComposition } from './compositions/CyberpunkTimeBrokerComposition';
import { ZeroHourMasterComposition } from './compositions/ZeroHourMasterComposition';
import { RamayanaEpicMaster } from './epic_engine/RamayanaEpicMaster';
import { TacticalMasterPilot } from './tactical_studio/TacticalMasterPilot';
import { UniversalReelEngine } from './tactical_studio/UniversalReelEngine';
import tsTactical from './data/tactical_timestamps.json';
import { calculateJungleWalkMetadata, JungleWalkProps } from './utils/metadataCalculator';
import { defaultSceneConfig } from './data/sceneConfig';

export const RemotionVideo = () => {
  return (
    <>
      <Composition
        id="TacticalMasterPilotV2"
        component={UniversalReelEngine}
        durationInFrames={Math.round(((tsTactical as any)?.totalDuration || 47.0) * 30 + 15)}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TacticalMasterPilot"
        component={TacticalMasterPilot}
        durationInFrames={Math.round(((tsTactical as any)?.totalDuration || 47.0) * 30 + 15)}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="RamayanaEpicMaster"
        component={RamayanaEpicMaster}
        durationInFrames={1595}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ZeroHourMaster"
        component={ZeroHourMasterComposition}
        durationInFrames={1274}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="TimeBrokerMaster"
        component={CyberpunkTimeBrokerComposition}
        durationInFrames={1373}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="LifeTransferMaster"
        component={LifeTransferComposition}
        durationInFrames={1272}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Episode3Master"
        component={Episode3Composition}
        durationInFrames={1400}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Episode2Master"
        component={Episode2Composition}
        durationInFrames={1535}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="EpisodeMaster"
        component={EpisodeMasterComposition}
        durationInFrames={1200}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DoubleTomorrowMaster"
        component={DoubleTomorrowMaster}
        durationInFrames={1200}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="JohnAnimatedEpisode"
        component={JohnAnimatedEpisode}
        durationInFrames={2500}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="CinematicSceneTest"
        component={CinematicSceneTest}
        durationInFrames={90}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ZeroSumCardReel"
        component={ZeroSumCardReel}
        durationInFrames={2500}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaMasterpieceV13"
        component={DilemmaMasterpieceV13}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaMasterpieceV12"
        component={DilemmaMasterpieceV12}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaMasterpieceV11"
        component={DilemmaMasterpieceV11}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaMasterpieceV10"
        component={DilemmaMasterpieceV10}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DoublersDilemmaFilm"
        component={DilemmaMasterpieceV10}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReelV9"
        component={DoublersDilemmaFilm}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReelV8"
        component={DilemmaReelV8}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReelV7"
        component={DilemmaReelV7}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReelV6"
        component={DilemmaReelV6}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReelV5"
        component={DilemmaReelV5}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReelV4"
        component={DilemmaReelV4}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="DilemmaReel"
        component={DilemmaReel}
        durationInFrames={1290}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition<JungleWalkProps>
        id="RobloxReel"
        component={RobloxReel}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          sceneConfig: defaultSceneConfig,
          fps: 30,
          width: 1080,
          height: 1920,
        }}
        calculateMetadata={calculateJungleWalkMetadata}
      />
      <Composition<JungleWalkProps>
        id="CinematicJungleWalk"
        component={CinematicJungleWalk}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          sceneConfig: defaultSceneConfig,
          fps: 30,
          width: 1920,
          height: 1080,
        }}
        calculateMetadata={calculateJungleWalkMetadata}
      />
      <Composition<JungleWalkProps>
        id="JungleWalk"
        component={JungleWalk}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          sceneConfig: defaultSceneConfig,
          fps: 30,
          width: 1920,
          height: 1080,
        }}
        calculateMetadata={calculateJungleWalkMetadata}
      />
    </>
  );
};
