import { FernCharacterDef } from "../fern/types";
import { ActiveDraft, BackgroundTaskItem, BackupEntry, BeatSpec, EpisodeRecord, PitchDirectionCard, RenderJobStatus, VaultState } from "./types";

export class ApiError extends Error {
  code: string;
  status: number;
  retryable: boolean;
  serverDraft?: ActiveDraft;

  constructor(code: string, message: string, status = 0, retryable = false, serverDraft?: ActiveDraft) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.serverDraft = serverDraft;
  }
}

export type AuthUser = {
  username: string;
  displayName: string;
  role: string;
};

async function jsonReq<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { credentials: "include", ...init });
  } catch (err) {
    throw new ApiError(
      "BACKEND_UNREACHABLE",
      `Backend server unreachable (${(err as Error).message || "network error"}).`,
      0,
      true
    );
  }
  const ctype = (res.headers.get("content-type") || "").toLowerCase();
  const text = await res.text();
  if (ctype.includes("text/html") || text.trim().startsWith("<!DOCTYPE") || text.trim().startsWith("<html")) {
    throw new ApiError(
      "BACKEND_UNREACHABLE",
      "Backend API not connected (received HTML instead of JSON).",
      res.status,
      false
    );
  }
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    if (res.status === 502 || res.status === 504) {
      throw new ApiError("BACKEND_UNREACHABLE", `Backend proxy error (HTTP ${res.status}).`, res.status, true);
    }
    throw new ApiError("INVALID_JSON", text || `Invalid JSON from HTTP ${res.status}`, res.status, false);
  }
  if (!res.ok) {
    const obj = data as {
      detail?: string | { code?: string; message?: string; retryable?: boolean; serverDraft?: ActiveDraft };
      code?: string;
      message?: string;
      retryable?: boolean;
    };
    const d = obj?.detail;
    if (d && typeof d === "object") {
      throw new ApiError(
        d.code || (res.status === 409 ? "CONFLICT" : res.status === 401 ? "UNAUTHORIZED" : "HTTP_ERROR"),
        d.message || `HTTP ${res.status}`,
        res.status,
        Boolean(d.retryable),
        d.serverDraft
      );
    }
    const msg = (typeof d === "string" ? d : "") || obj?.message || text || `HTTP ${res.status}`;
    const code =
      obj?.code ||
      (res.status === 401
        ? "UNAUTHORIZED"
        : res.status === 409
          ? "CONFLICT"
          : res.status === 429
            ? "LLM_RATE_LIMIT"
            : res.status >= 502
              ? "BACKEND_UNREACHABLE"
              : "HTTP_ERROR");
    throw new ApiError(code, msg, res.status, Boolean(obj?.retryable) || res.status === 429 || res.status >= 502);
  }
  return data as T;
}

