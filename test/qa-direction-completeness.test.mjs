/**
 * qa-direction-completeness.test.mjs — Fase 25 (Pekerja C): test gate kelengkapan direction.
 *
 * Yang diuji: scripts/qa-direction-completeness.mjs (CLI) +
 * computeAxisCoverage / evaluateDirectionCompleteness
 * (scripts/direction.mjs).
 *
 * Acuan klasifikasi Kalimas (mengikat): docs/qa/direction-schema.md +
 * test/fixtures/direction-kalimas-axis-coverage.json —
 * Fase 27: 7 sourced (komposisi, grid, ritme, tipografi, anatomi,
 * imagery, densitas) / 1 fallback-corpus (motion) / 0 gap /
 * 0 default-flagged. Anatomi + densitas sourced dari nilai pool
 * (airbnb terpilih membawa bukti); motion fallback-corpus (bukti hanya
 * dari korpus, durasi/easing tetap gap). Deal + derivation Kalimas beku
 * di test/fixtures/kalimas-deal-baseline.json (bentuk v2 Fase 27) —
 * emisi baru TIDAK BOLEH mengubahnya (byte-identik, diuji di sini).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dealDirection, computeAxisCoverage, evaluateDirectionCompleteness, loadBenchmarkPalettes } from '../scripts/direction.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const CHECKER = join(REPO, 'scripts', 'qa-direction-completeness.mjs');
const KALIMAS_BASELINE = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'kalimas-deal-baseline.json'), 'utf8'));
const KALIMAS_COVERAGE_GOLDEN = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'direction-kalimas-axis-coverage.json'), 'utf8'));
delete KALIMAS_COVERAGE_GOLDEN._meta;

const catalogs = JSON.parse(readFileSync(join(REPO, 'data', 'direction-catalogs.json'), 'utf8'));
const history = JSON.parse(readFileSync(join(REPO, 'data', 'direction-history.json'), 'utf8'));
const referenceIndex = JSON.parse(readFileSync(join(REPO, 'data', 'reference-learnings', 'index.json'), 'utf8'));
const referenceBrands = JSON.parse(readFileSync(join(REPO, 'data', 'reference-learnings', 'brands.json'), 'utf8'));
const benchmarks = loadBenchmarkPalettes(REPO);
// Pool tambang Fase 25/26 — CLI direction.mjs selalu memuatnya, jadi
// deriveOpts() di sini juga memuatnya: tanpa pool, emisi berbentuk v1
// (tanpa slot anatomi/motion/densitas) dan TIDAK cocok fixture v2.
const directionAxes = JSON.parse(readFileSync(join(REPO, 'data', 'direction-axes.json'), 'utf8'));
const deriveOpts = () => ({ referenceIndex, referenceContradictions: [], referenceBrands, benchmarkPalettes: benchmarks, directionAxes });
// Brief derive-ready (sama dengan DERIVE_BRIEF di test/direction.test.mjs).
const DERIVE_BRIEF = {
  business: { shortName: 'pangkas-kalimas', name: 'Pangkas Kalimas', kind: 'Barbershop', city: 'Surabaya' },
  direction: { colorNotes: 'Suka warna hangat (kayu, kulit, krem); hindari warna neon dan hijau terang.' },
  features: { galleryNeeded: true, sections: ['hero', 'harga', 'barber', 'galeri', 'cara-booking', 'faq', 'lokasi', 'booking', 'footer'] },
  content: { headlines: { 'Layanan & Harga': 'Harga di depan, tanpa kejutan.', Barber: 'Pilih barbermu, potonganmu konsisten.', Galeri: 'Di dalam Pangkas Kalimas.', 'Cara Booking': 'Tiga langkah, kursi beres.', 'Pertanyaan Umum': 'Yang sering ditanyakan.', 'Jam & Lokasi': 'Mampir kapan saja.', Booking: 'Booking kursi kamu.' } },
};

const AXES = ['komposisi', 'grid', 'ritme', 'tipografi', 'anatomi', 'imagery', 'motion', 'densitas'];

function clone(o) { return JSON.parse(JSON.stringify(o)); }

/** Direction Kalimas segar (dealDirection) — deal + derivation byte-identik baseline. */
function kalimasDirection() {
  // Brief ASLI Kalimas (examples/proof-barbershop/brief.json) — sumber
  // baseline. JANGAN pakai salinan inline: satu karakter saja (mis.
  // titik di akhir colorNotes) mengubah catatan derivasi dan memecah
  // byte-identik.
  const brief = JSON.parse(readFileSync(join(REPO, 'examples', 'proof-barbershop', 'brief.json'), 'utf8'));
  return dealDirection({ input: brief, catalogs, history, opts: deriveOpts() });
}

