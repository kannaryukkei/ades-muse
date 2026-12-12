#!/usr/bin/env node
/**
 * qa-runtime.mjs — QA runtime motion + pola UI (Fase 15 Bagian C, Pekerja 3).
 *
 * Sumber (semua dari ekstraksi Bagian A/B, bukan karangan):
 * - gsap (GreenSock Standard License — gratis dipakai, JANGAN dijual sebagai
 *   produk sendiri; jangan rebrand/klaim kepemilikan): easing kanonis
 *   load-in 0.55s power3.out; reveal y:24, 0.6s power2.out, start 'top 88%',
 *   once; weighted ease power2.inOut(0.8); gsap.matchMedia() untuk gerak
 *   responsif/a11y (bukan `if (width)` ad-hoc).
 * - scrolltrigger: pin + scrub HARUS berpasangan; nilai pin kanonis
 *   (scale 1,0→0,3, end '+=60%', desktop ≥1021px); parallax pre-scale
 *   oversize + gerak simetris ±p/2; scrub smoothing = expo.
 * - lenis (MIT): default kanonis duration 1.2s, lerp 0.1, easing
 *   eksponensial; respectReducedMotion default true; syncTouch tetap false.
 * - threejs (MIT): satu slot WebGL per build; rotasi signature ≤0,4
 *   rad/detik; probe WebGL → lazy-init → pause offscreen → fallback <img>;
 *   three.module.js + three.core.js wajib di-vendor bersama. Hardcode
 *   TorusKnot DITOLAK (Fase 14: geometri scene harus dari kontrak).
 * - magic-ui (MIT): marquee HANYA CSS (track ganda, pause on hover, mati
 *   di reduced-motion); border-beam/dot-pattern TIDAK terbukti di compiler —
 *   jangan diklaim dipakai. Marquee tetap di pattern library, dihapus dari
 *   scaffold default v9 (Fase 14).
 * - hyperui (MIT): urutan kanonis SaaS header→hero→stats→features→pricing
 *   →footer; pricing butuh comparison table + billing FAQ + trial CTA;
 *   testimoni wajib nama (+peran); logo-cloud tanpa logo → nama teks.
 * - open-props (MIT): H1 = fluid-3 clamp(2rem,9vw,3.5rem), H2 = fluid-2;
 *   size fluid 10 langkah; ease-out-3/4 default; shadow 1–6.
 * - photoswipe (MIT, v5.4.4): lightbox ESM impor dinamis (core 54 KB +
 *   lightbox 14 KB + CSS 7 KB); swipe/zoom/keyboard/aria jadi cek QA.
 * - flowbite (MIT, hanya bagian gratis — Blocks Pro EULA TIDAK dipakai):
 *   hero jumbotron = eyebrow + H1 + sub + 2 CTA + visual bukti;
 *   7 device mockup untuk proof-screenshots.
 * - web-vitals (Apache-2.0): pengukur performa nyata (LCP/CLS/INP) —
 *   alat QA-time, TIDAK di-emit ke halaman. Skrip ukur sudah ada
 *   (scripts/measure-web-vitals.mjs, Fase 10); cek di sini hanya
 *   memverifikasi metrik terakhir tercatat, bukan mengukur ulang.
 *
 * Cek bentuk (urutan section, struktur hero) adalah WARNING, bukan FAIL
 * (Fase 14: cek bentuk jadi warning/per-scaffold/cek hasil). Hard FAIL
 * hanya untuk pelanggaran perilaku/lisensi: pin tanpa scrub, syncTouch,
 * rotasi cepat, TorusKnot hardcode, marquee digerakkan JS.
 *
 * Usage: node scripts/qa-runtime.mjs <site-dir>
 *   Menulis <site-dir>/qa/runtime.json. Exit 1 bila ada FAIL.
 */
import { loadSite, check, writeReport } from './qa-w3-shared.mjs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

