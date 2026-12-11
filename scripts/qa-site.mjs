#!/usr/bin/env node
/**
 * qa-site.mjs — ADES-Muse v1 rendered QA
 *
 * Renders a built site in live Chromium and measures what can be measured.
 * It does not judge taste. It reports only what the render proved.
 *
 * Usage: node scripts/qa-site.mjs <site-dir> [--url <file path or URL override>] [--closed-day <weekday>]
 *   <site-dir> must contain index.html. Screenshots + qa.json are written to
 *   <site-dir>/qa/.
 *   --closed-day is the business's closed weekday in Indonesian
 *   (senin|selasa|rabu|kamis|jumat|sabtu|minggu), default senin. The form
 *   driver tests THAT day's rejection and the next open day's acceptance —
 *   a script that hard-codes Monday fails a correct Sunday-closing site
 *   (caught live 2026-12-01 on a Roda Pagi fixture).
 *
 * What it checks (all at widths 320 / 360 / 390 / 640 / 768 / 900 / 1024 / 1280 / 1440 / 1920):
 *   - horizontal overflow (innerWidth vs scrollWidth), console errors,
 *     failed requests, external requests (anything not the local file).
 *     External requests are RECORDED, not findings: since v2.2 (owner
 *     decision 2026-12-02, "bebas pakai CDN apa aja asal ada fallback")
 *     any CDN is allowed, declared in the contract with a fallback.
 *     Declaration + fallback are the validator's job; this script only
 *     records what the render actually requested. A FAILED external
 *     request is still MAJOR — a CDN that 404s still fails.
 *   - blocked-external run (v2.2): the same page re-loaded at 1440px and
 *     390px with every http(s) request aborted (file:/data:/blob: still
 *     allowed). The hero must stay visible, the form (if the normal run
 *     had one) must stay present and visible, with no page/console errors
 *     and no overflow. A site that dies when the CDN dies FAILS. Results
 *     in report.blockedExternal; local fallback requests are recorded by
 *     basename only (qa-site does NOT read the contract — the validator
 *     owns matching basenames to declared fallbacks). Amendment
 *     (2026-12-02, verified live): the harness's own route.abort() calls
 *     surface in the console as "Failed to load resource: net::ERR_FAILED"
 *     for every aborted request, so the blocked run IGNORES console errors
 *     starting with "Failed to load resource" — without this filter no CDN
 *     page could ever pass, however good its fallback is. Genuine page
 *     failures still surface via pageerror events, page-authored
 *     console.error() calls, and the normal sweep's failed-request check.
 *   - every <img> / inline-SVG image actually loaded (naturalWidth > 0)
 *   - contrast of every visible text node from COMPUTED styles against its
 *     effective background AS RENDERED (see effectiveBackground() below)
 *   - layout rules: min side gutter >= 16px at <= 390px (header brand,
 *     kicker, H1); no overlapping visible text elements; touch targets
 *     >= 44px for links/buttons/controls; body line length <= ~75ch
 *   - axe-core (injected from node_modules) — reported as a FLOOR, never as
 *     a verdict: axe catches ~57% of accessibility issues by volume
 *   - golden screenshots (viewport + full-page at 390 and 1440) and
 *     accessibility-tree (aria) snapshots at 390 and 1440
 *   - the pre-order/booking form, if present, driven live: empty submit,
 *     invalid input, closed-day behaviour (the weekday from --closed-day),
 *     an open-day positive control (a working day MUST confirm), and
 *     multi-item totals — or, for a service-select form, the live price
 *     must match the selected service. The page's own claims are the
 *     oracle — e.g. if the hero says the shop is closed on Sunday, the
 *     form must not confirm a Sunday booking.
 *
 * Exit 1 if any CRITICAL or MAJOR finding; 0 otherwise (MINOR findings
 * alone do not fail the build — they are listed for the owner).
 *
 * Rendered-audit gates (--rendered-audit, ACFIX A3/A5 — see
 * docs/qa/rendered-audit.md): at every width, exactly one H1 and the
 * section count; computed type floors by role (body >= 15px, control /
 * navigation >= 13px, compact metadata >= 11px, disclosures >= 13px —
 * the shared gate's classifier, with the data-qa-role override and
 * Muse's label-style rule for uppercase tracked kickers); contrast
 * re-measured at every width with a minimum of 20 measurable samples
 * per width and zero skipped; focused-control contrast at 390 / 768 /
 * 1440; and the mobile-navigation interaction (open / focus first link /
 * Escape / close by link) at 390px when a menu toggle exists. When the
 * flag is on, the per-width contrast pass supersedes the single 1440px
 * contrast check below (same measurement, wider coverage — the 1440px
 * result is reported once, not twice). Without the flag, none of these
 * gates run and the script behaves exactly as before: the existing
 * fixtures predate the floors and would fail them, so the gates are
 * opt-in until the fixtures are brought up to the floors (owner
 * decision — do not weaken the floors to fit the fixtures).
 *
 * Graceful degradation: if Chromium cannot launch (missing browser binary,
 * no display in a headless environment, sandbox failure), the script does
 * NOT fake a render. It runs static checks only (index.html exists,
 * external references recorded by text scan, form presence), writes qa.json with
 * rendered: false and every rendered check NOT_VERIFIED, prints the exact
 * error, and exits 1.
 *
 * LIMITS, stated honestly (see also docs/what-ten-looks-like.md):
 *   - Contrast against a background IMAGE (photo/SVG under text) cannot be
 *     computed exactly from styles alone — the script measures against the
 *     element's background-colour fallback and marks those pairs
 *     verified: false. A human must look at the render.
 *   - Gradient backgrounds are reduced to their DARKEST stop (the
 *     conservative choice for text legibility).
 *   - Translucent panels are composited over ancestor backgrounds only
 *     until the first opaque colour; anything under an image is unknown.
 *   - Screen-reader behaviour and real-device rendering are NOT tested
 *     here. Reduced-motion is tested ONLY for the Lenis gate (v2.5):
 *     whether smooth scroll switches off under prefers-reduced-motion.
 *     Keyboard walkthrough is partial (Tab order is exercised only for
 *     the skip link and the form).
 *
 * v2.4 adds (owner verdicts #11–#13, all 5/10 or worse vs Arunika 8/10,
 * RENDER side), active when the contract has schemaVersion 2.4 OR --v24
 * is passed; when active the v2.3 gates run too (v2.4 includes v2.3):
 *   - column balance (the v2.4 empty-field fix): for each row of
 *     side-by-side columns in a section, the shortest column's content
 *     height over the tallest, at 1440px. The v2.3 vertical-span
 *     emptyFieldRatio is still REPORTED but no longer GATES under --v24 —
 *     it measured the span of content in the section, not whether a
 *     column sits empty beside a full one (verdict #13, defect D2: R2's
 *     booking row is 0.38, the rematch's 0.35; Arunika's worst real row
 *     is 0.51). Default threshold 0.45, declared per section as
 *     sections[].minColumnBalance (validator range 0.4–0.9).
 *   - booking summary order (verdict #13, defect D3): at 390px, in the
 *     booking section (the contract's hero.primaryCTA.destination), if a
 *     summary element and a booking action both exist and are visible,
 *     the summary's top must be above the action's top — the visitor
 *     must see what they booked before the button that books it. R2's
 *     summary sits 151px BELOW its submit at 390px. No summary or no
 *     action: NOT_APPLICABLE, recorded, not a finding.
 * Row density was investigated and LEFT OUT (no threshold passes the
 * reference while failing a known-bad case — the definition double-counts
 * side-by-side content); form-state defects D4 (two date formats) and D5
 * ("JAM 09.00" claimed before a date is chosen) are too specific to
 * generalise honestly and are left out too. A missing gate reported
 * honestly beats a faked one.
 *
 * v2.5 adds (owner verdict #14, 2026-12-03: Pangkas Senja v2.4 scores
 * 7.5/10 — structure/layout/rhythm now good, but the site does not feel
 * alive; RENDER side), active when the contract has schemaVersion 2.5 OR
 * --v25 is passed; when active the v2.4 (and v2.3) gates run too (v2.5
 * includes v2.4):
 *   - Lenis OFF under prefers-reduced-motion: in a reduced-motion
 *     context the page must carry no Lenis class on <html> and a
 *     programmatic scrollTo must land immediately (a running Lenis
 *     smooths even programmatic scrolls). Applies only when the
 *     contract enables Lenis; otherwise NOT_APPLICABLE.
 *   - WebGL fallback renders: the page re-loaded over file:// in a
 *     Chromium launched with --disable-webgl --disable-webgl2 (a real
 *     disable — getContext('webgl') returns null, verified 2026-12-03).
 *     The [data-webgl-fallback] image must be visible, with zero JS
 *     errors. Applies only when the contract declares a WebGL library;
 *     otherwise NOT_APPLICABLE.
 *   - Scroll pass: the page scrolled top to bottom at 1440px in 400px
 *     steps. Scrub/pin must produce NO horizontal overflow at any step
 *     (the existing overflow check, re-measured while scrolling) and NO
 *     layout shift (cumulative layout shift from a PerformanceObserver
 *     installed before load, reset after settle so load shifts do not
 *     count, must stay < 0.1 — the web-vitals "good" line). Scrub/pin
 *     move things with transforms, never with layout.
 * The scrub-scrubs / pin-pins / motion-budget gates live in
 * qa-commercial --v25, which owns the scroll-pass measurements. The
 * reduced-motion + no-JS guards from v1.2 stay mandatory (the validator
 * still enforces the prefers-reduced-motion guard in index.html).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  countCssRules,
  hasSpringEasing,
  kickerMeetsLabelSpec,
  sectionSignature,
  emptyFieldRatio,
  distinctComponentKinds,
  detectStatefulWidget,
  normaliseText,
} from './v23-measure.mjs';
import { columnBalance } from './v24-measure.mjs';
import { auditV27NoneMode } from './v27-motion-policy.mjs';
import {
  lenisOffUnderReducedMotion,
  webglFallbackVisible,
  layoutShiftOk,
} from './v25-measure.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Flush stdout/stderr before exiting. console.log to a pipe is async, and
// process.exit() discards queued writes — reproduced 2026-12-02 on the
// v2.3 validator: 3/30 parallel runs lost the ENTIRE stdout (0 FAIL lines,
// exit 1, verdict on stderr only), which made npm test flake. The empty
// write's callback fires after the queued output drains; only then do we
// exit, with the same code.
function exitAfterFlush(code) {
  process.exitCode = code;
  let pending = 2;
  const done = () => { if (--pending === 0) process.exit(code); };
  process.stdout.write('', done);
  process.stderr.write('', done);
}

// 1920 added 2026-12-01: the owner's monitor is 1920 wide, and a hero defect
// (photo overflowing its figure) was only visible at 1920 — the sweep must
// cover the screen the verdict is given on.
// 360 / 640 / 900 added 2026-12-05 (rank 6, ACFIX A3): the shared gate's
// 9-width matrix is 320–1440 in nine steps; Muse keeps 1920 (owner's
// monitor — a hero defect was only visible at 1920, 2026-12-01), so the
// sweep is ten widths. Every existing sweep check (overflow, console,
// requests) now runs at the ACFIX widths too — the matrix is the sweep,
// not a second pass.
const WIDTHS = [320, 360, 390, 640, 768, 900, 1024, 1280, 1440, 1920];
const GUTTER_MIN_PX = 16;
const TOUCH_MIN_PX = 44;
const LINE_LENGTH_MAX_CH = 75;
// Settle time before contrast/layout/axe measurements. Load-in animations must
// finish first: axe blends mid-fade opacity into its contrast computation (a
// fading CTA fails even though its resting state passes), and translated
// elements shift the rects the layout checks measure. 1200ms covers a ~0.9s
// hero load-in with margin; the width sweep and screenshots measure later
// states and keep their own waits.
const SETTLE_MS = 1200;

const findings = []; // { severity, area, message, evidence }
function addFinding(severity, area, message, evidence = '') {
  findings.push({ severity, area, message, evidence });
}

// ------------------------------------------------------------------ WCAG math
function srgbToLin(c) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}
function luminance([r, g, b]) {
  return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
}
function ratio(rgbA, rgbB) {
  const l1 = luminance(rgbA);
  const l2 = luminance(rgbB);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

// ------------------------------------------------------------ in-page helpers
/**
 * Injected into the page. Returns, for every visible leaf text element:
 *   { text, color, fontSizePx, fontWeight, background: { rgb, source, image },
 *     threshold, ratio, pass }
 *
 * effectiveBackground(el) walks up the ancestor chain compositing
 * background-color layers (rgba alpha over the layer below) and, for
 * linear-gradient backgrounds, takes the DARKEST colour stop. If it hits a
 * background-image with a url() (a real image under the text), it stops and
 * marks image: true — the ratio is then computed against the colour fallback
 * only, and the pair is flagged verified: false (see LIMITS above).
 * getComputedStyle is the only source of truth; token hexes are never used.
 */
const MEASURE_CONTRAST = `(() => {
  const parseRgb = (s) => {
    const m = s.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const parts = m[1].split(',').map((x) => parseFloat(x));
    return { rgb: parts.slice(0, 3), alpha: parts.length > 3 ? parts[3] : 1 };
  };
  const lum = ([r, g, b]) => {
    const f = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const darkestStop = (gradient) => {
    // linear-gradient(... , #hex 0%, rgb(...) 50%, ...) — collect colour stops.
    const stops = [];
    const re = /(#[0-9a-fA-F]{3,6}|rgba?\\([^)]+\\))/g;
    let m;
    while ((m = re.exec(gradient))) {
      if (m[1].startsWith('#')) {
        const h = m[1].length === 4 ? '#' + [...m[1].slice(1)].map((c) => c + c).join('') : m[1];
        stops.push([parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
      } else {
        const p = parseRgb(m[1]);
        if (p) stops.push(p.rgb);
      }
    }
    if (!stops.length) return null;
    return stops.reduce((a, b) => (lum(a) <= lum(b) ? a : b));
  };
  const composite = (top, bottom) => {
    // top: {rgb, alpha} over opaque bottom rgb.
    const a = top.alpha;
    return top.rgb.map((v, i) => Math.round(v * a + bottom[i] * (1 - a)));
  };
  const effectiveBackground = (el) => {
    // Returns { rgb, source, image }. Walks up until an opaque colour is found.
    let node = el;
    let acc = null; // accumulated translucent colour on top
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      const img = cs.backgroundImage || '';
      if (/url\\(/.test(img)) {
        // A real image sits under this text. Fall back to the colour layer
        // (if any) and mark the pair unverified — see LIMITS.
        const base = acc ? acc.rgb : [255, 255, 255];
        return { rgb: base, source: 'image background (url) — ratio vs colour fallback only', image: true };
      }
      const grad = img.match(/linear-gradient\\([^)]*\\)/)?.[0];
      if (grad) {
        const dark = darkestStop(grad);
        if (dark) {
          const base = acc ? composite(acc, dark) : dark;
          return { rgb: base, source: 'darkest stop of linear-gradient' + (acc ? ' (translucent panel composited over it)' : ''), image: false };
        }
      }
      const bg = parseRgb(cs.backgroundColor);
      if (bg && bg.alpha > 0) {
        if (bg.alpha >= 1) {
          const base = acc ? composite(acc, bg.rgb) : bg.rgb;
          return { rgb: base, source: 'opaque background-color' + (acc ? ' (translucent panel composited over it)' : ''), image: false };
        }
        acc = acc ? { rgb: composite(acc, bg.rgb), alpha: 1 } : bg;
      }
      node = node.parentElement;
    }
    const base = acc ? acc.rgb : [255, 255, 255];
    return { rgb: base, source: 'page default (white)', image: false };
  };
  const isVisible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
    if (parseFloat(cs.fontSize) <= 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  let el;
  while ((el = walker.nextNode())) {
    // Leaf text elements only: elements with a direct non-empty text node.
    const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!directText || !isVisible(el)) continue;
    const cs = getComputedStyle(el);
    const color = parseRgb(cs.color);
    if (!color) continue;
    const fontSize = parseFloat(cs.fontSize);
    const weight = parseInt(cs.fontWeight, 10) || 400;
    const large = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
    const threshold = large ? 3 : 4.5;
    const bg = effectiveBackground(el);
    const l1 = lum(color.rgb), l2 = lum(bg.rgb);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    const r = Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
    out.push({
      text: el.textContent.trim().slice(0, 60),
      color: cs.color, fontSizePx: fontSize, fontWeight: weight,
      size: large ? 'large' : 'normal', threshold,
      background: { rgb: bg.rgb, source: bg.source, image: bg.image },
      ratio: r, pass: r >= threshold, verified: !bg.image,
    });
  }
  return out;
})()`;

