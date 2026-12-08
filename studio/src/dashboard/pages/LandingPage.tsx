import React, { useMemo } from "react";
import { ArrowRight, Clapperboard, Film, FolderKanban, KeyRound, Moon, Plus, Sparkles, Sun, UploadCloud, Users } from "lucide-react";
import { VaultAccount } from "../types";

export type LandingPageProps = {
  accounts: VaultAccount[];
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onCreateProject: (defaultPlatform?: "IG" | "YT") => void;
  onOpenRepository: () => void;
  onOpenProject: (accountId: string, seriesId: string) => void;
  onNavigate: (page: "projects" | "hub" | "director" | "cast" | "render" | "settings") => void;
};

export const LandingPage: React.FC<LandingPageProps> = ({
  accounts,
  theme,
  onToggleTheme,
  onCreateProject,
  onOpenRepository,
  onOpenProject,
  onNavigate,
}) => {
  const recentProjects = useMemo(() => {
    const list: Array<{
      account: VaultAccount;
      series: VaultAccount["series"][number];
      videosCount: number;
      postedCount: number;
    }> = [];
    for (const acc of accounts) {
      for (const s of acc.series) {
        const postedCount = s.episodes.filter((e) => e.status === "posted").length;
        const hasDraft = Boolean(s.activeDraft && !s.episodes.some((e) => e.id === s.activeDraft?.episodeId));
        list.push({
          account: acc,
          series: s,
          videosCount: s.episodes.length + (hasDraft ? 1 : 0),
          postedCount,
        });
      }
    }
    return list.slice(0, 4);
  }, [accounts]);

  return (
    <div className="landing-shell">
      {/* TOP NAVIGATION BAR */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <button type="button" className="landing-brand" onClick={() => onNavigate("projects")}>
            <span className="apple-app-badge">
              <Film size={13} strokeWidth={2.2} />
            </span>
            <span className="landing-brand-name">RinoShek</span>
          </button>

          <nav className="landing-nav-links" aria-label="Primary navigation">
            <button type="button" className="landing-nav-link" onClick={onOpenRepository}>
              <FolderKanban size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Projects
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("hub")}>
              <Film size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Overview
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("director")}>
              <Clapperboard size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Storyboard
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("cast")}>
              <Users size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Cast &amp; Sets
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("render")}>
              <UploadCloud size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              Publish
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("settings")}>
              <KeyRound size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              API Keys
            </button>
          </nav>

          <div className="row" style={{ gap: 10 }}>
            <button type="button" className="btn-primary" onClick={() => onCreateProject()}>
              <Plus size={14} /> New Project
            </button>
            <button
              type="button"
              className="theme-toggle-pill"
              onClick={onToggleTheme}
              aria-label={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              title={theme === "light" ? "Dark Mode" : "Light Mode"}
            >
              <span className={`theme-toggle-thumb ${theme === "dark" ? "dark" : ""}`}>
                {theme === "light" ? <Sun size={12} /> : <Moon size={12} />}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN EDITORIAL CONTENT */}
      <main className="landing-main">
        {/* HERO */}
        <section className="landing-hero">
          <span className="landing-eyebrow">
            <Sparkles size={13} color="var(--accent)" /> RinoShek Video Studio
          </span>
          <h1 className="landing-headline">
            Direct serialized vertical stories, <em>effortlessly</em>.
          </h1>
          <p className="landing-sub">
            Create dedicated Instagram Reels and YouTube Shorts projects, refine every beat and voiceover, track posted vs. draft episodes, and download individual 9:16 videos in one calm workspace.
          </p>
          <div className="landing-cta-row">
            <button type="button" className="btn-primary landing-btn-lg" onClick={() => onCreateProject("IG")}>
              <Plus size={15} /> Create Instagram Project
            </button>
            <button type="button" className="hw-btn landing-btn-lg" onClick={() => onCreateProject("YT")}>
              <Plus size={15} /> Create YouTube Project
            </button>
            <button type="button" className="hw-btn landing-btn-lg" onClick={onOpenRepository}>
              Open Project Repository <ArrowRight size={14} />
            </button>
          </div>
        </section>

        {/* RECENT PROJECTS QUICK ACCESS */}
        {recentProjects.length > 0 && (
          <section>
            <div className="landing-section-head">
              <h2 className="landing-section-title">Your Project Repository</h2>
              <button type="button" className="hw-btn sm" onClick={onOpenRepository}>
                View All Projects <ArrowRight size={13} />
              </button>
            </div>
            <div className="projects-grid">
              {recentProjects.map(({ account, series, videosCount, postedCount }) => (
                <button
                  type="button"
                  key={`${account.id}_${series.id}`}
                  className="project-card"
                  onClick={() => onOpenProject(account.id, series.id)}
                >
                  <div className="project-card-body">
                    <div className="row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
                      <span className={`plat-badge ${account.platform}`}>{account.platform}</span>
                      <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                        {videosCount} {videosCount === 1 ? "video" : "videos"}
                      </span>
                    </div>
                    <div className="project-card-title">{series.title}</div>
                    <div className="project-card-premise">
                      {series.premise || series.genreTone || "Open project to refine story & videos."}
                    </div>
                    <div className="project-card-footer">
                      <span className={`ep-pill ${postedCount > 0 ? "posted" : ""}`}>
                        {postedCount > 0 ? `${postedCount} Posted` : "Draft"}
                      </span>
                      <span className="project-open-link">
                        Open Studio <ArrowRight size={13} />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 3-STEP WORKFLOW */}
        <section>
          <div className="landing-section-head">
            <h2 className="landing-section-title">How RinoShek Works</h2>
          </div>
          <div className="landing-steps-grid">
            <div className="landing-step-card">
              <span className="landing-step-num">01 · PROJECT</span>
              <strong style={{ fontSize: 14.5 }}>Pick Platform &amp; Story</strong>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Choose Instagram Reels or YouTube Shorts, set the number of parts, and generate a 12-beat script with 3 Frame-0 hooks.
              </span>
            </div>
            <div className="landing-step-card">
              <span className="landing-step-num">02 · REFINE</span>
              <strong style={{ fontSize: 14.5 }}>Storyboard, Cast &amp; Audio</strong>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Tweak captions, character poses, sets, and voiceovers while previewing live inside the 9:16 Remotion player.
              </span>
            </div>
            <div className="landing-step-card">
              <span className="landing-step-num">03 · SHIP</span>
              <strong style={{ fontSize: 14.5 }}>Download &amp; Chain Next Part</strong>
              <span style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                Approve and download each individual MP4 video, mark parts Posted, and continue directly into Part N+1.
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
