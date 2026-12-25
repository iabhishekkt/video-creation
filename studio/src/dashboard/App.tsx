import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Command,
  Film,
  FolderKanban,
  Home,
  KeyRound,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Redo2,
  Sun,
  Undo2,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import type { FernCharacterDef as FernCharT, FernEpisodeManifest as FernManT } from "../fern/types";
import { api, ApiError } from "./api";
import { CommandPalette, PaletteAction } from "./CommandPalette";
import { CreateEntityModal } from "./CreateEntityModal";
import { useAuth } from "./hooks/useAuth";
import { StudioPageId, useNavigation } from "./hooks/useNavigation";
import { useStudioShortcuts } from "./hooks/useStudioShortcuts";
import { cacheMediaBlobUrl, getCachedMediaObjectUrl } from "./lib/mediaCache";
import {
  connectStudioEvents,
  dismissJob,
  dismissRecentDone,
  pushStartedJob,
  setToast,
  setTrayOpen,
  toggleTray,
  useStudioJobsSnapshot,
} from "./studioStore";
import { BeatSpec, EndingMode, ModelProvenance as ProvT, PublishKit, VaultAccount, VaultSeries, VaultState } from "./types";

const LandingPage = lazy(() => import("./pages/LandingPage").then((m) => ({ default: m.LandingPage })));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const HubPage = lazy(() => import("./pages/HubPage").then((m) => ({ default: m.HubPage })));
const DirectorPage = lazy(() => import("./pages/DirectorPage").then((m) => ({ default: m.DirectorPage })));
const CastLabPage = lazy(() => import("./pages/CastLabPage").then((m) => ({ default: m.CastLabPage })));
const VaultPage = lazy(() => import("./pages/VaultPage").then((m) => ({ default: m.VaultPage })));
const RenderPage = lazy(() => import("./pages/RenderPage").then((m) => ({ default: m.RenderPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));

type PageId = StudioPageId;

const PROJECT_NAV_ITEMS: { id: Exclude<PageId, "landing" | "projects" | "vault" | "settings">; label: string; Icon: React.FC<{ size?: number }> }[] = [
  { id: "hub", label: "Overview", Icon: Film },
  { id: "director", label: "Storyboard", Icon: Clapperboard },
  { id: "cast", label: "Cast & Sets", Icon: Users },
  { id: "render", label: "Publish", Icon: UploadCloud },
];

const fmtElapsed = (iso?: string) => {
  if (!iso) return "00:00";
  const diff = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

const fnv1a32Hex = (text: string, seed: number): string => {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
};

const computeClientAudioSig = (beats: BeatSpec[], recapLine = ""): string => {
  const parts = [String(recapLine || "").trim()];
  for (const b of beats || []) {
    const hl = (b.highlightWords || []).map((x) => String(x).trim().toUpperCase()).join(",");
    parts.push(
      `${b.id || ""}|${b.voice || ""}|${b.speakerCastId || ""}|${b.narration || ""}|${hl}|${b.sfxTrigger || ""}|${b.roomTone || ""}|${b.pauseAfterMs ?? 220}`
    );
  }
  const payload = parts.join("\n");
  return fnv1a32Hex(payload, 0x811c9dc5) + fnv1a32Hex(`salt:${payload}`, 0x9e3779b9);
};

const LiveWorkspaceTaskBar: React.FC<{
  activeJob?: import("./types").BackgroundTaskItem;
  recentDone?: import("./types").BackgroundTaskItem | null;
  onNavigate: (p: PageId) => void;
}> = ({ activeJob, recentDone, onNavigate }) => {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!activeJob) return;
    const t = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(t);
  }, [activeJob?.jobId]);

  if (activeJob) {
    return (
      <div className="live-task-bar">
        <div className="row" style={{ gap: 10, minWidth: 0, flex: 1 }}>
          <span className="status-dot pulse" />
          <strong style={{ fontSize: 12.5, whiteSpace: "nowrap" }}>{activeJob.title}</strong>
          <span style={{ fontSize: 12, color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {activeJob.stage} · {activeJob.progressText}
          </span>
        </div>

        <div className="row" style={{ gap: 10, flexShrink: 0 }}>
          <div style={{ width: 120 }} className="prog-bar">
            <div className="prog-bar-fill" style={{ width: `${Math.max(8, activeJob.progressPct || 10)}%` }} />
          </div>
          <span className="mono" style={{ fontSize: 11.5, fontWeight: 600 }}>
            {activeJob.progressPct || 0}%
          </span>
          <span className="mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
            {fmtElapsed(activeJob.createdAt)}
          </span>
          <button
            className="hw-btn sm danger"
            onClick={() => api.cancelJob(activeJob.jobId).catch((e) => setToast((e as Error).message))}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (recentDone) {
    const nextAction =
      recentDone.kind === "writer"
        ? { label: "Open Storyboard", page: "director" as PageId }
        : recentDone.kind === "audio"
          ? { label: "Go to Publish", page: "render" as PageId }
          : recentDone.kind === "render"
            ? { label: "View Export", page: "render" as PageId }
            : null;

    return (
      <div className="live-task-bar done">
        <div className="row" style={{ gap: 8, minWidth: 0 }}>
          <CheckCircle2 size={15} color="var(--status-ok)" />
          <strong style={{ fontSize: 12.5, color: "var(--status-ok-text)" }}>Ready</strong>
          <span style={{ fontSize: 12.5, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {recentDone.progressText || `${recentDone.title} complete`}
          </span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          {nextAction && (
            <button
              className="hw-btn sm mint"
              onClick={() => {
                dismissRecentDone();
                onNavigate(nextAction.page);
              }}
            >
              {nextAction.label} <ArrowRight size={12} />
            </button>
          )}
          <button className="hw-btn sm icon" onClick={dismissRecentDone}>
            <X size={12} />
          </button>
        </div>
      </div>
    );
  }

  return null;
};

const FloatingJobsPopover: React.FC<{ provenance?: ProvT | null; hasAudioMix: boolean }> = ({
  provenance,
  hasAudioMix,
}) => {
  const { jobs, dismissedIds, trayOpen, toast } = useStudioJobsSnapshot();
  const visibleJobs = jobs.filter((j) => !dismissedIds.includes(j.jobId));

  return (
    <>
      {trayOpen && (
        <div className="jobs-popover">
          <div className="section-head" style={{ padding: "10px 14px" }}>
            <span className="section-title">Activity &amp; Models</span>
            <button className="hw-btn sm icon" onClick={() => setTrayOpen(false)}>
              <X size={13} />
            </button>
          </div>

          <div
            style={{
              padding: "9px 14px",
              borderBottom: "1px solid var(--border-subtle)",
              background: "var(--bg-input)",
              display: "flex",
              flexDirection: "column",
              gap: 4,
              fontSize: 12,
            }}
          >
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Pass 1 Writer</span>
              <span className="mono">{provenance?.pass1Model || "Starter"}</span>
            </div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Pass 2 Critic</span>
              <span className="mono">{provenance?.pass2Model || "Starter"}</span>
            </div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-secondary)" }}>Voice / Loudness</span>
              <span className="mono" style={{ color: hasAudioMix ? "var(--status-ok)" : "var(--status-warn)" }}>
                {provenance?.voiceEngine || (hasAudioMix ? "Edge-TTS" : "Pending")}
                {provenance?.masterLufs ? ` · ${provenance.masterLufs} LUFS` : ""}
              </span>
            </div>
          </div>

          <div className="scroll-pane" style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            {visibleJobs.map((j) => {
              const isAct = j.status === "queued" || j.status === "running";
              return (
                <div
                  key={j.jobId}
                  style={{
                    background: "var(--bg-input)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "8px 10px",
                  }}
                >
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <strong style={{ fontSize: 12 }}>{j.title}</strong>
                    {isAct ? (
                      <button className="hw-btn sm danger" onClick={() => api.cancelJob(j.jobId)}>
                        Cancel
                      </button>
                    ) : (
                      <button className="hw-btn sm icon" onClick={() => dismissJob(j.jobId)}>
                        <X size={11} />
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: "var(--text-secondary)", marginTop: 2 }}>
                    {j.stage} · {j.progressText}
                  </div>
                  <div className="prog-bar" style={{ marginTop: 6 }}>
                    <div className={`prog-bar-fill ${j.status}`} style={{ width: `${Math.max(8, j.progressPct)}%` }} />
                  </div>
                </div>
              );
            })}
            {visibleJobs.length === 0 && (
              <div style={{ fontSize: 12, color: "var(--text-muted)", padding: 10 }}>No background tasks yet.</div>
            )}
          </div>
        </div>
      )}

      {toast && <div className="toast-bar">{toast}</div>}
    </>
  );
};

export const App: React.FC = () => {
  const [vault, setVault] = useState<VaultState | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [selectedSeriesId, setSelectedSeriesId] = useState("");
  const dirtyRef = useRef(false);
  const saveDraftRef = useRef<() => Promise<void>>(async () => {});
  const { page, canGoBack, previousLabel, navigate, goBack } = useNavigation({
    onBeforeLeave: async (from) => {
      if (from === "director" && dirtyRef.current) {
        setToast("Saving changes...");
        await saveDraftRef.current().catch(() => {});
      }
    },
  });
  const setPage = useCallback(
    (dest: PageId) => {
      void navigate(dest);
    },
    [navigate]
  );
  const { isAuthenticated, setIsAuthenticated, handleLoginSuccess: authLoginSuccess, handleLogout: authLogout } = useAuth();
  const [createDefaultPlat, setCreateDefaultPlat] = useState<"IG" | "YT">("IG");
  const [castFocusId, setCastFocusId] = useState<string | undefined>(undefined);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("fern_sidebar_collapsed") === "1";
    } catch {
      return false;
    }
  });
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem("fern_theme");
      if (saved === "dark" || saved === "light") return saved;
      if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) return "dark";
    } catch {
      // ignore
    }
    return "light";
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onSysChange = (e: MediaQueryListEvent) => {
      try {
        if (!localStorage.getItem("fern_theme")) {
          setTheme(e.matches ? "dark" : "light");
        }
      } catch {
        // ignore
      }
    };
    mq.addEventListener("change", onSysChange);
    return () => mq.removeEventListener("change", onSysChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const nxt = prev === "light" ? "dark" : "light";
      try {
        localStorage.setItem("fern_theme", nxt);
      } catch {
        // ignore
      }
      return nxt;
    });
  }, []);

  const [draftTitle, setDraftTitle] = useState("");
  const [draftLogline, setDraftLogline] = useState("");
  const [draftRecapLine, setDraftRecapLine] = useState("");
  const [draftCoverHeadline, setDraftCoverHeadline] = useState("");
  const [draftHookHeadline, setDraftHookHeadline] = useState("");
  const [draftEndingMode, setDraftEndingMode] = useState<EndingMode>("cliffhanger");
  const [draftPublishKit, setDraftPublishKit] = useState<PublishKit | undefined>(undefined);
  const [draftBeats, setDraftBeats] = useState<BeatSpec[]>([]);
  const [draftHookVariants, setDraftHookVariants] = useState<Record<string, string>>({});
  const [draftDirty, setDraftDirty] = useState(false);
  const [manualAudioStale, setManualAudioStale] = useState(false);

  const [wsOpen, setWsOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [createModal, setCreateModal] = useState<"account" | "series" | "project" | null>(null);
  const [staticPreviewMode, setStaticPreviewMode] = useState(false);
  const [cachedAudioUrls, setCachedAudioUrls] = useState<Record<string, string>>({});

  const { jobs, dismissedIds, recentDoneJob, backendStatus, studioMode } = useStudioJobsSnapshot();
  const visibleJobs = jobs.filter((j) => !dismissedIds.includes(j.jobId));
  const runningJob = visibleJobs.find((j) => j.status === "queued" || j.status === "running");

  const navigateTo = useCallback(
    (dest: PageId) => {
      setPage(dest);
      setWsOpen(false);
      setMobileNavOpen(false);
    },
    [setPage]
  );

  const toggleSidebar = () => {
    setWsOpen(false);
    setSidebarCollapsed((prev) => {
      const nxt = !prev;
      try {
        localStorage.setItem("fern_sidebar_collapsed", nxt ? "1" : "0");
      } catch {
        // ignore storage errors
      }
      return nxt;
    });
  };

  const isSyncingLocalRef = useRef(false);

  const persistVaultShadow = useCallback(
    (nextV: VaultState, forceSave = false) => {
      const shouldMirror =
        forceSave ||
        staticPreviewMode ||
        nextV.persistence === "ephemeral" ||
        nextV.mode === "serverless" ||
        studioMode === "serverless";
      if (!shouldMirror) return;
      try {
        // Never persist multi-MB Base64 data URIs into 5MB localStorage
        const lean = JSON.stringify(nextV, (_k, v) =>
          typeof v === "string" && v.startsWith("data:") && v.length > 8192 ? "" : v
        );
        localStorage.setItem("rinoshek_vault_local", lean);
      } catch {
        // ignore storage quota errors
      }
    },
    [staticPreviewMode, studioMode]
  );

  const commitVaultState = useCallback(
    (nextV: VaultState) => {
      setVault(nextV);
      persistVaultShadow(nextV);
    },
    [persistVaultShadow]
  );

  const refreshVault = useCallback((seriesIdOverride = "") => {
    if (isSyncingLocalRef.current) return;
    api
      .getVault(seriesIdOverride || selectedSeriesId)
      .then(async (v) => {
        if (isSyncingLocalRef.current) return;
        let finalVault = v;
        const isEphemeral = v.persistence === "ephemeral" || v.mode === "serverless";
        try {
          const savedLocal = localStorage.getItem("rinoshek_vault_local");
          if (savedLocal) {
            const parsed = JSON.parse(savedLocal) as VaultState;
            const remoteSerIds = new Set(v.accounts.flatMap((a) => a.series.map((s) => s.id)));
            const hasNewLocal = parsed?.accounts?.some((a) =>
              a.series.some((s) => !remoteSerIds.has(s.id))
            );
            const localIsAhead = isEphemeral && Number(parsed?.vaultRevision || 0) > Number(v.vaultRevision || 0);
            if (hasNewLocal || localIsAhead) {
              isSyncingLocalRef.current = true;
              try {
                finalVault = await api.importVault(parsed, localIsAhead && !hasNewLocal ? "replace" : "merge");
                if (!isEphemeral) localStorage.removeItem("rinoshek_vault_local");
              } finally {
                isSyncingLocalRef.current = false;
              }
            } else if (!isEphemeral) {
              localStorage.removeItem("rinoshek_vault_local");
            }
          }
        } catch {
          // ignore local sync error
        }
        setStaticPreviewMode(false);
        persistVaultShadow(finalVault);
        setVault((prev) =>
          !prev || Number(finalVault.vaultRevision || 0) >= Number(prev.vaultRevision || 0)
            ? finalVault
            : prev
        );
        setSelectedAccountId((cur) => cur || finalVault.accounts[0]?.id || "");
        setSelectedSeriesId((cur) => cur || finalVault.accounts[0]?.series[0]?.id || "");
      })
      .catch(async (err) => {
        if (err instanceof ApiError && err.code === "UNAUTHORIZED") {
          setIsAuthenticated(false);
          setPage("landing");
          setToast("Please log in to access your studio.");
          return;
        }
        try {
          const savedLocal = localStorage.getItem("rinoshek_vault_local");
          if (savedLocal) {
            const parsed = JSON.parse(savedLocal) as VaultState;
            if (parsed?.accounts) {
              setStaticPreviewMode(true);
              setVault(parsed);
              setSelectedAccountId((cur) => cur || parsed.accounts[0]?.id || "");
              setSelectedSeriesId((cur) => cur || parsed.accounts[0]?.series[0]?.id || "");
              return;
            }
          }
          const res = await fetch("/demo_vault.json");
          if (res.ok) {
            const demo = (await res.json()) as VaultState;
            setStaticPreviewMode(true);
            setVault(demo);
            setSelectedAccountId((cur) => cur || demo.accounts[0]?.id || "");
            setSelectedSeriesId((cur) => cur || demo.accounts[0]?.series[0]?.id || "");
            return;
          }
        } catch {
          // ignore fallback error
        }
        setToast(`Vault error: ${err.message}`);
      });
  }, [persistVaultShadow]);

  const persistLocalIfPreview = useCallback(
    (nextV: VaultState, isPrev: boolean) => {
      persistVaultShadow(nextV, isPrev);
    },
    [persistVaultShadow]
  );

  const updateSeriesMemoryLocal = useCallback(
    (accId: string, serId: string, updates: Record<string, unknown>) => {
      if (!vault) return null;
      const next: VaultState = JSON.parse(JSON.stringify(vault));
      const acc = next.accounts.find((a) => a.id === accId);
      const ser = acc?.series.find((s) => s.id === serId);
      if (!ser) return null;
      Object.assign(ser, updates);
      next.vaultRevision = (next.vaultRevision || 1) + 1;
      setVault(next);
      persistLocalIfPreview(next, true);
      return next;
    },
    [vault, persistLocalIfPreview]
  );

  const handleSetProjectStatus = useCallback(
    async (accId: string, serId: string, status: "in_progress" | "not_posted" | "posted") => {
      const label = status === "posted" ? "Posted" : status === "not_posted" ? "Not Posted" : "In Progress";
      if (staticPreviewMode) {
        updateSeriesMemoryLocal(accId, serId, { projectStatus: status });
        setToast(`Project marked ${label}`);
        return;
      }
      try {
        const nextV = await api.updateMemory(accId, serId, { projectStatus: status });
        setVault(nextV);
        setToast(`Project marked ${label}`);
      } catch (e) {
        const msg = (e as Error).message || "";
        if (msg.includes("Backend API not connected") || msg.includes("404") || msg.includes("NOT_FOUND")) {
          updateSeriesMemoryLocal(accId, serId, { projectStatus: status });
          setToast(`Project marked ${label}`);
          return;
        }
        setToast(msg);
      }
    },
    [staticPreviewMode, updateSeriesMemoryLocal]
  );

  const handleDeleteProject = useCallback(
    async (accId: string, serId: string, title?: string) => {
      const applyLocalDelete = () => {
        if (!vault) return;
        const next: VaultState = JSON.parse(JSON.stringify(vault));
        const acc = next.accounts.find((a) => a.id === accId);
        if (acc) {
          acc.series = acc.series.filter((s) => s.id !== serId);
        }
        next.vaultRevision = (next.vaultRevision || 1) + 1;
        setVault(next);
        persistLocalIfPreview(next, true);
        if (selectedAccountId === accId && selectedSeriesId === serId) {
          const fallbackAcc = next.accounts.find((a) => a.series.length > 0);
          setSelectedAccountId(fallbackAcc?.id || "");
          setSelectedSeriesId(fallbackAcc?.series[0]?.id || "");
          setPage("projects");
        }
      };

      if (staticPreviewMode) {
        applyLocalDelete();
        setToast(`Deleted project${title ? ` "${title}"` : ""}`);
        return;
      }
      try {
        const nextV = await api.deleteSeries(accId, serId);
        setVault(nextV);
        if (selectedAccountId === accId && selectedSeriesId === serId) {
          const fallbackAcc = nextV.accounts.find((a) => a.series.length > 0);
          setSelectedAccountId(fallbackAcc?.id || "");
          setSelectedSeriesId(fallbackAcc?.series[0]?.id || "");
          setPage("projects");
        }
        setToast(`Deleted project${title ? ` "${title}"` : ""}`);
      } catch (e) {
        const msg = (e as Error).message || "";
        if (msg.includes("Backend API not connected") || msg.includes("404") || msg.includes("NOT_FOUND")) {
          applyLocalDelete();
          setToast(`Deleted project${title ? ` "${title}"` : ""}`);
          return;
        }
        setToast(msg);
      }
    },
    [vault, staticPreviewMode, persistLocalIfPreview, selectedAccountId, selectedSeriesId]
  );

  useEffect(() => {
    refreshVault();
    return connectStudioEvents(() => {
      refreshVault();
    });
  }, [refreshVault]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const activeAccount: VaultAccount | undefined = useMemo(
    () => vault?.accounts.find((a) => a.id === selectedAccountId) || vault?.accounts[0],
    [vault, selectedAccountId]
  );

  const activeSeries: VaultSeries | undefined = useMemo(
    () => activeAccount?.series.find((s) => s.id === selectedSeriesId) || activeAccount?.series[0],
    [activeAccount, selectedSeriesId]
  );

  useEffect(() => {
    if (!activeSeries || dirtyRef.current) return;
    const ad = activeSeries.activeDraft;
    if (ad) {
      setDraftTitle(ad.title || "");
      setDraftLogline(ad.logline || "");
      setDraftRecapLine(ad.recapLine || "");
      setDraftCoverHeadline(ad.coverHeadline || "");
      setDraftHookHeadline(ad.hookHeadline || "");
      setDraftEndingMode(ad.endingMode || "cliffhanger");
      setDraftPublishKit(ad.publishKit);
      setDraftBeats(JSON.parse(JSON.stringify(ad.beats || [])));
      setDraftHookVariants(JSON.parse(JSON.stringify(ad.hookVariants || {})));
      setDraftDirty(false);
      setManualAudioStale(false);
    }
  }, [
    activeSeries?.id,
    activeSeries?.activeDraft?.episodeId,
    activeSeries?.activeDraft?.version,
  ]);

  const manifestAudioSig = activeSeries?.activeDraft?.manifest?.audioMixSig || "";
  const liveAudioSig = useMemo(() => computeClientAudioSig(draftBeats, draftRecapLine), [draftBeats, draftRecapLine]);
  const audioStale = useMemo(() => {
    const man = activeSeries?.activeDraft?.manifest;
    if (!man?.audioMixFile) return false;
    if (manifestAudioSig) return liveAudioSig !== manifestAudioSig;
    return manualAudioStale;
  }, [activeSeries?.activeDraft?.manifest, manifestAudioSig, liveAudioSig, manualAudioStale]);

  const handleSaveBeats = useCallback(async () => {
    if (!activeAccount || !activeSeries) return;
    try {
      const res = await api.saveDraftBeats(activeAccount.id, activeSeries.id, {
        title: draftTitle,
        logline: draftLogline,
        recapLine: draftRecapLine,
        coverHeadline: draftCoverHeadline,
        hookHeadline: draftHookHeadline,
        publishKit: draftPublishKit,
        endingMode: draftEndingMode,
        beats: draftBeats,
        hookVariants: draftHookVariants,
        expectedVersion: activeSeries.activeDraft?.version,
        seriesContext: { ...activeSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
      });
      commitVaultState(res.vault);
      setDraftDirty(false);
      setToast("Saved changes");
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        dirtyRef.current = false;
        setDraftDirty(false);
        refreshVault(activeSeries.id);
        setToast("Draft was updated by your collaborator — loaded latest server version.");
        return;
      }
      throw err;
    }
  }, [
    activeAccount,
    activeSeries,
    draftTitle,
    draftLogline,
    draftRecapLine,
    draftCoverHeadline,
    draftHookHeadline,
    draftPublishKit,
    draftEndingMode,
    draftBeats,
    draftHookVariants,
    refreshVault,
  ]);

  dirtyRef.current = draftDirty;
  saveDraftRef.current = handleSaveBeats;

  useEffect(() => {
    if (!draftDirty || !activeAccount || !activeSeries) return;
    const t = window.setTimeout(() => {
      handleSaveBeats().catch(() => {});
    }, 1000);
    return () => window.clearTimeout(t);
  }, [
    draftDirty,
    draftTitle,
    draftLogline,
    draftRecapLine,
    draftCoverHeadline,
    draftEndingMode,
    draftPublishKit,
    draftBeats,
    draftHookVariants,
    handleSaveBeats,
  ]);

  const handleUndo = useCallback(async () => {
    try {
      const sid = activeSeries?.id || selectedSeriesId || "";
      const res = await api.undo(sid);
      setVault(res.vault);
      setDraftDirty(false);
      setToast("Reverted change (Undo)");
    } catch (e) {
      setToast((e as Error).message);
    }
  }, [activeSeries?.id, selectedSeriesId]);

  const handleRedo = useCallback(async () => {
    try {
      const sid = activeSeries?.id || selectedSeriesId || "";
      const res = await api.redo(sid);
      setVault(res.vault);
      setDraftDirty(false);
      setToast("Re-applied change (Redo)");
    } catch (e) {
      setToast((e as Error).message);
    }
  }, [activeSeries?.id, selectedSeriesId]);

  useStudioShortcuts({
    onToggleCommandPalette: () => setCmdOpen((x) => !x),
    onOpenSettings: () => setPage("settings"),
    onToggleSidebar: toggleSidebar,
    onSave: handleSaveBeats,
    onUndo: handleUndo,
    onRedo: handleRedo,
    onBack: () => {
      if (isAuthenticated && canGoBack) void goBack();
    },
  });

  const switchWorkspace = async (accId: string, serId: string) => {
    if (dirtyRef.current) await handleSaveBeats().catch(() => {});
    setSelectedAccountId(accId);
    setSelectedSeriesId(serId);
    setWsOpen(false);
    refreshVault(serId);
  };

  const runGenerateVisuals = async (
    targetAcc: VaultAccount,
    targetSer: VaultSeries,
    opts?: { silent?: boolean }
  ) => {
    try {
      const res = await api.generateVisuals(targetAcc.id, targetSer.id, {
        ...targetSer,
        accountHandle: targetAcc.handle,
        platform: targetAcc.platform,
      });
      if (res.inlineImages) {
        const nextEntries: Record<string, string> = {};
        for (const [imgKey, dataUrl] of Object.entries(res.inlineImages)) {
          await cacheMediaBlobUrl(imgKey, dataUrl);
          nextEntries[imgKey] = (await getCachedMediaObjectUrl(imgKey)) || dataUrl;
        }
        if (Object.keys(nextEntries).length > 0) {
          setCachedAudioUrls((prev) => ({ ...prev, ...nextEntries }));
        }
      }
      if (res.vault) commitVaultState(res.vault);
      setToast(`Synced ${res.generatedCount} character & scene frames across ${res.shotGroups} shots (${res.provider})`);
    } catch (e) {
      if (!opts?.silent) {
        setToast((e as Error).message);
      }
    }
  };

  const handleStartWriter = async (opts: {
    topicHint: string;
    viewerComment: string;
    targetDurationSec: number;
    preferProvider: string;
    endingMode?: string;
    targetEpisodeNumber?: number;
  }) => {
    if (!activeAccount || !activeSeries) return;
    try {
      const job = await api.startWriterTask(activeAccount.id, activeSeries.id, {
        ...opts,
        seriesContext: { ...activeSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
      });
      if (job.vault) {
        commitVaultState(job.vault);
        dirtyRef.current = false;
        setDraftDirty(false);
        setManualAudioStale(false);
        const fb = (job.result as { fallbackReason?: string } | null)?.fallbackReason;
        if (fb && fb.includes("missing_gemini_key")) {
          setToast("Draft built with starter beats — add a free Gemini API key in API Keys for custom AI scripts.");
        } else {
          setToast(job.progressText || "Script & cast blueprints ready — review & approve characters in Studio!");
        }
        return;
      }
      pushStartedJob(job);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleBuildAudio = async (engine: "edge" | "gemini") => {
    if (!activeAccount || !activeSeries) return;
    try {
      if (draftDirty) await handleSaveBeats();
      const job = await api.startAudioTask(activeAccount.id, activeSeries.id, engine, {
        ...activeSeries,
        accountHandle: activeAccount.handle,
        platform: activeAccount.platform,
      });
      setManualAudioStale(false);
      if (job.vault) {
        if (job.inlineAudioDataUrl) {
          const matchedAcc = job.vault.accounts.find((a) => a.id === activeAccount.id) || job.vault.accounts[0];
          const matchedSer = matchedAcc?.series.find((s) => s.id === activeSeries.id);
          const audioKey = matchedSer?.activeDraft?.manifest?.audioMixFile;
          if (audioKey) {
            await cacheMediaBlobUrl(audioKey, job.inlineAudioDataUrl);
            const blobUrl = (await getCachedMediaObjectUrl(audioKey)) || job.inlineAudioDataUrl;
            setCachedAudioUrls((prev) => ({ ...prev, [audioKey]: blobUrl }));
          }
        }
        commitVaultState(job.vault);
        setToast(job.progressText || "Cloud voiceover synced to storyboard");
        return;
      }
      pushStartedJob(job);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleStartRender = async (mode: "stills" | "hook_6s" | "full_mp4" | "ab_hook_pack" | "publish_bundle") => {
    if (!activeAccount || !activeSeries) return;
    try {
      if (draftDirty) await handleSaveBeats();
      const rj = await api.startRender(activeAccount.id, activeSeries.id, mode);
      pushStartedJob({
        jobId: rj.jobId,
        kind: "render",
        accountId: rj.accountId,
        seriesId: rj.seriesId,
        episodeId: rj.episodeId,
        title: `${mode.toUpperCase()} · ${rj.title}`,
        status: rj.status,
        stage: `Remotion ${mode}`,
        progressPct: 12,
        progressText: rj.progressText,
        modelsUsed: { renderer: "Remotion 3D + Three.js ANGLE" },
        createdAt: rj.createdAt,
      });
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleApproveAndRender = async () => {
    if (!activeAccount || !activeSeries) return;
    if (draftDirty) await handleSaveBeats();
    try {
      const needsAudio = !activeSeries.activeDraft?.manifest?.audioMixFile || audioStale;
      if (needsAudio) {
        const audioJob = await api.startAudioTask(activeAccount.id, activeSeries.id, "edge", {
          ...activeSeries,
          accountHandle: activeAccount.handle,
          platform: activeAccount.platform,
        });
        setManualAudioStale(false);
        if (audioJob.vault) {
          if (audioJob.inlineAudioDataUrl) {
            const matchedAcc = audioJob.vault.accounts.find((a) => a.id === activeAccount.id) || audioJob.vault.accounts[0];
            const matchedSer = matchedAcc?.series.find((s) => s.id === activeSeries.id);
            const audioKey = matchedSer?.activeDraft?.manifest?.audioMixFile;
            if (audioKey) {
              await cacheMediaBlobUrl(audioKey, audioJob.inlineAudioDataUrl);
              const blobUrl = (await getCachedMediaObjectUrl(audioKey)) || audioJob.inlineAudioDataUrl;
              setCachedAudioUrls((prev) => ({ ...prev, [audioKey]: blobUrl }));
            }
          }
          commitVaultState(audioJob.vault);
        } else {
          pushStartedJob(audioJob);
          for (let i = 0; i < 90; i += 1) {
            await new Promise((r) => window.setTimeout(r, 1000));
            const st = await api.getJob(audioJob.jobId).catch(() => null);
            if (st?.status === "done") break;
            if (st?.status === "error" || st?.status === "cancelled") {
              throw new Error(st.error || st.progressText || "Audio build failed");
            }
          }
        }
      }
      await handleStartRender("publish_bundle");
    } catch (err) {
      if (err instanceof ApiError && err.code === "SERVERLESS_RENDER_REQUIRES_LOCAL") {
        setPage("director");
        setToast("Opened live 9:16 Storyboard preview. Connect local studio or tunnel in API Keys to export MP4 files.");
        return;
      }
      throw err;
    }
  };

  const handleLoadEpisode = async (episodeId: string, destPage: PageId = "director") => {
    if (!activeAccount || !activeSeries) return;
    if (dirtyRef.current) await handleSaveBeats().catch(() => {});
    const res = await api.loadEpisodeDraft(activeAccount.id, activeSeries.id, episodeId);
    dirtyRef.current = false;
    setDraftDirty(false);
    setVault(res.vault);
    setPage(destPage);
    setToast(`Loaded Part ${res.episode.episodeNumber} into ${destPage === "render" ? "Publish" : "Storyboard"}`);
  };

  const handleStartNextEpisode = async (opts?: { archiveCurrent?: boolean; endingMode?: string }) => {
    if (!activeAccount || !activeSeries) return;
    try {
      if (dirtyRef.current) await handleSaveBeats().catch(() => {});
      const res = await api.startNextEpisode(activeAccount.id, activeSeries.id, opts);
      dirtyRef.current = false;
      setDraftDirty(false);
      commitVaultState(res.vault);
      navigateTo("hub");
      setToast(`Part ${res.episodeNumber} ready to write`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const rawManifest: FernManT | undefined = activeSeries?.activeDraft?.manifest;
  useEffect(() => {
    const mediaKeys = new Set<string>();
    if (rawManifest?.audioMixFile?.startsWith("/api/media/")) mediaKeys.add(rawManifest.audioMixFile);
    for (const s of rawManifest?.shots || []) {
      if (s.sceneAssetUrl?.startsWith("/api/media/")) mediaKeys.add(s.sceneAssetUrl);
    }
    for (const c of Object.values(rawManifest?.cast || {})) {
      if (c.referenceImageUrl?.startsWith("/api/media/")) mediaKeys.add(c.referenceImageUrl);
    }
    const pending = Array.from(mediaKeys).filter((k) => !cachedAudioUrls[k]);
    if (pending.length === 0) return;
    let alive = true;
    Promise.all(
      pending.map(async (k) => {
        const blobUrl = await getCachedMediaObjectUrl(k);
        return [k, blobUrl] as const;
      })
    ).then((pairs) => {
      if (!alive) return;
      const found: Record<string, string> = {};
      for (const [k, blobUrl] of pairs) {
        if (blobUrl) found[k] = blobUrl;
      }
      if (Object.keys(found).length > 0) {
        setCachedAudioUrls((prev) => ({ ...prev, ...found }));
      }
    });
    return () => {
      alive = false;
    };
  }, [rawManifest, cachedAudioUrls]);

  const manifest: FernManT | undefined = useMemo(() => {
    if (!rawManifest) return undefined;
    const resolvedAudio = cachedAudioUrls[rawManifest.audioMixFile] || rawManifest.audioMixFile;
    let shotsChanged = false;
    const nextShots = (rawManifest.shots || []).map((s) => {
      if (s.sceneAssetUrl && cachedAudioUrls[s.sceneAssetUrl]) {
        shotsChanged = true;
        return { ...s, sceneAssetUrl: cachedAudioUrls[s.sceneAssetUrl] };
      }
      return s;
    });
    if (resolvedAudio === rawManifest.audioMixFile && !shotsChanged) return rawManifest;
    return {
      ...rawManifest,
      audioMixFile: resolvedAudio,
      ...(shotsChanged ? { shots: nextShots } : {}),
    };
  }, [rawManifest, cachedAudioUrls]);
  const activeEpNum = activeSeries?.activeDraft?.episodeNumber || 1;
  const plannedLabel = activeSeries?.plannedParts ? `${activeSeries.plannedParts}-Part Story` : "Ongoing Story";

  const paletteActions: PaletteAction[] = useMemo(() => {
    const list: PaletteAction[] = [
      { id: "nav_landing", group: "Home", label: "RinoShek Home", run: () => setPage("landing") },
      { id: "nav_projects", group: "Home", label: "Projects Repository", run: () => setPage("projects") },
      ...PROJECT_NAV_ITEMS.map((n) => ({ id: `nav_${n.id}`, group: "Project", label: n.label, run: () => setPage(n.id) })),
      { id: "nav_vault", group: "Project", label: "Story Bible & Recovery", run: () => setPage("vault") },
      { id: "nav_settings", group: "App", label: "API Keys", run: () => setPage("settings") },
      { id: "act_save", group: "Edit", label: "Save Storyboard Draft", shortcut: "Ctrl+S", run: () => { handleSaveBeats(); } },
      { id: "act_undo", group: "Edit", label: "Undo Last Action", shortcut: "Ctrl+Z", run: () => { handleUndo(); } },
      { id: "act_redo", group: "Edit", label: "Redo Action", shortcut: "Ctrl+Y", run: () => { handleRedo(); } },
      { id: "act_theme", group: "View", label: `Switch to ${theme === "light" ? "Dark" : "Light"} Appearance`, run: toggleTheme },
      { id: "act_new_story", group: "Workflow", label: "Create New Project", run: () => setCreateModal("project") },
    ];
    for (const acc of vault?.accounts || []) {
      for (const s of acc.series) {
        list.push({
          id: `ws_${acc.id}_${s.id}`,
          group: acc.platform,
          label: `${acc.handle} / ${s.title}`,
          run: () => switchWorkspace(acc.id, s.id),
        });
      }
    }
    return list;
  }, [vault, handleSaveBeats, handleUndo, handleRedo]);

  const handleLoginSuccess = useCallback(
    (displayName = "ShekRino") => {
      authLoginSuccess(displayName);
      refreshVault();
      setPage("landing");
    },
    [authLoginSuccess, refreshVault]
  );

  const handleLogout = useCallback(() => {
    authLogout();
    setPage("landing");
  }, [authLogout]);

  if (!isAuthenticated || page === "landing") {
    return (
      <>
        <Suspense fallback={<div style={{ padding: 32, color: "var(--text-secondary)" }}>Loading RinoShek...</div>}>
          <LandingPage
            accounts={vault?.accounts || []}
            isAuthenticated={isAuthenticated}
            onLoginSuccess={handleLoginSuccess}
            onLogout={handleLogout}
            theme={theme}
            onToggleTheme={toggleTheme}
            onCreateProject={(plat = "IG") => {
              setCreateDefaultPlat(plat);
              setCreateModal("project");
            }}
            onOpenRepository={() => setPage("projects")}
            onOpenProject={async (accId, serId) => {
              await switchWorkspace(accId, serId);
              setPage("hub");
            }}
            onNavigate={(dest) => setPage(dest)}
          />
        </Suspense>

        <FloatingJobsPopover
          provenance={activeSeries?.activeDraft?.modelProvenance}
          hasAudioMix={Boolean(manifest?.audioMixFile)}
        />
        <CommandPalette open={cmdOpen} actions={paletteActions} onClose={() => setCmdOpen(false)} />
        <CreateEntityModal
          mode={createModal}
          accountId={activeAccount?.id || ""}
          accounts={vault?.accounts || []}
          defaultPlatform={createDefaultPlat}
          previewMode={staticPreviewMode}
          currentVault={vault}
          onClose={() => setCreateModal(null)}
          onCreated={async (v, msg, openAccId, openSerId) => {
            commitVaultState(v);
            if (openAccId && openSerId) {
              setSelectedAccountId(openAccId);
              setSelectedSeriesId(openSerId);
              setPage("hub");
            }
            setToast(msg);
          }}
        />
      </>
    );
  }

  return (
    <div className="studio-shell">
      {mobileNavOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileNavOpen(false)} />
      )}
      <aside className={`side-nav ${sidebarCollapsed ? "collapsed" : ""} ${mobileNavOpen ? "mobile-open" : ""}`}>
        <div className="brand-row">
          {!sidebarCollapsed && (
            <button
              type="button"
              className="brand-mark"
              style={{ border: "none", background: "transparent", padding: 0, cursor: "pointer" }}
              onClick={() => {
                setPage("landing");
                setMobileNavOpen(false);
              }}
              title="Back to RinoShek Home"
            >
              <span className="apple-app-badge">
                <Film size={13} strokeWidth={2.2} />
              </span>
              <span style={{ fontFamily: "var(--font-editorial)", fontSize: 20, fontWeight: 400, letterSpacing: "-0.02em" }}>
                RinoShek
              </span>
            </button>
          )}
          <button
            className="hw-btn sm icon"
            onClick={toggleSidebar}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
          </button>
        </div>

        {activeAccount && activeSeries && (
          <div className="ws-wrap">
            <button
              className="ws-trigger"
              onClick={() => setWsOpen((o) => !o)}
              title={`${activeAccount.handle} / ${activeSeries.title}`}
            >
              <span className={`plat-badge ${activeAccount.platform}`}>{activeAccount.platform}</span>
              {!sidebarCollapsed && (
                <>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {activeAccount.handle}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {activeSeries.title}
                    </div>
                  </div>
                  <ChevronDown size={13} color="var(--text-muted)" />
                </>
              )}
            </button>

            {wsOpen && (
              <div className="ws-popover">
                <div className="row" style={{ justifyContent: "space-between", padding: "2px 4px" }}>
                  <span className="hw-label" style={{ marginBottom: 0 }}>Channels &amp; Stories</span>
                  <button className="hw-btn sm" onClick={() => { setWsOpen(false); setCreateModal("account"); }}>
                    <Plus size={12} /> Channel
                  </button>
                </div>
                {vault?.accounts.map((acc) => {
                  const totalPosted = acc.series.reduce(
                    (n, s) => n + s.episodes.filter((e) => e.status === "posted").length,
                    0
                  );
                  const totalRendered = acc.series.reduce(
                    (n, s) => n + s.episodes.filter((e) => e.status === "rendered").length,
                    0
                  );
                  return (
                    <div key={acc.id} style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: 8 }}>
                      <div className="row" style={{ justifyContent: "space-between", padding: "0 4px 4px" }}>
                        <div className="row" style={{ gap: 6 }}>
                          <span className={`plat-badge ${acc.platform}`}>{acc.platform}</span>
                          <strong style={{ fontSize: 12.5 }}>{acc.handle}</strong>
                          <span className="mono" style={{ fontSize: 10, color: "var(--text-muted)" }}>
                            {totalPosted} live · {totalRendered} rdy
                          </span>
                        </div>
                        <button
                          className="hw-btn sm"
                          style={{ padding: "2px 7px", fontSize: 11 }}
                          onClick={() => {
                            setSelectedAccountId(acc.id);
                            setWsOpen(false);
                            setCreateModal("series");
                          }}
                        >
                          + Story
                        </button>
                      </div>
                      {acc.series.map((s) => {
                        const isSel = s.id === activeSeries.id && acc.id === activeAccount.id;
                        const pc = s.episodes.length;
                        return (
                          <button
                            key={s.id}
                            className="cmd-item"
                            style={{
                              padding: "6px 8px",
                              background: isSel ? "var(--bg-hover)" : "transparent",
                            }}
                            onClick={() => switchWorkspace(acc.id, s.id)}
                          >
                            <span style={{ fontSize: 12.5, fontWeight: isSel ? 600 : 400 }}>{s.title}</span>
                            <span className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                              {pc} {pc === 1 ? "part" : "parts"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <nav className="nav-list">
          <button
            className="nav-item"
            onClick={() => {
              setPage("landing");
              setMobileNavOpen(false);
            }}
            title="RinoShek Home"
          >
            <Home size={16} />
            {!sidebarCollapsed && <span>Home</span>}
          </button>

          <button
            className={`nav-item ${page === "projects" ? "active" : ""}`}
            onClick={() => {
              setPage("projects");
              setMobileNavOpen(false);
            }}
            title="Projects Repository"
          >
            <FolderKanban size={16} />
            {!sidebarCollapsed && <span>Projects</span>}
          </button>

          {activeAccount && activeSeries && (
            <>
              {!sidebarCollapsed && <div className="nav-section-label">Active Project</div>}
              {PROJECT_NAV_ITEMS.map(({ id, label, Icon }) => {
                const active = page === id || (id === "hub" && page === "vault");
                return (
                  <button
                    key={id}
                    className={`nav-item ${active ? "active" : ""}`}
                    onClick={() => {
                      setPage(id);
                      setMobileNavOpen(false);
                    }}
                    title={label}
                  >
                    <Icon size={16} />
                    {!sidebarCollapsed && <span>{label}</span>}
                  </button>
                );
              })}
            </>
          )}

          <div style={{ marginTop: "auto", paddingTop: 6 }}>
            <button
              className={`nav-item ${page === "settings" ? "active" : ""}`}
              onClick={() => {
                setPage("settings");
                setMobileNavOpen(false);
              }}
              title="API Keys"
            >
              <KeyRound size={16} />
              {!sidebarCollapsed && <span>API Keys</span>}
            </button>
          </div>
        </nav>

        <div className="side-footer">
          {!sidebarCollapsed && (
            <div className="sync-row">
              <div className="row" style={{ gap: 6 }}>
                <span
                  className={`status-dot ${
                    backendStatus === "offline"
                      ? "bad"
                      : backendStatus === "reconnecting" || draftDirty
                        ? "warn pulse"
                        : audioStale
                          ? "warn"
                          : "ok"
                  }`}
                />
                <span>
                  {backendStatus === "offline"
                    ? "Backend Offline"
                    : backendStatus === "reconnecting"
                      ? "Reconnecting..."
                      : draftDirty
                        ? "Saving..."
                        : studioMode === "serverless"
                          ? "Cloud Studio"
                          : audioStale
                            ? "Audio stale"
                            : "Synced"}
                </span>
              </div>
              <span className="mono" style={{ fontSize: 10.5, color: "var(--text-muted)" }}>
                Part {activeEpNum}
              </span>
            </div>
          )}

          <div className="tool-strip">
            <button
              className="hw-btn sm"
              style={{ flex: 1 }}
              onClick={() => setCmdOpen(true)}
              title="Command Palette (Ctrl+K)"
            >
              <Command size={12} />
              {!sidebarCollapsed && <span>K</span>}
            </button>
            <button
              className="hw-btn sm icon"
              disabled={!vault?.undoDepth}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 size={13} />
            </button>
            <button
              className="hw-btn sm icon"
              disabled={!vault?.redoDepth}
              onClick={handleRedo}
              title="Redo (Ctrl+Y)"
            >
              <Redo2 size={13} />
            </button>
          </div>

          <button
            className={`jobs-trigger ${runningJob ? "busy" : ""}`}
            onClick={toggleTray}
            title="Jobs & Model Provenance"
          >
            <div className="row" style={{ gap: 7, minWidth: 0 }}>
              <span className={`status-dot ${runningJob ? "pulse" : "ok"}`} />
              {!sidebarCollapsed && (
                <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {runningJob ? `${runningJob.progressPct}% · Running` : `Jobs (${visibleJobs.length})`}
                </span>
              )}
            </div>
            {!sidebarCollapsed && <Activity size={13} />}
          </button>
        </div>
      </aside>

      <main className="page-stage" onClick={() => wsOpen && setWsOpen(false)}>
        {/* UNIFIED macOS TOOLBAR */}
        <div className="stage-context-bar">
          <div className="row" style={{ gap: 10, minWidth: 0, flex: 1 }}>
            <button
              className="hw-btn sm icon mobile-menu-btn"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-label="Toggle navigation"
            >
              <Menu size={15} />
            </button>
            {canGoBack && (
              <button
                className="hw-btn sm"
                onClick={() => void goBack()}
                title={`Back to ${previousLabel} (Alt+← / Cmd+[)`}
              >
                <ArrowLeft size={13} />
                <span>Back</span>
              </button>
            )}
            {page === "projects" ? (
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>
                Projects Repository
              </span>
            ) : page === "settings" ? (
              <>
                <button className="hw-btn sm" onClick={() => setPage("projects")} title="Go to Projects Repository">
                  Projects
                </button>
                <span style={{ color: "var(--text-muted)", fontSize: 12 }}>/</span>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>
                  API Keys &amp; Bridge
                </span>
              </>
            ) : activeAccount && activeSeries ? (
              <>
                <button
                  className="hw-btn sm stage-meta-label"
                  onClick={() => setPage("projects")}
                  title="Go to Projects Repository"
                >
                  Projects
                </button>
                <span className="stage-meta-label" style={{ color: "var(--text-muted)", fontSize: 12 }}>/</span>
                <span className={`plat-badge ${activeAccount.platform}`}>{activeAccount.platform}</span>
                <button
                  type="button"
                  onClick={() => setPage("hub")}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    fontSize: 13.5,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={`Open ${activeSeries.title} Overview`}
                >
                  {activeSeries.title}
                </button>
                <span className="ep-pill" style={{ background: "var(--accent-soft)", color: "var(--accent)", whiteSpace: "nowrap", flexShrink: 0 }}>
                  Part {activeEpNum}
                </span>
                <span className="stage-meta-label" style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap", flexShrink: 0 }}>
                  {plannedLabel}
                </span>
              </>
            ) : (
              <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--text-primary)" }}>
                RinoShek
              </span>
            )}
          </div>

          <div className="row" style={{ gap: 10, flexShrink: 0 }}>
            {backendStatus !== "connected" ? (
              <span
                className="ep-pill stage-meta-label"
                style={{
                  background: backendStatus === "offline" ? "rgba(255, 59, 48, 0.14)" : "rgba(255, 149, 0, 0.14)",
                  color: backendStatus === "offline" ? "var(--status-bad-text)" : "var(--status-warn-text)",
                }}
                title="Offline mode. Start local server or refresh to connect."
              >
                {backendStatus === "offline" ? "Backend Offline" : "Reconnecting..."}
              </span>
            ) : studioMode === "serverless" ? (
              <span
                className="ep-pill stage-meta-label"
                style={{
                  background: "rgba(40, 205, 65, 0.14)",
                  color: "var(--status-ok-text)",
                }}
                title="Connected to Vercel Cloud API (AI Pitch, Story Writer, Key Test & Live Storyboard active)."
              >
                Cloud Mode
              </span>
            ) : null}
            {page !== "projects" && activeAccount && activeSeries && (
              <div className="stepper-pills">
                <button className="step-pill" onClick={() => setPage("projects")}>
                  <span>Library</span>
                </button>
                <button className={`step-pill ${page === "hub" || page === "vault" ? "active" : ""}`} onClick={() => setPage("hub")}>
                  <span>Story Room</span>
                </button>
                <button className={`step-pill ${page === "director" ? "active" : ""}`} onClick={() => setPage("director")}>
                  <span>Studio</span>
                </button>
                <button className={`step-pill ${page === "render" ? "active" : ""}`} onClick={() => setPage("render")}>
                  <span>Audio &amp; Export</span>
                </button>
              </div>
            )}

            <button
              className="theme-toggle-pill"
              onClick={toggleTheme}
              aria-label={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              title={theme === "light" ? "Dark Mode" : "Light Mode"}
            >
              <span className={`theme-toggle-thumb ${theme === "dark" ? "dark" : ""}`}>
                {theme === "light" ? <Sun size={12} /> : <Moon size={12} />}
              </span>
            </button>
          </div>
        </div>

        {/* GLOBAL STICKY TOP LIVE TASK BAR */}
        <LiveWorkspaceTaskBar activeJob={runningJob} recentDone={recentDoneJob} onNavigate={setPage} />

        {page === "settings" ? (
          <Suspense fallback={<div style={{ padding: 32, color: "var(--text-secondary)" }}>Loading settings...</div>}>
            <SettingsPage onKeysSaved={() => refreshVault()} />
          </Suspense>
        ) : page === "projects" && vault && vault.accounts.length > 0 ? (
          <Suspense fallback={<div style={{ padding: 32, color: "var(--text-secondary)" }}>Loading projects...</div>}>
            <ProjectsPage
              accounts={vault.accounts}
              activeAccountId={activeAccount?.id || ""}
              activeSeriesId={activeSeries?.id || ""}
              vaultRevision={vault.vaultRevision}
              onOpenProject={async (accId, serId) => {
                await switchWorkspace(accId, serId);
                setPage("hub");
              }}
              onCreateProject={() => setCreateModal("project")}
              onCreateChannel={() => setCreateModal("account")}
              onDeleteProject={handleDeleteProject}
              onSetProjectStatus={handleSetProjectStatus}
              onExportBackup={() => {
                if (!vault) return;
                const blob = new Blob([JSON.stringify(vault, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `rinoshek_backup_${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                setToast("Backup JSON downloaded — save to Google Drive anytime");
              }}
              onImportBackup={async (file) => {
                try {
                  const parsed = JSON.parse(await file.text()) as VaultState;
                  if (!parsed?.accounts) throw new Error("Invalid RinoShek backup JSON");
                  if (!staticPreviewMode) {
                    const nextV = await api.importVault(parsed, "replace");
                    setVault(nextV);
                  } else {
                    setVault(parsed);
                    persistLocalIfPreview(parsed, true);
                  }
                  setSelectedAccountId(parsed.accounts[0]?.id || "");
                  setSelectedSeriesId(parsed.accounts[0]?.series[0]?.id || "");
                  setToast(`Loaded backup from ${file.name}`);
                } catch (e) {
                  setToast((e as Error).message);
                }
              }}
            />
          </Suspense>
        ) : vault && vault.accounts.length === 0 ? (
          <div
            style={{
              margin: "auto",
              maxWidth: 460,
              border: "1px solid var(--border-strong)",
              background: "var(--bg-surface)",
              padding: 28,
              borderRadius: 14,
            }}
          >
            <div className="section-title" style={{ fontSize: 18, marginBottom: 8 }}>
              Welcome to Fern Story Factory
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6, marginBottom: 18 }}>
              Create your YouTube Shorts or Instagram Reels channel, plan multi-part mystery stories, and export 9:16
              master video + cover kits.
            </div>
            <button className="btn-primary" onClick={() => setCreateModal("account")}>
              + Create First Channel
            </button>
          </div>
        ) : !activeAccount || !activeSeries || !manifest ? (
          <div style={{ padding: 32, color: "var(--text-secondary)" }}>Loading studio...</div>
        ) : (
          <Suspense fallback={<div style={{ padding: 32, color: "var(--text-secondary)" }}>Loading workspace...</div>}>
            {page === "hub" && (
              <HubPage
                account={activeAccount}
                series={activeSeries}
                vaultRevision={vault?.vaultRevision ?? 0}
                onStartWriter={handleStartWriter}
                onApplyHookAndOpenDirector={async (hookLine) => {
                  if (!draftBeats.length) return;
                  const next = draftBeats.map((b, i) => (i === 0 ? { ...b, narration: hookLine } : b));
                  setDraftBeats(next);
                  const res = await api.saveDraftBeats(activeAccount.id, activeSeries.id, {
                    title: draftTitle,
                    logline: draftLogline,
                    recapLine: draftRecapLine,
                    coverHeadline: draftCoverHeadline,
                    hookHeadline: draftHookHeadline,
                    publishKit: draftPublishKit,
                    endingMode: draftEndingMode,
                    beats: next,
                  });
                  setVault(res.vault);
                  setDraftDirty(false);
                  setManualAudioStale(true);
                  setPage("director");
                  setToast("Hook locked into Beat 1 -> Storyboard");
                }}
                onLoadEpisodeDraft={handleLoadEpisode}
                onStartNextEpisode={handleStartNextEpisode}
                onUpdateStoryMemory={async (updates, msg) => {
                  if (staticPreviewMode) {
                    updateSeriesMemoryLocal(activeAccount.id, activeSeries.id, updates);
                    setToast(msg);
                    return;
                  }
                  try {
                    const nextV = await api.updateMemory(activeAccount.id, activeSeries.id, {
                      ...updates,
                      seriesContext: { ...activeSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
                    });
                    commitVaultState(nextV);
                    setToast(msg);
                  } catch (e) {
                    const errMsg = (e as Error).message || "";
                    if (errMsg.includes("Backend API not connected") || errMsg.includes("404") || errMsg.includes("NOT_FOUND")) {
                      updateSeriesMemoryLocal(activeAccount.id, activeSeries.id, updates);
                      setToast(msg);
                      return;
                    }
                    setToast(errMsg);
                  }
                }}
                onDeleteProject={() => handleDeleteProject(activeAccount.id, activeSeries.id, activeSeries.title)}
                onSetProjectStatus={(status) => handleSetProjectStatus(activeAccount.id, activeSeries.id, status)}
                onOpenCastMember={(cid) => {
                  setCastFocusId(cid);
                  setPage("cast");
                }}
                onOpenDirector={() => setPage("director")}
                onOpenPublish={() => setPage("render")}
                onOpenBible={() => setPage("vault")}
                onCreateSeries={() => setCreateModal("series")}
                onApproveAndRender={handleApproveAndRender}
                onMarkEpisodePosted={async (epId) => {
                  try {
                    const nextV = await api.markEpisodePosted(activeAccount.id, activeSeries.id, epId, "");
                    commitVaultState(nextV);
                    setToast("Marked part as Posted");
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                isRendering={Boolean(runningJob && (runningJob.kind === "render" || runningJob.kind === "audio"))}
                renderProgressText={runningJob && (runningJob.kind === "render" || runningJob.kind === "audio") ? runningJob.progressText : ""}
              />
            )}

            {page === "vault" && (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
                <div className="section-head">
                  <span className="section-title">Story Bible &amp; Recovery · {activeSeries.title}</span>
                  <button className="hw-btn sm" onClick={() => setPage("hub")}>
                    ← Back to Story
                  </button>
                </div>
                <VaultPage
                  accountId={activeAccount.id}
                  series={activeSeries}
                  onUpdateMemory={async (upd, msg) => {
                    const nextV = await api.updateMemory(activeAccount.id, activeSeries.id, upd);
                    setVault(nextV);
                    setToast(msg);
                  }}
                  onVaultReplaced={(v, msg) => {
                    setVault(v);
                    setToast(msg);
                  }}
                  onTaskStarted={pushStartedJob}
                />
              </div>
            )}

            {page === "director" && (
              <DirectorPage
                accountId={activeAccount.id}
                seriesId={activeSeries.id}
                manifest={manifest}
                sourceManifest={rawManifest}
                draftTitle={draftTitle}
                draftLogline={draftLogline}
                draftRecapLine={draftRecapLine}
                draftCoverHeadline={draftCoverHeadline}
                draftHookHeadline={draftHookHeadline}
                draftBeats={draftBeats}
                draftDirty={draftDirty}
                audioStale={audioStale}
                cast={activeSeries.cast}
                pronunciationMap={activeSeries.pronunciationMap}
                hooks={activeSeries.activeDraft?.hooks || []}
                hookVariants={draftHookVariants}
                onChangeTitle={(v) => {
                  setDraftTitle(v);
                  setDraftDirty(true);
                }}
                onChangeLogline={(v) => {
                  setDraftLogline(v);
                  setDraftDirty(true);
                }}
                onChangeRecapLine={(v) => {
                  setDraftRecapLine(v);
                  setDraftDirty(true);
                }}
                onChangeCoverHeadline={(v) => {
                  setDraftCoverHeadline(v);
                  setDraftDirty(true);
                }}
                onChangeBeats={(nb, narrationChanged = false) => {
                  setDraftBeats(nb);
                  setDraftDirty(true);
                  if (narrationChanged) setManualAudioStale(true);
                }}
                onChangeHookVariants={(nv) => {
                  setDraftHookVariants(nv);
                  setDraftDirty(true);
                }}
                onSaveBeats={handleSaveBeats}
                onBuildAudio={handleBuildAudio}
                onGenerateVisuals={async () => {
                  if (draftDirty) await handleSaveBeats();
                  await runGenerateVisuals(activeAccount, activeSeries);
                }}
                worldStyleBible={activeSeries.worldStyleBible}
                cachedMediaUrls={cachedAudioUrls}
                onAddCharacter={async () => {
                  try {
                    const idxNum = Object.keys(activeSeries.cast || {}).length + 1;
                    const newChar: FernCharT = {
                      id: `char_${Date.now().toString(36)}`,
                      name: `Character ${idxNum}`,
                      role: "Supporting",
                      coatColor: "#1e293b",
                      trouserColor: "#0f172a",
                      skinTone: "#e2b698",
                      approvalStatus: "pending",
                      iconicMarkers: [],
                    };
                    const nextV = await api.upsertCast(activeAccount.id, activeSeries.id, newChar);
                    commitVaultState(nextV);
                    setToast(`Added ${newChar.name} — describe their look & generate portrait`);
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onDeleteCharacter={async (cid) => {
                  try {
                    const nextV = await api.deleteCast(activeAccount.id, activeSeries.id, cid);
                    commitVaultState(nextV);
                    setToast("Removed cast member");
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onGenerateCast={async (cid, customPrompt) => {
                  try {
                    const res = await api.generateCastPortrait(activeAccount.id, activeSeries.id, cid, {
                      customPrompt,
                      patch: activeSeries.cast?.[cid] as Record<string, unknown> | undefined,
                      seriesContext: { ...activeSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
                    });
                    if (res.inlineImage && (res.character as FernCharT)?.referenceImageUrl) {
                      const imgUrl = (res.character as FernCharT).referenceImageUrl!;
                      await cacheMediaBlobUrl(imgUrl, res.inlineImage);
                      const blobUrl = (await getCachedMediaObjectUrl(imgUrl)) || res.inlineImage;
                      setCachedAudioUrls((prev) => ({ ...prev, [imgUrl]: blobUrl }));
                    }
                    if (res.vault) commitVaultState(res.vault);
                    setToast(`Generated character sheet (${res.provider || "Gemini"})`);
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onRefineCast={async (cid, instruction, patch) => {
                  try {
                    const ch = activeSeries.cast?.[cid];
                    const refCached = ch?.referenceImageUrl ? cachedAudioUrls[ch.referenceImageUrl] || ch.referenceImageUrl : undefined;
                    const res = await api.refineCastPortrait(activeAccount.id, activeSeries.id, cid, {
                      instruction,
                      customPrompt: instruction,
                      patch: { ...(ch || {}), ...(patch || {}) },
                      referenceDataUrl: refCached,
                      seriesContext: { ...activeSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
                    });
                    if (res.inlineImage && (res.character as FernCharT)?.referenceImageUrl) {
                      const imgUrl = (res.character as FernCharT).referenceImageUrl!;
                      await cacheMediaBlobUrl(imgUrl, res.inlineImage);
                      const blobUrl = (await getCachedMediaObjectUrl(imgUrl)) || res.inlineImage;
                      setCachedAudioUrls((prev) => ({ ...prev, [imgUrl]: blobUrl }));
                    }
                    if (res.vault) commitVaultState(res.vault);
                    setToast(`Refined ${ch?.name || cid} portrait`);
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onApproveCast={async (cid, approved) => {
                  try {
                    const res = await api.approveCastMember(activeAccount.id, activeSeries.id, cid, approved, {
                      ...activeSeries,
                      accountHandle: activeAccount.handle,
                      platform: activeAccount.platform,
                    });
                    if (res.vault) commitVaultState(res.vault);
                    setToast(approved ? `Approved & locked ${activeSeries.cast?.[cid]?.name || cid}` : `Unlocked ${activeSeries.cast?.[cid]?.name || cid}`);
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onUpdateCastLocal={(cid, patch) => {
                  const ch = activeSeries.cast?.[cid];
                  if (!ch) return;
                  void api
                    .upsertCast(activeAccount.id, activeSeries.id, { ...ch, ...patch })
                    .then((nextV) => commitVaultState(nextV))
                    .catch((e) => setToast((e as Error).message));
                }}
                onSaveWorldBible={async (bible) => {
                  try {
                    const nextV = await api.updateMemory(activeAccount.id, activeSeries.id, { worldStyleBible: bible });
                    commitVaultState(nextV);
                    setToast("Saved Art Direction & World Bible");
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onGenerateScenes={async (opts) => {
                  if (draftDirty) await handleSaveBeats();
                  const curDraft = activeSeries.activeDraft;
                  const rawBeats = (curDraft?.beats || []).slice();
                  // Collect unique shotGroupIds for ai_scene beats (auto-split if all collapsed)
                  let groups: string[] = [];
                  if (opts?.shotGroupId) {
                    groups = [opts.shotGroupId];
                  } else {
                    const seen = new Set<string>();
                    const groupUseCount = new Map<string, number>();
                    let needsSave = false;
                    let sgCounter = 0;
                    const usedGroupNames = new Set<string>();
                    const nextBeats = rawBeats.map((b) => {
                      const vm = b.visualMode || "ai_scene";
                      if (vm !== "ai_scene" && vm !== "generated_scene") {
                        return b;
                      }
                      const rawSg = (b.shotGroupId || "").trim().toUpperCase();
                      const countSoFar = rawSg ? (groupUseCount.get(rawSg) || 0) : 99;
                      if (!rawSg || countSoFar >= 2) {
                        let nextName = "";
                        do {
                          sgCounter += 1;
                          nextName = `SG_${sgCounter}`;
                        } while (usedGroupNames.has(nextName) && (groupUseCount.get(nextName) || 0) >= 2);
                        usedGroupNames.add(nextName);
                        groupUseCount.set(nextName, (groupUseCount.get(nextName) || 0) + 1);
                        needsSave = true;
                        return { ...b, shotGroupId: nextName };
                      }
                      usedGroupNames.add(rawSg);
                      groupUseCount.set(rawSg, countSoFar + 1);
                      return b.shotGroupId === rawSg ? b : { ...b, shotGroupId: rawSg };
                    });
                    if (needsSave && curDraft) {
                      try {
                        const saved = await api.saveDraftBeats(activeAccount.id, activeSeries.id, {
                          title: curDraft.title,
                          logline: curDraft.logline,
                          beats: nextBeats,
                          hookVariants: curDraft.hookVariants,
                          recapLine: curDraft.recapLine,
                          coverHeadline: curDraft.coverHeadline,
                          hookHeadline: curDraft.hookHeadline,
                          publishKit: curDraft.publishKit,
                          endingMode: curDraft.endingMode,
                          expectedVersion: curDraft.version,
                          seriesContext: {
                            ...activeSeries,
                            activeDraft: { ...curDraft, beats: nextBeats },
                            accountHandle: activeAccount.handle,
                            platform: activeAccount.platform,
                          },
                        });
                        if (saved.vault) commitVaultState(saved.vault);
                      } catch {
                        // Still keep nextBeats locally so seriesContext carries split groups
                      }
                    }
                    // Ensure local activeSeries snapshot matches split groups
                    if (needsSave && curDraft) {
                      rawBeats.splice(0, rawBeats.length, ...nextBeats);
                    }
                    for (let i = 0; i < nextBeats.length; i++) {
                      const b = nextBeats[i];
                      const vm = b.visualMode || "ai_scene";
                      if (vm !== "ai_scene" && vm !== "generated_scene") continue;
                      const sg = (b.shotGroupId || `SG_${i + 1}`).trim().toUpperCase();
                      if (!seen.has(sg)) {
                        seen.add(sg);
                        groups.push(sg);
                      }
                    }
                  }

                  if (groups.length === 0) {
                    setToast("No AI Scene beats to generate.");
                    return { ok: true };
                  }

                  const clientRefImages: Record<string, string> = {};
                  for (const [cid, ch] of Object.entries(activeSeries.cast || {})) {
                    if (ch.referenceImageUrl) {
                      const cached = cachedAudioUrls[ch.referenceImageUrl];
                      if (cached?.startsWith("data:image/")) clientRefImages[cid] = cached;
                    }
                  }

                  const prevHashes: string[] = [];
                  for (const b of rawBeats) {
                    if (b.sceneImageHash && (!opts?.shotGroupId || (b.shotGroupId || "").toUpperCase() !== opts.shotGroupId.toUpperCase())) {
                      if (!prevHashes.includes(b.sceneImageHash)) prevHashes.push(b.sceneImageHash);
                    }
                  }

                  let succeeded = 0;
                  const failedGroups: string[] = [];
                  let lastErrorMsg = "";
                  let lastBadge = "";
                  let missingCastIds: string[] = [];
                  let latestSeries =
                    curDraft && rawBeats.length > 0
                      ? { ...activeSeries, activeDraft: { ...curDraft, beats: rawBeats } }
                      : activeSeries;

                  for (let i = 0; i < groups.length; i++) {
                    const sg = groups[i];
                    opts?.onProgress?.(
                      groups.length === 1
                        ? `Generating ${sg}...`
                        : `Generating Shot ${i + 1} / ${groups.length}...`,
                    );
                    try {
                      const res = await api.generateScenes(activeAccount.id, activeSeries.id, {
                        shotGroupId: sg,
                        force: opts?.force,
                        forceRegen: true,
                        shotIndex: i,
                        prevHashes: prevHashes.slice(-12),
                        clientRefImages,
                        seriesContext: { ...latestSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
                      });
                      if (res.sceneImageHash && !prevHashes.includes(res.sceneImageHash)) {
                        prevHashes.push(res.sceneImageHash);
                      }
                      if (res.sceneProviderBadge) lastBadge = res.sceneProviderBadge;
                      else if (res.provider) lastBadge = res.provider;
                      if (res.inlineImages) {
                        const nextMap: Record<string, string> = {};
                        for (const [imgKey, dataUrl] of Object.entries(res.inlineImages)) {
                          await cacheMediaBlobUrl(imgKey, dataUrl);
                          nextMap[imgKey] = (await getCachedMediaObjectUrl(imgKey)) || dataUrl;
                        }
                        if (Object.keys(nextMap).length > 0) {
                          setCachedAudioUrls((prev) => ({ ...prev, ...nextMap }));
                        }
                      }
                      if (res.vault) {
                        commitVaultState(res.vault);
                        const acc = res.vault.accounts.find((a) => a.id === activeAccount.id);
                        const foundSer = acc?.series.find((s) => s.id === activeSeries.id);
                        if (foundSer) latestSeries = foundSer;
                      }
                      succeeded += res.generatedCount ?? 1;
                    } catch (e) {
                      if (e instanceof ApiError && e.code === "CAST_NOT_APPROVED") {
                        missingCastIds = Array.isArray((e.details as { missingCastIds?: string[] })?.missingCastIds)
                          ? (e.details as { missingCastIds: string[] }).missingCastIds
                          : [];
                        setToast(e.message);
                        opts?.onProgress?.("");
                        return { ok: false, missingCastIds };
                      }
                      const errMsg = String((e as Error).message || "Image generation failed").slice(0, 180);
                      lastErrorMsg = errMsg;
                      failedGroups.push(sg);
                      // Mark matching beats with sceneError locally so red ! badge & Retry button show immediately
                      if (vault && latestSeries.activeDraft) {
                        const sgUpper = sg.toUpperCase();
                        const patchedBeats = (latestSeries.activeDraft.beats || []).map((b) =>
                          String(b.shotGroupId || "").trim().toUpperCase() === sgUpper
                            ? { ...b, sceneError: errMsg }
                            : b,
                        );
                        latestSeries = {
                          ...latestSeries,
                          activeDraft: { ...latestSeries.activeDraft, beats: patchedBeats },
                        };
                        commitVaultState({
                          ...vault,
                          accounts: vault.accounts.map((a) =>
                            a.id !== activeAccount.id
                              ? a
                              : {
                                  ...a,
                                  series: a.series.map((s) => (s.id === activeSeries.id ? latestSeries : s)),
                                },
                          ),
                        });
                      }
                      setToast(`${sg} failed: ${errMsg}`);
                    }
                    if (i < groups.length - 1) {
                      await new Promise((resolve) => setTimeout(resolve, 600));
                    }
                  }

                  opts?.onProgress?.("");
                  if (failedGroups.length > 0) {
                    setToast(
                      `Generated ${succeeded}/${groups.length} shots${lastBadge ? ` (${lastBadge})` : ""}. Failed ${failedGroups.join(", ")}: ${lastErrorMsg || "Check API keys in Settings."}`,
                    );
                    return { ok: succeeded > 0, missingCastIds };
                  }
                  setToast(`Generated ${succeeded} story shot${succeeded === 1 ? "" : "s"}${lastBadge ? ` (${lastBadge})` : ""}`);
                  return { ok: true };
                }}
                studioMode={studioMode}
                lastExportMp4={
                  activeSeries.episodes?.find((e) => e.id === activeSeries.activeDraft?.episodeId)?.lastExportMp4 ||
                  activeSeries.activeDraft?.lastExportMp4 ||
                  ""
                }
                lastRenderSig={
                  activeSeries.episodes?.find((e) => e.id === activeSeries.activeDraft?.episodeId)?.lastRenderSig ||
                  activeSeries.activeDraft?.lastRenderSig ||
                  manifest?.lastRenderSig ||
                  ""
                }
                activeRenderTask={runningJob?.kind === "render" ? runningJob : undefined}
                onStartRenderExport={() => handleStartRender("publish_bundle")}
                onCancelRender={(jid) => api.cancelJob(jid).catch((e) => setToast((e as Error).message))}
                onOpenSettings={() => setPage("settings")}
              />
            )}

            {page === "cast" && (
              <CastLabPage
                accountId={activeAccount.id}
                seriesId={activeSeries.id}
                cast={activeSeries.cast}
                initialCastId={castFocusId}
                defaultVoice={activeAccount.defaultVoice}
                pronunciationMap={activeSeries.pronunciationMap}
                locationStates={activeSeries.locationStates}
                worldStyleBible={activeSeries.worldStyleBible}
                cachedMediaUrls={cachedAudioUrls}
                onUpdateLocationState={async (setKey, nextState) => {
                  const merged = { ...(activeSeries.locationStates || {}), [setKey]: nextState };
                  const nextV = await api.updateMemory(activeAccount.id, activeSeries.id, { locationStates: merged });
                  setVault(nextV);
                  setToast(`Updated 2D set state: ${setKey.replace("_", " ")}`);
                }}
                onSaveCharacter={async (charDef: FernCharT) => {
                  try {
                    const nextV = await api.upsertCast(activeAccount.id, activeSeries.id, charDef);
                    setVault(nextV);
                    setToast(`Saved 2D cast: ${charDef.name}`);
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onDeleteCharacter={async (cid) => {
                  try {
                    const nextV = await api.deleteCast(activeAccount.id, activeSeries.id, cid);
                    setVault(nextV);
                    setToast(`Removed ${cid}`);
                  } catch (e) {
                    setToast((e as Error).message);
                  }
                }}
                onCustomizeCast={async (opts) => {
                  try {
                    const res = await api.customizeCast({
                      accountId: activeAccount.id,
                      seriesId: activeSeries.id,
                      ...opts,
                      seriesContext: { ...activeSeries, accountHandle: activeAccount.handle, platform: activeAccount.platform },
                    });
                    if (res.inlineImage && (res.character as FernCharT)?.referenceImageUrl) {
                      const imgUrl = (res.character as FernCharT).referenceImageUrl!;
                      await cacheMediaBlobUrl(imgUrl, res.inlineImage);
                      const blobUrl = (await getCachedMediaObjectUrl(imgUrl)) || res.inlineImage;
                      setCachedAudioUrls((prev) => ({ ...prev, [imgUrl]: blobUrl }));
                    }
                    if (res.vault) commitVaultState(res.vault);
                    setToast(
                      opts.action === "save"
                        ? `Saved character blueprint: ${opts.patch.name}`
                        : `Updated AI sheet for ${opts.patch.name}${res.provider ? ` (${res.provider})` : ""}`
                    );
                    return (res.character as FernCharT) || opts.patch;
                  } catch (e) {
                    setToast((e as Error).message);
                    return null;
                  }
                }}
              />
            )}

            {page === "render" && (
              <RenderPage
                account={activeAccount}
                series={activeSeries}
                manifest={manifest}
                vaultRevision={vault?.vaultRevision ?? 0}
                draftPublishKit={draftPublishKit}
                activeRenderTask={runningJob?.kind === "render" ? runningJob : undefined}
                onChangePublishKit={(pk) => {
                  setDraftPublishKit(pk);
                  setDraftDirty(true);
                }}
                onStartRender={handleStartRender}
                onCancelRender={(jid) => api.cancelJob(jid).catch((e) => setToast((e as Error).message))}
                onCommitEpisode={async () => {
                  const ad = activeSeries.activeDraft;
                  const nextV = await api.commitEpisode(activeAccount.id, activeSeries.id, {
                    title: draftTitle || ad.title,
                    summary: draftLogline || ad.beats.map((b) => b.narration).join(" ").slice(0, 220),
                    newLoreFacts: ad.newLoreFacts || [],
                    resolvedThreads: ad.resolvedThreads || [],
                    newThreads: ad.newThreads || [],
                  });
                  commitVaultState(nextV);
                  setToast("Saved Part to Story Bible");
                }}
                onMarkPosted={async (episodeId, platformUrl, startNext = false) => {
                  const nextV = await api.markEpisodePosted(activeAccount.id, activeSeries.id, episodeId, platformUrl);
                  setVault(nextV);
                  const justCompletedFinale =
                    draftEndingMode === "finale" || activeSeries.activeDraft?.endingMode === "finale";
                  if (startNext && !justCompletedFinale) {
                    const nxt = await api.startNextEpisode(activeAccount.id, activeSeries.id, { archiveCurrent: false });
                    dirtyRef.current = false;
                    setDraftDirty(false);
                    setVault(nxt.vault);
                    setPage("hub");
                    setToast(`Posted! Ready to write Part ${nxt.episodeNumber}`);
                  } else if (justCompletedFinale) {
                    setPage("hub");
                    setToast("Story Complete! Final Part Marked Posted.");
                  } else {
                    setToast("Marked episode POSTED");
                  }
                }}
              />
            )}
          </Suspense>
        )}
      </main>

      <FloatingJobsPopover
        provenance={activeSeries?.activeDraft?.modelProvenance}
        hasAudioMix={Boolean(manifest?.audioMixFile)}
      />

      <CommandPalette open={cmdOpen} actions={paletteActions} onClose={() => setCmdOpen(false)} />

      <CreateEntityModal
        mode={createModal}
        accountId={activeAccount?.id || ""}
        accounts={vault?.accounts || []}
        defaultPlatform={createDefaultPlat}
        previewMode={staticPreviewMode}
        currentVault={vault}
        onClose={() => setCreateModal(null)}
        onCreated={async (v, msg, openAccId, openSerId) => {
          commitVaultState(v);
          if (openAccId && openSerId) {
            setSelectedAccountId(openAccId);
            setSelectedSeriesId(openSerId);
            setPage("hub");
          }
          setToast(msg);
        }}
      />
    </div>
  );
};
