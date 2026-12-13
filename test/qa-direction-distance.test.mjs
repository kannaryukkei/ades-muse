/**
 * qa-direction-distance.test.mjs — ADES Fase 27 (Pekerja 2): test check jarak direction.
 *
 * Yang diuji: scripts/qa-direction-distance.mjs (CLI + evaluateDirectionDistance
 * + compareDirectionDeals + dealIdentity).
 *
 * Latar: Kopi Kertajaya menurunkan deal IDENTIK dengan Kalimas di semua
 * sumbu bernilai dan tidak ada yang menangkapnya (historyTuple hanya
 * slug; gate kelengkapan hanya mengecek sumbu terisi). Check ini harus
 * menangkap kasus itu — jarak 0 vs baseline Kalimas = FAIL — dan
 * meloloskan Kalimas sendiri (deal pertama, tanpa pendahulu) serta
 * direction yang genuinely beda.
 *
 * Acuan nilai: test/fixtures/kalimas-deal-baseline.json (deal beku) +
 * runs/proof-coffee-gate/direction/proof-coffee-gate-direction.json
 * (direction Kopi yang DITOLAK di gate ronde 1 — bukti nyata).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MIN_DIFFERENT_AXES,
  compareDirectionDeals,
  dealIdentity,
  evaluateDirectionDistance,
} from '../scripts/qa-direction-distance.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const CHECKER = join(REPO, 'scripts', 'qa-direction-distance.mjs');
const KALIMAS_BASELINE = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'kalimas-deal-baseline.json'), 'utf8'));
const KOPI_DIRECTION = JSON.parse(readFileSync(join(REPO, 'runs', 'proof-coffee-gate', 'direction', 'proof-coffee-gate-direction.json'), 'utf8'));

function clone(o) { return JSON.parse(JSON.stringify(o)); }

function makeWork(t) {
  const dir = mkdtempSync(join(tmpdir(), 'qa-dir-distance-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function writeDirection(dir, direction, name = 'direction.json') {
  const p = join(dir, name);
  writeFileSync(p, `${JSON.stringify(direction, null, 2)}\n`);
  return p;
}

function runChecker(args, dir) {
  const reportPath = join(dir, 'report.json');
  const r = spawnSync(process.execPath, [CHECKER, ...args, '--out', reportPath], { encoding: 'utf8' });
  const report = existsSync(reportPath) ? JSON.parse(readFileSync(reportPath, 'utf8')) : null;
  return { r, report };
}

/** Deal Kalimas sebagai direction record (identitas "pangkas-kalimas"). */
function kalimasDirection() {
  return { version: 1, slug: 'pangkas-kalimas', kind: 'place', deal: clone(KALIMAS_BASELINE.deal) };
}

// ------------------------------------------------------------------ Kalimas

test('Kalimas-vs-Kalimas (nilai sama persis, tanpa skip identitas) FAIL jarak 0, tabel semua sama', () => {
  const result = evaluateDirectionDistance(kalimasDirection(), [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: false },
  ]);
  assert.equal(result.pass, false);
  assert.equal(result.status, 'fail');
  assert.equal(result.minDistance, 0);
  assert.equal(result.comparableAxes, 15, 'deal Kalimas v2: 6 palet + 2 tipe + hero + momen + grid + spacing + 3 slot (anatomi/motion/densitas)');
  assert.equal(result.predecessors.length, 1);
  assert.equal(result.predecessors[0].distance, 0);
  assert.ok(result.predecessors[0].axes.every((a) => a.status === 'same'),
    'semua sumbu yang bisa dibandingkan harus "same"');
  assert.match(result.failures.join('; '), /hanya 0 sumbu berbeda \(ambang 4\)/);
});

test('Kopi Kertajaya (bukti nyata yang ditolak) vs baseline Kalimas FAIL jarak 0', () => {
  // Direction Kopi yang sebenarnya dari runs/proof-coffee-gate — bukan
  // konstruksi inline. Inilah lubang yang ditutup check ini.
  const result = evaluateDirectionDistance(KOPI_DIRECTION, [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: true },
  ]);
  assert.equal(result.pass, false);
  assert.equal(result.status, 'fail');
  assert.equal(result.minDistance, 0, 'Kopi identik Kalimas di semua sumbu bernilai (siklus gap LY-S3 sama; jumlah section beda bukan keputusan desain)');
  assert.equal(result.predecessors[0].skippedAsSelf, false, 'Kopi bukan Kalimas — baseline TIDAK boleh dilewati');
  assert.equal(result.newIdentity, 'kopi-kertajaya');
});

