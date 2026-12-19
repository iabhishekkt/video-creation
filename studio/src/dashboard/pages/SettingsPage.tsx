import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Cloud, Eye, EyeOff, FolderSync, KeyRound, RefreshCw, ShieldCheck, Trash2, Users, Wifi } from "lucide-react";
import { api, AuthUser, getRemoteBackendUrl, getSessionKeys, setRemoteBackendUrl, setSessionKeys } from "../api";
import { setToast } from "../studioStore";

type SettingsPayload = Awaited<ReturnType<typeof api.getSettingsEnv>> & { mode?: string };

type KeyFieldSpec = {
  envVar: string;
  provider?: "gemini" | "groq" | "huggingface" | "cloudflare" | "fal" | "elevenlabs" | "openai";
  title: string;
  badge: string;
  description: string;
  placeholder: string;
  docsUrl: string;
  docsLabel: string;
  isSecret?: boolean;
};

const KEY_SPECS: KeyFieldSpec[] = [
  {
    envVar: "GEMINI_API_KEY",
    provider: "gemini",
    title: "Google Gemini AI Studio",
    badge: "RECOMMENDED · FREE TIER",
    description: "Powers the 2-Pass Story Writer, Hook variants, Idea Pitch cards, Vision MP4 Recovery, and optional Gemini Neural TTS.",
    placeholder: "AIzaSy...",
    docsUrl: "https://aistudio.google.com/app/apikey",
    docsLabel: "Get Free Key",
  },
  {
    envVar: "GROQ_API_KEY",
    provider: "groq",
    title: "Groq Cloud (Whisper + Fast Fallback)",
    badge: "OPTIONAL · FREE TIER",
    description: "Enables ultra-fast GPT-OSS fallback writing, Whisper word alignment for Gemini TTS, and MP4 audio recovery transcription.",
    placeholder: "gsk_...",
    docsUrl: "https://console.groq.com/keys",
    docsLabel: "Get Groq Key",
  },
  {
    envVar: "CF_ACCOUNT_ID",
    title: "Cloudflare Account ID (Workers AI)",
    badge: "FREE $0 · 10K NEURONS/DAY",
    description: "Optional free FLUX image generator (animated stick-cast scenes run free without it).",
    placeholder: "32-char Cloudflare Account ID...",
    docsUrl: "https://dash.cloudflare.com/?to=/:account/ai/workers-ai",
    docsLabel: "Get Account ID",
    isSecret: false,
  },
  {
    envVar: "CF_API_TOKEN",
    provider: "cloudflare",
    title: "Cloudflare Workers AI Token (FLUX.1-schnell)",
    badge: "FREE $0 · WATERMARK-FREE",
    description: "Optional free FLUX image generator (animated stick-cast scenes run free without it).",
    placeholder: "cf_...",
    docsUrl: "https://dash.cloudflare.com/profile/api-tokens",
    docsLabel: "Get Free Token",
  },
  {
    envVar: "HF_TOKEN",
    provider: "huggingface",
    title: "HuggingFace Inference (FLUX.1-schnell)",
    badge: "FREE $0 · WATERMARK-FREE",
    description: "Optional free FLUX image generator (animated stick-cast scenes run free without it).",
    placeholder: "hf_...",
    docsUrl: "https://huggingface.co/settings/tokens",
    docsLabel: "Get HF Token",
  },
  {
    envVar: "FAL_KEY",
    provider: "fal",
    title: "Fal.ai (FLUX Pro + Kling I2V Video)",
    badge: "OPTIONAL · IMAGE TO VIDEO",
    description: "Enables ultra-fast FLUX image generation and 5-second Kling image-to-video motion clips inside Director.",
    placeholder: "fal_...",
    docsUrl: "https://fal.ai/dashboard/keys",
    docsLabel: "Open Fal.ai",
  },
  {
    envVar: "ELEVENLABS_API_KEY",
    provider: "elevenlabs",
    title: "ElevenLabs Pro Voices",
    badge: "OPTIONAL · STUDIO CLI",
    description: "Optional pro voice synthesis key. Fern Studio's built-in Edge-TTS & Gemini Neural TTS work without this.",
    placeholder: "sk_...",
    docsUrl: "https://elevenlabs.io/app/settings/api-keys",
    docsLabel: "Open Dashboard",
  },
  {
    envVar: "OPENAI_API_KEY",
    provider: "openai",
    title: "OpenAI API",
    badge: "OPTIONAL · CUSTOM WORKFLOWS",
    description: "Optional key for custom experimental CLI workflows.",
    placeholder: "sk-proj-...",
    docsUrl: "https://platform.openai.com/api-keys",
    docsLabel: "Open Platform",
  },
];

