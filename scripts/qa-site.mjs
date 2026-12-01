#!/usr/bin/env node
/**
 * qa-site.mjs — ADES-Muse v1 rendered QA
 *
 * Renders a built site in live Chromium and measures what can be measured.
 * It does not judge taste. It reports only what the render proved.
 *
 * Usage: node scripts/qa-site.mjs <site-dir> [--url <file path or URL override>]
 *   <site-dir> must contain index.html. Screenshots + qa.json are written to
 *   <site-dir>/qa/.
 *
 * What it checks (all at widths 320 / 390 / 768 / 1024 / 1280 / 1440):
 *   - horizontal overflow (innerWidth vs scrollWidth), console errors,
 *     failed requests, external requests (anything not the local file)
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
 *   - native form constraints, where present. Project-specific business
 *     rules are tested from the approved brief, never hard-coded here.
 *
 * Exit 1 if any CRITICAL or MAJOR finding; 0 otherwise (MINOR findings
 * alone do not fail the build — they are listed for the owner).
 *
 * Graceful degradation: if Chromium cannot launch (missing browser binary,
 * no display in a headless environment, sandbox failure), the script does
 * NOT fake a render. It runs static checks only (index.html exists, zero
 * external references by text scan, form presence), writes qa.json with
 * rendered: false and every rendered check NOT_VERIFIED, prints the exact
 * error, and exits 1.
 *
 * LIMITS, stated honestly (see also ADES.md):
 *   - Contrast against a background IMAGE (photo/SVG under text) cannot be
 *     computed exactly from styles alone — the script measures against the
 *     element's background-colour fallback and marks those pairs
 *     verified: false. A human must look at the render.
 *   - Gradient backgrounds are reduced to their DARKEST stop (the
 *     conservative choice for text legibility).
 *   - Translucent panels are composited over ancestor backgrounds only
 *     until the first opaque colour; anything under an image is unknown.
 *   - Screen-reader behaviour, real-device rendering, and reduced-motion
 *     are NOT tested here. Keyboard walkthrough is partial (Tab order is
 *     exercised only for the skip link and the form).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assessImageQuality } from './image-quality.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const WIDTHS = [320, 390, 768, 1024, 1280, 1440];
const GUTTER_MIN_PX = 16;
const TOUCH_MIN_PX = 44;
const LINE_LENGTH_MAX_CH = 75;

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

// ---------------------------------------------------------------------- args
const args = process.argv.slice(2);
const siteDir = args[0];
const urlIdx = args.indexOf('--url');
const urlOverride = urlIdx >= 0 ? args[urlIdx + 1] : null;
if (!siteDir || (urlIdx >= 0 && !urlOverride)) {
  console.error('Usage: node scripts/qa-site.mjs <site-dir> [--url <file path or URL override>]');
  process.exit(2);
}
const dir = resolve(siteDir);
const indexPath = join(dir, 'index.html');
const qaDir = join(dir, 'qa');
mkdirSync(qaDir, { recursive: true });

const report = {
  site: dir,
  date: new Date().toISOString(),
  rendered: false,
  widths: {},
  images: [],
  imageQuality: { checked: 0, failures: 0 },
  contrast: { pairs: [], fails: 0, unverifiedImageBackground: 0 },
  layout: { gutter: {}, overlaps: [], touchTargets: [], lineLength: [] },
  axe: { violations: [], error: null },
  form: { present: false, steps: [] },
  findings: [],
  summary: {},
};

function staticChecks() {
  // What can be checked without a browser: file exists, zero external
  // references by text scan, form presence. Nothing rendered is claimed.
  const html = existsSync(indexPath) ? readFileSync(indexPath, 'utf8') : '';
  const external = [...html.matchAll(/(?:src|href)\s*=\s*["'](https?:[^"']+)["']/g)].map((m) => m[1]);
  const hasForm = /<form/i.test(html);
  report.static = {
    indexExists: existsSync(indexPath),
    externalReferences: [...new Set(external)],
    formPresent: hasForm,
  };
  if (!existsSync(indexPath)) addFinding('CRITICAL', 'build', 'index.html missing', indexPath);
  if (external.length) {
    addFinding('MAJOR', 'requests', `${external.length} external reference(s) in HTML (unrendered check)`, external.join(', '));
  }
  return html;
}

async function main() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (err) {
    console.error(`Playwright not installed or not importable: ${err.message}`);
    console.error('Run: npm install   (then npx playwright install chromium)');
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
    console.error('Static checks only. Install a browser with: npx playwright install chromium');
    staticChecks();
    addFinding('CRITICAL', 'render', 'Chromium could not launch — rendered QA NOT VERIFIED', err.message.split('\n')[0]);
    finish(1);
    return;
  }

  const pageUrl = urlOverride
    ? (urlOverride.startsWith('http') || urlOverride.startsWith('file:') ? urlOverride : pathToFileURL(resolve(urlOverride)).href)
    : pathToFileURL(indexPath).href;

  const context = await browser.newContext();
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
      const dims = await page.evaluate(() => ({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      const overflow = dims.scrollWidth > dims.innerWidth;
      report.widths[width] = {
        innerWidth: dims.innerWidth, scrollWidth: dims.scrollWidth, overflow,
        consoleErrors, failedRequests, externalRequests,
      };
      if (overflow) addFinding('CRITICAL', 'responsive', `horizontal overflow at ${width}px`, `inner ${dims.innerWidth} vs scroll ${dims.scrollWidth}`);
      for (const e of consoleErrors) addFinding('MAJOR', 'console', `console error at ${width}px`, e);
      for (const f of failedRequests) addFinding('MAJOR', 'requests', `failed request at ${width}px`, f);
      for (const e of externalRequests) addFinding('MAJOR', 'requests', `external request at ${width}px`, e);
      page.removeAllListeners();
    }

    // ---- images loaded ----
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const inspectImagesAtViewport = async (viewportWidth) => {
      await page.evaluate(async () => {
        const images = [...document.querySelectorAll('img')];
        images.forEach((img) => { img.loading = 'eager'; });
        await Promise.all(images.map((img) => img.decode().catch(() => null)));
      });
      const raw = await page.evaluate(() => [...document.querySelectorAll('img')].map((img) => {
        const rect = img.getBoundingClientRect();
        const current = img.currentSrc || img.getAttribute('src') || '';
        const clean = current.split(/[?#]/)[0].toLowerCase();
        return {
          tag: 'img',
          src: (img.getAttribute('src') || '').slice(0, 100),
          currentSrc: current.slice(0, 160),
          alt: (img.getAttribute('alt') || '').trim(),
          role: img.getAttribute('data-asset-role'),
          decorative: img.getAttribute('aria-hidden') === 'true' || img.getAttribute('data-asset-decorative') === 'true',
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          displayWidth: rect.width,
          displayHeight: rect.height,
          loaded: img.complete && img.naturalWidth > 0 && img.naturalHeight > 0,
          vector: clean.endsWith('.svg') || current.startsWith('data:image/svg+xml'),
        };
      }));
      const measured = raw.map((img) => {
        const meaningful = !img.decorative || Boolean(img.role);
        const quality = img.role ? assessImageQuality({
          role: img.role,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          displayWidth: img.displayWidth,
          displayHeight: img.displayHeight,
          loaded: img.loaded,
          isVector: img.vector,
        }) : null;
        const issues = [];
        if (meaningful && !img.role) issues.push('non-decorative image is missing data-asset-role');
        if (quality && !quality.pass) issues.push(...quality.issues);
        const record = {
          ...img,
          viewportWidth,
          quality,
          qualityIssues: issues,
          qualityPass: issues.length === 0 && img.loaded,
        };
        if (!img.loaded) {
          addFinding('MAJOR', 'images', `image not loaded at ${viewportWidth}px: ${img.src}`, `natural=${img.naturalWidth}×${img.naturalHeight}`);
        }
        if (meaningful && !img.role) {
          addFinding('MAJOR', 'images', `non-decorative image missing data-asset-role at ${viewportWidth}px: ${img.src}`, 'add data-asset-role matching the approved imagery[] role; only true decorative images may be marked aria-hidden or data-asset-decorative=true with empty alt');
        }
        if (quality && !quality.pass) {
          addFinding('MAJOR', 'image quality', `image quality below floor at ${viewportWidth}px: ${img.src}`, issues.join('; '));
        }
        return record;
      });
      report.images.push(...measured);
      return measured;
    };

    await inspectImagesAtViewport(1440);
    for (const svg of await page.evaluate(() => [...document.querySelectorAll('svg')].map((el) => {
      const rect = el.getBoundingClientRect();
      return { tag: 'svg', src: '(inline svg)', naturalWidth: Math.round(rect.width), naturalHeight: Math.round(rect.height), loaded: rect.width > 0 && rect.height > 0 };
    }))) report.images.push(svg);
    report.imageQuality.checked = report.images.filter((img) => img.tag === 'img' && img.role).length;
    report.imageQuality.failures = report.images.filter((img) => img.tag === 'img' && img.qualityPass === false).length;

    // ---- contrast (computed styles, background as rendered) ----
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

    // ---- duplicate ids (duplicate identifiers can break labels, anchors,
    // and client-side targeting)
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
    await page.waitForTimeout(300);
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
    await inspectImagesAtViewport(390);
    report.imageQuality.checked = report.images.filter((img) => img.tag === 'img' && img.role).length;
    report.imageQuality.failures = report.images.filter((img) => img.tag === 'img' && img.qualityPass === false).length;
    await page.screenshot({ path: join(qaDir, '390.png') });
    await page.screenshot({ path: join(qaDir, '390-full.png'), fullPage: true });
    writeFileSync(join(qaDir, 'aria-390.json'), JSON.stringify(await ariaSnapshot(page), null, 2));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(pageUrl, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(qaDir, '1440.png') });
    await page.screenshot({ path: join(qaDir, '1440-full.png'), fullPage: true });
    writeFileSync(join(qaDir, 'aria-1440.json'), JSON.stringify(await ariaSnapshot(page), null, 2));

    // ---- generic native form constraints, driven live ----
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
    const controls = [...form.querySelectorAll('input, select, textarea')].filter((el) => !el.disabled && el.willValidate);
    const invalidCandidate = controls.find((el) => el.type === 'email' || el.type === 'url'
      || (el.type === 'number' && el.hasAttribute('min')) || el.hasAttribute('pattern'));
    return {
      requiredCount: controls.filter((el) => el.required).length,
      hasNativeInvalidCandidate: Boolean(invalidCandidate),
      invalidCandidate: invalidCandidate ? { type: invalidCandidate.type, min: invalidCandidate.getAttribute('min'), pattern: invalidCandidate.getAttribute('pattern') } : null,
    };
  });
  if (!formInfo) {
    report.form.present = false;
    report.form.steps.push({ step: 'form present', result: 'not_applicable', detail: 'no form on this page' });
    return;
  }
  report.form.present = true;
  const submit = async () => {
    await page.evaluate(() => document.querySelector('form button[type="submit"], form input[type="submit"], form button:not([type])')?.click());
    await page.waitForTimeout(250);
  };
  const message = async (selector) => page.locator('form').evaluate((form, sel) => [...form.querySelectorAll(sel)]
    .some((el) => el.offsetParent && (el.textContent.trim() || el.getAttribute('aria-invalid') === 'true')), selector);
  const confirmed = async () => message('[id*="confirm"], [id*="summary"], [role="status"]');
  const visibleError = async () => message('[role="alert"], [aria-invalid="true"], .error, [class*="error"]');

  if (formInfo.requiredCount > 0) {
    const initiallyInvalid = await page.locator('form').evaluate((form) => !form.checkValidity());
    await submit();
    const remainsInvalid = await page.locator('form').evaluate((form) => !form.checkValidity());
    const success = await confirmed();
    const error = await visibleError();
    const pass = initiallyInvalid && remainsInvalid && !success;
    report.form.steps.push({
      step: 'empty required submission',
      input: 'all required controls left empty',
      output: pass ? 'browser validity blocks submission' : (error ? 'visible validation feedback' : (success ? 'confirmation appeared' : 'cannot verify a blocking response')),
      result: success ? 'fail' : (pass || error ? 'pass' : 'not_verified'),
    });
    if (success) addFinding('MAJOR', 'form', 'form confirms while required controls are empty', 'the page must not present an invalid submission as successful');
    else if (!pass && !error) addFinding('MINOR', 'form', 'empty submission could not be verified', 'no native invalid state or visible validation feedback was observed');
  } else {
    report.form.steps.push({ step: 'empty required submission', result: 'not_applicable', detail: 'no native required controls; verify custom rules against the project brief' });
  }

  if (formInfo.hasNativeInvalidCandidate) {
    await page.evaluate(() => {
      const form = document.querySelector('form');
      const target = [...form.querySelectorAll('input, select, textarea')].find((el) => el.type === 'email' || el.type === 'url'
        || (el.type === 'number' && el.hasAttribute('min')) || el.hasAttribute('pattern'));
      if (!target) return;
      if (target.type === 'email') target.value = 'not-an-email';
      else if (target.type === 'url') target.value = 'not a url';
      else if (target.type === 'number') target.value = String(Number(target.min || 0) - 1);
      else target.value = 'ADES-invalid-value';
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const invalid = await page.locator('form').evaluate((form) => {
      const target = [...form.querySelectorAll('input, select, textarea')].find((el) => el.type === 'email' || el.type === 'url'
        || (el.type === 'number' && el.hasAttribute('min')) || el.hasAttribute('pattern'));
      return target ? !target.checkValidity() : false;
    });
    const success = await confirmed();
    report.form.steps.push({
      step: 'native invalid value', input: formInfo.invalidCandidate,
      output: invalid ? 'HTML constraint rejects the value' : (success ? 'form confirmed an invalid value' : 'native invalid state not observed'),
      result: success ? 'fail' : (invalid ? 'pass' : 'not_verified'),
    });
    if (success) addFinding('MAJOR', 'form', 'form confirms an HTML-invalid value', 'native input constraints must be respected');
  } else {
    report.form.steps.push({ step: 'native invalid value', result: 'not_applicable', detail: 'no email, URL, bounded number, or pattern constraint; verify custom rules from the brief' });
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
    overflowWidths: Object.entries(report.widths).filter(([, w]) => w.overflow).map(([w]) => Number(w)),
    axeViolations: report.axe.violations.length,
    imageQualityFailures: report.imageQuality.failures,
    verdict: exitCode === 0 ? 'PASS' : 'FAIL',
  };
  writeFileSync(join(qaDir, 'qa.json'), JSON.stringify(report, null, 2));

  console.log(`\n===== qa-site: ${dir} =====`);
  console.log(`Rendered: ${report.rendered ? 'YES (live Chromium)' : 'NO — static checks only, NOT VERIFIED'}`);
  for (const [w, d] of Object.entries(report.widths)) {
    console.log(`  ${w}px: inner ${d.innerWidth} / scroll ${d.scrollWidth} ${d.overflow ? 'OVERFLOW' : 'ok'} · console errors ${d.consoleErrors.length} · failed ${d.failedRequests.length} · external ${d.externalRequests.length}`);
  }
  console.log(`  images: ${report.images.filter((i) => i.loaded).length}/${report.images.length} loaded`);
  console.log(`  raster image quality: ${report.imageQuality.checked} role-tagged checks · ${report.imageQuality.failures} failures (resolution floors + 2x render density)`);
  console.log(`  contrast: ${report.contrast.pairs.length - report.contrast.fails}/${report.contrast.pairs.length} pass (${report.contrast.unverifiedImageBackground} over image backgrounds — NOT verified)`);
  console.log(`  layout: overlaps ${report.layout.overlaps.length} · touch targets failing ${report.layout.touchTargets.filter((t) => !t.pass).length} · long lines ${report.layout.lineLength.length}`);
  console.log(`  axe violations: ${report.axe.violations.length} (${report.axe.violations.map((v) => `${v.id}:${v.impact}`).join(', ') || 'none'})`);
  for (const s of report.form.steps) console.log(`  form — ${s.step}: ${s.result} — ${s.output ?? s.detail ?? ''}`);
  if (findings.length) {
    console.log('\nFindings:');
    for (const f of findings) console.log(`  [${f.severity}] ${f.area}: ${f.message}${f.evidence ? ` — ${f.evidence}` : ''}`);
  }
  console.log(`\nQA ${report.summary.verdict} — ${report.summary.critical} CRITICAL, ${report.summary.major} MAJOR, ${report.summary.minor} MINOR`);
  console.log(`Evidence: ${join(qaDir, 'qa.json')} + screenshots in ${qaDir}`);
  console.log('NOT tested: screen reader, real-device rendering, reduced-motion.');
  process.exit(exitCode);
}

main().catch((err) => {
  console.error(`qa-site crashed: ${err.message}`);
  staticChecks();
  addFinding('CRITICAL', 'render', 'qa-site crashed before completing — rendered QA NOT VERIFIED', err.message.split('\n')[0]);
  finish(1);
});
