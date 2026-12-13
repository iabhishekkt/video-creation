import React, { useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Clapperboard, Download, Plus, Sparkles, Star, Trash2, UploadCloud, Wand2 } from "lucide-react";
import { STORY_FORMAT_OPTIONS } from "../../fern/types";
import { api } from "../api";
import { CastAvatar } from "../CastAvatar";
import { setToast } from "../studioStore";
import { EndingMode, EpisodeRecord, HookCandidate, PitchDirectionCard, ProjectStatus, VaultAccount, VaultSeries } from "../types";

export type HubPageProps = {
  account: VaultAccount;
  series: VaultSeries;
  vaultRevision?: number;
  onStartWriter: (opts: {
    topicHint: string;
    viewerComment: string;
    targetDurationSec: number;
    preferProvider: string;
    endingMode?: string;
    targetEpisodeNumber?: number;
  }) => Promise<void>;
  onApplyHookAndOpenDirector: (hookLine: string) => Promise<void>;
  onLoadEpisodeDraft: (episodeId: string, destPage?: "director" | "render") => Promise<void>;
  onStartNextEpisode: (opts?: { archiveCurrent?: boolean; endingMode?: string }) => Promise<void>;
  onUpdateStoryMemory: (updates: Record<string, unknown>, message: string) => Promise<void>;
  onOpenCastMember: (castId: string) => void;
  onOpenDirector: () => void;
  onOpenPublish?: () => void;
  onOpenBible: () => void;
  onCreateSeries: () => void;
  onApproveAndRender?: () => Promise<void>;
  onMarkEpisodePosted?: (episodeId: string) => Promise<void>;
  onDeleteProject?: () => Promise<void>;
  onSetProjectStatus?: (status: ProjectStatus) => Promise<void>;
  isRendering?: boolean;
  renderProgressText?: string;
};

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

