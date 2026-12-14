// Shared TypeScript contract for Fern 3D Documentary Series & Showrunner Dashboard

export type FernSetKind =
  | "subway_corridor"
  | "isometric_cutaway"
  | "office_control"
  | "alley_street"
  | "interrogation_dossier"
  | "city_block_map"
  | "apartment_night"
  | "car_interior_rain"
  | "evidence_room"
  | "rooftop_night"
  | "parking_garage";

export type FernMood = "cold_cyan" | "crimson_alert" | "amber_street" | "noir_void";

export type FernCameraPreset =
  | "dolly_push"
  | "isometric_orbit"
  | "over_shoulder"
  | "low_hero"
  | "pan_sweep"
  | "top_down_scan";

export type FernHeadgear = "none" | "cap" | "beanie" | "hood" | "helmet";
export type FernAccessory =
  | "none"
  | "briefcase"
  | "flashlight"
  | "phone_glow"
  | "badge"
  | "folder"
  | "cash_stack"
  | "keycard";
export type FernActorMode = "walk" | "stand" | "turn_head" | "sit_desk" | "inspect" | "pace";
export type FernPoseGesture =
  | "relaxed"
  | "arms_crossed"
  | "hand_on_chin"
  | "pointing"
  | "hands_raised_shock"
  | "desk_lean";
export type FernFaceStyle = "minimal_eyes" | "visor_noir" | "clay_classic";
export type FernHairStyle = "none" | "slick_back" | "bob_cut" | "messy_crop" | "ponytail" | "buzz";
export type FernEyewear = "none" | "wire_glasses" | "noir_shades" | "tech_visor";
export type FernOutfitStyle = "trench_coat" | "hoodie" | "blazer_tie" | "utility_vest" | "puffer_jacket";
export type FernRigModel = "auto" | "quaternius_glb" | "stylized_clay";

export type FernVisualType =
  | "scene_2d"
  | "editorial_card"
  | "phone_pov"
  | "tactical_map"
  | "evidence_board"
  | "cctv_freeze"
  | "comment_spotlight";

export type FernExpression =
  | "neutral"
  | "suspicious"
  | "shocked"
  | "angry"
  | "smirk"
  | "panicked"
  | "focused"
  | "guilty"
  | "deadpan"
  | "determined";

export type FernFraming = "closeup" | "medium" | "over_shoulder" | "two_shot";
export type FernStoryFormat = "pov_thriller" | "mystery_case" | "comment_challenge" | "tactical_scenario";
export type AnchorSlotName = "Primary" | "Doorway" | "Desk" | "Confrontation";

export type FernSfxTrigger =
  | "none"
  | "shutter"
  | "sub_drop"
  | "radar_ping"
  | "alert_chime"
  | "paper_flip"
  | "footstep"
  | "imessage_pop"
  | "stamp_thud"
  | "whoosh_cut"
  | "cctv_static";

export type FernStoryInsertKind =
  | "none"
  | "sms_thread"
  | "cctv_feed"
  | "dossier_zoom"
  | "corkboard_link"
  | "xray_map_pin";

export type FernStoryInsertMessage = {
  sender: string;
  text: string;
  time?: string;
  incoming?: boolean;
};

export type FernStoryInsert = {
  kind: FernStoryInsertKind;
  title?: string;
  subtitle?: string;
  sender?: string;
  messages?: FernStoryInsertMessage[];
  stamp?: string;
  highlightText?: string;
  fromCastId?: string;
  toCastId?: string;
  clueLabel?: string;
  phoneMode?: "imessage" | "app_alert";
  alertApp?: string;
  balanceFrom?: string;
  balanceTo?: string;
  badgeText?: string;
};

export type FernEditorialCard = {
  headline: string;
  highlightSpan?: string;
  counterFrom?: string;
  counterTo?: string;
  stampText?: string;
  stampColor?: string;
  eyebrow?: string;
};

export type FernStakesHudSlot = {
  label: string;
  value: string;
  accent?: string;
};

export type FernCommentCard = {
  username: string;
  likes: string;
  text: string;
  avatarBg?: string;
};

export type WorldStyleBible = {
  artDirection: string;
  environmentArchetype?: string;
  colorPalette?: string;
  negativeRules?: string[];
  palette?: string[];
  mouldToStory?: boolean;
};

export type FernCharacterDef = {
  id: string;
  name: string;
  role?: string;
  coatColor: string;
  trouserColor: string;
  skinTone: string;
  accentColor?: string;
  heightScale?: number;
  headgear?: FernHeadgear;
  accessory?: FernAccessory;
  faceStyle?: FernFaceStyle;
  hairStyle?: FernHairStyle;
  eyewear?: FernEyewear;
  outfitStyle?: FernOutfitStyle;
  rigModel?: FernRigModel;
  mugshotUrl?: string;
  voice?: string;
  // Story-Moulded Iconography & Approval Workflow
  archetype?: "modern" | "historical_or_mythic" | "scifi" | "stylized" | string;
  physicalTraits?: string;
  signatureAttire?: string;
  iconicMarkers?: string[];
  customPrompt?: string;
  customPromptNotes?: string;
  lockedReference?: boolean;
  approvalStatus?: "pending" | "approved";
  baseAppearance?: string;
  referenceImageUrl?: string;
  activeVisualTraits?: string[];
};