test('Kalimas sendiri (deal pertama, baseline = dirinya) LOLOS sebagai NOT_APPLICABLE, bukan FAIL', () => {
  const result = evaluateDirectionDistance(kalimasDirection(), [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: true },
  ]);
  assert.equal(result.pass, true);
  assert.equal(result.status, 'not_applicable');
  assert.equal(result.minDistance, null);
  assert.equal(result.predecessors[0].skippedAsSelf, true);
  assert.deepEqual(result.failures, []);
});

test('tanpa pendahulu sama sekali LOLOS sebagai NOT_APPLICABLE', () => {
  const result = evaluateDirectionDistance(kalimasDirection(), []);
  assert.equal(result.pass, true);
  assert.equal(result.status, 'not_applicable');
  assert.match(result.note, /deal pertama/);
});

// ------------------------------------------------------------- direction beda

test('direction beda (ubah aksen + hero + display + text) PASS jarak tepat 4', () => {
  const d = kalimasDirection();
  d.slug = 'toko-baru';
  const toks = d.deal.palette.tokens;
  toks[3].hex = '#1E5B3A'; // primary: oxblood -> hijau gelap
  d.deal.palette.id = 'ref-derived:toko-baru';
  d.deal.hero = { id: 'editorial-asymmetric', name: 'editorial-asymmetric', source: 'test' };
  d.deal.typePairing = { id: 'x', display: 'Fraunces', text: 'Inter', source: 'test' };
  const result = evaluateDirectionDistance(d, [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: true },
  ]);
  assert.equal(result.pass, true);
  assert.equal(result.status, 'pass');
  assert.equal(result.minDistance, 4);
  const different = result.predecessors[0].axes.filter((a) => a.status === 'different').map((a) => a.axis);
  assert.deepEqual(different, ['palette.primary', 'type.display', 'type.text', 'hero']);
});

test('hanya aksen yang diubah (jarak 1) FAIL — ganti satu hex bukan direction baru', () => {
  const d = kalimasDirection();
  d.slug = 'toko-baru';
  d.deal.palette.tokens[3].hex = '#1E5B3A';
  d.deal.palette.id = 'ref-derived:toko-baru';
  const result = evaluateDirectionDistance(d, [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: true },
  ]);
  assert.equal(result.pass, false);
  assert.equal(result.minDistance, 1);
});

test('hanya slug/nama yang diubah (nilai sama) FAIL — check membandingkan nilai, bukan slug', () => {
  // Inilah jebakan historyTuple: beda slug, nilai sama persis.
  const d = kalimasDirection();
  d.slug = 'kopi-kertajaya';
  d.deal.palette.id = 'ref-derived:kopi-kertajaya';
  const result = evaluateDirectionDistance(d, [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: true },
  ]);
  assert.equal(result.pass, false);
  assert.equal(result.minDistance, 0);
});

test('lolos vs satu pendahulu tapi gagal vs pendahulu lain → FAIL (jarak minimum yang menentukan)', () => {
  const far = kalimasDirection();
  far.slug = 'jauh';
  far.deal.palette.tokens[3].hex = '#1E5B3A';
  far.deal.hero = { id: 'editorial-asymmetric', name: 'editorial-asymmetric', source: 'test' };
  far.deal.typePairing = { id: 'x', display: 'Fraunces', text: 'Inter', source: 'test' };
  far.deal.palette.id = 'ref-derived:jauh';
  // Pendahulu kedua = deal yang sama dengan direction baru (ronde
  // sebelumnya yang ditolak lalu dihasilkan ulang tanpa perubahan).
  const prevRound = { version: 1, slug: 'jauh', kind: 'place', deal: clone(far.deal) };
  const result = evaluateDirectionDistance(far, [
    { label: 'kalimas-baseline', record: KALIMAS_BASELINE, skipIfSameIdentity: true },
    { label: 'previous:round-1', record: prevRound, skipIfSameIdentity: false },
  ]);
  assert.equal(result.pass, false);
  assert.equal(result.minDistance, 0);
  assert.equal(result.predecessors[0].distance, 4, 'vs Kalimas lolos');
  assert.equal(result.predecessors[1].distance, 0, 'vs ronde sebelumnya gagal — ronde baru tidak boleh mengulang deal yang ditolak');
  assert.match(result.failures.join('; '), /previous:round-1/);
});

// ------------------------------------------------------- slot opsional (Fase 27)