const EpisodePoster: React.FC<{
  sources: Array<string | undefined>;
  alt: string;
  vaultRevision: number;
}> = ({ sources, alt, vaultRevision }) => {
  const candidates = React.useMemo(
    () =>
      sources
        .filter((s): s is string => Boolean(s && s.trim()))
        .map((s) => {
          const base = s.startsWith("/") ? s : `/${s}`;
          return `${base}${base.includes("?") ? "&" : "?"}v=${vaultRevision}`;
        }),
    [sources.join("|"), vaultRevision]
  );

  const [idx, setIdx] = useState(0);

  React.useEffect(() => {
    setIdx(0);
  }, [candidates.join("|")]);

  const activeSrc = candidates[idx];
  if (!activeSrc) {
    return (
      <div className="ep-thumb-empty" aria-hidden="true">
        <Clapperboard size={20} strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <img
      src={activeSrc}
      alt={alt}
      loading="lazy"
      onError={() => setIdx((cur) => cur + 1)}
    />
  );
};

export const HubPage: React.FC<HubPageProps> = ({
  account,
  series,
  vaultRevision = 0,
  onStartWriter,
  onApplyHookAndOpenDirector,
  onLoadEpisodeDraft,
  onStartNextEpisode,
  onUpdateStoryMemory,
  onOpenCastMember,
  onOpenDirector,
  onOpenPublish,
  onOpenBible,
  onCreateSeries,
  onApproveAndRender,
  onMarkEpisodePosted,
  onDeleteProject,
  onSetProjectStatus,
  isRendering = false,
  renderProgressText = "",
}) => {
  const ad = series.activeDraft;
  const maxArchivedNum = Math.max(0, ...series.episodes.map((e) => Number(e.episodeNumber || 0)));
  const draftMatchesArchived = series.episodes.some((e) => e.id === ad?.episodeId);
  const nextWriteNum = draftMatchesArchived ? maxArchivedNum + 1 : ad?.episodeNumber || maxArchivedNum + 1;
  const nextNewPartNum = Math.max(maxArchivedNum, draftMatchesArchived ? 0 : Number(ad?.episodeNumber || 0)) + 1;
  const [writeTargetMode, setWriteTargetMode] = useState<"next" | "rewrite">("next");
  const canRewriteCurrentArchived = Boolean(ad && draftMatchesArchived);
  const effectiveWriteNum = canRewriteCurrentArchived
    ? writeTargetMode === "rewrite"
      ? Number(ad?.episodeNumber || nextWriteNum)
      : maxArchivedNum + 1
    : nextWriteNum;

  const [topicHint, setTopicHint] = useState("");
  const [viewerComment, setViewerComment] = useState(series.viewerTopComment || "");
  const [targetDur, setTargetDur] = useState(series.targetDurationSec || 35);
  const [endingMode, setEndingMode] = useState<EndingMode>(() => {
    if (series.plannedParts && nextWriteNum >= series.plannedParts) return "finale";
    return ad?.endingMode || "cliffhanger";
  });
  const [showMoreOpts, setShowMoreOpts] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [pitches, setPitches] = useState<PitchDirectionCard[]>([]);
  const [pitchProvider, setPitchProvider] = useState("");
  const [pitching, setPitching] = useState(false);
  const [selectedPitchId, setSelectedPitchId] = useState<string>("");

  const [inspectedEp, setInspectedEp] = useState<EpisodeRecord | null>(null);
  const [loadingEp, setLoadingEp] = useState(false);
  const [confirmNextModal, setConfirmNextModal] = useState(false);
  const [confirmOverwriteModal, setConfirmOverwriteModal] = useState(false);
  const [confirmDeleteModal, setConfirmDeleteModal] = useState(false);

  const currentProjectStatus: ProjectStatus =
    series.projectStatus ||
    (series.storyStatus === "completed" || series.episodes.some((e) => e.status === "posted")
      ? "posted"
      : series.episodes.some((e) => e.status === "rendered")
        ? "not_posted"
        : "in_progress");

  const hooks: HookCandidate[] = ad?.hooks || [];
  const castList = Object.values(series.cast || {});
  const isCompleted = series.storyStatus === "completed";

  const hasUnsavedOrUnshippedDraft = Boolean(
    ad &&
      !draftMatchesArchived &&
      (ad.beats.length > 1 || Boolean(ad.manifest?.audioMixFile))
  );

  const runWriterConfirmed = async () => {
    setConfirmOverwriteModal(false);
    setSubmitting(true);
    try {
      await onStartWriter({
        topicHint,
        viewerComment,
        targetDurationSec: targetDur,
        preferProvider: "gemini",
        endingMode,
        targetEpisodeNumber: effectiveWriteNum,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateClick = () => {
    if (hasUnsavedOrUnshippedDraft && effectiveWriteNum === Number(ad?.episodeNumber || 0)) {
      setConfirmOverwriteModal(true);
    } else {
      runWriterConfirmed();
    }
  };

  const handlePitchIdeas = async () => {
    setPitching(true);
    try {
      const res = await api.pitchDirections(account.id, series.id, viewerComment, {
        ...series,
        accountHandle: account.handle,
        platform: account.platform,
      });
      setPitches(res.directions || []);
      setPitchProvider(res.provider || "");
      if (res.fallbackReason && res.fallbackReason.includes("missing_gemini_key")) {
        setToast("Loaded starter pitches — add a free Gemini API key in API Keys for custom AI pitches.");
      } else if (res.fallbackReason) {
        setToast(`Pitch used fallback (${res.fallbackReason}). Check API Keys if unexpected.`);
      }
    } catch (e) {
      setToast(`Pitch error: ${(e as Error).message}`);
    } finally {
      setPitching(false);
    }
  };

  const handleStartNextClick = async () => {
    const activeMatchedEp = series.episodes.find((e) => e.id === ad?.episodeId);
    const needsGuard = !draftMatchesArchived || !activeMatchedEp || activeMatchedEp.status !== "posted";
    if (needsGuard && ad && ad.beats.length > 0) {
      setConfirmNextModal(true);
      return;
    }
    await onStartNextEpisode({ archiveCurrent: false });
  };

  return (
    <div className="hub-wrap">
      <div className="hub-inner">
        {/* TOP STORY HEADER */}
        <div className="hub-hero">
          <div className="hub-hero-main">
            <div className="row" style={{ gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
              <span className={`plat-badge ${account.platform}`}>{account.platform}</span>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: "var(--text-secondary)" }}>{account.handle}</span>
              <span style={{ color: "var(--text-muted)" }}>·</span>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>{series.genreTone}</span>
            </div>
            <h1 className="hub-hero-title">{series.title}</h1>
            <p className="hub-hero-premise">{series.premise}</p>

            <div className="hub-meta-controls">
              <div className="hub-meta-group">
                <span className="hub-meta-label">Format</span>
                <div className="hub-pill-group">
                  {STORY_FORMAT_OPTIONS.map((fmt) => (
                    <button
                      key={fmt.value}
                      title={fmt.desc}
                      className={`hw-btn sm ${(series.storyFormat || "mystery_case") === fmt.value ? "primary" : ""}`}
                      onClick={() => onUpdateStoryMemory({ storyFormat: fmt.value }, `Format set: ${fmt.label}`)}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="hub-meta-group">
                <span className="hub-meta-label">Arc</span>
                <div className="hub-pill-group">
                  {([
                    { val: null, label: "Ongoing" },
                    { val: 3, label: "3 Parts" },
                    { val: 5, label: "5 Parts" },
                  ] as const).map((opt) => (
                    <button
                      key={String(opt.val)}
                      className={`hw-btn sm ${(series.plannedParts ?? null) === opt.val ? "primary" : ""}`}
                      onClick={() => onUpdateStoryMemory({ plannedParts: opt.val }, `Set story length: ${opt.label}`)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="hub-meta-group">
                <span className="hub-meta-label">Status</span>
                <div className="seg-tabs">
                  {([
                    { val: "in_progress", label: "In Progress" },
                    { val: "not_posted", label: "Not Posted" },
                    { val: "posted", label: "Posted" },
                  ] as const).map((st) => (
                    <button
                      key={st.val}
                      className={`seg-tab ${currentProjectStatus === st.val ? "active" : ""}`}
                      onClick={() => onSetProjectStatus?.(st.val)}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="hub-hero-actions">
            <button className="hw-btn sm" onClick={onOpenBible}>
              <BookOpen size={13} /> Story Bible &amp; Recovery
            </button>
            <button className="hw-btn sm" onClick={onCreateSeries}>
              <Plus size={13} /> New Story
            </button>
            {onDeleteProject && (
              <button className="hw-btn sm danger" onClick={() => setConfirmDeleteModal(true)} title="Delete Project">
                <Trash2 size={13} /> Delete
              </button>
            )}
            <button className="btn-primary" onClick={onOpenDirector}>
              Open Storyboard <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* STORY COMPLETE BANNER WHEN FINALE WAS POSTED */}
        {isCompleted && (
          <div
            className="panel"
            style={{
              padding: "16px 20px",
              borderColor: "rgba(40, 205, 65, 0.35)",
              background: "rgba(40, 205, 65, 0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              flexWrap: "wrap",
            }}
          >
            <div className="row" style={{ gap: 10 }}>
              <CheckCircle2 size={18} color="var(--status-ok)" />
              <div>
                <strong style={{ fontSize: 14, color: "var(--status-ok-text)" }}>
                  Story Complete · {plural(series.episodes.length, "part")} wrapped
                </strong>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)" }}>
                  Finale shipped! Start a brand-new mystery story on {account.handle} or re-open this story for a bonus epilogue.
                </div>
              </div>
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button
                className="hw-btn sm"
                onClick={() => onUpdateStoryMemory({ storyStatus: "ongoing" }, "Re-opened story for follow-up part")}
              >
                Re-open Story
              </button>
              <button className="btn-primary" onClick={onCreateSeries}>
                <Plus size={14} /> Start New Story
              </button>
            </div>
          </div>
        )}

        {/* APPROVE, DOWNLOAD & CONTINUE BAR FOR ACTIVE STORY PART */}
        {ad && ad.beats.length > 0 && !isCompleted && (() => {
          const matchedEp = series.episodes.find((e) => e.id === ad.episodeId);
          const rawMp4 = ad.lastExportMp4 || matchedEp?.lastExportMp4 || "";
          const norm = rawMp4.replace(/\\/g, "/");
          const idx = norm.lastIndexOf("/exports/");
          const activeMp4Url = idx >= 0 ? norm.slice(idx) : norm.startsWith("/exports/") ? norm : "";
          const activePartNum = Number(ad.episodeNumber || 1);
          return (
            <div
              className="panel"
              style={{
                padding: "14px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
                flexWrap: "wrap",
              }}
            >
              <div style={{ minWidth: 220, flex: 1 }}>
                <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <span className="ep-pill" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
                    Part {activePartNum}
                  </span>
                  <strong style={{ fontSize: 13.5, color: "var(--text-primary)" }}>{ad.title}</strong>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {plural(ad.beats.length, "beat")}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 3 }}>
                  {isRendering
                    ? renderProgressText || "Rendering video..."
                    : activeMp4Url
                      ? "Video ready. Download this part directly or continue to the next part."
                      : "Approve this part to build voice + render the MP4 video, then download or continue."}
                </div>
              </div>

              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                {activeMp4Url ? (
                  <a className="btn-primary" href={activeMp4Url} download>
                    <Download size={14} /> Download Part {activePartNum} Video
                  </a>
                ) : onApproveAndRender ? (
                  <button
                    className="btn-primary"
                    disabled={isRendering}
                    onClick={() => onApproveAndRender().catch((e) => setToast((e as Error).message))}
                  >
                    <CheckCircle2 size={14} /> {isRendering ? "Rendering Video..." : `Approve & Render Part ${activePartNum}`}
                  </button>
                ) : null}

                <button
                  className="hw-btn mint"
                  disabled={isRendering}
                  onClick={() => onStartNextEpisode({ archiveCurrent: true })}
                >
                  Make Next Part (Part {activePartNum + 1}) <ArrowRight size={13} />
                </button>

                {onOpenPublish && activeMp4Url && (
                  <button className="hw-btn sm" onClick={onOpenPublish}>
                    Upload Kit
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* DEDUPLICATED SERIALIZED EPISODE RAIL */}
        <div>
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
            <span className="hw-label" style={{ marginBottom: 0 }}>
              Story Parts ({plural(series.episodes.length + (!draftMatchesArchived && ad ? 1 : 0), "part")}{series.plannedParts ? ` · Target ${series.plannedParts} parts` : ""})
            </span>
          </div>

          <div className="ep-rail">
            {series.episodes.map((ep) => {
              const isLoadedInDraft = ep.id === ad?.episodeId;
              const isSel = inspectedEp?.id === ep.id;
              return (
                <button
                  type="button"
                  key={ep.id}
                  className={`ep-thumb-card ${isSel || isLoadedInDraft ? "active" : ""}`}
                  onClick={() => setInspectedEp(isSel ? null : ep)}
                >
                  <div className="ep-thumb-poster">
                    <EpisodePoster
                      sources={[ep.coverImageFile, ep.climaxStillFile]}
                      alt={ep.coverHeadline || ep.title}
                      vaultRevision={vaultRevision}
                    />
                    <div className="ep-thumb-overlay-top">
                      <span className="ep-part-tag">Part {ep.episodeNumber}</span>
                      <span className={`ep-pill ${ep.status}`}>{ep.status.toUpperCase()}</span>
                    </div>
                    <div className="ep-thumb-overlay-title">
                      {ep.coverHeadline || ep.title}
                    </div>
                  </div>
                  <div className="ep-thumb-footer">
                    <span className="ep-thumb-footer-title">{ep.title}</span>
                    {isLoadedInDraft && <span className="ep-loaded-badge">LOADED</span>}
                  </div>
                </button>
              );
            })}

            {/* ONLY RENDER ACTIVE DRAFT CARD IF NOT ALREADY IN episodes */}
            {!draftMatchesArchived && ad && (
              <button
                type="button"
                className="ep-thumb-card active"
                onClick={onOpenDirector}
              >
                <div className="ep-thumb-poster ep-thumb-poster-draft">
                  <div className="ep-thumb-overlay-top">
                    <span className="ep-part-tag draft">Part {ad.episodeNumber}</span>
                    <span className="ep-pill">DRAFT</span>
                  </div>
                  <div className="ep-thumb-overlay-title">
                    {ad.coverHeadline || ad.title}
                  </div>
                </div>
                <div className="ep-thumb-footer">
                  <span className="ep-thumb-footer-title">{ad.title}</span>
                  <span className="ep-beat-count">{plural(ad.beats.length, "beat")}</span>
                </div>
              </button>
            )}

            {/* GUARDED + START NEXT PART */}
            {!isCompleted && (
              <button
                type="button"
                className="ep-thumb-card ep-thumb-card-add"
                onClick={handleStartNextClick}
              >
                <div className="ep-thumb-poster ep-thumb-poster-add">
                  <div className="ep-add-icon">
                    <Plus size={20} strokeWidth={1.8} />
                  </div>
                  <span className="ep-add-label">Start Part {nextNewPartNum}</span>
                </div>
                <div className="ep-thumb-footer">
                  <span className="ep-thumb-footer-title" style={{ color: "var(--text-secondary)" }}>
                    New Episode
                  </span>
                </div>
              </button>
            )}
          </div>

          {inspectedEp && (
            <div
              className="panel"
              style={{
                marginTop: 10,
                padding: "12px 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 14,
                flexWrap: "wrap",
              }}
            >
              <div style={{ flex: 1, minWidth: 240 }}>
                <div className="row" style={{ gap: 8 }}>
                  <strong style={{ fontSize: 13.5 }}>
                    Part {inspectedEp.episodeNumber}: {inspectedEp.title}
                  </strong>
                  <span className={`ep-pill ${inspectedEp.status}`}>{inspectedEp.status.toUpperCase()}</span>
                  <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    {plural(inspectedEp.beats?.length || 0, "beat")}
                  </span>
                  {inspectedEp.qaReport?.durationSec && (
                    <span className="mono" style={{ fontSize: 11, color: "var(--text-secondary)" }}>
                      · {inspectedEp.qaReport.durationSec.toFixed(1)}s
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
                  {inspectedEp.summary || inspectedEp.logline || "Archived episode."}
                </div>
              </div>
              <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                {(() => {
                  const norm = (inspectedEp.lastExportMp4 || "").replace(/\\/g, "/");
                  const idx = norm.lastIndexOf("/exports/");
                  const mp4Url = idx >= 0 ? norm.slice(idx) : norm.startsWith("/exports/") ? norm : "";
                  return mp4Url ? (
                    <a className="hw-btn sm primary" href={mp4Url} download>
                      <Download size={13} /> Download Video
                    </a>
                  ) : null;
                })()}
                {onMarkEpisodePosted && inspectedEp.status !== "posted" && (
                  <button
                    className="hw-btn sm mint"
                    disabled={loadingEp}
                    onClick={async () => {
                      setLoadingEp(true);
                      try {
                        await onMarkEpisodePosted(inspectedEp.id);
                      } finally {
                        setLoadingEp(false);
                      }
                    }}
                  >
                    <CheckCircle2 size={13} /> Mark Posted
                  </button>
                )}
                <button
                  className="hw-btn sm"
                  disabled={loadingEp}
                  onClick={async () => {
                    setLoadingEp(true);
                    try {
                      await onLoadEpisodeDraft(inspectedEp.id, "director");
                    } finally {
                      setLoadingEp(false);
                    }
                  }}
                >
                  <Clapperboard size={13} /> Edit in Storyboard
                </button>
                <button
                  className="hw-btn sm"
                  disabled={loadingEp}
                  onClick={async () => {
                    setLoadingEp(true);
                    try {
                      await onLoadEpisodeDraft(inspectedEp.id, "render");
                    } finally {
                      setLoadingEp(false);
                    }
                  }}
                >
                  <UploadCloud size={13} /> Open Export Kit
                </button>
              </div>
            </div>
          )}
        </div>

        {/* AI STORY DIRECTOR COMPOSER */}
        <div className="composer-card">
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <Sparkles size={15} color="var(--accent-brand)" />
              <span className="section-title">Write Part {effectiveWriteNum}</span>
              {canRewriteCurrentArchived && (
                <div className="seg-tabs">
                  <button
                    className={`seg-tab ${writeTargetMode === "next" ? "active" : ""}`}
                    onClick={() => setWriteTargetMode("next")}
                  >
                    Start Part {maxArchivedNum + 1}
                  </button>
                  <button
                    className={`seg-tab ${writeTargetMode === "rewrite" ? "active" : ""}`}
                    onClick={() => setWriteTargetMode("rewrite")}
                  >
                    Rewrite Part {ad?.episodeNumber}
                  </button>
                </div>
              )}
              <div className="seg-tabs">
                {([
                  { mode: "cliffhanger", label: "Cliffhanger" },
                  { mode: "twist", label: "Plot Twist" },
                  { mode: "finale", label: "Series Finale" },
                ] as const).map((item) => (
                  <button
                    key={item.mode}
                    className={`seg-tab ${endingMode === item.mode ? "active" : ""}`}
                    onClick={() => setEndingMode(item.mode)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
              <button className="hw-btn sm brand" disabled={pitching} onClick={handlePitchIdeas}>
                <Wand2 size={12} /> {pitching ? "Pitching 4 Ideas..." : "Pitch 4 Story Directions"}
              </button>
              {[25, 35, 45, 55].map((sec) => (
                <button
                  key={sec}
                  className={`hw-btn sm ${targetDur === sec ? "primary" : ""}`}
                  onClick={() => setTargetDur(sec)}
                >
                  {sec}s
                </button>
              ))}
              <button className="hw-btn sm" onClick={() => setShowMoreOpts((x) => !x)}>
                {showMoreOpts ? "Hide Comment" : "+ Comment"}
              </button>
            </div>
          </div>

          {pitches.length > 0 && (
            <div>
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
                <span className="hw-label" style={{ marginBottom: 0 }}>
                  Select a Story Direction ({pitchProvider === "offline_fallback" ? "Starter Templates · Add Gemini Key in API Keys for AI" : pitchProvider || "AI Director"})
                </span>
                <button className="hw-btn sm" style={{ padding: "2px 7px", fontSize: 11 }} onClick={() => setPitches([])}>
                  Dismiss
                </button>
              </div>
              <div className="pitch-grid">
                {pitches.map((p) => (
                  <button
                    key={p.id}
                    className={`pitch-card ${selectedPitchId === p.id ? "selected" : ""}`}
                    onClick={() => {
                      setSelectedPitchId(p.id);
                      setEndingMode(p.endingMode);
                      setTopicHint(`${p.headline}: ${p.pitch}`);
                    }}
                  >
                    <div>
                      <div className="row" style={{ justifyContent: "space-between", marginBottom: 5 }}>
                        <span className="mono" style={{ fontSize: 10.5, fontWeight: 600, color: "var(--accent)" }}>
                          {p.label.toUpperCase()}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)", marginBottom: 4 }}>
                        {p.headline}
                      </div>
                      <div style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.4 }}>
                        {p.pitch}
                      </div>
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{p.whyItWorks}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <textarea
            className="hw-textarea"
            style={{ minHeight: 72, fontSize: 13.5 }}
            placeholder="Describe what happens in this part, or click Pitch 4 Story Directions / an open thread chip below..."
            value={topicHint}
            onChange={(e) => setTopicHint(e.target.value)}
          />

          {showMoreOpts && (
            <input
              className="hw-input"
              placeholder="Viewer comment to answer in Beat 1 (optional)..."
              value={viewerComment}
              onChange={(e) => setViewerComment(e.target.value)}
            />
          )}

          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div className="row" style={{ flexWrap: "wrap", gap: 6, flex: 1 }}>
              {series.unresolvedThreads.slice(0, 4).map((th, i) => (
                <button
                  key={i}
                  className="thread-chip"
                  onClick={() => setTopicHint((prev) => (prev ? `${prev} — Address: ${th}` : th))}
                >
                  + {th}
                </button>
              ))}
            </div>

            <button className="btn-primary" disabled={submitting} onClick={handleGenerateClick}>
              {submitting ? "Generating..." : `Generate Part ${effectiveWriteNum}`}
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* 3 GENERATED FRAME-0 HOOK VARIATIONS WITH GEMINI PICK */}
        {hooks.length > 0 && (
          <div>
            <div className="hw-label" style={{ marginBottom: 8 }}>
              Frame-0 Hook Options ({plural(hooks.length, "hook")}) — Click to Lock Beat 1
            </div>
            <div className="grid-3">
              {hooks.slice(0, 3).map((hk, idx) => {
                const isRec = hk.recommended || (!hooks.some((x) => x.recommended) && idx === 0);
                return (
                  <div
                    key={idx}
                    className="panel"
                    style={{
                      padding: 14,
                      boxShadow: isRec ? "0 0 0 1.5px var(--accent), var(--shadow-elevated)" : undefined,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                        <span className="mono" style={{ fontSize: 10.5, color: "var(--accent)", fontWeight: 600 }}>
                          HOOK {String.fromCharCode(65 + idx)}
                        </span>
                        {isRec ? (
                          <span className="ep-pill" style={{ background: "rgba(255, 149, 0, 0.14)", color: "var(--status-warn-text)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Star size={10} fill="currentColor" /> Gemini Pick
                          </span>
                        ) : (
                          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{hk.angle}</span>
                        )}
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.4, color: "var(--text-primary)" }}>
                        &ldquo;{hk.hookLine}&rdquo;
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 6 }}>{hk.whyItHooks}</div>
                    </div>

                    <button className="hw-btn sm" onClick={() => onApplyHookAndOpenDirector(hk.hookLine)}>
                      Use Hook &amp; Edit <ArrowRight size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* COMPACT RECURRING CAST STRIP */}
        {castList.length > 0 && (
          <div className="row" style={{ flexWrap: "wrap", gap: 8, paddingTop: 4 }}>
            <span className="hw-label" style={{ marginBottom: 0, marginRight: 4 }}>Story Cast:</span>
            {castList.map((c) => (
              <button
                key={c.id}
                className="hw-btn sm"
                style={{ padding: "4px 10px 4px 5px" }}
                onClick={() => onOpenCastMember(c.id)}
              >
                <CastAvatar character={c} size={22} />
                <span>{c.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CONFIRMATION MODAL: START NEXT PART */}
      {confirmNextModal && (
        <div className="modal-backdrop" onClick={() => setConfirmNextModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title">Start Part {maxArchivedNum + 1}?</span>
              <button className="hw-btn sm" onClick={() => setConfirmNextModal(false)}>Close</button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Your current active draft (<strong>Part {ad?.episodeNumber}: {ad?.title}</strong>) has unshipped work.
                Continue editing it, archive it safely as a draft, or reset the workspace to Part {maxArchivedNum + 1}?
              </div>
              <div className="row" style={{ justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                <button className="hw-btn sm" onClick={() => setConfirmNextModal(false)}>
                  Keep Editing Part {ad?.episodeNumber}
                </button>
                <button
                  className="hw-btn sm"
                  onClick={async () => {
                    setConfirmNextModal(false);
                    await onStartNextEpisode({ archiveCurrent: false });
                  }}
                >
                  Discard &amp; Reset
                </button>
                <button
                  className="btn-primary"
                  onClick={async () => {
                    setConfirmNextModal(false);
                    await onStartNextEpisode({ archiveCurrent: true });
                  }}
                >
                  Save Draft &amp; Start Part {maxArchivedNum + 1}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: OVERWRITE EXISTING DRAFT BEATS */}
      {confirmOverwriteModal && (
        <div className="modal-backdrop" onClick={() => setConfirmOverwriteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title">Replace Active Draft Beats?</span>
              <button className="hw-btn sm" onClick={() => setConfirmOverwriteModal(false)}>Close</button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                <strong>Part {ad?.episodeNumber}: {ad?.title}</strong> currently has {plural(ad?.beats.length || 0, "beat")}.
                Generating a new script replaces those beats cleanly (Undo restores them anytime).
              </div>
              <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                <button className="hw-btn sm" onClick={() => setConfirmOverwriteModal(false)}>Cancel</button>
                <button className="btn-primary" onClick={runWriterConfirmed}>
                  Yes, Generate Part {effectiveWriteNum} <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {confirmDeleteModal && (
        <div className="modal-backdrop" onClick={() => setConfirmDeleteModal(false)}>
          <div className="modal-box" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title">Delete Project?</span>
              <button className="hw-btn sm" onClick={() => setConfirmDeleteModal(false)}>Close</button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                Are you sure you want to delete <strong>{series.title}</strong>?
              </div>
              <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                <button className="hw-btn" onClick={() => setConfirmDeleteModal(false)}>Cancel</button>
                <button
                  className="hw-btn danger"
                  onClick={async () => {
                    setConfirmDeleteModal(false);
                    await onDeleteProject?.();
                  }}
                >
                  <Trash2 size={13} /> Delete Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