export type VisualMode =
  | "ai_scene"
  | "generated_scene"
  | "phone_ui"
  | "kinetic_stamp"
  | "choice_split"
  | "legacy_2d"
  | "3d_stage";

export type CameraMotion =
  | "slow_push"
  | "crash_zoom"
  | "pan_left"
  | "pan_right"
  | "handheld_shake"
  | "static"
  | "static_cut";

export type CastMutation = {
  castId: string;
  addTraits?: string[];
  removeTraits?: string[];
};

export type BeatOverlayData = {
  topPill?: string;
  headline?: string;
  subline?: string;
  phoneMessages?: Array<{ sender: string; text: string; incoming: boolean; time?: string }>;
  voteChoices?: [string, string];
};

export type FernActorPlacement = {
  castId: string;
  startPos: [number, number, number];
  endPos?: [number, number, number];
  facingDeg?: number;
  mode: FernActorMode;
  poseGesture?: FernPoseGesture;
  accessoryOverride?: FernAccessory;
  anchorSlot?: AnchorSlotName;
  lookAt?: "camera" | string;
  expression?: FernExpression;
};

export type FernTelemetryPin = {
  targetType: "actor" | "world";
  castId?: string;
  worldPos?: [number, number, number];
  label: string;
  subLabel?: string;
  appearFrameOffset?: number;
};

export type FernEvidenceCard = {
  eyebrow: string;
  headline: string;
  highlightSpan: string;
  stampText?: string;
  stampColor?: string;
};

export type FernShotSpec = {
  id: string;
  beatId: string;
  startFrame: number;
  endFrame: number;
  set: FernSetKind;
  mood: FernMood;
  cameraPreset: FernCameraPreset;
  visualType?: FernVisualType;
  expression?: FernExpression;
  framing?: FernFraming;
  editorialCard?: FernEditorialCard | null;
  stakesHud?: FernStakesHudSlot[] | null;
  commentCard?: FernCommentCard | null;
  speakerCastId?: string;
  voice?: string;
  sfxTrigger?: FernSfxTrigger;
  roomTone?: "subway_hum" | "rain_night" | "office_ac" | "void_pulse";
  hudLeft?: string;
  hudRight?: string;
  actors: FernActorPlacement[];
  telemetryPin?: FernTelemetryPin | null;
  evidenceCard?: FernEvidenceCard | null;
  storyInsert?: FernStoryInsert | null;
  locationStates?: Record<string, boolean>;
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
  // Script-driven Dynamic Stage fields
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
};

export type WordTiming = {
  text: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  beatId: string;
  isHighlight?: boolean;
};

export type CaptionPage = {
  pageIndex: number;
  startFrame: number;
  endFrame: number;
  words: WordTiming[];
};

export type FernEpisodeManifest = {
  episodeId: string;
  accountId?: string;
  seriesId?: string;
  title: string;
  episodeNumber?: number;
  endingMode?: "cliffhanger" | "twist" | "finale";
  recapLine?: string;
  prevClimaxStillUrl?: string;
  hookHeadline?: string;
  coverHeadline?: string;
  coldOpenEndFrame?: number;
  fps: number;
  totalDurationSec: number;
  totalFrames: number;
  audioMixFile: string;
  audioMixSig?: string;
  waveformPeaks?: number[];
  renderQuality?: "draft" | "cinema";
  lastRenderSig?: string;
  worldStyleBible?: WorldStyleBible;
  locationStates?: Record<string, Record<string, boolean>>;
  cast: Record<string, FernCharacterDef>;
  shots: FernShotSpec[];
  words: WordTiming[];
  captionPages: CaptionPage[];
};

export const SERIES_SETS: Array<{ value: FernSetKind; label: string; short: string }> = [
  { value: "subway_corridor", label: "Subway Corridor", short: "Subway" },
  { value: "isometric_cutaway", label: "Isometric Cutaway", short: "Iso Cut" },
  { value: "office_control", label: "Office Control", short: "Office" },
  { value: "alley_street", label: "Rainy Alley Street", short: "Alley" },
  { value: "interrogation_dossier", label: "Interrogation Dossier", short: "Dossier" },
  { value: "city_block_map", label: "City Block Map", short: "City Map" },
  { value: "apartment_night", label: "Apartment Night", short: "Apartment" },
  { value: "car_interior_rain", label: "Car Interior (Rain)", short: "Car Night" },
  { value: "evidence_room", label: "Evidence Corkboard Room", short: "Evid. Room" },
  { value: "rooftop_night", label: "Rooftop Overlook", short: "Rooftop" },
  { value: "parking_garage", label: "Parking Garage", short: "Garage" },
];

export const RIG_MODEL_OPTIONS: Array<{ value: FernRigModel; label: string }> = [
  { value: "auto", label: "Auto (Quaternius GLB -> Clay)" },
  { value: "quaternius_glb", label: "Quaternius Rigged GLB" },
  { value: "stylized_clay", label: "Stylized Clay" },
];

