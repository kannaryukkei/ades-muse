/**
 * site-kind.test.mjs — Kalibrasi gate per jenis situs (13 Des 2026,
 * docs/qa/site-kind-calibration.md).
 *
 * Prinsip yang diuji: fixture yang SAMA dengan siteKind berbeda harus
 * memberi verdict berbeda (landing tetap ketat seperti dulu; fungsional
 * memakai kalibrasi baru). Tanpa deklarasi siteKind, gate lama berlaku.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteKindOf, wordBudget, countFunctionalUnits, sectionWordCap } from '../src/compiler/site-kind.mjs';
import { runHallmarkStatic, auditRenderedHallmark } from '../scripts/qa-hallmark.mjs';
import { auditRenderedTaste } from '../scripts/qa-taste-pregate.mjs';
import { runMotion } from '../scripts/qa-motion.mjs';
import { compileContract } from '../src/compiler/compile.mjs';
import { briefToContract } from '../src/compiler/brief-to-contract.mjs';
import { loadSite, visibleText, wordCount } from '../scripts/qa-review-shared.mjs';
import { stageFixture, byId, CLEAN_CONTRACT } from './fixtures/d3d6/stage.mjs';
import { readQa } from './fixtures/d1d2/stage.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
// Basis kalibrasi (F-13): kasus landing = kontrak sintetis netral v2.2
// (nurseri fiktif 'Kebun Daun', test/fixtures/synthetic-site); kasus
// fungsional = kontrak Pangkas Kalimas (examples/proof-barbershop), yang
// sudah siteKind functional + scaffold editorial-ledger + form 5 langkah
// + type.fonts Manrope self-host. Tidak ada lagi basis Roda Pagi di sini.
const SYNTHETIC_CONTRACT = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'synthetic-site', 'visual-contract.json'), 'utf8'));
const SYNTHETIC_CONTENT = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'synthetic-site', 'content.json'), 'utf8'));
const KALIMAS_CONTRACT = JSON.parse(readFileSync(join(REPO, 'examples', 'proof-barbershop', 'visual-contract.json'), 'utf8'));
const KALIMAS_CONTENT = JSON.parse(readFileSync(join(REPO, 'examples', 'proof-barbershop', 'content.json'), 'utf8'));

const FORM_STEPS = [
  { label: 'Pilih layanan', kind: 'service' },
  { label: 'Pilih barber', kind: 'person' },
  { label: 'Tanggal', kind: 'date' },
  { label: 'Jam', kind: 'time' },
  { label: 'Nama', kind: 'text' },
];

function stageHtml(t, html, contract) {
  const dir = mkdtempSync(join(tmpdir(), 'site-kind-'));
  writeFileSync(join(dir, 'index.html'), html);
  writeFileSync(join(dir, 'visual-contract.json'), `${JSON.stringify(contract, null, 2)}\n`);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const byIdCheck = (checks, id) => checks.find((c) => c.id === id);

// Satu kalimat 10 kata; diulang untuk mencapai jumlah kata yang diinginkan.
const SENTENCE = 'satu dua tiga empat lima enam tujuh delapan sembilan sepuluh';
const prose = (n) => `<p>${SENTENCE.repeat(Math.ceil(n / 10)).split(' ').slice(0, n).join(' ')}</p>`;

/** Halaman fungsional: 5 baris harga, 4 FAQ, form 5 langkah, footer. */
function functionalHtml(proseWords) {
  const rows = Array.from({ length: 5 }, (_, i) =>
    `<div class="ledger-row"><span class="ledger-name">Layanan ${i + 1}</span><span class="ledger-desc">Deskripsi singkat layanan nomor ${i + 1} di sini</span><span class="ledger-price">Rp50.000</span></div>`).join('\n');
  const faqs = Array.from({ length: 4 }, (_, i) =>
    `<details><summary>Pertanyaan nomor ${i + 1} tentang layanan?</summary><p>Jawaban singkat nomor ${i + 1} yang menjelaskan hal yang ditanyakan.</p></details>`).join('\n');
  const form = `<form><label>Layanan<select><option>Regular Cut</option><option>Premium Cut</option></select></label><label>Barber<select><option>Raka</option><option>Gilang</option></select></label><label>Tanggal<input type="date"></label><label>Jam<select><option>10.00</option><option>11.00</option></select></label><label>Nama<input type="text"></label><button>Kirim booking</button></form>`;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Contoh fungsional</title>
<style>/* ADES · fixture kalibrasi */ body{font-size:16px} .hint{font-size:13px}</style></head><body>
<header><a href="#">Contoh</a></header>
<section class="hero"><h1>Satu barber langgananmu</h1>${prose(proseWords)}</section>
<section><h2>Layanan dan harga</h2>${rows}</section>
<section><h2>Pertanyaan umum</h2>${faqs}</section>
<section><h2>Booking kursi kamu</h2>${form}<p class="hint">Pilih tanggal; slot sore paling cepat penuh.</p></section>
<footer><p>Contoh — ilustrasi, bukan klien nyata. Semua foto ilustrasi berlisensi bebas, bukan foto asli bisnis ini.</p></footer>
</body></html>`;
}

function functionalContract(siteKind) {
  return { ...CLEAN_CONTRACT, siteKind, form: { steps: FORM_STEPS } };
}

// ---------------------------------------------------------------------------
// Modul site-kind: siteKindOf / wordBudget / sectionWordCap
// ---------------------------------------------------------------------------

test('site-kind: tanpa deklarasi = landing (gate lama, bukan silent pass)', () => {
  assert.equal(siteKindOf({}), 'landing');
  assert.equal(siteKindOf({ siteKind: 'fungsional' }), 'landing', 'nilai tak dikenal bukan fungsional');
  assert.equal(siteKindOf({ siteKind: 'functional' }), 'functional');
  assert.equal(siteKindOf({ siteKind: 'landing' }), 'landing');
});

test('site-kind: anggaran fungsional dihitung dari unit struktur, bukan dari kata render', () => {
  const site = { html: functionalHtml(100), contract: functionalContract('functional') };
  const units = countFunctionalUnits(site);
  assert.deepEqual(units, { services: 5, faqPairs: 4, formSteps: 5, hasFooter: true });
  const b = wordBudget(site);
  assert.equal(b.kind, 'functional');
  assert.equal(b.total, 450 + 5 * 20 + 4 * 30 + 5 * 30 + 60, '450 + 100 + 120 + 150 + 60 = 880');
  const landing = wordBudget({ html: functionalHtml(100), contract: functionalContract('landing') });
  assert.equal(landing.total, 450, 'landing tetap 450 walau halamannya punya form');
  const noUnits = wordBudget({ html: '<html><body><p>x</p></body></html>', contract: { ...CLEAN_CONTRACT, siteKind: 'functional', form: { steps: [] } } });
  assert.equal(noUnits.total, 450, 'fungsional tanpa unit = 450 (tunjangan footer hanya bila footer ada)');
});

test('site-kind: batas kata section form = 160 + 30 per langkah', () => {
  const c = functionalContract('functional');
  c.text = { maxWordsPerSection: 160 };
  assert.equal(sectionWordCap(c, { layoutPattern: 'form', name: 'Booking' }), 310);
  assert.equal(sectionWordCap(c, { layoutPattern: 'service-price-ledger-by-system', name: 'Harga' }), 160);
  const landing = functionalContract('landing');
  landing.text = { maxWordsPerSection: 160 };
  assert.equal(sectionWordCap(landing, { layoutPattern: 'form', name: 'Booking' }), 160);
});

// ---------------------------------------------------------------------------
// F11: halaman yang sama, siteKind berbeda -> verdict berbeda
// ---------------------------------------------------------------------------

test('F11: ~790 kata lolos sebagai fungsional (anggaran 880), gagal sebagai landing (450)', (t) => {
  const html = functionalHtml(600);
  const total = wordCount(visibleText(html));
  assert.ok(total > 450 && total <= 880, `total kata fixture harus di 451..880, dapat ${total}`);
  const func = runHallmarkStatic(stageHtml(t, html, functionalContract('functional')));
  assert.equal(byIdCheck(func.floorChecks, 'F11')?.status, 'pass', JSON.stringify(byIdCheck(func.floorChecks, 'F11')));
  const land = runHallmarkStatic(stageHtml(t, html, functionalContract('landing')));
  assert.equal(byIdCheck(land.floorChecks, 'F11')?.status, 'fail', 'landing dengan kata yang sama harus gagal');
  const none = runHallmarkStatic(stageHtml(t, html, { ...CLEAN_CONTRACT, form: { steps: FORM_STEPS } }));
  assert.equal(byIdCheck(none.floorChecks, 'F11')?.status, 'fail', 'tanpa deklarasi siteKind = landing = gagal');
});

test('F11: fungsional di atas 880 kata tetap gagal (kalibrasi bukan izin tanpa batas)', (t) => {
  const html = functionalHtml(900);
  const total = wordCount(visibleText(html));
  assert.ok(total > 880, `total kata fixture harus >880, dapat ${total}`);
  const func = runHallmarkStatic(stageHtml(t, html, functionalContract('functional')));
  assert.equal(byIdCheck(func.floorChecks, 'F11')?.status, 'fail');
});

// ---------------------------------------------------------------------------
// T02: section form 1500px lolos; section biasa 1400px gagal
// ---------------------------------------------------------------------------

test('T02 rendered: section form 1500px lolos, section biasa 1400px gagal', { timeout: 60000 }, async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const formHtml = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>t</title>
<style>body{margin:0}.hero{height:700px}section{margin:0}</style></head><body>
<section class="hero"><h1>Satu barber langgananmu di Surabaya</h1><p>Buka setiap hari 10.00-22.00 di Surabaya.</p></section>
<section style="height:1500px"><h2>Booking kursi kamu</h2><form><label>Nama<input type="text"></label><button>Kirim</button></form></section>
</body></html>`;
  const formDir = stageHtml(t, formHtml, functionalContract('functional'));
  await page.goto(`file://${formDir}/index.html`, { waitUntil: 'load' });
  const rForm = await auditRenderedTaste(page);
  assert.equal(byIdCheck(rForm.checks, 'T02')?.status, 'pass', JSON.stringify(byIdCheck(rForm.checks, 'T02')));

  const plainHtml = formHtml.replace('<section style="height:1500px"><h2>Booking kursi kamu</h2><form><label>Nama<input type="text"></label><button>Kirim</button></form></section>',
    '<section style="height:1400px"><h2>Galeri panjang</h2><p>Foto dan teks.</p></section>');
  const plainDir = stageHtml(t, plainHtml, functionalContract('functional'));
  await page.goto(`file://${plainDir}/index.html`, { waitUntil: 'load' });
  const rPlain = await auditRenderedTaste(page);
  assert.equal(byIdCheck(rPlain.checks, 'T02')?.status, 'fail', 'section biasa 1400px tetap gagal walau situsnya fungsional');
  await page.close();
});

