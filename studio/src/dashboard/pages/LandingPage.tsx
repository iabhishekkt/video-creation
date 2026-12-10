import React, { useEffect, useState } from "react";
import { ArrowRight, FolderKanban, KeyRound, LogOut, Moon, Plus, Sun } from "lucide-react";
import { AsciiCinemaArt } from "../components/AsciiCinemaArt";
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

const HERO_LINE_1 = "From an idea";
const HERO_LINE_2 = "to a moving picture.";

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
  const [typedCount, setTypedCount] = useState(0);

  const fullTextLen = HERO_LINE_1.length + HERO_LINE_2.length;

  useEffect(() => {
    let i = 0;
    const t = window.setInterval(() => {
      i += 1;
      setTypedCount(i);
      if (i >= fullTextLen) window.clearInterval(t);
    }, 22);
    return () => window.clearInterval(t);
  }, [fullTextLen]);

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

  const line1Shown = HERO_LINE_1.slice(0, Math.min(HERO_LINE_1.length, typedCount));
  const line2Shown =
    typedCount > HERO_LINE_1.length
      ? HERO_LINE_2.slice(0, typedCount - HERO_LINE_1.length)
      : "";

  return (
    <div className="ascii-shell">
      {/* MINIMAL HEADER */}
      <header className="ascii-header">
        <div className="ascii-header-inner">
          <div className="ascii-brand" aria-label="RinoShek">
            <span className="ascii-brand-glyph" aria-hidden="true">[R]</span>
            <span className="ascii-brand-name">RinoShek</span>
          </div>

          <div className="row" style={{ gap: 10 }}>
            {isAuthenticated && (
              <nav className="landing-nav-links" aria-label="Authenticated navigation">
                <button type="button" className="ascii-nav-link" onClick={onOpenRepository}>
                  <FolderKanban size={12} /> Projects
                </button>
                <button type="button" className="ascii-nav-link" onClick={() => onNavigate("hub")}>
                  Studio
                </button>
                <button type="button" className="ascii-nav-link" onClick={() => onNavigate("settings")}>
                  <KeyRound size={12} /> Keys
                </button>
                <button type="button" className="ascii-nav-link" onClick={onLogout}>
                  <LogOut size={12} /> Logout
                </button>
              </nav>
            )}

            <button
              type="button"
              className="theme-toggle-pill"
              onClick={onToggleTheme}
              aria-label={theme === "light" ? "Switch to Dark Theme" : "Switch to Light Theme"}
              title={theme === "light" ? "Dark Theme" : "Light Theme"}
            >
              <span className={`theme-toggle-thumb ${theme === "dark" ? "dark" : ""}`}>
                {theme === "light" ? <Sun size={12} /> : <Moon size={12} />}
              </span>
            </button>

            {!isAuthenticated && (
              <button
                type="button"
                className="ascii-login-btn"
                onClick={() => {
                  setLoginErr("");
                  setLoginOpen(true);
                }}
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* FULL-VIEWPORT EDITORIAL COMPOSITION */}
      <main className="ascii-main">
        <section className="ascii-hero-top">
          <div className="ascii-hero-copy">
            <div className="ascii-index-line">
              <span>RINOSHEK // EDITION 01</span>
              <span>SYS.READY</span>
            </div>

            <h1 className="ascii-headline" aria-label="From an idea to a moving picture.">
              <span>{line1Shown}</span>
              <br />
              <span className="ascii-headline-accent">{line2Shown}</span>
              {typedCount < fullTextLen && <span className="ascii-cursor" aria-hidden="true">_</span>}
            </h1>

            <p className="ascii-lead">
              A quiet studio for turning written premises into structured storyboards, voiced scenes, and finished vertical videos.
            </p>

            {isAuthenticated && (
              <div className="ascii-auth-actions">
                <button type="button" className="ascii-btn-solid" onClick={() => onCreateProject("IG")}>
                  <Plus size={14} /> New Project
                </button>
                <button type="button" className="ascii-btn-outline" onClick={onOpenRepository}>
                  Projects <ArrowRight size={13} />
                </button>
              </div>
            )}
          </div>

          {/* ARCHITECTURAL TERMINAL INDEX */}
          <div className="ascii-spec-table" aria-label="Studio pipeline">
            <div className="ascii-spec-row">
              <span className="ascii-spec-idx">01</span>
              <div className="ascii-spec-body">
                <div className="ascii-spec-title">PREMISE TO SCRIPT</div>
                <div className="ascii-spec-desc">Written ideas structured into paced scenes and opening hooks.</div>
              </div>
            </div>
            <div className="ascii-spec-row">
              <span className="ascii-spec-idx">02</span>
              <div className="ascii-spec-body">
                <div className="ascii-spec-title">VOICE &amp; STORYBOARD</div>
                <div className="ascii-spec-desc">Framing, character poses, and synced narration in one view.</div>
              </div>
            </div>
            <div className="ascii-spec-row">
              <span className="ascii-spec-idx">03</span>
              <div className="ascii-spec-body">
                <div className="ascii-spec-title">MOVING PICTURE</div>
                <div className="ascii-spec-desc">Rendered 9:16 video ready to download and continue part by part.</div>
              </div>
            </div>
          </div>
        </section>

        <section className="ascii-pano-wrap">
          <AsciiCinemaArt />
        </section>
      </main>

      {/* LOGIN MODAL */}
      {loginOpen && (
        <div className="modal-backdrop" onClick={() => setLoginOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="section-title mono" style={{ fontSize: 13 }}>SIGN IN // RINOSHEK</span>
              <button type="button" className="hw-btn sm" onClick={() => setLoginOpen(false)}>
                Close
              </button>
            </div>
            <form className="modal-body" onSubmit={handleLoginSubmit}>
              <div>
                <label className="hw-label">Username</label>
                <input
                  autoFocus
                  className="hw-input mono"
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
                  className="hw-input mono"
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
