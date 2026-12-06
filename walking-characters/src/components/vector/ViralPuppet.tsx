import React, { useMemo } from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from 'remotion';

// ============================================================================
// 1. STRICT TYPE DEFINITIONS
// ============================================================================

export type PuppetPreset = 'alex' | 'sam' | 'mia' | 'everyman';

export type PuppetEmotion =
  | 'neutral'
  | 'smug_grin'
  | 'wide_shock'
  | 'crying_distress'
  | 'angry_glare'
  | 'panic_sweat'
  | 'relieved_smile'
  | 'guilty_look'
  | 'calculating'
  | 'defeated'
  | 'manic_joy'
  | 'skeptical'
  | 'sobbing_collapse'
  | 'desperate_plea'
  | 'numb_hollow'
  | 'betrayed_rage';

export type PuppetViseme =
  | 'idle'
  | 'open_ah'
  | 'wide_ee'
  | 'round_oh'
  | 'teeth_grit'
  | 'tremble_frown';

export type PuppetAction =
  | 'idle'
  | 'holding_phone'
  | 'tapping_screen'
  | 'head_in_hands'
  | 'pointing_accusingly'
  | 'shivering';

export interface LookTarget {
  /** Horizontal normalized gaze (-1.0 left to 1.0 right) */
  x: number;
  /** Vertical normalized gaze (-1.0 up to 1.0 down) */
  y: number;
}

export interface ViralPuppetProps {
  preset: PuppetPreset;
  emotion: PuppetEmotion;
  viseme: PuppetViseme;
  lookTarget: LookTarget;
  action: PuppetAction;
  /** Normalized progress (0.0 to 1.0) for finger taps, recoil, and tear cycles */
  actionProgress: number;
  /** Optional scene lighting tint (e.g. '#ff1744' for alarm, '#ffd600' for jackpot) */
  sceneTint?: string;
  /** Intensity of the scene lighting tint (0.0 to 1.0) */
  tintIntensity?: number;
  /** Optional audio amplitude (0.0 to 1.0) from Whisper/stem envelope for micro-squash */
  speechEnergy?: number;
  /** Optional text shown on the held phone screen */
  phoneScreenAccent?: string;
  /** Scale multiplier for staging inside 1080x1920 composition */
  scale?: number;
  /** Horizontal flip for two-character dialogue staging */
  flipX?: boolean;
}

// ============================================================================
// 2. EMOTION KINEMATICS & EXPRESSION MATRIX (16 NUANCED STATES)
// ============================================================================

interface EmotionConfig {
  leftBrow: { y: number; rotate: number; curve: number };
  rightBrow: { y: number; rotate: number; curve: number };
  eyeScaleY: number;
  eyeScaleX: number;
  pupilScale: number;
  upperLidDrop: number;
  lowerLidArc: number;
  headSquashX: number;
  headStretchY: number;
  headTiltDeg: number;
  headPitchY: number;
  tearRate: number; // 0 = none, 1 = watery, 2 = active drops, 3 = torrential
  sweatBeads: number; // 0 to 3
  shadowDread: number; // 0 to 1 forehead gloom gradient
  blushAlpha: number;
  eyeRingHollow: boolean;
  jitterAmplitude: number;
  defaultMouth: 'neutral_line' | 'smirk' | 'gasp_o' | 'wail' | 'scowl' | 'soft_smile' | 'manic_grin' | 'flat_slack';
}

