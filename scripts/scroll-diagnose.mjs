#!/usr/bin/env node
// Fase 8 scroll diagnosis (pekerja B): measures one page variant under a
// wheel-driven scroll with a per-frame rAF sampler, so freeze-jump behaviour
// is visible in the trace instead of guessed from end state.
// Usage:
//   node scripts/scroll-diagnose.mjs <url> <label> [--no-lenis] [--no-webgl]
//       [--no-pin] [--mobile] [--wheels N] [--wheel-dx N]
// Variants are applied WITHOUT editing the page:
//   --no-lenis : route-abort vendor/lenis.min.js (lenisScript no-ops on !window.Lenis)
//   --no-webgl : launch Chromium with WebGL/GPU disabled (probe fails -> static fallback)
//   --no-pin   : addInitScript forces matchMedia('(min-width: 1021px)') false,
//                so heroScript takes the vanilla scroll-listener path, not the GSAP pin
//   --mobile   : 390x844 viewport, touch, isMobile (Lenis + pin auto-off by design)
import { chromium } from 'playwright';

const url = process.argv[2];
const label = process.argv[3] ?? 'test';
const noLenis = process.argv.includes('--no-lenis');
const noWebgl = process.argv.includes('--no-webgl');
const noPin = process.argv.includes('--no-pin');
const mobile = process.argv.includes('--mobile');
const wheels = Number((process.argv.find((a) => a.startsWith('--wheels=')) ?? '--wheels=40').split('=')[1]);
const wheelDy = Number((process.argv.find((a) => a.startsWith('--wheel-dy=')) ?? '--wheel-dy=1200').split('=')[1]);

const launchArgs = noWebgl
  ? ['--disable-webgl', '--disable-webgl2', '--disable-gpu']
  : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'];
const browser = await chromium.launch({ args: launchArgs });
const ctx = await browser.newContext({
  viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
  hasTouch: mobile,
  isMobile: mobile,
});
const page = await ctx.newPage();
if (noLenis) {
  await page.route('**/vendor/lenis.min.js', (route) => route.abort());
}
if (noPin) {
  await page.addInitScript(() => {
    const orig = window.matchMedia.bind(window);
    window.matchMedia = (q) => {
      const m = orig(q);
      if (String(q).includes('1021px')) {
        return { matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false };
      }
      return m;
    };
  });
}
// Long-task observer: main-thread stalls >=50ms during the whole session.
await page.addInitScript(() => {
  window.__longtasks = [];
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__longtasks.push(Math.round(e.duration));
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) { /* longtask unsupported */ }
  // Per-frame sampler: records [t, scrollY] on every rAF while armed.
  window.__trace = [];
  window.__traceOn = false;
  window.__sampler = function (t) {
    if (window.__traceOn) window.__trace.push([Math.round(t), Math.round(window.scrollY)]);
    requestAnimationFrame(window.__sampler);
  };
  requestAnimationFrame(window.__sampler);
});