test('slot anatomi/motion/densitas hilang di satu sisi → "not_comparable", bukan sama/bukan beda', () => {
  const d = kalimasDirection();
  d.slug = 'toko-baru';
  d.deal.palette.id = 'ref-derived:toko-baru';
  // Hapus slot anatomy + density dari direction baru saja (baseline v2
  // membawanya) — satu sisi → not_comparable, bukan sama/bukan beda.
  // Motion dibiarkan sama di kedua sisi. Kunci slot deal adalah
  // anatomy/density (Inggris), bukan anatomi/densitas.
  delete d.deal.anatomy;
  delete d.deal.density;
  const { axes, distance, comparable } = compareDirectionDeals(d.deal, KALIMAS_BASELINE.deal);
  const byAxis = Object.fromEntries(axes.map((a) => [a.axis, a]));
  assert.equal(byAxis.anatomi.status, 'not_comparable');
  assert.equal(byAxis.densitas.status, 'not_comparable');
  assert.equal(byAxis.motion.status, 'same');
  assert.equal(distance, 0, 'slot satu sisi tidak menambah jarak');
  assert.equal(comparable, 13, 'penyebut 12 sumbu inti + motion');
});

test('slot opsional ada di kedua sisi dan berbeda → dihitung sebagai sumbu berbeda', () => {
  const a = kalimasDirection();
  a.deal.anatomy = { cards: 'rounded-16', nav: 'top-bar' };
  const b = kalimasDirection();
  b.deal.anatomy = { cards: 'sharp-0', nav: 'side-rail' };
  const { axes, distance, comparable } = compareDirectionDeals(a.deal, b.deal);
  assert.equal(axes.find((x) => x.axis === 'anatomi').status, 'different');
  assert.equal(distance, 1);
  assert.equal(comparable, 15);
});

test('slot opsional ada di kedua sisi dan sama → dihitung sebagai sumbu sama', () => {
  const a = kalimasDirection();
  a.deal.motion = { reveal: 'fade-once' };
  const b = kalimasDirection();
  b.deal.motion = { reveal: 'fade-once' };
  const { distance, comparable } = compareDirectionDeals(a.deal, b.deal);
  assert.equal(distance, 0);
  assert.equal(comparable, 15);
});

// ------------------------------------------------------------------ identitas

test('dealIdentity: sufiks ref-derived > slug > palette.id', () => {
  assert.equal(dealIdentity(KALIMAS_BASELINE), 'pangkas-kalimas');
  assert.equal(dealIdentity(KOPI_DIRECTION), 'kopi-kertajaya');
  assert.equal(dealIdentity({ slug: 'toko-x', deal: { palette: { id: 'pinned:toko-x', tokens: [] } } }), 'toko-x');
  assert.equal(dealIdentity({ deal: { palette: { id: 'ades-v9', tokens: [] } } }), 'ades-v9');
  assert.equal(dealIdentity({}), null);
  assert.equal(dealIdentity(null), null);
});

test('perbandingan palet memakai posisi peran, bukan nama token (katalog ink/slate/… tetap terbaca)', () => {
  // Palet pilot: nama katalog, urutan peran sama dengan Kalimas.
  const pilot = {
    version: 1, slug: 'ades-landing-page', kind: 'service',
    deal: {
      palette: {
        id: 'pinned:ades-landing-page',
        tokens: [
          { name: 'ink', hex: '#1F2420' }, { name: 'slate', hex: '#2A332D' },
          { name: 'paper', hex: '#F5F5F5' }, { name: 'orange', hex: '#7FB069' },
          { name: 'steel', hex: '#5A655E' }, { name: 'white', hex: '#FFFFFF' },
        ],
      },
      typePairing: { id: 'x', display: 'Manrope', text: 'Manrope' },
      hero: { id: 'full-bleed-photo' }, moment: { id: 'lightbox-gallery' },
      layout: { grid: { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 }, spacing: { sectionPaddingPx: 160, sectionGapsPx: [120, 128, 160, 120, 128, 160, 120, 128, 160, 120, 128, 160] } },
    },
  };
  const { axes, distance, comparable } = compareDirectionDeals(pilot.deal, KALIMAS_BASELINE.deal);
  // 5 hex palet beda (field #FFFFFF sama); tipe/hero/momen/grid/spacing sama.
  assert.equal(distance, 5);
  assert.equal(comparable, 12);
  const ground = axes.find((a) => a.axis === 'palette.ground');
  assert.equal(ground.status, 'different');
  assert.match(ground.label, /baru: ink; dulu: ground/);
  assert.equal(axes.find((a) => a.axis === 'palette.field').status, 'same');
  assert.equal(axes.find((a) => a.axis === 'layout.spacing').status, 'same', 'siklus gap sama walau jumlah section beda');
});

