# Core Rulebook: Typography, Token Sanitization & Caption Alignment

## 1. Caption Word Isolation & Non-Colliding Spacing
- **The Spacing Invariant:** Every caption word rendered inside a React component must have an explicit margin or container gap:
  - `margin: '0 0.16em'` or `columnGap: '0.28em'`.
  - When rendering adjacent `<span>` elements for word-level highlights, a space token or distinct inline-block layout must separate words to prevent Chromium glyph collapse (e.g., preventing `COMPOUNDINGSTREAK` or `ITCOMPOUNDSTO`).
- **Font Stack:** Clean geometric sans-serif: `Inter, Montserrat, "SF Pro Display", system-ui, sans-serif`.
- **Text Transform:** UPPERCASE with `letter-spacing: 1px` to maximize rapid mobile legibility.

## 2. Token Formatting & Currency Protection
- Currencies and quantities must never wrap or split:
  - `€1,024`, `$50,000`, `131,000`, `9:00 A.M.` must carry `whiteSpace: 'nowrap'`.
  - Punctuation spacing must be pre-sanitized before splitting into words:
    - `"65 ,000"` -> `"65,000"`
    - `"A .M."` -> `"A.M."`
    - `"9 A .M."` -> `"9:00 A.M."`
    - `"EUROTOMORROW"` -> `"EURO TOMORROW"`

## 3. Strict Pagination Limits
- Maximum **6 words** per caption card.
- Maximum **36 characters** total per card.
- Maximum **2 lines** of vertical height.
- Hold time on sentence endings: Captions must persist until the end of the spoken phoneme (no premature flash or mid-sentence disappearance).
