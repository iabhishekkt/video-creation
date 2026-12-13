import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "../fern/fonts";
import { resolveFernAsset } from "../fern/stageMeta";
import { CameraMotion, FernEpisodeManifest, FernShotSpec } from "../fern/types";

const MOOD_GRADES: Record<string, { filter: string; bg: string; accent: string }> = {
  noir_cyan: {
    filter: "contrast(1.12) saturate(0.9) hue-rotate(-6deg)",
    bg: "radial-gradient(circle at 50% 35%, #0f2537 0%, #070b12 72%, #030407 100%)",
    accent: "#38bdf8",
  },
  mythic_gold: {
    filter: "contrast(1.1) saturate(1.22) sepia(0.18)",
    bg: "radial-gradient(circle at 50% 35%, #2b1d07 0%, #120b03 72%, #050301 100%)",
    accent: "#f59e0b",
  },
  harsh_fluorescent: {
    filter: "contrast(1.16) saturate(0.75) brightness(1.04)",
    bg: "radial-gradient(circle at 50% 35%, #1e293b 0%, #0b111b 75%, #05070c 100%)",
    accent: "#a3e635",
  },
  pastel_comedy: {
    filter: "contrast(1.02) saturate(1.15) brightness(1.06)",
    bg: "radial-gradient(circle at 50% 35%, #3b2646 0%, #181122 75%, #0b0812 100%)",
    accent: "#f472b6",
  },
  crimson_alert: {
    filter: "contrast(1.18) saturate(1.18) sepia(0.12)",
    bg: "radial-gradient(circle at 50% 35%, #3b0a0a 0%, #140507 75%, #060203 100%)",
    accent: "#ef4444",
  },
};

