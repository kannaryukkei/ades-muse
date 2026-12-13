/**
 * design-preview.test.mjs — Fase 23 (Tugas B): design board statis.
 *
 * Membuktikan board MEREFLEKSIKAN direction (bukan hardcode): ubah
 * direction -> board berubah. Dan board jujur soal yang tidak di-deal
 * (direction lawas tanpa layout -> "tidak di-deal", bukan karangan).
 * Sejak Fase 24 D15 + C-14, deal katalog opt-in pun SELALU membawa
 * layout (diturunkan dari referensi) — "tidak di-deal" hanya tersisa
 * untuk direction lawas tanpa layout. Node stdlib only (node:test,
 * node:assert). Membaca data referensi ASLI (bukan fixture karangan)
 * untuk jalur bahagia.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor } from '../scripts/reference-learnings.mjs';
import { deriveDeal } from '../scripts/reference-deal.mjs';
import { dealDirection, loadBenchmarkPalettes } from '../scripts/direction.mjs';
import { buildDesignPreview } from '../scripts/design-preview.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const readJson = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
const index = readJson('data/reference-learnings/index.json');
const brands = readJson('data/reference-learnings/brands.json');
const catalogs = readJson('data/direction-catalogs.json');
const history = readJson('data/direction-history.json');
const benchmarks = loadBenchmarkPalettes(REPO);

const BRIEF = {
  business: { shortName: 'pangkas-kalimas', name: 'Pangkas Kalimas', kind: 'Barbershop', city: 'Surabaya' },
  direction: { colorNotes: 'Suka warna hangat (kayu, kulit, krem).' },
  features: { galleryNeeded: true, sections: ['hero', 'harga', 'barber', 'galeri', 'cara-booking', 'faq', 'lokasi', 'booking', 'footer'] },
  content: { headlines: { 'Layanan & Harga': 'Harga di depan, tanpa kejutan.' } },
};

function derivedDirection() {
  return dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
      deriveFromReferences: true,
      referenceIndex: index,
      referenceContradictions: [],
      referenceBrands: brands,
      benchmarkPalettes: benchmarks,
    },
  });
}

function tmp(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-design-preview-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('preview merefleksikan direction: komposisi, grid, spacing, hero, tipe, palet', (t) => {
  const dir = tmp(t);
  const direction = derivedDirection();
  const out = join(dir, 'preview');
  const res = buildDesignPreview(direction, out);
  assert.equal(res.hasLayout, true);
  assert.equal(res.sectionCount, 9);
  const html = readFileSync(res.htmlPath, 'utf8');
  // Komposisi: urutan + nama + band.
  assert.ok(html.includes('1.hero(light)') || html.includes('hero'), 'board harus memuat section hero');
  const heroIdx = html.indexOf('>hero<');
  const hargaIdx = html.indexOf('>harga<');
  const footerIdx = html.indexOf('>footer<');
  assert.ok(heroIdx > 0 && hargaIdx > heroIdx && footerIdx > hargaIdx, 'urutan section di board harus hero -> harga -> … -> footer');
  // Grid: kolom NYATA (bukan gambar) — 6 kolom, gutter 24px, lebar 1280px.
  assert.ok(html.includes('grid-template-columns:repeat(6,1fr);gap:24px'), 'grid harus digambar dengan 6 kolom + gutter 24px');
  assert.ok(html.includes('max-width:1280px'), 'lebar konten 1280px harus tertulis + dipakai');
  assert.equal((html.match(/class="grid-col"/g) ?? []).length, 6, 'harus ada tepat 6 div kolom nyata');
  // Spacing: jarak NYATA per nilai skala.
  for (const v of [8, 16, 24, 48, 120, 128, 160]) {
    assert.ok(html.includes(`height:${v}px`), `ritme spacing harus menunjukkan jarak nyata ${v}px`);
  }
  assert.ok(html.includes('hero 120px'), 'gap per section hero 120px harus tertulis');
  assert.ok(html.includes('barber 160px'), 'gap per section barber 160px harus tertulis');
  assert.ok(html.includes('Gap per section'), 'board harus menunjukkan gap per section (bukan satu nilai seragam)');
  assert.ok(!html.includes('Padding section: 80px'), 'nilai tile lama 80px tidak boleh tertinggal');
  // Hero + tipe + palet.
  assert.ok(html.includes('full-bleed-photo'), 'framing hero harus tertulis');
  assert.ok(html.includes('clamp(34px, 5.5vw, 54px)'), 'skala H1/H2 harus dirender pada ukuran clamp-nya');
  assert.ok(html.includes('#962C3F'), 'hex aksen signal harus tampil sebagai swatch');
  assert.ok(html.includes('#E9E9E7'), 'hex paper harus tampil sebagai swatch');
  assert.ok(html.includes('Manrope'), 'keluarga tipe harus tertulis');
  // Provenance: tiap sumbu layout mengutip sumber DESIGN.md.
  assert.ok(html.includes('DESIGN.md'), 'board harus memuat provenance (prinsip + brand + sumber)');
  assert.ok(html.includes('layout-grid'), 'provenance layout-grid harus ada');
});

test('preview BERUBAH bila direction berubah (bukan hardcode)', (t) => {
  const dir = tmp(t);
  const direction = derivedDirection();
  const outA = join(dir, 'a');
  const resA = buildDesignPreview(direction, outA);
  const htmlA = readFileSync(resA.htmlPath, 'utf8');
  // Mutasi direction: grid, palet, urutan section — board harus ikut.
  const mutated = JSON.parse(JSON.stringify(direction));
  mutated.deal.layout.grid.contentMaxWidthPx = 1140;
  mutated.deal.layout.grid.columns = 4;
  mutated.deal.layout.grid.gutterPx = 32;
  mutated.deal.layout.composition.sections = [
    { order: 1, id: 'hero', kind: 'hero', band: 'light', title: null },
    { order: 2, id: 'galeri', kind: 'galeri', band: 'dark', title: null },
  ];
  mutated.plan.layout = {
    composition: mutated.deal.layout.composition,
    grid: mutated.deal.layout.grid,
    spacing: mutated.deal.layout.spacing,
  };
  mutated.deal.palette.tokens.find((tok) => tok.name === 'primary').hex = '#123456';
  const outB = join(dir, 'b');
  const resB = buildDesignPreview(mutated, outB);
  assert.equal(resB.sectionCount, 2);
  const htmlB = readFileSync(resB.htmlPath, 'utf8');
  assert.notEqual(htmlB, htmlA, 'board harus berubah bila direction berubah');
  assert.ok(htmlB.includes('max-width:1140px'), 'lebar konten baru harus dipakai');
  assert.ok(htmlB.includes('repeat(4,1fr);gap:32px'), 'kolom + gutter baru harus dipakai');
  assert.ok(htmlB.includes('#123456'), 'hex palet baru harus dipakai');
  assert.ok(!htmlB.includes('max-width:1280px'), 'nilai lama tidak boleh tertinggal');
  assert.ok(!htmlB.includes('#962C3F'), 'hex lama tidak boleh tertinggal');
  const galeriIdx = htmlB.indexOf('>galeri<');
  assert.ok(galeriIdx > 0, 'urutan section baru harus dipakai');
  assert.ok(!htmlB.includes('>harga<'), 'section yang dihapus dari direction tidak boleh muncul');
});

test('preview deal katalog opt-in: layout SELALU dibawa (dari referensi); direction lawas tanpa layout tetap "tidak di-deal"', (t) => {
  const dir = tmp(t);
  // Sejak Fase 24 D15 + C-14: katalog hanya via opt-in eksplisit, dan
  // layout SELALU diturunkan dari referensi (deriveLayout) — tidak ada
  // lagi deal katalog tanpa layout. Board katalog opt-in harus
  // menunjukkan grid turunan referensi (bukan mengarang, bukan kosong).
  const direction = dealDirection({
    input: BRIEF, catalogs, history,
    opts: { useCatalogDeal: true, seed: 11, referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks },
  });
  assert.ok(direction.plan.layout, 'deal katalog opt-in harus membawa layout (C-14)');
  assert.deepEqual(direction.plan.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 }, 'grid katalog opt-in = grid turunan referensi');
  const res = buildDesignPreview(direction, join(dir, 'preview'));
  assert.equal(res.hasLayout, true);
  const html = readFileSync(res.htmlPath, 'utf8');
  assert.ok(!html.includes('Layout tidak di-deal'), 'board katalog opt-in tidak boleh mengklaim layout tidak di-deal');
  assert.ok(html.includes('max-width:1280px'), 'board katalog opt-in menunjukkan grid turunan referensi');
  assert.ok(html.includes('repeat(6,1fr)'), 'board katalog opt-in menunjukkan kolom turunan referensi');
  // Cabang kejujuran tetap ada untuk direction LAWAS tanpa layout
  // (bukan dari dealDirection — yang kini selalu membawa layout):
  // board mencatat "tidak di-deal", bukan mengarang komposisi.
  const legacy = JSON.parse(JSON.stringify(direction));
  legacy.deal.layout = null;
  legacy.plan.layout = null;
  const resLegacy = buildDesignPreview(legacy, join(dir, 'legacy'));
  assert.equal(resLegacy.hasLayout, false);
  const htmlLegacy = readFileSync(resLegacy.htmlPath, 'utf8');
  assert.ok(htmlLegacy.includes('Layout tidak di-deal'), 'board direction lawas harus mencatat layout tidak di-deal');
  assert.ok(!htmlLegacy.includes('max-width:1280px'), 'board direction lawas tidak boleh mengarang angka grid referensi');
});

test('deriveDeal langsung: preview dari deal mentah tetap merefleksikan layout', (t) => {
  const dir = tmp(t);
  const sel = selectReferences({ kind: 'place', kindText: 'Barbershop', index });
  const { deal } = deriveDeal({
    selected: sel, principles: principlesFor(sel), brief: BRIEF,
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
  });
  const direction = { slug: 'pangkas-kalimas', kind: 'place', deal, plan: { layout: { composition: deal.layout.composition, grid: deal.layout.grid, spacing: deal.layout.spacing } } };
  const res = buildDesignPreview(direction, join(dir, 'preview'));
  const html = readFileSync(res.htmlPath, 'utf8');
  assert.ok(html.includes('repeat(6,1fr)'), 'grid dari deriveDeal mentah harus sampai ke board');
});

test('CLI: direction hilang -> exit 1; usage salah -> exit 2', (t) => {
  const dir = tmp(t);
  const script = join(REPO, 'scripts', 'design-preview.mjs');
  const missing = spawnSync(process.execPath, [script, join(dir, 'tidak-ada.json'), '--out', join(dir, 'o')], { encoding: 'utf8' });
  assert.equal(missing.status, 1);
  const usage = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(usage.status, 2);
  const bad = spawnSync(process.execPath, [script, join(dir, 'x.json')], { encoding: 'utf8' });
  assert.equal(bad.status, 2, 'tanpa --out harus usage error');
});

test('buildDesignPreview: direction tanpa deal -> THROW (bukan board kosong)', (t) => {
  const dir = tmp(t);
  assert.throws(() => buildDesignPreview({ slug: 'x' }, join(dir, 'o')), /tidak membawa deal/);
  assert.ok(!existsSync(join(dir, 'o', 'design-board.html')), 'tidak boleh ada board dari direction tanpa deal');
});
