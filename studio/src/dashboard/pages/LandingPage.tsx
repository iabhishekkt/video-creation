import React, { useMemo, useState } from "react";
import { ArrowRight, ArrowUp, Film, FolderKanban, KeyRound, Moon, Plus, Sun } from "lucide-react";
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
  const [plat, setPlat] = useState<"IG" | "YT">("IG");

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
      {/* MINIMAL TOP BAR */}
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
              Studio
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("director")}>
              Storyboard
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("render")}>
              Publish
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("settings")}>
              <KeyRound size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
              API Keys
            </button>
          </nav>

          <div className="row" style={{ gap: 10 }}>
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

      {/* CLAUDE-MINIMAL CENTERED STAGE */}
      <main className="claude-stage">
        <div className="claude-center">
          <h1 className="claude-title">What story are we making?</h1>

          {/* Centered Composer / Launcher Card */}
          <div className="claude-box" onClick={() => onCreateProject(plat)}>
            <div className="claude-box-prompt">
              Start a new {plat === "IG" ? "Instagram Reels" : "YouTube Shorts"} project…
            </div>
            <div className="claude-box-bar" onClick={(e) => e.stopPropagation()}>
              <div className="seg-tabs">
                <button
                  type="button"
                  className={`seg-tab ${plat === "IG" ? "active" : ""}`}
                  onClick={() => setPlat("IG")}
                >
                  Instagram
                </button>
                <button
                  type="button"
                  className={`seg-tab ${plat === "YT" ? "active" : ""}`}
                  onClick={() => setPlat("YT")}
                >
                  YouTube
                </button>
              </div>

              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="hw-btn sm" onClick={onOpenRepository}>
                  Repository
                </button>
                <button
                  type="button"
                  className="claude-send-btn"
                  onClick={() => onCreateProject(plat)}
                  title="Create New Project"
                >
                  <ArrowUp size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* Quiet Recent Projects Strip */}
          {recentProjects.length > 0 && (
            <div className="claude-recent-wrap">
              <div className="claude-recent-head">
                <span>Recent</span>
                <button type="button" className="claude-text-link" onClick={onOpenRepository}>
                  All projects <ArrowRight size={12} />
                </button>
              </div>
              <div className="claude-recent-grid">
                {recentProjects.map(({ account, series, videosCount, postedCount }) => (
                  <button
                    type="button"
                    key={`${account.id}_${series.id}`}
                    className="claude-recent-card"
                    onClick={() => onOpenProject(account.id, series.id)}
                  >
                    <div className="row" style={{ justifyContent: "space-between", width: "100%" }}>
                      <span className={`plat-badge ${account.platform}`}>{account.platform}</span>
                      <span className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                        {videosCount} {videosCount === 1 ? "video" : "videos"}
                        {postedCount > 0 ? ` · ${postedCount} live` : ""}
                      </span>
                    </div>
                    <div className="claude-recent-title">{series.title}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {recentProjects.length === 0 && (
            <button type="button" className="hw-btn sm" onClick={() => onCreateProject(plat)}>
              <Plus size={13} /> New Project
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
