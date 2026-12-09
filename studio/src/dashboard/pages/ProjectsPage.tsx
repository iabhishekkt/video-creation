import React, { useMemo, useRef, useState } from "react";
import { ArrowRight, Clapperboard, Download, Film, FolderPlus, Plus, Search, Trash2, Upload } from "lucide-react";
import { ProjectStatus, VaultAccount, VaultSeries } from "../types";

type ProjectItem = {
  account: VaultAccount;
  series: VaultSeries;
  postedCount: number;
  renderedCount: number;
  totalVideos: number;
  posterCandidates: string[];
};

export type ProjectsPageProps = {
  accounts: VaultAccount[];
  activeAccountId: string;
  activeSeriesId: string;
  vaultRevision?: number;
  onOpenProject: (accountId: string, seriesId: string) => void;
  onCreateProject: () => void;
  onCreateChannel: () => void;
  onExportBackup?: () => void;
  onImportBackup?: (file: File) => void;
  onDeleteProject?: (accountId: string, seriesId: string, title: string) => Promise<void>;
  onSetProjectStatus?: (accountId: string, seriesId: string, status: ProjectStatus) => Promise<void>;
};

const getProjectStatus = (s: VaultSeries, postedCount: number, renderedCount: number): ProjectStatus => {
  if (s.projectStatus) return s.projectStatus;
  if (s.storyStatus === "completed" || postedCount > 0) return "posted";
  if (renderedCount > 0) return "not_posted";
  return "in_progress";
};

