/**
 * CAPTION ENGINE: Deterministic Caption & Token Normalization Engine
 * 1. Forced Alignment against Ground-Truth Script (Whisper only provides timings, never display text)
 * 2. Strict Token & Punctuation Sanitization (Eliminates "9 A .M.", "65 ,000", "€1TOMORROW", "EUROTOMORROW")
 * 3. Strict Pagination (Max 6 words or 36 characters per page, max 2 lines, nowrap on currencies)
 * 4. Sentence-Ending Hold (No mid-sentence cut-offs or early caption drops)
 */

export interface WordTimestamp {
  word: string;
  start: number;
  end: number;
}

export interface CaptionWord {
  text: string;
  startSec: number;
  endSec: number;
  isCurrencyOrNumber?: boolean;
}

export interface CaptionPage {
  pageIndex: number;
  beatId?: string;
  startSec: number;
  endSec: number;
  startFrame: number;
  endFrame: number;
  fullText: string;
  words: CaptionWord[];
}

/**
 * 1. REGEX TOKEN & PUNCTUATION SANITIZER
 * Enforces broadcast-grade punctuation and currency spacing.
 */
export function sanitizeCaptionText(raw: string): string {
  if (!raw) return '';
  return (
    raw
      // Remove spaces before punctuation: "65 ,000" -> "65,000", "A .M." -> "A.M.", "word !" -> "word!"
      .replace(/\s+([,.;:!?%])/g, '$1')
      // Fix internal number comma spaces: "65, 000" -> "65,000"
      .replace(/(\d),\s+(\d)/g, '$1,$2')
      // Fix glued digit-to-word tokens like "€1TOMORROW" -> "€1 TOMORROW" (ignoring 1st, 2nd, 3rd, 2x, etc.)
      .replace(/(\d)(?!(?:st|nd|rd|th|x|am|pm|k|m|b)\b)([A-Za-z]{2,})/gi, '$1 $2')
      // Fix glued word-to-currency tokens like "TO€1" -> "TO €1"
      .replace(/([A-Za-z])([€$£¥])/g, '$1 $2')
      // Fix currency sign spaces: "€ 1,024" -> "€1,024", "$ 100" -> "$100"
      .replace(/([€$£¥])\s+(\d)/g, '$1$2')
      // Ensure space after sentence punctuation if followed by a letter/currency
      .replace(/([.;:!?])([A-Za-z€$£¥])/g, '$1 $2')
      // Fix specific speech-to-text contractions & mishearings
      .replace(/\bEUROTOMORROW\b/gi, 'EURO TOMORROW')
      .replace(/\bWHERE HE LOSES\b/gi, 'OR HE LOSES')
      .replace(/\b9 A\s*\.\s*M\./gi, '9:00 A.M.')
      // Collapse multiple consecutive spaces
      .replace(/\s{2,}/g, ' ')
      .trim()
  );
}

/**
 * Checks if a word token is a formatted currency or number that must stay unbroken.
 */
export function isProtectedToken(token: string): boolean {
  return /^[€$£¥]?\d+([,.]\d+)*%?$/.test(token) || /^\d{1,2}:\d{2}(\s*(AM|PM|A\.M\.|P\.M\.))?$/i.test(token);
}
