/**
 * v23-measure.mjs — ADES v2.3 pure measurement helpers.
 *
 * Pure, importable, NO browser, NO side effects. Used by qa-site.mjs (Node
 * side: CSS text extracted in the page is counted here) and unit-tested in
 * test/measure-v23.test.mjs. The in-page collectors in qa-site.mjs feed
 * these helpers plain data; the helpers never touch the DOM.
 *
 * Every helper cites the teardown lesson it implements (barbershop-test
 * qa/TEARDOWN.md §6): the Arunika 8–5 verdict showed the v2.2 gates
 * measured what is easy to measure (defects), not what the owner measures
 * (hero strength, section rhythm, typography, micro-interaction).
 */

/**
 * Count :hover rules and transition-declaration rules in a CSS string.
 * Teardown §6.4 (proposal 4): the motion budget must be COUNTED from the
 * CSS, not taken from a prose claim — Arunika 31 :hover / 34 transition
 * vs Senja 3 / 1, measured from the stylesheet.
 *
 * Counts RULES (selector blocks), not declarations: a comma-separated
 * selector list (`.a:hover, .b:hover { ... }`) is ONE rule. Rules inside
 * @media blocks are counted too. /* ... *\/ comments are stripped first,
 * so a :hover mentioned in a comment is not counted.
 */
export function countCssRules(cssText) {
  const text = String(cssText ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  let hover = 0;
  let transition = 0;

  // Walk top-level rules; @-rules (e.g. @media) recurse into their bodies.
  const walk = (s) => {
    let i = 0;
    while (i < s.length) {
      const open = s.indexOf('{', i);
      if (open === -1) break;
      // Selector text: everything since the previous rule closed (or the
      // start). A stray ';' or '}' before it belongs to a previous rule.
      let selector = s.slice(i, open).trim().replace(/^[^a-zA-Z@#.\[*]+/, '').trim();
      // Find the matching close brace, honouring nesting.
      let depth = 1;
      let j = open + 1;
      while (j < s.length && depth > 0) {
        if (s[j] === '{') depth++;
        else if (s[j] === '}') depth--;
        j++;
      }
      const body = s.slice(open + 1, j - 1);
      if (selector.startsWith('@')) {
        // At-rule: its body holds nested rules (e.g. @media) — recurse.
        // (@font-face / @keyframes bodies hold declarations, not rules;
        // recursing finds no '{' there and counts nothing. A :hover or
        // transition inside a @keyframes body is not a rule either.)
        walk(body);
      } else if (selector) {
        if (selector.includes(':hover')) hover++;
        // A transition declaration: the `transition` shorthand or any
        // `transition-*` longhand (property/duration/timing-function/
        // delay). A vendor prefix (-webkit-transition) or a custom
        // property (--transition) does not match: the char before
        // `transition` must be the start of the body or a `;`.
        if (/(^|;)\s*transition(-(property|duration|timing-function|delay))?\s*:/.test(body)) transition++;
      }
      i = j;
    }
  };
  walk(text);
  return { hover, transition };
}

/**
 * True if any cubic-bezier(...) in the CSS has its 2nd control value
 * (y1) > 1 — an overshoot, i.e. a spring easing token.
 * Teardown §6.4 (proposal 4): Arunika declares 3 spring curves; Senja
 * has none (its motion is one GSAP reveal idea repeated 25x).
 */
export function hasSpringEasing(cssText) {
  const text = String(cssText ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /cubic-bezier\(\s*([^)]+)\)/g;
  let m;
  while ((m = re.exec(text))) {
    const vals = m[1].split(',').map((v) => parseFloat(v.trim()));
    if (vals.length >= 2 && Number.isFinite(vals[1]) && vals[1] > 1) return true;
  }
  return false;
}

/**
 * True if a kicker's computed style meets the label spec: uppercase AND
 * letter-spacing >= 0.12em of its own font size.
 * Teardown §6.3 (proposal 3): labels are uppercase with tracking
 * >= .12em in EVERY section; Senja has no kicker anywhere, which the
 * old "kicker not found" MINOR reported as a probe gap instead of a FAIL.
 */
export function kickerMeetsLabelSpec({ textTransform, letterSpacingPx, fontSizePx }) {
  if (typeof textTransform !== 'string' || textTransform.toLowerCase() !== 'uppercase') return false;
  if (!Number.isFinite(fontSizePx) || fontSizePx <= 0) return false;
  if (!Number.isFinite(letterSpacingPx)) return false;
  return letterSpacingPx >= 0.12 * fontSizePx - 1e-9;
}

/**
 * Stable signature string for a section's measured structure. Adjacent
 * sections with EQUAL signatures share a layout.
 * Teardown §6.2 (proposal 2): rhythm is layout VARIETY per section —
 * Arunika has 11 blocks, no two sharing a layout; Senja repeats one
 * template (3 bone sections in a row). The signature is built from
 * structure only, never from words or colours.
 */
export function sectionSignature(struct) {
  const s = struct ?? {};
  return [
    `children:${s.childCount ?? 0}`,
    `grid:${s.hasGrid ? 1 : 0}`,
    `img:${s.hasImg ? 1 : 0}`,
    `list:${s.hasList ? 1 : 0}`,
    `form:${s.hasForm ? 1 : 0}`,
    `first:${s.firstChildDisplay ?? 'none'}`,
  ].join('|');
}

/**
 * Fraction of a section's height that holds no content: 1 minus the
 * content span over the section height, clamped to 0–1.
 * Teardown §6.2 (proposal 2): Senja's price board is 1021px for 5 rows
 * and its booking form floats in empty bone — empty fields measured
 * from the render, content top/bottom vs section height.
 */
export function emptyFieldRatio(sectionHeight, contentTop, contentBottom) {
  if (!Number.isFinite(sectionHeight) || sectionHeight <= 0) return 1;
  const span = contentBottom - contentTop;
  const r = 1 - span / sectionHeight;
  return Math.min(1, Math.max(0, r));
}

/**
 * Number of DISTINCT component kinds present in a section.
 * Teardown §6.6 (proposal 6): decision density — a section must contain
 * a minimum number of DIFFERENT components (badge, divider, stat,
 * floating card...), counted by QA, not claimed. One idea per section,
 * executed once, is what reads as AI slop.
 */
export function distinctComponentKinds(kindsArray) {
  if (!Array.isArray(kindsArray)) return 0;
  return new Set(kindsArray).size;
}

/**
 * Which stateful widget the render has, if any. First true wins, in
 * this priority order: option-grid, accordion, tabs.
 * Teardown §6.4 (proposal 4): at least one stateful widget — Arunika's
 * booking option grids + FAQ accordion vs Senja's native <select>, the
 * least tactile control on the web.
 */
export function detectStatefulWidget(flags) {
  const f = flags ?? {};
  if (f.hasOptionGrid) return 'option-grid';
  if (f.hasAccordion) return 'accordion';
  if (f.hasTabs) return 'tabs';
  return null;
}

/**
 * Normalise text for comparison: lowercase, non-alphanumerics to spaces,
 * collapse whitespace. Kept identical to the normalise() in
 * qa-commercial.mjs — the two implementations must agree, or a string
 * that passes in one script fails in the other.
 */
export function normaliseText(s) {
  return String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}
