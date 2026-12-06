import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { noise2D } from "@remotion/noise";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "./fonts";
import manifestRaw from "./data/episode_manifest.json";
import { StoryShot, ViralEpisodeManifest } from "./types/episode";
import { Backdrop2D } from "./components/Backdrop2D";
import { IllustratedActor } from "./components/IllustratedActor";
import { CreamStatView, EmailCardView, MathForkView } from "./components/CreamCards";
import { EvidenceBoardView, ForensicReplayView } from "./components/ForensicAndEvidence";
import { CommentCardOverlay, PhoneUiView } from "./components/PhoneAndCommentUI";
import {
  ClimaxForkPills,
  CornerTagBadge,
  GhostPhoneOverlay,
  SpeechBubbleOverlay,
  SplitCompareView,
  TopTrackerHud,
  ViralCaptions2D,
  ZoomBubbleOverlay,
} from "./components/SpeechAndOverlay";

const manifest = manifestRaw as unknown as ViralEpisodeManifest;
const TRANSITION_FRAMES = 6;

const ShotStage: React.FC<{ shot: StoryShot }> = ({ shot }) => {
  const { fps } = useVideoConfig();
  const f = manifest.shots.length ? shot.startFrame + useCurrentFrame() : 0;
  const rel = Math.max(0, f - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const progress = Math.min(1, rel / dur);

  const z0 = shot.cameraZoom?.[0] ?? 1.02;
  const z1 = shot.cameraZoom?.[1] ?? 1.08;
  const px0 = shot.cameraPanX?.[0] ?? 0;
  const px1 = shot.cameraPanX?.[1] ?? 0;

  const activeWord = manifest.words.find((w) => f >= w.startFrame && f <= w.endFrame);
  const mouthOpen = activeWord ? 0.4 + 0.55 * Math.abs(Math.sin((f - activeWord.startFrame) * 0.9)) : 0;
  const wordKick = activeWord?.isHighlight
    ? spring({ frame: Math.max(0, f - activeWord.startFrame), fps, config: { damping: 14, stiffness: 260 } }) * 0.028
    : 0;

  // @remotion/noise organic handheld camera breathing + panic micro-tremor
  const isTense = shot.mood === "tense_crimson" || shot.template === "climax_fork";
  const shakeAmt = isTense ? 5.5 : 2.6;
  const camNoiseX = noise2D(`cx_${shot.id}`, f * 0.035, 0) * shakeAmt;
  const camNoiseY = noise2D(`cy_${shot.id}`, 0, f * 0.035) * shakeAmt;
  const camRoll = noise2D(`cr_${shot.id}`, f * 0.025, 4) * (isTense ? 0.65 : 0.3);

  const zoom = interpolate(progress, [0, 1], [z0, z1]) + wordKick;
  const panX = interpolate(progress, [0, 1], [px0, px1]) + camNoiseX;

  switch (shot.template) {
    case "cream_stat":
      return <CreamStatView shot={shot} frame={f} />;
    case "email_card":
      return <EmailCardView shot={shot} frame={f} />;
    case "math_fork":
      return <MathForkView shot={shot} frame={f} />;
    case "evidence_board":
      return <EvidenceBoardView shot={shot} frame={f} />;
    case "forensic_replay":
      return <ForensicReplayView shot={shot} frame={f} />;
    case "phone_ui":
      return <PhoneUiView shot={shot} frame={f} />;
    case "split_compare":
      return <SplitCompareView shot={shot} cast={manifest.cast} frame={f} />;
    case "comment_card":
    case "climax_fork":
    case "scene_character":
    default: {
      const hookPop = shot.topTitle
        ? spring({ frame: rel, fps, config: { damping: 10, stiffness: 240 } })
        : 1;
      return (
        <div
          style={{
            position: "absolute",
            inset: 0,
            transform: `translate(${panX}px, ${camNoiseY}px) rotate(${camRoll}deg) scale(${zoom})`,
            transformOrigin: "center center",
            backgroundColor: "#090711",
          }}
        >
          <Backdrop2D
            kind={shot.backdrop ?? "bedroom"}
            backdropImage={shot.backdropImage}
            backdropVideo={shot.backdropVideo}
            mood={shot.mood ?? "dark_moody"}
            frame={f}
          />

          {shot.topTitle && (
            <div
              style={{
                position: "absolute",
                top: 158,
                left: 84,
                right: 84,
                textAlign: "center",
                zIndex: 18,
                transform: `scale(${interpolate(hookPop, [0, 1], [0.92, 1])})`,
              }}
            >
              {shot.topTitle.eyebrow && (
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 22,
                    fontWeight: 700,
                    letterSpacing: 5,
                    color: "#cbd5e1",
                    marginBottom: 8,
                  }}
                >
                  {shot.topTitle.eyebrow}
                </div>
              )}
              <div
                style={{
                  fontFamily: FONT_DISPLAY,
                  fontSize: 80,
                  fontWeight: 700,
                  color: "#ffffff",
                  letterSpacing: -1,
                  textShadow: "0 10px 30px rgba(0,0,0,0.85)",
                  lineHeight: 1.03,
                }}
              >
                {shot.topTitle.headline}
              </div>
            </div>
          )}

          {(shot.actors ?? []).map((pose, idx) => {
            const cDef = manifest.cast[pose.castId] ?? Object.values(manifest.cast)[0];
            if (!cDef) return null;
            const isBack = pose.facing === "back_shoulder";
            const baseBottom = isBack ? -20 : shot.template === "climax_fork" ? 360 : 195;
            const leftPct = 50 + (pose.x ?? 0);
            const topShift = (pose.y ?? 0) * 10;
            const sc = pose.scale ?? 1.0;

            return (
              <div
                key={`${pose.castId}_${idx}`}
                style={{
                  position: "absolute",
                  left: `${leftPct}%`,
                  bottom: baseBottom - topShift,
                  transform: `translateX(-50%) scale(${sc})`,
                  transformOrigin: "bottom center",
                  zIndex: isBack ? 23 : 15 + idx,
                }}
              >
                <IllustratedActor
                  charDef={cDef}
                  pose={pose}
                  frame={f}
                  shotStartFrame={shot.startFrame}
                  mouthOpen={mouthOpen}
                />
              </div>
            );
          })}

          <ZoomBubbleOverlay shot={shot} frame={f} />
          <SpeechBubbleOverlay shot={shot} frame={f} />
          <CornerTagBadge shot={shot} frame={f} />
          <GhostPhoneOverlay shot={shot} frame={f} />
          {shot.template === "comment_card" && <CommentCardOverlay shot={shot} frame={f} />}
          {shot.template === "climax_fork" && <ClimaxForkPills shot={shot} frame={f} />}
        </div>
      );
    }
  }
};

