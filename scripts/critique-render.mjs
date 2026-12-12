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
    const heroCta = document.querySelector('.hero .hero-cta .cta');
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
        h1Color: h1Style?.color ?? null,
        bg: heroStyle?.backgroundColor ?? null,
      } : null,
      grids,
      unloadedImgs: [...document.querySelectorAll('img')].filter((i) => !i.complete || i.naturalWidth === 0).length,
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
  const add = (code, severity, area, detail, extra = {}) => findings.push({ code, severity, area, detail, ...extra });
  const s1440 = measured1440.sections;
  const hero = measured1440.hero;

  // --- hero ---
  if (hero) {
    if (hero.height > 950) {
      add('hero-too-tall', 'major', 'hero', `hero is ${hero.height}px tall at 1440px (top 0–${hero.height}) — more than a full 900px viewport before any content`, { metric: `${hero.height}px @1440` });
    }
    if (hero.h1Color && hero.bg) {
      const ratio = contrastRatio(hero.h1Color, hero.bg);
      if (ratio !== null && ratio < 3) {
        add('low-contrast', 'major', 'hero h1', `hero H1 computed contrast ${ratio.toFixed(2)}:1 (${hero.h1Color} on ${hero.bg}) — below 3:1 for large display text`, { metric: `${ratio.toFixed(2)}:1` });
      }
    }
  }
  const hero390 = measured390.hero;
  if (hero390?.ctaBottom !== null && hero390.ctaBottom !== undefined && hero390.ctaBottom > 844) {
    add('hero-cta-below-fold', 'critical', 'hero CTA @390px', `hero CTA bottom at y=${hero390.ctaBottom}px on 390x844 — ${hero390.ctaBottom - 844}px BELOW the first fold; the visitor must scroll before seeing the booking action`, { metric: `cta bottom ${hero390.ctaBottom}px (fold 844)` });
  }

  // --- proof position (S1, measured from the render) ---
  const proofIdx = s1440.findIndex((s) => s.cls === 'proof-strip' || /bukti/i.test(s.name));
  if (proofIdx > 2) {
    add('proof-late', 'major', s1440[proofIdx]?.name ?? 'proof', `proof lands at section index ${proofIdx} (y=${s1440[proofIdx]?.top}px) — after the first 2 sections below the hero; evidence waits too long`, { metric: `index ${proofIdx}` });
  } else if (proofIdx < 0) {
    add('proof-late', 'major', 'page', 'no proof section found in the render at all', { metric: 'absent' });
  }

  // --- per-section geometry at 1440 ---
  for (let i = 0; i < s1440.length; i++) {
    const s = s1440[i];
    if (s.height > 1400 && s.cls !== 'hero') {
      add('section-too-tall', 'major', s.name, `"${s.name}" is ${s.height}px tall at 1440px (y=${s.top}–${s.top + s.height}) — one section hogs more than 1.5 viewports; cut content or split it`, { section: s.name, metric: `${s.height}px @1440` });
    }
    if (i > 0) {
      const prev = s1440[i - 1];
      const gap = s.top - (prev.top + prev.height);
      if (gap > 48) {
        add('whitespace-gap', 'minor', `${prev.name} → ${s.name}`, `empty gap of ${gap}px between "${prev.name}" (ends y=${prev.top + prev.height}) and "${s.name}" (starts y=${s.top})`, { after: prev.name, metric: `${gap}px` });
      }
      if (s.cls === prev.cls && s.cls !== 'single-column') {
        add('repeated-layout', 'major', `${prev.name} + ${s.name}`, `two adjacent sections share the layout "${s.cls}" ("${prev.name}" y=${prev.top}, "${s.name}" y=${s.top}) — the page reads as the same block twice`, { sections: `${prev.name} + ${s.name}` });
      }
    }
  }

  // --- jolt position (middle third, measured from the render) ---
  const joltIdx = s1440.findIndex((s) => /contoh nyata/i.test(s.name));
  if (joltIdx >= 0) {
    const n = s1440.length;
    const lo = Math.floor(n / 3);
    const hi = Math.ceil((2 * n) / 3) - 1;
    if (joltIdx < lo || joltIdx > hi) {
      add('jolt-out-of-middle-third', 'major', 'Contoh Nyata', `"Contoh Nyata" (gallery jolt) is at index ${joltIdx} of ${n} (middle third ${lo}..${hi}) — the mid-page jolt lands in the wrong third`, { metric: `index ${joltIdx}/${n}` });
    }
  }

  // --- column balance ---
  for (const g of measured1440.grids) {
    if (g.ratio > 1.8) {
      add('column-imbalance', 'minor', g.section, `card/strip heights in "${g.section}" range ${Math.min(...g.heights)}–${Math.max(...g.heights)}px (ratio ${g.ratio}) — one card towers over its siblings`, { metric: `ratio ${g.ratio}` });
    }
  }

  // --- overflow / images ---
  if (measured1440.scrollWidth > measured1440.innerWidth + 1 || measured390.scrollWidth > measured390.innerWidth + 1) {
    const worst = measured390.scrollWidth > measured390.innerWidth + 1 ? measured390 : measured1440;
    add('overflow-x', 'critical', 'page', `horizontal overflow: scrollWidth ${worst.scrollWidth}px vs viewport ${worst.innerWidth}px; widest offenders: ${worst.overflowOffenders.map((o) => `${o.el} (right ${o.right})`).join(', ') || 'unknown'}`, { metric: `${worst.scrollWidth}px vs ${worst.innerWidth}px` });
  }
  if (measured1440.unloadedImgs > 0) {
    add('unloaded-images', 'minor', 'page', `${measured1440.unloadedImgs}/${measured1440.totalImgs} <img> not loaded at 1440px after render (lazy below-fold or failed)`, { metric: `${measured1440.unloadedImgs}/${measured1440.totalImgs}` });
  }

  return { label, findings, score: scoreCritique({ findings }) };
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
  writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`critique-render [${label}]: score ${result.score} — ${result.findings.length} finding(s)`);
  for (const f of result.findings) console.log(`  [${f.severity}] ${f.code} — ${f.area}: ${f.detail}`);
  if (result.findings.length === 0) console.log('  (no findings — the measured render is clean on every rule)');
}

main();