function getMotionTransform(motion: CameraMotion | undefined, progress: number, relFrame: number): string {
  switch (motion) {
    case "crash_zoom": {
      const s = interpolate(Math.min(1, progress * 3.5), [0, 1], [1.22, 1.04]);
      return `scale(${s.toFixed(4)})`;
    }
    case "pan_left": {
      const x = interpolate(progress, [0, 1], [28, -28]);
      return `scale(1.1) translateX(${x.toFixed(2)}px)`;
    }
    case "handheld_shake": {
      const dx = Math.sin(relFrame * 1.35) * 6;
      const dy = Math.cos(relFrame * 1.15) * 5;
      return `scale(1.08) translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
    }
    case "static_cut":
      return "scale(1.01)";
    case "slow_push":
    default: {
      const s = interpolate(progress, [0, 1], [1.02, 1.11]);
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
};

export const StageRouter: React.FC<StageRouterProps> = ({
  shot,
  manifest,
  resolvedIdx,
  frame,
  relFrame,
  durFrames,
}) => {
  const { fps } = useVideoConfig();
  const progress = Math.max(0, Math.min(1, relFrame / Math.max(1, durFrames - 1)));
  const gradeSpec = MOOD_GRADES[shot.moodGrade || "noir_cyan"] || MOOD_GRADES.noir_cyan;
  const mode = shot.visualMode || "generated_scene";
  const motionTransform = getMotionTransform(shot.cameraMotion, progress, relFrame);

  // Layer 2: Accumulate persistent live HUD updates up to current shot
  const hudEntries: Array<{ key: string; value: string | number; changedNow: boolean }> = [];
  const hudMap = new Map<string, string | number>();
  for (let i = 0; i <= resolvedIdx; i += 1) {
    const upd = manifest.shots?.[i]?.hudUpdates;
    if (upd && typeof upd === "object") {
      for (const [k, v] of Object.entries(upd)) {
        hudMap.set(k, v);
      }
    }
  }
  for (const [k, v] of hudMap.entries()) {
    const changedNow = Boolean(shot.hudUpdates && Object.prototype.hasOwnProperty.call(shot.hudUpdates, k));
    hudEntries.push({ key: k, value: v, changedNow });
  }

  const cardPop = spring({
    frame: Math.max(0, relFrame),
    fps,
    config: { damping: 16, stiffness: 210, mass: 0.7 },
  });

  const overlay = shot.overlayData || {};

  return (
    <AbsoluteFill style={{ filter: gradeSpec.filter, background: gradeSpec.bg }}>
      {/* LAYER 1: SCRIPT-DRIVEN VISUAL MODE ROUTER */}
      {mode === "generated_scene" && (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          {shot.sceneAssetUrl ? (
            <Img
              src={resolveFernAsset(shot.sceneAssetUrl)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: motionTransform,
              }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: gradeSpec.bg,
                transform: motionTransform,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "180px 96px 460px",
              }}
            >
              <div
                style={{
                  border: `1px solid ${gradeSpec.accent}55`,
                  backgroundColor: "rgba(6,10,18,0.72)",
                  borderRadius: 16,
                  padding: "28px 32px",
                  maxWidth: 820,
                  textAlign: "center",
                  boxShadow: "0 24px 60px rgba(0,0,0,0.65)",
                }}
              >
                <div
                  style={{
                    fontFamily: FERN_FONTS.mono,
                    fontSize: 18,
                    fontWeight: 700,
                    letterSpacing: 2,
                    color: gradeSpec.accent,
                    marginBottom: 14,
                  }}
                >
                  {shot.shotGroupId ? `SHOT ${shot.shotGroupId.toUpperCase()} · ` : ""}DYNAMIC SCENE
                </div>
                <div
                  style={{
                    fontFamily: FERN_FONTS.sans,
                    fontSize: 30,
                    fontWeight: 600,
                    lineHeight: 1.38,
                    color: "#e2e8f0",
                  }}
                >
                  {shot.scenePrompt || shot.hudLeft || "Cinematic vertical frame ready for AI art generation"}
                </div>
              </div>
            </div>
          )}

          {/* Subtle ambient vignette + deterministic dust motes */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(4,6,11,0.58) 0%, rgba(4,6,11,0.08) 28%, rgba(4,6,11,0.12) 64%, rgba(4,6,11,0.86) 100%)",
              pointerEvents: "none",
            }}
          />
        </AbsoluteFill>
      )}

      {mode === "phone_ui" && (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: "220px 96px 460px",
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
                {overlay.topPill || shot.hudLeft || "MESSAGES"}
              </span>
              <span style={{ fontFamily: FERN_FONTS.mono, fontSize: 16, color: "#94a3b8" }}>
                {shot.hudRight || "NOW"}
              </span>
            </div>

            {(overlay.phoneMessages || shot.storyInsert?.messages || [{ sender: "Unknown", text: shot.scenePrompt || "Check your phone.", incoming: true }]).slice(0, 4).map((m, mi) => {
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

      {mode === "kinetic_stamp" && (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: "180px 96px 460px",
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
            {(overlay.topPill || shot.hudLeft) && (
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
                {overlay.topPill || shot.hudLeft}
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
              {overlay.headline || shot.evidenceCard?.headline || "WATCH CLOSELY"}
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

      {mode === "choice_split" && (
        <AbsoluteFill
          style={{
            justifyContent: "center",
            alignItems: "center",
            padding: "200px 88px 460px",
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

      {/* LAYER 2: PERSISTENT LIVE SERIES HUD BAR (inside 900x1400 safe zone: top 128px, sides 90px) */}
      {hudEntries.length > 0 && mode !== "kinetic_stamp" && (
        <div
          style={{
            position: "absolute",
            top: 128,
            left: 90,
            right: 90,
            display: "flex",
            gap: 12,
            pointerEvents: "none",
            zIndex: 25,
          }}
        >
          {hudEntries.slice(0, 3).map((item) => {
            const pulse = item.changedNow && relFrame < 10 ? 1 + Math.sin((relFrame / 10) * Math.PI) * 0.1 : 1;
            return (
              <div
                key={item.key}
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: "rgba(9,13,22,0.88)",
                  border: `1.5px solid ${item.changedNow ? gradeSpec.accent : "rgba(255,255,255,0.16)"}`,
                  borderTop: `3.5px solid ${gradeSpec.accent}`,
                  borderRadius: 10,
                  padding: "10px 16px",
                  transform: `scale(${pulse.toFixed(3)})`,
                }}
              >
                <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 15, color: "#94a3b8", letterSpacing: 1.2 }}>
                  {item.key.toUpperCase()}
                </div>
                <div
                  style={{
                    fontFamily: FERN_FONTS.display,
                    fontSize: 30,
                    fontWeight: 900,
                    color: gradeSpec.accent,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {String(item.value)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Top cut impact flash (first 2 frames of a shot cut) */}
      {relFrame < 2 && resolvedIdx > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "#ffffff",
            opacity: relFrame === 0 ? 0.14 : 0.06,
            pointerEvents: "none",
            zIndex: 28,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
