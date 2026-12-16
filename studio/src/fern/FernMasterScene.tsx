import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { FERN_FONTS, ensureFernFontsLoaded } from "./fonts";
import { HudOverlay } from "./HudOverlay";
import { NoirPuppet2D } from "./puppet2d";
import { StageRouter } from "./StageRouter";
import { resolveFernAsset } from "./stageMeta";
import { CommentSpotlightStage } from "./stages2d/CommentSpotlightStage";
import { EditorialCardStage } from "./stages2d/EditorialCardStage";
import { CctvFreezeStage, EvidenceBoardStage } from "./stages2d/EvidenceCctvStage";
import { NoirBackdrop2D } from "./stages2d/NoirBackdrop2D";
import { PhonePovStage } from "./stages2d/PhonePovStage";
import { TacticalMapStage } from "./stages2d/TacticalMapStage";
import {
  FernCharacterDef,
  FernEditorialCard,
  FernEpisodeManifest,
  FernFraming,
  FernShotSpec,
  FernStakesHudSlot,
  FernVisualType,
} from "./types";

ensureFernFontsLoaded();

const resolveVisualType = (shot: FernShotSpec): FernVisualType => {
  if (shot.visualType) return shot.visualType;
  const k = shot.storyInsert?.kind;
  if (k === "sms_thread") return "phone_pov";
  if (k === "cctv_feed") return "cctv_freeze";
  if (k === "corkboard_link") return "evidence_board";
  if (k === "xray_map_pin") return "tactical_map";
  if (k === "dossier_zoom" || shot.editorialCard) return "editorial_card";
  if (shot.commentCard) return "comment_spotlight";
  return "scene_2d";
};

const resolveCharacter = (manifest: FernEpisodeManifest, castId?: string): FernCharacterDef => {
  const vals = Object.values(manifest.cast || {});
  return (
    (castId && manifest.cast?.[castId]) ||
    vals[0] || {
      id: castId || "subject_01",
      name: "Lead Subject",
      coatColor: "#222b3a",
      trouserColor: "#131924",
      skinTone: "#e2b698",
      accentColor: "#38bdf8",
    }
  );
};

const inferGesture = (expr: string, idx: number) => {
  if (expr === "shocked" || expr === "panicked") return "hands_raised_shock" as const;
  if (expr === "focused" || expr === "suspicious") return idx % 2 === 0 ? ("hand_on_chin" as const) : ("arms_crossed" as const);
  if (expr === "angry" || expr === "determined") return "pointing" as const;
  if (expr === "smirk" || expr === "deadpan") return "arms_crossed" as const;
  return "relaxed" as const;
};

const resolveEditorialCard = (shot: FernShotSpec): FernEditorialCard => {
  if (shot.editorialCard?.headline) return shot.editorialCard;
  if (shot.storyInsert?.title) {
    return {
      eyebrow: shot.storyInsert.subtitle || shot.hudLeft || "CASE FILE · EXHIBIT",
      headline: shot.storyInsert.title,
      highlightSpan: shot.storyInsert.highlightText || shot.storyInsert.title.split(" ").slice(-2).join(" "),
      stampText: shot.storyInsert.stamp || "VERIFIED",
      stampColor: "#dc2626",
    };
  }
  if (shot.evidenceCard?.headline) {
    return {
      eyebrow: shot.evidenceCard.eyebrow || "CASE LOG",
      headline: shot.evidenceCard.headline,
      highlightSpan: shot.evidenceCard.highlightSpan,
      stampText: shot.evidenceCard.stampText || "VERIFIED",
      stampColor: shot.evidenceCard.stampColor || "#dc2626",
    };
  }
  return {
    eyebrow: shot.hudLeft || "CASE FILE",
    headline: shot.hudRight ? `${shot.hudLeft || "ARCHIVE"} — ${shot.hudRight}` : "THE RECORD DOESN'T MATCH",
    highlightSpan: shot.hudRight || "DOESN'T MATCH",
    stampText: "EXPOSED",
    stampColor: "#dc2626",
  };
};