export async function run(dir) {
  const site = await loadSite(dir);
  const { html, markup, css, js } = site;
  const checks = [];
  const contractPath = join(dir, 'visual-contract.json');
  let contract = null;
  if (existsSync(contractPath)) {
    try { contract = JSON.parse(await readFile(contractPath, 'utf8')); } catch { contract = null; }
  }

  // ---- RT01: easing kanonis gsap ----
  const eases = [...js.matchAll(/ease\s*:\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  const badEase = eases.filter((e) => !/^(power[23]\.(out|inOut)|power2\.inOut\(0\.8\)|none|expo(\.out)?)$/.test(e));
  checks.push(eases.length === 0 ? check('RT01', 'gsap', 'na', 'tidak ada tween gsap dengan ease di JS halaman')
    : badEase.length ? check('RT01', 'gsap', 'warn', `ease non-kanonis dipakai: ${[...new Set(badEase)].join(', ')} — kanon: power3.out (load-in), power2.out (reveal), power2.inOut(0.8) (weighted)`, [...new Set(badEase)])
    : check('RT01', 'gsap', 'pass', `ease kanonis: ${[...new Set(eases)].join(', ')}`));

  // ---- RT02: pin + scrub harus berpasangan ----
  const hasPin = /pin\s*:\s*true/.test(js) || /pin\s*:\s*["']/.test(js);
  const hasScrub = /scrub\s*:/.test(js);
  checks.push(!hasPin ? check('RT02', 'scrolltrigger', 'na', 'tidak ada pin')
    : hasPin && hasScrub ? check('RT02', 'scrolltrigger', 'pass', 'pin berpasangan dengan scrub')
    : check('RT02', 'scrolltrigger', 'fail', 'pin TANPA scrub — pin terasa menjepret; pin wordmark selalu pin + scrub'));
  // RT02b: nilai pin kanonis
  if (hasPin) {
    const pinOk = /end\s*:\s*["']\+=60%["']/.test(js) && /1,0|1\.0/.test(js);
    checks.push(pinOk
      ? check('RT02b', 'scrolltrigger', 'pass', 'nilai pin kanonis (end +=60%, scale 1,0→0,3)')
      : check('RT02b', 'scrolltrigger', 'warn', 'nilai pin menyimpang dari kanon (end +=60%, scale 1,0→0,3, desktop ≥1021px) — ubah hanya dengan bukti render'));
  }

  // ---- RT03: lenis defaults ----
  const lenisCall = (js.match(/new Lenis\(\{([\s\S]*?)\}\)/) || [])[1] || '';
  const lenisUsed = /lenis/i.test(js) || /lenis/i.test(html);
  if (!lenisUsed) {
    checks.push(check('RT03', 'lenis', 'na', 'lenis tidak dipakai di build ini'));
  } else {
    const problems = [];
    if (/syncTouch\s*:\s*true/.test(lenisCall)) problems.push('syncTouch: true — harus tetap false (unstable iOS<16)');
    const dur = (lenisCall.match(/duration\s*:\s*([\d.]+)/) || [])[1];
    if (dur && Math.abs(+dur - 1.2) > 0.01) problems.push(`duration ${dur} — kanon 1.2s`);
    const lerp = (lenisCall.match(/lerp\s*:\s*([\d.]+)/) || [])[1];
    if (lerp && Math.abs(+lerp - 0.1) > 0.001) problems.push(`lerp ${lerp} — kanon 0.1`);
    checks.push(problems.length
      ? check('RT03', 'lenis', 'fail', problems.join('; '), problems)
      : check('RT03', 'lenis', 'pass', 'lenis memakai default kanonis (duration 1.2, lerp 0.1, syncTouch false)'));
  }

  // ---- RT04: threejs — rotasi pelan + tanpa TorusKnot hardcode ----
  const threeUsed = /three/i.test(js) || /__ades3d/i.test(js) || /three\.module\.js/i.test(html);
  if (/TorusKnot/i.test(js)) {
    checks.push(check('RT04', 'threejs', 'fail', 'TorusKnot hardcode di JS — DITOLAK Fase 14; geometri scene harus datang dari kontrak, renderer + slot WebGL dipertahankan'));
  } else if (!threeUsed) {
    checks.push(check('RT04', 'threejs', 'na', 'three.js tidak dipakai di build ini'));
  } else {
    const rot = [...js.matchAll(/rotation\.[xy]\s*\+?=\s*([\d.]+)/g)].map((m) => +m[1]);
    const fast = rot.filter((r) => r > 0.4);
    checks.push(fast.length
      ? check('RT04', 'threejs', 'fail', `rotasi signature ${fast.join(', ')} rad/detik — HARUS pelan (≤0,4 rad/detik)`, fast)
      : check('RT04', 'threejs', 'pass', `rotasi signature pelan (≤0,4 rad/detik)${rot.length ? `: ${rot.join(', ')}` : ''}`));
  }

  // ---- RT05: marquee hanya CSS ----
  const marqueeInCss = /\.marquee|marquee/i.test(css);
  const marqueeInJs = /marquee/i.test(js) && /(animate|transform|translateX|requestAnimationFrame)/.test(js);
  if (!marqueeInCss && !/marquee/i.test(html)) {
    checks.push(check('RT05', 'magic-ui', 'na', 'tidak ada marquee di build ini'));
  } else if (marqueeInJs) {
    checks.push(check('RT05', 'magic-ui', 'fail', 'marquee digerakkan JS — marquee hanya CSS (track ganda, pause on hover, mati di reduced-motion)'));
  } else {
    const reducedKills = /@media[^{]*prefers-reduced-motion[^{]*\{[^}]*marquee[^}]*animation\s*:\s*none/i.test(css) || /prefers-reduced-motion/.test(css);
    checks.push(check('RT05', 'magic-ui', reducedKills ? 'pass' : 'warn', reducedKills ? 'marquee CSS murni + mati di reduced-motion' : 'marquee CSS murni, tapi tidak ada bukti ia mati di reduced-motion'));
  }

  // ---- RT06: urutan section kanonis SaaS (hyperui) — WARNING saja ----
  const sections = [...markup.matchAll(/<section[^>]*id=["']([^"']+)["']/gi)].map((m) => m[1].toLowerCase());
  const canon = ['hero', 'stats', 'features', 'pricing'];
  const idx = canon.map((c) => sections.findIndex((s) => s.includes(c)));
  const ordered = idx.filter((i) => i >= 0);
  const isOrdered = ordered.every((v, i, a) => i === 0 || v > a[i - 1]);
  checks.push(sections.length < 3 ? check('RT06', 'hyperui', 'na', 'terlalu sedikit section untuk menilai urutan')
    : isOrdered ? check('RT06', 'hyperui', 'pass', `urutan section mengikuti kanon SaaS (hero→stats→features→pricing): ${sections.join(' → ')}`)
    : check('RT06', 'hyperui', 'warn', `urutan section menyimpang dari kanon SaaS (header→hero→stats→features→pricing→footer): ${sections.join(' → ')} — cek bentuk = warning (Fase 14)`));

  // ---- RT07: open-props fluid type — H1 clamp fluid-3 ----
  const h1Rule = css.match(/h1\s*\{[^}]*font-size\s*:\s*([^;}{]+)/i);
  const h1Size = h1Rule ? h1Rule[1].trim() : '';
  checks.push(!h1Size ? check('RT07', 'open-props', 'na', 'tidak ada font-size H1 di CSS')
    : /clamp\(\s*2rem\s*,\s*9vw\s*,\s*3\.5rem\s*\)/.test(h1Size) ? check('RT07', 'open-props', 'pass', `H1 = fluid-3 ${h1Size}`)
    : /clamp\(/.test(h1Size) ? check('RT07', 'open-props', 'warn', `H1 fluid tapi bukan fluid-3 kanonis clamp(2rem, 9vw, 3.5rem): ${h1Size}`)
    : check('RT07', 'open-props', 'warn', `H1 memakai ukuran tetap ${h1Size} — kanon open-props: fluid-3 clamp(2rem, 9vw, 3.5rem)`));

  // ---- RT08: photoswipe gallery — impor dinamis ESM + cek interaksi ----
  const gallery = /gallery|lightbox|pswp/i.test(markup);
  const pswpDynamic = /import\(["']\.\/vendor\/photoswipe/i.test(js) || /photoswipe-lightbox/i.test(js);
  if (!gallery) {
    checks.push(check('RT08', 'photoswipe', 'na', 'tidak ada galeri di build ini'));
  } else if (pswpDynamic) {
    checks.push(check('RT08', 'photoswipe', 'pass', 'galeri memakai PhotoSwipe ESM (impor dinamis, bukan <script> klasik)'));
  } else {
    checks.push(check('RT08', 'photoswipe', 'warn', 'galeri ada tapi tanpa PhotoSwipe — galeri interaktif harus memakai lightbox PhotoSwipe 5.4.4 yang di-vendor; galeri statis boleh turun ke markup Flowbite'));
  }

  // ---- RT09: flowbite hero jumbotron — WARNING saja ----
  const heroHasEyebrow = /eyebrow|kicker/i.test(markup);
  const heroHasCta = (markup.match(/<(a|button)\b[^>]*class=["'][^"']*(btn|cta)[^"']*["']/gi) || []).length >= 1;
  const heroHasVisual = /<section[^>]*hero[\s\S]{0,4000}<(img|svg|picture|figure|video)/i.test(markup);
  checks.push(heroHasEyebrow && heroHasCta && heroHasVisual
    ? check('RT09', 'flowbite', 'pass', 'hero mengikuti kerangka jumbotron (eyebrow + H1 + sub + CTA + visual bukti)')
    : check('RT09', 'flowbite', 'warn', `hero jumbotron tidak lengkap (eyebrow ${heroHasEyebrow ? 'ada' : 'HILANG'}, CTA ${heroHasCta ? 'ada' : 'HILANG'}, visual ${heroHasVisual ? 'ada' : 'HILANG'}) — cek bentuk = warning (Fase 14); hanya bagian gratis/MIT Flowbite yang dipakai, Blocks Pro tidak`));

  // ---- RT10: web-vitals — metrik terakhir tercatat? ----
  const wvReport = existsSync(join(dir, 'qa', 'web-vitals.json'));
  checks.push(wvReport
    ? check('RT10', 'web-vitals', 'pass', 'laporan web-vitals terakhir ada di qa/web-vitals.json (ukur ulang per build nyata: node scripts/measure-web-vitals.mjs <url>)')
    : check('RT10', 'web-vitals', 'manual', 'belum ada laporan web-vitals untuk build ini — ukur LCP/CLS/INP nyata dengan scripts/measure-web-vitals.mjs (Playwright + web-vitals.iife.js 5.3.0); web-vitals TIDAK di-emit ke halaman'));

  void contract;
  return writeReport(dir, 'runtime', 'qa-runtime (gsap/scrolltrigger/lenis/threejs/magic-ui/hyperui/open-props/photoswipe/flowbite/web-vitals)', checks);
}

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/qa-runtime.mjs <site-dir>'); process.exit(2); }
process.exitCode = await run(dir);