// ---------------------------------------------------------------------------
// F11w: jendela form padat lolos (prosa saja yang dihitung); prosa padat gagal
// ---------------------------------------------------------------------------

test('F11w rendered: jendela form 99 kata total tapi prosa rendah lolos; prosa 100 kata/jendela gagal', { timeout: 60000 }, async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  // Form 1500px (2 jendela): ~190 kata chrome form + 20 kata prosa -> 10 kata prosa/jendela.
  const formOptions = Array.from({ length: 30 }, (_, i) => `<label class="opt">Pilihan layanan nomor ${i + 1} harga lima puluh ribu</label>`).join('');
  const formHtml = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>t</title>
<style>body{margin:0}.hero{height:900px}</style></head><body>
<section class="hero"><h1>Satu barber langgananmu</h1><p>Buka setiap hari di Surabaya.</p></section>
<section style="height:1500px"><h2>Booking kursi kamu</h2><p>Ringkasan singkat booking di sini.</p><form>${formOptions}</form></section>
</body></html>`;
  const formDir = stageHtml(t, formHtml, functionalContract('functional'));
  await page.goto(`file://${formDir}/index.html`, { waitUntil: 'load' });
  const rForm = await auditRenderedHallmark(page);
  assert.equal(byIdCheck(rForm.checks, 'F11w')?.status, 'pass', JSON.stringify(byIdCheck(rForm.checks, 'F11w')));

  const denseProse = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>t</title>
<style>body{margin:0}.hero{height:900px}</style></head><body>
<section class="hero"><h1>Satu barber langgananmu</h1>${prose(120)}</section>
</body></html>`;
  const denseDir = stageHtml(t, denseProse, functionalContract('landing'));
  await page.goto(`file://${denseDir}/index.html`, { waitUntil: 'load' });
  const rDense = await auditRenderedHallmark(page);
  assert.equal(byIdCheck(rDense.checks, 'F11w')?.status, 'fail', 'prosa 120 kata dalam satu jendela harus gagal walau landing');
  await page.close();
});