/** Bounding-box overlap between visible text elements (ancestor pairs excluded). */
const MEASURE_OVERLAP = `(() => {
  const els = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  let el;
  while ((el = walker.nextNode())) {
    const directText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!directText) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    // Inline elements are skipped: getBoundingClientRect() on an inline
    // element returns the union box of its line boxes, which overlaps its
    // neighbours by construction — a false positive, not a layout defect.
    if (cs.display === 'inline') continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    els.push({ el, text: el.textContent.trim().slice(0, 40), rect: { x: r.x, y: r.y, w: r.width, h: r.height } });
  }
  const overlaps = [];
  for (let i = 0; i < els.length; i++) {
    for (let j = i + 1; j < els.length; j++) {
      const a = els[i], b = els[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const ox = Math.max(0, Math.min(a.rect.x + a.rect.w, b.rect.x + b.rect.w) - Math.max(a.rect.x, b.rect.x));
      const oy = Math.max(0, Math.min(a.rect.y + a.rect.h, b.rect.y + b.rect.h) - Math.max(a.rect.y, b.rect.y));
      const area = ox * oy;
      const smaller = Math.min(a.rect.w * a.rect.h, b.rect.w * b.rect.h);
      if (area > 0.25 * smaller) {
        overlaps.push({ a: a.text, b: b.text, overlapAreaPx2: Math.round(area) });
      }
    }
  }
  return overlaps;
})()`;

/** Touch targets + line lengths, measured from layout. */
const MEASURE_LAYOUT = `(() => {
  const touch = [];
  const candidates = [...document.querySelectorAll('button, input, select, textarea, a')];
  for (const el of candidates) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    // Inline text links are not controls; only check buttons, form fields,
    // and links styled as buttons (nav/header/form, or a btn/cta class).
    const isControl = ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
    const looksLikeButton = el.tagName === 'A' && (
      /btn|cta|button/i.test(el.className) || el.closest('header, nav, form'));
    if (!isControl && !looksLikeButton) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    touch.push({
      tag: el.tagName.toLowerCase(), label: (el.textContent || el.value || el.placeholder || '').trim().slice(0, 40),
      widthPx: Math.round(r.width), heightPx: Math.round(r.height),
      pass: r.width >= 44 && r.height >= 44,
    });
  }
  const lines = [];
  for (const el of document.querySelectorAll('p, li, td, dd, blockquote, figcaption')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0) continue;
    const fontPx = parseFloat(cs.fontSize);
    if (fontPx <= 0) continue;
    // Average character width ~0.5em for proportional text — an estimate, not a count.
    const estChars = Math.round(r.width / (fontPx * 0.5));
    if (estChars > 75) {
      lines.push({ text: el.textContent.trim().slice(0, 50), widthPx: Math.round(r.width), fontPx, estChars });
    }
  }
  return { touch, lines };
})()`;

/** Rendered-audit type floors (ACFIX A3, shared gate lib.mjs
 * classifyTypographyRole + TYPOGRAPHY_FLOORS, ported). One Muse
 * adaptation: a BODY-tag element that is label-styled (uppercase +
 * letter-spacing >= 0.12em — Muse's own kicker label spec, v2.3) is
 * METADATA, not BODY. The shared gate has no such rule and would flag
 * every 12px kicker as a body violation; ACFIX's own audit avoided the
 * same trap with site-specific selectors. Builders can also mark any
 * element explicitly with data-qa-role="body|control|metadata|
 * disclosure". Headings carry no role — display type is fluid, and the
 * v2.3 H1-weight gate covers the H1. Returns the H1 count, the section
 * count, per-role sample counts, and every sub-floor instance. */
const MEASURE_TYPE_FLOORS = `(() => {
  const FLOORS = { BODY: 15, CONTROL: 13, METADATA: 11, DISCLOSURE: 13 };
  const classify = (tag, attrs, cs) => {
    const override = String(attrs['data-qa-role'] || '').toLowerCase();
    if (override === 'body') return 'BODY';
    if (override === 'control') return 'CONTROL';
    if (override === 'metadata' || override === 'compact-metadata') return 'METADATA';
    if (override === 'disclosure') return 'DISCLOSURE';
    if (['summary', 'details'].includes(tag)) return 'DISCLOSURE';
    if (['button', 'input', 'select', 'textarea'].includes(tag) || ['button', 'menuitem', 'tab'].includes(attrs.role)) return 'CONTROL';
    if (tag === 'a' && attrs.inNavigation) return 'CONTROL';
    if (['small', 'time', 'figcaption'].includes(tag)) return 'METADATA';
    if (['p', 'li', 'label', 'blockquote', 'dt', 'dd'].includes(tag)) {
      const fs = parseFloat(cs.fontSize) || 0;
      if (cs.textTransform === 'uppercase' && fs > 0 && (parseFloat(cs.letterSpacing) || 0) >= 0.12 * fs) return 'METADATA';
      return 'BODY';
    }
    return null;
  };
  const counts = {};
  const violations = [];
  let total = 0;
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) <= 0 || r.width <= 0 || r.height <= 0) continue;
    const tag = el.tagName.toLowerCase();
    const attrs = {
      'data-qa-role': el.getAttribute('data-qa-role'),
      role: el.getAttribute('role'),
      inNavigation: Boolean(el.closest('nav,[role="navigation"]')),
    };
    const role = classify(tag, attrs, cs);
    if (!role) continue;
    const text = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' ').replace(/\\s+/g, ' ').trim()
      || (['input', 'textarea'].includes(tag) ? el.getAttribute('aria-label') || el.placeholder || el.value : el.getAttribute('aria-label') || '');
    if (!text) continue;
    const fontSize = Number.parseFloat(cs.fontSize);
    counts[role] = (counts[role] || 0) + 1;
    total++;
    if (fontSize < FLOORS[role]) {
      violations.push({ role, fontSize, required: FLOORS[role], tag, text: text.slice(0, 80) });
    }
  }
  return {
    h1Count: document.querySelectorAll('h1').length,
    sectionCount: document.querySelectorAll('section').length,
    counts, total, violations,
  };
})()`;

/** Focused-element contrast (shared gate runner.mjs focused-control
 * pass, narrowed): the shared gate re-samples the whole page per
 * focused control; this measures only the element that actually changed
 * state — the focused element itself — against its effective background
 * (same compositing rules as MEASURE_CONTRAST: alpha layers composited,
 * linear-gradient reduced to its darkest stop, a real image under the
 * text marks the pair unverified). Returns null when nothing is focused
 * or the focused element has no text. */