const getStakesSlots = (shot: FernShotSpec, partBadge: string, skipPartBadge = false): FernStakesHudSlot[] => {
  const accent = shot.mood === "crimson_alert" ? "#ef4444" : shot.mood === "amber_street" ? "#fbbf24" : "#38bdf8";
  const raw = [...(shot.stakesHud || [])]
    .filter((s) => !(skipPartBadge && s.value.toUpperCase() === partBadge))
    .slice(0, 3);
  const seenVals = new Set(raw.map((s) => s.value.toUpperCase()));
  if (!skipPartBadge && raw.length < 3 && !seenVals.has(partBadge)) {
    raw.unshift({ label: "PART", value: partBadge.replace("PART ", "#"), accent: "#ff5722" });
    seenVals.add(partBadge);
  }
  if (raw.length < 3 && shot.hudLeft && !seenVals.has(shot.hudLeft.slice(0, 16).toUpperCase())) {
    raw.push({ label: "SCENE", value: shot.hudLeft.slice(0, 16), accent: "#38bdf8" });
    seenVals.add(shot.hudLeft.slice(0, 16).toUpperCase());
  }
  if (raw.length < 3 && shot.hudRight && !seenVals.has(shot.hudRight.slice(0, 14).toUpperCase())) {
    raw.push({ label: "STATUS", value: shot.hudRight.slice(0, 14), accent });
  }
  return raw.slice(0, 3);
};