await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const pre = await page.evaluate(() => ({
  max: Math.round(document.body.scrollHeight - innerHeight),
  lenis: !!window.__lenis,
  three: window.__ades3d ? { ready: window.__ades3d.ready, reason: window.__ades3d.reason } : null,
  pin: !!document.querySelector('[data-pin]'),
  scrollY0: Math.round(window.scrollY),
}));
// (1) Does the Three.js rAF loop keep running while the 3D section is
// offscreen (page at top)? Angle changing == loop + render every frame.
const offscreen = await page.evaluate(() => new Promise((res) => {
  const a0 = window.__ades3d ? window.__ades3d.angle : null;
  setTimeout(() => res({ a0, a1: window.__ades3d ? window.__ades3d.angle : null }), 1000);
}));
// (2) Idle rAF rate at top of page, 2 s.
const idleFps = await page.evaluate(() => new Promise((res) => {
  let n = 0; const t0 = performance.now();
  const tick = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else res(+(n / 2).toFixed(1)); };
  requestAnimationFrame(tick);
}));
// (3) Wheel-driven scroll session with per-frame trace.
await page.evaluate(() => { window.__trace = []; window.__traceOn = true; });
const t0 = Date.now();
for (let i = 0; i < wheels; i++) {
  await page.mouse.wheel(0, wheelDy);
  await page.waitForTimeout(100);
}
const wheelMs = Date.now() - t0;
await page.waitForTimeout(3000);
await page.evaluate(() => { window.__traceOn = false; });
const trace = await page.evaluate(() => window.__trace);
const settled = await page.evaluate(() => Math.round(window.scrollY));
const longtasks = await page.evaluate(() => window.__longtasks);
// (4) rAF rate while the 3D section is in view (only meaningful if WebGL live).
await page.evaluate(() => document.querySelector('#adegan-3d').scrollIntoView());
await page.waitForTimeout(600);
const fps3d = await page.evaluate(() => new Promise((res) => {
  let n = 0; const t0 = performance.now();
  const tick = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else res(+(n / 2).toFixed(1)); };
  requestAnimationFrame(tick);
}));
// --- trace analysis ---
const frames = trace.length;
const deltas = [];
for (let i = 1; i < trace.length; i++) deltas.push(trace[i][0] - trace[i - 1][0]);
deltas.sort((a, b) => a - b);
const avgFrame = deltas.length ? +(deltas.reduce((a, b) => a + b, 0) / deltas.length).toFixed(1) : null;
const p95Frame = deltas.length ? deltas[Math.floor(deltas.length * 0.95)] : null;
const maxFrameGap = deltas.length ? deltas[deltas.length - 1] : null;
// Stall = scrollY unchanged for >500ms DURING the wheel phase (first wheelMs
// of the trace). A stall followed by a jump is the freeze-jump signature.
const wheelEnd = trace.length ? trace[0][0] + wheelMs : 0;
let stalls = 0; let stallDetail = [];
let runStart = 0;
for (let i = 1; i < trace.length; i++) {
  if (trace[i][0] > wheelEnd) break;
  if (trace[i][1] === trace[i - 1][1]) {
    if (runStart === 0) runStart = trace[i - 1][0];
    const span = trace[i][0] - runStart;
    if (span > 500 && (i === trace.length - 1 || trace[i + 1][1] !== trace[i][1] || trace[i + 1][0] > wheelEnd)) {
      // count once per run: only when the run ends (next sample moves or phase ends)
      const nextMoves = i + 1 < trace.length && trace[i + 1][1] !== trace[i][1];
      const phaseEnds = i + 1 >= trace.length || trace[i + 1][0] > wheelEnd;
      if (nextMoves || phaseEnds) {
        stalls++;
        stallDetail.push({ startMs: runStart - trace[0][0], spanMs: span, y: trace[i][1] });
        runStart = 0;
      }
    }
  } else runStart = 0;
}
// Time to reach bottom (first trace sample within 2px of max), else null.
const reachIdx = trace.findIndex((s) => s[1] >= pre.max - 2);
const timeToBottomMs = reachIdx >= 0 ? trace[reachIdx][0] - trace[0][0] : null;
const fpsDuringScroll = wheelMs > 0 ? +(frames / (wheelMs / 1000 + 3)).toFixed(1) : null;
console.log(JSON.stringify({
  label, variant: { noLenis, noWebgl, noPin, mobile }, pre, offscreenLoopAngleDelta:
    offscreen.a0 === null ? null : +Math.abs(offscreen.a1 - offscreen.a0).toFixed(3),
  idleFps, fps3dVisible: fps3d,
  scroll: {
    wheels, wheelMs, max: pre.max, settled, reachedBottom: timeToBottomMs !== null,
    timeToBottomMs, stalls, stallDetail, frames, avgFrameMs: avgFrame, p95FrameMs: p95Frame,
    maxFrameGapMs: maxFrameGap, fpsDuringScrollApprox: fpsDuringScroll,
    longtasksMs: longtasks, longtaskCount: longtasks.length,
    longtaskTotalMs: longtasks.reduce((a, b) => a + b, 0),
  },
}));
await browser.close();
