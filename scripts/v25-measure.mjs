/**
 * v25-measure.mjs — ADES v2.5 pure measurement helpers.
 *
 * Pure, importable, NO browser, NO side effects. Used by qa-site.mjs and
 * qa-commercial.mjs (Node side: the in-page collectors feed these helpers
 * plain data) and unit-tested in test/measure-v25.test.mjs. The in-page
 * collectors in qa-site.mjs / qa-commercial.mjs feed these helpers plain
 * data; the helpers never touch the DOM.
 *
 * Every helper cites the owner verdict it implements (verdict #14,
 * 2026-12-03: Pangkas Senja v2.4 scores 7.5/10 — structure/layout/rhythm
 * now good, but the hero is weak visually, business character is absent,
 * and the site does not feel alive; the Remotion + Higgsfield research
 * found the alive feel comes from free open-source web tech — ScrollTrigger
 * advanced patterns first, then Lenis, then CSS scroll-driven animations,
 * then one WebGL signature per build, OGL first).
 */

/**
 * True if a scrubbed element actually scrubbed: its computed transform or
 * its opacity differs between two scroll positions. `before` / `after`
 * are { transform, opacity } as read from getComputedStyle. A scrub that
 * moves 1px still counts — the gate is "it moves", not "it moves a lot";
 * the size of the move is the builder's judgment (and the critic's), not
 * a number in this file. `transform: none` vs `transform: none` is not a
 * scrub; an element whose transform never changes is a static element
 * wearing a data-scrub marker.
 */
export function scrubChanged(before, after) {
  if (!before || !after) return false;
  if (before.transform !== after.transform) return true;
  const o0 = Number(before.opacity);
  const o1 = Number(after.opacity);
  if (Number.isFinite(o0) && Number.isFinite(o1) && Math.abs(o1 - o0) > 0.01) return true;
  return false;
}

/**
 * True if a pinned element actually pinned: among the collected samples
 * [{ scrollY, top }] there are two samples whose viewport top is the same
 * (within 1.5px — sub-pixel rounding on a sticky/fixed element is noise,
 * not movement) while the page scrolled by at least 100px between them.
 * A position:sticky top:0 band holds top 0 through its whole range; a
 * GSAP ScrollTrigger pin holds its fixed top the same way. An element
 * that merely scrolls with the page never repeats a top at a different
 * scrollY.
 */
export function pinHeld(samples) {
  if (!Array.isArray(samples) || samples.length < 2) return false;
  for (let i = 0; i < samples.length; i++) {
    for (let j = i + 1; j < samples.length; j++) {
      const a = samples[i];
      const b = samples[j];
      if (typeof a?.top !== 'number' || typeof b?.top !== 'number') continue;
      if (typeof a?.scrollY !== 'number' || typeof b?.scrollY !== 'number') continue;
      if (Math.abs(b.scrollY - a.scrollY) >= 100 && Math.abs(b.top - a.top) <= 1.5) return true;
    }
  }
  return false;
}

/**
 * True if cumulative layout shift over a scroll pass is within the
 * "good" line: CLS < 0.1 (the web-vitals threshold). Scrub/pin move
 * things with transforms, never with layout — a scrub that animates
 * `top`/`height`/`margin` shifts layout and fails here. The CLS value
 * comes from a PerformanceObserver('layout-shift') installed before the
 * page loads, summed over entries with hadRecentInput === false (a
 * shift within 500ms of a user input is excluded by the spec — the
 * harness scrolls programmatically, so hadRecentInput is false
 * throughout a clean pass).
 */
export function layoutShiftOk(cls, threshold = 0.1) {
  return typeof cls === 'number' && Number.isFinite(cls) && cls < threshold;
}

/**
 * True if Lenis is OFF under prefers-reduced-motion, from the observables
 * qa-site measures in a reduced-motion context: the <html> element must
 * carry no Lenis class (a running Lenis adds `lenis lenis-smooth`), and a
 * programmatic scrollTo must land immediately (a running Lenis smooths
 * even programmatic scrolls, so scrollY lags the target). Both must hold:
 * no class alone could mean Lenis initialised without classes, and an
 * immediate scroll alone could mean Lenis failed to load at all — the
 * pair is the behaviour, not the paperwork.
 */
export function lenisOffUnderReducedMotion(obs) {
  if (!obs) return false;
  const { hasLenisClass, scrollImmediate } = obs;
  return hasLenisClass === false && scrollImmediate === true;
}

/**
 * True if the WebGL fallback renders: the fallback image is visible
 * (complete, naturalWidth > 0, non-zero box, opacity > 0) AND the page
 * produced zero JS errors while loading with WebGL disabled. A fallback
 * that loads but throws in the WebGL init path is not a fallback — it is
 * a broken page that happens to show a picture.
 */
export function webglFallbackVisible(obs) {
  if (!obs) return false;
  const { fallbackVisible, jsErrors } = obs;
  return fallbackVisible === true && jsErrors === 0;
}

/**
 * True if a measured motion count fits the declared budget cap: pinned
 * elements <= maxPinnedSections, WebGL canvases <= maxWebGL, horizontal
 * sections <= maxHorizontalSections. The validator counts the same
 * markers in index.html text; QA counts them in the live DOM — the two
 * counts must agree, and both must fit the cap.
 */
export function withinBudget(count, cap) {
  return typeof count === 'number' && typeof cap === 'number'
    && Number.isInteger(count) && Number.isInteger(cap)
    && count >= 0 && count <= cap;
}

/**
 * Count attribute markers in page source text — the validator's
 * declaration-side count, shared so the definition cannot drift between
 * the validator and the tests. `attr` is the attribute name without a
 * value ('data-pin', 'data-webgl', 'data-horizontal'). The \b keeps
 * data-pin from matching data-pinned; the =" keeps data-webgl=" from
 * matching data-webgl-fallback=" (the fallback is counted separately,
 * never as a canvas).
 */
export function countAttributeMarkers(html, attr) {
  if (typeof html !== 'string') return 0;
  // HTML comments are stripped first: a marker named in a comment is
  // documentation, not an element.
  const text = html.replace(/<!--[\s\S]*?-->/g, '');
  if (attr === 'data-webgl') return (text.match(/data-webgl="/g) || []).length;
  const re = new RegExp(`${attr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
  return (text.match(re) || []).length;
}
