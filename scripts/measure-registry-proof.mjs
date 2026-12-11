#!/usr/bin/env node
// Registry-proof live measurement (Playwright, Chromium) — serves the built
// site over HTTP (ES modules + WebGL need HTTP, not file://) and records:
// console errors, runtime libs loaded, threeReady + angle delta, Lenis
// activity, pin behaviour, scroll timing hero->footer, hero CTA box at 390,
// horizontal overflow, and screenshots for the gallery + proof/renders/.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const SITE = process.argv[2] ?? '/tmp/rp-site';
const OUT = process.argv[3] ?? '/home/hatch/workspace/ades-phase8/proof/renders';
const BASE = 'http://127.0.0.1:8123';
mkdirSync(OUT, { recursive: true });
const res = { consoleErrors: [], failedRequests: [] };

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') res.consoleErrors.push(m.text()); });
page.on('pageerror', (e) => res.consoleErrors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => res.failedRequests.push(r.url() + ' :: ' + (r.failure()?.errorText ?? '')));
await page.goto(BASE + '/index.html', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(2500);

res.libs = await page.evaluate(() => ({
  gsap: typeof window.gsap === 'undefined' ? null : window.gsap.version,
  scrollTrigger: typeof window.ScrollTrigger !== 'undefined',
  lenis: typeof window.Lenis !== 'undefined',
  lenisActive: typeof window.__lenis !== 'undefined',
  ades3d: window.__ades3d ?? null,
  lucideIcons: document.querySelectorAll('svg[data-lucide]').length,
  refCards: document.querySelectorAll('.ref-card').length,
  marquee: !!document.querySelector('.marquee-track'),
  revealCount: document.querySelectorAll('.reveal').length,
  overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  title: document.title,
}));
const a1 = res.libs.ades3d?.angle ?? 0;
await page.waitForTimeout(600);
res.libs.ades3dAngle2 = (await page.evaluate(() => window.__ades3d)).angle;
res.threeAngleDelta600ms = res.libs.ades3dAngle2 - a1;
// pin check: wordmark scale at scroll 0 vs mid-pin (desktop, pin range +=60% of hero)
res.pin = await page.evaluate(async () => {
  const wm = document.querySelector('.hero-wordmark');
  const scale = () => { const m = new DOMMatrixReadOnly(getComputedStyle(wm).transform); return +m.a.toFixed(3); };
  const s0 = scale();
  window.scrollTo(0, 400); await new Promise((r) => setTimeout(r, 800));
  const s1 = scale();
  window.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 500));
  return { scaleTop: s0, scaleScrolled400: s1 };
});
// scroll timing: smooth-scroll hero -> footer with Lenis active (desktop)
res.scroll = await page.evaluate(async () => {
  const start = performance.now();
  const target = document.body.scrollHeight - innerHeight;
  window.scrollTo({ top: target, behavior: 'auto' });
  await new Promise((r) => setTimeout(r, 300));
  // Lenis hijacks wheel, not programmatic scrollTo; measure stepped wheel scroll instead
  window.scrollTo(0, 0);
  const t0 = performance.now();
  for (let y = 0; y <= target; y += 300) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 16)); }
  await new Promise((r) => setTimeout(r, 400));
  return { steppedMs: Math.round(performance.now() - t0), reachedY: Math.round(window.scrollY), targetY: target, totalMs: Math.round(performance.now() - start) };
});
await page.screenshot({ path: OUT + '/rp-desktop-hero.png' });
await page.evaluate(() => document.querySelector('#adegan-3d')?.scrollIntoView());
await page.waitForTimeout(1200);
await page.screenshot({ path: OUT + '/rp-desktop-3d.png' });
// mobile 390
const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
mob.on('pageerror', (e) => res.consoleErrors.push('mobile pageerror: ' + e.message));
await mob.goto(BASE + '/index.html', { waitUntil: 'networkidle', timeout: 60000 });
await mob.waitForTimeout(2000);
res.mobile = await mob.evaluate(() => {
  const cta = [...document.querySelectorAll('.hero a.cta')][0];
  const r = cta?.getBoundingClientRect();
  return {
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ctaTop: r ? Math.round(r.top) : null, ctaBottom: r ? Math.round(r.bottom) : null,
    viewportH: innerHeight, threeFallbackVisible: (() => { const i = document.getElementById('three-fallback'); return i ? getComputedStyle(i).display : 'n/a'; })(),
    ades3d: window.__ades3d ?? null,
  };
});
await mob.screenshot({ path: OUT + '/rp-mobile-hero.png' });
await mob.evaluate(() => document.querySelector('#adegan-3d')?.scrollIntoView());
await mob.waitForTimeout(1000);
await mob.screenshot({ path: OUT + '/rp-mobile-3d.png' });
await browser.close();
writeFileSync('/home/hatch/workspace/ades-phase8/proof/live-measure.json', JSON.stringify(res, null, 2));
console.log(JSON.stringify(res, null, 2));