function makeWork(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-dir-completeness-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeDirection(dir, direction, name = 'direction.json') {
  const p = join(dir, name);
  writeFileSync(p, `${JSON.stringify(direction, null, 2)}\n`);
  return p;
}

function runChecker(directionPath, dir) {
  const reportPath = join(dir, 'report.json');
  const r = spawnSync(process.execPath, [CHECKER, directionPath, '--out', reportPath], { encoding: 'utf8' });
  const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : null;
  return { r, report };
}

// ------------------------------------------------------------------ Kalimas

test('Kalimas: deal + derivation byte-identik baseline v2; axisCoverage 7 sourced / 1 fallback-corpus / 0 gap (klasifikasi persis golden)', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  assert.deepEqual(d.deal, KALIMAS_BASELINE.deal, 'emisi Fase 27 TIDAK BOLEH mengubah deal Kalimas');
  assert.deepEqual(d.referenceDerivedDeal.derivation, KALIMAS_BASELINE.derivation, 'emisi Fase 27 TIDAK BOLEH mengubah derivation Kalimas');
  const coverage = d.axisCoverage;
  assert.deepEqual(Object.keys(coverage).sort(), [...AXES].sort(), 'kedelapan sumbu wajib ada');
  for (const axis of AXES) {
    assert.equal(coverage[axis].status, KALIMAS_COVERAGE_GOLDEN[axis].status,
      `sumbu ${axis}: emisi "${coverage[axis].status}" != golden "${KALIMAS_COVERAGE_GOLDEN[axis].status}"`);
  }
  const counts = {};
  for (const axis of AXES) counts[coverage[axis].status] = (counts[coverage[axis].status] ?? 0) + 1;
  assert.equal(counts.sourced, 7);
  assert.equal(counts.gap ?? 0, 0);
  assert.equal(counts['fallback-corpus'] ?? 0, 1);
  assert.equal(counts['default-flagged'] ?? 0, 0);
  // Ritme LY-S3 = sourced (bukan fallback-corpus), lintas-korpus dicatat.
  assert.ok(coverage.ritme.notes.some((n) => n.includes('LINTAS-KORPUS BY DESIGN')));
  assert.ok(coverage.ritme.value.includes('[120, 128, 160, 120, 128, 160, 120, 128]'));
  assert.equal(coverage.ritme.sources.length, 11, 'ritme: 11 prinsip tangga LY-S3 (5×120 + 3×128 + 3×160)');
  // Moment → imagery saja; motion fallback-corpus (bukti hanya dari
  // korpus; durasi/easing tetap gap di dalam nilai motion).
  assert.equal(coverage.imagery.status, 'sourced');
  assert.equal(coverage.motion.status, 'fallback-corpus');
  assert.ok(coverage.motion.value.includes('durationMs null (gap)'));
  // Checker CLI: PASS, skor 8.
  const p = writeDirection(dir, d);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 0, `checker Kalimas harus exit 0: ${r.stdout}\n${r.stderr}`);
  assert.equal(report.pass, true);
  assert.equal(report.score, 8);
  assert.deepEqual(report.gaps, []);
  assert.deepEqual(report.defaults, []);
  assert.equal(report.catalogOptIn, false);
  assert.deepEqual(report.failures, []);
});

test('emisi Kalimas memenuhi bentuk skema (struktur per entri, tanpa validator Pekerja A)', (t) => {
  const d = kalimasDirection();
  for (const axis of AXES) {
    const e = d.axisCoverage[axis];
    assert.deepEqual(Object.keys(e).sort(), ['notes', 'rule', 'sources', 'status', 'value'],
      `entri ${axis} harus persis {status, value, rule, sources, notes} (additionalProperties: false)`);
    assert.ok(Array.isArray(e.notes), `notes ${axis} harus array`);
    if (e.status === 'gap') {
      assert.equal(e.value, null, `gap ${axis}: value harus null`);
      assert.equal(e.rule, null, `gap ${axis}: rule harus null`);
      assert.deepEqual(e.sources, [], `gap ${axis}: sources harus []`);
      assert.ok(e.notes.some((n) => n.startsWith('reason: ')), `gap ${axis}: notes wajib memuat "reason: ..."`);
    } else {
      assert.equal(typeof e.value, 'string');
      assert.ok(e.value.length > 0, `value ${axis} tidak boleh kosong`);
      assert.equal(typeof e.rule, 'string');
      assert.ok(e.rule.length > 0, `rule ${axis} tidak boleh kosong`);
      assert.ok(e.sources.length > 0, `sources ${axis} tidak boleh kosong`);
      for (const s of e.sources) {
        assert.ok(s.brand.length > 0 && s.source.length > 0 && s.principle.length > 0, `source ${axis} harus {brand, source, principle} non-kosong`);
      }
    }
  }
});

