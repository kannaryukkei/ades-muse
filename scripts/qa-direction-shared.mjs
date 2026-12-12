/**
 * qa-direction-shared.mjs — shared helpers for the Fase 15 Bagian C
 * direction stages (D1 direction + anti-default veto, D2 tokens + UX rules).
 *
 * UNIFIED at merge (Fase 15C): this module used to be a self-contained
 * duplicate of scripts/qa-review-shared.mjs (D3–D6). The shared helpers
 * (loadSite, cssRules, visibleText, writeReport, check, …) are now
 * re-exported from qa-review-shared.mjs — one source of truth, verified
 * identical function-by-function at merge time. Only the colour helpers
 * (hexToRgb, luminance, hexDelta, hexHsl), which exist nowhere else,
 * still live here.
 *
 * Honesty notes (do not remove):
 * - The static scans below are regex/text scans of the emitted HTML and
 *   CSS. They are deterministic, but they are NOT a DOM parse: a selector
 *   that only ever matches inside a comment, or a class built by JS at
 *   runtime, can fool them. Rendered checks (Playwright) exist in
 *   qa-ux-rules.mjs for the measurements that need a real render.
 * - No check in this module judges taste. Statuses are pass | fail |
 *   warn | manual | na | not_verified. A `manual` check is a real check
 *   whose verdict needs a human/agent judge; it is never silently
 *   counted as a pass.
 */
export {
  loadSite,
  extractStyleBlocks,
  lineAt,
  decodeEntities,
  visibleText,
  wordCount,
  elementText,
  cssRules,
  parseDeclarations,
  allCssRules,
  pxValues,
  msValues,
  isDeadRule,
  EMOJI_RE,
  containsEmoji,
  scanInventedProof,
  HALLMARK_WAIVER_MIN_REASON,
  TASTE_WAIVER_MIN_REASON,
  TASTE_WAIVER_MAX,
  HALLMARK_WAIVER_MAX_CONSECUTIVE,
  WAIVER_BOILERPLATE,
  validateWaiver,
  loadWaivers,
  writeReport,
  check,
  STATUS_ORDER,
  countByStatus,
} from './qa-review-shared.mjs';

// ---------------------------------------------------------------------------
// Colour helpers (WCAG via the repo's own contrast module)
// ---------------------------------------------------------------------------

export function hexToRgb(hex) {
  const m = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(String(hex ?? '').trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

/** Relative luminance (same formula as src/compiler/contrast.mjs). */
export function luminance(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
}

/** Delta between two hex colours: sum of absolute channel differences. */
export function hexDelta(hexA, hexB) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  if (!a || !b) return Infinity;
  return Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
}

/** Hue (0–360) and saturation (0–1) of a hex colour, or null. */
export function hexHsl(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return null;
  const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}