const MEASURE_FOCUSED_CONTRAST = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const parseRgb = (s) => {
    const m = s.match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const parts = m[1].split(',').map((x) => parseFloat(x));
    return { rgb: parts.slice(0, 3), alpha: parts.length > 3 ? parts[3] : 1 };
  };
  const lum = ([r, g, b]) => {
    const f = (c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const composite = (top, bottom) => {
    const a = top.alpha;
    return top.rgb.map((v, i) => Math.round(v * a + bottom[i] * (1 - a)));
  };
  const darkestStop = (gradient) => {
    const stops = [];
    const re = /(#[0-9a-fA-F]{3,6}|rgba?\\([^)]+\\))/g;
    let m;
    while ((m = re.exec(gradient))) {
      if (m[1].startsWith('#')) {
        const h = m[1].length === 4 ? '#' + [...m[1].slice(1)].map((c) => c + c).join('') : m[1];
        stops.push([parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
      } else {
        const p = parseRgb(m[1]);
        if (p) stops.push(p.rgb);
      }
    }
    if (!stops.length) return null;
    return stops.reduce((a, b) => (lum(a) <= lum(b) ? a : b));
  };
  const effectiveBackground = (target) => {
    let node = target;
    let acc = null;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      const img = cs.backgroundImage || '';
      if (/url\\(/.test(img)) return { rgb: acc ? acc.rgb : [255, 255, 255], image: true };
      const grad = img.match(/linear-gradient\\([^)]*\\)/)?.[0];
      if (grad) {
        const dark = darkestStop(grad);
        if (dark) return { rgb: acc ? composite(acc, dark) : dark, image: false };
      }
      const bg = parseRgb(cs.backgroundColor);
      if (bg && bg.alpha > 0) {
        if (bg.alpha >= 1) return { rgb: acc ? composite(acc, bg.rgb) : bg.rgb, image: false };
        acc = acc ? { rgb: composite(acc, bg.rgb), alpha: 1 } : bg;
      }
      node = node.parentElement;
    }
    return { rgb: acc ? acc.rgb : [255, 255, 255], image: false };
  };
  const cs = getComputedStyle(el);
  const color = parseRgb(cs.color);
  if (!color) return null;
  const text = (el.textContent || el.value || el.placeholder || el.getAttribute('aria-label') || '').trim().slice(0, 80);
  if (!text) return null;
  const fontSize = parseFloat(cs.fontSize);
  const weight = parseInt(cs.fontWeight, 10) || 400;
  const large = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700);
  const threshold = large ? 3 : 4.5;
  const bg = effectiveBackground(el);
  const l1 = lum(color.rgb), l2 = lum(bg.rgb);
  const ratio = Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
  return { label: text, tag: el.tagName.toLowerCase(), fontSize, fontWeight: weight, ratio, threshold, pass: ratio >= threshold, verified: !bg.image };
})()`;

/** Gutter at a narrow width: header brand, kicker, H1 left edges. */
const MEASURE_GUTTER = `(() => {
  const firstVisibleText = (root) => {
    if (!root) return null;
    // Prefer the brand element itself; otherwise the first LEAF text element.
    // (A wrapper div's rect starts at the viewport edge even when its padded
    // content does not — measuring the wrapper was a false positive.)
    const brand = root.querySelector('[class*="brand"]');
    if (brand && brand.textContent.trim()) {
      const r = brand.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return { text: brand.textContent.trim().slice(0, 40), leftPx: Math.round(r.left) };
    }
    const els = root.querySelectorAll('a, b, strong, span, div, p');
    for (const el of els) {
      if (!el.textContent.trim()) continue;
      // Skip containers: an element whose text comes from a descendant.
      const child = [...el.querySelectorAll('a, b, strong, span, div, p')].find((c) => c.textContent.trim());
      if (child) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return { text: el.textContent.trim().slice(0, 40), leftPx: Math.round(r.left) };
    }
    return null;
  };
  const header = document.querySelector('header');
  const brand = firstVisibleText(header);
  const kickerEl = document.querySelector('[class*="kicker"], [class*="eyebrow"]')
    || [...document.querySelectorAll('p, span, div')].find((e) => /kicker|eyebrow/i.test(e.className));
  const h1 = document.querySelector('h1');
  const h1r = h1 ? h1.getBoundingClientRect() : null;
  return {
    brand: brand ?? { text: '(not found)', leftPx: null },
    kicker: kickerEl ? { text: kickerEl.textContent.trim().slice(0, 40), leftPx: Math.round(kickerEl.getBoundingClientRect().left) } : { text: '(not found)', leftPx: null },
    h1: h1 ? { text: h1.textContent.trim().slice(0, 40), leftPx: Math.round(h1r.left) } : { text: '(not found)', leftPx: null },
  };
})()`;

/** v2.3 measurement (teardown §6, proposals 2/3/4/6): one pass over the
 * render at 1440px. CSS text is extracted here and COUNTED in Node
 * (v23-measure.mjs) — the page only hands over strings. Per section:
 * kicker (class-based, or a label-style element above the section's
 * first heading), structural signature inputs, the content box (union of
 * content-bearing leaf rects — wrappers are excluded, or a stretched
 * flex/grid wrapper would report the whole section as "content"), and
 * the component kinds present. A label-style kicker must sit ABOVE the
 * section's first heading: Senja's "BUKA SELASA–MINGGU" small line sits
 * BELOW its H1, so it is a time label, not a kicker (teardown §2: Senja
 * has no kicker in any section). */
const MEASURE_V23 = `(() => {
  const isVisible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const hasDirectText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  // (a) CSS text: every same-origin stylesheet's rules. <style> tags
  // are already in document.styleSheets — reading their textContent
  // as well would count every inline rule TWICE (the fixture proved
  // this: 12 hover rules read as 24). Cross-origin sheets throw on
  // cssRules — skipped, not fatal.
  let cssText = '';
  for (const sheet of document.styleSheets) {
    try { for (const rule of sheet.cssRules) cssText += rule.cssText + '\\n'; } catch (e) { /* cross-origin sheet */ }
  }
  // (b) Persistent-motion element: a marquee/ticker whose CSS animation runs.
  const pmEl = [...document.querySelectorAll('.marquee-track, [class*="marquee"], [class*="ticker"]')]
    .find((el) => getComputedStyle(el).animationName !== 'none');
  // (c) Stateful-widget flags.
  const widgetFlags = {
    hasOptionGrid: !!document.querySelector('.opt-grid, [data-service], [data-barber], [data-time]'),
    hasAccordion: !!document.querySelector('details, [aria-expanded]'),
    hasTabs: !!document.querySelector('[role="tablist"], [role="tab"]'),
  };
  // (d) H1 weight.
  const h1 = document.querySelector('h1');
  const h1Weight = h1 ? parseInt(getComputedStyle(h1).fontWeight, 10) || 400 : null;
  // (e) Per-section measurement.
  const KIND_SELECTORS = [
    ['badge', '[class*="badge"], [class*="pill"], [class*="tag"]'],
    ['stat', '[class*="stat"]'],
    ['divider', 'hr, [class*="divider"]'],
    ['floating-card', '[class*="floating"], [class*="badge-card"]'],
    ['price-row', '[class*="price"], [class*="svc"], [class*="row"]'],
    ['image', 'img, figure'],
    ['button', 'a.btn, button'],
    ['accordion', 'details, [aria-expanded]'],
    ['option-grid', '.opt-grid, [data-service]'],
    ['ticker', '.marquee-track'],
    ['testimonial', '[class*="testi"]'],
    ['gallery-figure', 'figure'],
    ['form-field', 'input, select, textarea'],
    ['kicker', '[class*="kicker"], [class*="eyebrow"]'],
    ['heading', 'h2, h3'],
  ];
  const CONTENT_TAGS = new Set(['IMG', 'SVG', 'VIDEO', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'FIGURE']);
  const sections = [];
  const secEls = [...document.querySelectorAll('section')];
  secEls.forEach((sec, i) => {
    const secRect = sec.getBoundingClientRect();
    if (secRect.width <= 0 || secRect.height <= 0) return; // hidden section: not judged
    const h2 = sec.querySelector('h2');
    const heading = sec.querySelector('h1, h2, h3');
    const headingTop = heading ? heading.getBoundingClientRect().top : null;
    const name = (h2 ? h2.textContent.trim() : '') || sec.id || sec.getAttribute('aria-label') || sec.className || ('section ' + (i + 1));
    // Visible direct children + first visible child's display, measured
    // at the section's LAYOUT ROOT: sections conventionally wrap their
    // content in a single .wrap/.container div, so counting the
    // section's own children would report 1 for every section and make
    // every signature equal (the fixture proved this: all 7 sections
    // read children:1 before unwrapping). Unwrap single-child text-less
    // containers until the node has != 1 visible element children (or
    // the single child carries text itself — then it IS content, not a
    // wrapper). The signature is about the section's layout, not its
    // wrapper, which is what teardown §2 ("11 blocks, no two alike")
    // actually compares.
    let layoutRoot = sec;
    for (;;) {
      const kids = [...layoutRoot.children].filter(isVisible);
      if (kids.length !== 1) break;
      if (hasDirectText(kids[0])) break;
      layoutRoot = kids[0];
    }
    let childCount = 0;
    let firstChildDisplay = 'none';
    for (const child of layoutRoot.children) {
      if (!isVisible(child)) continue;
      childCount++;
      if (firstChildDisplay === 'none') firstChildDisplay = getComputedStyle(child).display;
    }
    // Kicker: (1) explicit class, first visible match; (2) otherwise the
    // first label-style element (uppercase + tracking >= .12em, with its
    // own text) positioned ABOVE the section's first heading.
    let kicker = null;
    const classKicker = [...sec.querySelectorAll('[class*="kicker"], [class*="eyebrow"]')].find(isVisible);
    if (classKicker) {
      const cs = getComputedStyle(classKicker);
      kicker = { text: classKicker.textContent.trim().slice(0, 80), textTransform: cs.textTransform, letterSpacingPx: parseFloat(cs.letterSpacing) || 0, fontSizePx: parseFloat(cs.fontSize) || 0 };
    } else {
      const walker = document.createTreeWalker(sec, NodeFilter.SHOW_ELEMENT);
      let el;
      while ((el = walker.nextNode())) {
        if (el === sec || !isVisible(el) || !hasDirectText(el)) continue;
        if (heading && heading.contains(el)) continue;
        const cs = getComputedStyle(el);
        const ls = parseFloat(cs.letterSpacing) || 0;
        const fs = parseFloat(cs.fontSize) || 0;
        if (cs.textTransform !== 'uppercase' || fs <= 0 || ls < 0.12 * fs) continue;
        // A label-style element is only a kicker if it sits ABOVE the
        // section's first heading. With no heading there is nothing for
        // it to introduce, so it does not count.
        if (headingTop === null || el.getBoundingClientRect().top >= headingTop) continue;
        kicker = { text: el.textContent.trim().slice(0, 80), textTransform: cs.textTransform, letterSpacingPx: ls, fontSizePx: fs };
        break;
      }
    }
    // One walk over descendants: structure flags, component kinds, content box.
    let hasGrid = false, hasImg = false, hasList = false, hasForm = false;
    const kinds = new Set();
    let contentTop = Infinity, contentBottom = -Infinity;
    const walker = document.createTreeWalker(sec, NodeFilter.SHOW_ELEMENT);
    let el;
    while ((el = walker.nextNode())) {
      if (!isVisible(el)) continue;
      const cs = getComputedStyle(el);
      if (cs.display.includes('grid')) hasGrid = true;
      if (el.tagName === 'IMG' || el.tagName === 'PICTURE') hasImg = true;
      if (el.tagName === 'UL' || el.tagName === 'OL') hasList = true;
      if (el.tagName === 'FORM') hasForm = true;
      for (const [kind, sel] of KIND_SELECTORS) {
        if (el.matches(sel)) kinds.add(kind);
      }
      if (hasDirectText(el) || CONTENT_TAGS.has(el.tagName)) {
        const r = el.getBoundingClientRect();
        if (r.top < contentTop) contentTop = r.top;
        if (r.bottom > contentBottom) contentBottom = r.bottom;
      }
    }
    sections.push({
      name, id: sec.id || '',
      kicker,
      struct: { childCount, hasGrid, hasImg, hasList, hasForm, firstChildDisplay },
      height: Math.round(secRect.height),
      contentTop: Number.isFinite(contentTop) ? Math.round(contentTop - secRect.top) : null,
      contentBottom: Number.isFinite(contentBottom) ? Math.round(contentBottom - secRect.top) : null,
      componentKinds: [...kinds],
    });
  });
  return {
    cssText, persistentMotion: !!pmEl,
    persistentMotionSelector: pmEl ? (pmEl.className || pmEl.tagName) : null,
    widgetFlags, h1Weight, sections,
  };
})()`;

/** v2.4 column-balance measurement (owner verdicts #11–#13, defect D2):
 * one pass over the render at 1440px. For every section — plus the hero
 * when it is not a <section> — find ROWS of side-by-side columns — an element whose >= 2 visible children share
 * approximately the same top (within 4px) with non-overlapping x-ranges —
 * and measure each column's CONTENT height (top of its highest content
 * leaf to bottom of its lowest; a column's own direct text counts, so a
 * text-only column is not empty). A column with NO content leaf at all
 * reports height 0 — the empty navy circle in R2's CTA band is a column
 * with nothing in it, and it must drag the balance to 0, not excuse the
 * row. Balances are computed in Node (v24-measure.mjs columnBalance);
 * the page hands over raw heights plus the substantial-column flags
 * (width >= 10% of the row width AND box height >= 40px — a 10px live
 * dot or a 1px divider is not a "column"). Nested rows are reported
 * too; the Node side takes the WORST balance per section, so a bad
 * booking row cannot hide behind a good button row. */
const MEASURE_V24 = `(() => {
  const isVisible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const hasDirectText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  const CONTENT_TAGS = new Set(['IMG', 'SVG', 'VIDEO', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'FIGURE']);
  // Content height of one column: span of its content leaves (direct
  // text or media/control elements), in page coordinates. A column with
  // no content leaf at all has height 0 (the empty-column case). The
  // column itself is considered first — but ONLY when it carries its own
  // direct text or IS a leaf content element (img, button, ...): a
  // TreeWalker starts at the column's first DESCENDANT, so a bare button
  // or link whose only content is its own direct text would otherwise
  // read as empty. A container column (a div, or a FIGURE whose box is
  // stretched by the grid) must NOT count its own box — its content is
  // its descendants, and counting the stretched box would report a
  // 60px image inside a 427px figure as 427px of content.
  const LEAF_TAGS = new Set(['IMG', 'SVG', 'VIDEO', 'INPUT', 'SELECT', 'TEXTAREA', 'BUTTON']);
  const contentHeight = (col) => {
    let top = Infinity, bottom = -Infinity;
    const consider = (el, isColumn) => {
      if (!isVisible(el)) return;
      const counts = isColumn
        ? (hasDirectText(el) || LEAF_TAGS.has(el.tagName))
        : (hasDirectText(el) || CONTENT_TAGS.has(el.tagName));
      if (!counts) return;
      const r = el.getBoundingClientRect();
      if (r.top < top) top = r.top;
      if (r.bottom > bottom) bottom = r.bottom;
    };
    consider(col, true);
    const walker = document.createTreeWalker(col, NodeFilter.SHOW_ELEMENT);
    let el;
    while ((el = walker.nextNode())) consider(el, false);
    return Number.isFinite(top) ? Math.round(bottom - top) : 0;
  };
  const sections = [];
  // Roots: every <section>, PLUS the hero when it is not a <section>
  // (Arunika's hero is a <div class="hero"> — without this the most
  // balance-critical row on the page would escape the gate entirely).
  // A hero that IS a section is already in the list; it is not added twice.
  const heroEl = document.querySelector('section.hero') || document.querySelector('.hero');
  const roots = [...document.querySelectorAll('section')];
  if (heroEl && heroEl.tagName !== 'SECTION' && !roots.includes(heroEl)) roots.push(heroEl);
  for (const sec of roots) {
    const secRect = sec.getBoundingClientRect();
    if (secRect.width <= 0 || secRect.height <= 0) continue;
    const h2 = sec.querySelector('h2');
    const isHeroRoot = sec === heroEl && sec.tagName !== 'SECTION';
    const name = isHeroRoot ? 'Hero'
      : (h2 ? h2.textContent.trim() : '') || sec.id || sec.getAttribute('aria-label') || sec.className || 'section';
    const rows = [];
    // Every descendant that lays out >= 2 children side by side is a row
    // candidate: children sharing a top (within 4px) with non-overlapping
    // x-ranges. The section's own layout root is included (a section
    // whose direct children are the columns, no wrapper in between).
    const candidates = [sec, ...sec.querySelectorAll('*')];
    for (const parent of candidates) {
      const kids = [...parent.children].filter(isVisible);
      if (kids.length < 2) continue;
      const rects = kids.map((k) => k.getBoundingClientRect());
      // Group children by row: same top within 4px.
      const groups = [];
      for (let i = 0; i < kids.length; i++) {
        const g = groups.find((gg) => Math.abs(rects[i].top - gg.top) <= 4);
        if (g) g.items.push(i); else groups.push({ top: rects[i].top, items: [i] });
      }
      for (const g of groups) {
        if (g.items.length < 2) continue;
        const cols = g.items.map((i) => rects[i]);
        // Side by side means x-ranges do not overlap (a stacked group
        // shares a top only by coincidence of equal heights — it is not
        // a row of columns).
        const sorted = [...cols].sort((a, b) => a.left - b.left);
        let overlap = false;
        for (let i = 1; i < sorted.length; i++) {
          if (sorted[i].left < sorted[i - 1].right - 1) { overlap = true; break; }
        }
        if (overlap) continue;
        const rowWidth = Math.max(...cols.map((r) => r.right)) - Math.min(...cols.map((r) => r.left));
        const heights = g.items.map((i) => {
          const r = rects[i];
          const substantial = rowWidth > 0 && (r.width / rowWidth) >= 0.1 && r.height >= 40;
          return { height: contentHeight(kids[i]), substantial };
        });
        // A row only counts when it has >= 2 substantial columns.
        if (heights.filter((h) => h.substantial).length < 2) continue;
        rows.push({ heights });
      }
    }
    sections.push({ name, id: sec.id || '', rows });
  }
  return { sections };
})()`;

// ---------------------------------------------------------------------- args
const args = process.argv.slice(2);
const siteDir = args[0];
const urlIdx = args.indexOf('--url');
const urlOverride = urlIdx >= 0 ? args[urlIdx + 1] : null;
// Closed weekday, in Indonesian — the day the business does NOT operate.
// Default is Monday (the bakery demo). Roda Pagi closes Sunday:
//   node scripts/qa-site.mjs examples/roda-pagi --closed-day minggu
const CLOSED_DAYS = {
  minggu: { index: 0, name: 'Minggu' },
  senin: { index: 1, name: 'Senin' },
  selasa: { index: 2, name: 'Selasa' },
  rabu: { index: 3, name: 'Rabu' },
  kamis: { index: 4, name: 'Kamis' },
  jumat: { index: 5, name: 'Jumat' },
  sabtu: { index: 6, name: 'Sabtu' },
};
const closedIdx = args.indexOf('--closed-day');
const closedKey = (closedIdx >= 0 ? args[closedIdx + 1] : 'senin')?.toLowerCase();
const CLOSED_DAY = CLOSED_DAYS[closedKey] || CLOSED_DAYS.senin;
// v2.3 gates (teardown §6, proposals 1–6, RENDER side): run when the
// site's visual-contract.json has schemaVersion 2.3 OR --v23 is passed.
// Otherwise they are NOT_APPLICABLE (listed, not counted, exit code
// unchanged). With no contract at all they run on v2.3 defaults.
// v2.4 includes v2.3: when the v2.4 gates are active, the v2.3 gates run too.
const v23Flag = args.includes('--v23');
const v24Flag = args.includes('--v24');
const v25Flag = args.includes('--v25');
// Rendered-audit gates (ACFIX A3/A5): opt-in until the fixtures meet the
// floors — see the header comment and docs/qa/rendered-audit.md.
const renderedAuditFlag = args.includes('--rendered-audit');
if (!siteDir || (urlIdx >= 0 && !urlOverride) || (closedIdx >= 0 && !CLOSED_DAYS[closedKey])) {
  console.error('Usage: node scripts/qa-site.mjs <site-dir> [--url <file path or URL override>] [--closed-day senin|selasa|rabu|kamis|jumat|sabtu|minggu] [--v23] [--v24] [--v25] [--rendered-audit]');
  // Raw process.exit, not exitAfterFlush: one usage line, and execution
  // MUST stop here — a deferred exit would fall through with siteDir
  // unset and crash in resolve().
  process.exit(2);
}
const dir = resolve(siteDir);
const indexPath = join(dir, 'index.html');
const qaDir = join(dir, 'qa');
mkdirSync(qaDir, { recursive: true });

// ------------------------------------------------------- v2.3 activation
// Threshold defaults. A missing field is TWO findings, not a skip:
// (1) a declaration MAJOR ("contract does not declare ...") — the
// operator never approved a threshold for this site; and (2) the
// measured check itself, run against the v2.3 DEFAULT — the default is
// the system's own published floor, not an invented threshold, and the
// render is judged on its own merits. A silent contract must not hide
// a thin render (teardown §6: the whole v2.3 lesson is that gates
// measure the render, not the paperwork). With no contract at all the
// gates run on defaults with no declaration finding. The declaration
// failures are added here, at startup, so they are recorded even on
// the no-Chromium / crash paths (the exit code is 1 there anyway).
const V23_DEFAULTS = {
  maxEmptyFieldRatio: 0.5, minComponents: 3,
  minHoverRules: 10, minTransitionRules: 10,
  displayWeight: 800, labelLetterSpacingEm: 0.12,
};
const v23ContractPath = join(dir, 'visual-contract.json');
let v23Contract = null;
let v23ContractPresent = false;
let v23ContractUnreadable = false;
if (existsSync(v23ContractPath)) {
  v23ContractPresent = true;
  try {
    v23Contract = JSON.parse(readFileSync(v23ContractPath, 'utf8'));
  } catch {
    v23ContractUnreadable = true;
    v23Contract = null;
  }
}
const v27Active = String(v23Contract?.schemaVersion) === '2.7';
const v27NoneMode = v27Active && v23Contract?.motion?.mode === 'none';
const v25Active = v25Flag || !v23ContractPresent
  || String(v23Contract?.schemaVersion) === '2.5' || v27Active;
const v25Reason = !v23ContractPresent
  ? 'no visual-contract.json — v2.5 defaults apply'
  : v23ContractUnreadable
    ? 'visual-contract.json unreadable — v2.5 defaults apply'
    : v25Flag && String(v23Contract?.schemaVersion) !== '2.5'
      ? `--v25 flag passed (contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'})`
      : String(v23Contract?.schemaVersion) === '2.5'
        ? 'contract schemaVersion 2.5'
        : `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'} and no --v25 flag`;
const v24Active = v24Flag || !v23ContractPresent
  || String(v23Contract?.schemaVersion) === '2.4' || v25Active;
const v24Reason = !v23ContractPresent
  ? 'no visual-contract.json — v2.4 defaults apply'
  : v23ContractUnreadable
    ? 'visual-contract.json unreadable — v2.4 defaults apply'
    : v24Flag && String(v23Contract?.schemaVersion) !== '2.4'
      ? `--v24 flag passed (contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'})`
      : String(v23Contract?.schemaVersion) === '2.4'
        ? 'contract schemaVersion 2.4'
        : v25Active
          ? `v2.5 gates active (${v25Reason}) — v2.4 gates run as part of v2.5`
          : `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'} and no --v24 flag`;
const v23Active = v23Flag || !v23ContractPresent
  || String(v23Contract?.schemaVersion) === '2.3' || v24Active;
const v23Reason = !v23ContractPresent
  ? 'no visual-contract.json — v2.3 defaults apply'
  : v23ContractUnreadable
    ? 'visual-contract.json unreadable — v2.3 defaults apply'
    : v23Flag && String(v23Contract?.schemaVersion) !== '2.3'
      ? `--v23 flag passed (contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'})`
      : String(v23Contract?.schemaVersion) === '2.3'
        ? 'contract schemaVersion 2.3'
        : v24Active
          ? `v2.4 gates active (${v24Reason}) — v2.3 gates run as part of v2.4`
          : `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'} and no --v23 flag`;
// Per-threshold resolution: { value, declared }. A threshold is
// "declared" when the contract states it; with no contract every
// threshold is declared-at-default. Per-section thresholds
// (maxEmptyFieldRatio, minComponents) resolve per section by contract
// name match, falling back to the first declared value in the contract.
function v23GlobalThreshold(field) {
  if (v27Active && (field === 'minHoverRules' || field === 'minTransitionRules')) {
    const declaredValue = v23Contract?.motion?.[field];
    return { value: typeof declaredValue === 'number' ? declaredValue : 0, declared: true };
  }
  if (!v23ContractPresent || v23ContractUnreadable) return { value: V23_DEFAULTS[field], declared: true };
  const holder = field === 'minHoverRules' || field === 'minTransitionRules'
    ? v23Contract.motion : field === 'displayWeight' ? v23Contract.type : null;
  if (field === 'labelLetterSpacingEm') {
    const v = v23Contract.type?.label?.letterSpacingEm;
    return typeof v === 'number' ? { value: v, declared: true } : { value: V23_DEFAULTS[field], declared: false };
  }
  const v = holder?.[field];
  return typeof v === 'number' ? { value: v, declared: true } : { value: V23_DEFAULTS[field], declared: false };
}
function v23SectionThreshold(field, sectionName, sectionId) {
  if (!v23ContractPresent || v23ContractUnreadable) return { value: V23_DEFAULTS[field], declared: true };
  const entries = Array.isArray(v23Contract.sections) ? v23Contract.sections : [];
  const declared = entries.filter((s) => typeof s?.[field] === 'number');
  if (!declared.length) return { value: V23_DEFAULTS[field], declared: false };
  const match = declared.find((s) => normaliseText(s.name) === normaliseText(sectionName))
    || declared.find((s) => s.name && sectionId && normaliseText(s.name) === normaliseText(sectionId));
  return { value: match ? match[field] : declared[0][field], declared: true };
}
const v23Thresholds = {
  minHoverRules: v23GlobalThreshold('minHoverRules'),
  minTransitionRules: v23GlobalThreshold('minTransitionRules'),
  displayWeight: v23GlobalThreshold('displayWeight'),
  labelLetterSpacingEm: v23GlobalThreshold('labelLetterSpacingEm'),
};
// Declaration failures (MAJOR, area v2.3): only when the gates are active
// AND a contract is present but silent on that field.
const v23MissingFields = [];
if (v23Active && v23ContractPresent && !v23ContractUnreadable) {
  const missing = [
    ['motion.minHoverRules', v23Thresholds.minHoverRules],
    ['motion.minTransitionRules', v23Thresholds.minTransitionRules],
    ['type.displayWeight', v23Thresholds.displayWeight],
    ['type.label.letterSpacingEm', v23Thresholds.labelLetterSpacingEm],
  ];
  for (const [field, t] of missing) {
    if (!t.declared) {
      v23MissingFields.push(field);
      addFinding('MAJOR', 'v2.3', `contract does not declare ${field} — the corresponding v2.3 check runs against the v2.3 default (${t.value}) instead`,
        `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'}; declare it in a v2.3 contract to set the approved threshold`);
    }
  }
  // Per-section thresholds: one finding per missing field, not per section.
  const secEntries = Array.isArray(v23Contract.sections) ? v23Contract.sections : [];
  for (const field of ['maxEmptyFieldRatio', 'minComponents']) {
    if (!secEntries.some((s) => typeof s?.[field] === 'number')) {
      v23MissingFields.push(`sections[].${field}`);
      addFinding('MAJOR', 'v2.3', `contract does not declare sections[].${field} — the corresponding v2.3 per-section check runs against the v2.3 default (${V23_DEFAULTS[field]}) instead`,
        `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'}; declare ${field} on each sections[] entry in a v2.3 contract to set the approved threshold`);
    }
  }
}

// ------------------------------------------------------- v2.4 activation
// Same missing-field rule as v2.3: a silent contract is a MAJOR
// declaration finding AND the measured check runs against the v2.4
// default (0.45 — the system's published floor, calibrated: Arunika's
// worst real row 0.51, R2's booking void 0.38).
const V24_DEFAULTS = { minColumnBalance: 0.45 };
function v24SectionThreshold(field, sectionName, sectionId) {
  if (!v23ContractPresent || v23ContractUnreadable) return { value: V24_DEFAULTS[field], declared: true };
  const entries = Array.isArray(v23Contract.sections) ? v23Contract.sections : [];
  const declared = entries.filter((s) => typeof s?.[field] === 'number');
  if (!declared.length) return { value: V24_DEFAULTS[field], declared: false };
  const match = declared.find((s) => normaliseText(s.name) === normaliseText(sectionName))
    || declared.find((s) => s.name && sectionId && normaliseText(s.name) === normaliseText(sectionId));
  return { value: match ? match[field] : declared[0][field], declared: true };
}
const v24MissingFields = [];
if (v24Active && v23ContractPresent && !v23ContractUnreadable) {
  const secEntries = Array.isArray(v23Contract.sections) ? v23Contract.sections : [];
  if (!secEntries.some((s) => typeof s?.minColumnBalance === 'number')) {
    v24MissingFields.push('sections[].minColumnBalance');
    addFinding('MAJOR', 'v2.4', `contract does not declare sections[].minColumnBalance — the v2.4 column-balance check runs against the v2.4 default (${V24_DEFAULTS.minColumnBalance}) instead`,
      `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'}; declare minColumnBalance on each sections[] entry in a v2.4 contract to set the approved threshold`);
  }
}

// ------------------------------------------------------- v2.5 activation
// Same missing-field rule as v2.3/v2.4: a silent contract is a MAJOR
// declaration finding AND the measured check runs against the v2.5
// default — Lenis disabled (gate (a) NOT_APPLICABLE, there is nothing to
// switch off) and no WebGL library (gate (b) NOT_APPLICABLE). The scroll
// pass (e) needs no contract input and always runs when the gates are
// active. The motion budget is NOT flagged here: qa-commercial --v25
// owns the budget check and measures against its own defaults.
const V25_DEFAULTS = { lenisEnabled: false, webglLibrary: 'none' };
function v25Threshold(field) {
  if (!v23ContractPresent || v23ContractUnreadable) return { value: V25_DEFAULTS[field], declared: true };
  const v = field === 'lenisEnabled' ? v23Contract.motion?.lenis?.enabled : v23Contract.motion?.webgl?.library;
  const ok = field === 'lenisEnabled' ? typeof v === 'boolean' : typeof v === 'string';
  return ok ? { value: v, declared: true } : { value: V25_DEFAULTS[field], declared: false };
}
const v25Thresholds = {
  lenisEnabled: v25Threshold('lenisEnabled'),
  webglLibrary: v25Threshold('webglLibrary'),
};
const v25MissingFields = [];
if (v25Active && v23ContractPresent && !v23ContractUnreadable) {
  if (!v25Thresholds.lenisEnabled.declared) {
    v25MissingFields.push('motion.lenis');
    addFinding('MAJOR', 'v2.5', 'contract does not declare motion.lenis — the v2.5 Lenis reduced-motion check runs against the v2.5 default (disabled: NOT_APPLICABLE) instead',
      `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'}; declare lenis (enabled + both off-switches) in a v2.5 contract`);
  }
  if (!v25Thresholds.webglLibrary.declared) {
    v25MissingFields.push('motion.webgl');
    addFinding('MAJOR', 'v2.5', 'contract does not declare motion.webgl — the v2.5 WebGL fallback check runs against the v2.5 default (library "none": NOT_APPLICABLE) instead',
      `contract schemaVersion ${v23Contract?.schemaVersion ?? 'unknown'}; declare webgl (library + fallback) in a v2.5 contract`);
  }
}

const report = {
  site: dir,
  date: new Date().toISOString(),
  rendered: false,
  widths: {},
  images: [],
  contrast: { pairs: [], fails: 0, unverifiedImageBackground: 0 },
  layout: { gutter: {}, overlaps: [], touchTargets: [], lineLength: [] },
  axe: { violations: [], error: null },
  form: { present: false, steps: [] },
  blockedExternal: null,
  v23: {
    active: v23Active, reason: v23Reason,
    thresholds: {
      minHoverRules: v23Thresholds.minHoverRules.value,
      minTransitionRules: v23Thresholds.minTransitionRules.value,
      displayWeight: v23Thresholds.displayWeight.value,
      labelLetterSpacingEm: v23Thresholds.labelLetterSpacingEm.value,
      maxEmptyFieldRatio: V23_DEFAULTS.maxEmptyFieldRatio,
      minComponents: V23_DEFAULTS.minComponents,
    },
    missingContractFields: v23MissingFields,
    cssCounts: null, springEasing: null, persistentMotion: null,
    statefulWidget: null, h1Weight: null, sections: [],
  },
  v24: {
    active: v24Active, reason: v24Reason,
    thresholds: { minColumnBalance: V24_DEFAULTS.minColumnBalance },
    missingContractFields: v24MissingFields,
    sections: [], // { name, rows: [{ balance, heights }], worstBalance, minColumnBalance }
    summaryOrder: null, // { applicable, section, summaryTop, actionTop, pass, detail }
  },
  v25: {
    active: v25Active, reason: v25Reason,
    thresholds: { lenisEnabled: v25Thresholds.lenisEnabled.value, webglLibrary: v25Thresholds.webglLibrary.value },
    missingContractFields: v25MissingFields,
    lenisReducedMotion: null, // { applicable, hasLenisClass, lenisLoaded, scrollImmediate, target, scrollY, jsErrors, pass, detail }
    webglFallback: null, // { applicable, fallbackPresent, fallbackVisible, canvasPresent, canvasVisible, webglAvailable, jsErrors, pass, detail }
    scrollPass: null, // { cls, maxOverflowPx, overflowSteps, steps, pass, detail }
  },
  renderedAudit: {
    active: renderedAuditFlag,
    reason: renderedAuditFlag
      ? '--rendered-audit flag passed'
      : 'rendered-audit gates need --rendered-audit (opt-in until fixtures meet the floors — see docs/qa/rendered-audit.md)',
    widths: {}, // per width: { h1Count, sectionCount, roleCounts, roleSamples, violations, contrast: { measured, failures, excluded, total } }
    contrastMinSamples: 20,
    mobileNav: null, // { applicable, steps, pass, detail }
    focusedContrast: [], // per width: { width, checked, failures: [{ label, ratio, threshold }] }
  },
  findings: [],
  summary: {},
};

function staticChecks() {
  // What can be checked without a browser: file exists, external
  // references RECORDED by text scan, form presence. Nothing rendered is
  // claimed. External references are recorded, not findings: declaration +
  // fallback are the validator's job (v2.2 — any CDN allowed with a
  // declared fallback; a bare list of URLs proves nothing by itself).
  const html = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
  const external = [...html.matchAll(/(?:src|href)\s*=\s*["'](https?:[^"']+)["']/g)].map((m) => m[1]);
  const hasForm = /<form/i.test(html);
  report.static = {
    indexExists: existsSync(indexPath),
    externalReferences: [...new Set(external)],
    formPresent: hasForm,
  };
  if (!existsSync(indexPath)) addFinding('CRITICAL', 'build', 'index.html missing', indexPath);
  return html;
}

async function main() {
  // v2.2: always run the static checks (file exists, external references
  // recorded by text scan, form presence) so report.static.externalReferences
  // is in qa.json on every run, rendered or not. Idempotent — the
  // no-browser paths below call it again with the same result.
  staticChecks();
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (err) {
    console.error(`Playwright not installed or not importable: ${err.message}`);
    console.error('Run: npm.cmd install   (then npx.cmd playwright install chromium)');
    staticChecks();
    finish(1);
    return;
  }

  let browser;
  try {
    browser = await chromium.launch();
  } catch (err) {
    // Degrade gracefully: no render is claimed, static checks only.
    console.error(`\nCHROMIUM UNAVAILABLE — no live render was performed: ${err.message.split('\n')[0]}`);
    console.error('Static checks only. Install a browser with: npx.cmd playwright install chromium');
    staticChecks();
    addFinding('CRITICAL', 'render', 'Chromium could not launch — rendered QA NOT VERIFIED', err.message.split('\n')[0]);
    finish(1);
    return;
  }

  const pageUrl = urlOverride
    ? (urlOverride.startsWith('http') || urlOverride.startsWith('file:') ? urlOverride : pathToFileURL(resolve(urlOverride)).href)
    : pathToFileURL(indexPath).href;

  // Asia/Jakarta: the demo businesses are Indonesian, and the pages' own
  // open/closed + closed-day logic uses the browser's local time. Without
  // this, a UTC browser and a WIB page disagree about what day it is.
  const context = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
  const page = await context.newPage();

  try {
    // ---- per-width sweep: overflow, console, requests ----
    for (const width of WIDTHS) {
      const consoleErrors = [];
      const failedRequests = [];
      const externalRequests = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));
      page.on('requestfailed', (req) => failedRequests.push(`${req.url()} — ${req.failure()?.errorText ?? 'failed'}`));
      page.on('response', (res) => {
        if (res.status() >= 400) failedRequests.push(`${res.url()} — HTTP ${res.status()}`);
      });
      page.on('request', (req) => {
        const u = req.url();
        if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) {
          externalRequests.push(u);
        }
      });

      await page.setViewportSize({ width, height: 900 });
      await page.goto(pageUrl, { waitUntil: 'load', timeout: 15000 });
      await page.waitForTimeout(400);
      const dims = await page.evaluate(() => {
        const viewportWidth = window.innerWidth;
        // Offenders (shared gate runner.mjs): the widest elements, so an
        // overflow finding names what to fix instead of just a width.
        const offenders = [...document.body.querySelectorAll('*')].map((node) => {
          const rect = node.getBoundingClientRect();
          return {
            element: node.tagName.toLowerCase() + (node.id ? '#' + node.id : ''),
            text: (node.innerText || node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 64),
            right: Math.round(rect.right), scrollWidth: node.scrollWidth, clientWidth: node.clientWidth,
          };
        }).filter((item) => item.right > viewportWidth + 1 || item.scrollWidth > item.clientWidth + 1)
          .sort((a, b) => b.right - a.right).slice(0, 12);
        return {
          innerWidth: viewportWidth,
          scrollWidth: document.documentElement.scrollWidth,
          offenders,
        };
      });
      const overflow = dims.scrollWidth > dims.innerWidth;
      report.widths[width] = {
        innerWidth: dims.innerWidth, scrollWidth: dims.scrollWidth, overflow,
        offenders: dims.offenders,
        consoleErrors, failedRequests, externalRequests,
      };
      if (overflow) addFinding('CRITICAL', 'responsive', `horizontal overflow at ${width}px`, `inner ${dims.innerWidth} vs scroll ${dims.scrollWidth} — widest offenders: ${dims.offenders.slice(0, 3).map((o) => `${o.element} (right ${o.right}px)`).join(', ') || '(none identified)'}`);

      // ---- rendered-audit per-width pass (ACFIX A3, --rendered-audit
      // only): H1 / sections, type floors, contrast at every width.
      // Runs inside the sweep so the page is already loaded at this
      // width; the extra settle waits for load-in fades (a fading
      // element's computed opacity blends into contrast — same reason as
      // SETTLE_MS above). The contrast pairs measured here supersede the
      // single 1440px contrast check below when the flag is on: same
      // measurement, wider coverage, reported once per width.
      if (renderedAuditFlag) {
        await page.waitForTimeout(SETTLE_MS - 400);
        const ra = await page.evaluate(MEASURE_TYPE_FLOORS);
        const raPairs = await page.evaluate(MEASURE_CONTRAST);
        const raMeasured = raPairs.filter((p) => p.verified);
        const raExcluded = raPairs.filter((p) => !p.verified);
        const raFails = raMeasured.filter((p) => !p.pass);
        report.renderedAudit.widths[width] = {
          h1Count: ra.h1Count,
          sectionCount: ra.sectionCount,
          roleCounts: ra.counts,
          roleSamples: ra.total,
          violations: ra.violations,
          contrast: { measured: raMeasured.length, failures: raFails.length, excluded: raExcluded.length, total: raPairs.length },
        };
        // Aggregate into report.contrast so the summary line stays
        // truthful when the legacy 1440px block below is skipped. Each
        // pair carries its width — the same element at two widths is two
        // measurements, not a duplicate.
        for (const p of raPairs) report.contrast.pairs.push({ ...p, width });
        report.contrast.fails += raFails.length;
        report.contrast.unverifiedImageBackground += raExcluded.length;
        if (ra.h1Count !== 1) {
          addFinding('MAJOR', 'rendered-audit', `exactly one H1 required at ${width}px — found ${ra.h1Count}`, 'one H1 per page at every width (ACFIX rendered audit)');
        }
        // The shared gate requires a sample for BODY / CONTROL /
        // METADATA at every width — a role with no sample cannot have
        // its floor verified. DISCLOSURE carries no such requirement
        // (a page with no disclosures has nothing to floor).
        for (const role of ['BODY', 'CONTROL', 'METADATA']) {
          if (!ra.counts[role]) {
            addFinding('MAJOR', 'rendered-audit', `${width}px: no rendered samples for ${role} — the ${role} floor cannot be verified`, 'add visible text in that role, or mark an element with data-qa-role');
          }
        }
        for (const v of ra.violations) {
          addFinding('MAJOR', 'rendered-audit', `${width}px: ${v.role} text ${v.fontSize}px < ${v.required}px floor`, `<${v.tag}> "${v.text}"`);
        }
        for (const p of raFails) {
          addFinding('MAJOR', 'rendered-audit', `${width}px contrast: "${p.text}" ${p.ratio}:1 < ${p.threshold}:1 (${p.size})`,
            `${p.color} on rgb(${p.background.rgb.join(', ')}) — ${p.background.source}`);
        }
        // The shared gate requires at least 20 measurable samples per
        // viewport — a page with three text nodes would otherwise pass
        // contrast trivially. Image/gradient-backed pairs are excluded
        // from the count (they cannot be measured from styles) and
        // reported once per width, not once per pair.
        if (raMeasured.length < report.renderedAudit.contrastMinSamples) {
          addFinding('MAJOR', 'rendered-audit', `${width}px: only ${raMeasured.length} measurable contrast samples — at least ${report.renderedAudit.contrastMinSamples} required`, 'a near-empty page passes contrast trivially; add real text or accept the gate does not apply (do not pad the page to hit the number)');
        }
        if (raExcluded.length) {
          addFinding('MINOR', 'rendered-audit', `${width}px: ${raExcluded.length} text pair(s) over image/gradient backgrounds — ratios NOT verified, look at the render`, 'image-backed surfaces need manual screenshot review (shared gate classifySurface)');
        }
      }
      for (const e of consoleErrors) addFinding('MAJOR', 'console', `console error at ${width}px`, e);
      for (const f of failedRequests) addFinding('MAJOR', 'requests', `failed request at ${width}px`, f);
      // External requests are RECORDED in report.widths[w].externalRequests
      // above, not findings (v2.2: any CDN allowed with a declared
      // fallback). A failed external request still fails — see the
      // failed-request check just above.
      page.removeAllListeners();
    }

    // ---- blocked-external run (v2.2): the CDN dies, the site must not ----
    // New page on the same browser/context, after the normal sweep. Every
    // http(s) request is aborted; file:/data:/blob: requests are allowed
    // through, so a fully-local site (e.g. Roda Pagi) must come out clean
    // and its local fallback files can still load. Local file: requests
    // are recorded by BASENAME only — qa-site does NOT read the contract,
    // so it cannot know which basenames are declared fallbacks; matching
    // basenames to declared fallbacks is the validator's job.
    const normalHadForm = await page.evaluate(() => !!document.querySelector('form'));
    const blockedPage = await context.newPage();
    try {
      await blockedPage.route('**/*', (route) => {
        const u = route.request().url();
        if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) {
          return route.continue();
        }
        return route.abort();
      });
      const blockedWidths = {};
      const fallbackBasenames = new Set();
      for (const width of [1440, 390]) {
        const consoleErrors = [];
        const pageErrors = [];
        const localBasenames = [];
        blockedPage.on('console', (msg) => {
          if (msg.type() !== 'error') return;
          // v2.2 amendment (2026-12-02): route.abort() itself surfaces in
          // the console as "Failed to load resource: net::ERR_FAILED" for
          // every aborted http(s) request. Ignore those — they are the
          // harness's own aborts, not page failures. Page-authored
          // console.error() calls and pageerror events still fail.
          if (msg.text().startsWith('Failed to load resource')) return;
          consoleErrors.push(msg.text());
        });
        blockedPage.on('pageerror', (err) => pageErrors.push(err.message));
        blockedPage.on('request', (req) => {
          const u = req.url();
          if (u.startsWith('file:')) {
            const base = decodeURIComponent(u.split('/').pop().split('?')[0].split('#')[0]);
            if (base && !localBasenames.includes(base)) localBasenames.push(base);
          }
        });
        await blockedPage.setViewportSize({ width, height: 900 });
        try {
          await blockedPage.goto(pageUrl, { waitUntil: 'load', timeout: 15000 });
        } catch (err) {
          pageErrors.push(`navigation failed: ${err.message.split('\n')[0]}`);
        }
        await blockedPage.waitForTimeout(SETTLE_MS);
        const state = await blockedPage.evaluate(() => {
          const isVisible = (el) => {
            if (!el) return false;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };
          const hero = document.querySelector('h1') || document.querySelector('.hero, section.hero');
          const form = document.querySelector('form');
          return {
            innerWidth: window.innerWidth,
            scrollWidth: document.documentElement.scrollWidth,
            heroVisible: isVisible(hero),
            formPresent: isVisible(form),
          };
        }).catch((err) => ({ innerWidth: width, scrollWidth: width, heroVisible: false, formPresent: false, evalError: err.message }));
        if (state.evalError) pageErrors.push(`blocked-run probe failed: ${state.evalError.split('\n')[0]}`);
        const overflow = state.scrollWidth > state.innerWidth;
        for (const b of localBasenames) fallbackBasenames.add(b);
        blockedWidths[width] = {
          innerWidth: state.innerWidth, scrollWidth: state.scrollWidth, overflow,
          consoleErrors, pageErrors,
          heroVisible: state.heroVisible, formPresent: state.formPresent,
          fallbackLocalRequests: [...localBasenames],
        };
        for (const e of pageErrors) addFinding('MAJOR', 'blocked-external', `page error with externals blocked at ${width}px`, e);
        for (const e of consoleErrors) addFinding('MAJOR', 'blocked-external', `console error with externals blocked at ${width}px`, e);
        if (overflow) addFinding('MAJOR', 'blocked-external', `horizontal overflow with externals blocked at ${width}px`, `inner ${state.innerWidth} vs scroll ${state.scrollWidth}`);
        if (!state.heroVisible) addFinding('MAJOR', 'blocked-external', `hero not visible with externals blocked at ${width}px`, 'h1 / .hero missing or hidden — the site dies when the CDN dies');
        if (normalHadForm && !state.formPresent) addFinding('MAJOR', 'blocked-external', `form missing/not visible with externals blocked at ${width}px`, 'the normal run had a form; the blocked run does not show one');
        blockedPage.removeAllListeners();
      }
      report.blockedExternal = { widths: blockedWidths, fallbackRequests: [...fallbackBasenames] };
    } finally {
      await blockedPage.close();
    }

    // ---- images loaded ----
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    report.images = await page.evaluate(() => {
      const out = [];
      for (const img of document.querySelectorAll('img')) {
        out.push({ tag: 'img', src: (img.getAttribute('src') || '').slice(0, 80), naturalWidth: img.naturalWidth, loaded: img.complete && img.naturalWidth > 0 });
      }
      for (const svg of document.querySelectorAll('svg')) {
        const r = svg.getBoundingClientRect();
        out.push({ tag: 'svg', src: '(inline svg)', naturalWidth: Math.round(r.width), loaded: r.width > 0 && r.height > 0 });
      }
      return out;
    });
    for (const img of report.images) {
      if (!img.loaded) addFinding('MAJOR', 'images', `image not loaded: ${img.src}`, `naturalWidth=${img.naturalWidth}`);
    }

    // ---- contrast (computed styles, background as rendered) ----
    // Skipped when --rendered-audit is on: the per-width pass in the
    // sweep above already measured contrast at every width (including
    // 1440px) and reported it once per width. Running this block too
    // would report the same 1440px failures twice (E7 dedupe).
    if (!renderedAuditFlag) {
      await page.waitForTimeout(SETTLE_MS);
      const pairs = await page.evaluate(MEASURE_CONTRAST);
      report.contrast.pairs = pairs;
      report.contrast.fails = pairs.filter((p) => !p.pass).length;
      report.contrast.unverifiedImageBackground = pairs.filter((p) => !p.verified).length;
      for (const p of pairs.filter((x) => !x.pass)) {
        addFinding('MAJOR', 'contrast', `"${p.text}" ${p.ratio}:1 < ${p.threshold}:1 (${p.size})`,
          `${p.color} on rgb(${p.background.rgb.join(', ')}) — ${p.background.source}`);
      }
      for (const p of pairs.filter((x) => !x.verified)) {
        addFinding('MINOR', 'contrast', `"${p.text}" sits over an image background — ratio ${p.ratio}:1 is NOT verified, look at the render`,
          p.background.source);
      }
    }

    // ---- duplicate ids (a duplicate id silently breaks getElementById
    // and label/anchor targeting — the demo once shipped id="jam" twice,
    // which made the pickup-time select unreadable and valid submits fail)
    const dupIds = await page.evaluate(() => {
      const seen = {};
      const dups = [];
      for (const el of document.querySelectorAll('[id]')) {
        if (seen[el.id]) { if (!dups.includes(el.id)) dups.push(el.id); }
        seen[el.id] = true;
      }
      return dups;
    });
    for (const id of dupIds) addFinding('MAJOR', 'structure', `duplicate id="${id}"`, 'getElementById returns only the first — labels, anchors and JS may target the wrong element');

    // ---- layout: gutter, overlap, touch targets, line length ----
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(SETTLE_MS);
    report.layout.gutter = await page.evaluate(MEASURE_GUTTER);
    for (const [key, g] of Object.entries(report.layout.gutter)) {
      if (g.leftPx === null) {
        addFinding('MINOR', 'layout', `gutter: ${key} not found at 390px — could not verify`, g.text);
      } else if (g.leftPx < GUTTER_MIN_PX) {
        addFinding('MAJOR', 'layout', `gutter: ${key} at ${g.leftPx}px < ${GUTTER_MIN_PX}px at 390px`, `"${g.text}" flush on the viewport edge`);
      }
    }
    report.layout.overlaps = await page.evaluate(MEASURE_OVERLAP);
    for (const o of report.layout.overlaps.slice(0, 10)) {
      addFinding('MAJOR', 'layout', `overlapping text: "${o.a}" / "${o.b}"`, `overlap ${o.overlapAreaPx2}px²`);
    }
    if (report.layout.overlaps.length > 10) {
      addFinding('MAJOR', 'layout', `${report.layout.overlaps.length - 10} further overlapping text pairs`, 'see qa.json');
    }
    const layout = await page.evaluate(MEASURE_LAYOUT);
    report.layout.touchTargets = layout.touch;
    report.layout.lineLength = layout.lines;
    for (const t of layout.touch.filter((x) => !x.pass)) {
      addFinding('MINOR', 'layout', `touch target < ${TOUCH_MIN_PX}px: ${t.tag} "${t.label}"`, `${t.widthPx}×${t.heightPx}px`);
    }
    for (const l of layout.lines) {
      addFinding('MINOR', 'layout', `line length ~${l.estChars}ch > ${LINE_LENGTH_MAX_CH}ch (estimate)`, `"${l.text}" at ${l.widthPx}px / ${l.fontPx}px`);
    }

    // ---- rendered-audit interactions (ACFIX A3, --rendered-audit only)
    // Mobile navigation at 390px (ACFIX tests/rendered-audit.mjs,
    // generalized — the ACFIX selectors .menu-toggle / #mobile-nav /
    // link "Layanan" are that site's; Muse looks for any menu toggle)
    // and focused-control contrast at 390 / 768 / 1440 (shared gate
    // runner.mjs: focus each visible control and re-sample contrast).
    if (renderedAuditFlag) {
      const ra = report.renderedAudit;
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(pageUrl, { waitUntil: 'load' });
      await page.waitForTimeout(SETTLE_MS);
      const navProbe = await page.evaluate(() => {
        const toggle = document.querySelector('button[aria-expanded][aria-controls]') || document.querySelector('.menu-toggle');
        if (!toggle) return { applicable: false, detail: 'no menu toggle (button[aria-expanded][aria-controls] or .menu-toggle) in the render' };
        const cs = getComputedStyle(toggle);
        if (cs.display === 'none' || cs.visibility === 'hidden') return { applicable: false, detail: 'menu toggle present but hidden at 390px — a desktop-nav pattern, not a mobile menu' };
        const targetId = toggle.getAttribute('aria-controls');
        const target = (targetId ? document.getElementById(targetId) : null) || document.querySelector('#mobile-nav');
        if (!target) return { applicable: false, detail: 'menu toggle has no identifiable nav target (no aria-controls target, no #mobile-nav)' };
        return { applicable: true, targetId: target.id || '#mobile-nav' };
      });
      if (!navProbe.applicable) {
        ra.mobileNav = { applicable: false, steps: [], pass: null, detail: navProbe.detail };
      } else {
        // The four ACFIX steps, in order. Each step records pass/fail;
        // a failed step is a MAJOR finding naming the step, and the
        // remaining steps still run so one defect does not hide the next.
        const steps = [];
        const toggle = page.locator('button[aria-expanded][aria-controls], .menu-toggle').first();
        const nav = page.locator(navProbe.targetId.startsWith('#') ? navProbe.targetId : `#${navProbe.targetId}`).first();
        const step = async (name, fn) => {
          try {
            const ok = await fn();
            steps.push({ step: name, pass: ok });
            return ok;
          } catch (err) {
            steps.push({ step: name, pass: false, detail: err.message.split('\n')[0] });
            return false;
          }
        };
        await step('open: toggle sets aria-expanded=true and shows the nav', async () => {
          // Open only if closed: a step that re-runs after an earlier
          // failure must not toggle an already-open menu shut.
          if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
          return (await toggle.getAttribute('aria-expanded')) === 'true' && (await nav.isVisible());
        });
        await step('focus: opening the menu focuses its first link', async () => {
          const first = nav.locator('a').first();
          return first.evaluate((node) => document.activeElement === node);
        });
        await step('Escape: closes the menu and returns focus to the toggle', async () => {
          await page.keyboard.press('Escape');
          const closed = (await toggle.getAttribute('aria-expanded')) === 'false' && !(await nav.isVisible());
          const focusBack = await toggle.evaluate((node) => document.activeElement === node);
          return closed && focusBack;
        });
        await step('close by link: selecting a menu link closes the menu', async () => {
          // Open only if closed: when the Escape step failed, the menu
          // is still open here, and clicking the toggle would shut it —
          // leaving the link hidden and the click to time out.
          if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
          const link = nav.locator('a[href^="#"]').first();
          if (!(await link.count())) return false;
          await link.click();
          return (await toggle.getAttribute('aria-expanded')) === 'false';
        });
        const failed = steps.filter((s) => !s.pass);
        ra.mobileNav = {
          applicable: true, steps,
          pass: failed.length === 0,
          detail: failed.length
            ? `failed steps: ${failed.map((s) => s.step).join('; ')}`
            : 'open / focus first link / Escape / close by link all passed at 390px',
        };
        for (const s of failed) {
          addFinding('MAJOR', 'rendered-audit', `mobile nav at 390px: ${s.step}`, s.detail ?? 'the interaction did not behave as the ACFIX rendered audit requires');
        }
      }

      // Focused-control contrast: focus each visible control in turn and
      // measure the FOCUSED element's own contrast. A focus style that
      // drops contrast below the threshold fails — the same risk the
      // shared gate's per-control re-sample catches, measured only where
      // the state actually changed. Controls that cannot be focused are
      // skipped, not failed; a control with no text has nothing to
      // measure and is skipped too.
      for (const width of [390, 768, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await page.goto(pageUrl, { waitUntil: 'load' });
        await page.waitForTimeout(SETTLE_MS);
        const controls = page.locator('button:visible, input:visible, select:visible, textarea:visible, a[href]:visible');
        const count = await controls.count();
        const failures = [];
        let checked = 0;
        for (let i = 0; i < count; i++) {
          const control = controls.nth(i);
          try {
            if (!(await control.isEnabled().catch(() => false))) continue;
            await control.focus().catch(() => {});
            const result = await page.evaluate(MEASURE_FOCUSED_CONTRAST);
            if (!result) continue;
            checked++;
            if (!result.pass) {
              failures.push({ label: result.label, tag: result.tag, ratio: result.ratio, threshold: result.threshold });
            }
          } catch { /* an unfocusable control is skipped, not failed */ }
        }
        ra.focusedContrast.push({ width, checked, failures });
        for (const f of failures) {
          addFinding('MAJOR', 'rendered-audit', `focused control at ${width}px: "${f.label}" ${f.ratio}:1 < ${f.threshold}:1 — the focus style drops contrast below the threshold`, `<${f.tag}> while focused`);
        }
      }
    }

    // ---- v2.3 gates (teardown §6, proposals 1–6, RENDER side) ----
    // 1440px, after the settle. When inactive this block is skipped
    // entirely: report.v23 stays { active: false, ... } and no finding
    // is added, so the exit code is unchanged.
    if (v23Active) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(pageUrl, { waitUntil: 'load' });
      await page.waitForTimeout(SETTLE_MS);
      const v23 = await page.evaluate(MEASURE_V23);
      const v23r = report.v23;
      // (a) CSS counts + spring easing, counted in Node from the CSS text.
      v23r.cssCounts = countCssRules(v23.cssText);
      v23r.springEasing = hasSpringEasing(v23.cssText);
      v23r.persistentMotion = v23.persistentMotion;
      v23r.statefulWidget = detectStatefulWidget(v23.widgetFlags);
      v23r.h1Weight = v23.h1Weight;
      // Measured checks run against the declared threshold, or the v2.3
      // default when the contract is silent (the declaration gap is
      // already a MAJOR above — the render is judged on its merits).
      if (v23r.cssCounts.hover < v23Thresholds.minHoverRules.value) {
        addFinding('MAJOR', 'v2.3', `v2.3 micro-interaction: ${v23r.cssCounts.hover} :hover rules < min ${v23Thresholds.minHoverRules.value} (teardown §4: Arunika 31, Senja 3)`,
          'counted from the rendered stylesheets, not claimed');
      }
      if (v23r.cssCounts.transition < v23Thresholds.minTransitionRules.value) {
        addFinding('MAJOR', 'v2.3', `v2.3 micro-interaction: ${v23r.cssCounts.transition} transition rules < min ${v23Thresholds.minTransitionRules.value} (teardown §4: Arunika 34, Senja 1)`,
          'counted from the rendered stylesheets, not claimed');
      }
      if ((!v27Active || (Array.isArray(v23Contract?.motion?.springEasing) && v23Contract.motion.springEasing.length > 0)) && !v23r.springEasing) {
        addFinding('MAJOR', 'v2.3', 'v2.3 micro-interaction: no spring easing token in the site CSS (teardown §4: Arunika declares 3 spring curves)',
          'no cubic-bezier(...) with a 2nd control value > 1 (overshoot)');
      }
      if ((!v27Active || v23Contract?.motion?.persistentMotion !== undefined) && !v23r.persistentMotion) {
        addFinding('MAJOR', 'v2.3', 'v2.3 motion: no persistent-motion element — no marquee/ticker with a running CSS animation (teardown §4: Arunika has a marquee that stops on hover; Senja has none)',
          'looked for .marquee-track / [class*="marquee"] / [class*="ticker"] with animation-name != none');
      }
      if ((!v27Active || v23Contract?.motion?.statefulWidget !== undefined) && !v23r.statefulWidget) {
        addFinding('MAJOR', 'v2.3', 'v2.3 motion: no stateful widget — no option-grid, accordion, or tabs (teardown §4: Arunika has booking option grids + a 6-item FAQ accordion; Senja has a native <select>)',
          'looked for .opt-grid / [data-service|barber|time], details / [aria-expanded], [role="tablist"] / [role="tab"]');
      }
      if (v27NoneMode) {
        const motionAudit = await auditV27NoneMode(page);
        if (!motionAudit.pass) addFinding('MAJOR', 'v2.7', 'motion.mode none has computed CSS/browser motion',
          JSON.stringify(motionAudit));
      }
      // (b) H1 display weight.
      if (v23r.h1Weight === null) {
        addFinding('MAJOR', 'v2.3', 'v2.3 typography: no H1 in the render — display weight cannot be verified (teardown §3)',
          `displayWeight min ${v23Thresholds.displayWeight.value}`);
      } else if (v23r.h1Weight < v23Thresholds.displayWeight.value) {
        addFinding('MAJOR', 'v2.3', `v2.3 typography: H1 weight ${v23r.h1Weight} < displayWeight min ${v23Thresholds.displayWeight.value} (teardown §3: Arunika 900 ALL-CAPS, Senja 700 sentence-case — bigger in px and still quieter)`,
          'computed font-weight of the rendered H1');
      }
      // (c) Per-section gates: kicker, rhythm (adjacent signatures),
      // empty-field ratio, component density.
      v23r.sections = v23.sections.map((s) => {
        const maxEmpty = v23SectionThreshold('maxEmptyFieldRatio', s.name, s.id);
        const minComp = v23SectionThreshold('minComponents', s.name, s.id);
        const ratio = s.contentTop === null || s.contentBottom === null
          ? 1 : emptyFieldRatio(s.height, s.contentTop, s.contentBottom);
        const kinds = distinctComponentKinds(s.componentKinds);
        const kicker = s.kicker
          ? { ...s.kicker, meetsLabelSpec: kickerMeetsLabelSpec(s.kicker) }
          : null;
        return {
          name: s.name, kicker,
          signature: sectionSignature(s.struct),
          emptyFieldRatio: Math.round(ratio * 100) / 100,
          maxEmptyFieldRatio: maxEmpty.value,
          componentKinds: s.componentKinds, componentCount: kinds,
          minComponents: minComp.value,
        };
      });
      for (const s of v23r.sections) {
        if (!s.kicker) {
          addFinding('MAJOR', 'v2.3', `v2.3 section "${s.name}" has no kicker — FAIL, not a probe gap (teardown §2/§3)`,
            'no [class*="kicker"]/[class*="eyebrow"] and no uppercase label with tracking >= .12em above the section heading');
        } else {
          // The spec check uses the CONTRACT's letterSpacingEm, or the
          // v2.3 default when the contract is silent: a kicker can
          // exist and still fail.
          const need = v23Thresholds.labelLetterSpacingEm.value * s.kicker.fontSizePx;
          if (s.kicker.textTransform.toLowerCase() !== 'uppercase' || s.kicker.letterSpacingPx < need - 1e-9) {
            addFinding('MAJOR', 'v2.3', `v2.3 section "${s.name}" kicker does not meet the label spec — uppercase + letter-spacing >= ${v23Thresholds.labelLetterSpacingEm.value}em (teardown §3)`,
              `kicker "${s.kicker.text}": text-transform ${s.kicker.textTransform}, letter-spacing ${s.kicker.letterSpacingPx}px at ${s.kicker.fontSizePx}px (needs >= ${Math.round(need * 100) / 100}px)`);
          }
        }
        // v2.4 replaces the vertical-span empty-field gate with column
        // balance (verdict #13, defect D2): the ratio is still RECORDED
        // for diagnosis, but it no longer GATES when the v2.4 gates are
        // active — a tall section with a full column beside an empty one
        // can have a low span ratio and still be unbalanced, and vice
        // versa. Under --v23 alone the old gate still applies.
        if (s.emptyFieldRatio > s.maxEmptyFieldRatio && !v24Active) {
          addFinding('MAJOR', 'v2.3', `v2.3 section "${s.name}" empty-field ratio ${s.emptyFieldRatio} > max ${s.maxEmptyFieldRatio} (teardown §2: Senja's price board is 1021px for 5 rows)`,
            'content span vs section height, measured from the render');
        }
        if (s.componentCount < s.minComponents) {
          addFinding('MAJOR', 'v2.3', `v2.3 section "${s.name}" has only ${s.componentCount} distinct component kind(s) < min ${s.minComponents} (teardown §5: one idea per section, executed once, reads as AI slop)`,
            `kinds present: ${s.componentKinds.join(', ') || '(none)'}`);
        }
      }
      for (let i = 0; i + 1 < v23r.sections.length; i++) {
        const a = v23r.sections[i];
        const b = v23r.sections[i + 1];
        if (a.signature === b.signature) {
          addFinding('MAJOR', 'v2.3', `v2.3 rhythm: sections "${a.name}" and "${b.name}" share the same layout signature — adjacent sections must not share a layout (teardown §2: Arunika has 11 blocks, no two alike; Senja repeats one template)`,
            `signature ${a.signature}`);
        }
      }
    }

    // ---- v2.4 gates (owner verdicts #11–#13, RENDER side) ----
    // Column balance at 1440px + booking summary order at 390px. When
    // inactive this block is skipped entirely: report.v24 stays
    // { active: false, ... } and no finding is added. The 1440px reload
    // is done here even though the v2.3 block just did one — the v2.4
    // block must be correct on its own page state (v24Active implies
    // v23Active, but the measurement must not depend on that).
    if (v24Active) {
      const v24r = report.v24;
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(pageUrl, { waitUntil: 'load' });
      await page.waitForTimeout(SETTLE_MS);
      const v24 = await page.evaluate(MEASURE_V24);
      v24r.sections = v24.sections.map((s) => {
        const minBal = v24SectionThreshold('minColumnBalance', s.name, s.id);
        const rows = s.rows.map((r) => {
          const hs = r.heights.filter((h) => h.substantial).map((h) => h.height);
          return { balance: columnBalance(hs), heights: hs };
        });
        const balances = rows.map((r) => r.balance).filter((b) => b !== null);
        return {
          name: s.name,
          rows,
          worstBalance: balances.length ? Math.min(...balances) : null,
          minColumnBalance: minBal.value,
        };
      });
      for (const s of v24r.sections) {
        if (s.worstBalance !== null && s.worstBalance < s.minColumnBalance) {
          const worst = s.rows.reduce((w, r) => (r.balance !== null && (w === null || r.balance < w.balance) ? r : w), null);
          addFinding('MAJOR', 'v2.4', `v2.4 section "${s.name}" column balance ${s.worstBalance} < min ${s.minColumnBalance} — a column sits near-empty beside a full one (verdict #13, defect D2: R2's booking row 0.38, rematch 0.35; Arunika's worst real row 0.51)`,
            `worst row column content heights: [${(worst?.heights ?? []).join(', ')}]px at 1440px`);
        }
      }

      // Booking summary order at 390px (verdict #13, defect D3): in the
      // booking section — the contract's hero.primaryCTA.destination
      // anchor, else the first section with a form or option-grid — a
      // summary element (class/id containing summary/ringkasan/total,
      // height >= 40px) must sit ABOVE the booking action. No summary
      // or no action: NOT_APPLICABLE, recorded, not a finding.
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(pageUrl, { waitUntil: 'load' });
      await page.waitForTimeout(SETTLE_MS);
      const ctaDest = v23Contract?.hero?.primaryCTA?.destination ?? null;
      const order = await page.evaluate((dest) => {
        const isVis = (el) => {
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        let section = null;
        let sectionLabel = '';
        if (typeof dest === 'string' && dest.startsWith('#')) {
          const anchor = document.querySelector(dest);
          if (anchor) {
            section = anchor.closest('section') || (anchor.tagName === 'SECTION' ? anchor : null);
            sectionLabel = dest;
          }
        }
        if (!section) {
          section = [...document.querySelectorAll('section')].find((s) => s.querySelector('form, .opt-grid, [data-service]')) || null;
          sectionLabel = section ? 'first section with a form / option-grid' : '';
        }
        if (!section) return { applicable: false, section: null, summaryTop: null, actionTop: null, pass: null, detail: 'no booking section found (no CTA destination anchor, no form / option-grid section)' };
        const summary = [...section.querySelectorAll('[class*="summary" i], [class*="ringkasan" i], [class*="total" i], [id*="summary" i], [id*="ringkasan" i]')]
          .find((el) => isVis(el) && el.getBoundingClientRect().height >= 40) || null;
        const actions = [...section.querySelectorAll('button, a.btn, input[type="submit"]')].filter(isVis);
        const action = actions.length ? actions[actions.length - 1] : null;
        if (!summary || !action) {
          return {
            applicable: false, section: sectionLabel,
            summaryTop: summary ? Math.round(summary.getBoundingClientRect().top) : null,
            actionTop: action ? Math.round(action.getBoundingClientRect().top) : null,
            pass: null,
            detail: !summary && !action ? 'no summary element and no booking action in the booking section'
              : !summary ? 'no summary element in the booking section (height >= 40px)'
                : 'no booking action (button / a.btn / submit) in the booking section',
          };
        }
        const summaryTop = Math.round(summary.getBoundingClientRect().top);
        const actionTop = Math.round(action.getBoundingClientRect().top);
        return {
          applicable: true, section: sectionLabel, summaryTop, actionTop,
          pass: summaryTop < actionTop,
          detail: summaryTop < actionTop
            ? `summary top ${summaryTop}px is above the booking action top ${actionTop}px`
            : `summary top ${summaryTop}px is ${summaryTop - actionTop}px BELOW the booking action top ${actionTop}px`,
        };
      }, ctaDest);
      v24r.summaryOrder = order;
      if (order.applicable && !order.pass) {
        addFinding('MAJOR', 'v2.4', `v2.4 booking summary sits below the booking action at 390px — the visitor must scroll past the action to see what they booked (verdict #13, defect D3: R2's summary is 151px below its submit)`,
          `${order.section}: ${order.detail}`);
      }
    }

    // ---- v2.5 gates (owner verdict #14, RENDER side) ----
    // (a) Lenis OFF under prefers-reduced-motion, (b) WebGL fallback
    // renders with WebGL disabled, (e) scroll pass: no overflow and no
    // layout shift while scrolling. When inactive this block is skipped
    // entirely: report.v25 stays { active: false, ... } and no finding
    // is added. (c) scrub scrubs, (d) pin pins and the motion budget
    // live in qa-commercial --v25.
    if (v25Active) {
      const v25r = report.v25;

      // (a) Lenis off under reduced motion (verdict #14, research step 2:
      // Lenis is the highest-leverage add AND the easiest to get wrong —
      // a smooth-scroll library that keeps smoothing under
      // prefers-reduced-motion is a motion-sickness machine). A separate
      // reduced-motion context: the page must carry no Lenis class on
      // <html> and a programmatic scrollTo must land immediately. Only
      // when the contract enables Lenis; otherwise NOT_APPLICABLE.
      if (v25Thresholds.lenisEnabled.value !== true) {
        v25r.lenisReducedMotion = {
          applicable: false, hasLenisClass: null, lenisLoaded: null,
          scrollImmediate: null, target: null, scrollY: null, jsErrors: [],
          pass: null, detail: 'motion.lenis.enabled is false — no Lenis to switch off',
        };
      } else {
        const rmContext = await browser.newContext({ timezoneId: 'Asia/Jakarta', reducedMotion: 'reduce' });
        const rmPage = await rmContext.newPage();
        const rmErrors = [];
        rmPage.on('pageerror', (err) => rmErrors.push(err.message));
        rmPage.on('console', (msg) => { if (msg.type() === 'error') rmErrors.push(msg.text()); });
        try {
          await rmPage.setViewportSize({ width: 1440, height: 900 });
          await rmPage.goto(pageUrl, { waitUntil: 'load' });
          await rmPage.waitForTimeout(SETTLE_MS);
          const obs = await rmPage.evaluate(async () => {
            const html = document.documentElement;
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            const target = Math.min(500, Math.max(0, maxScroll));
            let scrollImmediate = null;
            let scrollY = window.scrollY;
            if (target >= 50) {
              window.scrollTo(0, 0);
              await new Promise((r) => setTimeout(r, 150));
              window.scrollTo(0, target);
              await new Promise((r) => setTimeout(r, 150));
              scrollY = window.scrollY;
              scrollImmediate = Math.abs(scrollY - target) <= 2;
            }
            return {
              hasLenisClass: html.classList.contains('lenis') || html.classList.contains('lenis-smooth'),
              lenisLoaded: typeof window.Lenis !== 'undefined',
              scrollImmediate, target, scrollY,
            };
          });
          if (obs.target < 50) {
            v25r.lenisReducedMotion = {
              applicable: false, ...obs, jsErrors: rmErrors, pass: null,
              detail: 'page too short to test scroll (max scroll < 50px) — NOT_APPLICABLE, not a pass',
            };
          } else {
            const pass = lenisOffUnderReducedMotion(obs);
            v25r.lenisReducedMotion = {
              applicable: true, ...obs, jsErrors: rmErrors, pass,
              detail: pass
                ? `no lenis class on <html>${obs.lenisLoaded ? ' (Lenis library loaded but not initialised)' : ''}; scrollTo(0, ${obs.target}) landed immediately (scrollY ${obs.scrollY})`
                : obs.hasLenisClass
                  ? 'html carries a lenis class under prefers-reduced-motion — Lenis initialised when it must not'
                  : `scrollTo(0, ${obs.target}) did not land immediately (scrollY ${obs.scrollY} after 150ms) — scrolling is still smoothed under prefers-reduced-motion`,
            };
            if (!pass) {
              addFinding('MAJOR', 'v2.5', 'v2.5 Lenis is still active under prefers-reduced-motion — smooth scroll must switch off (verdict #14: Lenis is OFF on touch and under reduced motion, always)',
                v25r.lenisReducedMotion.detail);
            }
          }
        } catch (err) {
          v25r.lenisReducedMotion = {
            applicable: true, hasLenisClass: null, lenisLoaded: null,
            scrollImmediate: null, target: null, scrollY: null, jsErrors: rmErrors,
            pass: false, detail: `reduced-motion probe failed: ${err.message.split('\n')[0]}`,
          };
          addFinding('MAJOR', 'v2.5', 'v2.5 Lenis reduced-motion probe failed', err.message.split('\n')[0]);
        } finally {
          await rmContext.close();
        }
      }

      // (b) WebGL fallback renders (verdict #14, research step 4: the
      // fallback is not optional, it is the contract — a build opened
      // from disk must still show the image). A SEPARATE browser
      // launched with --disable-webgl --disable-webgl2 (a real disable:
      // getContext('webgl') returns null, verified 2026-12-03 — an
      // init-script stub would only fake the absence). The page loads
      // over file://, exactly the case a Three.js import-map build
      // cannot run in. The [data-webgl-fallback] image must be visible,
      // with zero JS errors. Only when the contract declares a WebGL
      // library; otherwise NOT_APPLICABLE.
      if (v25Thresholds.webglLibrary.value === 'none') {
        v25r.webglFallback = {
          applicable: false, fallbackPresent: null, fallbackVisible: null,
          canvasPresent: null, canvasVisible: null, webglAvailable: null,
          jsErrors: [], pass: null,
          detail: 'motion.webgl.library is "none" — no WebGL to fall back from',
        };
      } else {
        let glBrowser = null;
        try {
          glBrowser = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2'] });
          const glContext = await glBrowser.newContext({ timezoneId: 'Asia/Jakarta' });
          const glPage = await glContext.newPage();
          const glErrors = [];
          glPage.on('pageerror', (err) => glErrors.push(err.message));
          glPage.on('console', (msg) => { if (msg.type() === 'error') glErrors.push(msg.text()); });
          await glPage.setViewportSize({ width: 1440, height: 900 });
          await glPage.goto(pageUrl, { waitUntil: 'load' });
          await glPage.waitForTimeout(SETTLE_MS);
          const fb = await glPage.evaluate(() => {
            const img = document.querySelector('[data-webgl-fallback]');
            const canvas = document.querySelector('[data-webgl]');
            const vis = (el) => {
              if (!el) return false;
              const cs = getComputedStyle(el);
              if (cs.display === 'none' || cs.visibility === 'hidden') return false;
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0 && parseFloat(cs.opacity) > 0;
            };
            let webglAvailable = null;
            try { webglAvailable = !!document.createElement('canvas').getContext('webgl'); } catch { webglAvailable = false; }
            return {
              fallbackPresent: !!img,
              fallbackVisible: !!img && img.complete && img.naturalWidth > 0 && vis(img),
              canvasPresent: !!canvas,
              canvasVisible: vis(canvas),
              webglAvailable,
            };
          });
          const pass = webglFallbackVisible({ fallbackVisible: fb.fallbackVisible, jsErrors: glErrors.length });
          v25r.webglFallback = {
            applicable: true, ...fb, jsErrors: glErrors, pass,
            detail: pass
              ? `fallback image visible with WebGL disabled (canvas ${fb.canvasVisible ? 'VISIBLE — the page shows both canvas and fallback' : 'hidden'}); 0 JS errors`
              : !fb.fallbackPresent
                ? 'no [data-webgl-fallback] image in the render — a WebGL build without a fallback image has no fallback'
                : !fb.fallbackVisible
                  ? 'fallback image present but not visible with WebGL disabled (not loaded, hidden, or zero-size)'
                  : `${glErrors.length} JS error(s) with WebGL disabled: ${glErrors.slice(0, 3).join(' | ')}`,
          };
          if (!pass) {
            addFinding('MAJOR', 'v2.5', 'v2.5 WebGL fallback does not render with WebGL disabled — the static image must show, with zero JS errors (verdict #14: the fallback is the contract)',
              v25r.webglFallback.detail);
          }
          await glContext.close();
        } catch (err) {
          v25r.webglFallback = {
            applicable: true, fallbackPresent: null, fallbackVisible: null,
            canvasPresent: null, canvasVisible: null, webglAvailable: null,
            jsErrors: [], pass: false,
            detail: `WebGL-disabled probe failed: ${err.message.split('\n')[0]}`,
          };
          addFinding('MAJOR', 'v2.5', 'v2.5 WebGL fallback probe failed', err.message.split('\n')[0]);
        } finally {
          if (glBrowser) await glBrowser.close();
        }
      }

      // (e) Scroll pass: no overflow, no layout shift while scrolling
      // (verdict #14: scrub/pin must move things with transforms, never
      // with layout — a scrub that animates top/height/margin shifts
      // layout and fails here). A fresh context with a layout-shift
      // observer installed BEFORE load; the counter is reset after
      // settle so load shifts do not count — only shifts caused by
      // scrolling. Steps of 400px at 1440px, 150ms per step.
      const spContext = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
      await spContext.addInitScript(() => {
        window.__v25cls = 0;
        try {
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) window.__v25cls += entry.value;
            }
          }).observe({ type: 'layout-shift', buffered: true });
        } catch { /* PerformanceObserver unavailable: CLS stays 0 and is recorded as not measured */ }
      });
      const spPage = await spContext.newPage();
      try {
        await spPage.setViewportSize({ width: 1440, height: 900 });
        await spPage.goto(pageUrl, { waitUntil: 'load' });
        await spPage.waitForTimeout(SETTLE_MS);
        await spPage.evaluate(() => { window.__v25cls = 0; });
        const sp = await spPage.evaluate(async () => {
          const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          let maxOverflowPx = 0;
          const overflowSteps = [];
          let steps = 0;
          const measure = (y) => {
            const over = document.documentElement.scrollWidth - window.innerWidth;
            if (over > maxOverflowPx) maxOverflowPx = over;
            if (over > 1) overflowSteps.push({ scrollY: y, overflowPx: over });
          };
          for (let y = 0; y <= maxScroll; y += 400) {
            window.scrollTo(0, y);
            await sleep(150);
            steps++;
            measure(y);
          }
          const bottom = Math.max(0, maxScroll);
          window.scrollTo(0, bottom);
          await sleep(150);
          steps++;
          measure(bottom);
          return {
            cls: Math.round((window.__v25cls || 0) * 10000) / 10000,
            clsMeasured: typeof window.__v25cls === 'number',
            maxOverflowPx, overflowSteps, steps,
          };
        });
        const clsOk = layoutShiftOk(sp.cls);
        const noOverflow = sp.maxOverflowPx <= 1;
        v25r.scrollPass = {
          ...sp, pass: clsOk && noOverflow,
          detail: sp.clsMeasured
            ? `CLS ${sp.cls} over ${sp.steps} scroll steps (must be < 0.1); max horizontal overflow ${sp.maxOverflowPx}px`
            : 'layout-shift observer unavailable — CLS NOT MEASURED (recorded, not passed)',
        };
        if (!noOverflow) {
          addFinding('MAJOR', 'v2.5', `v2.5 scroll pass: horizontal overflow up to ${sp.maxOverflowPx}px while scrolling — scrub/pin must not widen the page (verdict #14)`,
            `overflow steps: ${sp.overflowSteps.map((o) => `scrollY ${o.scrollY}: +${o.overflowPx}px`).join(', ')}`);
        }
        if (!clsOk) {
          addFinding('MAJOR', 'v2.5', `v2.5 scroll pass: cumulative layout shift ${sp.cls} >= 0.1 while scrolling — scrub/pin must move things with transforms, never with layout (verdict #14)`,
            `CLS ${sp.cls} over ${sp.steps} scroll steps at 1440px`);
        }
      } catch (err) {
        v25r.scrollPass = {
          cls: null, clsMeasured: false, maxOverflowPx: null, overflowSteps: [], steps: 0,
          pass: false, detail: `scroll pass failed: ${err.message.split('\n')[0]}`,
        };
        addFinding('MAJOR', 'v2.5', 'v2.5 scroll pass failed', err.message.split('\n')[0]);
      } finally {
        await spContext.close();
      }
    }

    // ---- axe-core (floor, never a verdict) ----
    try {
      const axePath = join(__dirname, '..', 'node_modules', 'axe-core', 'axe.min.js');
      await page.addScriptTag({ path: axePath });
      const axeResults = await page.evaluate(async () => {
        // eslint-disable-next-line no-undef
        const r = await axe.run(document, { resultTypes: ['violations'] });
        return r.violations.map((v) => ({
          id: v.id, impact: v.impact, description: v.description,
          nodes: v.nodes.length,
          helpUrl: v.helpUrl,
          sample: v.nodes.slice(0, 2).map((n) => n.html?.slice(0, 120)),
        }));
      });
      report.axe.violations = axeResults;
      for (const v of axeResults) {
        const sev = v.impact === 'critical' || v.impact === 'serious' ? 'MAJOR' : 'MINOR';
        addFinding(sev, 'accessibility', `axe: ${v.id} (${v.impact}) — ${v.description}`, `${v.nodes} node(s)`);
      }
    } catch (err) {
      report.axe.error = err.message;
      addFinding('MINOR', 'accessibility', 'axe-core run failed — accessibility NOT fully verified', err.message.split('\n')[0]);
    }

    // ---- screenshots + aria snapshots (golden baselines) ----
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(qaDir, '390.png') });
    await page.screenshot({ path: join(qaDir, '390-full.png'), fullPage: true });
    writeFileSync(join(qaDir, 'aria-390.json'), JSON.stringify(await ariaSnapshot(page), null, 2));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(qaDir, '1440.png') });
    await page.screenshot({ path: join(qaDir, '1440-full.png'), fullPage: true });
    writeFileSync(join(qaDir, 'aria-1440.json'), JSON.stringify(await ariaSnapshot(page), null, 2));

    // ---- pre-order form, driven live ----
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await driveForm(page);

    report.rendered = true;
  } finally {
    await browser.close();
  }

  // NOTE: `findings` (module-level) is the live list; report.findings is only
  // assigned inside finish(), so the exit code must be computed from
  // `findings` here, not from report.findings (which is still [] at this point).
  finish(findings.some((f) => f.severity === 'CRITICAL' || f.severity === 'MAJOR') ? 1 : 0);
}