const EMOTION_MATRIX: Record<PuppetEmotion, EmotionConfig> = {
  neutral: {
    leftBrow: { y: 0, rotate: 0, curve: 0 },
    rightBrow: { y: 0, rotate: 0, curve: 0 },
    eyeScaleY: 1.0,
    eyeScaleX: 1.0,
    pupilScale: 1.0,
    upperLidDrop: 0.08,
    lowerLidArc: 0,
    headSquashX: 1.0,
    headStretchY: 1.0,
    headTiltDeg: 0,
    headPitchY: 0,
    tearRate: 0,
    sweatBeads: 0,
    shadowDread: 0,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'neutral_line',
  },
  smug_grin: {
    leftBrow: { y: -6, rotate: -8, curve: 6 },
    rightBrow: { y: 4, rotate: 12, curve: -4 },
    eyeScaleY: 0.78,
    eyeScaleX: 1.04,
    pupilScale: 0.95,
    upperLidDrop: 0.35,
    lowerLidArc: 0.2,
    headSquashX: 1.03,
    headStretchY: 0.97,
    headTiltDeg: -5,
    headPitchY: -4,
    tearRate: 0,
    sweatBeads: 0,
    shadowDread: 0.1,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'smirk',
  },
  wide_shock: {
    leftBrow: { y: -18, rotate: -10, curve: 10 },
    rightBrow: { y: -18, rotate: 10, curve: 10 },
    eyeScaleY: 1.32,
    eyeScaleX: 1.18,
    pupilScale: 0.48,
    upperLidDrop: 0,
    lowerLidArc: -0.15,
    headSquashX: 0.94,
    headStretchY: 1.08,
    headTiltDeg: 2,
    headPitchY: -6,
    tearRate: 0,
    sweatBeads: 2,
    shadowDread: 0.25,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'gasp_o',
  },
  crying_distress: {
    leftBrow: { y: -8, rotate: -22, curve: -8 },
    rightBrow: { y: -8, rotate: 22, curve: -8 },
    eyeScaleY: 0.85,
    eyeScaleX: 0.96,
    pupilScale: 1.15,
    upperLidDrop: 0.2,
    lowerLidArc: 0.65,
    headSquashX: 0.96,
    headStretchY: 1.04,
    headTiltDeg: -6,
    headPitchY: 8,
    tearRate: 2,
    sweatBeads: 0,
    shadowDread: 0.2,
    blushAlpha: 0.35,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'wail',
  },
  angry_glare: {
    leftBrow: { y: 10, rotate: 24, curve: -4 },
    rightBrow: { y: 10, rotate: -24, curve: -4 },
    eyeScaleY: 0.72,
    eyeScaleX: 1.06,
    pupilScale: 0.82,
    upperLidDrop: 0.45,
    lowerLidArc: 0.35,
    headSquashX: 1.04,
    headStretchY: 0.96,
    headTiltDeg: 0,
    headPitchY: 6,
    tearRate: 0,
    sweatBeads: 0,
    shadowDread: 0.45,
    blushAlpha: 0.15,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'scowl',
  },
  panic_sweat: {
    leftBrow: { y: -14, rotate: -18, curve: -6 },
    rightBrow: { y: -12, rotate: 16, curve: -6 },
    eyeScaleY: 1.24,
    eyeScaleX: 1.12,
    pupilScale: 0.58,
    upperLidDrop: 0,
    lowerLidArc: 0.25,
    headSquashX: 0.95,
    headStretchY: 1.06,
    headTiltDeg: 4,
    headPitchY: 2,
    tearRate: 0,
    sweatBeads: 3,
    shadowDread: 0.35,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'gasp_o',
  },
  relieved_smile: {
    leftBrow: { y: -4, rotate: -12, curve: 4 },
    rightBrow: { y: -4, rotate: 12, curve: 4 },
    eyeScaleY: 0.82,
    eyeScaleX: 1.02,
    pupilScale: 1.08,
    upperLidDrop: 0.28,
    lowerLidArc: 0.45,
    headSquashX: 1.02,
    headStretchY: 0.98,
    headTiltDeg: 4,
    headPitchY: 4,
    tearRate: 1,
    sweatBeads: 1,
    shadowDread: 0,
    blushAlpha: 0.4,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'soft_smile',
  },
  guilty_look: {
    leftBrow: { y: -5, rotate: -16, curve: -4 },
    rightBrow: { y: 2, rotate: 10, curve: -4 },
    eyeScaleY: 0.88,
    eyeScaleX: 0.95,
    pupilScale: 0.9,
    upperLidDrop: 0.32,
    lowerLidArc: 0.2,
    headSquashX: 1.03,
    headStretchY: 0.96,
    headTiltDeg: -8,
    headPitchY: 10,
    tearRate: 0,
    sweatBeads: 2,
    shadowDread: 0.3,
    blushAlpha: 0.2,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'flat_slack',
  },
  calculating: {
    leftBrow: { y: 6, rotate: 14, curve: 0 },
    rightBrow: { y: -8, rotate: 6, curve: 8 },
    eyeScaleY: 0.74,
    eyeScaleX: 1.05,
    pupilScale: 0.85,
    upperLidDrop: 0.42,
    lowerLidArc: 0.3,
    headSquashX: 1.0,
    headStretchY: 1.01,
    headTiltDeg: 5,
    headPitchY: 4,
    tearRate: 0,
    sweatBeads: 1,
    shadowDread: 0.38,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'smirk',
  },
  defeated: {
    leftBrow: { y: 4, rotate: -18, curve: -6 },
    rightBrow: { y: 4, rotate: 18, curve: -6 },
    eyeScaleY: 0.65,
    eyeScaleX: 0.96,
    pupilScale: 0.92,
    upperLidDrop: 0.58,
    lowerLidArc: 0.1,
    headSquashX: 1.05,
    headStretchY: 0.94,
    headTiltDeg: -7,
    headPitchY: 16,
    tearRate: 1,
    sweatBeads: 0,
    shadowDread: 0.6,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'flat_slack',
  },
  manic_joy: {
    leftBrow: { y: -16, rotate: 12, curve: 10 },
    rightBrow: { y: -16, rotate: -12, curve: 10 },
    eyeScaleY: 1.28,
    eyeScaleX: 1.15,
    pupilScale: 0.52,
    upperLidDrop: 0,
    lowerLidArc: 0.4,
    headSquashX: 0.94,
    headStretchY: 1.08,
    headTiltDeg: 7,
    headPitchY: -8,
    tearRate: 1,
    sweatBeads: 2,
    shadowDread: 0.18,
    blushAlpha: 0.45,
    eyeRingHollow: true,
    jitterAmplitude: 0,
    defaultMouth: 'manic_grin',
  },
  skeptical: {
    leftBrow: { y: 8, rotate: 16, curve: -2 },
    rightBrow: { y: -12, rotate: 10, curve: 10 },
    eyeScaleY: 0.84,
    eyeScaleX: 1.0,
    pupilScale: 0.95,
    upperLidDrop: 0.38,
    lowerLidArc: 0.22,
    headSquashX: 1.01,
    headStretchY: 0.99,
    headTiltDeg: -4,
    headPitchY: -2,
    tearRate: 0,
    sweatBeads: 0,
    shadowDread: 0.08,
    blushAlpha: 0,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'neutral_line',
  },
  sobbing_collapse: {
    leftBrow: { y: -6, rotate: -26, curve: -10 },
    rightBrow: { y: -6, rotate: 26, curve: -10 },
    eyeScaleY: 0.32,
    eyeScaleX: 1.08,
    pupilScale: 1.0,
    upperLidDrop: 0.85,
    lowerLidArc: 0.85,
    headSquashX: 1.06,
    headStretchY: 0.93,
    headTiltDeg: -10,
    headPitchY: 18,
    tearRate: 3,
    sweatBeads: 1,
    shadowDread: 0.45,
    blushAlpha: 0.5,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'wail',
  },
  desperate_plea: {
    leftBrow: { y: -14, rotate: -24, curve: -8 },
    rightBrow: { y: -14, rotate: 24, curve: -8 },
    eyeScaleY: 1.18,
    eyeScaleX: 1.08,
    pupilScale: 1.22,
    upperLidDrop: 0.05,
    lowerLidArc: 0.5,
    headSquashX: 0.95,
    headStretchY: 1.06,
    headTiltDeg: 6,
    headPitchY: -4,
    tearRate: 2,
    sweatBeads: 2,
    shadowDread: 0.22,
    blushAlpha: 0.3,
    eyeRingHollow: false,
    jitterAmplitude: 0,
    defaultMouth: 'wail',
  },
  numb_hollow: {
    leftBrow: { y: -4, rotate: -6, curve: 0 },
    rightBrow: { y: -4, rotate: 6, curve: 0 },
    eyeScaleY: 1.15,
    eyeScaleX: 1.05,
    pupilScale: 0.42,
    upperLidDrop: 0.12,
    lowerLidArc: 0,
    headSquashX: 0.98,
    headStretchY: 1.02,
    headTiltDeg: -3,
    headPitchY: 8,
    tearRate: 1,
    sweatBeads: 0,
    shadowDread: 0.82,
    blushAlpha: 0,
    eyeRingHollow: true,
    jitterAmplitude: 0,
    defaultMouth: 'flat_slack',
  },
  betrayed_rage: {
    leftBrow: { y: 14, rotate: 28, curve: -6 },
    rightBrow: { y: 14, rotate: -28, curve: -6 },
    eyeScaleY: 1.12,
    eyeScaleX: 1.08,
    pupilScale: 0.5,
    upperLidDrop: 0.25,
    lowerLidArc: 0.45,
    headSquashX: 0.94,
    headStretchY: 1.08,
    headTiltDeg: 3,
    headPitchY: 5,
    tearRate: 2,
    sweatBeads: 2,
    shadowDread: 0.65,
    blushAlpha: 0.25,
    eyeRingHollow: true,
    jitterAmplitude: 0,
    defaultMouth: 'scowl',
  },
};

