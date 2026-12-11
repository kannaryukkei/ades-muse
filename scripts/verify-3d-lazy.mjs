#!/usr/bin/env node
// Verify lazy-init + pause/resume on the fixed build:
//  1. at top: __ades3d.ready false, angle frozen (no loop offscreen)
//  2. scroll stage into view: ready flips true, angle advances
//  3. scroll far past it: angle freezes (loop paused)
//  4. scroll back: angle advances again WITHOUT a jump (simTime continuous)
import { chromium } from 'playwright';
const url = process.argv[2] ?? 'http://127.0.0.1:8131/index.html';
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const snap = () => page.evaluate(() => ({ ready: window.__ades3d.ready, angle: +window.__ades3d.angle.toFixed(3), y: Math.round(window.scrollY) }));
const sleepAngle = async (ms) => {
  const a = await snap(); await page.waitForTimeout(ms); const b = await snap();
  return { ...b, delta: +(b.angle - a.angle).toFixed(3) };
};
console.log('top, 1s apart:', JSON.stringify(await sleepAngle(1000)));
await page.evaluate(() => document.querySelector('#adegan-3d').scrollIntoView({ block: 'center' }));
await page.waitForTimeout(2500);
console.log('3d in view, 1s apart:', JSON.stringify(await sleepAngle(1000)));
const pausedAt = await snap();
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
await page.waitForTimeout(1500);
console.log('past 3d (offscreen), 1s apart:', JSON.stringify(await sleepAngle(1000)));
await page.evaluate(() => document.querySelector('#adegan-3d').scrollIntoView({ block: 'center' }));
await page.waitForTimeout(1200);
const resumed = await snap();
console.log('back at 3d:', JSON.stringify({ ...resumed, jumpVsPausedAt: +(resumed.angle - pausedAt.angle).toFixed(3) }));
await browser.close();
