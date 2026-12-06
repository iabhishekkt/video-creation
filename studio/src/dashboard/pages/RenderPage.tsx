import React, { useMemo, useState } from "react";
import { Player } from "@remotion/player";
import { AlertTriangle, ArrowRight, Check, CheckCircle2, ChevronDown, Copy, Download, Film, Image as ImageIcon, Sparkles } from "lucide-react";
import { FernCoverScene } from "../../fern/FernCoverScene";
import { FernMasterScene } from "../../fern/FernMasterScene";
import { FernEpisodeManifest } from "../../fern/types";
import { api } from "../api";
import { setToast, useStudioJobsSnapshot } from "../studioStore";
import { BackgroundTaskItem, PublishKit, RenderJobStatus, VaultAccount, VaultSeries } from "../types";

export type RenderPageProps = {
  account: VaultAccount;
  series: VaultSeries;
  manifest: FernEpisodeManifest;
  vaultRevision?: number;
  draftPublishKit?: PublishKit;
  activeRenderTask?: BackgroundTaskItem;
  onChangePublishKit: (pk: PublishKit) => void;
  onStartRender: (mode: "stills" | "hook_6s" | "full_mp4" | "ab_hook_pack" | "publish_bundle") => Promise<void>;
  onCancelRender: (jobId: string) => void;
  onCommitEpisode: () => Promise<void>;
  onMarkPosted: (episodeId: string, platformUrl: string, startNext?: boolean) => Promise<void>;
};

