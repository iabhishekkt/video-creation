import React from "react";
import { spring, useVideoConfig } from "remotion";
import { FERN_FONTS } from "./fonts";
import { CaptionPage, FernEpisodeManifest, FernShotSpec } from "./types";

export type HudOverlayProps = {
  shot: FernShotSpec;
  manifest: FernEpisodeManifest;
  resolvedIdx: number;
  frame: number;
  relFrame: number;
  page?: CaptionPage;
  isColdOpenPhase?: boolean;
  accentColor?: string;
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  shot,
  manifest,
  resolvedIdx,
  frame,
  relFrame,
  page,
  isColdOpenPhase = false,
  accentColor = "#fbbf24",
}) => {
  const { fps } = useVideoConfig();

  // Collect cumulative HUD mutations cleanly up to resolvedIdx
  const mutMap = new Map<string, string | number>();
  for (let i = 0; i <= resolvedIdx; i += 1) {
    const s = manifest.shots?.[i];
    const upd = s?.hudMutations || s?.hudUpdates;
    if (upd && typeof upd === "object") {
      for (const [k, v] of Object.entries(upd)) {
        mutMap.set(k, v);
      }
    }
  }
  const activeMutations = shot.hudMutations || shot.hudUpdates || {};
  const hudHeader = shot.hudHeader?.trim();
  const showTopHud = Boolean(hudHeader || mutMap.size > 0);

  const visibleWords =
    page?.words.filter((w) => !isColdOpenPhase || w.beatId !== "recap") || [];

  return (
    <>
      {/* TOP DYNAMIC HUD HEADER + STAT PILLS (rendered only when beat defines hudHeader or hudMutations) */}
      {showTopHud && (
        <div
          style={{
            position: "absolute",
            top: 126,
            left: 84,
            right: 84,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            pointerEvents: "none",
            zIndex: 28,
          }}
        >
          {hudHeader && (
            <div
              style={{
                fontFamily: FERN_FONTS.display,
                fontSize: 38,
                fontWeight: 900,
                letterSpacing: "0.06em",
                color: "#f8fafc",
                textTransform: "uppercase",
                textAlign: "center",
                textShadow: "0 4px 20px rgba(0,0,0,0.92)",
              }}
            >
              {hudHeader}
            </div>
          )}

          {mutMap.size > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: 8,
              }}
            >
              {Array.from(mutMap.entries())
                .slice(0, 3)
                .map(([key, val]) => {
                  const changedNow = Object.prototype.hasOwnProperty.call(activeMutations, key);
                  const pulse =
                    changedNow && relFrame < 12
                      ? 1 + Math.sin((relFrame / 12) * Math.PI) * 0.09
                      : 1;
                  return (
                    <div
                      key={key}
                      style={{
                        backgroundColor: "rgba(9,13,22,0.84)",
                        backdropFilter: "blur(8px)",
                        border: `1.5px solid ${changedNow ? accentColor : "rgba(255,255,255,0.18)"}`,
                        borderRadius: 8,
                        padding: "6px 14px",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        transform: `scale(${pulse.toFixed(3)})`,
                        boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                      }}
                    >
                      <span
                        style={{
                          fontFamily: FERN_FONTS.mono,
                          fontSize: 15,
                          fontWeight: 600,
                          color: "#cbd5e1",
                          letterSpacing: "0.06em",
                        }}
                      >
                        {key.toUpperCase()}:
                      </span>
                      <span
                        style={{
                          fontFamily: FERN_FONTS.mono,
                          fontSize: 17,
                          fontWeight: 800,
                          color: accentColor,
                        }}
                      >
                        {String(val)}
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* KINETIC WORD-HIGHLIGHTED CAPTIONS (Clear of Instagram bottom deadzone: bottom >= 260px) */}
      {visibleWords.length > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: 268,
            left: 84,
            right: 84,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            pointerEvents: "none",
            zIndex: 32,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              flexWrap: "wrap",
              justifyContent: "center",
              alignItems: "center",
              columnGap: 16,
              rowGap: 8,
              padding: "12px 22px",
              borderRadius: 16,
              background: "linear-gradient(180deg, rgba(4,6,11,0.48) 0%, rgba(4,6,11,0.78) 100%)",
              boxShadow: "0 12px 36px rgba(0,0,0,0.45)",
            }}
          >
            {visibleWords.map((w, idx) => {
              const cur = frame >= w.startFrame && frame <= w.endFrame;
              const past = frame > w.endFrame;
              const wordPop = cur
                ? spring({
                    frame: Math.max(0, frame - w.startFrame),
                    fps,
                    config: { damping: 14, stiffness: 280, mass: 0.45 },
                  })
                : 0;
              const scale = cur ? 1 + wordPop * 0.11 : 1;
              const bgPill = cur ? (w.isHighlight ? accentColor : "#FF5722") : "transparent";
              const col = cur
                ? w.isHighlight
                  ? "#090d16"
                  : "#ffffff"
                : w.isHighlight
                  ? accentColor
                  : past
                    ? "#f8fafc"
                    : "rgba(241,245,249,0.92)";
              return (
                <span
                  key={`${page?.pageIndex ?? 0}_${idx}`}
                  style={{
                    fontFamily: FERN_FONTS.sans,
                    fontSize: 54,
                    fontWeight: 800,
                    lineHeight: 1.15,
                    color: col,
                    backgroundColor: bgPill,
                    padding: cur ? "4px 14px" : "4px 2px",
                    borderRadius: 10,
                    transform: `scale(${scale.toFixed(3)})`,
                    paintOrder: "stroke fill",
                    WebkitTextStroke: cur ? "0px transparent" : "7px rgba(4,6,11,0.94)",
                    textShadow: cur ? "none" : "0 4px 14px rgba(0,0,0,0.9)",
                  }}
                >
                  {w.text}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
