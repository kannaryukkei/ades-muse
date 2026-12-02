#!/usr/bin/env node
/**
 * reference-inspector.mjs — ADES-Muse v1
 *
 * Captures rendered references the way the Visual Contract needs them:
 * real pages, in a real browser, at desktop (1440x1000) and mobile (390x844).
 *
 * Usage: node scripts/reference-inspector.mjs <url1> [url2 ...] [--out <dir>] [--render] [--local]
 *   Default output dir: ./reference-intelligence (relative to cwd).
 *
 * Render mode (--render, v2.4): for each reference, capture screenshots
 * (1440 + 390) AND extract pattern-level observations in machine-readable
 * form — layout grid, focal point, loud/quiet elements, color roles, and
 * photo type — written as `patternObservations` in references.json. The
 * observations are rule-based measurements from the live DOM + the render;
 * anything the script cannot measure from the DOM (e.g. whether a hero
 * photo shows a human moment) is recorded as NOT_DETERMINED for the
 * author/operator to judge from the screenshot, never guessed.
 * The observations are usable by the builder and recordable in the
 * contract (see docs/pattern-library.md § workflow). Default mode
 * (no --render) is unchanged: evidence + interpretation + empty
 * designImplications, exactly as in v1.
 *
 * --local: allow file:// URLs (local comparator/build files, e.g. the
 * Arunika file). Without it only http(s) is accepted. file:// URLs are
 * never fetched over the network; the flag only opts in to reading a
 * local file the operator named on the command line.
 *
 * Bounded by design (the spec, not a suggestion):
 *   - max 5 URLs, max 3 pages per URL, max 8 interactions total per URL
 *   - 10s navigation timeout per page
 *   - SSRF guard: rejects non-HTTP(S) schemes and private/LAN hosts
 *     (localhost, 127.x, 10.x, 172.16-31.x, 192.168.x, ::1, 0.0.0.0).
 *     DNS is not resolved by this script — the guard is hostname-based,
 *     which is the cheap 90% case; it is not a substitute for a network
 *     egress policy. Say so if anyone asks.
 *
 * Output per reference, three separated layers — never blended:
 *   1. observableEvidence — captured facts only, each with url + viewport +
 *      screenshot path (title, headings, hero text, hero colours/fonts,
 *      CTAs, image count, console errors). A URL is never evidence; only
 *      a captured render is.
 *   2. interpretation — labelled as interpretation. This script performs
 *      NO semantic-AI interpretation (rule-based observations only, e.g.
 *      "hero occupies >60% of the first viewport"). Anything interpretive
 *      beyond that is left empty for the author/operator.
 *   3. designImplications { steal[], avoid[], ban[] } — EMPTY by default
 *      with a note that implications are the author/operator's judgment,
 *      never auto-generated claims. The script will not invent a design
 *      lesson from a page it merely loaded.
 *
 * Rights: each reference records what was observed about image/media
 * provenance only as far as the page shows it (alt text, obvious stock
 * marks); it does not assert a licence.
 *
 * Exit 0 only if every URL produced a usable intended page at both viewports.
 * Challenge/interstitial pages are retained as evidence of a blocked capture,
 * but they do not count as inspected references and cause exit 1.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { classifyReferencePage } from './reference-page-status.mjs';

const MAX_URLS = 5;
const MAX_PAGES = 3;
const MAX_INTERACTIONS = 8;
const NAV_TIMEOUT_MS = 10_000;

function fail(msg) {
  console.error(`reference-inspector: ${msg}`);
  process.exit(2);
}

// ---------------------------------------------------------------- SSRF guard
function isPrivateHost(hostname) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h === '::1' || h === '0.0.0.0') return true;
  const ip = isIP(h);
  if (ip === 4) {
    const [a, b] = h.split('.').map(Number);
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true; // link-local
    if (a === 0) return true;
  }
  if (ip === 6) {
    if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe8') || h.startsWith('fe9') || h.startsWith('fea') || h.startsWith('feb')) return true;
  }
  return false;
}

async function guardUrl(raw, allowLocal) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, reason: `not a URL: ${raw}` };
  }
  if (u.protocol === 'file:') {
    if (!allowLocal) return { ok: false, reason: `file:// URL needs --local (explicit opt-in for local files)` };
    return { ok: true, url: u.href };
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    return { ok: false, reason: `scheme ${u.protocol} is not http(s)` };
  }
  if (isPrivateHost(u.hostname)) {
    return { ok: false, reason: `host ${u.hostname} is private/local — SSRF guard` };
  }
  // Resolve DNS and check the resolved address too (a public hostname that
  // resolves to a private IP is the same attack through a different door).
  try {
    const addrs = await lookup(u.hostname, { all: true });
    for (const a of addrs) {
      if (isPrivateHost(a.address)) {
        return { ok: false, reason: `host ${u.hostname} resolves to private IP ${a.address} — SSRF guard` };
      }
    }
  } catch (err) {
    return { ok: false, reason: `DNS lookup failed for ${u.hostname}: ${err.code ?? err.message}` };
  }
  return { ok: true, url: u.href };
}

// ---------------------------------------------------------------------- args
const args = process.argv.slice(2);
const renderMode = args.includes('--render');
const allowLocal = args.includes('--local');
const outIdx = args.indexOf('--out');
const outDir = resolve(outIdx >= 0 ? args[outIdx + 1] : 'reference-intelligence');
const urls = args.filter((a, i) => a !== '--out' && i !== outIdx + 1 && !a.startsWith('--'));
if (!urls.length) fail('Usage: node scripts/reference-inspector.mjs <url1> [url2 ...] [--out <dir>] [--render] [--local]');
if (urls.length > MAX_URLS) fail(`max ${MAX_URLS} URLs per run (got ${urls.length}) — split the run`);
if (renderMode) console.log('render mode: pattern observations will be extracted per viewport (layout grid, focal point, loud/quiet, color roles, photo type).');

mkdirSync(outDir, { recursive: true });

// ------------------------------------------------------- per-page capture
async function capturePage(page, url, viewport, shotPath, interactionsLeft, renderMode) {
  const consoleErrors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
  page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));
  await page.setViewportSize(viewport);
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT_MS });
  const httpStatus = response?.status() ?? null;
  await page.waitForTimeout(800);

  // Up to MAX_INTERACTIONS per URL total, shared across pages: here we spend
  // at most 2 — scroll to the bottom (to trigger lazy content) and back.
  if (interactionsLeft.value > 0) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    interactionsLeft.value -= 1;
    await page.evaluate(() => window.scrollTo(0, 0));
    interactionsLeft.value -= 1;
  }
  await page.screenshot({ path: shotPath, fullPage: false });

  const pageIdentity = await page.evaluate(() => ({ title: document.title, bodyText: (document.body?.innerText || '').slice(0, 4000) }));
  const pageStatus = classifyReferencePage({ ...pageIdentity, httpStatus });

  const facts = await page.evaluate(() => {
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const hero = document.querySelector('header, [class*="hero"], section:first-of-type, main > *:first-child');
    const hcs = cs(hero);
    const h1 = document.querySelector('h1');
    const headings = [...document.querySelectorAll('h1, h2, h3')].slice(0, 10).map((h) => ({
      level: h.tagName, text: h.textContent.trim().slice(0, 100),
    }));
    const ctas = [...document.querySelectorAll('a, button')].filter((e) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < window.innerHeight;
    }).slice(0, 8).map((e) => e.textContent.trim().slice(0, 60)).filter(Boolean);
    const imgs = [...document.querySelectorAll('img')];
    return {
      title: document.title,
      headings,
      heroText: (h1?.textContent || hero?.textContent || '').trim().slice(0, 300),
      heroBackground: hcs ? hcs.backgroundColor : null,
      heroColor: hcs ? hcs.color : null,
      heroFontFamily: hcs ? hcs.fontFamily : null,
      heroFontSizePx: hcs ? parseFloat(hcs.fontSize) : null,
      bodyFontFamily: cs(document.body)?.fontFamily ?? null,
      ctas,
      imageCount: imgs.length,
      imagesLoaded: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
      imageAlts: imgs.slice(0, 10).map((i) => i.alt || '(no alt)'),
      pageHeightPx: document.body.scrollHeight,
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };
  });
  page.removeAllListeners();
  const patternObservations = renderMode ? await extractPatternObservations(page) : null;
  return { facts, consoleErrors, pageStatus, patternObservations };
}

// ------------------------------------------------- render-mode observations
// Rule-based only: measurements from the live DOM + the captured render.
// Anything the DOM cannot establish (notably: does the hero photo show a
// human moment?) is NOT_DETERMINED — the author judges it from the
// screenshot and records it in the pattern record / contract. The script
// never guesses it.
async function extractPatternObservations(page) {
  return await page.evaluate(() => {
    const inViewport = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.top < window.innerHeight && r.bottom > 0;
    };
    const textOf = (el) => (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);

    // --- layout grid: sections, hero shape, page height
    // NOTE: a combined selector list returns the first match in DOCUMENT
    // order, so a nav <header> (67px) would beat a later .hero (761px).
    // Try the selectors in priority order, one querySelector each.
    const hero = (() => {
      for (const sel of ['[class*="hero"]', 'header.hero', 'section:first-of-type', 'header', 'main > *:first-child']) {
        const el = document.querySelector(sel);
        if (el) return el;
      }
      return null;
    })();
    const heroCs = hero ? getComputedStyle(hero) : null;
    const heroRect = hero?.getBoundingClientRect();
    const sections = [...document.querySelectorAll('section, header, footer')]
      .map((s) => {
        const r = s.getBoundingClientRect();
        const h = s.querySelector(':scope h1, :scope h2');
        return {
          heading: h ? textOf(h) : null,
          heightPx: Math.round(r.height),
          background: getComputedStyle(s).backgroundColor,
        };
      })
      .filter((s) => s.heightPx > 40);
    const layoutGrid = {
      sectionCount: sections.length,
      sections: sections.slice(0, 16),
      hero: hero ? {
        heightPx: Math.round(heroRect.height),
        heroViewportShare: +(heroRect.height / window.innerHeight).toFixed(2),
        display: heroCs.display,
        gridColumns: heroCs.gridTemplateColumns && heroCs.gridTemplateColumns !== 'none' ? heroCs.gridTemplateColumns : null,
        flexDirection: heroCs.display.includes('flex') ? heroCs.flexDirection : null,
      } : null,
      pageHeightPx: document.body.scrollHeight,
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
    };

    // --- focal point: the largest-type element above the fold
    const candidates = [...document.querySelectorAll('h1, h2, h3, p, a, button, span, div')]
      .filter(inViewport)
      .filter((el) => el.children.length === 0 || el.tagName.match(/^H[123]$/))
      .map((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { el, size: parseFloat(cs.fontSize), weight: cs.fontWeight, text: textOf(el), color: cs.color, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width) };
      })
      .filter((c) => c.text && c.size >= 12);
    candidates.sort((a, b) => b.size - a.size || b.text.length - a.text.length);
    const focal = candidates[0] || null;
    const focalPoint = focal
      ? { tag: focal.el.tagName, text: focal.text, fontSizePx: focal.size, fontWeight: focal.weight, color: focal.color, x: focal.x, y: focal.y, widthPx: focal.w }
      : null;

    // --- loud / quiet: heavy or huge type above the fold vs body copy
    const loud = [...document.querySelectorAll('h1, h2, h3, p, a, button, span')]
      .filter(inViewport)
      .filter((el) => el.children.length === 0 || /^H[123]$/.test(el.tagName))
      .map((el) => {
        const cs = getComputedStyle(el);
        return { text: textOf(el), fontSizePx: parseFloat(cs.fontSize), fontWeight: cs.fontWeight };
      })
      .filter((c) => c.text && (parseInt(c.fontWeight, 10) >= 800 || c.fontSizePx >= 40));
    const quiet = [...document.querySelectorAll('p')]
      .filter(inViewport)
      .filter((el) => { const cs = getComputedStyle(el); return parseFloat(cs.fontSize) <= 18 && parseInt(cs.fontWeight, 10) < 700; })
      .length;
    const loudQuiet = {
      loudCount: loud.length,
      loudElements: loud.slice(0, 8),
      quietParagraphsAboveFold: quiet,
      // One loud thing and the rest quiet is the Arunika shape; many loud
      // things and nothing quiet is the Senja R2 shape (verdict #13).
      verdictHint: loud.length <= 3 ? 'one-or-few loud elements (focal point likely holds)' : 'many loud elements — check the render: is anything quiet?',
    };

    // --- color roles: section backgrounds + CTA button colors
    const bgCounts = {};
    sections.forEach((s) => { bgCounts[s.background] = (bgCounts[s.background] || 0) + 1; });
    const ctaColors = [...document.querySelectorAll('a, button')]
      .filter(inViewport)
      .map((el) => ({ text: textOf(el), background: getComputedStyle(el).backgroundColor, color: getComputedStyle(el).color }))
      .filter((c) => c.text && c.background !== 'rgba(0, 0, 0, 0)' && c.background !== 'transparent');
    const distinctCtaBgs = [...new Set(ctaColors.map((c) => c.background))];
    const colorRoles = {
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      bodyColor: getComputedStyle(document.body).color,
      sectionBackgrounds: Object.entries(bgCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([color, sections]) => ({ color, sections })),
      ctaButtonsAboveFold: ctaColors.slice(0, 10),
      distinctCtaBackgrounds: distinctCtaBgs.length,
      // A signal color earns its job only if it is used for ONE job
      // (Arunika: green = WhatsApp/live, 2 buttons + 2 dots). If the
      // primary-action color appears on many unrelated buttons, it is a
      // fourth voice fighting the palette (Senja R2, verdict #13).
      signalColorHint: distinctCtaBgs.length <= 2
        ? 'few CTA colors — a signal color can own one job'
        : `${distinctCtaBgs.length} distinct CTA backgrounds above the fold — check whether any one color owns a single job`,
    };

    // --- photo type: raster photo vs SVG illustration vs none, hero only.
    // Human-moment judgment is NOT determinable from the DOM.
    const heroImg = hero?.querySelector('img') || document.querySelector('header img, [class*="hero"] img');
    const heroBg = heroCs?.backgroundImage && heroCs.backgroundImage !== 'none' ? heroCs.backgroundImage.slice(0, 120) : null;
    let photoType;
    if (heroImg) {
      const src = (heroImg.currentSrc || heroImg.src || '').split('?')[0];
      const isSvg = /\.svg$/i.test(src) || (heroImg.src || '').startsWith('data:image/svg');
      photoType = {
        kind: isSvg ? 'illustration-svg' : 'photo',
        alt: heroImg.alt || '(no alt)',
        naturalSize: `${heroImg.naturalWidth}x${heroImg.naturalHeight}`,
        loaded: heroImg.complete && heroImg.naturalWidth > 0,
        src: src.slice(-80),
        humanMoment: 'NOT_DETERMINED — judge from the screenshot: does the photo show a person doing the work (human moment) or an empty room / object only?',
      };
    } else if (heroBg) {
      photoType = { kind: 'css-background', backgroundImage: heroBg, humanMoment: 'NOT_DETERMINED — judge from the screenshot.' };
    } else {
      photoType = { kind: 'none', humanMoment: 'NOT_DETERMINED — no hero image found.' };
    }

    return { layoutGrid, focalPoint, loudQuiet, colorRoles, photoType };
  });
}

// ---------------------------------------------------------------------- main
async function main() {
  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (err) {
    fail(`Playwright not installed: ${err.message} — run: npm.cmd install`);
  }

  const results = [];
  let browser;
  try {
    browser = await chromium.launch();
  } catch (err) {
    fail(`Chromium could not launch: ${err.message.split('\n')[0]} — run: npx.cmd playwright install chromium`);
  }

  for (const raw of urls) {
    const guard = await guardUrl(raw, allowLocal);
    if (!guard.ok) {
      console.error(`SKIP  ${raw} — ${guard.reason}`);
      results.push({ url: raw, status: 'rejected', reason: guard.reason });
      continue;
    }
    const url = guard.url;
    const slug = url.startsWith('file://')
      ? (decodeURIComponent(url).split('/').filter(Boolean).slice(-2).join('-').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'local-file')
      : url.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'reference';
    const refDir = join(outDir, slug);
    mkdirSync(refDir, { recursive: true });
    const context = await browser.newContext();
    const interactionsLeft = { value: MAX_INTERACTIONS };
    const evidence = [];
    const errors = [];
    try {
      // Page 1: the URL itself, desktop + mobile. Pages 2–3 (same-site
      // navigation) are supported by the bound but not needed for a
      // reference capture; we spend the budget on the two viewports.
      for (const [label, viewport] of [
        ['desktop', { width: 1440, height: 1000 }],
        ['mobile', { width: 390, height: 844 }],
      ]) {
        const page = await context.newPage();
        const shotPath = join(refDir, `${label}.png`);
        try {
          const { facts, consoleErrors, pageStatus, patternObservations } = await capturePage(page, url, viewport, shotPath, interactionsLeft, renderMode);
          evidence.push({
            url, viewport: label, width: viewport.width, height: viewport.height,
            screenshot: shotPath, consoleErrors, pageStatus, ...facts,
            ...(patternObservations ? { patternObservations } : {}),
          });
          const marker = pageStatus.status === 'usable' ? 'OK' : 'BLOCKED';
          console.log(`  ${marker}  ${label} ${viewport.width}x${viewport.height} — "${facts.title.slice(0, 60)}"${pageStatus.reason ? ` — ${pageStatus.reason}` : ''}`);
        } catch (err) {
          errors.push(`${label}: ${err.message.split('\n')[0]}`);
          console.error(`  FAIL ${label}: ${err.message.split('\n')[0]}`);
        } finally {
          await page.close();
        }
      }
    } finally {
      await context.close();
    }

    results.push({
      url,
      status: evidence.length ? (errors.length ? 'partial' : evidence.some((e) => e.pageStatus.status !== 'usable') ? 'blocked' : 'captured') : 'failed',
      errors,
      // Layer 1 — observable evidence only. Captured facts with url + viewport + screenshot.
      observableEvidence: evidence,
      // Layer 2 — interpretation. Rule-based only; no semantic-AI
      // interpretation is performed or claimed by this script.
      interpretation: evidence.length
        ? 'NOT_PERFORMED by this script (rule-based capture only). Any interpretation below is the author/operator\'s, not the tool\'s. Rule-based observations: ' +
          evidence.map((e) => `${e.viewport}: ${e.imageCount} images (${e.imagesLoaded} loaded), ${e.ctas.length} above-fold CTAs, horizontal overflow ${e.horizontalOverflow}`).join('; ')
        : 'NOT_PERFORMED — no evidence was captured.',
      // Layer 3 — design implications. EMPTY by design: implications are the
      // author/operator's judgment, never auto-generated claims.
      designImplications: {
        steal: [],
        avoid: [],
        ban: [],
        note: 'Empty by design. Steal/avoid/ban lines are written by the author/operator from the observable evidence above, each tied to a captured fact. This script does not invent design lessons.',
      },
      rights: 'Not asserted by this script. Image provenance is recorded only as far as the page shows it (alt text, obvious marks). Check the source site\'s licence before reusing anything.',
    });
    console.log(`DONE ${url} — ${evidence.length}/2 viewports captured`);
  }

  await browser.close();
  const outFile = join(outDir, 'references.json');
  writeFileSync(outFile, JSON.stringify({ date: new Date().toISOString(), renderMode, bounds: { maxUrls: MAX_URLS, maxPagesPerUrl: MAX_PAGES, maxInteractionsPerUrl: MAX_INTERACTIONS, navTimeoutMs: NAV_TIMEOUT_MS }, references: results }, null, 2));
  const captured = results.filter((r) => r.status === 'captured').length;
  const blocked = results.filter((r) => r.status === 'blocked').length;
  console.log(`\n${captured}/${results.length} references fully usable; ${blocked} blocked; ${results.filter((r) => r.status === 'partial').length} partial. Output: ${outFile}`);
  if (renderMode) console.log('Render mode: each captured viewport carries patternObservations { layoutGrid, focalPoint, loudQuiet, colorRoles, photoType } — rule-based measurements; photoType.humanMoment is NOT_DETERMINED by the script and must be judged from the screenshot.');
  console.log('Layers per reference: observableEvidence (captured facts) / interpretation (NOT_PERFORMED by script) / designImplications (empty — author/operator judgment).');
  process.exit(results.some((r) => ['failed', 'rejected', 'blocked', 'partial'].includes(r.status)) ? 1 : 0);
}

main().catch((err) => fail(err.message));
