/**
 * direction-wiring.test.mjs — tests for Fase 26 Bagian 1 (wiring pool
 * tambang data/direction-axes.json ke deriveDeal/deriveLayout).
 *
 * Aturan prioritas (docs/qa/direction-wiring.md): jalur lama yang sudah
 * punya nilai sourced MENANG; pool hanya dipakai di mana jalur lama punya
 * gap — tepat di titik jalur lama akan THROW. Tanpa pool, perilaku lama
 * dipertahankan persis (fail-closed).
 *
 * Node stdlib only (node:test, node:assert). Happy path memakai data
 * REFERENSI NYATA (index/brands/katalog/sejarah/benchmark); fixture
 * tipis memakai seleksi sintetik minimal yang didokumentasikan (todoist
 * + brandsData satu brand) — pola yang sama dengan reference-deal.test.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { principlesFor } from '../scripts/reference-learnings.mjs';
import {
  deriveDeal, deriveLayout,
  poolNumericValue, poolSpacingLadder, poolMatches, poolValueBrands,
} from '../scripts/reference-deal.mjs';
import {
  dealDirection, loadBenchmarkPalettes,
  computeAxisCoverage, evaluateDirectionCompleteness,
} from '../scripts/direction.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const readJson = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
const pool = readJson('data/direction-axes.json');
const index = readJson('data/reference-learnings/index.json');
const brands = readJson('data/reference-learnings/brands.json');
const catalogs = readJson('data/direction-catalogs.json');
const history = readJson('data/direction-history.json');
const benchmarks = loadBenchmarkPalettes(REPO);
const baseline = readJson('test/fixtures/kalimas-deal-baseline.json');
const kalimasBrief = readJson('runs/proof-input/brief-confirmed.json');

// Fixture tipis: referensi terpilih hanya todoist. Dua prinsip todoist
// ("pastel fill", "tactile detail") tidak membawa canvas / one-accent /
// foto-memimpin / kedalaman-dari-foto / hierarki bobot+warna — jadi semua
// sumbu itu gap jalur lama. Tanpa pool, derivasi atas fixture ini THROW
// (fail-closed lama); dengan pool, derivasi lengkap.
const THIN_SELECTED = [{ brand: 'todoist', source: 'design-md/todoist/DESIGN.md' }];
const THIN_PRINCIPLES = principlesFor(THIN_SELECTED);
// brandsData minimal: satu brand 'x' dengan SATU role kromatik (primary
// #ff385c = Rausch airbnb) agar hue aksen bisa diturunkan jalur lama —
// pool TIDAK membawa hue (sengaja: fixture membuktikan pool mengisi
// yang pool punya, bukan yang tidak dipunyainya). Tanpa pola layout,
// tipografi, atau komponen apa pun: grid + ritme + tipografi + hero +
// momen + canvas + one-accent semuanya gap jalur lama.
const MINIMAL_BRANDS = {
  brands: [{
    brand: 'x', source: 'design-md/x/DESIGN.md',
    palette: { roles: [{ name: 'primary', hex: '#ff385c' }] },
  }],
};

test('pool helpers: angka di-parse dari value + diverifikasi di statement', () => {
  const width = poolNumericValue(pool, 'grid', 'grd-max-1280', /(\d+)\s*px/);
  assert.equal(width.px, 1280, 'lebar pool harus 1280 (dari pool, bukan hafalan kode)');
  assert.equal(width.cite.brand, 'airbnb');
  assert.match(width.cite.principle, /1280px homepage/);
  assert.equal(poolNumericValue(pool, 'grid', 'grd-6-col', /(\d+)-column/).px, 6);
  assert.equal(poolNumericValue(pool, 'grid', 'grd-gutter-24', /(\d+)\s*px/).px, 24);
  assert.deepEqual(poolSpacingLadder(pool).map((r) => r.px), [120, 128, 160]);
  assert.deepEqual(
    poolSpacingLadder(pool).find((r) => r.px === 120).cites.map((c) => c.brand),
    ['bugatti', 'gitbook', 'replit', 'retool', 'suno'],
    'tangga 120 dari pool harus mengutip 5 brand yang sama dengan LY-S3',
  );
  // Nilai fallback-corpus (1 brand) tidak pernah dipakai sebagai bukti.
  assert.equal(poolNumericValue(pool, 'ritme', 'rit-s3-144', /(\d+)\s*px/), null, 'rit-s3-144 fallback-corpus harus ditolak');
  assert.deepEqual(poolMatches(pool, 'ritme', 'rit-s3-144', /144/), [], 'poolMatches harus menolak nilai bukan sourced');
  // Id tak ada / pool kosong / pool null -> null (fail-closed, bukan tebak).
  assert.equal(poolNumericValue(pool, 'grid', 'tidak-ada', /(\d+)\s*px/), null);
  assert.equal(poolNumericValue(null, 'grid', 'grd-max-1280', /(\d+)\s*px/), null);
  assert.equal(poolNumericValue({ axes: {} }, 'grid', 'grd-max-1280', /(\d+)\s*px/), null);
  assert.deepEqual(poolSpacingLadder(null), []);
  assert.deepEqual(poolValueBrands(null, 'tipografi', 'tip-substitute-inter'), []);
});

test('pool helpers: angka yang tidak terverifikasi di statement ditolak', () => {
  // Nilai pool yang value-nya diubah jadi 9999px (tidak ada statement
  // yang memverifikasi) harus ditolak — wiring tidak boleh memakai angka
  // yang tidak punya bukti statement.
  const doctored = JSON.parse(JSON.stringify(pool));
  doctored.axes.grid.values.find((v) => v.id === 'grd-max-1280').value = 'Max content ~9999px (homepage/marketing)';
  assert.equal(poolNumericValue(doctored, 'grid', 'grd-max-1280', /(\d+)\s*px/), null);
  // Anak tangga yang tidak lolos aturan LY-S3 (bukan kelipatan 8)
  // menggagalkan SELURUH tangga pool — tangga parsial lebih buruk
  // daripada tidak ada tangga.
  const doctoredLadder = JSON.parse(JSON.stringify(pool));
  doctoredLadder.axes.ritme.values.find((v) => v.id === 'rit-s3-160').value = 'Section spacing 161px (LY-S3)';
  assert.deepEqual(poolSpacingLadder(doctoredLadder), [], 'tangga dengan anak 161px (bukan kelipatan 8) harus ditolak utuh');
});

test('pool helpers: pencocokan prinsip pool (counts yang dipakai wiring)', () => {
  assert.equal(poolMatches(pool, 'densitas', 'den-one-accent-scarce', /one accent/i).length, 2, 'one-accent pool harus didukung 2 brand (apple + binance)');
  assert.deepEqual(poolValueBrands(pool, 'tipografi', 'tip-substitute-inter'), ['airbnb', 'apple']);
  assert.deepEqual(poolValueBrands(pool, 'tipografi', 'tip-substitute-manrope'), ['starbucks', 'cal']);
  assert.equal(poolMatches(pool, 'tipografi', 'tip-h1-modest', /weight \+ color at identical size|hierarchy.*weight/i).length, 1);
  assert.equal(poolMatches(pool, 'imagery', 'img-photo-carries-weight', /photography carry visual weight|product speaks/i).length, 2);
  assert.equal(poolMatches(pool, 'imagery', 'img-depth-from-photo', /depth from photography|shadow.*product imagery/i).length, 2);
  assert.equal(poolMatches(pool, 'komposisi', 'kom-alternating-bands', /alternat/i).length, 4);
  assert.equal(poolMatches(pool, 'komposisi', 'kom-color-block-rhythm', /cream hero|warm/i).length, 1);
});

test('deriveLayout tipis + pool: grid + tangga + ritme dari pool (provenance tercatat)', () => {
  const { layout, derivation } = deriveLayout({
    selected: THIN_SELECTED, principles: THIN_PRINCIPLES,
    brief: kalimasBrief, brandsData: null, directionAxes: pool,
  });
  // NILAI-nya kebetulan sama dengan Kalimas (sintesis deterministik dari
  // bukti yang sama isinya) — yang berbeda adalah PROVENANCE-nya.
  assert.deepEqual(layout.grid, baseline.deal.layout.grid, 'grid dari pool harus 1280/6/24 — sama dengan Kalimas');
  assert.deepEqual(layout.spacing.sectionGapsPx, baseline.deal.layout.spacing.sectionGapsPx, 'tangga dari pool harus siklus 120/128/160');
  assert.equal(layout.spacing.sectionPaddingPx, 160);
  assert.equal(layout.composition.rhythm, 'alternating-bands');
  const axes = derivation.map((d) => d.axis);
  assert.deepEqual(axes, ['layout-composition', 'layout-grid', 'layout-spacing', 'ly-fallback']);
  // Provenance pool TERCATAT di tiap sumbu yang diisinya — bukan sekadar
  // "dari pool" tanpa nama nilai/brand.
  const grid = derivation.find((d) => d.axis === 'layout-grid');
  assert.ok(grid.principles.some((p) => p.brand === 'airbnb' && /1280px homepage/.test(p.principle)), 'lebar harus mengutip statement pool airbnb');
  assert.ok(grid.principles.some((p) => p.brand === 'cal' && /24px between cards/.test(p.principle)), 'gutter harus mengutip statement pool cal');
  assert.ok(grid.notes.some((n) => n.includes('POOL direction-axes.json: lebar konten 1280px dari grd-max-1280')), 'notes grid harus menyebut id pool lebar');
  assert.ok(grid.notes.some((n) => n.includes('POOL direction-axes.json: kolom 6 dari grd-6-col')), 'notes grid harus menyebut id pool kolom');
  assert.ok(grid.notes.some((n) => n.includes('grd-gutter-24')), 'notes grid harus menyebut id pool gutter');
  const spacing = derivation.find((d) => d.axis === 'layout-spacing');
  assert.ok(spacing.principles.some((p) => p.brand === 'bugatti' && /section 120px/.test(p.principle)), 'tangga harus mengutip statement pool bugatti');
  assert.ok(spacing.notes.some((n) => n.includes('POOL direction-axes.json: tangga LY-S3 dari nilai pool rit-s3-120/128/160')), 'notes spacing harus menyebut id pool tangga');
  const fb = derivation.find((d) => d.axis === 'ly-fallback');
  assert.ok(fb, 'pemakaian pool harus dicatat di entri ly-fallback');
  assert.equal(fb.notes.filter((n) => n.includes('POOL direction-axes.json')).length, 5, 'harus ada 5 catatan POOL (ritme + lebar + kolom + gutter + tangga)');
  assert.ok(fb.notes.every((n) => n.includes('POOL')), 'entri fallback layout tipis ini isinya hanya POOL (tanpa LY-FALLBACK korpus)');
});

test('deriveDeal tipis + pool: rescue end-to-end, provenance pool di tiap sumbu', () => {
  const { deal, derivation } = deriveDeal({
    selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief,
    brandsData: MINIMAL_BRANDS, benchmarks, catalogPalettes: catalogs.palettes,
    directionAxes: pool,
  });
  // Deal-nya LENGKAP dan nilainya sama dengan Kalimas (hue dari #ff385c
  // jalur lama + sintesis deterministik) — bedanya hanya provenance.
  assert.deepEqual(
    Object.fromEntries(deal.palette.tokens.map((t) => [t.name, t.hex])),
    { ground: '#211812', band: '#33271F', canvas: '#E9E9E7', primary: '#962C3F', muted: '#6E6153', field: '#FFFFFF' },
    'palet rescue harus sama dengan Kalimas (sintesis sama dari bukti sama)',
  );
  assert.equal(deal.typePairing.display, 'Manrope');
  assert.equal(deal.hero.id, 'full-bleed-photo');
  assert.equal(deal.moment.id, 'lightbox-gallery');
  assert.deepEqual(deal.layout.grid, baseline.deal.layout.grid);
  assert.deepEqual(deal.layout.spacing.sectionGapsPx, baseline.deal.layout.spacing.sectionGapsPx);
  assert.deepEqual(derivation.map((d) => d.axis), ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment', 'anatomy', 'motion', 'density', 'layout-composition', 'layout-grid', 'layout-spacing', 'ly-fallback', 'ly-fallback']);
  const byAxis = Object.fromEntries(derivation.map((d) => [d.axis, d]));
  // Fase 27 Bagian 4: slot deal baru dari pool (terpilih=todoist, jadi
  // semua sub-pilihan diputus corpusSupport + urutan kandidat — nilainya
  // sama dengan Kalimas; yang berbeda hanya provenance-nya). Slot
  // dicatat di entri derivasinya sendiri (bukan di ly-fallback), jadi
  // hitungan 7 catatan POOL di bawah tetap.
  assert.deepEqual(deal.anatomy, { button: { radiusPx: 9999, radius: 'pill', padding: '12px 24px' }, card: { radiusPx: 12 }, input: { radiusPx: 8 }, shadow: 'one-tier', divider: 'hairline', source: 'reference-deal.mjs (pool direction-axes.json, sumbu anatomi — Fase 27)' });
  assert.deepEqual(deal.motion, { hover: 'color-only', scrollPacing: 'bands', marquee: 'none', durationMs: null, source: 'reference-deal.mjs (pool direction-axes.json, sumbu motion — Fase 27)' });
  assert.deepEqual(deal.density, { accent: 'one-accent-scarce', rhythm: 'tight-inside-generous-between', cardGapPx: '8-16', signalBudget: null, source: 'reference-deal.mjs (pool direction-axes.json, sumbu densitas — Fase 27)' });
  assert.ok(byAxis.anatomy.candidates.some((s) => s.subAxis === 'button-radius' && s.candidates.some((c) => c.id === 'ana-btn-primary-pill')), 'slot anatomi harus mencatat id nilai pool button-radius');
  assert.ok(byAxis.anatomy.candidates.some((s) => s.subAxis === 'card-radius' && s.winner === 'ana-card-r12'), 'slot anatomi harus mencatat pemenang card-radius dari pool');
  assert.ok(byAxis.motion.candidates.some((s) => s.subAxis === 'marquee' && s.candidates.some((c) => c.id === 'mot-marquee-trust-only' && c.excluded)), 'slot motion harus mencatat marquee pool yang diveto brief');
  assert.ok(byAxis.motion.notes.some((n) => n.includes('durationMs') || n.includes('durasi')), 'slot motion harus mendeklarasikan gap durasi');
  assert.ok(byAxis.density.notes.some((n) => n.includes('signalBudget') || n.includes('anggaran elemen signal')), 'slot densitas harus mendeklarasikan gap anggaran signal');
  // Tiap sumbu yang diisi pool mengutip STATEMENT pool (bukan klaim kosong).
  assert.ok(byAxis.canvas.principles.some((p) => p.brand === 'apple' && /alternating light\/dark/.test(p.principle)), 'canvas harus mengutip statement pool kom-alternating-bands');
  assert.ok(byAxis.palette.principles.some((p) => p.brand === 'apple' && /One accent, non-negotiable/.test(p.principle)), 'one-accent harus mengutip statement pool den-one-accent-scarce');
  assert.ok(byAxis.palette.principles.some((p) => p.brand === 'binance'), 'one-accent pool harus 2 brand (apple + binance)');
  assert.ok(byAxis.type.principles.some((p) => p.brand === 'starbucks' && /weight \+ color at identical size/.test(p.principle)), 'tipe harus mengutip statement pool tip-h1-modest');
  assert.ok(byAxis.type.notes.some((n) => n.includes('Inter disebut sebagai substitute oleh: airbnb, apple')), 'konsensus Inter harus dari brand pool tip-substitute-inter');
  assert.ok(byAxis.type.notes.some((n) => n.includes('Manrope disebut sebagai substitute oleh: starbucks, cal')), 'Manrope harus dari brand pool tip-substitute-manrope');
  assert.ok(byAxis.hero.principles.some((p) => p.brand === 'airbnb' && /photography carry visual weight/.test(p.principle)), 'hero harus mengutip statement pool img-photo-carries-weight');
  assert.ok(byAxis.moment.principles.some((p) => p.brand === 'airbnb' && /depth from photography/.test(p.principle)), 'momen harus mengutip statement pool img-depth-from-photo');
  // Entri ly-fallback: 2 (layout + deal). Yang deal membawa 1 catatan
  // LY-FALLBACK korpus (hue dari brandsData minimal) + 7 catatan POOL.
  const fallbacks = derivation.filter((d) => d.axis === 'ly-fallback');
  assert.equal(fallbacks.length, 2);
  const dealFb = fallbacks[1];
  assert.equal(dealFb.notes.filter((n) => n.includes('POOL direction-axes.json')).length, 7, 'entri fallback deal harus membawa 7 catatan POOL (canvas + one-accent + tipografi x3 + hero + momen)');
  assert.ok(dealFb.notes.some((n) => n.startsWith('hue aksen: LY-FALLBACK')), 'hue tetap jalur korpus (pool tidak membawa hue) — tercatat sebagai LY-FALLBACK, bukan POOL');
});

test('Kalimas byte-identik DENGAN pool dimuat (pool tidak pernah memicu di sumbu lama)', () => {
  // Jalur lama Kalimas menang di semua sumbu (terpilih + korpus) — pool
  // tidak boleh mengubah satu byte pun deal + derivation SUMBU LAMA.
  // Sejak Fase 27 baseline-nya bentuk v2 (13 sumbu: 10 lama + slot
  // anatomy/motion/density dari pool — lihat docs/qa/deal-shape-v2.md);
  // perbandingan sumbu lama vs fixture v1 ada di
  // test/direction-choice.test.mjs ('re-freeze').
  const out = dealDirection({
    input: kalimasBrief, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks, directionAxes: pool },
  });
  assert.deepEqual(out.deal, baseline.deal, 'deal Kalimas harus byte-identik dengan baseline v2 (Fase 27)');
  assert.deepEqual(out.referenceDerivedDeal?.derivation, baseline.derivation, 'derivation Kalimas harus byte-identik (tidak ada entri/note POOL baru di sumbu lama)');
  assert.ok(!(out.referenceDerivedDeal?.derivation ?? []).some((d) => d.axis === 'ly-fallback'), 'Kalimas tidak boleh membawa entri ly-fallback');
  // Sumbu LAMA tidak boleh menyebut POOL (pool tidak memicu di sana);
  // slot BARU justru HARUS menyebut pool (by design — nilainya dari pool).
  const OLD_AXES = ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment', 'layout-composition', 'layout-grid', 'layout-spacing'];
  const oldEntries = (out.referenceDerivedDeal?.derivation ?? []).filter((d) => OLD_AXES.includes(d.axis));
  assert.ok(!JSON.stringify(oldEntries).includes('POOL'), 'derivation sumbu lama Kalimas tidak boleh menyebut POOL');
  const slotEntries = (out.referenceDerivedDeal?.derivation ?? []).filter((d) => ['anatomy', 'motion', 'density'].includes(d.axis));
  assert.equal(slotEntries.length, 3, 'Kalimas harus membawa 3 entri slot baru');
  assert.ok(JSON.stringify(slotEntries).includes('POOL direction-axes.json'), 'entri slot baru harus mencatat provenance pool');
});

test('tanpa pool tetap fail-closed seperti sebelumnya', () => {
  // deriveLayout tipis tanpa pool (brandsData null) tetap THROW.
  assert.throws(
    () => deriveLayout({ selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief, brandsData: null }),
    /tidak ada|tidak bisa/i,
    'deriveLayout tipis tanpa pool harus THROW (tidak ada bukti layout)',
  );
  // deriveDeal tipis tanpa pool tetap THROW di canvas (perilaku lama —
  // sama seperti yang diuji di reference-deal.test.mjs).
  assert.throws(
    () => deriveDeal({ selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief, brandsData: MINIMAL_BRANDS, benchmarks, catalogPalettes: catalogs.palettes }),
    /canvas/i,
    'deriveDeal tipis tanpa pool harus THROW di canvas',
  );
  // Pool KOSONG (bukan null) juga fail-closed — bukan jalan pintas.
  assert.throws(
    () => deriveDeal({ selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief, brandsData: MINIMAL_BRANDS, benchmarks, catalogPalettes: catalogs.palettes, directionAxes: { axes: {} } }),
    /canvas/i,
    'deriveDeal tipis dengan pool kosong harus THROW di canvas',
  );
  assert.throws(
    () => deriveLayout({ selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief, brandsData: null, directionAxes: { axes: {} } }),
    /tidak ada|tidak bisa/i,
    'deriveLayout tipis dengan pool kosong harus THROW',
  );
});

test('pool tidak menutupi lubang yang tidak dipunyainya: hue tetap THROW', () => {
  // brandsData dengan primary AKROMATIK (#ffffff — tanpa hue): pool
  // mengisi canvas/one-accent/tipe/hero/momen, tapi hue tidak ada di
  // pool -> derivasi tetap THROW di hue (fail-closed, bukan karangan).
  const achromatic = {
    brands: [{
      brand: 'x', source: 'design-md/x/DESIGN.md',
      palette: { roles: [{ name: 'primary', hex: '#ffffff' }] },
    }],
  };
  assert.throws(
    () => deriveDeal({ selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief, brandsData: achromatic, benchmarks, catalogPalettes: catalogs.palettes, directionAxes: pool }),
    /kromatik|hue/i,
    'tanpa role kromatik, hue harus THROW walau pool dimuat (pool tidak membawa hue)',
  );
});

test('axisCoverage: sumbu yang diisi pool = fallback-corpus (ritme sourced LY-S3), gate lolos', () => {
  const { deal, derivation } = deriveDeal({
    selected: THIN_SELECTED, principles: THIN_PRINCIPLES, brief: kalimasBrief,
    brandsData: MINIMAL_BRANDS, benchmarks, catalogPalettes: catalogs.palettes,
    directionAxes: pool,
  });
  const direction = {
    referenceDerivedDeal: { version: 1, derivation },
    referenceLearnings: { selected: THIN_SELECTED },
    deal, pinnedBy: {},
  };
  direction.axisCoverage = computeAxisCoverage(direction);
  const cov = direction.axisCoverage;
  assert.equal(cov.komposisi.status, 'fallback-corpus', 'komposisi dari pool (bukan terpilih) harus fallback-corpus, bukan sourced');
  assert.equal(cov.grid.status, 'fallback-corpus');
  assert.equal(cov.tipografi.status, 'fallback-corpus');
  assert.equal(cov.imagery.status, 'fallback-corpus');
  assert.equal(cov.ritme.status, 'sourced', 'ritme tetap sourced lewat aturan berdiri LY-S3 (>= 2 brand per anak tangga)');
  // Fase 27 Bagian 4: slot baru dari pool — terpilih=todoist tidak
  // membawa satu pun brand pool slot, jadi ketiganya fallback-corpus
  // (bukti ada, dari korpus pool — bukan gap lagi, bukan sourced).
  // Skor naik 5 -> 8 DENGAN CATATAN (lihat docs/qa/deal-shape-v2.md):
  // aturan gate tidak berubah, yang berubah adalah buktinya (pool).
  assert.equal(cov.anatomi.status, 'fallback-corpus', 'anatomi dari pool (terpilih tidak membawa brand pool) harus fallback-corpus');
  assert.equal(cov.motion.status, 'fallback-corpus', 'motion dari pool harus fallback-corpus (hover/scroll dari lamborghini/cal/tesla/docker/oura — bukan terpilih)');
  assert.equal(cov.densitas.status, 'fallback-corpus', 'densitas dari pool harus fallback-corpus');
  const gate = evaluateDirectionCompleteness(direction, { requireRecorded: true });
  assert.equal(gate.score, 8, 'skor kelengkapan rescue harus 8/8 (5 inti + 3 non-inti dari pool; dulu 5/8 saat slot masih gap)');
  assert.deepEqual(gate.gaps, [], 'tidak boleh ada gap tersisa pada rescue dengan pool');
  assert.equal(gate.pass, true, 'gate kelengkapan harus lolos — pool mengisi bukti, bukan melonggarkan gate');
  assert.deepEqual(gate.failures, []);
});