// ------------------------------------------------------------------- FAIL

test('direction tipis (hanya canvas + type) → FAIL, menyebut sumbu inti yang kosong', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  // Tipis: derivation hanya canvas + type (entri nyata Kalimas) — grid,
  // ritme, imagery kosong.
  const thinDerivation = KALIMAS_BASELINE.derivation.filter((e) => ['canvas', 'type'].includes(e.axis));
  const thin = {
    version: 1, slug: 'thin', kind: 'place', pinnedBy: {},
    referenceLearnings: d.referenceLearnings,
    referenceDerivedDeal: { version: 1, derivation: thinDerivation },
    deal: d.deal,
  };
  thin.axisCoverage = computeAxisCoverage(thin);
  assert.equal(thin.axisCoverage.komposisi.status, 'sourced');
  assert.equal(thin.axisCoverage.tipografi.status, 'sourced');
  assert.equal(thin.axisCoverage.grid.status, 'gap');
  assert.equal(thin.axisCoverage.ritme.status, 'gap');
  assert.equal(thin.axisCoverage.imagery.status, 'gap');
  const p = writeDirection(dir, thin);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 1, `checker direction tipis harus exit 1: ${r.stdout}\n${r.stderr}`);
  assert.equal(report.pass, false);
  assert.match(report.failures.join('; '), /sumbu inti grid/);
  assert.match(report.failures.join('; '), /sumbu inti ritme/);
  assert.match(report.failures.join('; '), /sumbu inti imagery/);
  assert.deepEqual(report.gaps, ['grid', 'ritme', 'anatomi', 'imagery', 'motion', 'densitas']);
});

test('core gap (layout-grid dihapus) → FAIL, menyebut grid', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  d.referenceDerivedDeal.derivation = KALIMAS_BASELINE.derivation.filter((e) => e.axis !== 'layout-grid');
  d.axisCoverage = computeAxisCoverage(d);
  assert.equal(d.axisCoverage.grid.status, 'gap');
  assert.equal(d.axisCoverage.ritme.status, 'sourced', 'ritme tidak boleh ikut gagal');
  const p = writeDirection(dir, d);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 1);
  assert.equal(report.pass, false);
  assert.match(report.failures.join('; '), /sumbu inti grid/);
  assert.doesNotMatch(report.failures.join('; '), /sumbu inti ritme/);
});

test('core default-flagged (tipografi dari default ADES, tanpa katalog opt-in) → FAIL, menyebut tipografi', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  d.axisCoverage.tipografi = {
    status: 'default-flagged',
    value: 'Manrope (default ADES)',
    rule: 'Default ADES: Manrope (nilai generik, bukan dari referensi)',
    sources: [{ brand: 'ades', source: 'default:ades:manrope-fallback', principle: 'Default ADES: Manrope (nilai generik, bukan dari referensi)' }],
    notes: ['nilai dari default ADES eksplisit — bukan derivasi referensi'],
  };
  const p = writeDirection(dir, d);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 1);
  assert.equal(report.pass, false);
  assert.match(report.failures.join('; '), /sumbu inti tipografi/);
  assert.deepEqual(report.defaults, ['tipografi']);
});