export const api = {
  authMe: () =>
    jsonReq<{ authenticated: boolean; authRequired: boolean; user: AuthUser | null }>("/api/auth/me"),

  authLogin: (username: string, password: string) =>
    jsonReq<{ ok: boolean; user: AuthUser }>("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    }),

  authLogout: () => jsonReq<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),

  listCollaborators: () => jsonReq<{ collaborators: AuthUser[] }>("/api/auth/collaborators"),

  upsertCollaborator: (username: string, password: string, displayName = "") =>
    jsonReq<{ ok: boolean; user: AuthUser; collaborators: AuthUser[] }>("/api/auth/collaborators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password, displayName }),
    }),

  getVault: (seriesId = "") =>
    jsonReq<VaultState>(seriesId ? `/api/vault?seriesId=${encodeURIComponent(seriesId)}` : "/api/vault"),

  undo: (seriesId = "") =>
    jsonReq<{ ok: boolean; vault: VaultState; undoDepth: number; redoDepth: number }>("/api/undo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seriesId }),
    }),

  redo: (seriesId = "") =>
    jsonReq<{ ok: boolean; vault: VaultState; undoDepth: number; redoDepth: number }>("/api/redo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seriesId }),
    }),

  addAccount: (body: {
    handle: string;
    platform: "YT" | "IG";
    displayName: string;
    niche: string;
    defaultVoice: string;
    initialSeriesTitle: string;
    initialSeriesPremise: string;
  }) =>
    jsonReq<VaultState>("/api/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  addSeries: (
    accountId: string,
    body: {
      title: string;
      premise: string;
      genreTone: string;
      defaultSet: string;
      defaultMood: string;
      targetDurationSec: number;
      plannedParts?: number | null;
      storyFormat?: string;
    }
  ) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  deleteSeries: (accountId: string, seriesId: string) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series/${seriesId}`, {
      method: "DELETE",
    }),

  updateMemory: (accountId: string, seriesId: string, updates: Record<string, unknown>) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series/${seriesId}/memory`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }),

  upsertCast: (accountId: string, seriesId: string, charDef: FernCharacterDef) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series/${seriesId}/cast`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(charDef),
    }),

  deleteCast: (accountId: string, seriesId: string, castId: string) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series/${seriesId}/cast/${castId}`, {
      method: "DELETE",
    }),

  pitchDirections: (accountId: string, seriesId: string, viewerComment = "") =>
    jsonReq<{ directions: PitchDirectionCard[]; provider: string; fallbackReason?: string; nextPartNumber: number }>(
      `/api/accounts/${accountId}/series/${seriesId}/pitch-directions`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ viewerComment }),
      }
    ),

  beatAi: (
    accountId: string,
    seriesId: string,
    body: {
      action: "punch_up" | "extend";
      beatIndex: number;
      narration?: string;
      toneMode?: string;
      promptNote?: string;
      beats?: BeatSpec[];
    }
  ) =>
    jsonReq<{
      action: "punch_up" | "extend";
      variants?: Array<{ style: string; narration: string }>;
      beats?: BeatSpec[];
      provider: string;
    }>(`/api/accounts/${accountId}/series/${seriesId}/beat-ai`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  startWriterTask: (
    accountId: string,
    seriesId: string,
    body: {
      topicHint: string;
      viewerComment: string;
      targetDurationSec: number;
      preferProvider: string;
      endingMode?: string;
      targetEpisodeNumber?: number;
    }
  ) =>
    jsonReq<BackgroundTaskItem>(`/api/accounts/${accountId}/series/${seriesId}/tasks/writer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  saveDraftBeats: (
    accountId: string,
    seriesId: string,
    body: {
      title: string;
      logline: string;
      beats: BeatSpec[];
      hookVariants?: Record<string, string>;
      recapLine?: string;
      coverHeadline?: string;
      hookHeadline?: string;
      publishKit?: unknown;
      endingMode?: string;
      expectedVersion?: number;
    }
  ) =>
    jsonReq<{ vault: VaultState }>(`/api/accounts/${accountId}/series/${seriesId}/draft`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  startAudioTask: (accountId: string, seriesId: string, voiceEngine: "edge" | "gemini") =>
    jsonReq<BackgroundTaskItem>(`/api/accounts/${accountId}/series/${seriesId}/tasks/audio`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voiceEngine }),
    }),

  previewBeatAudio: (body: { text: string; voice: string; pronunciationMap?: Record<string, string> }) =>
    jsonReq<{ audioUrl: string; durationSec: number }>("/api/audio/preview-beat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  commitEpisode: (
    accountId: string,
    seriesId: string,
    body: {
      title: string;
      summary: string;
      newLoreFacts: string[];
      resolvedThreads: string[];
      newThreads: string[];
    }
  ) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series/${seriesId}/commit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),

  startRender: (accountId: string, seriesId: string, mode: "stills" | "hook_6s" | "full_mp4" | "ab_hook_pack" | "publish_bundle") =>
    jsonReq<RenderJobStatus>(`/api/accounts/${accountId}/series/${seriesId}/render`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    }),

  saveCastMugshot: (castId: string, dataUrl: string) =>
    jsonReq<{ ok: boolean; mugshotUrl: string }>("/api/cast/mugshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ castId, dataUrl }),
    }),

  markEpisodePosted: (accountId: string, seriesId: string, episodeId: string, platformUrl: string) =>
    jsonReq<VaultState>(`/api/accounts/${accountId}/series/${seriesId}/episodes/${episodeId}/mark-posted`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platformUrl }),
    }),

  loadEpisodeDraft: (accountId: string, seriesId: string, episodeId: string) =>
    jsonReq<{ vault: VaultState; episode: EpisodeRecord; draft: ActiveDraft }>(
      `/api/accounts/${accountId}/series/${seriesId}/episodes/${episodeId}/load-draft`,
      { method: "POST" }
    ),

  startNextEpisode: (
    accountId: string,
    seriesId: string,
    opts?: { archiveCurrent?: boolean; endingMode?: string }
  ) =>
    jsonReq<{ vault: VaultState; episodeNumber: number; draft: ActiveDraft }>(
      `/api/accounts/${accountId}/series/${seriesId}/next-episode`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(opts || {}),
      }
    ),

  getRenderStatus: (jobId: string) => jsonReq<RenderJobStatus>(`/api/render/status/${jobId}`),

  listJobs: () => jsonReq<{ jobs: BackgroundTaskItem[] }>("/api/jobs"),

  getJob: (jobId: string) => jsonReq<BackgroundTaskItem>(`/api/jobs/${jobId}`),

  cancelJob: (jobId: string) =>
    jsonReq<BackgroundTaskItem>(`/api/jobs/${jobId}/cancel`, { method: "POST" }),

  listBackups: () => jsonReq<{ backups: BackupEntry[] }>("/api/backups"),

  createBackup: (reason = "manual_ui") =>
    jsonReq<{ filename: string; backups: BackupEntry[] }>(`/api/backups/create?reason=${encodeURIComponent(reason)}`, {
      method: "POST",
    }),

  restoreBackup: (filename: string) =>
    jsonReq<{ ok: boolean; vault: VaultState; backups: BackupEntry[] }>("/api/backups/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filename }),
    }),

  importVault: (bundle: unknown, mode: "replace" | "merge" = "replace") =>
    jsonReq<VaultState>(`/api/vault/import?mode=${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bundle }),
    }),

  startRecoverUploadTask: async (accountId: string, seriesId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return jsonReq<BackgroundTaskItem>(
      `/api/accounts/${accountId}/series/${seriesId}/tasks/recover/upload`,
      { method: "POST", body: fd }
    );
  },

  startRecoverLocalTask: (
    accountId: string,
    seriesId: string,
    body: { videoPath?: string; scriptText?: string; autoMerge?: boolean }
  ) =>
    jsonReq<BackgroundTaskItem>(
      `/api/accounts/${accountId}/series/${seriesId}/tasks/recover/local`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoMerge: true, ...body }),
      }
    ),

  getSettingsEnv: () =>
    jsonReq<{
      workspaceRoot: string;
      envFileExists: boolean;
      environment: {
        ffmpeg: boolean;
        ffprobe: boolean;
        node: boolean;
        npm: boolean;
        dashboardBuilt: boolean;
      };
      keys: Record<
        string,
        {
          configured: boolean;
          maskedPreview: string;
          isSecret: boolean;
        }
      >;
    }>("/api/settings/env"),

  saveSettingsEnv: (updates: Record<string, string>, clearKeys: string[] = []) =>
    jsonReq<{
      workspaceRoot: string;
      envFileExists: boolean;
      environment: {
        ffmpeg: boolean;
        ffprobe: boolean;
        node: boolean;
        npm: boolean;
        dashboardBuilt: boolean;
      };
      keys: Record<
        string,
        {
          configured: boolean;
          maskedPreview: string;
          isSecret: boolean;
        }
      >;
    }>("/api/settings/env", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ updates, clearKeys }),
    }),

  testSettingsKey: (provider: "gemini" | "groq" | "elevenlabs" | "openai", apiKey = "") =>
    jsonReq<{ ok: boolean; provider: string; detail: string }>("/api/settings/test-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, apiKey }),
    }),

  getStorageStatus: () =>
    jsonReq<{
      driveDir: string;
      driveFolderId?: string;
      gdriveCli?: boolean;
      configured: boolean;
      connected: boolean;
      driveVaultExists: boolean;
      driveVaultRevision: number;
    }>("/api/storage/status"),

  syncDriveStorage: (direction: "auto" | "push" | "pull" = "auto") =>
    jsonReq<{
      action: "pushed" | "pulled";
      vault: VaultState;
      localRevision: number;
      driveRevision: number;
      copiedExports: number;
    }>("/api/storage/sync-drive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ direction }),
    }),
};
