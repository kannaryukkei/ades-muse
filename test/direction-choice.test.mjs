/**
 * direction-choice.test.mjs — tests Fase 27 Bagian 1+4 (13 Des 2026):
 * derivasi jadi PILIHAN di antara alternatif + bentuk deal diperluas ke
 * anatomi/motion/densitas.
 *
 * Node stdlib only (node:test, node:assert). Membaca data NYATA
 * (brief Kalimas + Kopi Kertajaya, korpus referensi, pool tambang) —
 * bukan fixture karangan untuk happy path. Angka-angka skor di bawah
 * adalah HASIL RUN, bukan target yang ditulis dulu (lihat
 * docs/qa/direction-choice.md untuk tabel lengkapnya).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor } from '../scripts/reference-learnings.mjs';
import {
  deriveDeal, scoreCandidates, CHOICE_WEIGHTS, parseBriefColors,
  briefFitForHue, synthesizeAccentHex, REFERENCE_DEAL_VERSION,
} from '../scripts/reference-deal.mjs';
import { dealDirection, loadBenchmarkPalettes, computeAxisCoverage, evaluateDirectionCompleteness } from '../scripts/direction.mjs';
import { contrastRatio } from '../src/compiler/contrast.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const readJson = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
const pool = readJson('data/direction-axes.json');
const index = readJson('data/reference-learnings/index.json');
const brands = readJson('data/reference-learnings/brands.json');
const catalogs = readJson('data/direction-catalogs.json');
const history = readJson('data/direction-history.json');
const benchmarks = loadBenchmarkPalettes(REPO);
const kalimasBrief = readJson('runs/proof-input/brief-confirmed.json');
const kopiBrief = readJson('runs/proof-coffee-input/brief-confirmed.json');
const baselineV2 = readJson('test/fixtures/kalimas-deal-baseline.json');
const baselineV1 = readJson('test/fixtures/kalimas-deal-baseline-v1.json');

const OLD_AXES = ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment', 'layout-composition', 'layout-grid', 'layout-spacing'];
const NEW_AXES = ['anatomy', 'motion', 'density'];

function derive(brief, withPool = true) {
  const sel = selectReferences({ kind: 'place', kindText: brief.kind, index, brief });
  return {
    sel,
    out: deriveDeal({
      brief, selected: sel, principles: principlesFor(sel),
      brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
      ...(withPool ? { directionAxes: pool } : {}),
      referenceIndex: index,
    }),
  };
}
function entryOf(derivation, axis) {
  return derivation.find((d) => d.axis === axis);
}
function candOf(derivation, axis, id) {
  return (entryOf(derivation, axis)?.candidates ?? []).find((c) => c.id === id);
}
function tokensOf(deal) {
  return Object.fromEntries(deal.palette.tokens.map((t) => [t.name, t.hex]));
}

test('bobot skor: briefFit paling berat (3), lalu refSupport (2), corpus + margin (1)', () => {
  assert.deepEqual(CHOICE_WEIGHTS, { briefFit: 3, refSupport: 2, corpusSupport: 1, gateMargin: 1 });
  assert.equal(REFERENCE_DEAL_VERSION, 2, 'deal shape v2 (kandidat + 3 slot baru)');
});

test('scoreCandidates: total = jumlah bobot; tie-break total -> briefFit -> refSupport -> urutan kandidat', () => {
  // Seri total 6-6 diputus briefFit (a menang); seri penuh diputus urutan.
  const r1 = scoreCandidates([
    { id: 'a', scores: { briefFit: 2, refSupport: 0, corpusSupport: 0, gateMargin: 0 } },
    { id: 'b', scores: { briefFit: 0, refSupport: 2, corpusSupport: 2, gateMargin: 0 } },
  ]);
  assert.equal(r1.winner.id, 'a');
  assert.equal(r1.tieBreak, 'briefFit');
  const r2 = scoreCandidates([
    { id: 'pertama', scores: { briefFit: 1, refSupport: 1, corpusSupport: 1, gateMargin: 0 } },
    { id: 'kedua', scores: { briefFit: 1, refSupport: 1, corpusSupport: 1, gateMargin: 0 } },
  ]);
  assert.equal(r2.winner.id, 'pertama');
  assert.equal(r2.tieBreak, 'candidate-order');
  // Kandidat yang dieksklusi (scores null) tidak pernah menang — walau
  // ia satu-satunya yang tersisa, hasilnya no-winner (bukan fallback).
  const r3 = scoreCandidates([
    { id: 'gagal-gate', scores: null, total: null, excluded: 'kontras < 4,5' },
  ]);
  assert.equal(r3.winner, null);
});

test('determinisme: derive dua kali -> deal + derivation identik (Kalimas + Kopi)', () => {
  for (const brief of [kalimasBrief, kopiBrief]) {
    const a = derive(brief).out;
    const b = derive(brief).out;
    assert.deepEqual(a.deal, b.deal, `${brief.business.shortName}: deal harus deterministik`);
    assert.deepEqual(a.derivation, b.derivation, `${brief.business.shortName}: derivation harus deterministik`);
  }
});

test('Kopi: aksen HIJAU menang atas oxblood — brief-fit mengalahkan konsensus', () => {
  const { out } = derive(kopiBrief);
  const palette = entryOf(out.derivation, 'palette');
  assert.equal(palette.choice.winner, 'accent-green');
  // Tabel kandidat (angka hasil run — lihat docs/qa/direction-choice.md):
  // hijau 2*3+0*2+2+0 = 8; merah 1*3+0*2+2+1 = 6; biru 0+1*2+2+1 = 5.
  assert.deepEqual(candOf(out.derivation, 'palette', 'accent-green').scores, { briefFit: 2, refSupport: 0, corpusSupport: 2, gateMargin: 0 });
  assert.equal(candOf(out.derivation, 'palette', 'accent-green').total, 8);
  assert.deepEqual(candOf(out.derivation, 'palette', 'accent-red').scores, { briefFit: 1, refSupport: 0, corpusSupport: 2, gateMargin: 1 });
  assert.equal(candOf(out.derivation, 'palette', 'accent-red').total, 6);
  assert.deepEqual(candOf(out.derivation, 'palette', 'accent-blue').scores, { briefFit: 0, refSupport: 1, corpusSupport: 2, gateMargin: 1 });
  assert.equal(candOf(out.derivation, 'palette', 'accent-blue').total, 5);
  // Hijau menang karena brief-fit (kata "hijau daun" di colorNotes),
  // BUKAN karena di-hardcode: skornya dihitung dari brief yang sama
  // dengan yang dipakai pemenang lain.
  assert.equal(tokensOf(out.deal).primary, '#27864F');
  assert.equal(briefFitForHue(145, 34, 55, parseBriefColors(kopiBrief)), 2, 'hijau harus briefFit 2 pada brief Kopi');
  assert.equal(briefFitForHue(349, 38, 55, parseBriefColors(kopiBrief)), 1, 'oxblood hanya briefFit 1 (hangat generik) pada brief Kopi');
  // Token lain tidak berubah (hanya aksen yang beda dari Kalimas).
  assert.equal(tokensOf(out.deal).ground, '#211812');
  assert.equal(tokensOf(out.deal).canvas, '#E9E9E7');
});

test('Kalimas: aksen tetap oxblood airbnb (konsensus + brief-fit searah)', () => {
  const { out } = derive(kalimasBrief);
  const palette = entryOf(out.derivation, 'palette');
  assert.equal(palette.choice.winner, 'accent-red');
  assert.deepEqual(candOf(out.derivation, 'palette', 'accent-red').scores, { briefFit: 2, refSupport: 2, corpusSupport: 2, gateMargin: 1 });
  assert.equal(candOf(out.derivation, 'palette', 'accent-red').total, 13);
  assert.equal(candOf(out.derivation, 'palette', 'accent-blue').total, 5);
  assert.equal(candOf(out.derivation, 'palette', 'accent-green').total, 2);
  assert.equal(tokensOf(out.deal).primary, '#962C3F');
  assert.equal(briefFitForHue(349, 38, 55, parseBriefColors(kalimasBrief)), 2, 'oxblood briefFit 2 pada brief Kalimas (kata "oxblood" di aestheticRisk)');
  assert.equal(briefFitForHue(145, 34, 55, parseBriefColors(kalimasBrief)), 0, 'hijau briefFit 0 pada brief Kalimas (tidak disukai, "hindari hijau terang")');
});

test('PL-CAL: hijau digelapkan L38 -> L34 sampai kontras >= 4,5; oxblood tetap L38', () => {
  const green = synthesizeAccentHex(145);
  assert.deepEqual(green, { hex: '#27864F', lightness: 34, darkened: true, contrast: 4.556096775892556 });
  assert.ok(contrastRatio('#FFFFFF', '#27864F') >= 4.5, 'aksen hijau hasil sintesis harus lolos kontras putih 4,5');
  const oxblood = synthesizeAccentHex(349);
  assert.equal(oxblood.hex, '#962C3F');
  assert.equal(oxblood.lightness, 38);
  assert.equal(oxblood.darkened, false);
  assert.equal(synthesizeAccentHex(210).hex, '#2C6196', 'biru tetap L38 (kontras sudah lolos)');
});

test('hard-gate: kandidat gagal gate DIKELUARKAN (scores null), bukan di-skor', () => {
  const { out: kal } = derive(kalimasBrief);
  // Inter: korpus 63 brand — tetap dikeluarkan karena binary overused-font.
  const inter = candOf(kal.derivation, 'type', 'type-inter');
  assert.equal(inter.scores, null);
  assert.equal(inter.total, null);
  assert.match(inter.excluded, /overused-font/);
  // Kanvas krem: dikeluarkan binary cream-palette (tint R-B=25 > 4).
  const cream = candOf(kal.derivation, 'canvas', 'canvas-warm-cream');
  assert.equal(cream.scores, null);
  assert.match(cream.excluded, /cream-palette/);
  // Ritme 96/80: dikeluarkan R59 (gap < 120px).
  const r96 = candOf(kal.derivation, 'layout-spacing', 'ritme-96');
  const r80 = candOf(kal.derivation, 'layout-spacing', 'ritme-80');
  assert.equal(r96.scores, null);
  assert.match(r96.excluded, /R59/);
  assert.equal(r80.scores, null);
  assert.match(r80.excluded, /R59/);
  // Pemenang ritme tetap LY-S3 (satu-satunya yang lolos).
  assert.equal(entryOf(kal.derivation, 'layout-spacing').choice.winner, 'ritme-ly-s3');
  assert.equal(candOf(kal.derivation, 'layout-spacing', 'ritme-ly-s3').total, 6);
  // Momen (Fase 28): horizontal-gallery kini DI-SKOR (bentuk scroll-snap
  // generik + provenance pattern/korpus), bukan dieksklusi id-benchmark;
  // scroll-progress TETAP dieksklusi (v13 + chrome, bukan foto).
  const horiz = candOf(kal.derivation, 'moment', 'horizontal-gallery');
  const scroll = candOf(kal.derivation, 'moment', 'scroll-progress');
  assert.deepEqual(horiz.scores, { briefFit: 2, refSupport: 0, corpusSupport: 1, gateMargin: 0 });
  assert.equal(horiz.total, 7);
  assert.equal(scroll.scores, null);
  assert.match(scroll.excluded, /v13|chrome|MO-1/);
});

test('Kalimas: pemenang 7 sumbu lama tak berubah (kanvas, aksen, tipe, hero, momen, grid, ritme)', () => {
  const { out } = derive(kalimasBrief);
  assert.equal(entryOf(out.derivation, 'canvas').choice.winner, 'canvas-warm-off-white');
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-warm-off-white').total, 9);
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-pure-white').total, 6);
  assert.equal(entryOf(out.derivation, 'palette').choice.winner, 'accent-red');
  // Tipe: Manrope vs Nunito seri 3-3 -> urutan kandidat (substitute
  // starbucks: Inter, Manrope, Nunito Sans).
  assert.equal(entryOf(out.derivation, 'type').choice.winner, 'type-manrope');
  assert.equal(entryOf(out.derivation, 'type').choice.tieBreak, 'candidate-order');
  assert.equal(candOf(out.derivation, 'type', 'type-manrope').total, 3);
  assert.equal(candOf(out.derivation, 'type', 'type-nunito-sans').total, 3);
  assert.equal(entryOf(out.derivation, 'hero').choice.winner, 'full-bleed-photo');
  assert.equal(candOf(out.derivation, 'hero', 'full-bleed-photo').total, 11);
  assert.equal(entryOf(out.derivation, 'moment').choice.winner, 'lightbox-gallery');
  assert.equal(candOf(out.derivation, 'moment', 'lightbox-gallery').total, 11);
  assert.equal(entryOf(out.derivation, 'layout-grid').choice.winner, 'grid-1280-6-24');
  assert.deepEqual(out.deal.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 });
  assert.equal(entryOf(out.derivation, 'layout-spacing').choice.winner, 'ritme-ly-s3');
  assert.deepEqual(out.deal.layout.spacing.sectionGapsPx, [120, 128, 160, 120, 128, 160, 120, 128]);
});

test('Kopi: editorial-asymmetric MENANG hero atas full-bleed (Fase 28: cerita pembawa + starbucks asymmetric)', () => {
  const { out } = derive(kopiBrief);
  // editorial 2*3+2*2+2 = 12 (briefFit copyCue 2 dari section 'cerita';
  // refSupport 2 karena starbucks terpilih pertama membawa asymmetric
  // 40/60; corpusSupport 2 dari 8 brand split/asymmetric) mengalahkan
  // full-bleed 2*3+1*2+1 = 9. Fase 27 kandidat asymmetric memakai id
  // karangan 'hero-asymmetric-40-60' (total 8) dan guard memaksa
  // full-bleed; Fase 28 kandidatnya framing compiler nyata dan menang.
  assert.equal(entryOf(out.derivation, 'hero').choice.winner, 'editorial-asymmetric');
  assert.equal(candOf(out.derivation, 'hero', 'editorial-asymmetric').total, 12);
  assert.equal(candOf(out.derivation, 'hero', 'full-bleed-photo').total, 9);
  assert.equal(candOf(out.derivation, 'hero', 'immersive-image').total, 9);
  assert.equal(out.deal.hero.id, 'editorial-asymmetric');
  assert.equal(entryOf(out.derivation, 'moment').choice.winner, 'lightbox-gallery');
  assert.equal(candOf(out.derivation, 'moment', 'lightbox-gallery').total, 9);
  assert.equal(entryOf(out.derivation, 'canvas').choice.winner, 'canvas-warm-off-white');
  assert.equal(candOf(out.derivation, 'canvas', 'canvas-warm-off-white').total, 7);
  assert.equal(entryOf(out.derivation, 'type').choice.winner, 'type-manrope');
  assert.equal(entryOf(out.derivation, 'type').choice.tieBreak, 'candidate-order');
  // Grid Kopi: 1280/2/24 — jawaban ATURAN LAMA di bawah seleksi baru
  // (apple "2-column side-by-side tiles" satu-satunya kandidat kolom
  // terpilih; bukan regresi Fase 27 — bundel A memakai kolom lama apa
  // adanya; bundel 1440/12 seri 1-1 dan kalah urutan kandidat).
  assert.equal(entryOf(out.derivation, 'layout-grid').choice.winner, 'grid-1280-2-24');
  assert.deepEqual(out.deal.layout.grid, { contentMaxWidthPx: 1280, columns: 2, gutterPx: 24 });
  assert.equal(entryOf(out.derivation, 'layout-spacing').choice.winner, 'ritme-ly-s3');
});

test('slot baru: nilai pool sourced hadir + provenance pool tercatat + gap dideklarasikan', () => {
  for (const brief of [kalimasBrief, kopiBrief]) {
    const { out } = derive(brief);
    assert.deepEqual(out.deal.anatomy, { button: { radiusPx: 9999, radius: 'pill', padding: '12px 24px' }, card: { radiusPx: 12 }, input: { radiusPx: 8 }, shadow: 'one-tier', divider: 'hairline', source: 'reference-deal.mjs (pool direction-axes.json, sumbu anatomi — Fase 27)' });
    assert.deepEqual(out.deal.motion, { hover: 'color-only', scrollPacing: 'bands', marquee: 'none', durationMs: null, source: 'reference-deal.mjs (pool direction-axes.json, sumbu motion — Fase 27)' });
    assert.deepEqual(out.deal.density, { accent: 'one-accent-scarce', rhythm: 'tight-inside-generous-between', cardGapPx: '8-16', signalBudget: null, source: 'reference-deal.mjs (pool direction-axes.json, sumbu densitas — Fase 27)' });
    // Gap dinyatakan, bukan dikarang: durasi motion + anggaran signal null.
    assert.equal(out.deal.motion.durationMs, null);
    assert.equal(out.deal.density.signalBudget, null);
    assert.ok(entryOf(out.derivation, 'motion').notes.some((n) => /durasi/i.test(n)), 'motion harus mendeklarasikan gap durasi');
    assert.ok(entryOf(out.derivation, 'density').notes.some((n) => /anggaran elemen signal/i.test(n)), 'densitas harus mendeklarasikan gap anggaran signal');
    // Provenance: tiap entri slot mencatat id nilai pool pemenangnya.
    const anatomyIds = entryOf(out.derivation, 'anatomy').candidates.flatMap((s) => s.candidates.map((c) => c.id));
    assert.ok(anatomyIds.includes('ana-btn-primary-pill') && anatomyIds.includes('ana-card-r12') && anatomyIds.includes('ana-input-r8'));
    const motionIds = entryOf(out.derivation, 'motion').candidates.flatMap((s) => s.candidates.map((c) => c.id));
    assert.ok(motionIds.includes('mot-hover-color-only') && motionIds.includes('mot-scroll-pacing-bands'));
    const densityIds = entryOf(out.derivation, 'density').candidates.flatMap((s) => s.candidates.map((c) => c.id));
    assert.ok(densityIds.includes('den-one-accent-scarce') && densityIds.includes('den-card-gap-8-16'));
  }
});

test('re-freeze: sumbu lama fixture v2 identik vs v1 (nilai beku, bukan format derivasi)', () => {
  // Deal: semua kunci lama identik; kunci baru HANYA anatomy/motion/density.
  for (const k of Object.keys(baselineV1.deal)) {
    assert.deepEqual(baselineV2.deal[k], baselineV1.deal[k], `deal.${k} harus identik vs v1`);
  }
  assert.deepEqual(Object.keys(baselineV2.deal).filter((k) => !(k in baselineV1.deal)), ['anatomy', 'motion', 'density']);
  // Derivation: value + rule tiap sumbu lama identik; yang berubah
  // hanya format (candidates/choice ditambahkan) + 2 baris notes.
  // PENGECUALIAN Fase 28 (Pekerja A): rule hero + moment DITULIS ULANG
  // karena kalimat lama menyatakan eksklusi yang tidak lagi berlaku
  // ("BUKAN editorial-asymmetric (Arunika)" / "BUKAN horizontal-gallery
  // (v16)") — kandidat kini framing/form compiler nyata dengan gate per
  // kandidat. VALUE-nya tidak berubah (full-bleed-photo /
  // lightbox-gallery) dan principles-nya sama; lihat
  // docs/qa/hero-moment-forms.md.
  for (const ax of OLD_AXES) {
    const n = baselineV2.derivation.find((d) => d.axis === ax);
    const o = baselineV1.derivation.find((d) => d.axis === ax);
    assert.ok(n && o, `sumbu ${ax} harus ada di kedua fixture`);
    assert.equal(n.value, o.value, `derivation[${ax}].value harus identik vs v1`);
    if (ax === 'hero' || ax === 'moment') {
      assert.ok(n.rule.includes(n.value), `derivation[${ax}].rule Fase 28 harus menyebut pemenangnya (${n.value})`);
    } else {
      assert.equal(n.rule, o.rule, `derivation[${ax}].rule harus identik vs v1`);
    }
    assert.deepEqual(n.principles, o.principles, `derivation[${ax}].principles harus identik vs v1`);
  }
  assert.deepEqual(baselineV2.derivation.map((d) => d.axis).filter((a) => !OLD_AXES.includes(a)), NEW_AXES);
  assert.deepEqual(baselineV2.derivation.map((d) => d.axis), [...OLD_AXES.slice(0, 7), ...NEW_AXES, ...OLD_AXES.slice(7)]);
});

test('gate: Kalimas coverage anatomi sourced / motion fallback-corpus / densitas sourced, skor 8, lolos', () => {
  const out = dealDirection({
    input: kalimasBrief, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks, directionAxes: pool },
  });
  const cov = out.axisCoverage ?? computeAxisCoverage(out);
  assert.equal(cov.komposisi.status, 'sourced');
  assert.equal(cov.grid.status, 'sourced');
  assert.equal(cov.ritme.status, 'sourced');
  assert.equal(cov.tipografi.status, 'sourced');
  assert.equal(cov.imagery.status, 'sourced');
  assert.equal(cov.anatomi.status, 'sourced', 'anatomi sourced: prinsip pool pill/one-tier/hairline mengutip airbnb (terpilih)');
  assert.equal(cov.motion.status, 'fallback-corpus', 'motion fallback-corpus: hover/scroll dari lamborghini/cal/tesla/docker/oura (bukan terpilih)');
  assert.equal(cov.densitas.status, 'sourced', 'densitas sourced: prinsip pool one-accent/card-gap mengutip airbnb (terpilih)');
  const gate = evaluateDirectionCompleteness(out, { requireRecorded: true });
  assert.equal(gate.score, 8, 'skor Kalimas naik 5 -> 8 DENGAN CATATAN (aturan gate tidak berubah; bukti baru dari pool — lihat docs/qa/deal-shape-v2.md)');
  assert.deepEqual(gate.gaps, []);
  assert.deepEqual(gate.failures, []);
  assert.equal(gate.pass, true);
});

test('tanpa pool: bentuk deal v1 (tanpa slot, 10 sumbu) — perilaku lama dipertahankan', () => {
  const { out } = derive(kalimasBrief, false);
  assert.ok(!('anatomy' in out.deal) && !('motion' in out.deal) && !('density' in out.deal), 'deal tanpa pool tidak boleh membawa slot (bukan null)');
  assert.deepEqual(out.derivation.map((d) => d.axis), OLD_AXES);
  // Nilai sumbu lama tanpa pool SAMA dengan dengan pool (pool tidak
  // pernah menimpa nilai lama Kalimas).
  assert.equal(tokensOf(out.deal).primary, '#962C3F');
  assert.deepEqual(out.deal.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 });
});
