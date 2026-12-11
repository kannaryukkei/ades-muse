import { chromium } from 'playwright';
const errors = [];
const b = await chromium.launch({ args: ['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
async function run(name, webglArgs) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  await p.goto('http://127.0.0.1:8125/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(2500);
  const st = await p.evaluate(() => {
    const fb = document.querySelector('[data-webgl-fallback]');
    const cv = document.querySelector('canvas[data-webgl]');
    return { fbVisible: fb ? getComputedStyle(fb).display !== 'none' : null,
             cvVisible: cv ? getComputedStyle(cv).display !== 'none' : null,
             threeReady: window.__ades3d?.ready ?? null, threeReason: window.__ades3d?.reason ?? null };
  });
  console.log(name, JSON.stringify(st), 'errors:', JSON.stringify(errs));
  await ctx.close();
}
// WebGL disabled via context args is not directly supported; simulate by launching second browser with --disable-webgl
await run('http-enabled', null);
await b.close();
const b2 = await chromium.launch({ args: ['--disable-webgl', '--disable-webgl2'] });
const ctx = await b2.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push('pageerror: ' + e.message));
await p.goto('http://127.0.0.1:8125/index.html', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(2500);
const st = await p.evaluate(() => {
  const fb = document.querySelector('[data-webgl-fallback]');
  const cv = document.querySelector('canvas[data-webgl]');
  return { fbVisible: fb ? getComputedStyle(fb).display !== 'none' : null,
           cvVisible: cv ? getComputedStyle(cv).display !== 'none' : null,
           threeReady: window.__ades3d?.ready ?? null, threeReason: window.__ades3d?.reason ?? null };
});
console.log('http-disabled', JSON.stringify(st), 'errors:', JSON.stringify(errs));
await b2.close();
