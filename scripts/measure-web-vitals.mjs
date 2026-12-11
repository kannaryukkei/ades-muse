#!/usr/bin/env node
/**
 * measure-web-vitals.mjs — ukur Core Web Vitals BUILD NYATA dengan web-vitals.
 *
 * Fase 10 (qa.performance): web-vitals adalah pemain karena ia MENGUKUR,
 * bukan karena ia di-bundle ke halaman. Script ini memuat halaman yang
 * sudah di-build lewat HTTP lokal, menyuntikkan web-vitals.iife.js yang
 * di-vendor (scripts/vendor/web-vitals.iife.js, 5.3.0) saat QA, lalu
 * melaporkan LCP / CLS / INP dari render nyata — bukan skor lab.
 *
 *   node scripts/measure-web-vitals.mjs <url> [--interact]
 *
 * --interact: klik + scroll sintetis sekali supaya INP tercatat (INP butuh
 * interaksi nyata; tanpa ini INP dilaporkan null, bukan 0).
 * Keluar 0 bila LCP + CLS terbaca (INP boleh null tanpa --interact).
 * Angka yang dicetak adalah hasil render Chromium headless di sandbox ini;
 * di HP user angkanya akan berbeda — yang diverifikasi di sini adalah
 * bahwa pengukurannya jalan dan nilainya masuk akal, bukan angka absolut.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const url = process.argv[2];
const interact = process.argv.includes('--interact');
if (!url) { console.error('usage: measure-web-vitals.mjs <url> [--interact]'); process.exit(1); }

const here = dirname(fileURLToPath(import.meta.url));
const wvPath = join(here, 'vendor', 'web-vitals.iife.js');
const wvSrc = readFileSync(wvPath, 'utf8');
if (!/onLCP|onCLS|onINP/.test(wvSrc)) {
  console.error('measure-web-vitals: vendored web-vitals.iife.js tidak mengandung onLCP/onCLS/onINP — file salah?');
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.addScriptTag({ content: wvSrc });
await page.evaluate(() => {
  window.__webVitals = { lcp: null, cls: null, inp: null };
  const store = (key) => (m) => { window.__webVitals[key] = { value: m.value, rating: m.rating, id: m.id }; };
  // reportAllChanges:true — dengan false, CLS/INP baru dilaporkan saat
  // pagehide (tab ditutup), jadi pembacaan sebelum close selalu null.
  // Dengan true, tiap shift/interaksi langsung tercatat; CLS 0 berarti
  // tidak ada shift selama sesi.
  window.webVitals.onLCP(store('lcp'), { reportAllChanges: true });
  window.webVitals.onCLS(store('cls'), { reportAllChanges: true });
  window.webVitals.onINP(store('inp'), { reportAllChanges: true });
});
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
await page.waitForTimeout(4000);
if (interact) {
  // Satu klik nyata (summary FAQ pertama — toggle <details>, tanpa
  // navigasi: CTA hero adalah link wa.me, mengkliknya akan meninggalkan
  // halaman dan menghancurkan window.__webVitals) + satu scroll, supaya
  // INP tercatat.
  const faq = page.locator('#faq summary').first();
  if (await faq.count()) { await faq.click({ timeout: 5000 }).catch(() => {}); await page.waitForTimeout(1200); }
  // Scroll penuh pelan: memicu lazy-load + reveal — risiko CLS terbesar.
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y <= h; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); }
  });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1200);
}
const out = (await page.evaluate(() => window.__webVitals)) ?? {};
await browser.close();
const fmt = (m) => (m ? `${m.value} (${m.rating})` : 'null');
console.log(`web-vitals (real build, ${url}):`);
console.log(`  LCP: ${fmt(out.lcp)}`);
console.log(`  CLS: ${fmt(out.cls)}`);
console.log(`  INP: ${fmt(out.inp)}${interact ? '' : ' (tanpa --interact: INP butuh interaksi, null = belum ada interaksi)'}`);
const ok = out.lcp !== null && out.cls !== null && (!interact || out.inp !== null);
console.log(ok ? 'measure-web-vitals: PASS — metrik build nyata terbaca' : 'measure-web-vitals: INCOMPLETE — sebagian metrik null');
process.exit(ok ? 0 : 1);
