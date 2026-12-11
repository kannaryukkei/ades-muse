#!/usr/bin/env node
// Focused probe: what is the page doing during a mobile scroll stall?
// Samples scrollY + 3D angle + longtask attribution every 250ms while
// wheeling, and reports section offsets on a 390px viewport.
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:8130/index.html';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await ctx.newPage();
await page.addInitScript(() => {
  window.__lt = [];
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        window.__lt.push({ t: Math.round(e.startTime), d: Math.round(e.duration), attr: (e.attribution || []).map((a) => ({ type: a.containerType, name: a.containerName, src: (a.containerSrc || '').slice(-60) })) });
      }
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) {}
  window.__probe = [];
  window.__probeOn = false;
  window.__probeTimer = setInterval(() => {
    if (!window.__probeOn) return;
    window.__probe.push({ t: Math.round(performance.now()), y: Math.round(window.scrollY), angle: window.__ades3d ? +window.__ades3d.angle.toFixed(2) : null, lt: window.__lt.length });
  }, 250);
});
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const layout = await page.evaluate(() => {
  const out = { max: Math.round(document.body.scrollHeight - innerHeight), sections: {} };
  document.querySelectorAll('section[id]').forEach((s) => { out.sections[s.id] = Math.round(s.offsetTop); });
  const c = document.getElementById('three-canvas');
  if (c) { const r = c.getBoundingClientRect(); out.canvasCss = { w: Math.round(r.width), h: Math.round(r.height) }; }
  return out;
});
console.log('LAYOUT', JSON.stringify(layout));
await page.evaluate(() => { window.__probeOn = true; });
const t0 = Date.now();
for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 1200); await page.waitForTimeout(100); }
await page.waitForTimeout(3000);
await page.evaluate(() => { window.__probeOn = false; });
const probe = await page.evaluate(() => window.__probe);
const lt = await page.evaluate(() => window.__lt);
console.log('PROBE t,y,angle,ltCount (every 250ms):');
console.log(JSON.stringify(probe));
console.log('LONGTASKS:', JSON.stringify(lt));
await browser.close();
