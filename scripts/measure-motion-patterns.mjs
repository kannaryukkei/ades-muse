#!/usr/bin/env node
// ADES-Muse v2.5 — motion pattern measurement.
// Renders test/fixtures/v25-motion-demo/index.html in local Chromium, drives
// scroll, and records the actual interaction numbers (transforms, opacities,
// pin positions, angles) that prove each motion pattern. Stills are the index,
// not the proof. Writes PNGs to data/patterns/renders/ and a JSON report to
// stdout (+ /tmp/v25-motion-measurements.json).
// Usage: node scripts/measure-motion-patterns.mjs [--shots-only]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = path.join(ROOT, 'test/fixtures/v25-motion-demo');
const RENDERS = path.join(ROOT, 'data/patterns/renders');
const shotsOnly = process.argv.includes('--shots-only');

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
function serve() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      const p = path.join(FIXTURE, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
      if (!p.startsWith(FIXTURE) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    });
    s.listen(0, '127.0.0.1', () => resolve({ server: s, port: s.address().port }));
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const m = (transform) => {
  if (!transform || transform === 'none') return { tx: 0, ty: 0, sx: 1, sy: 1 };
  const v = transform.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number);
  return { tx: v[4], ty: v[5], sx: v[0], sy: v[3] };
};

async function scrollToY(page, y) {
  await page.evaluate((yy) => {
    if (window.__lenis) window.__lenis.scrollTo(yy, { immediate: true, force: true });
    else window.scrollTo(0, yy);
  }, y);
  await sleep(650); // let scrub:1 + Lenis settle
  return page.evaluate(() => window.scrollY);
}

