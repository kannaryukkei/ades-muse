/**
 * v24-measure.mjs — ADES v2.4 pure measurement helpers.
 *
 * Pure, importable, NO browser, NO side effects. Used by qa-site.mjs and
 * qa-commercial.mjs (Node side: the in-page collectors feed these helpers
 * plain data) and unit-tested in test/measure-v24.test.mjs. The in-page
 * collectors in qa-site.mjs / qa-commercial.mjs feed these helpers plain
 * data; the helpers never touch the DOM.
 *
 * Every helper cites the owner verdict it implements (verdicts #11-#13,
 * all 5/10 or worse vs Arunika 8/10, 2026-12-02): the v2.3 gates measured
 * what is easy to measure (defects), not what the owner measures (hero
 * strength, colour composition, photo character, column balance).
 */

/** "#f59e0b" / "#F59E0B" / "#f90" -> [r, g, b]; null if unparsable. */
export function hexToRgb(hex) {
  const h = String(hex ?? '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(h)) {
    return [...h].map((c) => parseInt(c + c, 16));
  }
  if (/^[0-9a-fA-F]{6}$/.test(h)) {
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  return null;
}

/** "rgb(245, 158, 11)" / "rgba(245, 158, 11, 1)" -> [245, 158, 11]; null if unparsable. */
export function parseRgbTriplet(s) {
  const m = String(s ?? '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** HSL saturation of an [r, g, b] triplet, 0-1. Used by the loud proxy:
 *  a saturated background is a loud field, a grey/bone one is not. */
export function rgbSaturation(rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3) return 0;
  const [r, g, b] = rgb.map((v) => v / 255);
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  if (mx === mn) return 0;
  const light = (mx + mn) / 2;
  return light > 0.5 ? (mx - mn) / (2 - mx - mn) : (mx - mn) / (mx + mn);
}

/** HSL lightness of an [r, g, b] triplet, 0-1. Used with rgbSaturation by
 *  the loud proxy: HSL saturation inflates for very light colours (bone
 *  #f6efe3 reads 0.51 saturated), so saturation alone would call a
 *  near-white field "loud". A light field is quiet whatever its hue. */
export function rgbLightness(rgb) {
  if (!Array.isArray(rgb) || rgb.length !== 3) return 0;
  const [r, g, b] = rgb.map((v) => v / 255);
  return (Math.max(r, g, b) + Math.min(r, g, b)) / 2;
}

/** True if two [r, g, b] triplets are the same colour, exactly. The signal
 *  count compares computed colours to the declared signal hex — an exact
 *  match, because a colour 1 step off the signal hex is a different colour
 *  to the eye at these saturations, and a tolerance would let a builder
 *  smuggle a second green past the cap by shifting one channel. */
export function sameRgb(a, b) {
  return Array.isArray(a) && Array.isArray(b)
    && a.length === 3 && b.length === 3 && a.every((v, i) => v === b[i]);
}

/**
 * The LOUD proxy (verdict #13, hero point 3: Arunika has one loud thing,
 * the H1, and everything else quiet). An element is LOUD if EITHER:
 *   (a) font-weight >= 800 AND font-size >= 32px (display type — the H1 at
 *       900/68.8px is loud; a 21.6px stat number at 800 is not), OR
 *   (b) its background is saturated (HSL saturation >= 0.5) AND covers
 *       >= 5% of the hero area (a big saturated field — a full-bleed colour
 *       panel; a small saturated chip is an accent, not a loud field) AND
 *       is not too light to read as a colour (HSL lightness <= 0.75 — a
 *       near-white field is quiet whatever its hue: bone #f6efe3 reads
 *       0.51 saturated, and without this guard a bone hero panel would
 *       count as loud and fail a good build).
 * Calibrated on live renders at 1440px: Arunika, the rematch and R2 each
 * measure exactly 1 loud element (the H1); the v2.2 Senja measures 0 (its
 * H1 is 700 weight — no focal point). LIMIT, stated plainly: this proxy
 * does NOT count a chorus of medium-loud elements — R2's terracotta kicker
 * + green CTAs + badge chip are individually quiet by this proxy. The
 * verdict's "nothing is quiet" is the H1-wrap + signal-cap + photo gates'
 * job, not this one's.
 * bgLightness is optional: when it is not supplied the lightness guard is
 * skipped (the in-page collector always supplies it; Node re-derives the
 * count from the raw fields, so the guard applies there).
 */
export function isLoud({ fontSizePx, fontWeight, bgSaturation, bgLightness, areaFrac }) {
  if (typeof fontWeight === 'number' && fontWeight >= 800
    && typeof fontSizePx === 'number' && fontSizePx >= 32) return true;
  if (typeof bgSaturation === 'number' && bgSaturation >= 0.5
    && typeof areaFrac === 'number' && areaFrac >= 0.05
    && (typeof bgLightness !== 'number' || bgLightness <= 0.75)) return true;
  return false;
}

/**
 * Count loud elements, outermost-only: an element whose loud ANCESTOR is
 * already counted is the same loud thing, not a second one. The H1 counts
 * once, not once per line-span — its spans inherit 900/68px and would each
 * qualify on their own. `items` carry the raw measurements
 * { fontSizePx, fontWeight, bgSaturation, bgLightness, areaFrac,
 * ancestorLoud } (ancestorLoud is computed in-page, where the ancestor
 * chain is visible); loudness itself is re-derived here with isLoud, so
 * the in-page collector and the count cannot drift apart.
 */
export function countLoudElements(items) {
  if (!Array.isArray(items)) return 0;
  return items.filter((it) => isLoud(it ?? {}) && !it?.ancestorLoud).length;
}

/**
 * Count signal-coloured elements, outermost-only: an element whose ancestor
 * already carries the signal colour is the same signal use, not a second
 * one (a green button's green text child is one button, not two greens).
 * `items` are { signal: bool, ancestorSignal: bool } (ancestorSignal is
 * computed in-page). Verdict #13, hero point 7: Arunika uses green twice in
 * the hero and 4 times page-wide; the rematch 8, R2 9. The system cap is 6.
 */
export function countSignalElements(items) {
  if (!Array.isArray(items)) return 0;
  return items.filter((it) => it?.signal && !it?.ancestorSignal).length;
}

/**
 * Column balance of one row of side-by-side columns: the shortest column's
 * content height over the tallest, 0-1. `heights` are the content heights
 * (top of highest content leaf to bottom of lowest, including the column's
 * own direct text) of the row's SUBSTANTIAL columns only — a column counts
 * as substantial when it is >= 10% of the row width and >= 40px tall, so a
 * 10px live dot or a 1px divider is not a "column". A substantial column
 * with NO content at all has height 0 (the empty navy circle in R2's CTA
 * band) — it drags the balance to 0, it does not excuse the row.
 * Returns null when the row has fewer than 2 substantial columns (not a
 * balance question — a single column cannot be unbalanced).
 * Verdict #13, defect D2: R2's booking row is 0.38, the rematch's 0.35;
 * Arunika's worst real row is its sticky process pin at 0.51. The default
 * threshold is 0.45: it clears the reference with margin and fails both
 * booking voids with margin.
 */
export function columnBalance(heights) {
  if (!Array.isArray(heights) || heights.length < 2) return null;
  const hs = heights.filter((h) => typeof h === 'number' && h >= 0);
  if (hs.length < 2) return null;
  const max = Math.max(...hs);
  if (max <= 0) return 0;
  return Math.round((Math.min(...hs) / max) * 100) / 100;
}

/**
 * Number of distinct visual lines in one H1 line, from the tops of its
 * line boxes (Range.getClientRects, rounded to whole px — sub-pixel
 * rounding on a 68px line is noise, not a second line). Verdict #13, hero
 * point 2: Arunika's three lines are 1 visual line each; R2's three lines
 * wrap to 6 visual lines in the 45% panel.
 */
export function countVisualLines(rectTops) {
  if (!Array.isArray(rectTops) || rectTops.length === 0) return 0;
  return new Set(rectTops.map((t) => Math.round(Number(t)))).size;
}

/**
 * True if a non-humanMoment hero is photo-dominant: the hero photo covers
 * >= 50% of the hero area. The 50% line is the natural "dominant =
 * majority" line. A humanMoment hero is exempt — Arunika's photo is 46% of
 * its hero and the photo IS the point. (photoAreaFrac is measured from the
 * render: first hero img's box over the hero's box.)
 */
export function photoDominant(photoAreaFrac) {
  return typeof photoAreaFrac === 'number' && photoAreaFrac >= 0.5;
}

/**
 * Whether a measured perceived-element count fits the declared budget.
 * Perceived element (v2.4): a visible element that carries direct text
 * (counted once at the topmost text-bearing ancestor — the H1 counts as
 * ONE, not once per line-span), or an img/video/input/select/textarea/
 * button, or a standalone svg. The v2.3 count (wrap children) reported 2-3
 * for every hero and hid the crowding; perceived counts on the measured
 * heroes are Arunika 14, rematch 17, R2 11.
 */
export function perceivedWithinBudget(perceivedCount, maxElements) {
  return typeof perceivedCount === 'number' && typeof maxElements === 'number'
    && perceivedCount <= maxElements;
}
