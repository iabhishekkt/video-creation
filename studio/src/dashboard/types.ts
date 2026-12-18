import {
  BeatOverlayData,
  CameraMotion,
  CastMutation,
  ChartDataSpec,
  DocumentDataSpec,
  FernActorMode,
  FernActorPlacement,
  FernCameraPreset,
  FernCharacterDef,
  FernCommentCard,
  FernEditorialCard,
  FernEpisodeManifest,
  FernEvidenceCard,
  FernExpression,
  FernFraming,
  FernMood,
  FernSetKind,
  FernSfxTrigger,
  FernStakesHudSlot,
  FernStoryFormat,
  FernStoryInsert,
  FernTelemetryPin,
  FernVisualType,
  MediaPlayerDataSpec,
  PolaroidDataSpec,
  ShotScale,
  VisualMode,
  VisualStylePreset,
  WorldStyleBible,
} from "../fern/types";

export type PublishKit = {
  ytTitle: string;
  igCaption: string;
  hashtags: string[];
  pinnedComment: string;
  coverHeadline: string;
};

export type BeatSpec = {
  id: string;
  narration: string;
  speakerCastId: string;
  voice?: string;
  set: FernSetKind;
  mood: FernMood;
  cameraPreset: FernCameraPreset;
  visualType?: FernVisualType;
  expression?: FernExpression;
  framing?: FernFraming;
  editorialCard?: FernEditorialCard | null;
  stakesHud?: FernStakesHudSlot[] | null;
  commentCard?: FernCommentCard | null;
  sfxTrigger?: FernSfxTrigger;
  roomTone?: "subway_hum" | "rain_night" | "office_ac" | "void_pulse";
  pauseAfterMs?: number;
  hudLeft?: string;
  hudRight?: string;
  highlightWords?: string[];
  actors: FernActorPlacement[];
  telemetryPin?: FernTelemetryPin | null;
  evidenceCard?: FernEvidenceCard | null;
  storyInsert?: FernStoryInsert | null;
  screenData?: {
    title: string;
    value: string;
    sub: string;
    accent?: string;
  } | null;
  cliffhangerPoll?: {
    prompt: string;
    optionA: string;
    optionB: string;
  } | null;
  visualMode?: VisualMode;
  shotGroupId?: string;
  worldBackdrop?: string;
  sceneDirective?: string;
  scenePrompt?: string;
  sceneAssetUrl?: string;
  presentCastIds?: string[];
  castMutations?: CastMutation[];
  cameraMotion?: CameraMotion;
  moodGrade?: string;
  hudHeader?: string;
  hudMutations?: Record<string, string | number>;
  hudUpdates?: Record<string, string | number>;
  overlayData?: BeatOverlayData;
  shotScale?: ShotScale;
  labelTape?: string;
  clipVideoUrl?: string;
  chartData?: ChartDataSpec | null;
  documentData?: DocumentDataSpec | null;
  mediaPlayerData?: MediaPlayerDataSpec | null;
  polaroidData?: PolaroidDataSpec | null;
  sceneProviderBadge?: string;
  scenePromptUsed?: string;
  sceneError?: string;
  sceneImageHash?: string;
};

export type EndingMode = "cliffhanger" | "twist" | "finale";

export type PitchDirectionCard = {
  id: "escalate" | "twist" | "callback" | "finale";
  label: string;
  endingMode: EndingMode;
  headline: string;
  pitch: string;
  whyItWorks: string;
};

export type HookCandidate = {
  angle: string;
  hookLine: string;
  visualOpening: string;
  whyItHooks: string;
  recommended?: boolean;
};

export type ModelProvenance = {
  pass1Model?: string;
  pass2Model?: string;
  pass1Raw?: string;
  pass2Raw?: string;
  pass1Fallback?: string;
  pass2Fallback?: string;
  voiceEngine?: string;
  voiceEngineRaw?: string;
  masterLufs?: number;
  whisperModel?: string;
  visionModel?: string;
};

export type ActiveDraft = {
  episodeId: string;
  episodeNumber: number;
  title: string;
  endingMode?: EndingMode;
  version?: number;
  editedBy?: string;
  updatedAt?: string;
  logline: string;
  recapLine?: string;
  prevClimaxStillUrl?: string;
  hookHeadline?: string;
  coverHeadline?: string;
  coldOpenEndFrame?: number;
  coverImageFile?: string;
  climaxStillFile?: string;
  lastExportMp4?: string;
  lastMp4Url?: string;
  lastRenderSig?: string;
  worldStyleBible?: WorldStyleBible;
  publishKit?: PublishKit;
  locationStateChanges?: Record<string, Record<string, boolean>>;
  hooks: HookCandidate[];
  hookVariants?: Record<string, string>;
  newCharactersSuggested?: FernCharacterDef[];
  newLoreFacts?: string[];
  newThreads?: string[];
  resolvedThreads?: string[];
  criticNotes?: {
    score?: number;
    strengths?: string[];
    fixesApplied?: string[];
    provider?: string;
  } | null;
  modelProvenance?: ModelProvenance | null;
  beats: BeatSpec[];
  manifest: FernEpisodeManifest;
};