// ---------------------------------------------------------------------------
// X16: prosa 16px + meta 13px + input 16px lolos; prosa 13px / input 14px / meta 11px gagal
// ---------------------------------------------------------------------------

function x16Html({ prosePx = 16, hintPx = 13, inputPx = 16 }) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>t</title>
<style>body{margin:0;font-size:16px}p{font-size:${prosePx}px}.hint{font-size:${hintPx}px}input,select{font-size:${inputPx}px}</style></head><body>
<main><p>Paragraf prosa yang harus terbaca di ponsel kecil ini.</p><p class="hint">Hint kecil di bawah field form.</p>
<form><label>Nama<input type="text" value="Budi"></label><label>Jam<select><option>10.00</option></select></label><label><input type="radio" name="svc" value="reg"> Regular Cut</label><label><input type="radio" name="svc" value="prem"> Premium Cut</label><label><input type="checkbox" name="cuci"> Termasuk cuci</label></form></main>
</body></html>`;
}

function runX16(t, html) {
  const dir = stageHtml(t, html, CLEAN_CONTRACT);
  try {
    execFileSync('node', ['scripts/qa-ux-rules.mjs', dir], { cwd: REPO, encoding: 'utf8', timeout: 60000 });
  } catch { /* exit 1 bila ada check gagal — laporan tetap tertulis */ }
  const report = readQa(dir, 'ux-rules.json');
  return byIdCheck(report.checks, 'X16');
}

test('X16 rendered: prosa 16px + hint 13px + input 16px lolos (radio/checkbox default UA 13.33px tidak diukur)', { timeout: 60000 }, (t) => {
  const c = runX16(t, x16Html({}));
  assert.equal(c?.status, 'pass', JSON.stringify(c));
});

test('X16 rendered: prosa 13px gagal; input 14px gagal; hint 11px gagal', { timeout: 120000 }, (t) => {
  const proseSmall = runX16(t, x16Html({ prosePx: 13 }));
  assert.equal(proseSmall?.status, 'fail', `prosa 13px: ${JSON.stringify(proseSmall)}`);
  const inputSmall = runX16(t, x16Html({ inputPx: 14 }));
  assert.equal(inputSmall?.status, 'fail', `input 14px: ${JSON.stringify(inputSmall)}`);
  const metaTiny = runX16(t, x16Html({ hintPx: 11 }));
  assert.equal(metaTiny?.status, 'fail', `hint 11px di bawah lantai absolut 12px: ${JSON.stringify(metaTiny)}`);
});

// ---------------------------------------------------------------------------
// M14: webfont tanpa @font-face src url() gagal; dengan @font-face lolos
// ---------------------------------------------------------------------------

test('M14: Manrope dideklarasikan tanpa @font-face src url() gagal', (t) => {
  const dir = stageFixture(t, 'font-no-face', { ...CLEAN_CONTRACT, type: { families: ['Manrope'] } });
  const { checks } = runMotion(dir);
  assert.equal(byId(checks, 'M14')?.status, 'fail', JSON.stringify(byId(checks, 'M14')));
  assert.match(byId(checks, 'M14')?.detail ?? '', /@font-face/);
});

test('M14: Manrope dengan @font-face src url() + preload + size-adjust lolos', (t) => {
  const dir = stageFixture(t, 'font-with-face', { ...CLEAN_CONTRACT, type: { families: ['Manrope'] } });
  const { checks } = runMotion(dir);
  assert.equal(byId(checks, 'M14')?.status, 'pass', JSON.stringify(byId(checks, 'M14')));
});

// ---------------------------------------------------------------------------
// Compiler: type.fonts -> @font-face + preload + meta site-kind; fallback Manrope
// ---------------------------------------------------------------------------

test('compiler: type.fonts meng-emit @font-face self-host + preload + meta site-kind', () => {
  // Kasus fungsional: kontrak Kalimas (siteKind functional, scaffold
  // editorial-ledger, form 5 langkah) + type.fonts Manrope self-host.
  const c = JSON.parse(JSON.stringify(KALIMAS_CONTRACT));
  c.siteKind = 'functional';
  c.form = { steps: FORM_STEPS.slice(0, 3) };
  c.type = { ...c.type, families: ['Manrope'], fonts: [{ family: 'Manrope', file: 'assets/fonts/manrope-latin.woff2', weightRange: [200, 800] }] };
  const { html, report } = compileContract(c, KALIMAS_CONTENT);
  assert.match(html, /<meta name="site-kind" content="functional">/);
  assert.match(html, /@font-face\{font-family:'Manrope';src:url\(assets\/fonts\/manrope-latin\.woff2\) format\('woff2'\);font-weight:200 800;font-style:normal;font-display:swap\}/);
  assert.match(html, /<link rel="preload" as="font" type="font\/woff2" crossorigin href="assets\/fonts\/manrope-latin\.woff2">/);
  assert.match(html, /@font-face\{font-family:'Manrope Fallback';[^}]*size-adjust:103\.27%/);
});

test('compiler: tanpa type.fonts tidak ada @font-face Manrope dan meta site-kind = landing', () => {
  // Kasus landing: kontrak sintetis netral v2.2 (tanpa siteKind -> landing,
  // tanpa type.fonts, families system-ui) + konten sintetis yang sama.
  // Seperti di scaffold.test.mjs, fixture v2.2 ini mendahului compiler
  // v2.7, jadi test menyuntikkan field bentuk-v2.7 yang kini diwajibkan
  // compileContract — layout deal (Kalimas, dipangkas ke 7 section),
  // colorRoles dari token paletnya sendiri, dan satu layoutPattern per
  // section — tanpa mengubah fixture.
  const c = JSON.parse(JSON.stringify(SYNTHETIC_CONTRACT));
  const kalimas = JSON.parse(JSON.stringify(KALIMAS_CONTRACT));
  const deal = JSON.parse(JSON.stringify(kalimas.directionApplied.deal));
  deal.layout.composition.sections = deal.layout.composition.sections.slice(0, c.sections.length);
  deal.layout.spacing.sectionGapsPx = deal.layout.spacing.sectionGapsPx.slice(0, c.sections.length - 1);
  c.directionApplied = { deal };
  c.colorRoles = { roles: { ink: 'brand', slate: 'background', paper: 'background', leaf: 'signal', sage: 'text', white: 'text' }, signalHex: '#8FBF7A', signalMaxElements: 6, signalPlacements: ['header a.cta', 'hero a.cta', 'button.submit', 'span.status', 'h1 .line.hl'] };
  const PATTERN_BY_SECTION = { Hero: 'hero', 'Layanan & Harga': 'price-board', 'Cara Booking': 'steps', 'Di Dalam Kebun': 'gallery', 'Jam & Lokasi': 'timetable', 'Booking (form)': 'form', Footer: 'single-column' };
  c.sections.forEach((s) => { s.layoutPattern = PATTERN_BY_SECTION[s.name]; });
  c.scaffold = 'monument';
  c.form = { steps: FORM_STEPS.slice(0, 3) };
  delete c.type.fonts;
  const { html } = compileContract(c, SYNTHETIC_CONTENT);
  assert.match(html, /<meta name="site-kind" content="landing">/);
  assert.doesNotMatch(html, /@font-face\{font-family:'Manrope'/);
  assert.doesNotMatch(html, /rel="preload" as="font"/);
});

test('brief-to-contract: section form -> siteKind functional; tanpa form -> landing', () => {
  const base = {
    business: { name: 'Contoh', kind: 'Barbershop', city: 'Surabaya', address: 'Jl. Contoh 1' },
    hours: { openHour: 10, closeHour: 22, openDays: 'Setiap hari', closedDay: 'Tidak ada', closedDayIndex: 0, openTime: '10.00', closeTime: '22.00', rows: [] },
    content: { h1Lines: ['Satu barber', 'langgananmu.'] },
    services: [{ name: 'Regular Cut', priceIdr: 45000 }],
    imagery: [{ localFile: 'assets/hero.jpg', role: 'hero' }],
    sections: [
      { name: 'Hero', role: 'hero', layoutPattern: 'hero' },
      { name: 'Booking', role: 'closing', layoutPattern: 'form' },
    ],
  };
  assert.equal(briefToContract(base).contract.siteKind, 'functional');
  const noForm = { ...base, sections: [{ name: 'Hero', role: 'hero', layoutPattern: 'hero' }] };
  assert.equal(briefToContract(noForm).contract.siteKind, 'landing');
});