async function main() {
  const { server, port } = await serve();
  const base = `http://127.0.0.1:${port}/index.html`;
  const report = { base, ranAt: new Date().toISOString(), errors: [], runs: {} };
  const browser = await chromium.launch();

  // ---------- RUN 1: http, 1440x900, full interaction measurement ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    page.on('console', (msg) => { if (msg.type() === 'error') errs.push('console: ' + msg.text()); });
    await page.goto(base, { waitUntil: 'load' });
    await sleep(250);
    const boot = await page.evaluate(() => window.__motion);
    const geo = await page.evaluate(() => {
      const absTop = (el) => el.getBoundingClientRect().top + window.scrollY;
      const track = document.getElementById('gallery-track');
      return {
        pageHeight: document.documentElement.scrollHeight,
        maxScroll: document.documentElement.scrollHeight - window.innerHeight,
        heroTop: absTop(document.getElementById('hero')),
        parallaxTop: absTop(document.getElementById('parallax')),
        parallaxBottom: absTop(document.getElementById('parallax')) + document.getElementById('parallax').offsetHeight,
        chaptersTop: absTop(document.getElementById('chapters-pin')),
        galleryTop: absTop(document.getElementById('gallery')),
        threeTop: absTop(document.getElementById('three-sec')),
        trackScrollWidth: track.scrollWidth,
        hOverflowAtLoad: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    const r1 = { viewport: '1440x900', boot, geo, errors: errs };

    // SplitText: char states mid-reveal (~250ms) and after settle
    r1.splittext = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('#hero-h1 .char')];
      const first = cs[0] ? getComputedStyle(cs[0]) : null;
      return { charCount: cs.length, firstCharOpacity: first?.opacity, firstCharTransform: first?.transform };
    });
    await sleep(1400);
    r1.splittext.afterSettle = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('#hero-h1 .char')];
      const opacities = cs.map((c) => getComputedStyle(c).opacity);
      return { allOpacity1: opacities.every((o) => o === '1'), splitDone: window.__motion.splitDone,
        firstCharTransform: getComputedStyle(cs[0]).transform };
    });
    // OGL probe
    r1.ogl = await page.evaluate(() => {
      const c = document.getElementById('ogl-canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      return { ready: window.__motion.oglReady, reason: window.__motion.oglReason,
        canvasW: c.clientWidth, canvasH: c.clientHeight,
        contextType: gl ? (gl instanceof WebGL2RenderingContext ? 'webgl2' : 'webgl') : null,
        drawingBuffer: gl ? [gl.drawingBufferWidth, gl.drawingBufferHeight] : null,
        fallbackImgNatural: document.getElementById('hero-fallback').naturalWidth };
    });
    // Three probe (angle delta over 600ms)
    r1.three = await page.evaluate(async () => {
      const a0 = window.__motion.threeAngle;
      await new Promise((r) => setTimeout(r, 600));
      const a1 = window.__motion.threeAngle;
      const c = document.getElementById('three-canvas');
      return { ready: window.__motion.threeReady, reason: window.__motion.threeReason,
        angleT0: a0, angleT1: a1, delta: +(a1 - a0).toFixed(4),
        canvasW: c.clientWidth, canvasH: c.clientHeight,
        fallbackImgNatural: document.getElementById('three-fallback').naturalWidth };
    });
    // Lenis smooth-scroll trace: animated scrollTo, sample scrollY every 100ms
    r1.lenis = await page.evaluate(async () => {
      const out = { active: window.__motion.lenisActive, version: window.__motion.lenisVersion };
      if (!window.__lenis) return out;
      window.__lenis.scrollTo(600, { duration: 1.0 });
      const samples = [];
      for (let i = 0; i < 13; i++) { samples.push(Math.round(window.scrollY)); await new Promise((r) => setTimeout(r, 100)); }
      out.trace = samples; out.finalY = Math.round(window.scrollY);
      out.distinctSteps = new Set(samples).size;
      out.monotonic = samples.every((v, i) => i === 0 || v >= samples[i - 1]);
      window.__lenis.scrollTo(0, { immediate: true, force: true });
      await new Promise((r) => setTimeout(r, 400));
      return out;
    });
    // Progress bar (CSS scroll-driven): scaleX at 0 / 50% / max
    const scaleXAt = async (y) => {
      await scrollToY(page, y);
      return page.evaluate(() => {
        const t = getComputedStyle(document.getElementById('progress')).transform;
        const mm = t.match(/matrix\(([^)]+)\)/); return mm ? +(+mm[1].split(',')[0]).toFixed(3) : (t === 'none' ? 0 : t);
      });
    };
    r1.progress = {
      supported: await page.evaluate(() => CSS.supports('animation-timeline: scroll()')),
      at0: await scaleXAt(0),
      at50pct: await scaleXAt(Math.round(geo.maxScroll * 0.5)),
      atMax: await scaleXAt(geo.maxScroll),
    };
    await scrollToY(page, 0);
    // Parallax layers: translateY at section enter / mid / exit
    r1.parallax = {};
    for (const [key, y] of [['enter', geo.parallaxTop - 900 + 100], ['mid', geo.parallaxTop], ['exit', geo.parallaxBottom - 900]]) {
      await scrollToY(page, y);
      r1.parallax[key] = await page.evaluate((yy) => {
        const tx = (t) => { const mm = t === 'none' ? null : t.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number); return mm ? mm[5] : 0; };
        const o = { scrollY: Math.round(window.scrollY) };
        for (const s of ['slow', 'mid', 'fast']) {
          const el = document.querySelector('.plx-' + s);
          o[s] = Math.round(tx(getComputedStyle(el).transform) * 10) / 10;
        }
        return o;
      }, y);
    }
    // Pinned chapters: pin top + chapter opacities across the pin range (pin = +=200% of 900 = 1800px)
    r1.pin = {};
    for (const [key, y] of [['start', geo.chaptersTop], ['mid', geo.chaptersTop + 900], ['end', geo.chaptersTop + 1800 - 10]]) {
      await scrollToY(page, y);
      r1.pin[key] = await page.evaluate(() => ({
        scrollY: Math.round(window.scrollY),
        pinRectTop: Math.round(document.getElementById('chapters-pin').getBoundingClientRect().top),
        chapters: [1, 2, 3].map((n) => (+getComputedStyle(document.querySelector(`.chapter[data-chapter="${n}"]`)).opacity).toFixed(2)),
      }));
    }
    // Horizontal gallery: track translateX at pin start / mid / end
    const hDist = geo.trackScrollWidth - 1440;
    r1.gallery = { horizontalDistancePx: hDist };
    for (const [key, y] of [['start', geo.galleryTop], ['mid', geo.galleryTop + Math.round(hDist / 2)], ['end', geo.galleryTop + hDist - 10]]) {
      await scrollToY(page, y);
      r1.gallery[key] = await page.evaluate(() => {
        const t = getComputedStyle(document.getElementById('gallery-track')).transform;
        const mm = t === 'none' ? null : t.match(/matrix\(([^)]+)\)/)[1].split(',').map(Number);
        return {
          scrollY: Math.round(window.scrollY),
          trackTx: mm ? Math.round(mm[4]) : 0,
          hOverflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
    }
    r1.overflow = await page.evaluate(async () => {
      const out = [];
      for (const y of [0, 1500, 4000, document.documentElement.scrollHeight]) {
        window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 300));
        out.push({ y, overflowPx: document.documentElement.scrollWidth - window.innerWidth });
      }
      return out;
    });
    // Screenshots — start state of each pattern (1440)
    const shot = async (slug, y, waitMs = 650) => {
      await scrollToY(page, y);
      await sleep(waitMs);
      await page.screenshot({ path: path.join(RENDERS, `${slug}-1440.png`) });
    };
    await page.goto(base, { waitUntil: 'load' }); await sleep(350);
    await page.screenshot({ path: path.join(RENDERS, 'splittext-character-reveal-1440.png') });
    await sleep(1800);
    await page.screenshot({ path: path.join(RENDERS, 'ogl-shader-signature-1440.png') });
    await page.screenshot({ path: path.join(RENDERS, 'lenis-smooth-scroll-1440.png') });
    await shot('scrub-parallax-multi-speed', geo.parallaxTop - 900 + 100);
    await shot('pinned-hero-chapter', geo.chaptersTop);
    await shot('horizontal-scroll-gallery', geo.galleryTop);
    await shot('css-scroll-driven-progress', Math.round(geo.maxScroll * 0.5));
    await shot('threejs-signature-scene', geo.threeTop);
    r1.shots1440 = fs.readdirSync(RENDERS).filter((f) => f.endsWith('-1440.png') && !f.startsWith('anti-') && !['hero-promise-h1','live-status-pill','hero-photo-human-moment','named-stats-strip','price-marquee-handoff','hero-evidence-strip','licensed-photo-hero','hero-price-strip-three','section-head-h2-plus-sub','no-two-sections-share-layout','option-grid-booking-live-summary','faq-accordion-objections','sources-wall-show-your-work','three-gear-type-system','signal-color-single-job','dotted-leader-price-ledger'].some((s) => f.startsWith(s)));
    report.runs.http1440 = r1;
    await ctx.close();
  }

  // ---------- RUN 2: http, 390x844 — start-state shots + overflow + three ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    await page.goto(base, { waitUntil: 'load' });
    await sleep(250);
    const geo = await page.evaluate(() => {
      const absTop = (el) => el.getBoundingClientRect().top + window.scrollY;
      return { maxScroll: document.documentElement.scrollHeight - window.innerHeight,
        parallaxTop: absTop(document.getElementById('parallax')),
        chaptersTop: absTop(document.getElementById('chapters-pin')),
        galleryTop: absTop(document.getElementById('gallery')),
        threeTop: absTop(document.getElementById('three-sec')),
        trackScrollWidth: document.getElementById('gallery-track').scrollWidth };
    });
    const shot = async (slug, y) => {
      await scrollToY(page, y); await sleep(200);
      await page.screenshot({ path: path.join(RENDERS, `${slug}-390.png`) });
    };
    await sleep(150);
    await page.screenshot({ path: path.join(RENDERS, 'splittext-character-reveal-390.png') });
    await sleep(1800);
    await page.screenshot({ path: path.join(RENDERS, 'ogl-shader-signature-390.png') });
    await page.screenshot({ path: path.join(RENDERS, 'lenis-smooth-scroll-390.png') });
    await shot('scrub-parallax-multi-speed', geo.parallaxTop - 844 + 100);
    await shot('pinned-hero-chapter', geo.chaptersTop);
    await shot('horizontal-scroll-gallery', geo.galleryTop);
    await shot('css-scroll-driven-progress', Math.round(geo.maxScroll * 0.5));
    await shot('threejs-signature-scene', geo.threeTop);
    const r2 = { viewport: '390x844', errors: errs,
      boot: await page.evaluate(() => window.__motion),
      three: await page.evaluate(() => ({ ready: window.__motion.threeReady, reason: window.__motion.threeReason, angle: window.__motion.threeAngle })),
      overflow: await page.evaluate(async () => {
        const out = [];
        for (const y of [0, 1500, 4000, document.documentElement.scrollHeight]) {
          window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 300));
          out.push({ y, overflowPx: document.documentElement.scrollWidth - window.innerWidth });
        }
        return out;
      }),
    };
    report.runs.http390 = r2;
    await ctx.close();
  }

  // ---------- RUN 3: file:// — Three.js must fall back to the static image ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('file://' + path.join(FIXTURE, 'index.html'), { waitUntil: 'load' });
    await sleep(1500);
    report.runs.file = await page.evaluate(() => {
      const img = document.getElementById('three-fallback');
      const cs = getComputedStyle(img);
      return { threeReady: window.__motion.threeReady, threeReason: window.__motion.threeReason,
        fallbackVisible: cs.display !== 'none' && img.naturalWidth > 0,
        fallbackDisplay: cs.display, canvasDisplay: getComputedStyle(document.getElementById('three-canvas')).display,
        oglReady: window.__motion.oglReady, oglReason: window.__motion.oglReason,
        lenisActive: window.__motion.lenisActive };
    });
    await ctx.close();
  }

  // ---------- RUN 4: reduced motion — everything off / final state ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await sleep(800);
    report.runs.reducedMotion = await page.evaluate(() => {
      const cs = [...document.querySelectorAll('#hero-h1 .char')];
      const img = document.getElementById('three-fallback');
      return { boot: window.__motion,
        allCharsOpacity1: cs.every((c) => getComputedStyle(c).opacity === '1'),
        parallaxTransforms: ['slow', 'mid', 'fast'].map((s) => getComputedStyle(document.querySelector('.plx-' + s)).transform),
        chaptersOpacity: [1, 2, 3].map((n) => getComputedStyle(document.querySelector(`.chapter[data-chapter="${n}"]`)).opacity),
        progressDisplay: getComputedStyle(document.getElementById('progress')).display,
        threeFallbackVisible: getComputedStyle(img).display !== 'none',
        oglCanvasDisplay: getComputedStyle(document.getElementById('ogl-canvas')).display };
    });
    await ctx.close();
  }

  // ---------- RUN 5: WebGL disabled — both WebGL fallbacks must show ----------
  {
    let b2 = null;
    try {
      b2 = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2', '--disable-gpu'] });
      const ctx = await b2.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(base, { waitUntil: 'load' });
      await sleep(1500);
      report.runs.webglDisabled = await page.evaluate(() => {
        const heroImg = document.getElementById('hero-fallback');
        const threeImg = document.getElementById('three-fallback');
        return { oglReady: window.__motion.oglReady, oglReason: window.__motion.oglReason,
          oglCanvasDisplay: getComputedStyle(document.getElementById('ogl-canvas')).display,
          heroFallbackNatural: heroImg.naturalWidth,
          threeReady: window.__motion.threeReady, threeReason: window.__motion.threeReason,
          threeFallbackVisible: getComputedStyle(threeImg).display !== 'none' && threeImg.naturalWidth > 0 };
      });
      await ctx.close();
    } catch (e) { report.runs.webglDisabled = { launchFailed: e.message }; }
    finally { if (b2) await b2.close(); }
  }

  await browser.close();
  server.close();
  fs.writeFileSync('/tmp/v25-motion-measurements.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}
main().catch((e) => { console.error(e); process.exit(1); });