export const MOOD_SWATCHES: Array<{ value: FernMood; label: string; color: string }> = [
  { value: "cold_cyan", label: "Cyan", color: "#38bdf8" },
  { value: "crimson_alert", label: "Crimson", color: "#ef4444" },
  { value: "amber_street", label: "Amber", color: "#f59e0b" },
  { value: "noir_void", label: "Noir", color: "#94a3b8" },
];

export const CAMERA_PRESETS: Array<{ value: FernCameraPreset; label: string }> = [
  { value: "dolly_push", label: "Dolly Push" },
  { value: "isometric_orbit", label: "Iso Orbit" },
  { value: "over_shoulder", label: "Over Shoulder" },
  { value: "low_hero", label: "Low Hero" },
  { value: "pan_sweep", label: "Pan Sweep" },
  { value: "top_down_scan", label: "Top Scan" },
];

export const ACTOR_MODE_OPTIONS: FernActorMode[] = ["walk", "stand", "turn_head", "sit_desk", "inspect", "pace"];
export const POSE_GESTURE_OPTIONS: Array<{ value: FernPoseGesture; label: string }> = [
  { value: "relaxed", label: "Relaxed" },
  { value: "arms_crossed", label: "Arms Crossed" },
  { value: "hand_on_chin", label: "Hand on Chin" },
  { value: "pointing", label: "Pointing" },
  { value: "hands_raised_shock", label: "Hands Raised" },
  { value: "desk_lean", label: "Desk Lean" },
];
export const ACCESSORY_OPTIONS: FernAccessory[] = [
  "none",
  "briefcase",
  "flashlight",
  "phone_glow",
  "badge",
  "folder",
  "cash_stack",
  "keycard",
];
export const VOICE_OPTIONS: string[] = ["andrew", "christopher", "ava", "brian", "gemini_charon", "gemini_aoede", "gemini_orus"];
export const FACE_STYLE_OPTIONS: FernFaceStyle[] = ["minimal_eyes", "visor_noir", "clay_classic"];
export const HAIR_STYLE_OPTIONS: FernHairStyle[] = ["none", "slick_back", "bob_cut", "messy_crop", "ponytail", "buzz"];
export const EYEWEAR_OPTIONS: FernEyewear[] = ["none", "wire_glasses", "noir_shades", "tech_visor"];
export const OUTFIT_STYLE_OPTIONS: FernOutfitStyle[] = ["trench_coat", "hoodie", "blazer_tie", "utility_vest", "puffer_jacket"];
export const VISUAL_TYPE_OPTIONS: Array<{ value: FernVisualType; label: string; short: string }> = [
  { value: "scene_2d", label: "Scene 2D Noir", short: "Scene 2D" },
  { value: "editorial_card", label: "Editorial Cream Card", short: "Cream Card" },
  { value: "phone_pov", label: "Phone POV / Texts", short: "Phone POV" },
  { value: "tactical_map", label: "Tactical Blueprint Map", short: "Map" },
  { value: "evidence_board", label: "Red-String Evidence Board", short: "Board" },
  { value: "cctv_freeze", label: "CCTV Security Freeze", short: "CCTV" },
  { value: "comment_spotlight", label: "Viewer Comment Card", short: "Comment" },
];
export const EXPRESSION_OPTIONS: FernExpression[] = [
  "neutral",
  "suspicious",
  "shocked",
  "angry",
  "smirk",
  "panicked",
  "focused",
  "guilty",
  "deadpan",
  "determined",
];
export const FRAMING_OPTIONS: Array<{ value: FernFraming; label: string }> = [
  { value: "closeup", label: "Close-Up" },
  { value: "medium", label: "Medium" },
  { value: "over_shoulder", label: "Over Shoulder" },
  { value: "two_shot", label: "Two-Shot" },
];
export const STORY_FORMAT_OPTIONS: Array<{ value: FernStoryFormat; label: string; desc: string }> = [
  { value: "mystery_case", label: "Mystery Case", desc: "Serialized noir investigation with maps, texts & betrayal twists" },
  { value: "pov_thriller", label: "POV Thriller", desc: "Second-person ('You') high-concept paradox & escalating stakes" },
  { value: "comment_challenge", label: "Comment Challenge", desc: "Multi-part saga driven directly by Top Viewer Comments" },
  { value: "tactical_scenario", label: "Tactical Scenario", desc: "High-stakes countdown dilemma ($100M, one rule, ticking HUD)" },
];
export const INSERT_KIND_OPTIONS: Array<{ value: FernStoryInsertKind; label: string }> = [
  { value: "none", label: "None" },
  { value: "sms_thread", label: "iMessage / SMS Proof" },
  { value: "cctv_feed", label: "CCTV / Bodycam" },
  { value: "dossier_zoom", label: "Dossier Zoom" },
  { value: "corkboard_link", label: "Red-String Board" },
  { value: "xray_map_pin", label: "X-Ray Route Pin" },
];
