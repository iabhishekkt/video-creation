import React from "react";
import { ArrowRight, Film, FolderKanban, KeyRound, Moon, Plus, Sun } from "lucide-react";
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
  theme,
  onToggleTheme,
  onCreateProject,
  onOpenRepository,
  onNavigate,
}) => {
  return (
    <div className="gallery-shell">
      <div className="gallery-glow" aria-hidden="true" />

      {/* QUIET TOP BAR */}
      <header className="gallery-nav">
        <button type="button" className="landing-brand" onClick={() => onNavigate("projects")}>
          <span className="apple-app-badge">
            <Film size={13} strokeWidth={2.2} />
          </span>
          <span className="landing-brand-name">RinoShek</span>
        </button>

        <div className="row" style={{ gap: 14 }}>
          <nav className="landing-nav-links" aria-label="Primary navigation">
            <button type="button" className="landing-nav-link" onClick={onOpenRepository}>
              Projects
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("hub")}>
              Studio
            </button>
            <button type="button" className="landing-nav-link" onClick={() => onNavigate("settings")}>
              <KeyRound size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
              Keys
            </button>
          </nav>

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
      </header>

      {/* SCULPTURAL CENTERPIECE */}
      <main className="gallery-center">
        <div className="gallery-hero">
          <h1 className="gallery-headline">
            STORY, NOT
            <br />
            NOISE.
          </h1>
          <p className="gallery-sub">
            RinoShek directs the space between every frame and voice
          </p>
          <div className="gallery-reflection" aria-hidden="true">
            <span>STORY, NOT</span>
            <br />
            <span>NOISE.</span>
          </div>
        </div>
      </main>

      {/* FLOATING DOCK */}
      <footer className="gallery-dock-wrap">
        <div className="gallery-dock">
          <button type="button" className="gallery-dock-btn" onClick={onOpenRepository}>
            <FolderKanban size={14} /> Projects
          </button>
          <button type="button" className="gallery-dock-primary" onClick={() => onCreateProject("IG")}>
            <Plus size={14} /> New Project
          </button>
          <button type="button" className="gallery-dock-btn" onClick={() => onNavigate("hub")}>
            Studio <ArrowRight size={13} />
          </button>
        </div>
      </footer>
    </div>
  );
};
