import React from 'react';
import {
  Sequence,
  Audio,
  staticFile,
} from 'remotion';
import { EpisodeSpec } from '../types/episodeSchema';
import { ViewportLayout } from '../components/layout/ViewportLayout';
import { CameraKineticRig } from '../components/layout/CameraKineticRig';
import { TopHudBar } from '../components/viral/ViralStoryEngine';
import {
  CharacterStage,
  DeviceLockscreenStage,
  InfographicCounterStage,
  MathComparisonStage,
  BinaryPollEndingStage,
  DeterministicCaptions,
} from '../components/primitives/ScenePrimitives';
import { CaptionPage } from '../utils/captionEngine';

export interface EpisodeEngineProps {
  spec: EpisodeSpec;
  captionPages: CaptionPage[];
}

/**
 * EPISODE ENGINE: Generalized, Data-Driven Remotion Composition
 * Binds any EpisodeSpec JSON + CaptionPage[] into a frame-accurate, living master video.
 */
export const EpisodeEngine: React.FC<EpisodeEngineProps> = ({ spec, captionPages }) => {
  const fps = spec.fps || 30;
  const totalFrames = Math.round(spec.totalDurationSec * fps);

  return (
    <ViewportLayout
      // ==============================================================
      // ZONE A: TOP HUD SAFE ZONE (Synchronized to Beat States)
      // ==============================================================
      hudSlot={
        <>
          {spec.beats.map((beat) => {
            if (!beat.hudState || !beat.hudState.visible) return null;
            const fromFrame = Math.round(beat.startSec * fps);
            const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));

            return (
              <Sequence key={`hud-${beat.id}`} from={fromFrame} durationInFrames={durationFrames}>
                <TopHudBar
                  mode="double_tomorrow"
                  col1Label={beat.hudState.col1.label}
                  col1Val={beat.hudState.col1.value}
                  col2Label={beat.hudState.col2.label}
                  col2Val={beat.hudState.col2.value}
                  col3Label={beat.hudState.col3?.label}
                  col3Val={beat.hudState.col3?.value}
                  popBadge={beat.hudState.popBadge}
                />
              </Sequence>
            );
          })}
        </>
      }
      // ==============================================================
      // ZONE B: PRIMARY VISUAL STAGE (Camera Kinetics & Progressive Life)
      // ==============================================================
      stageSlot={
        <>
          {spec.beats.map((beat, idx) => {
            const fromFrame = Math.round(beat.startSec * fps);
            const durationFrames = Math.max(1, Math.round((beat.endSec - beat.startSec) * fps));
            const scene = beat.visualScene;
            const isCutaway =
              scene.type === 'math_comparison_cards' ||
              scene.type === 'infographic_counter' ||
              scene.type === 'binary_poll_ending';

            return (
              <Sequence key={`stage-${beat.id}`} from={fromFrame} durationInFrames={durationFrames}>
                {/* Continuous Camera Push / Pull Rig (Zero Frozen Frames) */}
                <CameraKineticRig
                  durationInFrames={durationFrames}
                  mode={isCutaway ? 'pull_out' : idx % 2 === 0 ? 'push_in' : 'drift_up'}
                  maxScale={isCutaway ? 1.05 : 1.07}
                >
                  {scene.type === 'character_stage' && (
                    <CharacterStage
                      characterId={scene.characterId}
                      environment={scene.environment}
                      environmentProps={(scene as any).environmentProps}
                      expression={scene.expression}
                      prop={scene.prop}
                      floatingDeltaText={scene.floatingDeltaText}
                      characterBadge={scene.characterBadge}
                      floatingBadges={beat.floatingBadges}
                      shotAngle={(scene as any).shotAngle}
                      lookX={(scene as any).lookX}
                      lookY={(scene as any).lookY}
                      useRig25D={(scene as any).useRig25D ?? true}
                    />
                  )}

                  {scene.type === 'device_lockscreen' && (
                    <DeviceLockscreenStage
                      timeText={scene.timeText}
                      appTitle={scene.appTitle}
                      notificationHeader={scene.notificationHeader}
                      notificationBody={scene.notificationBody}
                      accentColor={scene.accentColor}
                      iconSymbol={scene.iconSymbol}
                    />
                  )}

                  {scene.type === 'infographic_counter' && (
                    <InfographicCounterStage
                      theme={scene.theme}
                      topKicker={scene.topKicker}
                      headlineLabel={scene.headlineLabel}
                      giantValue={scene.giantValue}
                      blockCount={scene.blockCount}
                      stampText={scene.stampText}
                    />
                  )}

                  {scene.type === 'math_comparison_cards' && (
                    <MathComparisonStage
                      headerText={scene.headerText}
                      cardA={scene.cardA}
                      cardB={scene.cardB}
                    />
                  )}

                  {scene.type === 'binary_poll_ending' && (
                    <BinaryPollEndingStage
                      questionHeader={scene.questionHeader}
                      optionA={scene.optionA}
                      optionB={scene.optionB}
                      ctaText={scene.ctaText}
                    />
                  )}
                </CameraKineticRig>
              </Sequence>
            );
          })}
        </>
      }
      // ==============================================================
      // ZONE C: DETERMINISTIC CAPTION STREAM (Zone C)
      // ==============================================================
      captionSlot={<DeterministicCaptions pages={captionPages} />}
    >
      {/* ============================================================ */}
      {/* 0. AUDIO LAYER: Narration + Continuous Music Bed + Micro SFX */}
      {/* ============================================================ */}
      {/* A. Master Voiceover Narration */}
      <Audio src={staticFile(spec.audioFile)} volume={1.0} />

      {/* B. Continuous Looped Dark Synth Tension Bed (100% of video duration) */}
      <Audio src={staticFile('audio/sfx/dark_tension_bed.wav')} volume={0.22} />

      {/* C. Climax 110 BPM Sub-Bass Heartbeat & Clock Tick Layer (Climax Decision) */}
      <Sequence from={790} durationInFrames={Math.max(1, totalFrames - 790)}>
        <Audio src={staticFile('audio/sfx/climax_tension_loop.wav')} volume={0.38} />
      </Sequence>

      {/* D. Declarative SFX Cues */}
      {spec.beats.map((beat) =>
        beat.sfxCues.map((cue, idx) => {
          const cueFromFrame = Math.round((beat.startSec + cue.offsetSec) * fps);
          const durationFrames = 35;
          return (
            <Sequence
              key={`sfx-${beat.id}-${idx}`}
              from={cueFromFrame}
              durationInFrames={durationFrames}
            >
              <Audio
                src={staticFile(`audio/sfx/${cue.sfxId}.wav`)}
                volume={cue.volume ?? 0.8}
              />
            </Sequence>
          );
        })
      )}
    </ViewportLayout>
  );
};
