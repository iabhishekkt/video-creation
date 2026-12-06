export type BackdropKind =
  | "bedroom"
  | "doorway"
  | "kitchen"
  | "bathroom"
  | "street"
  | "park"
  | "store"
  | "office"
  | "subway"
  | "void_glow";

export type MoodTone = "dark_moody" | "warm_morning" | "day_bright" | "tense_crimson" | "cream_editorial";

export type CharExpr =
  | "neutral"
  | "shock"
  | "worried"
  | "crying"
  | "smile"
  | "smirk"
  | "suspicious"
  | "exhausted"
  | "angry"
  | "happy_closed";

export type HairStyle = "cap" | "spiky" | "bun" | "neat" | "beanie" | "hood_up" | "messy" | "bald";

export type HeldProp =
  | "none"
  | "phone"
  | "phone_glow"
  | "coffee_pair"
  | "cash"
  | "pizza"
  | "bag"
  | "toothbrush"
  | "dumbbell"
  | "ringbox"
  | "controller"
  | "soap";

export type PropArtKind =
  | "phone_alert"
  | "cash_stack"
  | "coffee_pair"
  | "pizza_slice"
  | "controller"
  | "cracked_soap"
  | "washing_machine"
  | "mirror"
  | "fridge"
  | "sticky_note"
  | "car_sedan"
  | "key_fob"
  | "envelope"
  | "alarm_clock"
  | "bank_vault"
  | "credit_card"
  | "ring_box"
  | "dumbbell"
  | "toothbrush"
  | "dog_cute"
  | "puddle";

export type CharacterDef = {
  id: string;
  name: string;
  skinTone?: string;
  hoodColor: string;
  hairColor?: string;
  hair: HairStyle;
  glasses?: "none" | "rect" | "round" | "shades";
  headset?: boolean;
  blush?: boolean;
  voice?: string;
  spriteIdle?: string;
  spriteDread?: string;
};

export type ActorPlacement = {
  castId: string;
  x?: number; // % from center (-35..35), default 0
  y?: number; // % vertical offset (-15..25), default 0
  scale?: number; // default 1.0
  expr: CharExpr;
  prop?: HeldProp;
  facing?: "front" | "left" | "right" | "back_shoulder";
  tears?: boolean;
  sweat?: boolean;
  sparkles?: boolean;
  stinkLines?: boolean;
  speaking?: boolean;
  spriteSrc?: string; // Optional path under public/ e.g. "art_v3/char_protagonist_panic.png"
};

export type HudPillItem = {
  label: string;
  value: string;
  accent?: string;
};

export type ShotTemplate =
  | "scene_character"
  | "forensic_replay"
  | "evidence_board"
  | "cream_stat"
  | "phone_ui"
  | "email_card"
  | "comment_card"
  | "math_fork"
  | "split_compare"
  | "climax_fork";

export type PhoneMode = "notification" | "imessage" | "transfer" | "lockscreen";

export type TransitionKind = "cut" | "slide_left" | "slide_up" | "wipe" | "flash";

export type StoryShot = {
  id: string;
  startFrame: number;
  endFrame: number;
  beatId: string;
  template: ShotTemplate;
  voice?: string;
  transition?: TransitionKind;
  sfxTrigger?:
    | "none"
    | "phone_buzz"
    | "pop"
    | "stamp"
    | "whoosh"
    | "knock"
    | "cash_ding"
    | "sting"
    | "replay_scratch"
    | "camera_flash"
    | "heartbeat";
  hudPills?: HudPillItem[];
  captionTheme?: "dark_bg" | "light_bg";
  cameraZoom?: [number, number]; // e.g. [1.0, 1.06]
  cameraPanX?: [number, number]; // px
  imagePrompt?: string;

  // For template === "scene_character" | "climax_fork"
  backdrop?: BackdropKind;
  backdropImage?: string; // Optional path under public/ e.g. "art_v3/bg_bedroom_night.jpg"
  backdropVideo?: string; // Optional muted MP4/MOV B-roll under public/ e.g. "art_v3/kling_hook.mp4"
  mood?: MoodTone;
  actors?: ActorPlacement[];
  topTitle?: { eyebrow?: string; headline: string };
  zoomBubble?: {
    prop: PropArtKind;
    badge?: string;
    label?: string;
    appearFrame?: number;
  };
  speechBubble?: {
    text: string;
    tailSide?: "bottom" | "left" | "right";
    appearFrame?: number;
  };
  cornerTag?: {
    tag: string;
    text: string;
    accent?: string;
    appearFrame?: number;
  };
  ghostOverlay?: {
    appName: string;
    mainText: string;
    subText: string;
    accent?: string;
    appearFrame?: number;
  };

  // For template === "cream_stat"
  creamStat?: {
    eyebrow: string;
    subtitle?: string;
    heroValue: string;
    heroColor?: string;
    progressCount?: number;
    progressMax?: number;
    badgePill?: { text: string; color: string };
    subValue?: string;
  };

  // For template === "phone_ui"
  phoneUi?: {
    mode: PhoneMode;
    appName: string;
    contactName?: string;
    contactSub?: string;
    balance?: string;
    primaryText: string;
    secondaryText?: string;
    messages?: Array<{
      sender: "them" | "me";
      text: string;
      delayFrames?: number;
      typingFrames?: number;
      reaction?: string;
    }>;
    ctaLabel?: string;
    accent?: string;
    tapFrame?: number;
  };

  // For template === "email_card"
  emailCard?: {
    eyebrow: string;
    inboxTag?: string;
    from: string;
    subject: string;
    body: string;
    stampText: string;
    stampColor?: string;
    stampFrame?: number;
  };

  // For template === "comment_card"
  commentCard?: {
    username: string;
    commentText: string;
    likes: string;
    metaTag?: string;
  };

  // For template === "math_fork"
  mathFork?: {
    eyebrow: string;
    optionA: { tag: string; color: string; lines: string[] };
    optionB: { tag: string; color: string; lines: string[] };
  };

  // For template === "split_compare"
  splitCompare?: {
    topPrompt: string;
    left: { title: string; subtitle?: string; bg: string; accent: string; actor: ActorPlacement };
    right: { title: string; subtitle?: string; bg: string; accent: string; actor: ActorPlacement };
  };

  // For template === "forensic_replay"
  forensicReplay?: {
    speedTag?: string;
    timerTag?: string;
    leftPin?: { label: string; xPct: number; yPct: number; color?: string };
    rightPin?: { label: string; xPct: number; yPct: number; color?: string };
  };

  // For template === "evidence_board"
  evidenceBoard?: {
    eyebrow: string;
    headerRight?: string;
    rowA: { tag: string; quote: string; proof: string; accent: string };
    rowB: { tag: string; quote: string; proof: string; accent: string };
    stampText: string;
    stampColor?: string;
    stampFrame?: number;
  };

  // For template === "climax_fork"
  climaxFork?: {
    eyebrow: string;
    shareHook?: string;
    leftChoice: { label: string; bg: string; textColor: string };
    rightChoice: { label: string; bg: string; textColor: string };
    appearFrame?: number;
  };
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

export type ViralEpisodeManifest = {
  episodeId: string;
  title: string;
  topic: string;
  seriesLabel?: string;
  scoreStyle?: "story_pulse" | "thriller_mallets" | "quirky_marimba";
  fps: number;
  width: number;
  height: number;
  totalDurationSec: number;
  totalFrames: number;
  audioMixFile: string;
  cast: Record<string, CharacterDef>;
  shots: StoryShot[];
  words: WordTiming[];
  captionPages: CaptionPage[];
};