const ProjectPoster: React.FC<{
  candidates: string[];
  alt: string;
  vaultRevision: number;
}> = ({ candidates, alt, vaultRevision }) => {
  const urls = useMemo(
    () =>
      candidates
        .filter(Boolean)
        .map((s) => {
          const base = s.startsWith("/") ? s : `/${s}`;
          return `${base}${base.includes("?") ? "&" : "?"}v=${vaultRevision}`;
        }),
    [candidates.join("|"), vaultRevision]
  );
  const [idx, setIdx] = useState(0);

  React.useEffect(() => {
    setIdx(0);
  }, [urls.join("|")]);

  const active = urls[idx];
  if (!active) {
    return (
      <div className="project-poster-empty" aria-hidden="true">
        <Clapperboard size={22} strokeWidth={1.6} />
      </div>
    );
  }
  return <img src={active} alt={alt} loading="lazy" onError={() => setIdx((c) => c + 1)} />;
};

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  accounts,
  activeAccountId,
  activeSeriesId,
  vaultRevision = 0,
  onOpenProject,
  onCreateProject,
  onCreateChannel,
  onExportBackup,
  onImportBackup,
  onDeleteProject,
  onSetProjectStatus,
}) => {
  const [platformFilter, setPlatformFilter] = useState<"ALL" | "IG" | "YT">("ALL");
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{ accountId: string; seriesId: string; title: string } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const allProjects: ProjectItem[] = useMemo(() => {
    const items: ProjectItem[] = [];
    for (const acc of accounts) {
      for (const s of acc.series) {
        const postedCount = s.episodes.filter((e) => e.status === "posted").length;
        const renderedCount = s.episodes.filter((e) => e.status === "rendered").length;
        const draftHasContent = Boolean(s.activeDraft && !s.episodes.some((e) => e.id === s.activeDraft?.episodeId));
        const totalVideos = s.episodes.length + (draftHasContent ? 1 : 0);

        const posterCandidates: string[] = [];
        for (let i = s.episodes.length - 1; i >= 0; i -= 1) {
          const ep = s.episodes[i];
          if (ep.coverImageFile) posterCandidates.push(ep.coverImageFile);
          if (ep.climaxStillFile) posterCandidates.push(ep.climaxStillFile);
        }
        if (s.activeDraft?.coverImageFile) posterCandidates.push(s.activeDraft.coverImageFile);

        items.push({
          account: acc,
          series: s,
          postedCount,
          renderedCount,
          totalVideos,
          posterCandidates,
        });
      }
    }
    return items;
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allProjects.filter((item) => {
      if (platformFilter !== "ALL" && item.account.platform !== platformFilter) return false;
      if (!q) return true;
      return (
        item.series.title.toLowerCase().includes(q) ||
        item.series.premise.toLowerCase().includes(q) ||
        item.account.handle.toLowerCase().includes(q)
      );
    });
  }, [allProjects, platformFilter, search]);

  const summary = useMemo(() => {
    const totalProjects = allProjects.length;
    const totalVideos = allProjects.reduce((n, p) => n + p.totalVideos, 0);
    const totalPosted = allProjects.reduce((n, p) => n + p.postedCount, 0);
    return { totalProjects, totalVideos, totalPosted };
  }, [allProjects]);

  return (
    <div className="hub-wrap">
      <div className="hub-inner">
        {/* LANDING HERO */}
        <div className="hub-hero">
          <div className="hub-hero-main">
            <h1 className="hub-hero-title">Projects</h1>
            <p className="hub-hero-premise">
              Create a YouTube Shorts or Instagram Reels project, or open any project from your repository to refine its story, videos, and publishing status.
            </p>
          </div>
          <div className="hub-hero-actions">
            {onExportBackup && (
              <button className="hw-btn sm" onClick={onExportBackup} title="Download backup JSON to save on Google Drive">
                <Download size={14} /> Save Backup
              </button>
            )}
            {onImportBackup && (
              <>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onImportBackup(f);
                    e.target.value = "";
                  }}
                />
                <button className="hw-btn sm" onClick={() => importRef.current?.click()} title="Restore backup JSON from Google Drive">
                  <Upload size={14} /> Load Backup
                </button>
              </>
            )}
            <button className="hw-btn sm" onClick={onCreateChannel}>
              <FolderPlus size={14} /> New Channel
            </button>
            <button className="btn-primary" onClick={onCreateProject}>
              <Plus size={15} /> New Project
            </button>
          </div>
        </div>

        {/* SUMMARY STRIP + FILTER BAR */}
        <div className="projects-toolbar">
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <div className="seg-tabs">
              {(["ALL", "IG", "YT"] as const).map((plat) => (
                <button
                  key={plat}
                  className={`seg-tab ${platformFilter === plat ? "active" : ""}`}
                  onClick={() => setPlatformFilter(plat)}
                >
                  {plat === "ALL" ? "All Platforms" : plat === "IG" ? "Instagram" : "YouTube"}
                </button>
              ))}
            </div>

            <div className="projects-stats">
              <span>{summary.totalProjects} {summary.totalProjects === 1 ? "project" : "projects"}</span>
              <span>·</span>
              <span>{summary.totalVideos} {summary.totalVideos === 1 ? "video" : "videos"}</span>
              <span>·</span>
              <span style={{ color: "var(--status-ok-text)" }}>{summary.totalPosted} posted</span>
            </div>
          </div>

          <div className="projects-search-wrap">
            <Search size={14} color="var(--text-muted)" />
            <input
              className="projects-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
            />
          </div>
        </div>

        {/* PROJECT REPOSITORY GRID */}
        <div className="projects-grid">
          <button type="button" className="project-card project-card-new" onClick={onCreateProject}>
            <div className="project-new-icon">
              <Plus size={22} strokeWidth={1.8} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
              Create New Project
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", textAlign: "center", lineHeight: 1.4 }}>
              Pick Instagram or YouTube, name your project, and generate videos
            </div>
          </button>

          {filtered.map(({ account, series, postedCount, renderedCount, totalVideos, posterCandidates }) => {
            const isCurrent = account.id === activeAccountId && series.id === activeSeriesId;
            const projStatus = getProjectStatus(series, postedCount, renderedCount);
            return (
              <div
                role="button"
                tabIndex={0}
                key={`${account.id}_${series.id}`}
                className={`project-card ${isCurrent ? "active" : ""}`}
                onClick={() => onOpenProject(account.id, series.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpenProject(account.id, series.id);
                  }
                }}
              >
                <div className="project-card-media">
                  <ProjectPoster
                    candidates={posterCandidates}
                    alt={series.title}
                    vaultRevision={vaultRevision}
                  />
                  <div className="project-card-media-top">
                    <span className={`plat-badge ${account.platform}`}>{account.platform}</span>
                    <span className="ep-part-tag">
                      <Film size={10} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                      {totalVideos} {totalVideos === 1 ? "Video" : "Videos"}
                    </span>
                  </div>
                </div>

                <div className="project-card-body">
                  <div style={{ fontSize: 11.5, color: "var(--text-muted)", fontWeight: 500 }}>
                    {account.handle} · {series.plannedParts ? `${series.plannedParts} Videos` : "Ongoing"}
                  </div>
                  <div className="project-card-title">{series.title}</div>
                  <div className="project-card-premise">
                    {series.premise || series.genreTone || "No story premise added yet."}
                  </div>

                  <div className="project-card-footer" onClick={(e) => e.stopPropagation()}>
                    <div className="row" style={{ gap: 6 }}>
                      {onSetProjectStatus ? (
                        <select
                          className="hw-select"
                          style={{
                            width: "auto",
                            padding: "3px 8px",
                            fontSize: 11,
                            fontWeight: 600,
                            borderRadius: 99,
                            color:
                              projStatus === "posted"
                                ? "var(--status-ok-text)"
                                : projStatus === "not_posted"
                                  ? "var(--status-warn-text)"
                                  : "var(--accent)",
                          }}
                          value={projStatus}
                          onChange={(e) => onSetProjectStatus(account.id, series.id, e.target.value as ProjectStatus)}
                          aria-label={`Project status for ${series.title}`}
                        >
                          <option value="in_progress">In Progress</option>
                          <option value="not_posted">Not Posted</option>
                          <option value="posted">Posted</option>
                        </select>
                      ) : (
                        <span className={`ep-pill ${projStatus === "posted" ? "posted" : projStatus === "not_posted" ? "rendered" : ""}`}>
                          {projStatus === "posted" ? "Posted" : projStatus === "not_posted" ? "Not Posted" : "In Progress"}
                        </span>
                      )}

                      {onDeleteProject && (
                        <button
                          type="button"
                          className="hw-btn sm danger icon"
                          style={{ width: 26, height: 26, padding: 0 }}
                          title={`Delete "${series.title}"`}
                          onClick={() => setPendingDelete({ accountId: account.id, seriesId: series.id, title: series.title })}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      className="claude-text-link"
                      style={{ color: "var(--accent)", fontWeight: 600, padding: 0 }}
                      onClick={() => onOpenProject(account.id, series.id)}
                    >
                      Open <ArrowRight size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {pendingDelete && (
        <div className="modal-backdrop" onClick={() => setPendingDelete(null)}>
          <div className="modal-box" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title">Delete Project?</span>
              <button type="button" className="hw-btn sm" onClick={() => setPendingDelete(null)}>
                Close
              </button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Are you sure you want to delete <strong>{pendingDelete.title}</strong>?
              </div>
              <div className="row" style={{ justifyContent: "flex-end", gap: 8 }}>
                <button type="button" className="hw-btn" onClick={() => setPendingDelete(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="hw-btn danger"
                  onClick={async () => {
                    const target = pendingDelete;
                    setPendingDelete(null);
                    await onDeleteProject?.(target.accountId, target.seriesId, target.title);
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
