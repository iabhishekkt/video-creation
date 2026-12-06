import { EpisodeSpec } from '../types/episodeSchema';
import { CaptionPage } from './captionEngine';

export interface ValidationError {
  type: 'CAPTION_OVERFLOW' | 'SPACING_SYNTAX' | 'MATH_CONTRADICTION' | 'CHASSIS_MISSING' | 'BEAT_TIMING';
  message: string;
  beatId?: string;
  details?: Record<string, any>;
}

export interface ValidationReport {
  isValid: boolean;
  errors: ValidationError[];
  warnings: string[];
}

/**
 * AUTOMATED PRE-RENDER QA VALIDATOR
 * Fails fast before triggering Remotion render if any systemic guardrail is violated.
 */
export function validateEpisode(spec: EpisodeSpec, captionPages?: CaptionPage[]): ValidationReport {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];

  // 1. BEAT TIMING INTEGRITY
  let lastEnd = 0;
  for (let i = 0; i < spec.beats.length; i++) {
    const beat = spec.beats[i];
    if (beat.endSec <= beat.startSec) {
      errors.push({
        type: 'BEAT_TIMING',
        message: `Beat ${beat.id} has invalid duration (start: ${beat.startSec}s, end: ${beat.endSec}s)`,
        beatId: beat.id,
      });
    }
    if (beat.startSec < lastEnd - 0.01) {
      warnings.push(`Beat ${beat.id} overlaps with previous beat by ${(lastEnd - beat.startSec).toFixed(2)}s`);
    }
    lastEnd = Math.max(lastEnd, beat.endSec);
  }

  // 2. CAPTION SANITIZATION & OVERFLOW CHECKS
  if (captionPages && captionPages.length > 0) {
    for (const page of captionPages) {
      const words = page.words;
      if (words.length > 6) {
        errors.push({
          type: 'CAPTION_OVERFLOW',
          message: `Caption page ${page.pageIndex} exceeds 6 words (${words.length} words): "${page.fullText}"`,
        });
      }
      if (page.fullText.length > 38) {
        errors.push({
          type: 'CAPTION_OVERFLOW',
          message: `Caption page ${page.pageIndex} exceeds 38 characters (${page.fullText.length} chars): "${page.fullText}"`,
        });
      }
      if (/\s+[,.;:!?%]/.test(page.fullText)) {
        errors.push({
          type: 'SPACING_SYNTAX',
          message: `Caption page ${page.pageIndex} has space before punctuation: "${page.fullText}"`,
        });
      }
      if (/(\d),\s+(\d)/.test(page.fullText)) {
        errors.push({
          type: 'SPACING_SYNTAX',
          message: `Caption page ${page.pageIndex} has space inside number comma: "${page.fullText}"`,
        });
      }
    }
  }

  // 3. MATH & NARRATIVE CONSISTENCY CHECK
  let mathBeat = spec.beats.find((b) => b.visualScene.type === 'math_comparison_cards');
  let pollBeat = spec.beats.find((b) => b.visualScene.type === 'binary_poll_ending');

  if (mathBeat && pollBeat) {
    const math = mathBeat.visualScene as Extract<typeof mathBeat.visualScene, { type: 'math_comparison_cards' }>;
    const poll = pollBeat.visualScene as Extract<typeof pollBeat.visualScene, { type: 'binary_poll_ending' }>;

    // Validate penalty rule sync
    if (math.cardA.isPenalty && !poll.optionA.subtitle.toLowerCase().includes('reset')) {
      errors.push({
        type: 'MATH_CONTRADICTION',
        message: `Math card A specifies a reset penalty ("${math.cardA.outcomeText}") but ending Option A subtitle does not mention "reset": "${poll.optionA.subtitle}"`,
        beatId: mathBeat.id,
      });
    }

    // Validate compounding rule sync
    if (math.cardB.outcomeText.includes('65,') && !poll.optionB.subtitle.includes('65,000')) {
      errors.push({
        type: 'MATH_CONTRADICTION',
        message: `Math card B indicates €65k compounding ("${math.cardB.outcomeText}") but ending Option B subtitle does not match: "${poll.optionB.subtitle}"`,
        beatId: mathBeat.id,
      });
    }
  }

  // 4. DEVICE LOCKSCREEN CHASSIS VERIFICATION
  for (const beat of spec.beats) {
    if (beat.visualScene.type === 'device_lockscreen') {
      const scene = beat.visualScene;
      if (!scene.timeText || !scene.appTitle || !scene.notificationHeader) {
        errors.push({
          type: 'CHASSIS_MISSING',
          message: `Beat ${beat.id} is missing required lockscreen chassis fields (timeText, appTitle, notificationHeader)`,
          beatId: beat.id,
        });
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}