test('non-core gap PASS dengan gap tercatat (sintetis: slot + entri anatomi/motion/densitas dihapus dari Kalimas)', (t) => {
  // Kalimas live (Fase 27, pool dimuat) tidak lagi punya gap non-inti —
  // skenario ini dibangun sintetis agar perilaku gate atas gap non-inti
  // tetap teruji: hapus entri derivasi + slot deal ketiga sumbu, lalu
  // hitung ulang coverage (status ditentukan derivasi, bukan slot).
  const d = kalimasDirection();
  d.referenceDerivedDeal.derivation = d.referenceDerivedDeal.derivation.filter(
    (e) => !['anatomy', 'motion', 'density'].includes(e.axis));
  delete d.deal.anatomy;
  delete d.deal.motion;
  delete d.deal.density;
  d.axisCoverage = computeAxisCoverage(d);
  const result = evaluateDirectionCompleteness(d);
  assert.equal(result.pass, true);
  assert.deepEqual(result.gaps, ['anatomi', 'motion', 'densitas']);
  for (const axis of ['anatomi', 'motion', 'densitas']) {
    assert.equal(d.axisCoverage[axis].status, 'gap');
    assert.ok(d.axisCoverage[axis].notes.some((n) => n.startsWith('reason: ')), `${axis} gap harus ber-reason`);
  }
});

test('axisCoverage hilang → FAIL', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  delete d.axisCoverage;
  const p = writeDirection(dir, d);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 1);
  assert.equal(report.pass, false);
  assert.match(report.failures.join('; '), /axisCoverage tidak ada/);
  // Laporan tetap menampilkan hasil hitungan dari derivation (berguna).
  assert.equal(report.score, 8, 'skor hitungan tetap dilaporkan walau record-nya gagal');
});

test('sumbu hilang dari axisCoverage → FAIL, menyebut sumbunya', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  delete d.axisCoverage.densitas;
  const p = writeDirection(dir, d);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 1);
  assert.equal(report.pass, false);
  assert.match(report.failures.join('; '), /densitas/);
});

test('axisCoverage basi (status tercatat != hitungan derivasi) → FAIL', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  // Grid tercatat fallback-corpus padahal derivasi menghitung sourced.
  d.axisCoverage.grid.status = 'fallback-corpus';
  const p = writeDirection(dir, d);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 1);
  assert.equal(report.pass, false);
  assert.match(report.failures.join('; '), /axisCoverage\.grid tercatat "fallback-corpus" tapi derivasi menghitung "sourced"/);
});

// ------------------------------------------------------------- katalog opt-in

test('katalog opt-in: sumbu inti default-flagged bersumber catalog:<id> PASS-dengan-laporan (bukan FAIL)', (t) => {
  const dir = makeWork(t);
  const c = dealDirection({
    input: DERIVE_BRIEF, catalogs, history,
    opts: { useCatalogDeal: true, seed: 7, ...deriveOpts() },
  });
  assert.equal(c.referenceDerivedDeal.catalogOptIn, true);
  assert.equal(c.axisCoverage.tipografi.status, 'default-flagged');
  assert.equal(c.axisCoverage.imagery.status, 'default-flagged');
  assert.ok(c.axisCoverage.tipografi.sources.every((s) => s.source.startsWith('catalog:')));
  assert.ok(c.axisCoverage.imagery.sources.every((s) => s.source.startsWith('catalog:')));
  assert.equal(c.axisCoverage.komposisi.status, 'sourced', 'komposisi tetap sourced dari layout turunan referensi');
  assert.equal(c.axisCoverage.grid.status, 'sourced');
  assert.equal(c.axisCoverage.ritme.status, 'sourced');
  const result = evaluateDirectionCompleteness(c);
  assert.equal(result.pass, true);
  assert.deepEqual(result.catalogExemptions, ['tipografi', 'imagery']);
  assert.deepEqual(result.defaults, ['tipografi', 'imagery']);
  const p = writeDirection(dir, c);
  const { r, report } = runChecker(p, dir);
  assert.equal(r.status, 0, `checker katalog opt-in harus exit 0: ${r.stdout}\n${r.stderr}`);
  assert.equal(report.pass, true);
  assert.equal(report.catalogOptIn, true);
  assert.deepEqual(report.catalogExemptions, ['tipografi', 'imagery']);
  assert.match(r.stdout, /katalog opt-in/);
});

// ------------------------------------------------------------------ CLI lain

test('checker: file bukan JSON → FAIL exit 1 (bukan crash tanpa pesan)', (t) => {
  const dir = makeWork(t);
  const p = join(dir, 'bukan-json.json');
  writeFileSync(p, '{ bukan json');
  const r = spawnSync(process.execPath, [CHECKER, p], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FAIL/);
  assert.match(r.stdout, /tidak bisa dibaca sebagai JSON/);
});

test('checker: tanpa argumen → usage exit 2', (t) => {
  const r = spawnSync(process.execPath, [CHECKER], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Usage/);
});