// ============================================================================
// 3. CHARACTER PRESET DESIGN PALETTES
// ============================================================================

interface PresetPalette {
  skinBase: string;
  skinShadow: string;
  hairColor: string;
  hairHighlight: string;
  primaryTop: string;
  secondaryTop: string;
  irisColor: string;
  accessory: 'hoodie_earring' | 'backwards_cap' | 'ponytail_studs' | 'crewneck';
}

const PRESET_PALETTES: Record<PuppetPreset, PresetPalette> = {
  alex: {
    skinBase: '#F4C6A8',
    skinShadow: '#D59B78',
    hairColor: '#1E1B24',
    hairHighlight: '#3A3446',
    primaryTop: '#1E293B',
    secondaryTop: '#0F172A',
    irisColor: '#3B281E',
    accessory: 'hoodie_earring',
  },
  sam: {
    skinBase: '#E5B28D',
    skinShadow: '#C28A63',
    hairColor: '#2E2218',
    hairHighlight: '#4E3B2B',
    primaryTop: '#831843',
    secondaryTop: '#F59E0B',
    irisColor: '#254D32',
    accessory: 'backwards_cap',
  },
  mia: {
    skinBase: '#F9D4BC',
    skinShadow: '#DCA584',
    hairColor: '#4A1E28',
    hairHighlight: '#7A3544',
    primaryTop: '#0D9488',
    secondaryTop: '#0F766E',
    irisColor: '#5B3A29',
    accessory: 'ponytail_studs',
  },
  everyman: {
    skinBase: '#EBC19D',
    skinShadow: '#C9966E',
    hairColor: '#3B3028',
    hairHighlight: '#59493E',
    primaryTop: '#4B5563',
    secondaryTop: '#374151',
    irisColor: '#2C3E50',
    accessory: 'crewneck',
  },
};

// ============================================================================
// 4. DETERMINISTIC NOISE HELPER
// ============================================================================

