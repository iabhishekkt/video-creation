import React, { useState } from "react";
import { AbsoluteFill, Easing, Img, Video, interpolate, spring, useVideoConfig } from "remotion";
import { AnimatedAtmosphereOverlay, AnimatedStoryScene } from "./AnimatedStoryScene";
import { AnimatedChartCard } from "./cutaways/AnimatedChartCard";
import { DocumentCard } from "./cutaways/DocumentCard";
import { MediaPlayerCard } from "./cutaways/MediaPlayerCard";
import { PolaroidOutroCard } from "./cutaways/PolaroidOutroCard";
import { FERN_FONTS } from "./fonts";
import { resolveFernAsset } from "./stageMeta";
import { CameraMotion, FernEpisodeManifest, FernShotSpec } from "./types";

const MOOD_GRADES: Record<string, { filter: string; bg: string; accent: string }> = {
  noir_cyan: {
    filter: "contrast(1.08) saturate(0.95)",
    bg: "radial-gradient(circle at 50% 35%, #0f2537 0%, #070b12 72%, #030407 100%)",
    accent: "#38bdf8",
  },
  mythic_gold: {
    filter: "contrast(1.06) saturate(1.12)",
    bg: "radial-gradient(circle at 50% 35%, #2b1d07 0%, #120b03 72%, #050301 100%)",
    accent: "#fbbf24",
  },
  harsh_fluorescent: {
    filter: "contrast(1.12) saturate(0.85)",
    bg: "radial-gradient(circle at 50% 35%, #1e293b 0%, #0b111b 75%, #05070c 100%)",
    accent: "#a3e635",
  },
  pastel_comedy: {
    filter: "contrast(1.02) saturate(1.12) brightness(1.04)",
    bg: "radial-gradient(circle at 50% 35%, #3b2646 0%, #181122 75%, #0b0812 100%)",
    accent: "#f472b6",
  },
  crimson_alert: {
    filter: "contrast(1.14) saturate(1.12)",
    bg: "radial-gradient(circle at 50% 35%, #3b0a0a 0%, #140507 75%, #060203 100%)",
    accent: "#ef4444",
  },
};