export const RenderPage: React.FC<RenderPageProps> = ({
  account,
  series,
  manifest,
  vaultRevision = 0,
  draftPublishKit,
  activeRenderTask,
  onChangePublishKit,
  onStartRender,
  onCancelRender,
  onCommitEpisode,
  onMarkPosted,
}) => {
  const { jobs } = useStudioJobsSnapshot();
  const [selectedRenderJob, setSelectedRenderJob] = useState<RenderJobStatus | null>(null);
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string>("");
  const [previewTab, setPreviewTab] = useState<"video" | "cover" | "sheet">("video");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [commitPreviewOpen, setCommitPreviewOpen] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [postUrlInput, setPostUrlInput] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const ad = series.activeDraft;
  const archivedEp = [...series.episodes].reverse().find((e) => e.id === ad?.episodeId);

  const renderTasks = useMemo(
    () =>
      jobs.filter(
        (j) => j.kind === "render" && j.accountId === account.id && j.seriesId === series.id
      ),
    [jobs, account.id, series.id]
  );

  const latestDone: BackgroundTaskItem | undefined = renderTasks.find(
    (j) => j.status === "done" && ((ad?.episodeId && j.episodeId === ad.episodeId) || (ad?.title && j.title.includes(ad.title)))
  );

  const activeRenderJob =
    selectedRenderJob &&
    ((ad?.episodeId && selectedRenderJob.episodeId === ad.episodeId) || (ad?.title && selectedRenderJob.title === ad.title))
      ? selectedRenderJob
      : null;

  React.useEffect(() => {
    setSelectedVideoUrl("");
    if (!latestDone) {
      setSelectedRenderJob(null);
      return;
    }
    api
      .getRenderStatus(latestDone.jobId)
      .then((st) => {
        setSelectedRenderJob(st);
        if (st.mp4Url) {
          setSelectedVideoUrl(st.mp4Url);
          setPreviewTab("video");
        } else if (st.coverImageUrl) {
          setPreviewTab("cover");
        } else if (st.contactSheetUrl) {
          setPreviewTab("sheet");
        }
      })
      .catch(() => {});
  }, [latestDone?.jobId, ad?.episodeId]);

  const activeQa =
    activeRenderJob?.qaReport ||
    archivedEp?.qaReport ||
    null;

  const epNum = ad?.episodeNumber || series.episodes.length + 1;
  const isFinale = ad?.endingMode === "finale";
  const baseTitle = ad?.title || "UNTITLED";
  const smartYtTitle = baseTitle.toLowerCase().includes(`part ${epNum}`)
    ? `${baseTitle} #Shorts`
    : `${baseTitle} (Part ${epNum}) #Shorts`;

  const pk: PublishKit = draftPublishKit || ad?.publishKit || {
    ytTitle: smartYtTitle,
    igCaption: `Part ${epNum}: ${ad?.logline || baseTitle}\n\nDid you catch what happened right before lockdown?`,
    hashtags: ["#storytime", "#mystery", "#shorts", `#part${epNum}`],
    pinnedComment: isFinale
      ? `Did you call the finale twist before Part ${epNum}? Follow for our next mystery!`
      : `What should happen in Part ${epNum + 1}? Drop your theory below!`,
    coverHeadline: ad?.coverHeadline || baseTitle,
  };

  const patchPk = (patch: Partial<PublishKit>) => {
    onChangePublishKit({ ...pk, ...patch });
  };

  const rawArchivedMp4 = archivedEp?.lastExportMp4 || ad?.lastExportMp4 || "";
  const archivedVideoUrl = useMemo(() => {
    if (!rawArchivedMp4) return "";
    const norm = rawArchivedMp4.replace(/\\/g, "/");
    const idx = norm.lastIndexOf("/exports/");
    if (idx >= 0) return norm.slice(idx);
    if (norm.startsWith("/exports/")) return norm;
    return "";
  }, [rawArchivedMp4]);

  const videoSrc = (activeRenderJob?.mp4Url && selectedVideoUrl ? selectedVideoUrl : "") || archivedVideoUrl;
  const coverUrl =
    activeRenderJob?.coverImageUrl ||
    archivedEp?.coverImageFile ||
    ad?.coverImageFile ||
    "";

  const copyText = async (key: string, txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedKey(key);
      setToast("Copied to clipboard");
      window.setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setToast("Select text and copy manually");
    }
  };

  const handleConfirmCommit = async () => {
    setCommitting(true);
    try {
      await onCommitEpisode();
      setCommitPreviewOpen(false);
    } finally {
      setCommitting(false);
    }
  };

  const handleMarkPosted = async (startNext: boolean) => {
    setCommitting(true);
    try {
      await onMarkPosted(ad.episodeId, postUrlInput, startNext);
      setCommitPreviewOpen(false);
    } finally {
      setCommitting(false);
    }
  };

  const igFullCaption = `${pk.igCaption}\n\n${(pk.hashtags || []).join(" ")}`.trim();

  return (
    <div className="publish-wrap">
      <div className="publish-grid">
        {/* LEFT COLUMN: VIDEO | COVER | QA SHEET MONITOR */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div className="seg-tabs">
              <button className={`seg-tab ${previewTab === "video" ? "active" : ""}`} onClick={() => setPreviewTab("video")}>
                <Film size={12} /> Video
              </button>
              <button className={`seg-tab ${previewTab === "cover" ? "active" : ""}`} onClick={() => setPreviewTab("cover")}>
                <ImageIcon size={12} /> Cover
              </button>
              {activeRenderJob?.contactSheetUrl && (
                <button className={`seg-tab ${previewTab === "sheet" ? "active" : ""}`} onClick={() => setPreviewTab("sheet")}>
                  QA Sheet
                </button>
              )}
            </div>

            {activeQa && (
              <span
                className="mono"
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  padding: "4px 8px",
                  borderRadius: 6,
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                  background: activeQa.passed ? "rgba(34,197,94,0.14)" : "rgba(245,158,11,0.16)",
                  color: activeQa.passed ? "var(--status-ok)" : "var(--status-warn)",
                }}
              >
                {activeQa.passed ? "QA PASS" : "WARN"}
              </span>
            )}
          </div>

          {previewTab === "video" && (
            videoSrc ? (
              <video
                key={videoSrc}
                src={videoSrc}
                controls
                style={{
                  width: "100%",
                  maxHeight: 620,
                  aspectRatio: "9 / 16",
                  background: "#000",
                  border: "1px solid var(--border-strong)",
                  borderRadius: 14,
                  boxShadow: "0 24px 64px rgba(0,0,0,0.85)",
                }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  aspectRatio: "9 / 16",
                  maxHeight: 600,
                  borderRadius: 14,
                  overflow: "hidden",
                  border: "1px solid var(--border-strong)",
                  background: "#000",
                }}
              >
                <Player
                  component={FernMasterScene}
                  inputProps={{ manifest: { ...manifest, renderQuality: "draft" } }}
                  durationInFrames={Math.max(30, manifest.totalFrames || 180)}
                  compositionWidth={1080}
                  compositionHeight={1920}
                  fps={manifest.fps || 30}
                  style={{ width: "100%", height: "100%" }}
                  controls
                  loop
                />
              </div>
            )
          )}

          {previewTab === "cover" && (
            coverUrl ? (
              <img
                src={`${coverUrl.startsWith("/") ? coverUrl : `/${coverUrl}`}${coverUrl.includes("?") ? "&" : "?"}v=${vaultRevision}`}
                alt="9:16 Cover Thumbnail"
                style={{
                  width: "100%",
                  maxHeight: 620,
                  aspectRatio: "9 / 16",
                  objectFit: "cover",
                  border: "1px solid var(--border-strong)",
                  borderRadius: 14,
                }}
              />
            ) : (
              <div
                style={{
                  width: "100%",
                  aspectRatio: "9 / 16",
                  maxHeight: 600,
                  borderRadius: 14,
                  overflow: "hidden",
                  border: "1px solid var(--border-strong)",
                  background: "#000",
                }}
              >
                <Player
                  component={FernCoverScene}
                  inputProps={{ manifest }}
                  durationInFrames={1}
                  compositionWidth={1080}
                  compositionHeight={1920}
                  fps={30}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
            )
          )}

          {previewTab === "sheet" && activeRenderJob?.contactSheetUrl && (
            <img
              src={`${activeRenderJob.contactSheetUrl}${activeRenderJob.contactSheetUrl.includes("?") ? "&" : "?"}v=${vaultRevision}`}
              alt="QA Contact Sheet"
              style={{ width: "100%", border: "1px solid var(--border-strong)", borderRadius: 10 }}
            />
          )}

          {activeRenderJob?.variantUrls && activeRenderJob.variantUrls.length > 0 && (
            <div className="row" style={{ flexWrap: "wrap", gap: 6, width: "100%" }}>
              {activeRenderJob.variantUrls.map((v) => (
                <button
                  key={v.label}
                  className={`hw-btn sm ${selectedVideoUrl === v.mp4Url ? "primary" : ""}`}
                  onClick={() => { setSelectedVideoUrl(v.mp4Url); setPreviewTab("video"); }}
                >
                  Hook {v.label} ({v.durationSec}s)
                </button>
              ))}
            </div>
          )}

          <div className="row" style={{ width: "100%", justifyContent: "space-between", gap: 8 }}>
            {videoSrc ? (
              <a className="btn-primary" style={{ flex: 1 }} href={videoSrc} download>
                <Download size={14} /> Download Video (MP4)
              </a>
            ) : (
              <button
                className="hw-btn"
                style={{ flex: 1 }}
                disabled={Boolean(activeRenderTask)}
                onClick={() => onStartRender("full_mp4")}
              >
                <Download size={14} /> {activeRenderTask ? `Rendering (${activeRenderTask.progressPct}%)...` : "Render & Download MP4"}
              </button>
            )}
            {coverUrl && (
              <a className="hw-btn" href={coverUrl.startsWith("/") ? coverUrl : `/${coverUrl}`} download>
                <Download size={14} /> Cover JPG
              </a>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: EXPORT CTA + AUTO-SAVING UPLOAD KIT + PART N+1 HANDOFF */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
            <div>
              <div className="mono" style={{ fontSize: 11, color: "var(--accent-brand)", fontWeight: 600 }}>
                PART {String(epNum).padStart(2, "0")} · {isFinale ? "SERIES FINALE" : "EXPORT & UPLOAD KIT"}
              </div>
              <h2 style={{ margin: "2px 0 0", fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 700 }}>
                {ad?.title}
              </h2>
            </div>

            <div className="row" style={{ gap: 8, position: "relative" }}>
              <button className="hw-btn sm" onClick={() => setToolsOpen((o) => !o)}>
                Testing Tools <ChevronDown size={13} />
              </button>
              {toolsOpen && (
                <div className="ws-popover" style={{ left: "auto", right: 0, top: "calc(100% + 6px)", width: 220 }}>
                  <button className="cmd-item" onClick={() => { setToolsOpen(false); onStartRender("stills"); }}>
                    <span>Beat Stills ($0 JPG)</span>
                  </button>
                  <button className="cmd-item" onClick={() => { setToolsOpen(false); onStartRender("hook_6s"); }}>
                    <span>6s Hook Proof (MP4)</span>
                  </button>
                  <button className="cmd-item" onClick={() => { setToolsOpen(false); onStartRender("ab_hook_pack"); }}>
                    <span>A/B Hook Pack (3x MP4)</span>
                  </button>
                </div>
              )}
              <button className="btn-primary" disabled={Boolean(activeRenderTask)} onClick={() => onStartRender("publish_bundle")}>
                <Sparkles size={14} /> {activeRenderTask ? `Exporting (${activeRenderTask.progressPct}%)...` : "Export Episode + Upload Kit"}
              </button>
            </div>
          </div>

          {activeRenderTask && (
            <div className="panel" style={{ padding: "12px 14px", borderColor: "rgba(255,87,34,0.4)", display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>{activeRenderTask.progressText}</span>
                <button className="hw-btn sm danger" onClick={() => onCancelRender(activeRenderTask.jobId)}>
                  Cancel Export
                </button>
              </div>
              <div className="prog-bar">
                <div className="prog-bar-fill" style={{ width: `${Math.max(10, activeRenderTask.progressPct || 15)}%` }} />
              </div>
            </div>
          )}

          {/* EDITABLE AUTO-SAVING UPLOAD COPY */}
          <div className="copy-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <label className="hw-label" style={{ marginBottom: 0 }}>YouTube Shorts Title</label>
              <button className="hw-btn sm" onClick={() => copyText("yt", pk.ytTitle)}>
                {copiedKey === "yt" ? <Check size={12} /> : <Copy size={12} />} {copiedKey === "yt" ? "Copied" : "Copy"}
              </button>
            </div>
            <input
              className="hw-input"
              value={pk.ytTitle}
              onChange={(e) => patchPk({ ytTitle: e.target.value })}
            />
          </div>

          <div className="copy-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <label className="hw-label" style={{ marginBottom: 0 }}>Instagram Reels Caption &amp; Hashtags</label>
              <button className="hw-btn sm" onClick={() => copyText("ig", igFullCaption)}>
                {copiedKey === "ig" ? <Check size={12} /> : <Copy size={12} />} {copiedKey === "ig" ? "Copied" : "Copy All"}
              </button>
            </div>
            <textarea
              className="hw-textarea"
              style={{ minHeight: 74 }}
              value={pk.igCaption}
              onChange={(e) => patchPk({ igCaption: e.target.value })}
            />
            <input
              className="hw-input mono"
              style={{ fontSize: 12 }}
              value={(pk.hashtags || []).join(" ")}
              onChange={(e) =>
                patchPk({
                  hashtags: e.target.value
                    .split(/[\s,]+/)
                    .map((t) => t.trim())
                    .filter(Boolean),
                })
              }
              placeholder="#storytime #mystery #shorts"
            />
          </div>

          <div className="copy-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <label className="hw-label" style={{ marginBottom: 0 }}>First Pinned Comment</label>
              <button className="hw-btn sm" onClick={() => copyText("pin", pk.pinnedComment)}>
                {copiedKey === "pin" ? <Check size={12} /> : <Copy size={12} />} {copiedKey === "pin" ? "Copied" : "Copy"}
              </button>
            </div>
            <input
              className="hw-input"
              value={pk.pinnedComment}
              onChange={(e) => patchPk({ pinnedComment: e.target.value })}
            />
          </div>

          {/* QA SCORECARD & CONTINUITY HANDOFF */}
          <div className="panel" style={{ padding: 14, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div className="row" style={{ gap: 16 }}>
              <div>
                <div className="hw-label" style={{ marginBottom: 1 }}>Duration</div>
                <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                  {activeQa?.durationSec?.toFixed(1) || manifest.totalDurationSec?.toFixed(1) || "--"}s
                </div>
              </div>
              <div>
                <div className="hw-label" style={{ marginBottom: 1 }}>Loudness</div>
                <div className="mono" style={{ fontSize: 13, fontWeight: 600, color: "var(--status-ok)" }}>
                  {activeQa?.ebur128?.integrated_lufs?.toFixed(1) || "--"} LUFS
                </div>
              </div>
              <div>
                <div className="hw-label" style={{ marginBottom: 1 }}>True Peak</div>
                <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                  {activeQa?.ebur128?.true_peak_dbfs?.toFixed(1) || "--"} dBTP
                </div>
              </div>
            </div>

            {!videoSrc ? (
              <button className="hw-btn brand" onClick={() => setCommitPreviewOpen(true)}>
                <AlertTriangle size={13} /> Export MP4 First (or Mark Posted)
              </button>
            ) : isFinale ? (
              <button className="hw-btn mint" onClick={() => setCommitPreviewOpen(true)}>
                <CheckCircle2 size={14} /> Mark Posted &amp; Complete Story <ArrowRight size={13} />
              </button>
            ) : (
              <button className="hw-btn mint" onClick={() => setCommitPreviewOpen(true)}>
                <CheckCircle2 size={14} /> Mark Posted &amp; Start Part {epNum + 1} <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* PUBLISH & ADVANCE PART N+1 MODAL */}
      {commitPreviewOpen && (
        <div className="modal-backdrop" onClick={() => setCommitPreviewOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title">
                {isFinale ? `Complete Story · Ship Part ${epNum}` : `Ship Part ${epNum} & Chain Part ${epNum + 1}`}
              </span>
              <button className="hw-btn sm" onClick={() => setCommitPreviewOpen(false)}>Close</button>
            </div>
            <div className="modal-body">
              {!videoSrc && (
                <div style={{ padding: "10px 13px", borderRadius: 8, background: "rgba(255, 149, 0, 0.12)", border: "1px solid rgba(255, 149, 0, 0.28)", color: "var(--status-warn-text)", fontSize: 12.5 }}>
                  Heads up: no rendered MP4 has been exported for Part {epNum} yet. Click Export Episode first, or confirm below if you exported externally.
                </div>
              )}

              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{ad?.title}</div>
              <div>
                <label className="hw-label">Posted Reel / Short URL (optional)</label>
                <input
                  className="hw-input"
                  value={postUrlInput}
                  onChange={(e) => setPostUrlInput(e.target.value)}
                  placeholder="https://youtube.com/shorts/... or https://instagram.com/reel/..."
                />
              </div>

              <div className="panel" style={{ padding: 12, fontSize: 12.5, background: "var(--bg-input)" }}>
                <div className="hw-label" style={{ color: "var(--status-ok)" }}>
                  Canon Facts to Lock ({(ad?.newLoreFacts || []).length})
                </div>
                {(ad?.newLoreFacts || []).length > 0
                  ? (ad?.newLoreFacts || []).map((f, i) => <div key={i}>+ {f}</div>)
                  : <div style={{ color: "var(--text-muted)" }}>None queued</div>}

                <div className="hw-label" style={{ color: "var(--status-warn)", marginTop: 10 }}>
                  Open Cliffhanger Loops ({(ad?.newThreads || []).length})
                </div>
                {(ad?.newThreads || []).length > 0
                  ? (ad?.newThreads || []).map((t, i) => <div key={i}>+ {t}</div>)
                  : <div style={{ color: "var(--text-muted)" }}>None queued</div>}
              </div>

              <div className="row" style={{ justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                {videoSrc && (
                  <a className="hw-btn sm" href={videoSrc} download>
                    <Download size={13} /> Download Video
                  </a>
                )}
                <button className="hw-btn sm" disabled={committing} onClick={handleConfirmCommit}>
                  Save Draft to Bible
                </button>
                <button className="hw-btn sm" disabled={committing} onClick={() => handleMarkPosted(false)}>
                  Mark Posted Only
                </button>
                <button className="btn-primary" disabled={committing} onClick={() => handleMarkPosted(true)}>
                  {isFinale ? "Mark Posted & Complete Story" : `Post & Start Part ${epNum + 1}`} <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
