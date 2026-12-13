import { useSyncExternalStore } from "react";
import { api } from "./api";
import { BackgroundTaskItem } from "./types";

type BackendStatus = "connected" | "reconnecting" | "offline";

type StoreSnapshot = {
  jobs: BackgroundTaskItem[];
  dismissedIds: string[];
  trayOpen: boolean;
  toast: string;
  vaultRevision: number;
  recentDoneJob: BackgroundTaskItem | null;
  backendStatus: BackendStatus;
  lastSyncAt: string;
};

let state: StoreSnapshot = {
  jobs: [],
  dismissedIds: [],
  trayOpen: false,
  toast: "",
  vaultRevision: 0,
  recentDoneJob: null,
  backendStatus: "reconnecting",
  lastSyncAt: "",
};

const listeners = new Set<() => void>();
const completedSeen = new Set<string>();
let seededInitial = false;
let toastTimer: number | undefined;
let doneBarTimer: number | undefined;
let retryTimer: number | undefined;
let retryAttempt = 0;
let es: EventSource | null = null;
let onVaultBump: ((rev: number) => void) | null = null;

export function setBackendStatus(status: BackendStatus) {
  state = {
    ...state,
    backendStatus: status,
    lastSyncAt: status === "connected" ? new Date().toISOString() : state.lastSyncAt,
  };
  emit();
}

function emit() {
  listeners.forEach((fn) => fn());
}

export function setToast(msg: string) {
  state = { ...state, toast: msg };
  emit();
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    if (state.toast === msg) {
      state = { ...state, toast: "" };
      emit();
    }
  }, 3800);
}

export function setTrayOpen(open: boolean) {
  state = { ...state, trayOpen: open };
  emit();
}

export function toggleTray() {
  setTrayOpen(!state.trayOpen);
}

export function dismissJob(jobId: string) {
  state = { ...state, dismissedIds: [...state.dismissedIds, jobId] };
  emit();
}

export function dismissRecentDone() {
  if (doneBarTimer) window.clearTimeout(doneBarTimer);
  state = { ...state, recentDoneJob: null };
  emit();
}

export function pushStartedJob(job: BackgroundTaskItem) {
  const dismissedIds = state.dismissedIds.filter((id) => id !== job.jobId);
  const jobs = [job, ...state.jobs.filter((j) => j.jobId !== job.jobId)];
  state = { ...state, dismissedIds, jobs, recentDoneJob: null };
  emit();
  setToast(`Started: ${job.title}`);
}

function handleIncomingJobs(list: BackgroundTaskItem[], newRev: number) {
  if (!seededInitial) {
    // Seed existing completed/failed jobs so boot never triggers historical toasts
    for (const j of list) {
      if (j.status === "done" || j.status === "error" || j.status === "cancelled") {
        completedSeen.add(j.jobId);
      }
    }
    seededInitial = true;
    state = { ...state, jobs: list, vaultRevision: newRev || state.vaultRevision };
    emit();
    return;
  }

  let notifyVault = newRev > state.vaultRevision;
  let newDone: BackgroundTaskItem | null = null;
  for (const j of list) {
    if ((j.status === "done" || j.status === "error" || j.status === "cancelled") && !completedSeen.has(j.jobId)) {
      completedSeen.add(j.jobId);
      if (j.status === "done") {
        notifyVault = true;
        newDone = j;
        setToast(j.progressText || `${j.title} finished`);
      } else if (j.status === "cancelled") {
        setToast(`Cancelled: ${j.title}`);
      } else {
        setToast(`${j.title} failed: ${j.error || j.progressText}`);
      }
    }
  }
  state = {
    ...state,
    jobs: list,
    vaultRevision: Math.max(state.vaultRevision, newRev),
    recentDoneJob: newDone || state.recentDoneJob,
  };
  if (newDone) {
    const doneId = newDone.jobId;
    if (doneBarTimer) window.clearTimeout(doneBarTimer);
    doneBarTimer = window.setTimeout(() => {
      if (state.recentDoneJob?.jobId === doneId) {
        state = { ...state, recentDoneJob: null };
        emit();
      }
    }, 4200);
  }
  emit();
  if (notifyVault && onVaultBump) {
    onVaultBump(state.vaultRevision);
  }
}

export function connectStudioEvents(vaultBumpCallback: (rev: number) => void) {
  onVaultBump = vaultBumpCallback;
  api
    .listJobs()
    .then((r) => {
      setBackendStatus("connected");
      handleIncomingJobs(r.jobs || [], state.vaultRevision);
    })
    .catch(() => {
      setBackendStatus("offline");
    });

  const BACKOFF_MS = [1000, 2000, 4000, 8000, 15000];

  const startSse = () => {
    if (es || document.visibilityState === "hidden") return;
    if (retryTimer) {
      window.clearTimeout(retryTimer);
      retryTimer = undefined;
    }
    es = new EventSource("/api/events", { withCredentials: true });
    es.onopen = () => {
      retryAttempt = 0;
      setBackendStatus("connected");
    };
    es.onmessage = (ev) => {
      retryAttempt = 0;
      if (state.backendStatus !== "connected") setBackendStatus("connected");
      try {
        const msg = JSON.parse(ev.data) as { vaultRevision?: number; jobs?: BackgroundTaskItem[] };
        handleIncomingJobs(msg.jobs || [], msg.vaultRevision || state.vaultRevision);
      } catch {
        // ignore keepalive parse
      }
    };
    es.onerror = () => {
      es?.close();
      es = null;
      const delay = BACKOFF_MS[Math.min(retryAttempt, BACKOFF_MS.length - 1)];
      retryAttempt += 1;
      setBackendStatus(retryAttempt >= 3 ? "offline" : "reconnecting");
      retryTimer = window.setTimeout(() => {
        if (document.visibilityState === "visible") startSse();
      }, delay);
    };
  };

  const onVis = () => {
    if (document.visibilityState === "hidden") {
      es?.close();
      es = null;
    } else {
      startSse();
    }
  };

  startSse();
  document.addEventListener("visibilitychange", onVis);
  return () => {
    if (retryTimer) window.clearTimeout(retryTimer);
    document.removeEventListener("visibilitychange", onVis);
    es?.close();
    es = null;
  };
}

const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};

export function useStudioJobsSnapshot(): StoreSnapshot {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
