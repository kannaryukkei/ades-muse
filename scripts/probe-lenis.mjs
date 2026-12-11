#!/usr/bin/env node
// Probe Lenis internals during a wheel session (desktop, WebGL disabled so
// frames are clean 60fps): does targetScroll advance while animatedScroll
// stalls, or does the input itself not reach Lenis?
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:8130/index.html';
const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  window.__lp = [];
  window.__lpOn = false;
  window.__lpTimer = setInterval(() => {
    if (!window.__lpOn) return;
    const l = window.__lenis;
    window.__lp.push(l ? {
      t: Math.round(performance.now()), y: Math.round(window.scrollY),
      target: Math.round(l.targetScroll), animated: Math.round(l.animatedScroll),
      vel: +l.velocity.toFixed(1), isScrolling: l.isScrolling, isSmooth: l.isSmooth,
    } : { t: Math.round(performance.now()), y: Math.round(window.scrollY), lenis: null });
  }, 100);
});
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const opts = await page.evaluate(() => {
  const l = window.__lenis; if (!l) return null;
  const o = l.options || {};
  return JSON.stringify({ duration: o.duration, easing: typeof o.easing, lerp: o.lerp, smoothWheel: o.smoothWheel, wheelMultiplier: o.wheelMultiplier, touchMultiplier: o.touchMultiplier, autoRaf: o.autoRaf, anchors: o.anchors });
});
console.log('LENIS OPTIONS:', opts);
await page.evaluate(() => { window.__lpOn = true; });
for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, 1200); await page.waitForTimeout(100); }
await page.waitForTimeout(3000);
await page.evaluate(() => { window.__lpOn = false; });
const lp = await page.evaluate(() => window.__lp);
console.log('t,y,target,animated,vel,isScrolling (every 100ms):');
for (const s of lp) console.log(JSON.stringify(s));
await browser.close();