export type EpisodeRecord = {
  id: string;
  episodeNumber: number;
  title: string;
  createdAt: string;
  status: string;
  endingMode?: EndingMode;
  postedAt?: string;
  platformUrl?: string;
  coverImageFile?: string;
  climaxStillFile?: string;
  publishKit?: PublishKit;
  recapLine?: string;
  hookHeadline?: string;
  coverHeadline?: string;
  logline?: string;
  summary: string;
  beats: BeatSpec[];
  audioMixFile?: string;
  lastExportMp4?: string;
  lastRenderSig?: string;
  qaReport?: {
    passed?: boolean;
    durationSec?: number;
    sizeMB?: number;
    ebur128?: { integrated_lufs?: number; true_peak_dbfs?: number };
    failures?: string[];
  } | null;
  manifest?: FernEpisodeManifest;
};

export type ProjectStatus = "in_progress" | "not_posted" | "posted";

export type VaultSeries = {
  id: string;
  title: string;
  premise: string;
  genreTone: string;
  targetDurationSec: number;
  plannedParts?: number | null;
  storyStatus?: "ongoing" | "completed";
  projectStatus?: ProjectStatus;
  storyFormat?: FernStoryFormat;
  visualStyle?: VisualStylePreset;
  customFormatNote?: string;
  defaultSet: FernSetKind | string;
  defaultMood: FernMood | string;
  viewerTopComment: string;
  loreFacts: string[];
  unresolvedThreads: string[];
  locationsSeen: string[];
  locationStates?: Record<string, Record<string, boolean>>;
  pronunciationMap?: Record<string, string>;
  cast: Record<string, FernCharacterDef>;
  episodes: EpisodeRecord[];
  activeDraft: ActiveDraft;
  hudWidgets?: Array<{ key: string; label: string; currentValue: string | number }>;
  runningGags?: Array<{ entity: string; lastState: string }>;
  characterVisualState?: Record<string, string[]>;
  lastWinnerChoice?: { label: string; voteContext?: string } | null;
  styleProfile?: Record<string, unknown>;
  worldStyleBible?: WorldStyleBible;
};

export type VaultAccount = {
  id: string;
  handle: string;
  platform: "YT" | "IG";
  displayName: string;
  niche: string;
  defaultVoice: string;
  createdAt: string;
  series: VaultSeries[];
};

export type VaultState = {
  schemaVersion: number;
  vaultRevision?: number;
  updatedAt: string;
  undoDepth?: number;
  redoDepth?: number;
  persistence?: "disk" | "upstash" | "ephemeral" | string;
  mode?: "full" | "serverless" | string;
  accounts: VaultAccount[];
};

export type BackupEntry = {
  filename: string;
  sizeBytes: number;
  modifiedAt: string;
};

export type RenderJobStatus = {
  jobId: string;
  accountId: string;
  seriesId: string;
  episodeId?: string;
  mode: "stills" | "hook_6s" | "full_mp4" | "ab_hook_pack" | "publish_bundle";
  title: string;
  status: "queued" | "running" | "done" | "error" | "cancelled";
  progressPct?: number;
  progressText: string;
  createdAt: string;
  finishedAt?: string | null;
  mp4Url?: string;
  mp4Path?: string;
  coverImageUrl?: string;
  climaxStillUrl?: string;
  contactSheetUrl?: string;
  stillUrls?: string[];
  variantUrls?: Array<{ label: string; hookLine: string; mp4Url: string; qaPassed: boolean; durationSec: number }>;
  qaReport?: EpisodeRecord["qaReport"];
  error?: string;
};

export type BackgroundTaskItem = {
  jobId: string;
  kind: "writer" | "audio" | "recover" | "render";
  accountId: string;
  seriesId: string;
  episodeId?: string;
  title: string;
  status: "queued" | "running" | "done" | "error" | "cancelled";
  stage: string;
  progressPct: number;
  progressText: string;
  modelsUsed: Record<string, string>;
  createdAt: string;
  finishedAt?: string | null;
  inlineAudioDataUrl?: string;
  vault?: VaultState;
  result?: Record<string, unknown> | null;
  error?: string;
};

export type ActorModeOption = FernActorMode;
