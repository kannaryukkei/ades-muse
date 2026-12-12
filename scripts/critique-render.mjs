#!/usr/bin/env node
/**
 * critique-render.mjs — Fase 12: visual critique FROM THE RENDER.
 *
 *   node scripts/critique-render.mjs <site-dir> [--out <critique.json>]
 *       [--shots-dir <dir>] [--label <name>]
 *
 * Serves <site-dir> over local HTTP, renders it in Playwright Chromium
 * at 1440x900 and 390x844, screenshots hero + full page, and measures
 * the render itself (never the contract text): section geometry, hero
 * height, CTA position vs the fold, overflow, column balance, gaps,
 * repetition, and computed text contrast. Each finding names a concrete
 * area (section + y-range + measured value) and a machine-actionable
 * suggestion the loop (src/compiler/iterate.mjs) can apply — or is
 * marked NOT fixable by the loop when no contract edit can fix it.
 *
 * HONESTY: this is measurement, not taste. It can say "the hero is
 * 1,240px tall and the CTA sits 312px below the 390px fold" — it cannot
 * say "the hero feels luxurious". Anything about feel, taste, or
 * "mewah" needs a human eye or a vision model outside this repo; see
 * docs/loop-iteration.md. No new dependencies: Playwright only, the
 * same import pattern as scripts/qa-site.mjs.
 *
 * Fase 14 (2026-12-12, QA_MAP §5) — the score's role is split in two.
 * Every finding carries a `role`: 'universal' (a defect any visitor
 * suffers whatever the site's shape: unreadable contrast, horizontal
 * overflow, a genuinely failed image) or 'diagnostic' (a measurement
 * about FORM — hero height, CTA position vs the fold, section height,
 * card-height ratio — reported as information, severity 'info'). The
 * `score` field (via scoreCritique) is computed from UNIVERSAL findings
 * ONLY, and is also exposed as `universalScore`; `diagnostics` counts the
 * diagnostic findings. scoreCritique is NO LONGER the loop's design
 * score: one critical geometry finding must never again outweigh three
 * universal majors, and the loop (src/compiler/iterate.mjs) must compare
 * iterations on universal defects, using diagnostics only as hints.
 * KEEP as universal gates: C02 (hero H1 contrast), C11 (overflow-x).
 * DELETE: C04/C05 (proof position/package), C07 (whitespace gap),
 * C08 (repeated layout by first class token), C09 ("Contoh Nyata" in the
 * middle third). DEMOTE to diagnostics: C01 (hero height), C03 (CTA
 * below the fold — selector fixed: any primary CTA in the hero, not only
 * `.hero .hero-cta .cta`; a hero with no CTA at all is now recorded
 * instead of silently passing), C06 (section height), C10 (card ratio).
 * REPLACE method: C12 (scroll first, like qa-site Q19 — a lazy image
 * that loads on scroll is PASS; only images still unloaded after a full
 * scroll pass are failures).
 */
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { scoreCritique } from '../src/compiler/iterate.mjs';

const MIME = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
};

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') flags.out = argv[++i];
    else if (a === '--shots-dir') flags.shotsDir = argv[++i];
    else if (a === '--label') flags.label = argv[++i];
    else if (!a.startsWith('--')) positional.push(a);
  }
  return { positional, flags };
}

function serve(dir) {
  return new Promise((resolveServer) => {
    const server = createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
      const file = join(dir, urlPath === '/' ? 'index.html' : urlPath);
      const resolved = resolve(file);
      if (!resolved.startsWith(resolve(dir)) || !existsSync(resolved) || !resolved.includes('.')) {
        res.writeHead(404); res.end('not found'); return;
      }
      try {
        res.writeHead(200, { 'content-type': MIME[extname(resolved)] ?? 'application/octet-stream' });
        res.end(readFileSync(resolved));
      } catch {
        res.writeHead(500); res.end('read error');
      }
    });
    server.listen(0, '127.0.0.1', () => resolveServer(server));
  });
}