/**
 * Accessibility-tree snapshot via CDP. Playwright has no page.accessibility
 * API (that is a Puppeteer API); the equivalent here is
 * Accessibility.getFullAXTree over a CDP session. Returns the raw tree, or
 * { error } — a snapshot failure must never crash the whole QA run.
 */
async function ariaSnapshot(page) {
  try {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    return nodes;
  } catch (err) {
    return { error: `aria snapshot failed: ${err.message.split('\n')[0]}` };
  }
}

// ------------------------------------------------------------ form driver
async function driveForm(page) {
  const formInfo = await page.evaluate(() => {
    const form = document.querySelector('form');
    if (!form) return null;
    return {
      hasDate: !!form.querySelector('input[type="date"]'),
      hasTime: !!(form.querySelector('input[type="time"]') || form.querySelector('select[name*="jam"], select[name*="time"]')),
      qtyInputs: [...form.querySelectorAll('input[type="number"]')].map((i) => ({ name: i.name || i.id || '', value: i.value })),
      hasSelect: !!form.querySelector('select'),
      submitText: (form.querySelector('button[type="submit"], input[type="submit"], button:not([type])')?.textContent || '').trim(),
    };
  });
  if (!formInfo) {
    report.form.present = false;
    report.form.steps.push({ step: 'form present', result: 'not_applicable', detail: 'no <form> on the page' });
    return;
  }
  report.form.present = true;
  const visibleError = async () => page.evaluate(() => {
    const alert = document.querySelector('[role="alert"]');
    if (alert && alert.offsetParent) return alert.textContent.trim();
    for (const el of document.querySelectorAll('.error, [class*="error"], [class*="pesan"], [id*="error"]')) {
      if (el.offsetParent && el.textContent.trim()) return el.textContent.trim().slice(0, 200);
    }
    return null;
  });
  const confirmationText = async () => page.evaluate(() => {
    // Scope to the FORM's own confirmation element. A page-wide search
    // matched the hero open/closed pill ([role="status"]) and reported a
    // "confirmation" on every submit, including empty ones — false positive.
    const form = document.querySelector('form');
    if (!form) return null;
    // Indonesian confirmation ids/classes, ported 2026-12-02 from a retired
    // eval-kit copy (kit now in archive/gpt/eval/); an id="konfirmasi" was invisible
    // to the confirm/ringkasan/summary matcher and mis-scored correct builds).
    for (const el of form.querySelectorAll('[id*="confirm"], [id*="konfirm"], [id*="berhasil"], [id*="sukses"], [id*="ringkasan"], [id*="summary"], [class*="konfirm"], [class*="berhasil"], [role="status"]')) {
      if (el.id && /statuspill|pill/i.test(el.id)) continue;
      if (el.offsetParent && el.textContent.trim()) return el.textContent.trim().slice(0, 300);
    }
    return null;
  });
  const clickSubmit = async () => {
    await page.evaluate(() => {
      const btn = document.querySelector('form button[type="submit"], form input[type="submit"], form button:not([type])');
      btn?.click();
    });
    await page.waitForTimeout(400);
  };

  // 1. Empty submit — expect a VISIBLE error, no confirmation.
  await clickSubmit();
  const emptyError = await visibleError();
  const emptyConfirm = await confirmationText();
  report.form.steps.push({
    step: 'empty submit', input: '(nothing filled)', output: emptyError ?? '(no visible error)',
    result: emptyError ? 'pass' : 'fail', detail: emptyConfirm ? `confirmation also visible: "${emptyConfirm.slice(0, 100)}"` : '',
  });
  if (!emptyError) addFinding('MAJOR', 'form', 'empty submit is blocked silently — no visible error message', 'focus may move, but nothing explains why');
  if (emptyConfirm) addFinding('MAJOR', 'form', 'empty submit produced a confirmation', emptyConfirm.slice(0, 120));

  // 2. Invalid input — name filled, no items chosen (or quantity 0).
  // Only meaningful when the form starts with NOTHING selected. A form
  // that pre-selects its options (Arunika: the original pre-fills 4 of 5
  // fields and the meter says so) already has items chosen — "name only"
  // is a complete order there, and confirming it matches the original.
  const hasDefaults = await page.evaluate(() => {
    const form = document.querySelector('form');
    if (!form) return false;
    if (form.querySelector('input[type="radio"]:checked, input[type="checkbox"]:checked')) return true;
    const sel = form.querySelector('select');
    return !!(sel && sel.value);
  });
  if (hasDefaults) {
    report.form.steps.push({
      step: 'invalid input (name only, no items)', input: 'name=Ratna, no items',
      output: 'form pre-selects its options by default — "no items" does not apply',
      result: 'not_applicable',
      detail: 'defaults pre-checked (radio/select); the empty-submit step above already covers the no-input case',
    });
  } else {
    await page.evaluate(() => {
      const form = document.querySelector('form');
      const name = form.querySelector('input[name*="nama"], input[name*="name"], input[type="text"]');
      if (name) { name.value = 'Ratna'; name.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    await clickSubmit();
    const invalidError = await visibleError();
    const invalidConfirm = await confirmationText();
    report.form.steps.push({
      step: 'invalid input (name only, no items)', input: 'name=Ratna, no items',
      output: invalidError ?? invalidConfirm ?? '(nothing happened)',
      result: invalidError ? 'pass' : (invalidConfirm ? 'fail' : 'fail'),
    });
    if (!invalidError && invalidConfirm) addFinding('MAJOR', 'form', 'form confirmed an order with no items selected', invalidConfirm.slice(0, 120));
    if (!invalidError && !invalidConfirm) addFinding('MINOR', 'form', 'name-only submit: no visible error and no confirmation', 'silent block — keyboard/screen-reader users get no explanation');
  }

  // 3. Closed-day — only if a date field exists. The day comes from
  // --closed-day (default Monday); the driver finds the NEXT occurrence of
  // that weekday in LOCAL time. toISOString() is UTC, so a WIB morning
  // (e.g. Tue 04:00 WIB = Mon 21:00 UTC) produced the previous day —
  // the driver once tested a Sunday while calling it Monday.
  // Shared minimal fill: everything valid except the day being tested,
  // so the day is the only possible blocker. Returns what was selected,
  // for the positive control's price check.
  const fillMinimal = (dateStr) => page.evaluate((ds) => {
    const form = document.querySelector('form');
    const date = form.querySelector('input[type="date"]');
    date.value = ds;
    date.dispatchEvent(new Event('input', { bubbles: true }));
    date.dispatchEvent(new Event('change', { bubbles: true }));
    const name = form.querySelector('input[name*="nama"], input[name*="name"], input[type="text"]');
    if (name && !name.value) { name.value = 'Ratna'; name.dispatchEvent(new Event('input', { bubbles: true })); }
    const qty = form.querySelector('input[type="number"]');
    if (qty) { qty.value = '1'; qty.dispatchEvent(new Event('input', { bubbles: true })); }
    // Button steppers (e.g. +/- buttons with a qty span): click + once.
    for (const b of form.querySelectorAll('button[aria-label^="Tambah"], button[aria-label^="Add"]')) { b.click(); break; }
    const sel = form.querySelector('select');
    let selected = null;
    if (sel && !sel.value) { sel.selectedIndex = 1; sel.dispatchEvent(new Event('change', { bubbles: true })); }
    if (sel && sel.selectedIndex > 0) {
      const opt = sel.options[sel.selectedIndex];
      const m = opt.textContent.match(/Rp\s?([\d.]+)/);
      selected = { text: opt.textContent.trim(), price: m ? parseInt(m[1].replace(/\./g, ''), 10) : null };
    }
    return selected;
  }, dateStr);
  const nextWeekday = (target) => page.evaluate((t) => {
    const d = new Date();
    d.setDate(d.getDate() + ((t - d.getDay() + 7) % 7));
    while (d.getDay() !== t) d.setDate(d.getDate() + 1); // guard: must really be that weekday
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }, target);
  const nextOpenDay = () => page.evaluate((closedIdx) => {
    const d = new Date();
    do { d.setDate(d.getDate() + 1); } while (d.getDay() === closedIdx);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }, CLOSED_DAY.index);

  if (formInfo.hasDate) {
    // The page is the oracle: does it say the shop is closed that day?
    // Element-scoped (a short element holding both the day name and
    // "tutup", e.g. the timetable row "Senin / Tutup") — a whole-body
    // match would misfire on "Senin–Jumat … tutup 20.00" (closing TIME,
    // not a closed day). A shop that never closes gets not_applicable
    // here; confirming a Monday booking is then correct, not a failure.
    const heroSaysClosed = await page.evaluate((dayName) => {
      const re = new RegExp(dayName, 'i');
      for (const el of document.querySelectorAll('body *')) {
        const t = el.textContent || '';
        if (t.length < 200 && re.test(t) && /tutup/i.test(t)) return true;
      }
      return false;
    }, CLOSED_DAY.name);
    if (!heroSaysClosed) {
      report.form.steps.push({
        step: `closed-day (${CLOSED_DAY.name})`, input: `date=(not submitted)`, output: `page does not say the shop is closed on ${CLOSED_DAY.name} — closed-day test not applicable`,
        result: 'not_applicable',
        detail: `hero mentions ${CLOSED_DAY.name}-closed: false`,
      });
    } else {
      const closedDate = await nextWeekday(CLOSED_DAY.index);
      await fillMinimal(closedDate);
      await clickSubmit();
      const closedError = await visibleError();
      const closedConfirm = await confirmationText();
      report.form.steps.push({
        step: `closed-day (${CLOSED_DAY.name})`, input: `date=${closedDate} (${CLOSED_DAY.name})`, output: closedError ?? closedConfirm ?? '(nothing happened)',
        result: closedError ? 'pass' : (closedConfirm ? 'fail' : 'fail'),
        detail: `hero mentions ${CLOSED_DAY.name}-closed: ${heroSaysClosed}`,
      });
      if (closedConfirm) {
        addFinding('CRITICAL', 'form', `form confirms a ${CLOSED_DAY.name} booking (${closedDate}) while the page says the shop is closed on ${CLOSED_DAY.name}`,
          closedConfirm.slice(0, 150));
      } else if (!closedError) {
        addFinding('MAJOR', 'form', `${CLOSED_DAY.name} date neither rejected with a visible message nor confirmed — silent behaviour`, `date=${closedDate}`);
      }
    }

    // 3b. Open-day positive control — a working day MUST confirm. Without
    // it, a form that rejects everything would pass the closed-day test.
    await page.goto(page.url(), { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const openDate = await nextOpenDay();
    const selected = await fillMinimal(openDate);
    await clickSubmit();
    const openError = await visibleError();
    const openConfirm = await confirmationText();
    report.form.steps.push({
      step: 'open-day control', input: `date=${openDate} (working day)`, output: openConfirm ?? openError ?? '(nothing happened)',
      result: openConfirm && !openError ? 'pass' : 'fail',
      detail: selected ? `selected: ${selected.text.slice(0, 60)}` : 'no select in form',
    });
    if (!openConfirm || openError) {
      addFinding('MAJOR', 'form', 'form does not confirm a booking on an open working day', `date=${openDate}, error=${(openError || '').slice(0, 120)}`);
    } else if (selected?.price) {
      // Service-select form: the confirmation must show the booked price.
      const digits = (s) => (s || '').replace(/[^0-9]/g, '');
      if (!digits(openConfirm).includes(String(selected.price))) {
        addFinding('MAJOR', 'form', 'confirmation does not show the booked service price', `selected ${selected.text.slice(0, 60)}, confirmation: ${openConfirm.slice(0, 120)}`);
      }
    }
  } else {
    report.form.steps.push({
      step: `closed-day (${CLOSED_DAY.name})`, input: '(no date field)', output: `${CLOSED_DAY.name} closure unenforceable — form has no date field`,
      result: 'not_verified',
    });
    addFinding('MINOR', 'form', `no date field — the ${CLOSED_DAY.name} closure cannot be enforced by the form`, `a ${CLOSED_DAY.name} booking confirms without comment`);
  }

  // Fresh load before the totals step: earlier steps leave quantities,
  // a name and a date in the form, and the totals check must start at zero.
  // (page.url() — pageUrl lives in main(), not in this function's scope.)
  await page.goto(page.url(), { waitUntil: 'load' });
  await page.waitForTimeout(300);

  // 4. Multi-item totals — read prices from the form, set quantities, check the total.
  const totalCheck = await page.evaluate(() => {
    const form = document.querySelector('form');
    if (!form) return { result: 'not_applicable', detail: 'no form' };
    const priceOf = (label) => {
      const m = label.match(/Rp\s?([\d.]+)/);
      return m ? parseInt(m[1].replace(/\./g, ''), 10) : null;
    };
    const qtyInputs = [...form.querySelectorAll('input[type="number"]')];
    const steppers = [...form.querySelectorAll('.stepper')];
    const totalEl = [...form.querySelectorAll('*')].find((e) => /total/i.test(e.textContent) && e.children.length < 4 && /Rp/.test(e.textContent))
      || document.querySelector('#totalValue');
    const readTotal = () => {
      const el = totalEl || document.querySelector('#totalValue');
      if (!el) return null;
      const m = el.textContent.match(/Rp\s?([\d.]+)/);
      return m ? parseInt(m[1].replace(/\./g, ''), 10) : null;
    };
    if (steppers.length >= 2) {
      // Button-stepper form: click + 2x on item 1, 3x on item 2, compare.
      let expected = 0;
      const used = [];
      steppers.slice(0, 2).forEach((st, i) => {
        // closest() includes the element itself — the stepper IS a div, so
        // ask for its parent row, not for "any div" (which returned "−0+").
        const row = st.closest('.item-row')?.textContent
          || st.parentElement?.closest('label, div, li, tr')?.textContent || '';
        const price = priceOf(row);
        const qty = i === 0 ? 2 : 3;
        const plus = st.querySelector('button[aria-label^="Tambah"], button[aria-label^="Add"]')
          || [...st.querySelectorAll('button')].find((b) => b.textContent.trim() === '+');
        if (price) { expected += price * qty; used.push({ price, qty }); }
        for (let n = 0; n < qty; n++) plus?.click();
      });
      if (!used.length) return { result: 'not_verified', detail: 'could not parse prices from stepper rows' };
      return { result: readTotal() === expected ? 'pass' : 'fail', detail: `set ${JSON.stringify(used)}, expected Rp${expected.toLocaleString('id-ID')}, total element shows ${readTotal()}` };
    }
    if (qtyInputs.length >= 2) {
      // Multi-item form: set item 1 x2, item 2 x3 and compare.
      let expected = 0;
      const used = [];
      qtyInputs.slice(0, 2).forEach((inp, i) => {
        const row = inp.closest('label, div, li, tr')?.textContent || '';
        const price = priceOf(row);
        const qty = i === 0 ? 2 : 3;
        if (price) { expected += price * qty; used.push({ price, qty }); }
        inp.value = String(qty);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
      if (!used.length) return { result: 'not_verified', detail: 'could not parse prices from quantity rows' };
      return { result: readTotal() === expected ? 'pass' : 'fail', detail: `set ${JSON.stringify(used)}, expected Rp${expected.toLocaleString('id-ID')}, total element shows ${readTotal()}` };
    }
    // Single-item form: select first menu option, qty 2.
    const sel = form.querySelector('select');
    const qty = form.querySelector('input[type="number"]');
    if (sel && qty) {
      const opt = [...sel.options].find((o) => /Rp/.test(o.textContent));
      if (!opt) return { result: 'not_verified', detail: 'no priced option in the menu select' };
      const price = priceOf(opt.textContent);
      sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
      qty.value = '2'; qty.dispatchEvent(new Event('input', { bubbles: true }));
      return { result: readTotal() === price * 2 ? 'pass' : 'fail', detail: `2 x Rp${price.toLocaleString('id-ID')} = Rp${(price * 2).toLocaleString('id-ID')}, total element shows ${readTotal()}` };
    }
    // Service-select form (no qty inputs): pick a priced option, the live
    // price must match it. This is the service-form equivalent of totals.
    if (sel && !qty) {
      const opt = [...sel.options].find((o) => /Rp/.test(o.textContent));
      if (!opt) return { result: 'not_verified', detail: 'no priced option in the service select' };
      const price = priceOf(opt.textContent);
      sel.value = opt.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
      const liveEl = document.querySelector('#hargaLive')
        || [...form.querySelectorAll('*')].find((e) => /harga/i.test(e.textContent) && /Rp/.test(e.textContent) && e.children.length < 4);
      const shown = liveEl ? priceOf(liveEl.textContent) : null;
      return { result: shown === price ? 'pass' : 'fail', detail: `selected ${opt.textContent.trim().slice(0, 50)}, live price shows ${shown === null ? '(none)' : 'Rp' + shown.toLocaleString('id-ID')}, expected Rp${price.toLocaleString('id-ID')}` };
    }
    return { result: 'not_verified', detail: 'form structure not recognised for a totals check (no qty inputs + select)' };
  });
  report.form.steps.push({ step: 'multi-item totals', input: totalCheck.detail, output: totalCheck.detail, result: totalCheck.result });
  if (totalCheck.result === 'fail') {
    addFinding('MAJOR', 'form', 'live total does not match the prices on the page', totalCheck.detail);
  } else if (totalCheck.result === 'not_verified') {
    addFinding('MINOR', 'form', 'totals check could not be performed', totalCheck.detail);
  }
  // Single-item-only ORDER forms are a functional limitation, not a defect.
  // Stepper groups count as multi-item paths (they were missed before).
  // A service-booking form (select, no total element) books one service
  // per booking by design — that is not a limitation of the same kind.
  const qtyCount = await page.evaluate(() => document.querySelectorAll('form input[type="number"]').length
    + document.querySelectorAll('form .stepper').length);
  const selCount = await page.evaluate(() => document.querySelectorAll('form select').length);
  const hasTotalEl = await page.evaluate(() => !!document.querySelector('form #totalValue, form [id*="total"]'));
  if (qtyCount === 0 && selCount >= 1 && hasTotalEl) {
    addFinding('MINOR', 'form', 'single-item-per-order form — no multi-item path', 'a visitor ordering two different items must submit twice');
  }
}

// -------------------------------------------------------------------- finish
function finish(exitCode) {
  report.findings = findings;
  const bySev = (s) => findings.filter((f) => f.severity === s).length;
  report.summary = {
    rendered: report.rendered,
    critical: bySev('CRITICAL'), major: bySev('MAJOR'), minor: bySev('MINOR'),
    contrastFails: report.contrast.fails,
    contrastUnverifiedImageBackground: report.contrast.unverifiedImageBackground,
    renderedAudit: report.renderedAudit.active ? 'ACTIVE' : 'NOT_APPLICABLE',
    overflowWidths: Object.entries(report.widths).filter(([, w]) => w.overflow).map(([w]) => Number(w)),
    axeViolations: report.axe.violations.length,
    verdict: exitCode === 0 ? 'PASS' : 'FAIL',
  };
  writeFileSync(join(qaDir, 'qa.json'), JSON.stringify(report, null, 2));

  console.log(`\n===== qa-site: ${dir} =====`);
  console.log(`Rendered: ${report.rendered ? 'YES (live Chromium)' : 'NO — static checks only, NOT VERIFIED'}`);
  for (const [w, d] of Object.entries(report.widths)) {
    console.log(`  ${w}px: inner ${d.innerWidth} / scroll ${d.scrollWidth} ${d.overflow ? 'OVERFLOW' : 'ok'} · console errors ${d.consoleErrors.length} · failed ${d.failedRequests.length} · external ${d.externalRequests.length}`);
  }
  if (report.blockedExternal) {
    for (const [w, d] of Object.entries(report.blockedExternal.widths)) {
      console.log(`  blocked-external ${w}px: ${d.overflow ? 'OVERFLOW' : 'no overflow'} · hero ${d.heroVisible ? 'visible' : 'NOT VISIBLE'} · form ${d.formPresent ? 'visible' : 'missing/not visible'} · console errors ${d.consoleErrors.length} · page errors ${d.pageErrors.length} · local requests ${d.fallbackLocalRequests.length}`);
    }
    console.log(`  blocked-external fallback requests (basenames): ${report.blockedExternal.fallbackRequests.join(', ') || '(none)'}`);
  }
  console.log(`  images: ${report.images.filter((i) => i.loaded).length}/${report.images.length} loaded`);
  console.log(`  contrast: ${report.contrast.pairs.length - report.contrast.fails}/${report.contrast.pairs.length} pass (${report.contrast.unverifiedImageBackground} over image backgrounds — NOT verified)`);
  if (report.renderedAudit) {
    const ra = report.renderedAudit;
    if (!ra.active) {
      console.log(`  rendered-audit gates: NOT_APPLICABLE — ${ra.reason}`);
    } else {
      console.log(`  rendered-audit gates: ACTIVE (${ra.reason})`);
      for (const [w, d] of Object.entries(ra.widths)) {
        console.log(`    ${w}px: H1 ${d.h1Count} · sections ${d.sectionCount} · roles ${JSON.stringify(d.roleCounts)} · floor violations ${d.violations.length} · contrast ${d.contrast.measured - d.contrast.failures}/${d.contrast.measured} pass (${d.contrast.excluded} over image/gradient — NOT verified)`);
      }
      const mn = ra.mobileNav;
      console.log(`    mobile nav (390px): ${mn === null ? 'NOT MEASURED — no render' : !mn.applicable ? `NOT_APPLICABLE — ${mn.detail}` : mn.pass ? `PASS — ${mn.detail}` : `FAIL — ${mn.detail}`}`);
      for (const fc of ra.focusedContrast) {
        console.log(`    focused contrast ${fc.width}px: ${fc.checked} controls focused · ${fc.failures.length} below threshold${fc.failures.length ? ` — ${fc.failures.slice(0, 3).map((f) => `"${f.label}" ${f.ratio}:1 < ${f.threshold}:1`).join('; ')}` : ''}`);
      }
    }
  }
  console.log(`  layout: overlaps ${report.layout.overlaps.length} · touch targets failing ${report.layout.touchTargets.filter((t) => !t.pass).length} · long lines ${report.layout.lineLength.length}`);
  console.log(`  axe violations: ${report.axe.violations.length} (${report.axe.violations.map((v) => `${v.id}:${v.impact}`).join(', ') || 'none'})`);
  for (const s of report.form.steps) console.log(`  form — ${s.step}: ${s.result} — ${s.output ?? s.detail ?? ''}`);
  if (report.v23) {
    if (!report.v23.active) {
      console.log(`  v2.3 gates: NOT_APPLICABLE — ${report.v23.reason}`);
    } else {
      const v = report.v23;
      const cc = v.cssCounts ?? { hover: '?', transition: '?' };
      console.log(`  v2.3 gates: ACTIVE (${v.reason}) · :hover ${cc.hover} (min ${v.thresholds.minHoverRules}) · transition ${cc.transition} (min ${v.thresholds.minTransitionRules}) · spring easing ${v.springEasing === null ? '?' : v.springEasing ? 'yes' : 'NO'} · persistent motion ${v.persistentMotion === null ? '?' : v.persistentMotion ? 'yes' : 'NO'} · stateful widget ${v.statefulWidget ?? 'NONE'} · H1 weight ${v.h1Weight ?? '?'} (min ${v.thresholds.displayWeight}) · sections ${v.sections.length}`);
      for (const s of v.sections) {
        console.log(`    v2.3 section "${s.name}": kicker ${s.kicker ? `"${s.kicker.text}"` : 'NONE'} · signature ${s.signature} · empty-field ${s.emptyFieldRatio} · components ${s.componentCount} (${s.componentKinds.join(', ') || 'none'})`);
      }
      if (v.missingContractFields.length) console.log(`    v2.3 missing contract fields: ${v.missingContractFields.join(', ')}`);
    }
  }
  if (report.v25) {
    if (!report.v25.active) {
      console.log(`  v2.5 gates: NOT_APPLICABLE — ${report.v25.reason}`);
    } else {
      const v = report.v25;
      const lm = v.lenisReducedMotion;
      const wf = v.webglFallback;
      const sp = v.scrollPass;
      console.log(`  v2.5 gates: ACTIVE (${v.reason}) · Lenis enabled ${v.thresholds.lenisEnabled} · WebGL library ${v.thresholds.webglLibrary}`);
      console.log(`    v2.5 Lenis under reduced motion: ${lm === null ? 'NOT MEASURED — no render' : !lm.applicable ? `NOT_APPLICABLE — ${lm.detail}` : lm.pass ? `PASS — ${lm.detail}` : `FAIL — ${lm.detail}`}`);
      console.log(`    v2.5 WebGL fallback (WebGL disabled, file://): ${wf === null ? 'NOT MEASURED — no render' : !wf.applicable ? `NOT_APPLICABLE — ${wf.detail}` : wf.pass ? `PASS — ${wf.detail}` : `FAIL — ${wf.detail}`}`);
      console.log(`    v2.5 scroll pass (1440px): ${sp === null ? 'NOT MEASURED — no render' : sp.pass ? `PASS — ${sp.detail}` : `FAIL — ${sp.detail}`}`);
      if (v.missingContractFields.length) console.log(`    v2.5 missing contract fields: ${v.missingContractFields.join(', ')}`);
    }
  }
  if (report.v24) {
    if (!report.v24.active) {
      console.log(`  v2.4 gates: NOT_APPLICABLE — ${report.v24.reason}`);
    } else {
      const v = report.v24;
      console.log(`  v2.4 gates: ACTIVE (${v.reason}) · column balance default ${v.thresholds.minColumnBalance} · sections ${v.sections.length}`);
      for (const s of v.sections) {
        console.log(`    v2.4 section "${s.name}": worst column balance ${s.worstBalance === null ? 'n/a (no side-by-side rows)' : s.worstBalance} (min ${s.minColumnBalance}) · rows ${s.rows.map((r) => `${r.balance}[${r.heights.join('/')}]`).join(', ') || 'none'}`);
      }
      const so = v.summaryOrder;
      console.log(`    v2.4 summary order (390px): ${so === null ? 'NOT MEASURED — no render' : !so.applicable ? `NOT_APPLICABLE — ${so.detail}` : so.pass ? `PASS — ${so.detail}` : `FAIL — ${so.detail}`}`);
      if (v.missingContractFields.length) console.log(`    v2.4 missing contract fields: ${v.missingContractFields.join(', ')}`);
    }
  }
  if (findings.length) {
    console.log('\nFindings:');
    for (const f of findings) console.log(`  [${f.severity}] ${f.area}: ${f.message}${f.evidence ? ` — ${f.evidence}` : ''}`);
  }
  console.log(`\nQA ${report.summary.verdict} — ${report.summary.critical} CRITICAL, ${report.summary.major} MAJOR, ${report.summary.minor} MINOR`);
  console.log(`Evidence: ${join(qaDir, 'qa.json')} + screenshots in ${qaDir}`);
  console.log('NOT tested: screen reader, real-device rendering. (Reduced-motion is tested only for the Lenis gate.)');
  exitAfterFlush(exitCode);
}

main().catch((err) => {
  console.error(`qa-site crashed: ${err.message}`);
  staticChecks();
  addFinding('CRITICAL', 'render', 'qa-site crashed before completing — rendered QA NOT VERIFIED', err.message.split('\n')[0]);
  finish(1);
});
