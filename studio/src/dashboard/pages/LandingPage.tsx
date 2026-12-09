import React, { useState } from "react";
import { ArrowRight, Film, FolderKanban, KeyRound, LogIn, LogOut, Moon, Plus, Sun } from "lucide-react";
import { VaultAccount } from "../types";

export type LandingPageProps = {
  accounts: VaultAccount[];
  isAuthenticated: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onCreateProject: (defaultPlatform?: "IG" | "YT") => void;
  onOpenRepository: () => void;
  onOpenProject: (accountId: string, seriesId: string) => void;
  onNavigate: (page: "projects" | "hub" | "director" | "cast" | "render" | "settings") => void;
};

export const LandingPage: React.FC<LandingPageProps> = ({
  isAuthenticated,
  onLoginSuccess,
  onLogout,
  theme,
  onToggleTheme,
  onCreateProject,
  onOpenRepository,
  onNavigate,
}) => {
  const [loginOpen, setLoginOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim() === "ShekRino" && password === "123456") {
      setLoginErr("");
      setLoginOpen(false);
      setUsername("");
      setPassword("");
      onLoginSuccess();
    } else {
      setLoginErr("Invalid username or password.");
    }
  };

  return (
    <div className="gallery-shell">
      <div className="gallery-glow" aria-hidden="true" />

      {/* TOP BAR */}
      <header className="gallery-nav">
        <div className="row" style={{ gap: 12 }}>
          <div className="landing-brand" style={{ cursor: "default" }}>
            <span className="apple-app-badge">
              <Film size={13} strokeWidth={2.2} />
            </span>
            <span className="landing-brand-name">RinoShek</span>
          </div>

          {!isAuthenticated && (
            <button
              type="button"
              className="hw-btn sm"
              onClick={() => {
                setLoginErr("");
                setLoginOpen(true);
              }}
            >
              <LogIn size={13} /> Login
            </button>
          )}
        </div>

        <div className="row" style={{ gap: 14 }}>
          {isAuthenticated && (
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
              <button type="button" className="landing-nav-link" onClick={onLogout} title="Log out">
                <LogOut size={12} style={{ marginRight: 4, verticalAlign: "-1px" }} />
                Logout
              </button>
            </nav>
          )}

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

      {/* FLOATING DOCK — ONLY VISIBLE AFTER LOGIN */}
      {isAuthenticated ? (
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
      ) : (
        <div style={{ height: 28 }} />
      )}

      {/* LOGIN POPUP */}
      {loginOpen && (
        <div className="modal-backdrop" onClick={() => setLoginOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title">Sign in to RinoShek</span>
              <button type="button" className="hw-btn sm" onClick={() => setLoginOpen(false)}>
                Close
              </button>
            </div>
            <form className="modal-body" onSubmit={handleLoginSubmit}>
              <div>
                <label className="hw-label">Username</label>
                <input
                  autoFocus
                  className="hw-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  autoComplete="username"
                  required
                />
              </div>
              <div>
                <label className="hw-label">Password</label>
                <input
                  className="hw-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                />
              </div>
              {loginErr && (
                <div style={{ fontSize: 12, color: "var(--status-bad-text)" }}>{loginErr}</div>
              )}
              <div className="row" style={{ justifyContent: "flex-end", marginTop: 4 }}>
                <button type="button" className="hw-btn" onClick={() => setLoginOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
