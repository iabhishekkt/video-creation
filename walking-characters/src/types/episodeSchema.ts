/**
 * EPISODE SCHEMA: Single-Source-of-Truth Beat Specification
 * Ensures voiceover, Top HUD, visual scenes, and SFX cues are strictly bound together.
 */

export type EnvironmentPreset =
  | 'bedroom_neon'
  | 'hallway_door'
  | 'street_night'
  | 'office'
  | 'studio_spotlight';

export type CharacterExpression =
  | 'neutral'
  | 'shock'
  | 'worried'
  | 'worried_sweat'
  | 'crying'
  | 'smug'
  | 'angry';

export type CharacterProp =
  | 'none'
  | 'holding_phone'
  | 'eviction_notice';

export type SfxCueId =
  | 'pop'
  | 'button_pop'
  | 'notification_chime'
  | 'counter_ticks'
  | 'door_knock'
  | 'stamp_slam'
  | 'cash_thud'
  | 'tension_heartbeat'
  | 'whoosh';

export type VisualSceneSpec =
  | {
      type: 'character_stage';
      characterId: 'alex_cap' | 'sam_spiky' | string;
      environment: EnvironmentPreset;
      environmentProps?: {
        clockTime?: string; // e.g. "09:00", "11:45 PM"
        lampOn?: boolean;
        roomNumber?: string; // e.g. "402"
      };
      expression: CharacterExpression;
      prop?: CharacterProp;
      floatingDeltaText?: string; // e.g. "+€1", "+€2"
      characterBadge?: { title: string; subtitle?: string };
    }
  | {
      type: 'device_lockscreen';
      timeText: string; // e.g. "09:00"
      appTitle: string;
      notificationHeader: string;
      notificationBody: string;
      accentColor: string;
      iconSymbol?: string;
    }
  | {
      type: 'infographic_counter';
      theme: 'cream_paper' | 'dark_slate';
      topKicker: string;
      headlineLabel: string;
      giantValue: string;
      blockCount: number; // Renders responsive grid (1 to 256)
      stampText?: string;
    }
  | {
      type: 'math_comparison_cards';
      theme: 'cream_paper' | 'dark_slate';
      headerText: string;
      cardA: {
        badge: string;
        badgeColor: string;
        line1: string;
        line2?: string;
        outcomeText: string;
        outcomeColor: string;
        isPenalty?: boolean;
      };
      cardB: {
        badge: string;
        badgeColor: string;
        line1: string;
        line2?: string;
        outcomeText: string;
        outcomeColor: string;
        isCompounding?: boolean;
      };
    }
  | {
      type: 'binary_poll_ending';
      questionHeader: string;
      optionA: {
        label: string;
        title: string;
        subtitle: string;
        color: string;
      };
      optionB: {
        label: string;
        title: string;
        subtitle: string;
        color: string;
      };
      ctaText?: string;
    };

export interface FloatingBadgeItem {
  text: string;
  icon?: 'car' | 'job' | 'warning';
  color?: string;
  triggerFrame: number;
  position?: 'left' | 'right';
}

export interface EpisodeBeat {
  id: string;
  startSec: number;
  endSec: number;
  narrationText: string;

  /** Top HUD state strictly synchronized to this beat */
  hudState?: {
    visible: boolean;
    col1: { label: string; value: string; highlight?: boolean };
    col2: { label: string; value: string; highlight?: boolean };
    col3?: { label: string; value: string; highlight?: boolean };
    popBadge?: { text: string; color?: string };
  };

  /** Floating noun callout badges popping during long character beats */
  floatingBadges?: FloatingBadgeItem[];

  /** Discriminated union of visual templates */
  visualScene: VisualSceneSpec;

  /** Declarative SFX triggers relative to beat start (0.0 = start of beat) */
  sfxCues: Array<{
    sfxId: SfxCueId;
    offsetSec: number;
    volume?: number;
  }>;
}

export interface EpisodeSpec {
  id: string;
  title: string;
  audioFile: string; // Relative to public/
  fps: number;
  width: number; // 1080
  height: number; // 1920
  totalDurationSec: number;
  beats: EpisodeBeat[];
}