// ------------------------------------------------------------------------ CLI

test('CLI: Kopi vs baseline default FAIL exit 1, laporan JSON memuat tabel per sumbu', (t) => {
  const dir = makeWork(t);
  const kopi = join(REPO, 'runs', 'proof-coffee-gate', 'direction', 'proof-coffee-gate-direction.json');
  const { r, report } = runChecker([kopi], dir);
  assert.equal(r.status, 1, `checker Kopi harus exit 1: ${r.stdout}\n${r.stderr}`);
  assert.equal(report.pass, false);
  assert.equal(report.status, 'fail');
  assert.equal(report.minDistance, 0);
  assert.equal(report.threshold, MIN_DIFFERENT_AXES);
  assert.match(r.stdout, /DIRECTION-DISTANCE FAIL/);
  // 12 sumbu inti (semua sama) + 3 slot not_comparable (file Kopi ronde-1
  // bentuk v1 tanpa slot, baseline v2 membawa ketiganya).
  assert.equal(report.predecessors[0].axes.length, 15);
});

test('CLI: Kalimas tanpa pendahulu (--no-baseline) NOT_APPLICABLE exit 0', (t) => {
  const dir = makeWork(t);
  const p = writeDirection(dir, kalimasDirection());
  const r = spawnSync(process.execPath, [CHECKER, p, '--no-baseline'], { encoding: 'utf8' });
  assert.equal(r.status, 0, `harus exit 0: ${r.stdout}\n${r.stderr}`);
  assert.match(r.stdout, /NOT_APPLICABLE/);
});

test('CLI: --previous ronde sebelumnya yang identik → FAIL walau vs baseline lolos', (t) => {
  const dir = makeWork(t);
  const d = kalimasDirection();
  d.slug = 'toko-baru';
  d.deal.palette.tokens[3].hex = '#1E5B3A';
  d.deal.hero = { id: 'editorial-asymmetric', name: 'editorial-asymmetric', source: 'test' };
  d.deal.typePairing = { id: 'x', display: 'Fraunces', text: 'Inter', source: 'test' };
  d.deal.palette.id = 'ref-derived:toko-baru';
  const p = writeDirection(dir, d, 'baru.json');
  const prev = writeDirection(dir, { version: 1, slug: 'toko-baru', kind: 'place', deal: clone(d.deal) }, 'ronde-1.json');
  const { r, report } = runChecker([p, '--previous', prev], dir);
  assert.equal(r.status, 1, `harus exit 1: ${r.stdout}\n${r.stderr}`);
  assert.equal(report.pass, false);
  assert.equal(report.minDistance, 0);
  assert.equal(report.predecessors[0].distance, 4, 'vs baseline lolos');
  assert.equal(report.predecessors[1].distance, 0, 'vs ronde 1 gagal');
});

test('CLI: file bukan JSON → FAIL exit 1 (bukan crash tanpa pesan)', (t) => {
  const dir = makeWork(t);
  const p = join(dir, 'bukan-json.json');
  writeFileSync(p, '{ bukan json');
  const r = spawnSync(process.execPath, [CHECKER, p, '--no-baseline'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /FAIL/);
  assert.match(r.stdout, /tidak bisa dibaca sebagai JSON/);
});

test('CLI: baseline hilang → FAIL fail-closed (bukan lolos diam-diam)', (t) => {
  const dir = makeWork(t);
  const p = writeDirection(dir, kalimasDirection());
  const r = spawnSync(process.execPath, [CHECKER, p, '--baseline', join(dir, 'tidak-ada.json')], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /baseline tidak ditemukan/);
});

test('CLI: tanpa argumen → usage exit 2', () => {
  const r = spawnSync(process.execPath, [CHECKER], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Usage/);
});

test('CLI: --threshold 0 meloloskan apa pun (ambang tercatat di laporan)', (t) => {
  const dir = makeWork(t);
  const kopi = join(REPO, 'runs', 'proof-coffee-gate', 'direction', 'proof-coffee-gate-direction.json');
  const { r, report } = runChecker([kopi, '--threshold', '0'], dir);
  assert.equal(r.status, 0);
  assert.equal(report.threshold, 0);
  assert.equal(report.minDistance, 0);
});