export const FernMasterScene: React.FC<{ manifest: FernEpisodeManifest; showSafeGuides?: boolean }> = ({
  manifest,
  showSafeGuides = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const shotIdx = manifest.shots.findIndex((s) => frame >= s.startFrame && frame < s.endFrame);
  const resolvedIdx = shotIdx >= 0 ? shotIdx : Math.max(0, manifest.shots.length - 1);
  const shot = manifest.shots[resolvedIdx];
  const prevShot = resolvedIdx > 0 ? manifest.shots[resolvedIdx - 1] : null;

  if (!shot) {
    return <AbsoluteFill style={{ backgroundColor: "#05070c" }} />;
  }

  const rel = Math.max(0, frame - shot.startFrame);
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const vType = resolveVisualType(shot);
  const page = manifest.captionPages.find((p) => frame >= p.startFrame && frame < p.endFrame);
  const epNum = manifest.episodeNumber ?? 1;
  const partBadge = `PART ${String(epNum).padStart(2, "0")}`;
  const coldOpenEnd = manifest.coldOpenEndFrame ?? 0;

  // Deterministic audio-synced speaking flag & envelope
  const isWordSpokenNow = manifest.words.some((w) => w.beatId === shot.beatId && frame >= w.startFrame && frame <= w.endFrame);
  const peaks = manifest.waveformPeaks || [];
  const peakIdx =
    peaks.length > 0
      ? Math.min(peaks.length - 1, Math.max(0, Math.floor((frame / Math.max(1, manifest.totalFrames)) * peaks.length)))
      : -1;
  const peakVal = peakIdx >= 0 ? peaks[peakIdx] : isWordSpokenNow ? 0.55 : 0;
  const speechAmp = isWordSpokenNow ? Math.max(0.2, Math.min(1.0, peakVal)) : 0;

  // Cut punch + continuous 1.00 -> 1.06 scene_2d push + +4% keyword highlight punch-in
  const cutDipOp = resolvedIdx > 0 && rel < 3 ? interpolate(rel, [0, 2], [0.22, 0], { extrapolateRight: "clamp" }) : 0;
  const cutPunchScale =
    resolvedIdx > 0 && rel < 5
      ? interpolate(rel, [0, 4], [1.03, 1.0], { easing: Easing.out(Easing.cubic), extrapolateRight: "clamp" })
      : 1.0;
  const scenePushScale =
    vType === "scene_2d"
      ? interpolate(rel, [0, dur], [1.0, 1.06], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
      : 1.0;
  const firstHlWord = manifest.words.find((w) => w.beatId === shot.beatId && w.isHighlight);
  const hlPunchDelta =
    vType === "scene_2d" && firstHlWord && frame >= firstHlWord.startFrame
      ? spring({
          frame: Math.max(0, frame - firstHlWord.startFrame),
          fps,
          config: { damping: 14, stiffness: 250, mass: 0.55 },
        }) * 0.04
      : 0;
  const stageScale = vType === "scene_2d" ? scenePushScale + hlPunchDelta : cutPunchScale;

  // Cold-open / Hook banner / Recap flags (zero "Previously..." filler blocking Beat 0)
  const isColdOpenPhase = epNum >= 2 && coldOpenEnd > 0 && frame < coldOpenEnd;
  const hookStartF = coldOpenEnd;
  const hookEndF = coldOpenEnd + 54;
  const showHookBanner =
    !isColdOpenPhase &&
    vType !== "editorial_card" &&
    frame >= hookStartF &&
    frame < hookEndF &&
    Boolean(manifest.hookHeadline || manifest.coverHeadline || epNum >= 2);
  const bannerSp = spring({ frame: Math.max(0, frame - hookStartF), fps, config: { damping: 16, stiffness: 200, mass: 0.7 } });
  const bannerOut = frame > hookEndF - 10 ? interpolate(frame, [hookEndF - 10, hookEndF], [1, 0], { extrapolateRight: "clamp" }) : 1;

  const safePrevStill =
    manifest.prevClimaxStillUrl && !manifest.prevClimaxStillUrl.includes(manifest.episodeId)
      ? manifest.prevClimaxStillUrl
      : "";
  const userRecap = (manifest.recapLine || "").trim();
  const hasExplicitRecap = Boolean(userRecap) && !userRecap.toUpperCase().startsWith("PREVIOUSLY");
  const showRecap = epNum >= 2 && hasExplicitRecap && (coldOpenEnd > 0 ? frame < coldOpenEnd + 18 : frame < 46);
  const recapOp =
    coldOpenEnd > 0 && frame > coldOpenEnd
      ? interpolate(frame, [coldOpenEnd, coldOpenEnd + 18], [1, 0], { extrapolateRight: "clamp" })
      : bannerOut;

  // Stakes HUD (3 mobile-readable slots; skip PART pill on Beat 0 when HookBanner already shows it)
  const stakesSlots = getStakesSlots(shot, partBadge, showHookBanner);
  const prevSlots = prevShot ? getStakesSlots(prevShot, partBadge, false) : null;

  // Resolve actors & framing for scene_2d
  const actors = shot.actors || [];
  const primaryPlacement = actors[0];
  const secondaryPlacement = actors[1];
  const speakerCid = shot.speakerCastId || primaryPlacement?.castId;
  const heroChar = resolveCharacter(manifest, primaryPlacement?.castId || speakerCid);
  const partnerChar = secondaryPlacement ? resolveCharacter(manifest, secondaryPlacement.castId) : null;
  const framing: FernFraming =
    shot.framing || (shot.cameraPreset === "low_hero" ? "closeup" : partnerChar ? "two_shot" : "medium");
  const primaryExpr = primaryPlacement?.expression || shot.expression || (shot.mood === "crimson_alert" ? "shocked" : "suspicious");
  const secondaryExpr = secondaryPlacement?.expression || (shot.mood === "crimson_alert" ? "guilty" : "focused");
  const locStates = {
    ...(manifest.locationStates?.[shot.set] || {}),
    ...(shot.locationStates || {}),
  };

  // Validate actor telemetry badge name
  const rawPin = shot.telemetryPin;
  let validatedPinLabel = rawPin?.label ?? "";
  if (rawPin?.targetType === "actor" && rawPin.castId && manifest.cast?.[rawPin.castId]) {
    const ownerName = manifest.cast[rawPin.castId].name.toUpperCase();
    const otherConflict = Object.values(manifest.cast).some(
      (c) => c.id !== rawPin.castId && validatedPinLabel.toUpperCase().includes(c.name.toUpperCase())
    );
    if (!validatedPinLabel.trim() || otherConflict) {
      validatedPinLabel = ownerName;
    }
  }

  const showFinaleCard =
    manifest.endingMode === "finale" && !shot.cliffhangerPoll && frame >= Math.max(0, (manifest.totalFrames || 120) - 75);
  const finaleOp = showFinaleCard
    ? interpolate(frame, [Math.max(0, (manifest.totalFrames || 120) - 75), Math.max(1, (manifest.totalFrames || 120) - 63)], [0, 1], {
        extrapolateRight: "clamp",
      })
    : 0;

  const rawVMode = shot.visualMode || "ai_scene";
  const useDynamicStage = rawVMode !== "legacy_2d" && rawVMode !== "3d_stage";

  return (
    <AbsoluteFill style={{ backgroundColor: "#05070c", fontFamily: FERN_FONTS.sans }}>
      {/* ACTIVE VISUAL BEAT ENGINE */}
      <div style={{ position: "absolute", inset: 0, transform: `scale(${stageScale.toFixed(4)})`, transformOrigin: "50% 58%", overflow: "hidden" }}>
        {useDynamicStage && (
          <StageRouter
            shot={shot}
            manifest={manifest}
            resolvedIdx={resolvedIdx}
            frame={frame}
            relFrame={rel}
            durFrames={dur}
            isSpeaking={isWordSpokenNow}
            speechAmp={speechAmp}
          />
        )}

        {!useDynamicStage && vType === "editorial_card" && (
          <EditorialCardStage
            card={resolveEditorialCard(shot)}
            relFrame={rel}
            durFrames={dur}
            highlightAccent={shot.mood === "crimson_alert" ? "#fca5a5" : "#fde047"}
          />
        )}

        {!useDynamicStage && vType === "phone_pov" && (
          <>
            <NoirBackdrop2D
              set={shot.set === "office_control" ? "subway_corridor" : shot.set}
              mood={shot.mood}
              cameraPreset={shot.cameraPreset}
              frame={frame}
              relFrame={rel}
              durFrames={dur}
              screenData={null}
              locationStates={locStates}
            />
            <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(4,6,11,0.68)" }} />
            <PhonePovStage
              insert={shot.storyInsert || { kind: "sms_thread" }}
              cast={manifest.cast}
              mood={shot.mood}
              relFrame={rel}
              durFrames={dur}
              frame={frame}
            />
          </>
        )}

        {!useDynamicStage && vType === "tactical_map" && (
          <TacticalMapStage
            set={shot.set}
            mood={shot.mood}
            insert={shot.storyInsert}
            hudLeft={shot.hudLeft}
            hudRight={shot.hudRight}
            relFrame={rel}
            durFrames={dur}
            frame={frame}
          />
        )}

        {vType === "evidence_board" && (
          <EvidenceBoardStage insert={shot.storyInsert} cast={manifest.cast} mood={shot.mood} relFrame={rel} />
        )}

        {vType === "cctv_freeze" && (
          <CctvFreezeStage
            set={shot.set}
            mood={shot.mood}
            insert={shot.storyInsert}
            character={heroChar}
            relFrame={rel}
            frame={frame}
            hudLeft={shot.hudLeft}
          />
        )}

        {!useDynamicStage && vType === "comment_spotlight" && (
          <>
            <NoirBackdrop2D
              set={shot.set}
              mood={shot.mood}
              cameraPreset={shot.cameraPreset}
              frame={frame}
              relFrame={rel}
              durFrames={dur}
              screenData={null}
              locationStates={locStates}
            />
            <div style={{ position: "absolute", inset: 0, backgroundColor: "rgba(4,6,11,0.48)" }} />
            <CommentSpotlightStage
              comment={
                shot.commentCard || {
                  username: "@marcus_k99",
                  likes: "18.4K",
                  text: shot.evidenceCard?.headline || "Look closer at what happened before the deadline.",
                }
              }
              relFrame={rel}
              frame={frame}
              character={heroChar}
              expression={primaryExpr}
              mood={shot.mood}
              isSpeaking={isWordSpokenNow && (!speakerCid || heroChar.id === speakerCid)}
              speechAmp={speechAmp}
            />
          </>
        )}

        {!useDynamicStage && vType === "scene_2d" && (
          <>
            <NoirBackdrop2D
              set={shot.cliffhangerPoll && shot.set === "office_control" ? "interrogation_dossier" : shot.set}
              mood={shot.mood}
              cameraPreset={shot.cameraPreset}
              frame={frame}
              relFrame={rel}
              durFrames={dur}
              screenData={shot.cliffhangerPoll ? null : shot.screenData}
              locationStates={locStates}
            />

            {/* Two-Shot Partner Character (Secondary) */}
            {partnerChar && (framing === "two_shot" || framing === "over_shoulder") && (
              <div
                style={{
                  position: "absolute",
                  right: framing === "over_shoulder" ? -60 : 28,
                  bottom: 210,
                  width: framing === "over_shoulder" ? 590 : 490,
                  height: framing === "over_shoulder" ? 900 : 780,
                  opacity: framing === "over_shoulder" ? 0.92 : 0.96,
                  filter: framing === "over_shoulder" ? "brightness(0.75)" : undefined,
                  pointerEvents: "none",
                }}
              >
                <NoirPuppet2D
                  character={partnerChar}
                  expression={secondaryExpr}
                  mode={secondaryPlacement?.mode || "stand"}
                  poseGesture={secondaryPlacement?.poseGesture || inferGesture(secondaryExpr, resolvedIdx + 1)}
                  framing={framing}
                  mood={shot.mood}
                  frame={frame}
                  isSpeaking={isWordSpokenNow && secondaryPlacement?.castId === speakerCid}
                  speechAmp={speechAmp}
                  lookAt={secondaryPlacement?.lookAt || "left"}
                  facing="left"
                  accessoryOverride={
                    secondaryPlacement?.accessoryOverride || (secondaryPlacement?.mode === "inspect" ? partnerChar.accessory : "none")
                  }
                  blinkSeed={47}
                />
              </div>
            )}

            {/* Primary Speaker / Lead Subject */}
            <div
              style={{
                position: "absolute",
                left: partnerChar && (framing === "two_shot" || framing === "over_shoulder") ? 18 : "50%",
                bottom: framing === "closeup" ? 160 : 195,
                width: framing === "closeup" ? 780 : partnerChar ? 540 : 660,
                height: framing === "closeup" ? 1080 : partnerChar ? 820 : 960,
                transform: partnerChar && (framing === "two_shot" || framing === "over_shoulder") ? undefined : "translateX(-50%)",
                pointerEvents: "none",
              }}
            >
              <NoirPuppet2D
                character={heroChar}
                expression={primaryExpr}
                mode={primaryPlacement?.mode || "stand"}
                poseGesture={primaryPlacement?.poseGesture || inferGesture(primaryExpr, resolvedIdx)}
                framing={framing}
                mood={shot.mood}
                frame={frame}
                isSpeaking={isWordSpokenNow && (!speakerCid || heroChar.id === speakerCid)}
                speechAmp={speechAmp}
                lookAt={primaryPlacement?.lookAt || (partnerChar ? "right" : "camera")}
                facing="right"
                accessoryOverride={
                  primaryPlacement?.accessoryOverride || (primaryPlacement?.mode === "inspect" ? heroChar.accessory : "none")
                }
                blinkSeed={19}
              />
            </div>

            {/* Foreground Telemetry Dossier Callout Badge */}
            {rawPin && validatedPinLabel && rel >= (rawPin.appearFrameOffset ?? 8) && (
              <div
                style={{
                  position: "absolute",
                  left: partnerChar ? 96 : 128,
                  top: 760,
                  backgroundColor: "rgba(9,13,22,0.88)",
                  borderLeft: "4px solid #38bdf8",
                  borderRadius: 6,
                  padding: "8px 14px",
                  pointerEvents: "none",
                  zIndex: 18,
                  boxShadow: "0 12px 26px rgba(0,0,0,0.5)",
                }}
              >
                <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 18, fontWeight: 700, color: "#f8fafc", letterSpacing: 1.5 }}>
                  {validatedPinLabel}
                </div>
                {rawPin.subLabel && (
                  <div style={{ fontFamily: FERN_FONTS.mono, fontSize: 13, color: "#94a3b8", marginTop: 2 }}>
                    {rawPin.subLabel}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* PERSISTENT MOBILE-READABLE TOP STAKES HUD (Hidden on editorial cards & Dynamic Stage which renders Layer 2 HUD) */}
      {!useDynamicStage && vType !== "editorial_card" && stakesSlots.length > 0 && (
        <div
          style={{
            position: "absolute",
            top: 118,
            left: 72,
            right: 72,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "stretch",
            gap: 12,
            pointerEvents: "none",
            zIndex: 25,
          }}
        >
          {stakesSlots.map((slot, si) => {
            const changed = Boolean(prevSlots && prevSlots[si] && prevSlots[si].value !== slot.value);
            const pulse = changed && rel < 10 ? 1 + Math.sin((rel / 10) * Math.PI) * 0.12 : 1;
            const accent = slot.accent || "#38bdf8";
            return (
              <div
                key={`${si}_${slot.label}`}
                style={{
                  flex: 1,
                  minWidth: 0,
                  backgroundColor: "rgba(9,13,22,0.88)",
                  border: `1.5px solid ${changed && rel < 10 ? accent : "rgba(255,255,255,0.14)"}`,
                  borderTop: `3.5px solid ${accent}`,
                  boxShadow: changed && rel < 10 ? `0 0 24px ${accent}66` : "0 10px 24px rgba(0,0,0,0.48)",
                  borderRadius: 10,
                  padding: "10px 16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: 2,
                  transform: `scale(${pulse.toFixed(3)})`,
                }}
              >
                <span style={{ fontFamily: FERN_FONTS.mono, fontSize: 15, fontWeight: 600, color: "#94a3b8", letterSpacing: 1.2 }}>
                  {slot.label}
                </span>
                <span
                  style={{
                    fontFamily: FERN_FONTS.display,
                    fontSize: 30,
                    fontWeight: 900,
                    lineHeight: 1.0,
                    letterSpacing: "0.02em",
                    color: accent,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {slot.value}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Part 2+ Spoken Cold Open Recap Banner */}
      {isColdOpenPhase && manifest.recapLine && (
        <div
          style={{
            position: "absolute",
            top: 225,
            left: 76,
            right: safePrevStill ? 310 : 76,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            zIndex: 25,
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              alignSelf: "flex-start",
              whiteSpace: "nowrap",
              backgroundColor: "rgba(9,13,22,0.88)",
              border: "1px solid rgba(250,204,21,0.55)",
              color: "#fbbf24",
              fontFamily: FERN_FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: 1.6,
              padding: "6px 14px",
              borderRadius: 6,
            }}
          >
            {partBadge} · PREVIOUSLY ON
          </span>
          <div
            style={{
              fontFamily: FERN_FONTS.display,
              fontSize: 50,
              fontWeight: 900,
              lineHeight: 1.05,
              color: "#f8fafc",
              textShadow: "0 6px 26px rgba(0,0,0,0.95)",
            }}
          >
            {manifest.recapLine.toUpperCase()}
          </div>
        </div>
      )}

      {/* Part 2+ Cold Recap Still */}
      {showRecap && safePrevStill && (
        <div
          style={{
            position: "absolute",
            top: 215,
            right: 76,
            width: 190,
            height: 280,
            borderRadius: 10,
            border: "2px solid rgba(255,255,255,0.28)",
            overflow: "hidden",
            boxShadow: "0 18px 40px rgba(0,0,0,0.8)",
            zIndex: 24,
            opacity: recapOp,
          }}
        >
          <img
            src={resolveFernAsset(safePrevStill)}
            style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.45) contrast(1.15)" }}
          />
          <div
            style={{
              position: "absolute",
              bottom: 0,
              left: 0,
              right: 0,
              padding: "6px 8px",
              background: "rgba(5,7,12,0.85)",
              fontFamily: FERN_FONTS.mono,
              fontSize: 13,
              color: "#fbbf24",
              textAlign: "center",
            }}
          >
            PREVIOUSLY...
          </div>
        </div>
      )}

      {/* Frame-0 Hook Title Card (silent PART NN corner badge; only shows user-authored non-boilerplate recap) */}
      {showHookBanner && (
        <div
          style={{
            position: "absolute",
            top: 235,
            left: 76,
            right: showRecap && safePrevStill ? 300 : 76,
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 12,
            transform: `translateY(${(1 - bannerSp) * 24}px)`,
            opacity: bannerOut,
            zIndex: 26,
            pointerEvents: "none",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10, maxWidth: "100%" }}>
            <span
              style={{
                backgroundColor: "#ff4d00",
                color: "#ffffff",
                fontFamily: FERN_FONTS.display,
                fontSize: 34,
                fontWeight: 900,
                letterSpacing: "0.06em",
                padding: "4px 16px",
                borderRadius: 6,
                whiteSpace: "nowrap",
                boxShadow: "0 10px 24px rgba(255,77,0,0.4)",
              }}
            >
              {partBadge}
            </span>
            {hasExplicitRecap && epNum >= 2 && (
              <span
                style={{
                  backgroundColor: "rgba(9,13,22,0.88)",
                  border: "1px solid rgba(250,204,21,0.5)",
                  color: "#fde68a",
                  fontFamily: FERN_FONTS.sans,
                  fontSize: 20,
                  fontWeight: 700,
                  padding: "5px 14px",
                  borderRadius: 6,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {userRecap}
              </span>
            )}
          </div>
          {(manifest.hookHeadline || manifest.coverHeadline) && (() => {
            const rawHook = (manifest.hookHeadline || manifest.coverHeadline || "").trim().toUpperCase();
            // Avoid ragged 48-char mid-word chops on legacy saved drafts
            const words = rawHook.split(/\s+/).filter(Boolean);
            let cleanHook = "";
            for (const w of words) {
              const cand = cleanHook ? `${cleanHook} ${w}` : w;
              if (cand.length > 36 && cleanHook.split(/\s+/).length >= 3) break;
              cleanHook = cand;
            }
            if (!cleanHook) cleanHook = rawHook.slice(0, 36);
            return (
              <div
                style={{
                  fontFamily: FERN_FONTS.display,
                  fontSize: cleanHook.length > 26 ? 56 : 64,
                  fontWeight: 900,
                  lineHeight: 0.98,
                  color: "#ffffff",
                  textShadow: "0 6px 26px rgba(0,0,0,0.95)",
                }}
              >
                {cleanHook}
              </div>
            );
          })()}
        </div>
      )}

      {/* Interactive Cliffhanger Poll (Upper-Safe Arena Above Subject Head!) */}
      {shot.cliffhangerPoll && (
        <div
          style={{
            position: "absolute",
            top: 255,
            left: 84,
            right: 84,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            zIndex: 27,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(9,13,22,0.92)",
              border: "1px solid rgba(251,191,36,0.7)",
              color: "#fbbf24",
              fontFamily: FERN_FONTS.mono,
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: 1.8,
              padding: "8px 22px",
              borderRadius: 6,
            }}
          >
            {shot.cliffhangerPoll.prompt}
          </div>
          <div style={{ display: "flex", gap: 16, width: "100%" }}>
            {[shot.cliffhangerPoll.optionA, shot.cliffhangerPoll.optionB].map((opt, idx) => (
              <div
                key={idx}
                style={{
                  flex: 1,
                  backgroundColor: idx === 0 ? "#f3efe4" : "#ff4d00",
                  color: idx === 0 ? "#111318" : "#ffffff",
                  fontFamily: FERN_FONTS.display,
                  fontSize: 34,
                  fontWeight: 900,
                  padding: "16px 18px",
                  borderRadius: 8,
                  textAlign: "center",
                  boxShadow: "0 16px 36px rgba(0,0,0,0.65)",
                }}
              >
                {opt}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Finale End Card */}
      {showFinaleCard && (
        <div
          style={{
            position: "absolute",
            bottom: 585,
            left: 84,
            right: 84,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: finaleOp,
            pointerEvents: "none",
            zIndex: 27,
          }}
        >
          <div
            style={{
              backgroundColor: "rgba(9,13,22,0.92)",
              border: "1px solid rgba(255,77,0,0.7)",
              color: "#ffffff",
              fontFamily: FERN_FONTS.display,
              fontSize: 42,
              fontWeight: 900,
              letterSpacing: "0.05em",
              padding: "12px 26px",
              borderRadius: 10,
              boxShadow: "0 18px 40px rgba(0,0,0,0.75)",
              textAlign: "center",
            }}
          >
            CASE CLOSED · FOLLOW FOR NEXT FILE
          </div>
        </div>
      )}

      {/* DYNAMIC HUD OVERLAY & CLEAN SAFE-ZONED CAPTIONS */}
      {useDynamicStage && (
        <HudOverlay
          shot={shot}
          manifest={manifest}
          resolvedIdx={resolvedIdx}
          frame={frame}
          relFrame={rel}
          page={page}
          isColdOpenPhase={isColdOpenPhase}
          accentColor={shot.mood === "crimson_alert" ? "#ef4444" : "#fbbf24"}
        />
      )}

      {/* LEGACY 2D CAPTIONS (Only when Legacy 2D Set mode is selected) */}
      {!useDynamicStage && page && (() => {
        const visibleWords = isColdOpenPhase ? page.words.filter((w) => w.beatId !== "recap") : page.words;
        if (visibleWords.length === 0) return null;
        return (
          <div
            style={{
              position: "absolute",
              bottom: 400,
              left: 84,
              right: 84,
              display: "flex",
              justifyContent: "center",
              pointerEvents: "none",
              zIndex: 30,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                flexWrap: "wrap",
                justifyContent: "center",
                alignItems: "center",
                columnGap: 18,
                rowGap: 10,
                padding: "6px 12px",
              }}
            >
              {visibleWords.map((w, idx) => {
                const cur = frame >= w.startFrame && frame <= w.endFrame;
                const past = frame > w.endFrame;
                const wordPop = cur
                  ? spring({ frame: Math.max(0, frame - w.startFrame), fps, config: { damping: 14, stiffness: 280, mass: 0.45 } })
                  : 0;
                const scale = cur ? 1 + wordPop * 0.12 : 1;
                const bgPill = cur ? (w.isHighlight ? "#FACC15" : "#FF5722") : "transparent";
                const col = cur
                  ? w.isHighlight
                    ? "#090d16"
                    : "#ffffff"
                  : w.isHighlight
                    ? "#FACC15"
                    : past
                      ? "#f8fafc"
                      : "rgba(241,245,249,0.9)";
                return (
                  <span
                    key={`${page.pageIndex}_${idx}`}
                    style={{
                      fontFamily: FERN_FONTS.sans,
                      fontSize: 58,
                      fontWeight: 800,
                      lineHeight: 1.15,
                      color: col,
                      backgroundColor: bgPill,
                      padding: cur ? "4px 14px" : "4px 2px",
                      borderRadius: 10,
                      transform: `scale(${scale.toFixed(3)})`,
                      paintOrder: "stroke fill",
                      WebkitTextStroke: cur ? "0px transparent" : "8px rgba(4,6,11,0.94)",
                      textShadow: cur ? "none" : "0 6px 16px rgba(0,0,0,0.85)",
                    }}
                  >
                    {w.text}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Brief Cut Transition Whip */}
      {cutDipOp > 0.01 && (
        <div style={{ position: "absolute", inset: 0, backgroundColor: "#04060b", opacity: cutDipOp, pointerEvents: "none", zIndex: 35 }} />
      )}

      {manifest.audioMixFile ? <Audio src={resolveFernAsset(manifest.audioMixFile)} /> : null}
      {showSafeGuides && (
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 40, border: "2px dashed rgba(245,158,11,0.55)", inset: "124px 90px 260px" }} />
      )}
    </AbsoluteFill>
  );
};