const pseudoRandom = (seed: number): number => {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ============================================================================
// 5. MAIN COMPONENT: ViralPuppet
// ============================================================================

export const ViralPuppet: React.FC<ViralPuppetProps> = ({
  preset,
  emotion,
  viseme,
  lookTarget,
  action,
  actionProgress,
  sceneTint = '#000000',
  tintIntensity = 0,
  speechEnergy = 0,
  phoneScreenAccent = '#38BDF8',
  scale = 1,
  flipX = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const palette = PRESET_PALETTES[preset];
  const emo = EMOTION_MATRIX[emotion];

  // 8fps stepped seed for authentic hand-drawn line boil
  const boilStep = Math.floor(frame / 3);
  const filterId = `viral-ink-${preset}`;
  const shadowFilterId = `viral-shadow-${preset}`;

  // --------------------------------------------------------------------------
  // KINEMATICS: Stable Cartoon Posing (Zero Shaking / Zero Jitter)
  // --------------------------------------------------------------------------
  const torsoBreathY = 0;
  const torsoScaleX = 1;

  // Tap recoil impulse for finger contact
  const tapImpact =
    action === 'tapping_screen'
      ? Math.exp(-Math.pow((actionProgress - 0.5) * 8, 2))
      : 0;

  // Combine emotion target squash/stretch
  const dynamicStretchY = emo.headStretchY;
  const dynamicSquashX = emo.headSquashX;

  // Zero jitter or shaking
  const jitterX = 0;
  const jitterY = 0;

  // Head Bobbing & Action Pitch - Rock solid keyframed pose
  const actionHeadOffsetY =
    action === 'head_in_hands'
      ? 22
      : action === 'holding_phone' || action === 'tapping_screen'
      ? 8
      : 0;
  const headY = emo.headPitchY + actionHeadOffsetY;
  const headRotation =
    emo.headTiltDeg + (action === 'pointing_accusingly' ? -4 : 0);

  // Clamped eye look coordinates - Rock solid gaze
  const clampedLookX = Math.max(-1, Math.min(1, lookTarget.x));
  const clampedLookY = Math.max(-1, Math.min(1, lookTarget.y));
  const pupilOffsetX = clampedLookX * 14;
  const pupilOffsetY = clampedLookY * 10;
  const browFollowY = clampedLookY * -4;

  // --------------------------------------------------------------------------
  // TEAR DROPLET GRAVITY ENGINE (y = y0 + 0.5 * g * t^2)
  // --------------------------------------------------------------------------
  const tearParticles = useMemo(() => {
    if (emo.tearRate === 0) return [];
    const count = emo.tearRate === 1 ? 2 : emo.tearRate === 2 ? 4 : 6;
    return Array.from({ length: count }).map((_, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const phaseOffset = idx * 0.27;
      const rawT = ((frame / (fps * 1.1) + actionProgress + phaseOffset) % 1);
      const gravityY = 195 * Math.pow(rawT, 2);
      const driftX = side * (12 + rawT * 18);
      const startX = side * 66 + (idx > 1 ? side * 14 : -side * 8);
      const startY = 300;
      const dropScale = interpolate(rawT, [0, 0.15, 0.85, 1], [0.2, 1.1, 1, 0]);
      return {
        id: idx,
        x: 350 + startX + driftX,
        y: startY + gravityY,
        scale: dropScale,
        rotation: side * -12,
      };
    });
  }, [emo.tearRate, frame, fps, actionProgress]);

  // --------------------------------------------------------------------------
  // RENDER HELPERS: MOUTH VISEMES & EMOTIONAL FALLBACKS
  // --------------------------------------------------------------------------
  const renderMouth = () => {
    const trembleOffset = 0;

    if (viseme === 'open_ah') {
      return (
        <g transform={`translate(350, ${408 + trembleOffset})`}>
          <path
            d="M -38 -12 C -22 -22, 22 -22, 38 -12 C 44 16, 26 42, 0 42 C -26 42, -44 16, -38 -12 Z"
            fill="#3B0D16"
            stroke="#141118"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path
            d="M -32 -12 Q 0 -17 32 -12 L 28 -1 Q 0 -4 -28 -1 Z"
            fill="#FFFFFF"
            stroke="#141118"
            strokeWidth="3.5"
          />
          <path
            d="M -22 22 Q 0 8 22 22 Q 16 39 0 39 Q -16 39 -22 22 Z"
            fill="#E15B64"
            stroke="#141118"
            strokeWidth="3"
          />
        </g>
      );
    }

    if (viseme === 'wide_ee') {
      return (
        <g transform={`translate(350, ${406 + trembleOffset})`}>
          <path
            d="M -44 -6 Q 0 -12 44 -6 C 48 12, 28 24, 0 24 C -28 24, -48 12, -44 -6 Z"
            fill="#3B0D16"
            stroke="#141118"
            strokeWidth="5.5"
          />
          <path
            d="M -38 -5 Q 0 -9 38 -5 L 35 6 Q 0 4 -35 6 Z"
            fill="#FFFFFF"
            stroke="#141118"
            strokeWidth="3.5"
          />
          <path
            d="M -26 17 Q 0 12 26 17 Q 14 23 0 23 Q -14 23 -26 17 Z"
            fill="#E15B64"
          />
        </g>
      );
    }

    if (viseme === 'round_oh') {
      return (
        <g transform={`translate(350, ${410 + trembleOffset})`}>
          <ellipse
            cx="0"
            cy="8"
            rx="22"
            ry="29"
            fill="#3B0D16"
            stroke="#141118"
            strokeWidth="5.5"
          />
          <path
            d="M -14 -14 Q 0 -18 14 -14 L 11 -6 Q 0 -8 -11 -6 Z"
            fill="#FFFFFF"
          />
          <ellipse cx="0" cy="24" rx="13" ry="10" fill="#E15B64" />
        </g>
      );
    }

    if (viseme === 'teeth_grit') {
      return (
        <g transform={`translate(350, ${408 + trembleOffset})`}>
          <path
            d="M -42 -6 Q 0 -12 42 -6 C 46 14, 34 22, 0 18 C -34 22, -46 14, -42 -6 Z"
            fill="#FFFFFF"
            stroke="#141118"
            strokeWidth="5.5"
            strokeLinejoin="round"
          />
          <path d="M -40 5 Q 0 2 40 5" stroke="#141118" strokeWidth="4" fill="none" />
          <line x1="-22" y1="-7" x2="-20" y2="17" stroke="#141118" strokeWidth="3" />
          <line x1="-7" y1="-8" x2="-7" y2="17" stroke="#141118" strokeWidth="3" />
          <line x1="8" y1="-8" x2="8" y2="17" stroke="#141118" strokeWidth="3" />
          <line x1="23" y1="-7" x2="21" y2="17" stroke="#141118" strokeWidth="3" />
        </g>
      );
    }

    if (viseme === 'tremble_frown') {
      return (
        <g transform="translate(350, 412)">
          <path
            d="M -36 14 C -20 -8, 20 -8, 36 14"
            fill="none"
            stroke="#141118"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M -14 20 Q 0 16 14 20"
            fill="none"
            stroke={palette.skinShadow}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      );
    }

    switch (emo.defaultMouth) {
      case 'smirk':
        return (
          <g transform="translate(350, 405)">
            <path
              d="M -28 6 Q 4 12 36 -8"
              fill="none"
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d="M 32 -14 Q 40 -8 34 -1"
              fill="none"
              stroke="#141118"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        );
      case 'gasp_o':
        return (
          <g transform={`translate(350, ${410 + trembleOffset})`}>
            <path
              d="M -24 -4 C -18 -20, 18 -20, 24 -4 C 28 16, 16 26, 0 24 C -16 26, -28 16, -24 -4 Z"
              fill="#3B0D16"
              stroke="#141118"
              strokeWidth="5"
            />
            <path d="M -15 -10 Q 0 -14 15 -10 L 12 -3 Q 0 -5 -12 -3 Z" fill="#FFFFFF" />
            <ellipse cx="0" cy="16" rx="12" ry="7" fill="#E15B64" />
          </g>
        );
      case 'wail':
        return (
          <g transform={`translate(350, ${412 + trembleOffset})`}>
            <path
              d="M -40 16 C -34 -18, 34 -18, 40 16 C 24 26, -24 26, -40 16 Z"
              fill="#3B0D16"
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <path d="M -26 -4 Q 0 -8 26 -4 L 22 3 Q 0 1 -22 3 Z" fill="#FFFFFF" />
            <path d="M -22 16 Q 0 6 22 16 Z" fill="#E15B64" />
          </g>
        );
      case 'scowl':
        return (
          <g transform="translate(350, 412)">
            <path
              d="M -34 12 Q 0 -8 34 12"
              fill="none"
              stroke="#141118"
              strokeWidth="6"
              strokeLinecap="round"
            />
            <path
              d="M -16 18 Q 0 14 16 18"
              fill="none"
              stroke={palette.skinShadow}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>
        );
      case 'soft_smile':
        return (
          <g transform="translate(350, 406)">
            <path
              d="M -30 -2 Q 0 18 30 -2"
              fill="none"
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          </g>
        );
      case 'manic_grin':
        return (
          <g transform="translate(350, 402)">
            <path
              d="M -48 -10 Q 0 8 48 -10 C 44 28, 24 42, 0 42 C -24 42, -44 28, -48 -10 Z"
              fill="#FFFFFF"
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <path d="M -42 12 Q 0 24 42 12" stroke="#141118" strokeWidth="4" fill="none" />
            <line x1="-22" y1="-2" x2="-18" y2="34" stroke="#141118" strokeWidth="3" />
            <line x1="0" y1="2" x2="0" y2="40" stroke="#141118" strokeWidth="3" />
            <line x1="22" y1="-2" x2="18" y2="34" stroke="#141118" strokeWidth="3" />
          </g>
        );
      case 'flat_slack':
        return (
          <g transform="translate(350, 412)">
            <path
              d="M -24 4 L 24 6"
              fill="none"
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          </g>
        );
      case 'neutral_line':
      default:
        return (
          <g transform="translate(350, 408)">
            <path
              d="M -26 2 Q 0 7 26 2"
              fill="none"
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
          </g>
        );
    }
  };

  // --------------------------------------------------------------------------
  // RENDER HELPERS: SINGLE EYE WITH TRACKING, LIDS, SPARKLES & RINGS
  // --------------------------------------------------------------------------
  const renderEye = (side: 'left' | 'right') => {
    const isLeft = side === 'left';
    const centerX = isLeft ? 284 : 416;
    const centerY = 276;
    const clipId = `eye-clip-${preset}-${side}`;

    const sideScaleY =
      (emotion === 'skeptical' || emotion === 'calculating') && isLeft
        ? emo.eyeScaleY * 0.78
        : emo.eyeScaleY;

    return (
      <g
        key={side}
        transform={`translate(${centerX}, ${centerY}) scale(${emo.eyeScaleX}, ${sideScaleY})`}
      >
        <defs>
          <clipPath id={clipId}>
            <ellipse cx="0" cy="0" rx="38" ry="34" />
          </clipPath>
        </defs>

        {/* Under-eye stress bag / crease */}
        <path
          d="M -26 39 Q 0 46 26 39"
          fill="none"
          stroke={palette.skinShadow}
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Sclera Base */}
        <ellipse
          cx="0"
          cy="0"
          rx="38"
          ry="34"
          fill="#FFFFFF"
          stroke="#141118"
          strokeWidth="5.5"
        />

        <g clipPath={`url(#${clipId})`}>
          {/* Tracked Iris & Pupil */}
          <g
            transform={`translate(${pupilOffsetX}, ${pupilOffsetY}) scale(${emo.pupilScale})`}
          >
            <circle
              cx="0"
              cy="0"
              r="18"
              fill={palette.irisColor}
              stroke="#141118"
              strokeWidth="3.5"
            />
            <circle cx="0" cy="0" r="10" fill="#141118" />

            {/* Hollow ring effect for manic_joy / numb_hollow / betrayed_rage */}
            {emo.eyeRingHollow && (
              <circle
                cx="0"
                cy="0"
                r="14"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeDasharray="10 4"
              />
            )}

            {/* Specular Sparkle Highlights */}
            <circle
              cx={-6 + jitterX * 0.2}
              cy={-7 + jitterY * 0.2}
              r="5.5"
              fill="#FFFFFF"
            />
            <circle
              cx={6 - jitterX * 0.2}
              cy={6 - jitterY * 0.2}
              r="2.8"
              fill="#FFFFFF"
            />
          </g>

          {/* Watery Meniscus Pool at bottom of eye when tearRate > 0 */}
          {emo.tearRate > 0 && (
            <path
              d="M -40 24 Q 0 14 40 24 L 40 40 L -40 40 Z"
              fill="#60A5FA"
              fillOpacity="0.55"
            />
          )}

          {/* Upper Eyelid Drop */}
          {emo.upperLidDrop > 0 && (
            <path
              d={`M -44 -40 L 44 -40 L 44 ${-34 + emo.upperLidDrop * 64} Q 0 ${
                -26 + emo.upperLidDrop * 64
              } -44 ${-34 + emo.upperLidDrop * 64} Z`}
              fill={palette.skinBase}
              stroke="#141118"
              strokeWidth="5"
            />
          )}

          {/* Lower Eyelid Compression Arc */}
          {emo.lowerLidArc > 0 && (
            <path
              d={`M -44 42 L 44 42 L 44 ${36 - emo.lowerLidArc * 42} Q 0 ${
                24 - emo.lowerLidArc * 48
              } -44 ${36 - emo.lowerLidArc * 42} Z`}
              fill={palette.skinBase}
              stroke="#141118"
              strokeWidth="5"
            />
          )}
        </g>

        {/* Outer Crisp Eye Contour */}
        <ellipse
          cx="0"
          cy="0"
          rx="38"
          ry="34"
          fill="none"
          stroke="#141118"
          strokeWidth="5.5"
        />
      </g>
    );
  };

  // --------------------------------------------------------------------------
  // RENDER HELPERS: ARTICULATED HANDS & PROPS
  // --------------------------------------------------------------------------
  const renderArticulatedHands = () => {
    if (action === 'idle') return null;

    if (action === 'holding_phone' || action === 'tapping_screen') {
      const tapPhase =
        action === 'tapping_screen'
          ? Math.sin(actionProgress * Math.PI)
          : 0;
      const fingerOffsetX = interpolate(tapPhase, [0, 1], [65, -8]);
      const fingerOffsetY = interpolate(tapPhase, [0, 1], [35, -12]);
      const phoneRecoilRot = tapImpact * -5.5;

      return (
        <g transform={`translate(350, 560) rotate(${phoneRecoilRot})`}>
          {/* Upward Screen Glow onto Chin */}
          <ellipse
            cx="20"
            cy="-75"
            rx="115"
            ry="45"
            fill={phoneScreenAccent}
            opacity={0.22 + tapImpact * 0.25}
          />

          {/* Left Forearm & Hand Holding Phone */}
          <path
            d="M -150 180 L -65 30 L -15 45 L -85 190 Z"
            fill={palette.primaryTop}
            stroke="#141118"
            strokeWidth="6"
            strokeLinejoin="round"
          />

          {/* Smartphone Chassis */}
          <g transform="translate(20, -10) rotate(-8)">
            <rect
              x="-52"
              y="-95"
              width="104"
              height="185"
              rx="18"
              fill="#0F172A"
              stroke="#141118"
              strokeWidth="6"
            />
            {/* Illuminated Screen */}
            <rect
              x="-44"
              y="-83"
              width="88"
              height="162"
              rx="12"
              fill={phoneScreenAccent}
              opacity="0.9"
            />
            {/* UI Card Bars on Phone */}
            <rect x="-32" y="-62" width="64" height="18" rx="5" fill="#FFFFFF" opacity="0.9" />
            <rect x="-32" y="-32" width="64" height="42" rx="8" fill="#0F172A" opacity="0.25" />
            <rect
              x="-28"
              y="26"
              width="56"
              height="26"
              rx="8"
              fill="#EF4444"
              stroke="#141118"
              strokeWidth="3"
            />

            {/* Wrapped Fingers on Left Bezel */}
            <rect x="-58" y="-45" width="22" height="16" rx="8" fill={palette.skinBase} stroke="#141118" strokeWidth="4.5" />
            <rect x="-58" y="-22" width="24" height="16" rx="8" fill={palette.skinBase} stroke="#141118" strokeWidth="4.5" />
            <rect x="-58" y="1" width="22" height="16" rx="8" fill={palette.skinBase} stroke="#141118" strokeWidth="4.5" />

            {/* Articulated Thumb Over Bezel */}
            <path
              d="M 48 15 C 25 5, 16 18, 22 34 C 28 46, 52 44, 58 28 Z"
              fill={palette.skinBase}
              stroke="#141118"
              strokeWidth="5"
            />

            {/* Shockwave Ring on Screen Tap Contact */}
            {tapImpact > 0.15 && (
              <g transform="translate(0, 38)">
                <circle
                  cx="0"
                  cy="0"
                  r={14 + (1 - tapImpact) * 42}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={5 * tapImpact}
                />
                <circle cx="0" cy="0" r="10" fill="#FFFFFF" opacity={tapImpact} />
              </g>
            )}
          </g>

          {/* Right Hand Articulated Index Finger Tapping */}
          {action === 'tapping_screen' && (
            <g transform={`translate(${52 + fingerOffsetX}, ${24 + fingerOffsetY}) rotate(-24)`}>
              {/* Forearm Sleeve */}
              <path
                d="M 55 85 L 140 190 L 195 160 L 95 45 Z"
                fill={palette.primaryTop}
                stroke="#141118"
                strokeWidth="6"
              />
              {/* Palm & Extended Index Finger */}
              <path
                d="M 0 0 C -14 -8, -22 8, -8 18 L 28 46 L 42 75 L 82 50 L 56 12 L 12 -6 Z"
                fill={palette.skinBase}
                stroke="#141118"
                strokeWidth="5.5"
                strokeLinejoin="round"
              />
              {/* Curled Middle/Ring Knuckles */}
              <circle cx="36" cy="48" r="11" fill={palette.skinShadow} stroke="#141118" strokeWidth="4.5" />
              <circle cx="48" cy="60" r="10" fill={palette.skinShadow} stroke="#141118" strokeWidth="4.5" />
            </g>
          )}
        </g>
      );
    }

    if (action === 'head_in_hands') {
      return (
        <g transform="translate(350, 340)">
          <path
            d="M -185 320 L -145 20 L -95 35 L -115 320 Z"
            fill={palette.primaryTop}
            stroke="#141118"
            strokeWidth="6"
          />
          <path
            d="M -150 25 C -165 -35, -135 -95, -95 -85 C -82 -55, -88 -10, -95 35 Z"
            fill={palette.skinBase}
            stroke="#141118"
            strokeWidth="5.5"
          />
          <path
            d="M 185 320 L 145 20 L 95 35 L 115 320 Z"
            fill={palette.primaryTop}
            stroke="#141118"
            strokeWidth="6"
          />
          <path
            d="M 150 25 C 165 -35, 135 -95, 95 -85 C 82 -55, 88 -10, 95 35 Z"
            fill={palette.skinBase}
            stroke="#141118"
            strokeWidth="5.5"
          />
        </g>
      );
    }

    if (action === 'pointing_accusingly') {
      const thrust = spring({
        frame: Math.floor(actionProgress * 30),
        fps,
        config: { damping: 12, stiffness: 160 },
      });
      const scaleHand = interpolate(thrust, [0, 1], [0.92, 1.12]);

      return (
        <g>
          {/* Continuous sleeve path connecting from shoulder (410, 490) to wrist cuff (505, 525) */}
          <path
            d="M 400 485 L 510 515 L 495 575 L 385 540 Z"
            fill={palette.primaryTop}
            stroke="#141118"
            strokeWidth="6.5"
            strokeLinejoin="round"
          />
          {/* Sleeve cuff ring */}
          <ellipse cx="502" cy="545" rx="18" ry="32" fill={palette.secondaryTop} stroke="#141118" strokeWidth="5.5" />

          {/* Hand & Extended Index Finger anchored to cuff */}
          <g transform={`translate(505, 545) scale(${scaleHand})`}>
            <path
              d="M -10 -15 L 65 -22 C 82 -22, 82 2, 65 4 L 10 10 L 5 35 L -15 30 Z"
              fill={palette.skinBase}
              stroke="#141118"
              strokeWidth="5.5"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="18" r="8" fill={palette.skinShadow} stroke="#141118" strokeWidth="3.5" />
            <line x1="85" y1="-26" x2="115" y2="-32" stroke="#141118" strokeWidth="4" strokeLinecap="round" />
            <line x1="88" y1="-5" x2="120" y2="-5" stroke="#141118" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      );
    }

    if (action === 'shivering') {
      return (
        <g transform={`translate(${350 + jitterX * 1.4}, ${530 + jitterY})`}>
          <circle cx="-48" cy="10" r="34" fill={palette.skinBase} stroke="#141118" strokeWidth="6" />
          <circle cx="48" cy="10" r="34" fill={palette.skinBase} stroke="#141118" strokeWidth="6" />
          <path d="M -64 -18 Q -80 10 -64 38" fill="none" stroke="#141118" strokeWidth="4" strokeLinecap="round" />
          <path d="M 64 -18 Q 80 10 64 38" fill="none" stroke="#141118" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    }

    return null;
  };

  // --------------------------------------------------------------------------
  // MAIN SVG RENDER
  // --------------------------------------------------------------------------
  return (
    <div
      style={{
        width: 700,
        height: 900,
        position: 'relative',
        transform: `scale(${scale}) scaleX(${flipX ? -1 : 1})`,
        transformOrigin: 'bottom center',
      }}
    >
      <svg
        viewBox="0 0 700 900"
        width="100%"
        height="100%"
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Hand-Drawn Ink Line Boil Filter (Stepped at 8fps) */}
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.018"
              numOctaves={2}
              seed={boilStep}
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="2.4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          {/* Scene Rim & Drop Shadow Filter */}
          <filter id={shadowFilterId} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow
              dx="0"
              dy="14"
              stdDeviation="12"
              floodColor={tintIntensity > 0.2 ? sceneTint : '#090A0F'}
              floodOpacity="0.55"
            />
          </filter>

          {/* Forehead Dread Gradient */}
          <linearGradient id={`dread-grad-${preset}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#090D16" stopOpacity={emo.shadowDread} />
            <stop offset="65%" stopColor="#090D16" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g filter={`url(#${shadowFilterId})`}>
          <g filter={`url(#${filterId})`}>
            {/* LAYER 1: BACK ACCESSORIES */}
            {palette.accessory === 'ponytail_studs' && (
              <g
                transform={`translate(350, ${210 + headY}) rotate(${
                  headRotation * 1.4
                })`}
              >
                <path
                  d="M 65 -65 C 165 -95, 225 -10, 195 105 C 165 75, 135 25, 75 -15 Z"
                  fill={palette.hairColor}
                  stroke="#141118"
                  strokeWidth="6.5"
                  strokeLinejoin="round"
                />
                <ellipse
                  cx="78"
                  cy="-42"
                  rx="16"
                  ry="24"
                  transform="rotate(25 78 -42)"
                  fill={palette.primaryTop}
                  stroke="#141118"
                  strokeWidth="5"
                />
              </g>
            )}

            {palette.accessory === 'backwards_cap' && (
              <g
                transform={`translate(${350 + jitterX}, ${215 + headY}) rotate(${headRotation})`}
              >
                <path
                  d="M 95 -55 L 210 -42 C 224 -38, 222 -12, 200 -10 L 90 -18 Z"
                  fill={palette.secondaryTop}
                  stroke="#141118"
                  strokeWidth="6.5"
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* LAYER 2: TORSO, SHOULDERS & OUTFIT */}
            <g
              transform={`translate(${350 + jitterX}, ${
                640 + torsoBreathY
              }) scale(${torsoScaleX}, 1)`}
            >
              {palette.accessory === 'hoodie_earring' && (
                <path
                  d="M -145 -140 C -175 -210, 175 -210, 145 -140 Z"
                  fill={palette.secondaryTop}
                  stroke="#141118"
                  strokeWidth="6.5"
                />
              )}

              <path
                d="M -230 520 L -215 200 C -210 20, -165 -145, -75 -155 L 75 -155 C 165 -145, 210 20, 215 200 L 230 520 Z"
                fill={palette.primaryTop}
                stroke="#141118"
                strokeWidth="7"
                strokeLinejoin="round"
              />

              {palette.accessory === 'hoodie_earring' && (
                <>
                  <path
                    d="M -42 -135 Q -48 -45 -38 15"
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 42 -135 Q 48 -45 38 15"
                    fill="none"
                    stroke="#F8FAFC"
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </>
              )}

              <rect
                x="-46"
                y="-235"
                width="92"
                height="105"
                rx="28"
                fill={palette.skinBase}
                stroke="#141118"
                strokeWidth="6.5"
              />
              <path
                d={`M -45 -185 Q 0 ${-135 + headY * 0.7} 45 -185 L 45 -225 L -45 -225 Z`}
                fill={palette.skinShadow}
              />
            </g>

            {/* LAYER 3: HEAD GROUP WITH SQUASH-AND-STRETCH */}
            <g
              transform={`translate(${350 + jitterX}, ${
                310 + headY
              }) rotate(${headRotation}) scale(${dynamicSquashX}, ${dynamicStretchY}) translate(-350, -310)`}
            >
              {/* Ears */}
              <g transform="translate(182, 305)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="24"
                  ry="36"
                  fill={palette.skinBase}
                  stroke="#141118"
                  strokeWidth="6"
                />
                <path
                  d="M -6 -14 C -16 -4, -14 14, 2 16"
                  fill="none"
                  stroke={palette.skinShadow}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                {palette.accessory === 'hoodie_earring' && (
                  <circle
                    cx="-6"
                    cy="34"
                    r="11"
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="5"
                  />
                )}
                {palette.accessory === 'ponytail_studs' && (
                  <circle
                    cx="-4"
                    cy="26"
                    r="7"
                    fill="#FACC15"
                    stroke="#141118"
                    strokeWidth="3"
                  />
                )}
              </g>

              <g transform="translate(518, 305)">
                <ellipse
                  cx="0"
                  cy="0"
                  rx="24"
                  ry="36"
                  fill={palette.skinBase}
                  stroke="#141118"
                  strokeWidth="6"
                />
                <path
                  d="M 6 -14 C 16 -4, 14 14, -2 16"
                  fill="none"
                  stroke={palette.skinShadow}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                {palette.accessory === 'ponytail_studs' && (
                  <circle
                    cx="4"
                    cy="26"
                    r="7"
                    fill="#FACC15"
                    stroke="#141118"
                    strokeWidth="3"
                  />
                )}
              </g>

              {/* Head Base */}
              <path
                d="M 200 245 C 195 110, 505 110, 500 245 C 505 375, 445 470, 350 475 C 255 470, 195 375, 200 245 Z"
                fill={palette.skinBase}
                stroke="#141118"
                strokeWidth="7"
                strokeLinejoin="round"
              />

              {emo.shadowDread > 0 && (
                <path
                  d="M 200 245 C 195 110, 505 110, 500 245 C 502 320, 198 320, 200 245 Z"
                  fill={`url(#dread-grad-${preset})`}
                />
              )}

              {emo.blushAlpha > 0 && (
                <g opacity={emo.blushAlpha}>
                  <ellipse cx="255" cy="342" rx="28" ry="14" fill="#F43F5E" />
                  <ellipse cx="445" cy="342" rx="28" ry="14" fill="#F43F5E" />
                </g>
              )}

              {/* Eyes */}
              {renderEye('left')}
              {renderEye('right')}

              {/* Nose */}
              <g transform="translate(350, 336)">
                {(emotion === 'angry_glare' ||
                  emotion === 'betrayed_rage' ||
                  viseme === 'teeth_grit') && (
                  <>
                    <path
                      d="M -12 -32 Q 0 -26 12 -32"
                      fill="none"
                      stroke="#141118"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M -9 -22 Q 0 -17 9 -22"
                      fill="none"
                      stroke="#141118"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </>
                )}
                <path
                  d="M -4 -18 L -14 12 Q -2 20 10 12"
                  fill={palette.skinShadow}
                  stroke="#141118"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>

              {/* Mouth */}
              {renderMouth()}

              {/* Eyebrows */}
              <g
                transform={`translate(282, ${
                  218 + emo.leftBrow.y + browFollowY
                }) rotate(${emo.leftBrow.rotate})`}
              >
                <path
                  d={`M -42 4 Q 0 ${-10 - emo.leftBrow.curve} 42 4`}
                  fill="none"
                  stroke={palette.hairColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                />
              </g>
              <g
                transform={`translate(418, ${
                  218 + emo.rightBrow.y + browFollowY
                }) rotate(${emo.rightBrow.rotate})`}
              >
                <path
                  d={`M -42 4 Q 0 ${-10 - emo.rightBrow.curve} 42 4`}
                  fill="none"
                  stroke={palette.hairColor}
                  strokeWidth="12"
                  strokeLinecap="round"
                />
              </g>

              {/* Sweat Beads */}
              {emo.sweatBeads > 0 && (
                <g>
                  <path
                    d={`M 476 ${215 + ((frame * 1.5) % 35)} C 468 ${
                      232 + ((frame * 1.5) % 35)
                    }, 484 ${232 + ((frame * 1.5) % 35)}, 476 ${
                      215 + ((frame * 1.5) % 35)
                    } Z`}
                    fill="#38BDF8"
                    stroke="#141118"
                    strokeWidth="3"
                  />
                  {emo.sweatBeads >= 2 && (
                    <path
                      d={`M 224 ${245 + ((frame * 1.8 + 12) % 35)} C 214 ${
                        266 + ((frame * 1.8 + 12) % 35)
                      }, 234 ${266 + ((frame * 1.8 + 12) % 35)}, 224 ${
                        245 + ((frame * 1.8 + 12) % 35)
                      } Z`}
                      fill="#38BDF8"
                      stroke="#141118"
                      strokeWidth="3"
                    />
                  )}
                  {emo.sweatBeads >= 3 && (
                    <path
                      d={`M 455 ${335 + ((frame * 2.1 + 20) % 30)} C 446 ${
                        354 + ((frame * 2.1 + 20) % 30)
                      }, 464 ${354 + ((frame * 2.1 + 20) % 30)}, 455 ${
                        335 + ((frame * 2.1 + 20) % 30)
                      } Z`}
                      fill="#38BDF8"
                      stroke="#141118"
                      strokeWidth="3"
                    />
                  )}
                </g>
              )}

              {/* Tears */}
              {tearParticles.map((drop) => (
                <g
                  key={drop.id}
                  transform={`translate(${drop.x}, ${drop.y}) rotate(${drop.rotation}) scale(${drop.scale})`}
                >
                  <path
                    d="M 0 -14 C -10 2, -10 14, 0 14 C 10 14, 10 2, 0 -14 Z"
                    fill="#60A5FA"
                    stroke="#141118"
                    strokeWidth="3.5"
                  />
                  <circle cx="-3" cy="4" r="3" fill="#FFFFFF" />
                </g>
              ))}

              {/* Hair / Cap Dome */}
              {palette.accessory === 'backwards_cap' ? (
                <g>
                  <path
                    d="M 192 225 C 188 100, 512 100, 508 225 Z"
                    fill={palette.primaryTop}
                    stroke="#141118"
                    strokeWidth="7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 210 220 L 245 250 L 270 218 L 315 248 L 350 218 Z"
                    fill={palette.hairColor}
                    stroke="#141118"
                    strokeWidth="5.5"
                    strokeLinejoin="round"
                  />
                </g>
              ) : (
                <g>
                  <path
                    d="M 190 250 C 175 95, 525 95, 510 250 C 485 195, 440 185, 395 215 C 360 175, 305 180, 265 220 C 235 190, 205 210, 190 250 Z"
                    fill={palette.hairColor}
                    stroke="#141118"
                    strokeWidth="7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 255 160 Q 350 135 445 165"
                    fill="none"
                    stroke={palette.hairHighlight}
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Scene Tint on Head */}
              {tintIntensity > 0 && (
                <path
                  d="M 200 245 C 195 110, 505 110, 500 245 C 505 375, 445 470, 350 475 C 255 470, 195 375, 200 245 Z"
                  fill={sceneTint}
                  opacity={tintIntensity * 0.28}
                  style={{ mixBlendMode: 'multiply' }}
                />
              )}
            </g>

            {/* LAYER 4: HANDS & PROPS */}
            {renderArticulatedHands()}
          </g>
        </g>
      </svg>
    </div>
  );
};

export default ViralPuppet;