function getCameraMotionTransform(motion: CameraMotion | undefined, progress: number, relFrame: number): string {
  switch (motion) {
    case "crash_zoom": {
      const t = Math.min(1, relFrame / 10);
      const s = interpolate(t, [0, 1], [1.24, 1.0], { easing: Easing.out(Easing.cubic) });
      return `scale(${s.toFixed(4)})`;
    }
    case "pan_left": {
      const x = interpolate(progress, [0, 1], [32, -32]);
      return `scale(1.12) translateX(${x.toFixed(2)}px)`;
    }
    case "pan_right": {
      const x = interpolate(progress, [0, 1], [-32, 32]);
      return `scale(1.12) translateX(${x.toFixed(2)}px)`;
    }
    case "handheld_shake": {
      const dx = Math.sin(relFrame * 1.15) * 5.5;
      const dy = Math.cos(relFrame * 0.92) * 4.5;
      return `scale(1.08) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    }
    case "static":
    case "static_cut":
      return "scale(1.0)";
    case "slow_push":
    default: {
      const s = interpolate(progress, [0, 1], [1.0, 1.12]);
      return `scale(${s.toFixed(4)})`;
    }
  }
}

export type StageRouterProps = {
  shot: FernShotSpec;
  manifest: FernEpisodeManifest;
  resolvedIdx: number;
  frame: number;
  relFrame: number;
  durFrames: number;
  isSpeaking?: boolean;
  speechAmp?: number;
};

export const StageRouter: React.FC<StageRouterProps> = ({
  shot,
  manifest,
  resolvedIdx,
  frame,
  relFrame,
  durFrames,
  isSpeaking = false,
  speechAmp = 0,
}) => {
  const { fps } = useVideoConfig();
  const [brokenSceneUrl, setBrokenSceneUrl] = useState<string>("");

  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));
  const gradeSpec = MOOD_GRADES[shot.moodGrade || "mythic_gold"] || MOOD_GRADES.noir_cyan;
  const rawMode = shot.visualMode || "ai_scene";
  const mode = rawMode === "generated_scene" ? "ai_scene" : rawMode === "3d_stage" ? "legacy_2d" : rawMode;
  const motionTransform = getCameraMotionTransform(shot.cameraMotion, progress, relFrame);
  const rawUrl = shot.sceneAssetUrl || "";
  const isSvgVectorAsset =
    !rawUrl ||
    /\.svg(\?|$)/i.test(rawUrl) ||
    rawUrl.startsWith("data:image/svg+xml");
  const useLiveRasterImg = Boolean(rawUrl && !isSvgVectorAsset && brokenSceneUrl !== rawUrl);

  const prevShot = resolvedIdx > 0 ? manifest.shots?.[resolvedIdx - 1] : null;
  const shotGroupChanged = Boolean(prevShot && prevShot.shotGroupId !== shot.shotGroupId);
  const crossfadeOpacity =
    shotGroupChanged && relFrame < 3
      ? interpolate(relFrame, [0, 3], [0.9, 1], { extrapolateRight: "clamp" })
      : 1;

  const cardPop = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.7 },
  });

  const overlay = shot.overlayData || {};
  const artBible = manifest.worldStyleBible;
  const isGoldMood =
    (shot.moodGrade || shot.mood || "").includes("gold") ||
    (shot.moodGrade || "").includes("myth") ||
    /kurukshetra|vedic|gita|myth|gold|temple/i.test(`${artBible?.artDirection || ""} ${shot.sceneDirective || ""}`);
  const isCrimsonMood = (shot.moodGrade || shot.mood || "").includes("crimson");

  return (
    <AbsoluteFill style={{ filter: gradeSpec.filter, background: gradeSpec.bg }}>
      {/* STORY-MOULDED ANIMATED SCENE & I2V VIDEO CLIP */}
      {(mode === "ai_scene" || mode === "video_clip" || mode === "legacy_2d") && (
        <AbsoluteFill style={{ overflow: "hidden", opacity: crossfadeOpacity }}>
          {mode === "video_clip" && shot.clipVideoUrl ? (
            <Video
              src={resolveFernAsset(shot.clipVideoUrl)}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : mode === "legacy_2d" ? (
            <AnimatedStoryScene
              shot={shot}
              manifest={manifest}
              resolvedIdx={resolvedIdx}
              frame={frame}
              relFrame={relFrame}
              durFrames={durFrames}
              isSpeaking={isSpeaking}
              speechAmp={speechAmp}
            />
          ) : useLiveRasterImg ? (
            <>
              <Img
                src={resolveFernAsset(rawUrl)}
                onError={() => setBrokenSceneUrl(rawUrl)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: motionTransform,
                }}
              />
              <AnimatedAtmosphereOverlay frame={frame} isGoldMythic={isGoldMood} isCrimson={isCrimsonMood} />
            </>
          ) : (
            <AbsoluteFill
              style={{
                background: gradeSpec.bg,
                justifyContent: "center",
                alignItems: "center",
                padding: "160px 88px 360px",
              }}
            >
              <div
                style={{
                  maxWidth: 760,
                  borderRadius: 22,
                  border: "1.5px solid rgba(255,255,255,0.14)",
                  backgroundColor: "rgba(9,13,22,0.78)",
                  backdropFilter: "blur(12px)",
                  padding: "32px 36px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontFamily: FERN_FONTS.mono,
                    fontSize: 18,
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    color: gradeSpec.accent,
                    marginBottom: 12,
                  }}
                >
                  {(shot.shotGroupId || `SG_${resolvedIdx + 1}`).toUpperCase()} · {shot.shotScale?.replace(/_/g, " ").toUpperCase() || "STORY SCENE"}
                </div>
                <div
                  style={{
                    fontFamily: FERN_FONTS.sans,
                    fontSize: 32,
                    fontWeight: 700,
                    color: "#f8fafc",
                    lineHeight: 1.32,
                  }}
                >
                  Approve Cast &amp; Click Generate All Story Scenes
                </div>
                <div
                  style={{
                    fontFamily: FERN_FONTS.sans,
                    fontSize: 22,
                    color: "#94a3b8",
                    marginTop: 12,
                    lineHeight: 1.38,
                  }}
                >
                  {shot.sceneDirective || shot.scenePrompt || "Waiting for real 9:16 keyframe render"}
                </div>
              </div>
            </AbsoluteFill>
          )}

          {/* Soft cinematic vignette for HUD & caption legibility */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(4,6,11,0.52) 0%, rgba(4,6,11,0.03) 26%, rgba(4,6,11,0.06) 64%, rgba(4,6,11,0.8) 100%)",
              pointerEvents: "none",
            }}
          />
        </AbsoluteFill>
      )}

      {/* MEDIA PLAYER CUTAWAY */}
      {mode === "media_player" && (
        <MediaPlayerCard
          data={shot.mediaPlayerData}
          backdropUrl={rawUrl}
          frame={frame}
          relFrame={relFrame}
          durFrames={durFrames}
          fallbackTitle={manifest.title}
        />
      )}

      {/* ANIMATED STAT / RANK CHART CUTAWAY */}
      {mode === "stat_chart" && (
        <AnimatedChartCard
          data={shot.chartData}
          relFrame={relFrame}
          durFrames={durFrames}
          fallbackTitle={manifest.title}
        />
      )}

      {/* EDITORIAL DOCUMENT / EMAIL CUTAWAY */}
      {mode === "document_card" && (
        <DocumentCard
          data={shot.documentData}
          relFrame={relFrame}
          fallbackText={shot.sceneDirective || shot.scenePrompt}
          fallbackHeader={shot.hudHeader || manifest.title}
        />
      )}

      {/* POLAROID ENGAGEMENT OUTRO */}
      {mode === "polaroid_outro" && (
        <PolaroidOutroCard
          data={shot.polaroidData}
          imageUrl={rawUrl}
          relFrame={relFrame}
          fallbackQuestion={shot.sceneDirective || shot.scenePrompt}
          fallbackCaption={manifest.title}
        />
      )}

      {/* NATIVE MOBILE PHONE UI */}
      {mode === "phone_ui" && (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: "210px 96px 420px",
            background: "radial-gradient(circle at 50% 42%, #131c2e 0%, #05070c 85%)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 820,
              backgroundColor: "#0e131f",
              border: "1.5px solid rgba(255,255,255,0.16)",
              borderRadius: 34,
              padding: "28px 28px 32px",
              boxShadow: "0 30px 70px rgba(0,0,0,0.72)",
              transform: `scale(${(0.94 + cardPop * 0.06).toFixed(4)})`,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: 14 }}>
              <span style={{ fontFamily: FERN_FONTS.mono, fontSize: 18, color: gradeSpec.accent, fontWeight: 700 }}>
                {overlay.topPill || shot.hudHeader || shot.hudLeft || "MESSAGES"}
              </span>
              <span style={{ fontFamily: FERN_FONTS.mono, fontSize: 16, color: "#94a3b8" }}>
                {shot.hudRight || "NOW"}
              </span>
            </div>

            {(overlay.phoneMessages || shot.storyInsert?.messages || [{ sender: "Unknown", text: shot.sceneDirective || shot.scenePrompt || "Check your messages.", incoming: true }])
              .slice(0, 4)
              .map((m, mi) => {
                const appear = spring({ frame: Math.max(0, relFrame - mi * 6), fps, config: { damping: 15, stiffness: 220 } });
                return (
                  <div
                    key={mi}
                    style={{
                      alignSelf: m.incoming ? "flex-start" : "flex-end",
                      maxWidth: "84%",
                      backgroundColor: m.incoming ? "#1e293b" : "#2563eb",
                      color: "#f8fafc",
                      borderRadius: 20,
                      padding: "16px 20px",
                      opacity: appear,
                      transform: `translateY(${((1 - appear) * 18).toFixed(1)}px)`,
                    }}
                  >
                    <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 14, color: "rgba(255,255,255,0.65)", marginBottom: 4 }}>
                      {m.sender}
                    </div>
                    <div style={{ fontFamily: FERN_FONTS.sans, fontSize: 28, fontWeight: 600, lineHeight: 1.3 }}>
                      {m.text}
                    </div>
                  </div>
                );
              })}
          </div>
        </AbsoluteFill>
      )}

      {/* KINETIC EDITORIAL STAMP / CARD */}
      {mode === "kinetic_stamp" && (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: "180px 96px 420px",
            backgroundColor: "#f3efe4",
          }}
        >
          <div
            style={{
              maxWidth: 840,
              textAlign: "center",
              transform: `scale(${(0.9 + cardPop * 0.1).toFixed(4)})`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 18,
            }}
          >
            {(overlay.topPill || shot.hudHeader || shot.hudLeft) && (
              <span
                style={{
                  backgroundColor: "#111827",
                  color: "#f3efe4",
                  fontFamily: FERN_FONTS.mono,
                  fontSize: 20,
                  fontWeight: 700,
                  letterSpacing: 2,
                  padding: "8px 18px",
                  borderRadius: 8,
                }}
              >
                {overlay.topPill || shot.hudHeader || shot.hudLeft}
              </span>
            )}
            <div
              style={{
                fontFamily: FERN_FONTS.display,
                fontSize: 82,
                fontWeight: 900,
                lineHeight: 0.96,
                color: "#0f172a",
                letterSpacing: "-0.01em",
                textTransform: "uppercase",
              }}
            >
              {overlay.headline || shot.evidenceCard?.headline || "KEY MOMENT"}
            </div>
            {(overlay.subline || shot.hudRight) && (
              <div
                style={{
                  border: "3px solid #dc2626",
                  color: "#dc2626",
                  fontFamily: FERN_FONTS.mono,
                  fontSize: 24,
                  fontWeight: 800,
                  padding: "6px 18px",
                  borderRadius: 8,
                  transform: "rotate(-2deg)",
                }}
              >
                {overlay.subline || shot.hudRight}
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      {/* INTERACTIVE 2-OPTION CHOICE SPLIT */}
      {mode === "choice_split" && (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: "200px 88px 420px",
            background: "radial-gradient(circle at 50% 45%, #191c29 0%, #06070b 85%)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 860,
              display: "flex",
              flexDirection: "column",
              gap: 20,
              transform: `scale(${(0.92 + cardPop * 0.08).toFixed(4)})`,
            }}
          >
            <div
              style={{
                textAlign: "center",
                fontFamily: FERN_FONTS.display,
                fontSize: 52,
                fontWeight: 900,
                color: "#ffffff",
                letterSpacing: "0.03em",
              }}
            >
              {overlay.topPill || shot.cliffhangerPoll?.prompt || "CHOOSE YOUR MOVE"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              {(overlay.voteChoices || [
                shot.cliffhangerPoll?.optionA || "OPTION A",
                shot.cliffhangerPoll?.optionB || "OPTION B",
              ]).map((choice, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: idx === 0 ? "rgba(56,189,248,0.16)" : "rgba(239,68,68,0.16)",
                    border: `2px solid ${idx === 0 ? "#38bdf8" : "#ef4444"}`,
                    borderRadius: 20,
                    padding: "36px 22px",
                    textAlign: "center",
                    boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
                  }}
                >
                  <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 18, color: idx === 0 ? "#7dd3fc" : "#fca5a5", marginBottom: 10 }}>
                    CHOICE {idx === 0 ? "A" : "B"}
                  </div>
                  <div style={{ fontFamily: FERN_FONTS.display, fontSize: 40, fontWeight: 900, color: "#ffffff", lineHeight: 1.05 }}>
                    {choice}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* ANIMATED SLANTED EDITORIAL LABEL TAPE */}
      {shot.labelTape && shot.labelTape.trim() && (
        <div
          style={{
            position: "absolute",
            top: 230,
            left: 72,
            zIndex: 26,
            backgroundColor: "#fde047",
            color: "#090d16",
            fontFamily: FERN_FONTS.display,
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            padding: "8px 22px",
            borderRadius: 6,
            boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
            transform: `rotate(-2.5deg) scale(${(0.86 + cardPop * 0.14).toFixed(4)})`,
            opacity: cardPop,
            pointerEvents: "none",
          }}
        >
          {shot.labelTape}
        </div>
      )}
    </AbsoluteFill>
  );
};