function luminance(r, g, b) {
  const f = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function parseRgb(str) {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(str ?? '');
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function contrastRatio(fg, bg) {
  const a = parseRgb(fg);
  const b = parseRgb(bg);
  if (!a || !b) return null;
  const l1 = luminance(...a);
  const l2 = luminance(...b);
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

async function measure(page, width, height) {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(900);
  return page.evaluate(() => {
    const sections = [...document.querySelectorAll('main > section, main > .marquee, footer')].map((el) => {
      const r = el.getBoundingClientRect();
      const h = el.querySelector('h1, h2');
      return {
        id: el.id || null,
        cls: (el.className || '').split(/\s+/)[0] || el.tagName.toLowerCase(),
        name: (h?.innerText ?? el.getAttribute('aria-label') ?? el.className ?? '').replace(/\s+/g, ' ').trim().slice(0, 48),
        top: Math.round(r.top + window.scrollY),
        height: Math.round(r.height),
        textLen: (el.innerText ?? '').replace(/\s+/g, ' ').trim().length,
        h2Size: h ? Math.round(parseFloat(getComputedStyle(h).fontSize)) : null,
      };
    });
    const hero = document.querySelector('.hero');
    // Fase 14 (QA_MAP §5, C03): the primary CTA is ANY primary CTA in
    // the hero — not only `.hero .hero-cta .cta`. Prefer an element that
    // looks like a CTA (btn/cta/book/order class), else the first visible
    // link/button in the hero. The old selector silently passed a hero
    // with no such class at all; a hero with no CTA element is now
    // reported (ctaFound: false) instead of silently passing.
    const heroCta = (() => {
      if (!hero) return null;
      const isVis = (el) => {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const cands = [...hero.querySelectorAll('a, button')].filter(isVis);
      return cands.find((el) => /cta|btn|book|pesan|order|action|daftar/i.test(el.className || ''))
        || cands[0] || null;
    })();
    const heroH1 = document.querySelector('.hero h1');
    const heroRect = hero?.getBoundingClientRect();
    const ctaRect = heroCta?.getBoundingClientRect();
    const grids = [...document.querySelectorAll('.cards, .proof-strip .strip, .figures')].map((g) => {
      // Balance is only meaningful among SAME-WIDTH siblings: a lead card
      // that deliberately spans the full row (Kenapa's first card, Fase 6B
      // design) is shorter AND wider, so comparing its height against the
      // quarter-width cards is a false positive, not an imbalance.
      const kids = [...g.children].map((k) => {
        const r = k.getBoundingClientRect();
        return { h: Math.round(r.height), w: Math.round(r.width) };
      });
      const widths = kids.map((k) => k.w).sort((a, b) => a - b);
      const medianW = widths.length ? widths[Math.floor(widths.length / 2)] : 0;
      const sameWidth = kids.filter((k) => Math.abs(k.w - medianW) <= Math.max(8, medianW * 0.1));
      const heights = sameWidth.map((k) => k.h);
      return {
        section: g.closest('section')?.id ?? '?',
        heights,
        leadSpansRow: kids.some((k) => k.w > medianW * 1.5),
        ratio: heights.length > 1 ? +(Math.max(...heights) / Math.max(1, Math.min(...heights))).toFixed(2) : 1,
      };
    });
    const cs = getComputedStyle(document.body);
    const h1Style = heroH1 ? getComputedStyle(heroH1) : null;
    const heroStyle = hero ? getComputedStyle(hero) : null;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      pageHeight: Math.round(document.documentElement.scrollHeight),
      sections,
      hero: heroRect ? {
        height: Math.round(heroRect.height),
        h1Size: heroH1 ? Math.round(parseFloat(h1Style.fontSize)) : null,
        h1Lines: heroH1 ? heroH1.getClientRects().length : 0,
        ctaTop: ctaRect ? Math.round(ctaRect.top) : null,
        ctaBottom: ctaRect ? Math.round(ctaRect.bottom) : null,
        ctaFound: !!ctaRect,
        h1Color: h1Style?.color ?? null,
        bg: heroStyle?.backgroundColor ?? null,
      } : null,
      grids,
      unloadedImgs: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
      // Fase 14 (QA_MAP §5, C12): which images are still unloaded, so the
      // finding can say whether they are lazy (given a scroll pass, still
      // unloaded = failed, not lazy) or eager.
      unloadedDetail: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).slice(0, 5).map((i) => ({ src: (i.getAttribute('src') || '').slice(0, 80), loading: i.getAttribute('loading') || 'eager' })),
      totalImgs: document.querySelectorAll('img').length,
      overflowOffenders: [...document.body.querySelectorAll('*')].map((n) => {
        const r = n.getBoundingClientRect();
        return { el: n.tagName.toLowerCase() + (n.id ? `#${n.id}` : ''), right: Math.round(r.right) };
      }).filter((o) => o.right > window.innerWidth + 1).sort((a, b) => b.right - a.right).slice(0, 5),
      bodyBg: cs.backgroundColor,
    };
  });
}

function critiqueFrom(measured1440, measured390, label) {
  const findings = [];
  // Role split (Fase 14, QA_MAP §5): 'universal' findings are defects any
  // visitor suffers whatever the site's shape; 'diagnostic' findings are
  // measurements about form, reported as information (severity 'info').
  // Only universal findings feed the score — see the return below.
  const add = (code, severity, area, detail, extra = {}) => findings.push({ code, severity, area, detail, ...extra });
  const s1440 = measured1440.sections;
  const hero = measured1440.hero;

  // --- hero ---
  if (hero) {
    // C01 DEMOTED (QA_MAP §5): hero height is form, not a defect — a tall
    // immersive hero is legitimate. Reported as a diagnostic: how tall the
    // hero is, and what sits below the fold.
    if (hero.height > 950) {
      add('hero-too-tall', 'info', 'hero', `hero is ${hero.height}px tall at 1440px (top 0–${hero.height}) — more than a full 900px viewport before any content`, { metric: `${hero.height}px @1440`, role: 'diagnostic' });
    }
    // C02 KEEP (universal): large-display-text contrast.
    if (hero.h1Color && hero.bg) {
      const ratio = contrastRatio(hero.h1Color, hero.bg);
      if (ratio !== null && ratio < 3) {
        add('low-contrast', 'major', 'hero h1', `hero H1 computed contrast ${ratio.toFixed(2)}:1 (${hero.h1Color} on ${hero.bg}) — below 3:1 for large display text`, { metric: `${ratio.toFixed(2)}:1`, role: 'universal' });
      }
    }
  }
  const hero390 = measured390.hero;
  if (hero390) {
    // C03 DEMOTED (QA_MAP §5): CTA-below-fold is a diagnostic, and the
    // selector now measures ANY primary CTA in the hero (see measure()).
    // A hero with no CTA element at all is recorded, not silently passed.
    if (hero390.ctaFound === false) {
      add('hero-cta-below-fold', 'info', 'hero CTA @390px', 'no CTA element found in the hero at 390px — nothing to measure against the fold (the primary-CTA-in-hero hard gate lives in qa-commercial check 4)', { metric: 'no CTA in hero', role: 'diagnostic' });
    } else if (hero390.ctaBottom !== null && hero390.ctaBottom !== undefined && hero390.ctaBottom > 844) {
      add('hero-cta-below-fold', 'info', 'hero CTA @390px', `hero CTA bottom at y=${hero390.ctaBottom}px on 390x844 — ${hero390.ctaBottom - 844}px BELOW the first fold; the visitor must scroll before seeing the booking action`, { metric: `cta bottom ${hero390.ctaBottom}px (fold 844)`, role: 'diagnostic' });
    }
  }

  // Fase 14 (QA_MAP §5): C04/C05 (proof-late, both branches) are DELETED
  // — proof position/package is form: evidence may sit in the hero, in
  // the gallery, or attached to claims (S2/S3, Fase 11), and R-PROOF in
  // compile.mjs now judges checkable evidence at the decision point.
  // C08 (repeated-layout by first class token) and C09 (jolt
  // "Contoh Nyata" in the middle third) are DELETED for the same reason:
  // both encoded one Roda Pagi order by class-name coincidence or by a
  // literal section name.

  // --- per-section geometry at 1440 ---
  for (let i = 0; i < s1440.length; i++) {
    const s = s1440[i];
    // C06 DEMOTED (QA_MAP §5): a tall section is form — a long FAQ or
    // gallery as one section is legitimate (S4, Fase 11).
    if (s.height > 1400 && s.cls !== 'hero') {
      add('section-too-tall', 'info', s.name, `"${s.name}" is ${s.height}px tall at 1440px (y=${s.top}–${s.top + s.height}) — one section hogs more than 1.5 viewports`, { section: s.name, metric: `${s.height}px @1440`, role: 'diagnostic' });
    }
    // Fase 14 (QA_MAP §5): C07 (whitespace-gap > 48px) is DELETED —
    // gap size is spacing taste, not a defect.
  }

  // --- column balance ---
  for (const g of measured1440.grids) {
    // C10 DEMOTED (QA_MAP §5): card-height ratio is form — one long
    // testimonial among short cards is content, not imbalance.
    if (g.ratio > 1.8) {
      add('column-imbalance', 'info', g.section, `card/strip heights in "${g.section}" range ${Math.min(...g.heights)}–${Math.max(...g.heights)}px (ratio ${g.ratio}) — one card towers over its siblings`, { metric: `ratio ${g.ratio}`, role: 'diagnostic' });
    }
  }

  // --- overflow / images ---
  // C11 KEEP (universal): horizontal overflow.
  if (measured1440.scrollWidth > measured1440.innerWidth + 1 || measured390.scrollWidth > measured390.innerWidth + 1) {
    const worst = measured390.scrollWidth > measured390.innerWidth + 1 ? measured390 : measured1440;
    add('overflow-x', 'critical', 'page', `horizontal overflow: scrollWidth ${worst.scrollWidth}px vs viewport ${worst.innerWidth}px; widest offenders: ${worst.overflowOffenders.map((o) => `${o.el} (right ${o.right})`).join(', ') || 'unknown'}`, { metric: `${worst.scrollWidth}px vs ${worst.innerWidth}px`, role: 'universal' });
  }
  // C12 REPLACED method (QA_MAP §5, like qa-site Q19): the page was
  // scrolled before measuring (see main()), so a lazy below-fold image
  // that loads on scroll is PASS. Only images STILL unloaded after the
  // scroll pass are failures — a universal defect, kept minor.
  if (measured1440.unloadedImgs > 0) {
    const detail = (measured1440.unloadedDetail ?? []).map((d) => `${d.src} (loading="${d.loading}")`).join(', ');
    add('unloaded-images', 'minor', 'page', `${measured1440.unloadedImgs}/${measured1440.totalImgs} <img> still not loaded at 1440px after a full scroll pass (failed, not lazy): ${detail || 'unknown'}`, { metric: `${measured1440.unloadedImgs}/${measured1440.totalImgs}`, role: 'universal' });
  }

  // Fase 14 (QA_MAP §5): the score counts UNIVERSAL findings only.
  // scoreCritique weights unknown severities as 1, so diagnostics are
  // filtered out BEFORE scoring — a diagnostic must never move the
  // loop's score, whatever its severity string.
  const universalScore = scoreCritique({ findings: findings.filter((f) => f.role === 'universal') });
  return {
    label,
    findings,
    score: universalScore,
    universalScore,
    diagnostics: findings.filter((f) => f.role === 'diagnostic').length,
    scoreBasis: 'universal defects only (C02, C11, C12); form diagnostics (C01, C03, C06, C10) excluded — QA_MAP §5',
  };
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  const siteDir = positional[0];
  if (!siteDir || !existsSync(join(siteDir, 'index.html'))) {
    console.error('usage: node scripts/critique-render.mjs <site-dir> [--out <critique.json>] [--shots-dir <dir>] [--label <name>]');
    process.exit(1);
  }
  const label = flags.label ?? 'critique';
  const outPath = flags.out ?? join(siteDir, 'critique.json');
  const shotsDir = flags.shotsDir ?? join(siteDir, 'critique-shots');
  mkdirSync(shotsDir, { recursive: true });

  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch (err) {
    console.error(`critique-render: Playwright not importable: ${err.message}`);
    process.exit(1);
  }
  const server = await serve(resolve(siteDir));
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}/index.html`;
  let browser;
  try {
    browser = await chromium.launch();
  } catch (err) {
    console.error(`critique-render: Chromium could not launch — no render performed: ${err.message.split('\n')[0]}`);
    server.close();
    process.exit(1);
  }
  const result = { label, siteDir: resolve(siteDir), url, viewports: {}, findings: [], score: 0, screenshots: {} };
  try {
    const context = await browser.newContext({ timezoneId: 'Asia/Jakarta' });
    const page = await context.newPage();
    page.on('pageerror', () => {});
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await page.goto(url, { waitUntil: 'load', timeout: 20000 });
      if (w === 1440) {
        // C12 (Fase 14, QA_MAP §5): scroll first, like qa-site Q19 — a
        // lazy below-fold image must be given the chance to load before
        // it is judged. Only images still unloaded after this pass count
        // as failures in critiqueFrom().
        await page.evaluate(async () => {
          const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
          const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
          for (let y = 0; y <= maxScroll; y += 400) {
            window.scrollTo(0, y);
            await sleep(120);
          }
          window.scrollTo(0, Math.max(0, maxScroll));
          await sleep(120);
          window.scrollTo(0, 0);
          await sleep(300);
        });
      }
      const measured = await measure(page, w, h);
      result.viewports[`${w}`] = measured;
      const heroShot = join(shotsDir, `${label}-hero-${w}.png`);
      const fullShot = join(shotsDir, `${label}-full-${w}.png`);
      await page.setViewportSize({ width: w, height: h });
      await page.screenshot({ path: heroShot });
      await page.screenshot({ path: fullShot, fullPage: true });
      result.screenshots[`${w}`] = { hero: heroShot, full: fullShot };
    }
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
  const critique = critiqueFrom(result.viewports['1440'], result.viewports['390'], label);
  result.findings = critique.findings;
  result.score = critique.score;
  result.universalScore = critique.universalScore;
  result.diagnostics = critique.diagnostics;
  result.scoreBasis = critique.scoreBasis;
  writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`critique-render [${label}]: universal score ${result.score} (${result.diagnostics} form diagnostic(s), not scored) — ${result.findings.length} finding(s)`);
  for (const f of result.findings) console.log(`  [${f.severity}] ${f.code} — ${f.area}: ${f.detail}`);
  if (result.findings.length === 0) console.log('  (no findings — the measured render is clean on every rule)');
}

main();