export const SettingsPage: React.FC<{ onKeysSaved?: () => void }> = ({ onKeysSaved }) => {
  const [data, setData] = useState<SettingsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [directorModel, setDirectorModel] = useState("gemini-3-flash-preview");
  const [visionModel, setVisionModel] = useState("gemini-3-flash-preview");
  const [driveDir, setDriveDir] = useState("");
  const [driveFolderId, setDriveFolderId] = useState("");
  const [driveStatus, setDriveStatus] = useState<{
    driveFolderId?: string;
    gdriveCli?: boolean;
    configured: boolean;
    connected: boolean;
    driveVaultExists: boolean;
    driveVaultRevision: number;
  } | null>(null);
  const [syncingDrive, setSyncingDrive] = useState(false);
  const [remoteUrl, setRemoteUrl] = useState(() => getRemoteBackendUrl());
  const [collaborators, setCollaborators] = useState<AuthUser[]>([]);
  const [collabUser, setCollabUser] = useState("");
  const [collabPass, setCollabPass] = useState("");
  const [collabBusy, setCollabBusy] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; detail: string; busy?: boolean }>>({});

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const [res, stRes, colRes] = await Promise.all([
        api.getSettingsEnv(),
        api.getStorageStatus().catch(() => null),
        api.listCollaborators().catch(() => null),
      ]);
      setData(res);
      setDirectorModel(res.keys?.GEMINI_DIRECTOR_MODEL?.maskedPreview || "gemini-3-flash-preview");
      setVisionModel(res.keys?.GEMINI_VISION_MODEL?.maskedPreview || "gemini-3-flash-preview");
      setDriveDir(res.keys?.RINOSHEK_DRIVE_DIR?.maskedPreview || "");
      setDriveFolderId(res.keys?.RINOSHEK_DRIVE_FOLDER_ID?.maskedPreview || "");
      if (stRes) setDriveStatus(stRes);
      if (colRes?.collaborators) setCollaborators(colRes.collaborators);
    } catch (err) {
      setToast(`Failed to read settings: ${(err as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const updates: Record<string, string> = {};
      const clearKeys: string[] = [];
      for (const spec of KEY_SPECS) {
        const val = (inputs[spec.envVar] || "").trim();
        if (val) updates[spec.envVar] = val;
      }
      if (directorModel.trim()) updates.GEMINI_DIRECTOR_MODEL = directorModel.trim();
      if (visionModel.trim()) updates.GEMINI_VISION_MODEL = visionModel.trim();
      if (driveDir.trim()) {
        updates.RINOSHEK_DRIVE_DIR = driveDir.trim();
      } else {
        clearKeys.push("RINOSHEK_DRIVE_DIR");
      }
      if (driveFolderId.trim()) {
        updates.RINOSHEK_DRIVE_FOLDER_ID = driveFolderId.trim();
      } else {
        clearKeys.push("RINOSHEK_DRIVE_FOLDER_ID");
      }

      const updated = await api.saveSettingsEnv(updates, clearKeys);
      setSessionKeys(updates, clearKeys);
      setData(updated);
      setInputs({});
      const stRes = await api.getStorageStatus().catch(() => null);
      if (stRes) setDriveStatus(stRes);
      onKeysSaved?.();
      setToast(
        updated.workspaceRoot === "Vercel Cloud Serverless"
          ? "Settings saved for Cloud Studio session and activated immediately"
          : "Settings saved to workspace .env and activated immediately"
      );
    } catch (err) {
      setToast(`Save error: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncDrive = async (direction: "push" | "pull" | "auto") => {
    setSyncingDrive(true);
    try {
      if (driveDir.trim() && driveDir.trim() !== (data?.keys?.RINOSHEK_DRIVE_DIR?.maskedPreview || "")) {
        await api.saveSettingsEnv({ RINOSHEK_DRIVE_DIR: driveDir.trim() }, []);
      }
      const res = await api.syncDriveStorage(direction);
      const stRes = await api.getStorageStatus().catch(() => null);
      if (stRes) setDriveStatus(stRes);
      onKeysSaved?.();
      setToast(`Drive ${res.action}: rev ${res.localRevision}, ${res.copiedExports} media file(s) synced`);
    } catch (err) {
      setToast(`Drive sync error: ${(err as Error).message}`);
    } finally {
      setSyncingDrive(false);
    }
  };

  const handleAddCollaborator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabUser.trim() || collabPass.length < 4) return;
    setCollabBusy(true);
    try {
      const res = await api.upsertCollaborator(collabUser.trim(), collabPass);
      setCollaborators(res.collaborators || []);
      setCollabUser("");
      setCollabPass("");
      setToast(`Saved login for ${res.user.username}`);
    } catch (err) {
      setToast(`Account error: ${(err as Error).message}`);
    } finally {
      setCollabBusy(false);
    }
  };

  const handleClearKey = async (envVar: string) => {
    setSaving(true);
    try {
      const updated = await api.saveSettingsEnv({}, [envVar]);
      setSessionKeys({}, [envVar]);
      setData(updated);
      setInputs((prev) => ({ ...prev, [envVar]: "" }));
      setToast(`Cleared ${envVar}`);
    } catch (err) {
      setToast(`Clear error: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (spec: KeyFieldSpec) => {
    if (!spec.provider) return;
    const provider = spec.provider;
    setTestResults((prev) => ({ ...prev, [provider]: { ok: false, detail: "Testing connection...", busy: true } }));
    try {
      const candidate = (inputs[spec.envVar] || "").trim() || getSessionKeys()[spec.envVar] || "";
      const cfAccountId =
        provider === "cloudflare"
          ? (inputs.CF_ACCOUNT_ID || "").trim() || getSessionKeys().CF_ACCOUNT_ID || ""
          : "";
      const res = await api.testSettingsKey(provider, candidate, cfAccountId);
      setTestResults((prev) => ({ ...prev, [provider]: { ok: res.ok, detail: res.detail, busy: false } }));
    } catch (err) {
      setTestResults((prev) => ({
        ...prev,
        [provider]: { ok: false, detail: (err as Error).message, busy: false },
      }));
    }
  };

  const envCheck = data?.environment;

  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "18px 24px 36px" }}>
      <div style={{ maxWidth: 940, margin: "0 auto", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* HEADER */}
        <div className="panel" style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div>
            <div className="row" style={{ gap: 8 }}>
              <KeyRound size={17} color="var(--accent-brand)" />
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, fontFamily: "var(--font-display)" }}>
                API Keys &amp; Local Engine Settings
              </h2>
            </div>
            <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 4 }}>
              Paste your own API keys here — saved directly to local <code className="mono">.env</code> inside your workspace. Zero restart needed.
            </div>
          </div>

          <div className="row" style={{ gap: 8 }}>
            <button className="hw-btn sm" onClick={loadSettings} disabled={loading}>
              <RefreshCw size={13} /> Refresh
            </button>
            <button className="btn-primary" onClick={handleSaveAll} disabled={saving || loading}>
              <ShieldCheck size={14} /> {saving ? "Saving..." : "Save API Keys"}
            </button>
          </div>
        </div>

        {/* ENGINE READINESS */}
        <div className="panel" style={{ padding: "12px 16px" }}>
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <span className="ep-pill rendered">Edge-TTS ($0 Free Ready)</span>
              <span className={`ep-pill ${envCheck?.ffmpeg ? "rendered" : "failed"}`}>
                FFmpeg {envCheck?.ffmpeg ? "Ready" : "Missing"}
              </span>
              <span className={`ep-pill ${envCheck?.ffprobe ? "rendered" : "failed"}`}>
                FFprobe {envCheck?.ffprobe ? "Ready" : "Missing"}
              </span>
              <span className={`ep-pill ${envCheck?.node ? "rendered" : "failed"}`}>
                Node.js {envCheck?.node ? "Ready" : "Missing"}
              </span>
              <span className={`ep-pill ${data?.keys?.GEMINI_API_KEY?.configured ? "posted" : "draft"}`}>
                Gemini {data?.keys?.GEMINI_API_KEY?.configured ? "Configured" : "Offline Fallback"}
              </span>
              <span className={`ep-pill ${data?.keys?.GROQ_API_KEY?.configured ? "posted" : "draft"}`}>
                Groq {data?.keys?.GROQ_API_KEY?.configured ? "Configured" : "Optional"}
              </span>
            </div>
            {data?.workspaceRoot && (
              <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                {data.workspaceRoot}
              </span>
            )}
          </div>
        </div>

        {/* PROVIDER KEY CARDS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(410px, 1fr))", gap: 12 }}>
          {KEY_SPECS.map((spec) => {
            const info = data?.keys?.[spec.envVar];
            const val = inputs[spec.envVar] ?? "";
            const isVisible = Boolean(showKey[spec.envVar]);
            const tr = spec.provider ? testResults[spec.provider] : undefined;
            return (
              <div key={spec.envVar} className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
                <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <div className="row" style={{ gap: 7, flexWrap: "wrap" }}>
                      <strong style={{ fontSize: 13.5 }}>{spec.title}</strong>
                      <span className="mono" style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, background: "rgba(255,255,255,0.06)", color: "var(--text-secondary)" }}>
                        {spec.badge}
                      </span>
                    </div>
                    <div className="mono" style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>
                      {spec.envVar}
                    </div>
                  </div>
                  <a
                    href={spec.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hw-btn sm"
                    style={{ textDecoration: "none", whiteSpace: "nowrap" }}
                  >
                    {spec.docsLabel} ↗
                  </a>
                </div>

                <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.45 }}>
                  {spec.description}
                </div>

                {info?.configured ? (
                  <div className="row" style={{ justifyContent: "space-between", background: "rgba(40, 205, 65, 0.1)", border: "1px solid rgba(40, 205, 65, 0.25)", borderRadius: 8, padding: "6px 10px" }}>
                    <div className="row" style={{ gap: 6, color: "var(--status-ok-text)", fontSize: 11.5, fontWeight: 500 }}>
                      <CheckCircle2 size={13} />
                      <span>Active:</span>
                      <code className="mono">{info.maskedPreview}</code>
                    </div>
                    <button className="hw-btn sm danger" onClick={() => handleClearKey(spec.envVar)} disabled={saving} title={`Clear ${spec.envVar}`}>
                      <Trash2 size={12} /> Clear
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    Not set yet — paste key below to enable.
                  </div>
                )}

                <div className="row" style={{ gap: 6 }}>
                  <input
                    className="hw-input mono"
                    type={isVisible ? "text" : "password"}
                    value={val}
                    onChange={(e) => setInputs((prev) => ({ ...prev, [spec.envVar]: e.target.value }))}
                    placeholder={info?.configured ? "Enter new key to replace existing..." : spec.placeholder}
                    autoComplete="off"
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="hw-btn sm icon"
                    onClick={() => setShowKey((prev) => ({ ...prev, [spec.envVar]: !prev[spec.envVar] }))}
                    title={isVisible ? "Hide key" : "Show key"}
                  >
                    {isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                  {spec.provider && (
                    <button
                      type="button"
                      className="hw-btn sm"
                      onClick={() => handleTest(spec)}
                      disabled={Boolean(tr?.busy)}
                    >
                      <Wifi size={12} /> Test
                    </button>
                  )}
                </div>

                {tr && (
                  <div
                    style={{
                      fontSize: 11.5,
                      color: tr.ok ? "var(--status-ok-text)" : tr.busy ? "var(--text-secondary)" : "var(--status-bad-text)",
                      background: "var(--bg-input)",
                      borderRadius: 8,
                      padding: "7px 10px",
                    }}
                  >
                    {tr.detail}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* MODEL DEFAULTS */}
        <div className="panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 10 }}>
            Gemini Model Preferences
          </div>
          <div className="grid-2">
            <div>
              <label className="hw-label">Director Model (GEMINI_DIRECTOR_MODEL)</label>
              <input
                className="hw-input mono"
                value={directorModel}
                onChange={(e) => setDirectorModel(e.target.value)}
                placeholder="gemini-4-hydrogen"
              />
            </div>
            <div>
              <label className="hw-label">Vision / MP4 Recovery Model (GEMINI_VISION_MODEL)</label>
              <input
                className="hw-input mono"
                value={visionModel}
                onChange={(e) => setVisionModel(e.target.value)}
                placeholder="gemini-3-flash-preview"
              />
            </div>
          </div>
        </div>

        {/* SHARED GOOGLE DRIVE FOLDER SYNC */}
        <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div className="row" style={{ gap: 8 }}>
              <FolderSync size={16} color="var(--accent-brand)" />
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                Shared Google Drive Sync (You &amp; Collaborator)
              </span>
            </div>
            <span className={`pill ${driveStatus?.connected ? "badge-ok" : "badge-warn"}`}>
              {driveStatus?.connected
                ? `Drive Connected · Rev ${driveStatus.driveVaultRevision}`
                : driveStatus?.configured
                  ? "Folder Path Not Found"
                  : "Not Configured"}
            </span>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", lineHeight: 1.45 }}>
            Connect either a local synced Google Drive folder (<code className="mono">RINOSHEK_DRIVE_DIR</code>) or your shared Google Drive Folder ID (<code className="mono">RINOSHEK_DRIVE_FOLDER_ID</code>). Rendered MP4s &amp; <code className="mono">vault.json</code> mirror automatically so both of you stay synced.
          </div>
          <div className="grid-2">
            <div>
              <label className="hw-label">Local Google Drive Sync Path (Optional)</label>
              <input
                className="hw-input mono"
                value={driveDir}
                onChange={(e) => setDriveDir(e.target.value)}
                placeholder="G:\My Drive\RinoShek_Shared"
              />
            </div>
            <div>
              <label className="hw-label">Shared Google Drive Folder ID (Optional)</label>
              <input
                className="hw-input mono"
                value={driveFolderId}
                onChange={(e) => setDriveFolderId(e.target.value)}
                placeholder="Drive Folder ID (e.g. 1O-fPEa...)"
              />
            </div>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="hw-btn sm"
              disabled={syncingDrive}
              onClick={() => handleSyncDrive("push")}
            >
              <Cloud size={13} /> Push Vault &amp; MP4s
            </button>
            <button
              type="button"
              className="hw-btn sm"
              disabled={syncingDrive}
              onClick={() => handleSyncDrive("pull")}
            >
              <RefreshCw size={13} /> Pull From Drive
            </button>
          </div>
          <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 12, marginTop: 4 }}>
            <label className="hw-label">Remote Full-Render Server URL (Optional — connects FFmpeg &amp; MP4 Export on Vercel)</label>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <input
                className="hw-input mono"
                style={{ flex: 1, minWidth: 220 }}
                value={remoteUrl}
                onChange={(e) => setRemoteUrl(e.target.value)}
                placeholder="https://xxxx.trycloudflare.com or http://127.0.0.1:8765"
              />
              <button
                type="button"
                className="hw-btn sm"
                onClick={() => {
                  const saved = setRemoteBackendUrl(remoteUrl);
                  setRemoteUrl(saved);
                  setToast(saved ? `Connected render bridge: ${saved}` : "Switched back to same-origin API");
                  window.location.reload();
                }}
              >
                {remoteUrl.trim() ? "Connect & Reload" : "Use Cloud Default"}
              </button>
              {getRemoteBackendUrl() && (
                <button
                  type="button"
                  className="hw-btn sm danger"
                  onClick={() => {
                    setRemoteBackendUrl("");
                    setRemoteUrl("");
                    window.location.reload();
                  }}
                >
                  Disconnect
                </button>
              )}
            </div>
          </div>
        </div>

        {/* COLLABORATOR LOGIN ACCOUNTS */}
        <div className="panel" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          <div className="row" style={{ gap: 8 }}>
            <Users size={16} color="var(--accent-brand)" />
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>
              Team Login Accounts (Cookie Session)
            </span>
          </div>
          <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
            {collaborators.map((c) => (
              <span key={c.username} className="pill">
                <strong className="mono">{c.username}</strong> ({c.role})
              </span>
            ))}
          </div>
          <form className="row" style={{ gap: 8, flexWrap: "wrap" }} onSubmit={handleAddCollaborator}>
            <input
              className="hw-input mono"
              style={{ flex: 1, minWidth: 160 }}
              value={collabUser}
              onChange={(e) => setCollabUser(e.target.value)}
              placeholder="Friend username (e.g. RinoFriend)"
            />
            <input
              className="hw-input mono"
              type="password"
              style={{ flex: 1, minWidth: 160 }}
              value={collabPass}
              onChange={(e) => setCollabPass(e.target.value)}
              placeholder="Password (min 4 chars)"
            />
            <button type="submit" className="btn-primary sm" disabled={collabBusy}>
              {collabBusy ? "Saving..." : "Save Collaborator Login"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
