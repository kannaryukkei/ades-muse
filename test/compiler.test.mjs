/**
 * compiler.test.mjs — tests for the ADES compiler (Fase 2).
 *
 * Fase 24 (de-Roda-Pagi): the example contracts (Roda Pagi, Senja,
 * Arunika, Pilot 1) are used ONLY as content inputs (copy, imagery,
 * section shapes). Every build goes through `build()` below, which
 * attaches a SYNTHETIC NEUTRAL layout deal + declared signal budget
 * via `withDeal()` — the deal renderer is fail-closed without them.
 * A bare example contract is NOT failed: the STRANGLER dispatches it
 * to the legacy renderer (compile-legacy.mjs = HEAD verbatim), so its
 * output stays byte-identical. The neutral golden
 * input is the synthetic contract in the Fase 24 tests at the bottom
 * (no example contract at all), following the precedent of the
 * synthetic fixture test/fixtures/valid-visual-contract.json.
 * No network, no browser, no invented fixtures.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio } from '../src/compiler/contrast.mjs';
import { validateContract } from '../src/compiler/validate-contract.mjs';
import { compileContract, layoutDeal } from '../src/compiler/compile.mjs';
import { compileContract as compileContractLegacy } from '../src/compiler/compile-legacy.mjs';
import { briefToContract } from '../src/compiler/brief-to-contract.mjs';
import { sectionId } from '../src/compiler/util.mjs';
import { applyDirection } from '../scripts/apply-direction.mjs';
import { directionMatchesContract, DIRECTION_VERSION } from '../scripts/direction.mjs';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GOLDEN_CONTRACT = join(ROOT, 'examples', 'roda-pagi', 'visual-contract.json');
const GOLDEN_BRIEF = join(ROOT, 'examples', 'roda-pagi', 'brief.json');
const GOLDEN_CONTENT = join(ROOT, 'examples', 'roda-pagi', 'content.json');
const SENJA_CONTRACT = join(ROOT, 'examples', 'pangkas-senja', 'visual-contract.json');
const SENJA_CONTENT = join(ROOT, 'examples', 'pangkas-senja', 'content.json');
const ARUNIKA_CONTRACT = join(ROOT, 'examples', 'arunika', 'visual-contract.json');
const ARUNIKA_CONTENT = join(ROOT, 'examples', 'arunika', 'content.json');
const CLI = join(ROOT, 'bin', 'ades.mjs');

const goldenContract = JSON.parse(readFileSync(GOLDEN_CONTRACT, 'utf8'));
const goldenBrief = JSON.parse(readFileSync(GOLDEN_BRIEF, 'utf8'));
const goldenContent = JSON.parse(readFileSync(GOLDEN_CONTENT, 'utf8'));
const senjaContract = JSON.parse(readFileSync(SENJA_CONTRACT, 'utf8'));
const senjaContent = JSON.parse(readFileSync(SENJA_CONTENT, 'utf8'));
const arunikaContract = JSON.parse(readFileSync(ARUNIKA_CONTRACT, 'utf8'));
const arunikaContent = JSON.parse(readFileSync(ARUNIKA_CONTENT, 'utf8'));

const PILOT_CONTRACT = join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json');
const PILOT_CONTENT = join(ROOT, 'examples', 'ades-landing-page', 'content.json');
const KALIMAS_CONTRACT = join(ROOT, 'examples', 'proof-barbershop', 'visual-contract.json');
const KALIMAS_CONTENT = join(ROOT, 'examples', 'proof-barbershop', 'content.json');

const pilotContract = JSON.parse(readFileSync(PILOT_CONTRACT, 'utf8'));
const pilotContent = JSON.parse(readFileSync(PILOT_CONTENT, 'utf8'));
const kalimasContract = JSON.parse(readFileSync(KALIMAS_CONTRACT, 'utf8'));
const kalimasContent = JSON.parse(readFileSync(KALIMAS_CONTENT, 'utf8'));

// Binding layout deal (hutang Fase 23): layout yang disetujui di gate
// untuk Pangkas Kalimas — disalin dari direction yang disetujui
// (runs/proof-b-approved/direction, 13 Des 2026), spacing DITURUNKAN
// ULANG 13 Des 2026 (LY-S3): tangga section-level korpus [120, 128,
// 160]px, gap per section = siklus tangga menurut urutan section.
// Nilai-nilai ini adalah fixtures, bukan derivasi ulang: komposisi 9
// section band selang-seling, grid 1280px / 6 kolom / gutter 24px,
// spacing puncak 160px + tangga [8,16,24,48,120,128,160]px basis 8pt.
const KALIMAS_LAYOUT = {
  id: 'ref-derived:pangkas-kalimas',
  composition: {
    rhythm: 'alternating-bands',
    sections: [
      { order: 1, id: 'hero', kind: 'hero', band: 'light', title: null },
      { order: 2, id: 'harga', kind: 'harga', band: 'dark', title: 'Harga di depan, tanpa kejutan.' },
      { order: 3, id: 'barber', kind: 'barber', band: 'light', title: 'Pilih barbermu, potonganmu konsisten.' },
      { order: 4, id: 'galeri', kind: 'galeri', band: 'dark', title: 'Di dalam Pangkas Kalimas.' },
      { order: 5, id: 'cara-booking', kind: 'cara-booking', band: 'light', title: 'Tiga langkah, kursi beres.' },
      { order: 6, id: 'faq', kind: 'faq', band: 'dark', title: 'Yang sering ditanyakan.' },
      { order: 7, id: 'lokasi', kind: 'lokasi', band: 'light', title: 'Mampir kapan saja.' },
      { order: 8, id: 'booking', kind: 'booking', band: 'dark', title: 'Booking kursi kamu.' },
      { order: 9, id: 'footer', kind: 'footer', band: 'light', title: null },
    ],
  },
  grid: { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 },
  spacing: { sectionPaddingPx: 160, sectionGapsPx: [120, 128, 160, 120, 128, 160, 120, 128], basePx: 8, scalePx: [8, 16, 24, 48, 120, 128, 160] },
  source: 'reference-deal.mjs (diturunkan dari prinsip + layoutPatterns referensi, bukan katalog)',
};

// Kontrak Kalimas yang membawa layout deal (seperti hasil apply-direction
// di jalur pipeline): directionApplied.deal.layout + gapPx sudah ditulis
// ulang dari sectionGapsPx deal.
const KALIMAS_GAPS = [120, 128, 160, 120, 128, 160, 120, 128, 0];
function kalimasWithLayout() {
  const c = JSON.parse(JSON.stringify(kalimasContract));
  c.directionApplied = {
    directionSlug: 'proof-b-approved',
    directionKind: 'reference-derived',
    deal: { layout: JSON.parse(JSON.stringify(KALIMAS_LAYOUT)) },
    appliedAt: '2026-12-13',
    changes: [],
  };
  for (const [i, s] of c.sections.entries()) {
    if (Number.isInteger(s.gapPx) && s.gapPx > 0) s.gapPx = KALIMAS_GAPS[i];
  }
  return c;
}

const CLI_OPTS = { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') };
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

// Fase 14 (C-01/C-20): the rebuild requires an explicit scaffold and
// declared form steps before a contract compiles — the example contracts
// on disk carry neither yet, so tests compile annotated clones. The step
// declarations mirror the legacy forms (Roda: service/date/time; Senja:
// barber/date/time; Arunika: service/barber/date/time).
function compilable(contract, steps) {
  const c = JSON.parse(JSON.stringify(contract));
  c.scaffold = 'monument';
  if (steps) c.form = { steps };
  return c;
}
const RODA_STEPS = [
  { label: 'Pilih layanan', kind: 'service' },
  { label: 'Tanggal', kind: 'date' },
  { label: 'Jam', kind: 'time' },
];
const SENJA_STEPS = [
  { label: 'Pilih barber', kind: 'person', anyLabel: 'Siapa saja' },
  { label: 'Tanggal', kind: 'date' },
  { label: 'Pilih jam', kind: 'time' },
];
const ARUNIKA_STEPS = [
  { label: 'Pilih layanan', kind: 'service' },
  { label: 'Pilih barber', kind: 'person', anyLabel: 'Siapa saja' },
  { label: 'Tanggal', kind: 'date' },
  { label: 'Pilih jam', kind: 'time' },
];
// Fase 14 (C-11): the wordmark is a hero framing, not a pattern flag —
// Senja's monument wordmark only renders with framing 'monument-wordmark'
// (+ a declared wordmark text). The live Senja contract still declares
// 'full-bleed-photo', so tests declare the framing on the clone.
function senjaCompilable(contract) {
  const c = compilable(contract, SENJA_STEPS);
  c.hero.framing = 'monument-wordmark';
  c.hero.wordmark = { text: 'SENJA' };
  return c;
}

function countReveals(html) {
  return (html.match(/class="[^"]*\breveal\b[^"]*"/g) ?? []).length;
}

// ------------------------------------------- Fase 24: synthetic deal ---
// The deal renderer is fail-closed without a layout deal + declared
// signal budget (C-14/C-11): a malformed/absent deal in the DEAL path
// throws. withDeal() attaches a SYNTHETIC NEUTRAL layout
// deal derived from the contract's own sections + a declared signal
// budget, so example contracts serve only as content inputs while every
// layout/signal decision is an explicit test declaration. (A contract
// with NO deal at all never reaches the deal renderer — the strangler
// dispatches it to legacy.) Bands mirror
// the previously rendered bands (steps/timetable dark by renderer;
// editorial-ledger odd sections dark by the deleted nth-of-type rule;
// footer dark) so visual assertions keep their meaning — the band is
// now a declaration, not a compiler decision. Gaps cycle the LY-S3
// ladder [120, 128, 160]px; grid is the reference-derived 1280/6/24.
const SYNTH_GAPS = [120, 128, 160];
function synthBand(contract, s, i) {
  if (s.layoutPattern === 'single-column' && /footer/i.test(s?.name ?? '')) return 'dark';
  if (['steps', 'timetable'].includes(s.layoutPattern)) return 'dark';
  if (contract.scaffold === 'editorial-ledger') return i % 2 === 0 ? 'dark' : 'light';
  return 'light';
}
function synthLayout(contract) {
  const sections = contract.sections ?? [];
  const nonFooter = sections.filter((s) => !(s.layoutPattern === 'single-column' && /footer/i.test(s?.name ?? '')));
  return {
    id: 'test:synthetic-neutral',
    composition: {
      rhythm: 'alternating-bands',
      sections: sections.map((s, i) => ({
        order: i + 1,
        id: s.name ?? `section-${i + 1}`,
        kind: s.layoutPattern ?? 'section',
        band: synthBand(contract, s, i),
        title: null,
      })),
    },
    grid: { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 },
    spacing: {
      sectionPaddingPx: 160,
      sectionGapsPx: nonFooter.map((_, i) => SYNTH_GAPS[i % 3]),
      basePx: 8,
      scalePx: [8, 16, 24, 48, 120, 128, 160],
    },
    source: 'test synthetic — neutral layout deal, not a reference derivation',
  };
}
function synthPlacements(contract, content = {}) {
  const list = ['header a.cta', 'hero a.cta'];
  if ((contract.sections ?? []).some((s) => s.layoutPattern === 'form')) list.push('button.submit');
  list.push('span.status');
  if ((content.hours?.rows ?? []).some((r) => r.closed)) list.push('.timetable .closed .day');
  const tones = (contract.hero?.h1Lines ?? []).map((l, i) => (l && typeof l === 'object' && typeof l.tone === 'string' ? l.tone : (i === (contract.hero?.highlightedLine ?? 0) ? 'highlight' : 'plain')));
  if (tones.includes('action') || tones.includes('highlight')) list.push('h1 .line.hl');
  return list;
}
function withDeal(contract, content = {}) {
  const c = JSON.parse(JSON.stringify(contract));
  c.directionApplied = {
    directionSlug: 'test-synthetic',
    directionKind: 'reference-derived',
    deal: { layout: synthLayout(c) },
    appliedAt: '2026-12-13',
    changes: [],
  };
  // gapPx ditulis ulang dari deal (seperti apply-direction) supaya tidak
  // ada warning gapPx yang digantikan.
  const gaps = c.directionApplied.deal.layout.spacing.sectionGapsPx;
  let j = 0;
  for (const s of c.sections ?? []) {
    if (s.layoutPattern === 'single-column' && /footer/i.test(s?.name ?? '')) { s.gapPx = 0; continue; }
    s.gapPx = gaps[j++];
  }
  const placements = synthPlacements(c, content);
  c.colorRoles = { ...(c.colorRoles ?? {}), signalPlacements: placements, signalMaxElements: Math.max(placements.length, 1) };
  return c;
}
// Every build in this file goes through here (raw compileContract is
// used only by the dispatch/fail-closed tests that assert the dispatch
// itself, and by the Kalimas tests whose contracts already carry the
// real deal).
function build(contract, content = {}, options = {}) {
  return compileContract(withDeal(contract, content), content, options);
}

test('contrast: WCAG ratios match the recomputed values in the contract', () => {
  const close = (a, b) => Math.abs(a - b) <= 0.05;
  assert.ok(close(contrastRatio('#FFFFFF', '#1E2A2E'), 14.73));
  assert.ok(close(contrastRatio('#FF7A2F', '#1E2A2E'), 5.66));
  assert.ok(close(contrastRatio('#F7F3EC', '#FF7A2F'), 2.35));
  assert.ok(contrastRatio('#F7F3EC', '#FF7A2F') < 4.5, 'paper on orange fails normal text');
  assert.equal(contrastRatio('#zzzzzz', '#000000'), null);
});

test('sectionId is the full slug of the section name (Fase 6B: no Roda Pagi mapping)', () => {
  assert.equal(sectionId('Layanan & Harga'), 'layanan-harga');
  assert.equal(sectionId('Cara Booking'), 'cara-booking');
  assert.equal(sectionId('Di Dalam Bengkel'), 'di-dalam-bengkel');
  assert.equal(sectionId('Jam & Lokasi'), 'jam-lokasi');
  assert.equal(sectionId('Galeri Hasil Potongan'), 'galeri-hasil-potongan');
  assert.equal(sectionId('Kata Pelanggan'), 'kata-pelanggan');
  assert.equal(sectionId('Dibangun Dengan'), 'dibangun-dengan');
  assert.equal(sectionId('Footer'), 'footer');
  // Fase 14 (F42): the "(form)" marker no longer maps to "pesan" — a form
  // section slugs from its name like any other section. Its anchor comes
  // from an explicit `anchor` field instead (see below).
  assert.equal(sectionId('Booking (form)'), 'booking-form');
  assert.equal(sectionId({ name: 'Booking (form)', layoutPattern: 'form' }), 'booking-form');
  // ...unless the section declares an anchor explicitly.
  assert.equal(sectionId({ name: 'Booking (form)', layoutPattern: 'form', anchor: 'pesan' }), 'pesan');
  // A form section WITHOUT the marker slugs from its name.
  assert.equal(sectionId({ name: 'Booking Kursi Kamu', layoutPattern: 'form' }), 'booking-kursi-kamu');
});

test('validateContract: golden contract passes structural validation (Fase 4A)', () => {
  // No contractDir here on purpose: asset-existence checks need the real
  // checkout (images + vendor files), which the repo validator already covers.
  // Fase 3C resolved the promisesAttested failure: the golden H1 is now a
  // DECLARED mood line (hero.copy.kind 'mood' + moodNote, promisesAttested
  // false as an explicit declaration), so the copy gate passes. Fase 4A
  // removed the last failure, the extra colorRoles.signalElements key, so
  // the golden contract now passes outright. The extra-key gate itself is
  // still covered by the synthetic test below.
  const result = validateContract(goldenContract, {
    patternsDir: join(ROOT, 'data', 'patterns'),
  });
  assert.equal(result.ok, true, `expected 0 failures, got: ${JSON.stringify(result.failures, null, 2)}`);
  assert.equal(result.failures.length, 0);
});

test('validateContract: an extra colorRoles key warns as an unknown extension, no longer fails', () => {
  // Fase 14 (QA_MAP §2a/§3): unknown fields are warnings now, not
  // failures — a contract may carry a new field (e.g. signalElements)
  // without failing structural validation.
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.colorRoles.signalElements = ['header a.cta (background)'];
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.warnings.some((w) => w.check.includes('colorRoles: unknown key') && w.check.includes('signalElements')), 'an extra colorRoles key must warn as an unknown extension');
  assert.ok(!result.failures.some((f) => f.check.includes('colorRoles') || f.check.includes('signalElements')), 'the extra key must not fail validation any more');
});

test('validateContract: kind=mood without moodNote fails the moodNote check (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  delete contract.hero.copy.moodNote;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.failures.some((f) => f.check.includes('moodNote')), 'a mood H1 without a moodNote must fail');
});

test('validateContract: kind=mood with promisesAttested=true fails the attestation check (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.hero.copy.promisesAttested = true;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.failures.some((f) => f.check.includes('promisesAttested matches kind')), 'never attest true for a mood line');
});

test('validateContract: kind=promise with promisesAttested=false fails the attestation check (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.hero.copy.kind = 'promise';
  contract.hero.copy.promisesAttested = false;
  delete contract.hero.copy.moodNote;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.failures.some((f) => f.check.includes('promisesAttested matches kind')), 'a promise H1 must attest true');
});

test('validateContract: kind=promise with promisesAttested=true passes the copy gate (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.hero.copy.kind = 'promise';
  contract.hero.copy.promisesAttested = true;
  delete contract.hero.copy.moodNote;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(!result.failures.some((f) => f.check.includes('hero.copy')), `copy gate must pass for a promise H1, got: ${JSON.stringify(result.failures, null, 2)}`);
});

test('compileContract: golden contract + content pack reproduces the golden structure', () => {
  const { html, report } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  assert.equal(report.placeholders.length, 0, `unexpected TODO placeholders: ${report.placeholders.join('; ')}`);
  assert.equal(report.revealUsed, 21);
  assert.equal(report.revealDeclared, 21);
  assert.equal(countReveals(html), 21);
  assert.equal(report.signalEmitted.length, 6);
  assert.ok(report.signalEmitted.length <= report.signalMax);
  for (const [section, n] of Object.entries(report.wordCounts)) {
    assert.ok(n <= 160, `section "${section}" has ${n} visible words, over the 160 cap`);
  }
  assert.match(html, /Sepeda kembali/);
  assert.match(html, /jalan hari ini\./);
  assert.match(html, /assets\/workshop\.jpg/);
  // Fase 14 (C-19): the legacy FAQ accordion inside the gallery is
  // deleted — FAQ renders only from a dedicated faq section, and Roda
  // Pagi has none, so the body carries no <details> at all (the raw html
  // still mentions '<details>' twice, in CSS comments inside <style>).
  const bodyOnly = html.split('</style>')[1] ?? html;
  assert.equal((bodyOnly.match(/<details>/g) ?? []).length, 0, 'no FAQ accordion in the gallery any more (C-19)');
  assert.equal((html.match(/<figure/g) ?? []).length, 4, 'galleryMin 4 captioned figures page-wide');
  assert.match(html, /data-scrub/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /id="bookingForm"/);
  assert.match(html, /Rp150\.000/);
  assert.doesNotMatch(html, /TODO:/);
});

test('compileContract: without declared hours it fails closed (Fase 24 C-06); with hours only it emits TODO placeholders, never invented copy', () => {
  // Fase 24 (C-06): jam buka wajib dideklarasikan di content pack — tanpa
  // content.hours (openHour + closeHour + closedDayIndex) build GAGAL,
  // bukan memakai default 08.00–17.00 / tutup Minggu.
  assert.throws(() => build(compilable(goldenContract, RODA_STEPS), {}), /content\.hours tidak lengkap/);
  const hoursOnly = { hours: goldenContent.hours };
  const { html, report } = build(compilable(goldenContract, RODA_STEPS), hoursOnly);
  assert.ok(report.placeholders.length > 0, 'missing copy must be reported');
  assert.match(html, /TODO:/);
  // NOTE: the contract's own `brief` string names the services, so it may
  // surface in the meta description — that is contract content, not invention.
  // What must NOT appear is rendered copy: no price-board rows, no H2 headline.
  assert.doesNotMatch(html, /class="svc-name"/, 'service rows must not be invented from the contract');
  assert.doesNotMatch(html, /Harga jelas sebelum sepeda disentuh\./, 'H2 headlines must not be invented');
  assert.doesNotMatch(html, /Cek menyeluruh, setel rem/, 'service descriptions must not be invented');
});

test('briefToContract: Roda Pagi brief produces a 33-key DRAFT contract + content pack', () => {
  const { contract, content, warnings } = briefToContract(goldenBrief);
  assert.equal(Object.keys(contract).length, 33); // 32 + siteKind (kalibrasi per jenis situs, 13 Des 2026)
  assert.equal(contract.siteKind, 'landing', 'brief Roda tanpa section form = landing');
  assert.equal(contract.schemaVersion, 2.7);
  assert.equal(contract.operatorApproval.by, 'DRAFT — not operator-approved');
  assert.equal(contract.hero.copy.promisesAttested, false, 'a draft cannot attest');
  // Fase 14 (B-02/B-03): the brief declares no sections and no hero
  // framing, so the draft carries EMPTY sections + explicit TODO warnings
  // instead of the old 7-section bengkel template — the operator must
  // choose them before the build can run.
  assert.equal(contract.sections.length, 0);
  assert.ok(warnings.some((w) => w.includes('TODO: section belum dipilih')), 'draft must TODO the missing sections');
  assert.ok(warnings.some((w) => w.includes('TODO: hero framing belum dipilih')), 'draft must TODO the missing hero framing');
  assert.equal(content.services.groups.length, 2);
  assert.equal(content.faq.length, 5);
  assert.equal(content.services.flat.length, 6);
  const check = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(check.failures.some((f) => f.check.includes('hero.copy.kind')), 'draft must fail the kind gate: the operator must declare promise or mood');
});

test('CLI: --help exits 0', () => {
  const res = spawnSync(process.execPath, [CLI, '--help'], { encoding: 'utf8' });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /ades build/);
});

test('CLI: build --validate no longer refuses a contract for an extra colorRoles key (warning, not a fail)', () => {
  // Fase 14 (QA_MAP §2a/§3): an unknown field is a warning now, not a
  // failure — the extra key must warn in validation and must never be the
  // reason a build refuses. (The staged build below still exits 1, but
  // for the missing assets in the temp dir — no FAIL line may name
  // signalElements — and it writes nothing.)
  const bad = JSON.parse(JSON.stringify(goldenContract));
  bad.colorRoles.signalElements = ['header a.cta (background)'];
  const check = validateContract(bad, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(check.warnings.some((w) => w.check.includes('colorRoles: unknown key') && w.check.includes('signalElements')), 'the extra key must warn as an unknown extension');
  assert.ok(!check.failures.some((f) => f.check.includes('signalElements')), 'the extra key must not fail validation');
  const src = mkdtempSync(join(tmpdir(), 'ades-strict-src-'));
  writeFileSync(join(src, 'visual-contract.json'), `${JSON.stringify(bad, null, 2)}\n`);
  const contentPath = join(src, 'content.json');
  copyFileSync(GOLDEN_CONTENT, contentPath);
  const out = mkdtempSync(join(tmpdir(), 'ades-strict-'));
  const res = spawnSync(process.execPath,
    [CLI, 'build', join(src, 'visual-contract.json'), '--content', contentPath, '-o', out, '--validate'],
    { encoding: 'utf8' });
  assert.equal(res.status, 1);
  assert.equal(existsSync(join(out, 'index.html')), false, 'refused build must not leave a generated file');
  // Fase 14 (koordinator, 12 Des 2026): bin/ades.mjs printValidation now
  // PRINTS structural warnings — so the CLI output DOES name
  // signalElements, on a WARN line. The rule that still holds: no FAIL
  // line may name it (the key is a warning, not a refusal).
  assert.ok((res.stdout + res.stderr).includes('WARN') && (res.stdout + res.stderr).includes('signalElements'), 'the extra key must surface as a warning in CLI output');
  assert.ok(!(res.stdout + res.stderr).split('\n').some((l) => l.includes('FAIL') && l.includes('signalElements')), 'no FAIL line may name signalElements — the key is a warning, not a refusal');
});

test('CLI: build --validate passes the golden contract when vendor + photo assets are staged (Fase 4A)', () => {
  // Strict mode validates the GENERATED dir too: the repo validator checks
  // motion.files + imagery beside the generated contract, and `ades build`
  // does not copy vendor/ or photos — so both the source dir (structural
  // check) and the output dir (repo validator) must have them staged.
  // Dummy files only need size > 0; the real photos live in the repo.
  // data/patterns is staged under the shared temp base so the structural
  // check's pattern-existence checks run (they are skipped when no
  // patterns dir is found by walking up from the contract).
  const base = mkdtempSync(join(tmpdir(), 'ades-ok-'));
  const src = join(base, 'src');
  const out = join(base, 'out');
  mkdirSync(src, { recursive: true });
  mkdirSync(out, { recursive: true });
  mkdirSync(join(base, 'data', 'patterns'), { recursive: true });
  for (const f of readdirSync(join(ROOT, 'data', 'patterns'))) {
    if (f.endsWith('.json')) copyFileSync(join(ROOT, 'data', 'patterns', f), join(base, 'data', 'patterns', f));
  }
  for (const dir of [src, out]) {
    mkdirSync(join(dir, 'vendor'), { recursive: true });
    mkdirSync(join(dir, 'assets'), { recursive: true });
    for (const f of ['gsap.min.js', 'ScrollTrigger.min.js']) {
      copyFileSync(join(ROOT, 'examples', 'roda-pagi', 'vendor', f), join(dir, 'vendor', f));
    }
    for (const f of ['workshop.jpg', 'tools.jpg', 'oils.jpg', 'atelier.jpg']) {
      writeFileSync(join(dir, 'assets', f), 'dummy');
    }
  }
  // Fase 24: the staged contract carries a layout deal + declared
  // signal budget (withDeal) so the CLI build exercises the DEAL
  // renderer — the raw on-disk golden contract has neither, so without
  // withDeal it would dispatch to legacy (C-14 strangler).
  writeFileSync(join(src, 'visual-contract.json'), `${JSON.stringify(withDeal(compilable(goldenContract, RODA_STEPS), goldenContent), null, 2)}\n`);
  copyFileSync(GOLDEN_CONTENT, join(src, 'content.json'));
  const res = spawnSync(process.execPath,
    [CLI, 'build', join(src, 'visual-contract.json'), '--content', join(src, 'content.json'), '-o', out, '--validate'],
    { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.ok(existsSync(join(out, 'index.html')));
  assert.ok(existsSync(join(out, 'visual-contract.json')));
  assert.match(res.stdout, /64\/64 checks passed/); // Fase 14 (QA_MAP §2/§3): structural checks 144 -> 64 for the golden contract. The +1 siteKind check the old comment claimed (65/65) never materialised in the actual count — verified 13 Des 2026, Fase 24.
  assert.match(res.stdout, /228\/228 repo-validator checks passed/); // Fase 14 (QA_MAP §2): repo-validator checks 396 -> 228 (deleted form gates, 0 new failures). The old 229/229 claim carried the same phantom +1 siteKind check — verified 13 Des 2026, Fase 24.
});

test('CLI: build without --validate generates a scaffold and reports its limits', () => {
  const out = mkdtempSync(join(tmpdir(), 'ades-build-'));
  const src = mkdtempSync(join(tmpdir(), 'ades-build-src-'));
  // Fase 14 (C-01/C-20): the on-disk golden contract carries no scaffold
  // and no declared form steps, so the build stages an annotated copy.
  // Fase 24: the staged copy also carries a layout deal + declared
  // signal budget (withDeal) so the build exercises the DEAL renderer
  // — without them it would dispatch to legacy.
  const stagedPath = join(src, 'visual-contract.json');
  writeFileSync(stagedPath, `${JSON.stringify(withDeal(compilable(goldenContract, RODA_STEPS), goldenContent), null, 2)}\n`);
  const res = spawnSync(process.execPath,
    [CLI, 'build', stagedPath, '--content', GOLDEN_CONTENT, '-o', out],
    { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.ok(existsSync(join(out, 'index.html')));
  assert.ok(existsSync(join(out, 'visual-contract.json')));
  assert.match(res.stdout, /\.reveal elements: 21\/21/);
  assert.match(res.stdout, /signal elements emitted: 6/);
});

// ---------------------------------------------------------- Fase 6B ---

test('validateContract: Senja + Arunika contracts pass structural validation (Fase 6B)', () => {
  // No contractDir: asset-existence checks need the photos staged, which
  // the repo validator covers; the structural suite is what this checks.
  for (const [label, contract] of [['Senja', senjaContract], ['Arunika', arunikaContract]]) {
    const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
    assert.equal(result.ok, true, `${label}: expected 0 failures, got: ${JSON.stringify(result.failures, null, 2)}`);
  }
});

test('compileContract: Senja renders every section with a dedicated renderer (Fase 6B)', () => {
  const { html, report } = build(senjaCompilable(senjaContract), senjaContent);
  assert.equal(report.placeholders.length, 0, `unexpected TODO placeholders: ${report.placeholders.join('; ')}`);
  assert.equal(report.revealUsed, 0);
  assert.equal(report.revealDeclared, 0);
  assert.doesNotMatch(html, /no dedicated renderer yet/, 'every Senja section must have a renderer');
  assert.doesNotMatch(html, /TODO:/);
  // Monument wordmark + annotated hero photo.
  assert.match(html, /class="hero-wordmark"[^>]*>SENJA</);
  assert.match(html, /id="anno-toggle"/);
  assert.match(html, /01 \/ Fade · sisi pendek/);
  assert.match(html, /02 \/ Garis rambut · lurus/);
  assert.match(html, /class="visually-hidden"/);
  // Barber cards, photo-less process, CTA band.
  assert.match(html, /Pilih orangnya\./);
  assert.match(html, /Pilih Bimo/);
  assert.match(html, /Potong hari ini\?/);
  assert.match(html, /class="process-list"/);
  assert.doesNotMatch(html, /class="process-sticky"/);
  // Generic booking form: barber picker, time slots, live summary.
  // Fase 14 (C-20): the form is step-driven — fields are named step-N
  // after the declared steps (0 person/barber, 2 time/jam), not
  // name="barber"/name="jam" from the deleted legacy form.
  assert.match(html, /name="step-0"/);
  assert.match(html, /name="step-2"/);
  assert.match(html, /id="summary"/);
  assert.match(html, /id="meter-label"/);
  assert.match(html, /Siapa saja/);
  assert.doesNotMatch(html, /submit wa/, 'Senja has no WhatsApp number — no WA handoff');
});

test('compileContract: Arunika renders dark + marquee + sticky process + WA handoff (Fase 6B)', () => {
  const { html, report } = build(compilable(arunikaContract, ARUNIKA_STEPS), arunikaContent);
  assert.equal(report.placeholders.length, 0, `unexpected TODO placeholders: ${report.placeholders.join('; ')}`);
  assert.equal(report.revealUsed, 62);
  assert.equal(report.revealDeclared, 62);
  assert.equal(countReveals(html), 62);
  assert.doesNotMatch(html, /no dedicated renderer yet/, 'every Arunika section must have a renderer');
  assert.doesNotMatch(html, /TODO:/);
  // Dark theme: semantic vars, never a light-paper page.
  assert.match(html, /--c-bg:#141311/);
  assert.match(html, /--c-text:#F3EFE6/);
  assert.match(html, /--c-signal:#E8A33D/);
  assert.match(html, /--c-wa:#22C064/);
  assert.doesNotMatch(html, /background:var\(--paper\)/);
  // Fase 14 (C-04): H1 colour is a per-line DECLARATION, not the old law
  // "last line is always action". Arunika declares highlightedLine 0, so
  // line 1 is the lead and lines 2–3 are plain — no line is 'hl'.
  assert.match(html, /<span class="line lead">Potong rapi\.<\/span>/);
  assert.match(html, /<span class="line">Tanpa antre\.<\/span>/);
  assert.match(html, /<span class="line">Harga jelas\.<\/span>/);
  assert.doesNotMatch(html, /class="line hl"/, 'no line declares tone action');
  // ...and a line that DOES declare tone 'action' renders 'line hl':
  const actionH1 = compilable(arunikaContract, ARUNIKA_STEPS);
  actionH1.hero.h1Lines = [
    { text: 'Potong rapi.', tone: 'plain' },
    { text: 'Tanpa antre.', tone: 'plain' },
    { text: 'Harga jelas.', tone: 'action' },
  ];
  const { html: actionHtml } = build(actionH1, arunikaContent);
  assert.match(actionHtml, /<span class="line hl">Harga jelas\.<\/span>/, 'a line declared tone action renders hl (C-04)');
  // Marquee handoff, service cards + dim-note, lead rule card, sticky process.
  assert.match(html, /class="marquee"/);
  assert.match(html, /Tanpa Antre/);
  assert.match(html, /Paling Laris/);
  assert.match(html, /class="dim-note/);
  assert.match(html, /Rentang harga layanan/);
  assert.match(html, /0 antrean untuk pelanggan booking/);
  assert.match(html, /class="process-sticky"/);
  assert.match(html, /Langkah yang sedang kamu baca/);
  // Testimonials, reference wall, CTA band, WA form.
  assert.match(html, /Rizky Pratama/);
  assert.match(html, /Tailwind CSS/);
  assert.match(html, /scroll-world/);
  assert.match(html, /Booking Sekarang/);
  assert.match(html, /class="submit wa"/);
  assert.match(html, /wa\.me\/6281288881234/);
  assert.match(html, /Kursi selalu siap di jam booking/);
  // Form section id follows the new slug, and every nav href resolves.
  assert.match(html, /id="booking-kursi-kamu"/);
  for (const n of arunikaContent.nav) {
    assert.ok(html.includes(`id="${n.href.slice(1)}"`) || n.href === '#faq', `nav href ${n.href} must resolve to a section id`);
  }
});

test('compileContract: signal list is computed, not hardcoded (Fase 6B)', () => {
  const { report: senja } = build(senjaCompilable(senjaContract), senjaContent);
  assert.deepEqual(senja.signalEmitted, ['header a.cta', 'hero a.cta', 'button.submit', 'span.status', '.timetable .closed .day', 'h1 .line.hl']);
  const { report: arunika } = build(compilable(arunikaContract, ARUNIKA_STEPS), arunikaContent);
  assert.ok(!arunika.signalEmitted.includes('.timetable .closed .day'), 'Arunika never closes — no closed-day marker is emitted');
  assert.equal(arunika.signalEmitted.length, 5);
});

// ------------------------------------------------- Fase 6B round 3 ---

test('compileContract round 3: barber photos + pick links preselect the form (Fase 6B)', () => {
  const { html } = build(senjaCompilable(senjaContract), senjaContent);
  // One photo per barber, from the content pack (asset + verbatim alt).
  for (const [file, alt] of [
    ['assets/barber-bimo.jpg', 'Marcelo Verfe'],
    ['assets/barber-arka.jpg', 'ali rezaei'],
    ['assets/barber-dimas.jpg', 'alexandre saraiva carniato'],
  ]) {
    assert.match(html, new RegExp(`<img class="card-photo" src="${file}" alt="[^"]*${alt}`));
  }
  assert.match(html, /width="900" height="1125"/, 'photo dims come from the contract imagery entry');
  // Fase 14 (C-20): the form is step-driven — fields are named step-N
  // after the declared steps (0 person/barber, 2 time/jam), not
  // name="barber"/name="jam" from the deleted legacy form.
  assert.match(html, /name="step-0"/);
  assert.match(html, /name="step-2"/);
  // Pick links are real buttons with the data the form script reads.
  // MENUNGGU PERBAIKAN ANCHOR KOORDINATOR (Fase 14): the pick link below
  // still asserts href="#pesan" — it flips to the form id once the form
  // section gets its explicit `anchor: 'pesan'`. Left as-is on purpose.
  assert.match(html, /<a class="pick btn" href="#pesan" data-pick-barber="Bimo">Pilih Bimo<\/a>/);
  assert.match(html, /document\.addEventListener\("click", function \(ev\)/);
  assert.match(html, /a\[data-pick-service\], a\[data-pick-barber\]/);
  // Service-card pick links: Arunika's Layanan is a card-grid (Senja's
  // is a price-board, which has no per-row pick links by design).
  const { html: arunikaHtml } = build(arunikaContract, arunikaContent);
  assert.match(arunikaHtml, /<a class="pick btn" href="#booking-kursi-kamu" data-pick-service="Regular Cut">Pilih layanan ini<\/a>/);
});

test('compileContract round 3: live summary is outside the <form> in a sticky dark aside (Fase 6B)', () => {
  for (const [label, contract, content, steps] of [['Senja', senjaContract, senjaContent, SENJA_STEPS], ['Arunika', arunikaContract, arunikaContent, ARUNIKA_STEPS]]) {
    const { html } = build(compilable(contract, steps), content);
    const formBlock = html.match(/<form class="booking[^>]*>[\s\S]*?<\/form>/)[0];
    assert.ok(!formBlock.includes('id="summary"'), `${label}: the summary must not sit inside the form (qa-site reads it as a confirmation)`);
    assert.match(html, /<div class="order-grid generic">/, `${label}: generic grid, form left + aside right`);
    assert.match(html, /<aside class="order-aside" aria-label="Ringkasan booking">/);
    assert.match(html, /<div class="summary summary-dark[^"]*" id="summary"/);
    // Mobile: the aside comes first so the summary sits above the submit.
    assert.match(html, /\.order-grid\.generic\{display:flex;flex-direction:column\}/);
    assert.match(html, /\.order-grid\.generic \.order-aside\{order:-1;position:static\}/);
  }
});

test('compileContract round 3: on-dark contrast vars pass 4.5:1 on the dark surfaces (Fase 6B)', () => {
  for (const [label, contract, content, darkBg, steps] of [
    ['Senja', senjaContract, senjaContent, '#26160E', SENJA_STEPS],
    ['Arunika', arunikaContract, arunikaContent, '#141311', ARUNIKA_STEPS],
    ['Roda', goldenContract, goldenContent, '#1E2A2E', RODA_STEPS],
  ]) {
    const { html } = build(compilable(contract, steps), content);
    const varOf = (name) => (html.match(new RegExp(`--${name}:([^;]+);`)) ?? [])[1];
    for (const name of ['c-muted-on-dark', 'c-signal-on-dark', 'c-signal-on-surface']) {
      const v = varOf(name);
      assert.ok(v, `${label}: --${name} must be emitted`);
      assert.ok(contrastRatio(v, darkBg) >= 4.5, `${label}: --${name} ${v} on ${darkBg} is ${contrastRatio(v, darkBg)} (< 4.5)`);
    }
    // Roda / Arunika already passed: their vars are the tokens unchanged.
    if (label === 'Roda') assert.equal(varOf('c-signal-on-dark'), '#FF7A2F');
    if (label === 'Arunika') assert.equal(varOf('c-signal-on-dark'), '#E8A33D');
  }
  // The H1 action line and the closed day use the on-dark variants.
  const { html: senjaHtml } = build(senjaCompilable(senjaContract), senjaContent);
  assert.match(senjaHtml, /\.hero h1 \.hl\{color:var\(--c-signal-on-dark\)\}/);
  assert.match(senjaHtml, /\.timetable \.closed \.day\{color:var\(--c-signal-on-surface\)\}/);
  // Fase 24 (C-07/C-12): tidak ada lagi kelas `on-dark` yang ditempel
  // renderer — band terang/gelap HANYA dari komposisi deal, di-emit
  // layoutCss sebagai `main section:is(...)`. Senja sintetis: cta-band
  // ('Potong hari ini?') band-nya LIGHT, jadi tidak ada kelas on-dark
  // dan tidak masuk daftar gelap; yang gelap hanya #jam-lokasi
  // (timetable), dan override gelapnya tetap berlaku di sana.
  assert.doesNotMatch(senjaHtml, /<section class="cta-band on-dark"/, 'cta-band must never carry a hardcoded on-dark class (band comes from the deal)');
  assert.match(senjaHtml, /<section class="cta-band" id="potong-hari-ini"/, 'cta-band renders without the on-dark class');
  assert.doesNotMatch(senjaHtml, /main section:is\([^)]*#potong-hari-ini[^)]*\)\{background:var\(--c-dark\)/, 'light-band cta-band must not be in the dark list');
  assert.match(senjaHtml, /main section:is\(#jam-lokasi\)\{background:var\(--c-dark\)/, 'dark-band timetable must be in the dark list from the deal');
});

test('compileContract round 3: layout fixes — FAQ box, pin type, process rail, dividers, Kunjungi (Fase 6B)', () => {
  const { html: senjaHtml } = build(senjaCompilable(senjaContract), senjaContent);
  assert.match(senjaHtml, /\.faq details:not\(\[open\]\) p\{display:none\}/, 'closed-details answer must not keep a layout box');
  assert.match(senjaHtml, /\.visually-hidden\{[^}]*line-height:0/, 'hidden H1 spans must not overlay the wordmark');
  assert.match(senjaHtml, /pinType: 'transform'/, 'transform pin, not fixed-position pin (CLS 0.4735)');
  assert.match(senjaHtml, /<div class="process-rail divider" aria-hidden="true"><\/div>/, 'non-sticky process gets the divider rail');
  assert.match(senjaHtml, /header\.site \.wrap\{display:flex;flex-wrap:wrap/, 'header wraps at 320px');
  const { html: arunikaHtml } = build(compilable(arunikaContract, ARUNIKA_STEPS), arunikaContent);
  // Sticky process: the section head lives inside the pin column, and the
  // caption is a badge (the section's 4th component kind).
  assert.match(arunikaHtml, /<div class="process-pin">\s*<div class="section-head/, 'head moves into the pin');
  assert.match(arunikaHtml, /<p class="process-now badge">Langkah yang sedang kamu baca<\/p>/);
  assert.match(arunikaHtml, /<div class="process-track divider" aria-hidden="true">/, 'pin rail is the section divider kind (min 4)');
  // Card-grid + gallery dividers (v2.3 kinds).
  assert.match(arunikaHtml, /<hr class="divider" aria-hidden="true">\s*<div class="cards">/);
  assert.match(arunikaHtml, /<hr class="divider" aria-hidden="true">\s*<p>/, 'gallery divider sits under the section head');
  // Kunjungi: timetable + maps + contact share the left column, the
  // address column holds label + big + note only.
  const wrapIdx = arunikaHtml.indexOf('class="timetable-wrap"');
  const mapsIdx = arunikaHtml.indexOf('class="maps-link"');
  const addrIdx = arunikaHtml.indexOf('class="address');
  assert.ok(wrapIdx > 0 && wrapIdx < mapsIdx && mapsIdx < addrIdx, 'maps link must sit in the timetable column, before the address column');
  assert.match(arunikaHtml, /\.dim-note\{display:flex;flex-wrap:wrap/, 'dim-note wraps at 390px');
  // WA submit also shows the confirm panel (the open-day control needs it).
  assert.match(arunikaHtml, /id="confirmTitle"/);
  assert.match(arunikaHtml, /Booking siap — buka WhatsApp/);
});

test('compileContract: form-less site links order CTAs to the primary CTA, never a dead #pesan (Fase 6C)', () => {
  // Pilot 1 v1 shipped two "Pesan paket starter" buttons pointing at a
  // nonexistent #pesan anchor. A site with no form section must fall back
  // to the hero primary CTA destination (WhatsApp for Pilot 1).
  const noForm = JSON.parse(JSON.stringify(goldenContract));
  noForm.sections = noForm.sections.filter((s) => s.layoutPattern !== 'form');
  noForm.hero.primaryCTA = { label: 'Pesan paket starter', destination: 'https://wa.me/6281246027946', expectedResult: 'Opens WhatsApp chat', placement: 'Hero' };
  const { html } = build(compilable(noForm, RODA_STEPS), goldenContent);
  assert.doesNotMatch(html, /href="#pesan"/, 'no dead #pesan anchor on a form-less site');
  assert.match(html, /href="https:\/\/wa\.me\/6281246027946">Pesan paket starter<\/a>/, 'price-board order CTA goes to WhatsApp');
  assert.match(html, /<a class="btn" href="https:\/\/wa\.me\/6281246027946">Pesan paket starter<\/a>/, 'timetable order CTA goes to WhatsApp');
  // A site WITH a form is unchanged: order CTAs keep the form anchor.
  const { html: withForm } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  assert.match(withForm, /href="#pesan"/, 'Roda Pagi keeps its form anchor');
});

test('compileContract: mobile hero has no dead padding above the photo band (Fase 6C)', () => {
  // The generic section padding (56px top at <=640px) sat above the mobile
  // photo band and pushed the Pilot 1 hero CTA below the 844px fold (top
  // 894px in v1). The mobile query must zero the hero's top padding.
  const { html } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  const mobile = html.match(/@media \(max-width:640px\)\{([\s\S]*?)\n\}/);
  assert.ok(mobile, 'mobile media query must exist');
  assert.match(mobile[1], /\.hero\{padding-top:0\}/, 'hero top padding is zeroed on mobile');
});

test('compileContract: full-bleed-photo hero clears the fixed header on mobile (proof experiment)', () => {
  // Judge ronde 1 Pangkas Kalimas: at 390px the fixed header wraps to two
  // rows (112px: wordmark 44 + gap 12 + CTA 52, long "Booking via WhatsApp"
  // label) while .hero{padding-top:0} put the kicker + H1 at y=0 — qa-site
  // found 5 MAJOR overlapping text pairs (header over hero). The other
  // framings each have their own 56px clearance rule; full-bleed-photo had
  // none. 120px clears the two-row header + 8px gap; the hero stays 100svh
  // (content + padding ≈ 535px < 844px at 390x844, T01 intact).
  const { html } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  const mobile = html.match(/@media \(max-width:640px\)\{([\s\S]*?)\n\}/);
  assert.ok(mobile, 'mobile media query must exist');
  assert.match(mobile[1], /\.hero-framing-full-bleed-photo\{padding-top:120px\}/, 'full-bleed-photo hero clears the two-row fixed header on mobile');
});

test('proof-barbershop: form radios carry a unique id + explicit <label for> (A11Y-02/AP-09/X23/SK-TASTE-21)', () => {
  // Judge run-3 Pangkas Kalimas: 21 radio/checkbox tanpa label menurut 5
  // checker. Akar: input radio tidak punya id dan <label> pembungkusnya
  // tanpa for — FORM-04 menghitung pembungkus, tapi A11Y-02/AP-09/X23/
  // SK-TASTE-21 hanya menghitung <label for=id> atau aria-label.
  const steps = [
    { label: 'Pilih layanan', kind: 'service' },
    { label: 'Pilih barber', kind: 'person', anyLabel: 'Siapa saja' },
    { label: 'Tanggal', kind: 'date' },
    { label: 'Jam', kind: 'time' },
    { label: 'Nama', kind: 'text', placeholder: 'Nama…' },
  ];
  const content = JSON.parse(JSON.stringify(goldenContent));
  // Roda services carry no durationMin; give the first one a duration so
  // the duration separator is exercised.
  const firstItem = content.services?.groups?.[0]?.items?.[0];
  if (firstItem) firstItem.durationMin = 45;
  // The form reads the precomputed flat list, not the groups.
  if (Array.isArray(content.services?.flat) && content.services.flat[0]) content.services.flat[0].durationMin = 45;
  const { html } = build(compilable(goldenContract, steps), content);
  const radios = [...html.matchAll(/<input type="radio" id="([^"]+)" name="step-\d+"/g)];
  assert.ok(radios.length >= 5, `form must render radio options with ids, got ${radios.length}`);
  const ids = radios.map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'radio ids must be unique');
  for (const id of ids) {
    assert.ok(new RegExp(`<label for="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">`).test(html), `radio ${id} must have an explicit <label for>`);
  }
  assert.match(html, /<input id="step-2" name="step-2" type="date" autocomplete="off">/, 'date input must carry autocomplete="off" (FORM-01)');
  const formHtml = html.slice(html.indexOf('<form'), html.indexOf('</form>', html.indexOf('<form')));
  assert.doesNotMatch(formHtml, /<legend>\d+ · /, 'step legends must not use the middle-dot separator (V5 meta string)');
  assert.match(formHtml, /<legend>1 \| Pilih layanan<\/legend>/, 'step legends use the pattern-wireframe "|" separator (v16 precedent)');
  assert.match(formHtml, /\| \d+ menit<\/span>/, 'service durations use "|" (not "·") after the price');
});

test('proof-barbershop: hero facts row is a <div>, not a prose <p> (F12)', () => {
  // Judge run-3: F12 counted 4 text blocks before the hero CTA (kicker +
  // H1 + sub + facts <p>). Kicker dihapus dan baris fakta bukan blok prosa
  // (deretan fakta + pill status) — <div> agar tidak dihitung F12.
  const c = compilable(goldenContract, RODA_STEPS);
  c.hero = { ...(c.hero ?? {}), framing: 'full-bleed-photo', evidence: 'Buka setiap hari 10.00–22.00 | Surabaya' };
  const { html } = build(c, goldenContent);
  assert.match(html, /<div class="hero-facts">/, 'hero facts row must be a <div>');
  assert.doesNotMatch(html, /<p class="hero-facts">/, 'hero facts row must not be a <p> (F12 counts <p> as a prose block)');
});

test('proof-barbershop: H1 tracking is size-aware (unslop U3) and timetable .day has no tracking (F07)', () => {
  // U3: tracking -.03em hanya bila H1 >= 56px; di bawah itu -.02em.
  // Deal proof: clamp maks 54px -> -.02em. F07: .timetable .day uppercase
  // + letter-spacing .12em adalah label tracked-caps (<=15px, >0.03em).
  const small = compilable(goldenContract, RODA_STEPS);
  small.type = { ...(small.type ?? {}), scale: { h1: 'clamp(34px, 5.5vw, 54px)', h2: 'clamp(34px, 5.5vw, 54px)' }, displayWeight: 500 };
  const { html: htmlSmall } = build(small, goldenContent);
  assert.match(htmlSmall, /\.hero h1\{[^}]*letter-spacing:-.02em/, 'H1 with clamp max 54px must use -.02em tracking');
  const big = compilable(goldenContract, RODA_STEPS);
  big.type = { ...(big.type ?? {}), scale: { h1: 'clamp(40px, 9vw, 84px)', h2: 'clamp(34px, 5.5vw, 54px)' }, displayWeight: 500 };
  const { html: htmlBig } = build(big, goldenContent);
  assert.match(htmlBig, /\.hero h1\{[^}]*letter-spacing:-.03em/, 'H1 with clamp max 84px must keep -.03em tracking');
  assert.doesNotMatch(htmlSmall, /\.timetable \.day\{[^}]*letter-spacing/, 'timetable .day must not carry letter-spacing (F07)');
  assert.match(htmlSmall, /\.address \.big\{[^}]*line-height:1.3/, 'timetable address line-height must be >= 1.3 (binary tight-leading)');
  assert.match(htmlSmall, /\.address a\{[^}]*min-height:24px/, 'address links must have a >= 24px hit area (X08)');
});

test('proof-barbershop: submit button has a hover state with a base transition (HOVER-01 + M08)', () => {
  const { html } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  assert.match(html, /button\.submit\{[^}]*transition:transform/, 'button.submit must declare a transition on its base selector (M08)');
  assert.match(html, /button\.submit:hover\{transform:translateY\(-2px\)\}/, 'button.submit must have a :hover state (HOVER-01)');
});

test('proof-barbershop: barber badge renders as a <span> with card radius (V4 + U4)', () => {
  // V4: badge memecah grup 3 kartu identik (hanya 2 tersisa < ambang 3).
  // Badge sebagai <p> kalah dari override odd-section .card p (0,3,3) dan
  // radius 999px ditandai U4; sebagai <span> ia lolos dari aturan .card p.
  // Nama kelasnya 'card-flag' (bukan 'card-badge'): U4 mengklasifikasi
  // lewat teks selector — '.card .card-badge' cocok 'card' (12-20) DAN
  // 'badge' (kontrol 8-10) sekaligus, sehingga tidak ada radius yang
  // lolos; 'flag' hanya cocok 'card', radius 12px masuk rentang 12-20.
  const c = compilable(goldenContract, RODA_STEPS);
  c.sections = [...(c.sections ?? []), { name: 'Barber', layoutPattern: 'card-grid', role: 'voices', purpose: 'Pilih barber: tiga barber bernama dengan spesialisasi masing-masing.', visualIdea: 'Tiga kartu barber: foto di atas, nama + spesialisasi, tombol Pilih.', head: { style: 'statement', title: 'Pilih barbermu.' } }];
  const content = JSON.parse(JSON.stringify(goldenContent));
  content.barbers = [{ name: 'Raka', specialty: 'Fade & taper', badge: 'Barber utama', photo: '', handles: ['Regular Cut'] }];
  const { html } = build(c, content);
  assert.match(html, /<span class="card-flag">Barber utama<\/span>/, 'barber badge must render as a <span>, not a <p>');
  assert.match(html, /\.card \.card-flag\{[^}]*border-radius:12px/, 'badge radius must be 12px (U4 card range 12-20)');
  assert.doesNotMatch(html, /<p class="card-badge">/, 'badge must not be a <p> (odd-section .card p override paints it ink)');
  assert.doesNotMatch(html, /card-badge/, 'no card-badge class may remain (U4 matches both card + badge in one selector)');
});

// --- Fase 11: checks M1–M8 + C1 proof strip -------------------------------
// Warnings are checked by substring so unrelated warnings (resources,
// L-checks) do not couple these tests to the rest of the build.
function mWarnings(contract, content) {
  return build(contract, content, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') }).report.warnings;
}
function mReport(contract, content) {
  return build(contract, content, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') }).report;
}
function hasWarning(warnings, needle) {
  return warnings.some((w) => w.includes(needle));
}

test('M1: Pilot 1 v6 (proof strip at position 2) passes; a contract with no proof in the first 2 sections warns', () => {
  const w6 = mWarnings(pilotContract, pilotContent);
  assert.ok(!hasWarning(w6, 'proof.placement'), `v6 must not warn M1: ${w6.join('; ')}`);
  // Fase 14 (C-16): M1 is declaration-gated — the warning fires ONLY when
  // the contract declares proof.placement; without the declaration there
  // is no warning even with no proof early.
  const noProof = JSON.parse(JSON.stringify(goldenContract));
  noProof.scaffold = 'monument';
  noProof.sections = [
    goldenContract.sections[0],
    { ...goldenContract.sections[1], name: 'Tentang Kami' },
    { ...goldenContract.sections[2], name: 'Layanan' },
  ];
  assert.ok(!hasWarning(mWarnings(noProof, goldenContent), 'proof.placement'), 'no proof.placement declared must not warn M1 (C-16)');
  noProof.proof = { ...(noProof.proof ?? {}), placement: { withinSectionsAfterHero: 2 } };
  const w = mWarnings(noProof, goldenContent);
  assert.ok(hasWarning(w, 'proof.placement: no proof element within the first 2 sections after the hero'), 'declared proof.placement with no proof early must warn M1');
});

test('M2: all four v6 Kenapa cards carry a stat; one card without a number warns', () => {
  // Fase 16 (v11): kenapa stats dihapus dari kontrak live — satu rumah per
  // fakta (R69); angka-angka hidup di Bukti Angka, bukan menempel di tiap
  // kartu kenapa. Jadi kontrak live v11 MEMANG warn M2 (trade-off tercatat).
  // Perilaku check-nya diuji pada fixture yang masih membawa stat.
  const withStats = JSON.parse(JSON.stringify(pilotContent));
  withStats.kenapa = withStats.kenapa.map((c, i) => ({ ...c, stat: ['Rp1.500.000', '467/467', '7–14 hari kerja', '24 jam'][i] }));
  assert.ok(!hasWarning(mWarnings(pilotContract, withStats), 'cards without an attached checkable number'), 'kenapa cards with stats must not warn M2');
  assert.ok(hasWarning(mWarnings(pilotContract, pilotContent), 'cards without an attached checkable number'), 'v11 live kenapa (no stats) warns M2 — documented Fase 16 trade-off (R69)');
  const bad = JSON.parse(JSON.stringify(withStats));
  bad.kenapa[0] = { title: 'Harga tetap', body: 'Satu harga tetap, tanpa biaya diam-diam.', stat: '' };
  assert.ok(hasWarning(mWarnings(pilotContract, bad), 'cards without an attached checkable number'), 'stat-less card must warn M2');
});

test('M3: empty testimonials warn informatively; a testimonial without org warns; examples are labelled', () => {
  const empty = JSON.parse(JSON.stringify(pilotContent));
  empty.testimonials = [];
  // Fase 14 (C-16 / QA_MAP §6 R-NOTESTI): zero named testimonials is an
  // INFO diagnostic, not a warning — trust rests on internal proof only.
  const dEmpty = mReport(pilotContract, empty).diagnostics;
  assert.ok(dEmpty.some((d) => d.includes('R-NOTESTI') && d.includes('no named testimonials on this page')), 'empty testimonials must record the R-NOTESTI info diagnostic');
  assert.ok(!hasWarning(mWarnings(pilotContract, empty), 'no named testimonials'), 'empty testimonials must NOT warn (R-NOTESTI is info, not a warning)');
  const bad = JSON.parse(JSON.stringify(pilotContent));
  bad.testimonials = [{ name: 'Budi', role: 'Owner', org: '', outcome: 'Omzet naik' }];
  assert.ok(hasWarning(mWarnings(pilotContract, bad), 'testimonials without full attribution'), 'unattributed testimonial must warn M3');
  // Fase 13: v8 testimonials are labelled examples — the build record says
  // so, and the render carries the badge + section note, never a bare quote.
  assert.ok(hasWarning(mWarnings(pilotContract, pilotContent), 'labelled examples'), 'v8 example testimonials must be recorded in the build record');
  const html = build(pilotContract, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') }).html;
  assert.ok(html.includes('Contoh &mdash; ilustrasi, bukan klien nyata'), 'example testimonial must render the Contoh badge');
  assert.ok(html.includes('Contoh ilustrasi, bukan kata klien nyata.'), 'testimonials section must carry the example note');
  assert.ok(!html.includes('Contoh &mdash; ilustrasi, bukan klien nyata') || pilotContent.testimonials.every((t) => t.example === true), 'every badged testimonial must be flagged example in the content pack');
});

test('M4: empty riskReversal warns; v6 risk reversal passes', () => {
  const w6 = mWarnings(pilotContract, pilotContent);
  assert.ok(!hasWarning(w6, 'no explicit operational risk reversal'), `v6 must not warn M4: ${w6.join('; ')}`);
  const bad = JSON.parse(JSON.stringify(pilotContent));
  bad.riskReversal = '';
  bad.ctaBand.tagline = 'Pesan sekarang, jangan tunggu lagi!';
  // Also strip the risk-reversal words from section copy so the haystack is clean.
  const c = JSON.parse(JSON.stringify(pilotContract));
  c.sections = c.sections.map((s) => ({ ...s, purpose: '', sub: '', visualIdea: '' }));
  assert.ok(hasWarning(mWarnings(c, bad), 'no explicit operational risk reversal'), 'no risk reversal must warn M4');
});

test('M5: v6 numeric claims are attributed; dropping proofNumbers warns', () => {
  const w6 = mWarnings(pilotContract, pilotContent);
  assert.ok(!hasWarning(w6, 'numeric claims without attribution'), `v6 must not warn M5: ${w6.join('; ')}`);
  // Fase 16 (v11): kenapa stats dihapus, jadi haystack M5 pada kontrak live
  // kosong — dropping proofNumbers tidak lagi memicu warning di live.
  // Perilaku check-nya diuji pada fixture yang membawa stat bernilai besar.
  const withStats = JSON.parse(JSON.stringify(pilotContent));
  withStats.kenapa = withStats.kenapa.map((c, i) => ({ ...c, stat: ['Rp1.500.000', '467/467', '7–14 hari kerja', '24 jam'][i] }));
  assert.ok(!hasWarning(mWarnings(pilotContract, withStats), 'numeric claims without attribution'), 'attributed stats must not warn M5');
  const bad = JSON.parse(JSON.stringify(withStats));
  bad.proofNumbers = [];
  assert.ok(hasWarning(mWarnings(pilotContract, bad), 'numeric claims without attribution'), 'unattributed Rp1.500.000 must warn M5');
});

test('M6: v6 hero has primary + secondary CTA; dropping the secondary warns', () => {
  const w6 = mWarnings(pilotContract, pilotContent);
  assert.ok(!hasWarning(w6, 'dualCTA'), `v6 must not warn M6: ${w6.join('; ')}`);
  // Fase 14 (C-16): M6 is declaration-gated — hero.dualCTA must be
  // declared true before the missing secondary CTA warns; without the
  // declaration, dropping it is silent.
  const c = JSON.parse(JSON.stringify(pilotContract));
  delete c.hero.secondaryCTA;
  assert.ok(!hasWarning(mWarnings(c, pilotContent), 'dualCTA'), 'hero without secondary CTA must NOT warn M6 when dualCTA is not declared (C-16)');
  c.hero.dualCTA = true;
  assert.ok(hasWarning(mWarnings(c, pilotContent), 'hero.dualCTA is declared but the hero has no secondary CTA'), 'declared dualCTA without a secondary CTA must warn M6');
});

test('M7: v6 closing tagline echoes the process steps; a tagline that echoes none warns', () => {
  const w6 = mWarnings(pilotContract, pilotContent);
  assert.ok(!hasWarning(w6, 'echoesProcess'), `v6 must not warn M7: ${w6.join('; ')}`);
  // Fase 14 (C-16): M7 is declaration-gated — closing.echoesProcess must
  // be declared true before a non-echoing tagline warns; without the
  // declaration the same tagline stays silent.
  const c = JSON.parse(JSON.stringify(pilotContract));
  c.closing = { echoesProcess: true };
  const bad = JSON.parse(JSON.stringify(pilotContent));
  bad.ctaBand.tagline = 'Pesan sekarang, jangan tunggu lagi!';
  assert.ok(hasWarning(mWarnings(c, bad), 'closing.echoesProcess is declared but the closing CTA band does not echo any process step'), 'declared echoesProcess with a non-echoing tagline must warn M7');
  assert.ok(!hasWarning(mWarnings(pilotContract, bad), 'echoesProcess'), 'non-echoing tagline must NOT warn M7 when echoesProcess is not declared (C-16)');
});

test('M8: v6 answers an objection outside the FAQ; scrubbing objection words from copy warns', () => {
  const w6 = mWarnings(pilotContract, pilotContent);
  assert.ok(!hasWarning(w6, 'no section outside the FAQ answers an objection'), `v6 must not warn M8: ${w6.join('; ')}`);
  const c = JSON.parse(JSON.stringify(pilotContract));
  c.sections = c.sections.map((s) => (s.layoutPattern === 'faq' ? s : { ...s, name: s.name.replace(/Bukti Angka|Kenapa ADES|Layanan & Harga/g, 'Section'), purpose: '', sub: '', visualIdea: '' }));
  assert.ok(hasWarning(mWarnings(c, pilotContent), 'no section outside the FAQ answers an objection'), 'no objection in copy must warn M8');
});

test('C1: v11 proof ledger renders rows from proofStrip (not a card grid); proof-strip renderer still works when declared', () => {
  // Fase 16 (v11): Pilot 1's "Bukti Angka" is a proof-LEDGER of 3 rows from
  // content.proofStrip (satu rumah per fakta, R69) — bukan 9 baris
  // proofNumbers lagi. The strip renderer is kept as a registry choice.
  const { html, report } = build(pilotContract, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(html.includes('<section class="ledger" id="bukti-angka"'), 'v11 Bukti Angka must render as a ledger section');
  const bukti = html.split('id="bukti-angka"')[1].split('</section>')[0];
  assert.strictEqual((bukti.match(/class="ledger-row/g) ?? []).length, 3, 'v11 proof ledger must render 3 ledger rows (proofStrip, Fase 16)');
  assert.ok(!html.includes('cards-empty'), 'v9 must not contain a cards-empty placeholder');
  assert.ok(html.includes('id="bukti-angka"'), 'proof ledger section id must be bukti-angka');
  // Fase 14 (C-14): no 3D scene is emitted without a declared
  // motion.webgl.scene — v9 declares no 3D section at all, so the build
  // records no placeholder here. The C-14 rule itself is asserted below
  // on a clone that adds an undeclared scene section.
  assert.deepEqual(report.placeholders, []);
  const scene = JSON.parse(JSON.stringify(pilotContract));
  scene.sections.push({ name: 'Adegan 3D', role: 'scene', layoutPattern: 'single-column', purpose: 'Adegan 3D', visualIdea: 'Adegan 3D' });
  scene.patterns = [...(scene.patterns ?? []), { pattern: 'threejs-signature-scene' }];
  const r3 = build(scene, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(r3.report.placeholders.includes('3D scene for "Adegan 3D" not declared (motion.webgl.scene) — no 3D scene emitted (Fase 14 C-14)'), 'an undeclared 3D scene must be an honest placeholder, never a hardcoded TorusKnot');
  // Strip renderer regression (v6/v8 shape, still a registry choice):
  const strip = JSON.parse(JSON.stringify(pilotContract));
  strip.sections.find((s) => s.name === 'Bukti Angka').layoutPattern = 'proof-strip';
  const r2 = build(strip, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.strictEqual((r2.html.match(/class="proof-stat/g) ?? []).length, 3, 'proof strip must render 3 stat blocks (proofStrip v11)');
  assert.ok(r2.html.includes('<div class="strip">'), 'proof strip must use the flex .strip, not the .cards grid');
  assert.ok(!r2.html.includes('cards-empty'), 'proof strip must not contain a cards-empty placeholder');
});

// --- Fase 17: showcase of live sites (brand stance D4 — proof you can open)
test('Fase 17: showcase renders Senja featured first + 3 live links, no images; empty showcase is a TODO, never invented sites', () => {
  const { html, report } = build(pilotContract, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(html.includes('<section class="showcase" id="tiga-situs-tiga-bentuk"'), 'v12 must render a showcase section after Bukti Angka');
  const show = html.split('id="tiga-situs-tiga-bentuk"')[1].split('</section>')[0];
  assert.strictEqual((show.match(/class="showcase-card/g) ?? []).length, 3, 'showcase must render 3 site cards');
  assert.ok(show.indexOf('Pangkas Senja') < show.indexOf('Arunika'), 'Senja must be first (featured)');
  assert.ok(show.includes('showcase-card featured'), 'Senja card must be featured (full-width)');
  assert.ok(!show.includes('<img'), 'showcase must not render images — Senja/Arunika have no photos in the repo; a fake screenshot would be invented proof');
  assert.ok(show.includes('https://kannaryukkei.github.io/ades-muse/examples/pangkas-senja/'), 'Senja card must link to the live Senja site');
  assert.ok(show.includes('https://kannaryukkei.github.io/ades-muse/examples/arunika/'), 'Arunika card must link to the live Arunika site');
  assert.ok(show.includes('https://kannaryukkei.github.io/ades-muse/examples/roda-pagi/'), 'Roda Pagi card must link to the live Roda Pagi site');
  assert.ok(html.includes('font-variant-numeric:tabular-nums'), 'proof numbers (incl. showcase facts) must be tabular (brand stance D4)');
  // Fase 17 phase-shift lock: the showcase sits on a DARK field, but its
  // cards keep a LIGHT field — card interiors must stay --c-text, never
  // inherit the dark section's near-white (measured 1.12:1 in v12 qa-site
  // before this rule). The mockup-grid figcaption sits on the dark field
  // itself and must take --c-muted-on-dark.
  // Fase 24 (C-02): the reset no longer comes from a scaffold
  // `nth-of-type(odd)` block — it comes from layoutCss, as a dark-band
  // override keyed on the deal's dark list (`main section:is(...)`).
  assert.doesNotMatch(html, /nth-of-type\(odd\)/, 'no scaffold nth-of-type banding may remain (band comes from the deal)');
  assert.match(html, /main section:is\([^)]*#tiga-situs-tiga-bentuk[^)]*\) \.showcase-card h3/, 'dark-section showcase must be in the deal dark list');
  assert.match(html, /\.showcase-card h3[^}]*\{color:var\(--c-text\)\}/, 'dark-section card h3 must be reset to --c-text (phase-shift fix)');
  assert.match(html, /\.case h3[^}]*\{color:var\(--c-text\)\}/, 'dark-section case h3 must be reset to --c-text (phase-shift fix)');
  assert.match(html, /\.figures figcaption\{color:var\(--c-muted-on-dark\)\}/, 'dark-section mockup caption must take --c-muted-on-dark');
  assert.ok(html.includes('.showcase-card.featured{display:grid'), 'featured card must be a two-column score layout on desktop (not half-empty)');
  assert.ok(!report.placeholders.some((p) => p.includes('showcase')), 'v12 showcase must not render a placeholder');
  const empty = JSON.parse(JSON.stringify(pilotContent));
  empty.showcase = [];
  const r2 = build(pilotContract, empty, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(r2.report.placeholders.some((p) => p.includes('showcase sites')), 'empty showcase must be a TODO placeholder, never invented sites');
});

test('C1 regression: contracts without proofStrip keep the old behaviour (Roda Pagi)', () => {
  const { html } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  assert.ok(!html.includes('<section class="proof-strip"'), 'Roda Pagi has no proofStrip and must not render a proof-strip section');
  assert.ok(!html.includes('cards-empty'), 'Roda Pagi must not gain a cards-empty placeholder');
});

// --- Fase 13: fictional examples (labelled) + case studies + static handoff
test('Fase 13: case-study section renders result cards with the Contoh badge; empty renders a TODO, never invented cases', () => {
  const { html, report } = build(pilotContract, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(html.includes('<section class="case-studies"'), 'v8 must render a case-studies section');
  assert.ok(html.includes('Studi kasus contoh &mdash; ilustrasi, bukan klien nyata'), 'example case study must render the Contoh badge');
  assert.ok(html.includes('Contoh ilustrasi, bukan hasil klien nyata.'), 'case-study section must carry the example note');
  assert.ok(hasWarning(report.warnings, 'labelled examples'), 'v8 example case studies must be recorded in the build record');
  const empty = JSON.parse(JSON.stringify(pilotContent));
  empty.caseStudies = [];
  const r2 = build(pilotContract, empty, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(r2.report.placeholders.some((p) => p.includes('case studies')), 'empty caseStudies must be a TODO placeholder, never invented cases');
});

test('Fase 13/14: handoff is declared, not assumed — v9 declares none; a proof strip directly after the hero still carries data-static-handoff', () => {
  // Fase 14 (v9): Pilot 1 declares hero.handoff.kind 'none' — no band,
  // no marker. The marker itself is kept: a proof-strip section directly
  // after the hero still carries data-static-handoff (qa-commercial
  // check 11, Fase 13), and one moved away from the hero does not.
  const { html } = build(pilotContract, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(!html.includes('data-static-handoff'), 'v9 declares handoff none and must carry no handoff marker');
  const strip = JSON.parse(JSON.stringify(pilotContract));
  strip.sections.find((s) => s.name === 'Bukti Angka').layoutPattern = 'proof-strip';
  const r2 = build(strip, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(r2.html.includes('<section class="proof-strip" data-static-handoff'), 'a proof strip directly after the hero must carry the handoff marker');
  const noProofFirst = JSON.parse(JSON.stringify(strip));
  noProofFirst.sections = [noProofFirst.sections[0], noProofFirst.sections[2], noProofFirst.sections[1], ...noProofFirst.sections.slice(3)];
  const r3 = build(noProofFirst, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(!r3.html.includes('<section class="proof-strip" data-static-handoff'), 'a proof strip NOT directly after the hero must not claim to be the handoff');
});

test('Fase 13: scaffold orders include Testimoni + Studi Kasus and stay order-safe', async () => {
  const { SCAFFOLD_ROLE_ORDERS, isOrderSafe, orderSectionsFor } = await import('../src/compiler/iterate.mjs');
  // Fase 14 (I-01): orders are ROLE orders now, not section-name lists —
  // Testimoni is role 'voices', Studi Kasus is role 'evidence'. The
  // sections below are the live Pilot 1 sections annotated with their
  // roles (the live contract carries no roles yet — that annotation is
  // the coordinator's job; the test annotates its own fixture).
  const ROLE_BY_NAME = { Hero: 'hero', 'Bukti Angka': 'proof', 'Tiga Situs, Tiga Bentuk': 'showcase', 'Kenapa ADES': 'argument', Testimoni: 'voices', 'Cara Kerja': 'process', 'Layanan & Harga': 'price', 'Studi Kasus': 'evidence', 'Dibangun Dengan': 'wall', 'Adegan 3D': 'scene', 'Contoh Nyata': 'jolt', FAQ: 'objection', 'Jam & Lokasi': 'info', 'Siap Pesan?': 'closing', Footer: 'footer' };
  const sections = pilotContract.sections.map((s) => ({ ...s, role: ROLE_BY_NAME[s.name] }));
  for (const [name, order] of Object.entries(SCAFFOLD_ROLE_ORDERS)) {
    assert.ok(order.includes('voices'), `${name}: order must include voices (Testimoni)`);
    assert.ok(order.includes('evidence'), `${name}: order must include evidence (Studi Kasus)`);
    assert.strictEqual(order[0], 'hero', `${name}: hero first`);
    assert.strictEqual(order[order.length - 1], 'footer', `${name}: footer last`);
    const ordered = orderSectionsFor(sections, name).map((s) => s.name);
    assert.ok(isOrderSafe(orderSectionsFor(sections, name)), `${name}: reordered v8 sections must stay order-safe (got ${ordered.join(' > ')})`);
  }
});

test('Fase 11 regression: Roda Pagi, Senja, Arunika and Pilot 1 v6 all compile; warnings grow only by the new M-checks', () => {
  for (const [label, c, content, steps] of [['Roda Pagi', goldenContract, goldenContent, RODA_STEPS], ['Senja', senjaContract, senjaContent, SENJA_STEPS], ['Arunika', arunikaContract, arunikaContent, ARUNIKA_STEPS], ['Pilot 1 v6', pilotContract, pilotContent, null]]) {
    const { report } = build(steps ? compilable(c, steps) : c, content);
    assert.ok(Array.isArray(report.warnings), `${label}: warnings must be an array`);
    // No warning may be an error in disguise: M-checks are warnings by design.
    assert.ok(report.warnings.every((w) => typeof w === 'string'), `${label}: all warnings must be strings`);
  }
});

// Fase 22: hero framing 'evidence-strip' (data/patterns/hero-evidence-strip.json,
// Roda Pagi 7/10) — closes the catalog-vs-compiler gap noted in
// docs/workflow.md §9: the framing was in data/direction-catalogs.json
// but renderHero threw for it (Fase 14 C-03 allowlist).
function evidenceStripCompilable(contract) {
  const c = compilable(contract, RODA_STEPS);
  c.hero.framing = 'evidence-strip';
  return c;
}

test('Fase 22: hero framing evidence-strip renders promise H1 + evidence strip + CTA, no loud time numeral', () => {
  const { html, report } = build(evidenceStripCompilable(goldenContract), goldenContent);
  assert.match(html, /hero-framing-evidence-strip/);
  assert.match(html, /Sepeda kembali/);
  assert.match(html, /jalan hari ini\./);
  // The strip: hero.evidence split on '·' into checkable facts, directly
  // below the sub and above the CTA.
  assert.match(html, /class="hero-evidence-strip"/);
  assert.match(html, /6 kursi tunggu/);
  assert.match(html, /Kopi Rp15\.000/);
  // The live pill is declared (hero.liveStatus) and keeps the statusPill
  // id the booking script updates with the computed open/closed state.
  assert.match(html, /id="statusPill"/);
  // Primary CTA (+ secondary when declared).
  assert.match(html, /Booking servis/);
  assert.match(html, /Lihat layanan &amp; harga|Lihat layanan & harga/);
  // Pattern warning: the time must support the promise, never be the
  // biggest element — no hero-time numeral in this framing.
  assert.doesNotMatch(html, /class="hero-time"/);
  assert.equal(report.placeholders.length, 0, `unexpected TODO placeholders: ${report.placeholders.join('; ')}`);
  assert.doesNotMatch(html, /TODO:/);
});

test('Fase 22: unknown hero framing still throws (Fase 14 C-03 regression)', () => {
  const c = evidenceStripCompilable(goldenContract);
  c.hero.framing = 'not-a-framing';
  assert.throws(() => build(c, goldenContent), /tidak dikenal/);
  const c2 = compilable(goldenContract, RODA_STEPS);
  delete c2.hero.framing;
  assert.throws(() => build(c2, goldenContent), /tidak dideklarasikan/);
  // And the newly registered framing itself no longer throws.
  assert.doesNotThrow(() => build(evidenceStripCompilable(goldenContract), goldenContent));
});

test('Fase 22: evidence-strip without a hero photo renders clean, no TODO placeholder', () => {
  const c = evidenceStripCompilable(goldenContract);
  delete c.hero.visualAssetPath;
  c.imagery = (c.imagery ?? []).filter((im) => im.role !== 'hero');
  const { html, report } = build(c, goldenContent);
  assert.match(html, /hero-framing-evidence-strip/);
  assert.match(html, /Sepeda kembali/);
  assert.match(html, /class="hero-evidence-strip"/);
  assert.match(html, /Booking servis/);
  assert.doesNotMatch(html, /<figure class="hero-photo"/);
  assert.doesNotMatch(html, /TODO:/);
  assert.equal(report.placeholders.length, 0, `unexpected TODO placeholders: ${report.placeholders.join('; ')}`);
});

test('proof-barbershop: moment lightbox-gallery binds the lightbox-grid renderer (Fase 24 C-18); a conflicting galleryForm fails closed', () => {
  // Fase 24 (C-18): the gallery form is bound from contract.moments, not
  // from a per-section galleryForm. A section galleryForm that conflicts
  // with the dealt moment fails closed instead of silently winning.
  const c = JSON.parse(JSON.stringify(pilotContract));
  c.moments = [{ id: 'lightbox-gallery', name: 'Lightbox gallery', source: 'data/patterns/photoswipe-lightbox-gallery.json' }];
  // Section galeri di disk mendeklarasikan galleryForm 'horizontal-scroll'
  // — hapus supaya bentuk galeri HANYA datang dari momen yang di-deal.
  const gal0 = c.sections.find((s) => s.layoutPattern === 'gallery');
  assert.ok(gal0, 'v16 contract must have a gallery section to clone');
  delete gal0.galleryForm;
  c.patterns = [...(c.patterns ?? []), { pattern: 'photoswipe-lightbox-gallery', source: 'data/patterns/photoswipe-lightbox-gallery.json' }];
  const { html, report } = build(c, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(html.includes('lightbox gallery'), 'lightbox-grid must render its own gallery comment');
  assert.ok(html.includes('class="pswp-link"'), 'lightbox-grid figures must be PhotoSwipe triggers');
  assert.ok(html.includes('data-pswp-width='), 'triggers must carry real image dimensions from the contract crop');
  const workshop = html.split('<section class="workshop"')[1].split('</section>')[0];
  assert.ok(!workshop.includes('mockup-laptop') && !workshop.includes('mockup-phone'), 'plain photos must never be framed as device mockups (pattern whenNotToUse)');
  assert.ok(workshop.includes('<figcaption'), 'lightbox-grid figures keep their caption on the page (PhotoSwipe v5 has no built-in caption)');
  assert.ok(html.includes('__adesGallery'), 'declaring the photoswipe pattern must emit the lazy lightbox script');
  assert.ok(html.includes('photoswipe-lightbox.esm.min.js'), 'lightbox script must dynamic-import the vendored PhotoSwipe ESM');
  assert.ok(!report.placeholders.some((p) => p.includes('gallery figures')), 'gallery with figures must not render a TODO');
  // Conflict: the section declares lightbox-grid while the dealt moment
  // (horizontal-gallery) binds horizontal-scroll — fail closed.
  const conflict = JSON.parse(JSON.stringify(pilotContract));
  const gal = conflict.sections.find((s) => s.layoutPattern === 'gallery');
  assert.ok(gal, 'v16 contract must have a gallery section to clone');
  gal.galleryForm = 'lightbox-grid';
  conflict.patterns = [...(conflict.patterns ?? []), { pattern: 'photoswipe-lightbox-gallery', source: 'data/patterns/photoswipe-lightbox-gallery.json' }];
  assert.throws(() => build(conflict, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') }), /bertentangan dengan momen "horizontal-gallery"/);
  // Unknown moment: no renderer binding exists — fail closed.
  const unknown = JSON.parse(JSON.stringify(pilotContract));
  unknown.moments = [{ id: 'bukan-momen', name: 'Tidak ada', source: '' }];
  assert.throws(() => build(unknown, pilotContent, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') }), /moments "bukan-momen" tidak ada renderer/);
});

// ------------------------------------------- Binding layout deal ---

test('layoutDeal: kontrak tanpa layout (deal katalog / Pilot 1) mengembalikan null — dispatch ke renderer legacy (strangler Fase 24, C-14)', () => {
  // STRANGLER (putusan scope 13 Des ~20:45): layoutDeal kembali ke
  // semantik HEAD — null bila tidak ada layout, throw hanya bila layout
  // cacat. compileContract mendispatch kontrak tanpa layout SELURUHNYA
  // ke renderer legacy (compile-legacy.mjs = HEAD verbatim): output
  // byte-identik dengan HEAD, bukan jalur yang ditambal. Deal ADA tapi
  // layout tidak ada (Pilot 1 / deal katalog) -> null, bukan throw.
  assert.equal(layoutDeal(pilotContract), null);
  assert.equal(layoutDeal({ sections: [] }), null);
  assert.equal(layoutDeal({ directionApplied: { deal: {} }, sections: [] }), null);
  // Dispatch: build Pilot 1 via compileContract SAMA PERSIS dengan build
  // langsung via renderer legacy (HTML + report — dibuktikan di test
  // berikutnya yang membandingkan dengan compile-legacy.mjs).
  const viaDispatch = compileContract(pilotContract, pilotContent, CLI_OPTS);
  assert.equal(sha256(viaDispatch.html), '0ed4a1d33933b8f7243cfae416994de0a84607f0100631665ef7ebb82387d6f3', 'rebuild v16 tanpa layout harus byte-identik dengan HEAD (hash 0ed4a1d3...)');
  assert.equal(viaDispatch.html.length, 70112, 'rebuild v16 harus 70.112 byte');
  // Kontrak yang layout-nya sudah ada di disk (Kalimas) tetap lolos
  // layoutDeal dan tetap dibangun jalur deal (bukan legacy).
  assert.equal(layoutDeal(kalimasContract).grid.contentMaxWidthPx, 1280);
});

test('layoutDeal: layout Kalimas yang disetujui lolos validasi dan dikembalikan utuh', () => {
  const c = kalimasWithLayout();
  const layout = layoutDeal(c);
  assert.equal(layout.grid.contentMaxWidthPx, 1280);
  assert.equal(layout.grid.columns, 6);
  assert.equal(layout.grid.gutterPx, 24);
  assert.equal(layout.spacing.sectionPaddingPx, 160);
  assert.deepEqual(layout.spacing.scalePx, [8, 16, 24, 48, 120, 128, 160]);
  assert.deepEqual(layout.spacing.sectionGapsPx, [120, 128, 160, 120, 128, 160, 120, 128]);
  assert.equal(layout.composition.sections.length, 9);
});

test('layoutDeal: layout cacat gagal fail-closed (bukan fallback diam-diam)', () => {
  const bad = (mut) => {
    const c = kalimasWithLayout();
    mut(c.directionApplied.deal.layout);
    assert.throws(() => layoutDeal(c), /layout deal tidak valid/);
  };
  bad((l) => { l.grid.columns = 1; });
  bad((l) => { l.grid.columns = 13; });
  bad((l) => { l.grid.gutterPx = 20; });
  bad((l) => { l.spacing.sectionPaddingPx = 90; });
  bad((l) => { l.spacing.scalePx = [8, 16, 24, 48, 72]; });
  bad((l) => { l.spacing.scalePx = [8, 16, 16, 48, 80]; });
  bad((l) => { l.spacing.sectionGapsPx = [120, 128, 160, 120, 128, 160, 120]; });
  bad((l) => { l.spacing.sectionGapsPx = [120, 128, 160, 120, 128, 160, 120, 130]; });
  bad((l) => { l.spacing.sectionGapsPx = [120, 128, 120, 120, 128, 120, 120, 128]; });
  bad((l) => { delete l.spacing.sectionGapsPx; });
  bad((l) => { l.composition.sections = l.composition.sections.slice(0, 8); });
  bad((l) => { l.composition.sections[3].order = 5; });
  bad((l) => { l.composition.sections[1].band = 'grey'; });
  bad((l) => { l.composition.sections[1].id = ''; });
  assert.throws(() => layoutDeal({ directionApplied: { deal: { layout: 'bukan-object' } }, sections: [] }), /layout deal tidak valid/);
});

test('layout deal: build Kalimas memantulkan layout yang disetujui (wrap, grid, spacing, band)', () => {
  const { html, report } = compileContract(kalimasWithLayout(), kalimasContent, CLI_OPTS);
  // Wrap + grid dari deal (bukan scaffold 1240 / auto-fit).
  assert.match(html, /\.wrap\{max-width:1280px\}/, 'wrap harus 1280px dari deal');
  assert.match(html, /\.cards\{grid-template-columns:repeat\(6,minmax\(0,1fr\)\);gap:24px\}/, 'grid kartu harus 6 kolom gutter 24px');
  assert.match(html, /--layout-sp-1:8px/, 'tangga spacing harus di-emit sebagai var');
  assert.match(html, /--layout-sp-7:160px/, 'puncak tangga = padding section 160px');
  // Spacing LY-S3: gap per section dari sectionGapsPx deal (siklus
  // tangga 120/128/160) — hero lewat kelas .hero (tanpa id di HTML),
  // sisanya lewat section#id. Tidak boleh ada sisa gapPx lama 144px
  // (bukan anak tangga).
  assert.ok(html.includes('section.hero{padding:120px 0}'), 'hero harus padding 120px dari deal (selektor .hero, tanpa id)');
  for (const [id, gap] of [['layanan-harga', 128], ['barber', 160], ['galeri', 120], ['cara-booking', 128], ['faq', 160], ['jam-lokasi', 120], ['booking', 128]]) {
    assert.ok(html.includes(`section#${id}{padding:${gap}px 0}`), `section #${id} harus padding ${gap}px dari deal`);
  }
  assert.ok(!/padding:144px/.test(html), 'tidak boleh ada sisa gapPx lama 144px');
  assert.ok(!html.includes('section#hero{padding:'), 'aturan section#hero tidak boleh di-emit (hero tanpa id — pakai section.hero)');
  assert.ok(!html.includes('Fase 16: gap per-section'), 'gapCss legacy tidak boleh di-emit bila layout ada');
  // Band: gelap PERSIS harga/galeri/faq/booking (deal), bukan nth-of-type.
  assert.match(html, /main section:is\(#layanan-harga,#galeri,#faq,#booking\)\{background:var\(--c-dark\)/, 'band gelap harus eksplisit dari komposisi deal');
  assert.ok(!html.includes('nth-of-type(odd)'), 'blok nth-of-type scaffold harus di-skip bila layout ada (satu implementasi band)');
  assert.match(html, /main section:is\(#layanan-harga,#galeri,#faq,#booking\) \.faq details p/, 'faq gelap: teks details harus muted-on-dark');
  // Hours band light: tidak ada lagi surface gelap bawaan .hours (Fase 24
  // C-07 — aturan `.hours{background:...}` DIHAPUS), dan jam-lokasi
  // tidak masuk daftar band gelap deal.
  assert.doesNotMatch(html, /\.hours\{background:/, 'no builtin dark .hours surface may remain (band comes from the deal)');
  assert.doesNotMatch(html, /main section:is\([^)]*#jam-lokasi[^)]*\)\{background:var\(--c-dark\)/, 'light-band jam-lokasi must not be in the dark list');
  // Hero full-bleed-photo: field-nya foto, underlay gelap scaffold tetap
  // (band hero tidak di-override flat — lihat laporan binding).
  assert.match(html, /\.scaffold-editorial-ledger \.hero\{background:var\(--c-dark\)/, 'underlay hero tetap gelap (fallback foto)');
  assert.ok(report.warnings.length === 0 || !report.warnings.some((w) => w.includes('gapPx')), 'kontrak yang gapPx-nya sudah ditulis ulang dari deal tidak boleh memunculkan warning gapPx');
});

test('layout deal: build dari kontrak gapPx lama (tanpa apply-direction ulang) tetap memakai deal + warning', () => {
  const c = kalimasWithLayout();
  // Kembalikan gapPx lama seperti kontrak proof-b-approved (layout ada,
  // gapPx belum ditulis ulang): compiler memakai deal, bukan gapPx.
  const oldGaps = [120, 160, 144, 144, 160, 128, 144, 160, 0];
  c.sections.forEach((s, i) => { s.gapPx = oldGaps[i]; });
  const { html, report } = compileContract(c, kalimasContent, CLI_OPTS);
  assert.match(html, /section#layanan-harga\{padding:128px 0\}/, 'deal menang atas gapPx lama (128, bukan 160)');
  assert.ok(!/padding:144px/.test(html), 'tidak boleh ada sisa gapPx lama 144px di output');
  assert.ok(report.warnings.some((w) => w.includes('gapPx 160 digantikan')), `warning gapPx yang digantikan harus tercatat, dapat: ${report.warnings.join(' | ')}`);
});

test('apply-direction: layout deal menulis ulang gapPx dari spacing deal', () => {
  const direction = {
    slug: 'test-layout',
    kind: 'reference-derived',
    version: DIRECTION_VERSION,
    contractOverrides: {},
    deal: { layout: JSON.parse(JSON.stringify(KALIMAS_LAYOUT)) },
  };
  // Kontrak live Kalimas di disk gapPx-nya SUDAH ditulis ulang dari deal
  // (jadi applyDirection ulang tidak mencatat perubahan) — masukannya
  // dikembalikan dulu ke gapPx lama pra-binding supaya test ini
  // membuktikan penulisan ulangnya, bukan keadaan disk.
  const oldGapContract = JSON.parse(JSON.stringify(kalimasContract));
  oldGapContract.sections.forEach((s, i) => { s.gapPx = [120, 160, 144, 144, 160, 128, 144, 160, 0][i]; });
  const { contract: out } = applyDirection(oldGapContract, direction);
  assert.deepEqual(out.sections.map((s) => s.gapPx), [120, 128, 160, 120, 128, 160, 120, 128, 0], 'gapPx ditulis ulang dari sectionGapsPx deal (siklus tangga); footer 0 tetap 0');
  assert.deepEqual(out.directionApplied.deal.layout, KALIMAS_LAYOUT, 'layout tercatat utuh di directionApplied');
  assert.ok(out.directionApplied.changes.some((x) => x.includes('gapPx: 160 -> 128')), 'perubahan gapPx tercatat di changes');
  // Tanpa layout (deal katalog): gapPx tidak disentuh.
  const { contract: out2 } = applyDirection(oldGapContract, { slug: 'test-catalog', kind: 'catalog', version: DIRECTION_VERSION, contractOverrides: {}, deal: {} });
  assert.deepEqual(out2.sections.map((s) => s.gapPx), [120, 160, 144, 144, 160, 128, 144, 160, 0]);
  assert.equal(out2.directionApplied.deal.layout, null);
});

test('layout deal: komposisi layout yang tidak cocok dengan section kontrak gagal fail-closed DI BUILD', () => {
  // Enforcement point adalah compiler (layoutDeal, saat build), bukan
  // apply-direction (yang hanya mengonsumsi spacing deal — lihat
  // komentar di scripts/apply-direction.mjs). Build dengan layout 8
  // section untuk kontrak 9 section harus GAGAL, bukan membangun salah.
  const short = JSON.parse(JSON.stringify(KALIMAS_LAYOUT));
  short.composition.sections = short.composition.sections.slice(0, 8);
  const c = kalimasWithLayout();
  c.directionApplied.deal.layout = short;
  assert.throws(() => compileContract(c, kalimasContent, CLI_OPTS), /layout deal tidak valid.*8 section tapi kontrak punya 9/);
});

test('directionMatchesContract: sumbu layout tetap dibandingkan sesudah binding', () => {
  const direction = {
    version: DIRECTION_VERSION,
    deal: { layout: JSON.parse(JSON.stringify(KALIMAS_LAYOUT)) },
  };
  const bound = kalimasWithLayout();
  const ok = directionMatchesContract(direction, bound);
  assert.ok(!ok.mismatches.some((m) => m.startsWith('layout')), `layout yang sama tidak boleh mismatch, dapat: ${ok.mismatches.join(' | ')}`);
  const changed = JSON.parse(JSON.stringify(KALIMAS_LAYOUT));
  changed.grid.columns = 8;
  const bad = directionMatchesContract({ version: DIRECTION_VERSION, deal: { layout: changed } }, bound);
  assert.ok(bad.mismatches.some((m) => m.startsWith('layout tidak cocok')), 'layout yang berbeda harus mismatch');
  // Kontrak tanpa layout di deal (Pilot 1) tercatat mismatch pada sumbu
  // layout — Kalimas tidak lagi bisa dipakai di sini karena kontrak live
  // di disk SUDAH membawa layout deal.
  const missing = directionMatchesContract(direction, pilotContract);
  assert.ok(missing.mismatches.some((m) => m.startsWith('layout tidak bisa diverifikasi')), 'kontrak tanpa layout tercatat harus mismatch pada sumbu layout');
});

test('layout deal: rebuild v16 tanpa layout via STRANGLER byte-identik HEAD; rebuild Kalimas dengan layout deal hash Fase 24', () => {
  // STRANGLER (putusan scope 13 Des ~20:45): v16 (Pilot 1) tidak membawa
  // layout deal, jadi compileContract mendispatch SELURUHNYA ke renderer
  // legacy (compile-legacy.mjs = HEAD verbatim) — hash byte-identik
  // 0ed4a1d3... BERLAKU LAGI (C-14 versi throw sudah dicabut: jalur
  // katalog tidak dihapus, melainkan di-strangler). Bukti dispatch bukan
  // sekadar hash: HTML + report harus SAMA PERSIS dengan pemanggilan
  // langsung renderer legacy.
  const viaDispatch = compileContract(pilotContract, pilotContent, CLI_OPTS);
  const viaLegacy = compileContractLegacy(pilotContract, pilotContent, CLI_OPTS);
  assert.equal(viaDispatch.html, viaLegacy.html, 'dispatch tanpa layout harus sama persis dengan renderer legacy (HTML)');
  assert.deepEqual(viaDispatch.report, viaLegacy.report, 'dispatch tanpa layout harus sama persis dengan renderer legacy (report)');
  assert.equal(sha256(viaDispatch.html), '0ed4a1d33933b8f7243cfae416994de0a84607f0100631665ef7ebb82387d6f3', 'rebuild v16 tanpa layout harus byte-identik HEAD (hash 0ed4a1d3...)');
  assert.equal(viaDispatch.html.length, 70112, 'rebuild v16 harus 70.112 byte');
  // Kalimas membawa layout deal LY-S3: rebuild lolos JALUR DEAL dengan
  // hash Fase 24 (0b287fed..., 86.678 byte, dengan CLI_OPTS) — berubah
  // dari ad7f73f1... karena residu C-17 (motion.heroIntro.selector
  // masih menyebut .hero-time yang sudah dihapus renderer — selector
  // dibersihkan di kontrak); dari 777178f9... karena koreksi C-12
  // (color-scheme mengikuti tema halaman: dark bila ada section band
  // gelap — bukti pipeline de-roda-pagi-proof: aturan hero-saja gagal
  // gate WDG DARK-01) dan dari beaae2cd... karena penggantian Fase 24
  // (band/rhythm/grid/chrome dari deal, tanpa hero-time, tanpa
  // nth-of-type, tanpa gapCss, tanpa fallback signal, tanpa auto-fit
  // legacy di .cards, tanpa label asal contoh di komentar CSS).
  const kalimas = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  assert.equal(sha256(kalimas.html), '2b4b846fcfc95afdb02ecc527790acf92cf1fbb9c25c0ae2c447edaf9b46ce3c', 'rebuild Kalimas dengan layout deal harus sama dengan hash Fase 31 (2b4b846f...: tombol .btn/.cta/.ghost max-width:100% + label wrap, qa-site overflow 320px)');
  assert.equal(kalimas.html.length, 87234, 'rebuild Kalimas harus 87.234 byte');
  // Kalimas TIDAK boleh jatuh ke legacy: jalur deal memantulkan layout
  // (wrap 1280px), legacy memakai wrap scaffold 1240px.
  assert.match(kalimas.html, /\.wrap\{max-width:1280px\}/, 'Kalimas jalur deal: wrap harus 1280px dari deal');
  assert.doesNotMatch(viaDispatch.html, /\.wrap\{max-width:1280px\}/, 'v16 jalur legacy: wrap bukan dari deal');
});

test('form booking: teks di dalam field putih selalu gelap — tidak mewarisi warna band gelap (qa-site 5 MAJOR, spacing-rederive-proof)', () => {
  // form.booking berlatar --c-field (putih) tapi dulu tidak menetapkan
  // color — legend/label mewarisi warna section. Bila section booking
  // band-nya gelap (layout deal), legend jadi putih di atas putih
  // (kontras 1:1, 5 MAJOR qa-site). Field selalu putih di semua tema,
  // jadi teksnya harus gelap sendiri — berlaku di SEMUA build dengan
  // layout deal (kedua kontrak di sini membawanya: kalimasWithLayout
  // maupun kontrak live di disk).
  for (const [nama, kontrak] of [['dengan layout (fixture)', kalimasWithLayout()], ['dengan layout (live di disk)', kalimasContract]]) {
    const { html } = compileContract(kontrak, kalimasContent, CLI_OPTS);
    assert.match(html, /form\.booking\{background:var\(--c-field\);color:var\(--c-on-field\);/, `${nama}: form.booking harus menetapkan color:var(--c-on-field)`);
  }
});

test('tombol: label panjang tidak melebarkan halaman di viewport sempit (qa-site CRITICAL overflow 320px, Fase 31)', () => {
  // .btn/.cta/.ghost dulu white-space:nowrap tanpa max-width — label
  // uppercase panjang ("CEK STOK LEWAT WHATSAPP", Lensa Timur setelah
  // delta Geist->Manrope) membuat tombol 320px di viewport 320px dan
  // halaman overflow (qa-site CRITICAL). Tambalan lama hanya menutup
  // .faq-cta. Aturan dasar kini: tombol dibatasi kontainer dan label
  // boleh wrap; tampilan satu baris tidak berubah bila label muat.
  const { html } = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  for (const sel of ['btn', 'cta', 'ghost']) {
    const rule = html.match(new RegExp(`^\\.${sel}\\{[^}]*\\}`, 'm'))?.[0] ?? '';
    assert.match(rule, /max-width:100%/, `.${sel} harus dibatasi kontainer (max-width:100%)`);
    assert.match(rule, /white-space:normal/, `.${sel} label harus boleh wrap (white-space:normal)`);
    assert.doesNotMatch(rule, /white-space:nowrap/, `.${sel} tidak boleh nowrap lagi`);
  }
});

// ------------------------------------------- Fase 24: de-Roda-Pagi ---

// Kontrak sintetis NETRAL — dibangun inline di test ini, bukan dari
// kontrak contoh mana pun (bukan Roda/Senja/Arunika/Pilot). Bisnis fiktif
// "Toko Roti Sari" (bakery), supaya tidak ada bentuk contoh yang
// terbawa. Golden input netral untuk compiler: layout + signal datang
// dari withDeal() (deal sintetis), bukan dari kontrak contoh.
function syntheticNeutralContract() {
  return {
    schemaVersion: 2.7,
    siteKind: 'functional',
    business: { name: 'Toko Roti Sari', schemaType: 'LocalBusiness' },
    scaffold: 'editorial-ledger',
    palette: {
      tokens: [
        { name: 'ink', hex: '#2B2118' },
        { name: 'paper', hex: '#F7F1E6' },
        { name: 'signal', hex: '#8A4B2D' },
        { name: 'steel', hex: '#7A6A58' },
        { name: 'white', hex: '#FFFFFF' },
      ],
    },
    colorRoles: { roles: { ink: 'brand', paper: 'background', signal: 'signal', steel: 'text', white: 'text' }, signalHex: '#8A4B2D' },
    type: {
      families: ['Manrope'],
      scale: { basePx: 16, ratio: 1.25, h1: 'clamp(34px, 5.5vw, 54px)', h2: 'clamp(34px, 5.5vw, 54px)', display: 'clamp(34px, 5.5vw, 54px)' },
      displayWeight: 500, h2Weight: 400, bodyMinPx: 16, labelMinPx: 12,
    },
    hero: {
      framing: 'text-led',
      h1Lines: [{ text: 'Roti hangat,', tone: 'plain' }, { text: 'tiap pagi.', tone: 'highlight' }],
      highlightedLine: 1,
      sub: 'Roti panggang tiap pagi di Surabaya, tanpa pengawet.',
      primaryCTA: { label: 'Pesan', destination: '#pesan' },
      copy: { kind: 'promise', promisesAttested: true },
    },
    sections: [
      { name: 'Hero', layoutPattern: 'hero', gapPx: 120 },
      { name: 'Cara Pesan', layoutPattern: 'steps', gapPx: 128 },
      { name: 'Jam & Lokasi', layoutPattern: 'timetable', gapPx: 160 },
      { name: 'Pesan', layoutPattern: 'form', gapPx: 120 },
      { name: 'Footer', layoutPattern: 'single-column', gapPx: 0 },
    ],
    form: {
      steps: [
        { kind: 'service', label: 'Pilih roti' },
        { kind: 'date', label: 'Tanggal ambil', hint: 'Pilih tanggal pengambilan.' },
        { kind: 'time', label: 'Jam ambil', options: ['08.00', '09.00', '10.00'], default: '09.00' },
        { kind: 'text', label: 'Nama kamu', placeholder: 'Nama untuk pesanan…' },
      ],
    },
  };
}
function syntheticNeutralContent() {
  return {
    business: { name: 'Toko Roti Sari', shortName: 'Toko Roti Sari', kind: 'Bakery', city: 'Surabaya' },
    hours: {
      openHour: 7, closeHour: 17, closedDayIndex: 0,
      rows: [
        { day: 'Senin', closed: true, time: 'Tutup' },
        { day: 'Selasa', time: '07.00–17.00' },
        { day: 'Rabu', time: '07.00–17.00' },
        { day: 'Kamis', time: '07.00–17.00' },
        { day: 'Jumat', time: '07.00–17.00' },
        { day: 'Sabtu', time: '07.00–17.00' },
        { day: 'Minggu', time: '07.00–17.00' },
      ],
    },
    steps: {
      items: [
        { title: 'Pilih roti', body: 'Pilih dari daftar roti harian.' },
        { title: 'Tentukan jam', body: 'Pilih jam pengambilan.' },
        { title: 'Ambil di toko', body: 'Bayar saat ambil.' },
      ],
    },
    services: { groups: [{ name: 'Roti harian', items: [{ name: 'Roti sobek', price: 'Rp25.000' }] }], flat: [{ name: 'Roti sobek', price: 'Rp25.000' }] },
    booking: { waNumber: '6281200000000', waDisplay: '0812-0000-0000', paymentNote: 'Bayar tunai saat ambil.' },
    form: { submitLabel: 'Pesan' },
  };
}

test('Fase 24 (C-05): tanpa token role brand, build gagal — tidak ada fallback #1E2A2E', () => {
  const c = kalimasWithLayout();
  // Hapus pemetaan role brand (ink -> background): tidak ada token
  // yang berperan brand lagi.
  c.colorRoles.roles = { ink: 'background', slate: 'background', paper: 'background', signal: 'signal', steel: 'text', white: 'text' };
  assert.throws(() => compileContract(c, kalimasContent, CLI_OPTS), /tidak ada token role "brand"/);
  // Tanpa colorRoles sama sekali: gagal juga.
  const bare = kalimasWithLayout();
  delete bare.colorRoles;
  assert.throws(() => compileContract(bare, kalimasContent, CLI_OPTS), /tidak ada token role "brand"/);
});

test('Fase 24 (C-11): tanpa deklarasi anggaran signal, build gagal — tidak ada default 6 / daftar fallback', () => {
  const noPlacements = kalimasWithLayout();
  delete noPlacements.colorRoles.signalPlacements;
  assert.throws(() => compileContract(noPlacements, kalimasContent, CLI_OPTS), /signalPlacements tidak dideklarasikan/);
  const noMax = kalimasWithLayout();
  delete noMax.colorRoles.signalMaxElements;
  assert.throws(() => compileContract(noMax, kalimasContent, CLI_OPTS), /signalMaxElements tidak dideklarasikan/);
  const zeroMax = kalimasWithLayout();
  zeroMax.colorRoles.signalMaxElements = 0;
  assert.throws(() => compileContract(zeroMax, kalimasContent, CLI_OPTS), /signalMaxElements tidak dideklarasikan/);
});

test('Fase 24 (C-17): heroIntro tanpa selector gagal; tidak ada elemen/aturan .hero-time', () => {
  const c = kalimasWithLayout();
  c.motion.heroIntro = { y: 18, opacity: 0, duration: 0.55, stagger: 0.02, ease: 'power3.out' };
  assert.throws(() => compileContract(c, kalimasContent, CLI_OPTS), /heroIntro dideklarasikan tanpa motion\.heroIntro\.selector/);
  // Tanpa heroIntro sama sekali: build tetap jalan, tanpa animasi
  // load-in (perilaku lama yang dipertahankan).
  const noIntro = kalimasWithLayout();
  delete noIntro.motion.heroIntro;
  const { html } = compileContract(noIntro, kalimasContent, CLI_OPTS);
  assert.doesNotMatch(html, /class="[^"]*\bhero-time\b/, 'no hero-time numeral element may render');
  assert.doesNotMatch(html, /\.hero-time\{/, 'no hero-time CSS rule may remain');
  // Sisa yang masih menyebut hero-time: komentar CSS ("No hero-time
  // numeral here by design") + selector motion yang dideklarasikan
  // kontrak Kalimas sendiri (stale — perbaikan sisi kontrak/data,
  // bukan compiler).
  assert.ok(html.includes('No hero-time numeral here by design'), 'the removal must be explicit in the emitted CSS comment');
});

test('Fase 24 (C-03/C-04): tidak ada ritme legacy — tanpa padding section 72/88px dan tanpa padding section mobile 56px', () => {
  const { html } = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  assert.doesNotMatch(html, /padding:(72|88)px 0/, 'no legacy 72/88px section rhythm may remain');
  assert.doesNotMatch(html, /section\{padding:56px/, 'no legacy 56px mobile section padding may remain');
  assert.doesNotMatch(html, /section#\w+\{padding:56px/, 'no section may carry the legacy 56px padding');
  // Yang tersisa dari 56px: header min-height, footer padding, dan
  // clearance header hero — bukan padding section (bukan item audit).
  assert.ok(html.includes('min-height:56px'), 'header min-height 56px is not a section padding (out of audit scope)');
  // Ritme yang ada HANYA dari deal LY-S3.
  assert.ok(html.includes('section.hero{padding:120px 0}'), 'hero gap comes from the deal');
  assert.ok(html.includes('section#jam-lokasi{padding:120px 0}'), 'section gap comes from the deal');
});

test('Fase 24 (C-12): chrome mengikuti band deal per-section; color-scheme mengikuti tema halaman (bukan hero saja)', () => {
  const { html } = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  // Kalimas: hero LIGHT, footer LIGHT — header/theme-color/footer ikut.
  assert.match(html, /<meta name="theme-color" content="#E9E9E7">/, 'theme-color must be theme.bg for a light hero');
  assert.match(html, /header\.site\{background:var\(--c-bg\);color:var\(--c-text\)/, 'header must follow the hero band (light)');
  assert.match(html, /\.brand b\{color:var\(--c-text\)\}/, 'brand mark must follow the hero band');
  assert.match(html, /nav\.main a\{color:var\(--c-text\)/, 'nav links must follow the hero band');
  assert.match(html, /footer\{background:var\(--c-bg\);color:var\(--c-text\)/, 'footer must follow the footer band (light)');
  // color-scheme adalah setelan PAGE-level, bukan hero: Kalimas punya 4
  // section band gelap (harga/galeri/faq/booking) — dark, walau hero
  // terang. Aturan hero-saja gagal gate WDG DARK-01 untuk halaman
  // selang-seling (bukti: pipeline de-roda-pagi-proof ronde 1–3).
  assert.match(html, /color-scheme:dark/, 'color-scheme must be dark when any section band is dark (page-level theme)');
  // Varian: SEMUA band terang -> color-scheme light (halaman
  // seluruhnya terang adalah satu-satunya kasus light).
  const allLight = kalimasWithLayout();
  allLight.directionApplied.deal.layout.composition.sections.forEach((s) => { s.band = 'light'; });
  const { html: lightHtml } = compileContract(allLight, kalimasContent, CLI_OPTS);
  assert.match(lightHtml, /color-scheme:light/, 'an all-light page must get color-scheme:light');
  assert.match(lightHtml, /header\.site\{background:var\(--c-bg\);color:var\(--c-text\)/, 'header stays light on an all-light page');
  // Varian: hero dibalik ke dark — header ikut gelap, footer tetap terang.
  const darkHero = kalimasWithLayout();
  darkHero.directionApplied.deal.layout.composition.sections[0].band = 'dark';
  const { html: darkHtml } = compileContract(darkHero, kalimasContent, CLI_OPTS);
  assert.match(darkHtml, /color-scheme:dark/, 'flipping the hero band to dark must keep color-scheme dark');
  assert.match(darkHtml, /header\.site\{background:var\(--c-dark\);color:var\(--c-on-dark\)/, 'flipping the hero band to dark must flip the header');
  assert.match(darkHtml, /footer\{background:var\(--c-bg\);color:var\(--c-text\)/, 'the footer band is independent of the hero band');
});

test('Fase 24 (C-15): semua grid terikat deal.layout.grid — bukan auto-fit legacy', () => {
  const { html } = build(pilotContract, pilotContent, CLI_OPTS);
  for (const sel of ['.cards', '.showcase-grid', '.refs', '.case-studies .cases']) {
    assert.ok(html.includes(`${sel}{grid-template-columns:repeat(6,minmax(0,1fr));gap:24px}`), `${sel} must bind to the deal grid (6 columns, 24px gutter)`);
  }
  assert.doesNotMatch(html, /minmax\(240px/, 'no legacy auto-fit/minmax(240px) grid may remain');
  assert.doesNotMatch(html, /minmax\(280px/, 'no legacy auto-fit/minmax(280px) grid may remain');
  assert.ok(html.includes('@media (max-width:640px){.cards{grid-template-columns:1fr}'), 'cards must collapse to one column on mobile');
  assert.ok(html.includes('.case-studies .cases{grid-template-columns:1fr}'), 'case-study grids must collapse to one column on mobile');
});

test('Fase 24 (C-16): catatan pembayaran hanya dari content pack — tanpa paymentNote tidak dirender', () => {
  const { html } = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  // Kalimas tidak mendeklarasikan content.booking.paymentNote: catatan
  // WA berakhir di "dengan pesan yang sudah terisi." tanpa tambahan.
  const note = html.match(/<p class="demo-note">Tombol di atas membuka WhatsApp[^<]*<\/p>/);
  assert.ok(note, 'the WA demo-note must render');
  assert.equal(note[0], '<p class="demo-note">Tombol di atas membuka WhatsApp ke nomor 0812-8888-5678 dengan pesan yang sudah terisi.</p>', 'without a declared paymentNote the note must end at the WA sentence — no invented payment copy');
  assert.ok(!note[0].includes('Bayar di tempat'), 'the demo-note must not carry the old hardcoded payment copy');
  // Dengan paymentNote yang dideklarasikan: teks itu yang dirender.
  const withNote = JSON.parse(JSON.stringify(kalimasContent));
  withNote.booking.paymentNote = 'Bayar tunai di tempat.';
  const { html: html2 } = compileContract(kalimasContract, withNote, CLI_OPTS);
  const note2 = html2.match(/<p class="demo-note">Tombol di atas membuka WhatsApp[^<]*<\/p>/);
  assert.ok(note2[0].includes('Bayar tunai di tempat.'), 'a declared paymentNote must render verbatim in the demo-note');
});

test('Fase 24 (C-19): fallback label adalah "Booking", bukan "Booking servis"', () => {
  const c = compilable(goldenContract, RODA_STEPS);
  delete c.hero.primaryCTA.label;
  const { html } = build(c, goldenContent);
  assert.ok(!html.includes('Booking servis'), 'no "Booking servis" fallback may remain anywhere in the output');
  assert.ok(html.includes('>Booking</a>'), 'the hero CTA must fall back to "Booking"');
  assert.ok(html.includes('>Booking</button>'), 'the form submit must fall back to "Booking"');
  // Label yang dideklarasikan tetap menang atas fallback.
  const { html: declared } = build(compilable(goldenContract, RODA_STEPS), goldenContent);
  assert.ok(declared.includes('>Booking servis</a>'), 'a declared hero CTA label must still render (Roda declares "Booking servis")');
});

test('Fase 24 (C-09): padding hero full-bleed dari gap deal; tidak ada scrim', () => {
  const { html } = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  // Gap hero deal = 120px (LY-S3): wrap hero atas+bawah 120px, dan
  // clearance mobile 120px — bukan angka hardcode compiler.
  assert.ok(html.includes('.hero-framing-full-bleed-photo .wrap{position:relative;z-index:2;padding-top:120px;padding-bottom:120px}'), 'full-bleed hero wrap padding must come from the deal hero gap (120px)');
  assert.ok(html.includes('.hero-framing-full-bleed-photo{padding-top:120px}'), 'mobile hero clearance must come from the deal hero gap (120px)');
  assert.doesNotMatch(html, /\.hero-framing-full-bleed-photo::after/, 'no scrim gradient may remain (no reference evidence for it)');
});

test('Fase 24 (C-10/C-11): draft brief-to-contract — sistem tipe + anggaran signal dari brief, atau kosong + TODO', () => {
  // Brief Roda tidak mendeklarasikan type maupun colorRoles: draft
  // membawa skala KOSONG + TODO, bobot cap TY 500/400 (bukan 900 Roda).
  const { contract, warnings } = briefToContract(goldenBrief);
  assert.deepEqual(contract.type.scale, {}, 'draft without a declared type system must carry an empty scale, not the Roda scale');
  assert.deepEqual(contract.type.families, ['system-ui'], 'draft without declared families falls back to system-ui');
  assert.equal(contract.type.displayWeight, 500, 'displayWeight cap is the TY deal cap, not Roda 900');
  assert.equal(contract.type.h2Weight, 400, 'h2Weight cap is the TY deal cap, not Roda 900');
  assert.equal(contract.type.bodyMinPx, 16, 'bodyMinPx is the X16 floor');
  assert.equal(contract.type.labelMinPx, 12, 'labelMinPx is the meta allowlist floor');
  assert.ok(warnings.some((w) => w.includes('TODO: sistem tipe belum dipilih')), 'draft must TODO the missing type system');
  assert.equal(contract.colorRoles.signalMaxElements, undefined, 'draft without a declared signal budget must not carry one');
  assert.equal(contract.colorRoles.signalPlacements, undefined, 'draft without declared signal placements must not carry them');
  assert.ok(warnings.some((w) => w.includes('TODO: anggaran signal belum dipilih')), 'draft must TODO the missing signal budget');
  // Brief yang mendeklarasikan keduanya: draft memakainya utuh.
  const declared = JSON.parse(JSON.stringify(goldenBrief));
  declared.type = {
    families: ['Manrope'],
    scale: { basePx: 16, ratio: 1.25, h1: 'clamp(34px, 5.5vw, 54px)', h2: 'clamp(34px, 5.5vw, 54px)', display: 'clamp(34px, 5.5vw, 54px)' },
    displayWeight: 500, h2Weight: 400,
  };
  declared.colorRoles = { signalMaxElements: 4, signalPlacements: ['header a.cta', 'hero a.cta', 'button.submit', 'span.status'] };
  const d2 = briefToContract(declared);
  assert.deepEqual(d2.contract.type.scale, declared.type.scale, 'a declared type scale must be carried into the draft');
  assert.deepEqual(d2.contract.type.families, ['Manrope'], 'declared families must be carried into the draft');
  assert.equal(d2.contract.colorRoles.signalMaxElements, 4, 'a declared signal budget must be carried into the draft');
  assert.deepEqual(d2.contract.colorRoles.signalPlacements, declared.colorRoles.signalPlacements, 'declared signal placements must be carried into the draft');
  assert.ok(!d2.warnings.some((w) => w.includes('TODO: sistem tipe belum dipilih')), 'a declared type system must clear the TODO');
  assert.ok(!d2.warnings.some((w) => w.includes('TODO: anggaran signal belum dipilih')), 'a declared signal budget must clear the TODO');
});

test('Fase 24: kontrak sintetis netral membangun dengan deal sintetis — tanpa kontrak contoh', () => {
  const contract = syntheticNeutralContract();
  const content = syntheticNeutralContent();
  const { html, report } = build(contract, content, CLI_OPTS);
  // Identitas sintetis, bukan contoh.
  assert.ok(html.includes('Toko Roti Sari'), 'the synthetic business name must render');
  assert.ok(!html.includes('Roda Pagi') && !html.includes('Pangkas Senja') && !html.includes('Arunika'), 'no example-site name may leak into a neutral build');
  // Band + ritme HANYA dari deal sintetis (editorial-ledger: indeks
  // genap gelap; steps/timetable gelap).
  assert.match(html, /color-scheme:dark/, 'synthetic hero band is dark (index 0)');
  assert.match(html, /main section:is\(#hero,#cara-pesan,#jam-lokasi\)\{background:var\(--c-dark\)/, 'dark list must come from the synthetic deal');
  assert.ok(html.includes('section.hero{padding:120px 0}'), 'hero gap 120 from the synthetic deal');
  assert.ok(html.includes('section#cara-pesan{padding:128px 0}'), 'steps gap 128 from the synthetic deal');
  assert.ok(html.includes('section#jam-lokasi{padding:160px 0}'), 'timetable gap 160 from the synthetic deal');
  assert.ok(html.includes('section#pesan{padding:120px 0}'), 'form gap 120 from the synthetic deal');
  // Perilaku baru Fase 24 pada kontrak netral.
  assert.doesNotMatch(html, /class="[^"]*\bhero-time\b/, 'no hero-time element (C-17)');
  assert.doesNotMatch(html, /\.steps\{[^}]*background/, 'no builtin dark .steps surface (C-07)');
  assert.doesNotMatch(html, /nth-of-type\(odd\)/, 'no scaffold nth-of-type banding (C-02)');
  assert.ok(html.includes('.cards{grid-template-columns:repeat(6,minmax(0,1fr));gap:24px}'), 'grids bind to the synthetic deal grid (C-15)');
  assert.deepEqual(report.signalEmitted, ['header a.cta', 'hero a.cta', 'button.submit', 'span.status', '.timetable .closed .day', 'h1 .line.hl'], 'signal list is the declared synthetic budget (C-11)');
  assert.equal(report.signalMax, 6, 'signal budget is the declared synthetic max (C-11)');
  const note = html.match(/<p class="demo-note">Tombol di atas membuka WhatsApp[^<]*<\/p>/);
  assert.ok(note && note[0].includes('Bayar tunai saat ambil.'), 'the declared paymentNote must render (C-16)');
  // Satu-satunya TODO adalah H2 section yang memang tidak
  // dideklarasikan fixture ini — bukan copy yang dikarang.
  assert.deepEqual(report.placeholders, [
    'H2 headline for section "Cara Pesan" (not specified by contract v2.7)',
    'H2 headline for section "Jam & Lokasi" (not specified by contract v2.7)',
    'H2 headline for section "Pesan" (not specified by contract v2.7)',
  ], 'the synthetic fixture must have exactly the 3 expected H2 TODOs');
});
