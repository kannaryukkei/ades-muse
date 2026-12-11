import { chromium } from 'playwright';
for (const args of [['--use-gl=swiftshader','--enable-unsafe-swiftshader'], ['--disable-webgl','--disable-webgl2','--disable-gpu']]) {
  const browser = await chromium.launch({ args });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://127.0.0.1:8123/index.html', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('#adegan-3d').scrollIntoView());
  await page.waitForTimeout(500);
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(tick); else res((n / 2).toFixed(1)); }; requestAnimationFrame(tick); }));
  console.log(JSON.stringify({ args: args[0], fps3dVisible: fps, three: await page.evaluate(() => window.__ades3d.ready) }));
  await browser.close();
}
