#!/usr/bin/env node
// Scroll-hindrance comparison: wheel-driven scroll, sampled over time.
// Usage: node scripts/scroll-compare.mjs <base-url> <label> [--reduced-motion]
import { chromium } from 'playwright';
const url = process.argv[2];
const label = process.argv[3] ?? 'test';
const reduced = process.argv.includes('--reduced-motion');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: reduced ? 'reduce' : undefined });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const max = await page.evaluate(() => document.body.scrollHeight - innerHeight);
const samples = [];
const t0 = Date.now();
for (let i = 0; i < 30; i++) {
  await page.mouse.wheel(0, 1200);
  await page.waitForTimeout(100);
  samples.push(await page.evaluate(() => Math.round(window.scrollY)));
}
await page.waitForTimeout(3000);
const settled = await page.evaluate(() => Math.round(window.scrollY));
console.log(JSON.stringify({ label, reduced, max, ms: Date.now() - t0, samples, settled }));
await browser.close();