export const ViralShortScene: React.FC = () => {
  const f = useCurrentFrame();
  const shot =
    manifest.shots.find((s) => f >= s.startFrame && f < s.endFrame) ??
    manifest.shots[manifest.shots.length - 1];

  const isLight =
    shot.captionTheme === "light_bg" ||
    shot.template === "cream_stat" ||
    shot.template === "email_card" ||
    shot.template === "math_fork" ||
    shot.template === "evidence_board";

  // Subtle 2-frame optical impact flash at major shock turns
  const cutRel = f - shot.startFrame;
  const showImpactFlash =
    cutRel >= 0 &&
    cutRel <= 2 &&
    (shot.transition === "flash" ||
      shot.mood === "tense_crimson" ||
      shot.template === "climax_fork" ||
      shot.template === "email_card" ||
      shot.template === "evidence_board");

  return (
    <AbsoluteFill style={{ backgroundColor: "#090711", overflow: "hidden", fontFamily: FONT_UI }}>
      <TransitionSeries>
        {manifest.shots.map((s, idx) => {
          const baseDur = Math.max(12, s.endFrame - s.startFrame);
          const hasNext = idx < manifest.shots.length - 1;
          const nextShot = hasNext ? manifest.shots[idx + 1] : null;
          // Zero-drift audio sync: extend outgoing clip by TRANSITION_FRAMES so next clip starts cleanly at exact startFrame!
          const seqDur = hasNext ? baseDur + TRANSITION_FRAMES : baseDur;

          let presentation = null as any;
          if (nextShot) {
            const tr = nextShot.transition ?? (idx % 3 === 1 ? "wipe" : "slide_left");
            if (tr === "wipe") {
              presentation = wipe({ direction: "from-left" });
            } else if (tr === "slide_up") {
              presentation = slide({ direction: "from-bottom" });
            } else if (tr === "slide_left") {
              presentation = slide({ direction: idx % 2 === 0 ? "from-right" : "from-left" });
            }
          }

          return (
            <React.Fragment key={s.id}>
              <TransitionSeries.Sequence durationInFrames={seqDur}>
                <ShotStage shot={s} />
              </TransitionSeries.Sequence>
              {hasNext && presentation && (
                <TransitionSeries.Transition
                  presentation={presentation}
                  timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
                />
              )}
            </React.Fragment>
          );
        })}
      </TransitionSeries>

      {showImpactFlash && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: shot.template === "email_card" ? "#ffffff" : "#f43f5e",
            opacity: interpolate(cutRel, [0, 2], [0.22, 0]),
            pointerEvents: "none",
            zIndex: 35,
          }}
        />
      )}

      <TopTrackerHud shot={shot} />
      <ViralCaptions2D pages={manifest.captionPages} frame={f} lightMode={isLight} />
      {manifest.audioMixFile && <Audio src={staticFile(manifest.audioMixFile)} volume={1.0} />}
    </AbsoluteFill>
  );
};
