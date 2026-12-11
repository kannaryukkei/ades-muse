import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:8123/index.html', { waitUntil: 'networkidle' });
await page.waitForTimeout(2000);
const st = await page.evaluate(() => ({ three: window.__ades3d, fallback: getComputedStyle(document.getElementById('three-fallback')).display }));
const max = await page.evaluate(() => document.body.scrollHeight - innerHeight);
const samples = [];
for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, 1200); await page.waitForTimeout(100); samples.push(await page.evaluate(() => Math.round(window.scrollY))); }
await page.waitForTimeout(3000);
console.log(JSON.stringify({ label: 'registry-proof-noWebGL', three: st, max, samples, settled: await page.evaluate(() => Math.round(window.scrollY)) }));
await browser.close();
