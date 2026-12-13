/**
 * direction-axes.test.mjs — tests for Fase 25 Pekerja B (pass tambang 8 sumbu).
 *
 * `data/direction-axes.json` adalah aset data direction: tiap nilai WAJIB punya
 * provenance (brand + file DESIGN.md + statement), hitungan counts WAJIB
 * konsisten dengan isi file, dan minimal 8 nilai (1 per sumbu — di sini 12)
 * terverifikasi terhadap DESIGN.md sumbernya.
 *
 * Node stdlib only (node:test, node:assert). Membaca data REFERENSI NYATA
 * (brands.json / principles.json / contradictions.json / DESIGN.md korpus) —
 * tidak ada fixture karangan untuk happy path.
 *
 * Korpus DESIGN.md dicari di (urutan): $ADES_CORPUS_DIR, lalu
 * ../../ades-phase22/awesome-design-md relatif terhadap repo, lalu
 * ~/workspace/ades-phase22/awesome-design-md. Bila tidak ditemukan, test
 * spot-check gagal dengan pesan yang menyebut path yang dicari — korpus
 * adalah input wajib pass tambang ini, bukan opsional.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { sectionSpacingByValue } from '../scripts/reference-deal.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const readJson = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));

const axesDoc = readJson('data/direction-axes.json');
const brandsData = readJson('data/reference-learnings/brands.json');
const principles = readJson('data/reference-learnings/principles.json').principles;
const contradictions = readJson('data/reference-learnings/contradictions.json').candidates;
const kalimas = readJson('test/fixtures/kalimas-deal-baseline.json');

const AXES = ['komposisi', 'grid', 'ritme', 'tipografi', 'anatomi', 'imagery', 'motion', 'densitas'];
const STATUSES = new Set(['sourced', 'fallback-corpus', 'default-flagged']);
const byBrand = new Map(brandsData.brands.map((b) => [b.brand, b]));
const principlesText = JSON.stringify(principles);

function resolveCorpus() {
  const candidates = [
    process.env.ADES_CORPUS_DIR,
    resolve(REPO, '../../ades-phase22/awesome-design-md'),
    resolve(homedir(), 'workspace/ades-phase22/awesome-design-md'),
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(join(c, 'design-md', 'airbnb', 'DESIGN.md'))) return c;
  }
  return null;
}
const CORPUS = resolveCorpus();

function designMd(brand) {
  assert.ok(CORPUS, `korpus DESIGN.md tidak ditemukan; dicari di $ADES_CORPUS_DIR, ${resolve(REPO, '../../ades-phase22/awesome-design-md')}, ${resolve(homedir(), 'workspace/ades-phase22/awesome-design-md')}`);
  const p = join(CORPUS, 'design-md', brand, 'DESIGN.md');
  assert.ok(existsSync(p), `DESIGN.md tidak ada untuk brand ${brand}: ${p}`);
  return readFileSync(p, 'utf8');
}

// Statement provenance: string statement (setelah membuang prefix
// "<component> — " pada spesifikasi komponen) harus muncul di record brand
// di brands.json, ATAU di principles.json, ATAU di DESIGN.md brand itu.
// Pernyataan verbatim DESIGN.md (mis. den-one-accent airbnb) sah lewat jalur
// ketiga; pernyataan hasil ekstraksi Fase 22 sah lewat jalur pertama.
function statementHasProvenance(brand, statement) {
  let stmt = statement;
  const dash = stmt.indexOf(' — ');
  if (dash !== -1) stmt = stmt.slice(dash + 3);
  const rec = byBrand.get(brand);
  if (rec && JSON.stringify(rec).includes(stmt)) return 'brands.json';
  if (principlesText.includes(stmt)) return 'principles.json';
  if (CORPUS) {
    try {
      if (designMd(brand).includes(stmt)) return 'DESIGN.md';
    } catch { /* brand tanpa DESIGN.md: bukan jalur ini */ }
  }
  return null;
}

test('struktur: versi 1, sumber korpus, kedelapan sumbu ada', () => {
  assert.equal(axesDoc.version, 1);
  assert.match(axesDoc.source, /awesome-design-md/);
  assert.match(axesDoc.source, /134/);
  assert.ok(axesDoc.generatedFrom.length > 50);
  for (const axis of AXES) {
    assert.ok(axesDoc.axes[axis], `sumbu hilang: ${axis}`);
    assert.ok(Array.isArray(axesDoc.axes[axis].values));
    assert.ok(Array.isArray(axesDoc.axes[axis].conflicts));
    assert.ok(Array.isArray(axesDoc.axes[axis].gaps));
  }
  assert.deepEqual(Object.keys(axesDoc.axes).sort(), [...AXES].sort());
});

test('nilai: id unik per sumbu, status sah, provenance lengkap', () => {
  for (const axis of AXES) {
    const ids = new Set();
    for (const v of axesDoc.axes[axis].values) {
      assert.ok(v.id && typeof v.id === 'string', `${axis}: nilai tanpa id`);
      assert.ok(!ids.has(v.id), `${axis}: id ganda ${v.id}`);
      ids.add(v.id);
      assert.ok(v.value && v.value.length > 5, `${v.id}: value kosong`);
      assert.ok(v.rule && v.rule.length > 20, `${v.id}: rule kosong/terlalu pendek`);
      assert.ok(STATUSES.has(v.status), `${v.id}: status tak dikenal ${v.status}`);
      assert.ok(Array.isArray(v.brands) && v.brands.length >= 1, `${v.id}: tanpa provenance brand`);
      for (const b of v.brands) {
        assert.ok(b.brand, `${v.id}: brand kosong`);
        if (b.brand === 'ades-internal') {
          // Default ADES: provenance-nya file repo, bukan DESIGN.md (dicek
          // keberadaannya di test provenance).
          assert.ok(b.source && !b.source.includes('design-md/'), `${v.id}: default ADES jangan mengklaim source DESIGN.md`);
        } else {
          // Provenance biasa: DESIGN.md brand itu; atau principles.json bila
          // statement-nya kutipan contoh prinsip Fase 22 (den-one-accent).
          assert.ok(b.source && (b.source.includes('DESIGN.md') || b.source === 'data/reference-learnings/principles.json'),
            `${v.id}/${b.brand}: source bukan DESIGN.md / principles.json (${b.source})`);
        }
        assert.ok(b.statement && b.statement.length > 5, `${v.id}/${b.brand}: statement kosong`);
      }
      if (v.status === 'sourced') {
        // sourced = aturan berdiri ≥2 brand, atau referensi terpilih + aturan berdiri.
        // Nilai 1-brand tidak boleh berstatus sourced (itu fallback-corpus).
        const distinct = new Set(v.brands.map((b) => b.brand));
        assert.ok(distinct.size >= 2 || /LY-|standing rule|TY/.test(v.value + v.rule),
          `${v.id}: berstatus sourced tapi hanya ${distinct.size} brand tanpa aturan berdiri`);
      }
      if (v.status === 'default-flagged') {
        assert.ok(v.brands.every((b) => b.brand === 'ades-internal'),
          `${v.id}: default-flagged harus berprovenance ades-internal, bukan brand referensi`);
      }
    }
  }
});

test('counts: konsisten dengan isi file (dihitung ulang, bukan dipercaya)', () => {
  for (const axis of AXES) {
    const recomputed = { sourced: 0, fallback: 0, default: 0, gap: 0 };
    for (const v of axesDoc.axes[axis].values) {
      if (v.status === 'sourced') recomputed.sourced++;
      else if (v.status === 'fallback-corpus') recomputed.fallback++;
      else if (v.status === 'default-flagged') recomputed.default++;
    }
    recomputed.gap = axesDoc.axes[axis].gaps.length;
    assert.deepEqual(axesDoc.counts[axis], recomputed, `counts ${axis} tidak konsisten`);
  }
  const totals = { sourced: 0, fallback: 0, default: 0, gap: 0 };
  for (const axis of AXES) {
    totals.sourced += axesDoc.counts[axis].sourced;
    totals.fallback += axesDoc.counts[axis].fallback;
    totals.default += axesDoc.counts[axis].default;
    totals.gap += axesDoc.counts[axis].gap;
  }
  assert.equal(totals.sourced + totals.fallback + totals.default, 61, 'total nilai harus 61');
  assert.equal(totals.gap, 29, 'total gap harus 29');
});

test('provenance: setiap statement nilai ditemukan di brands.json / principles.json / DESIGN.md', () => {
  const missing = [];
  for (const axis of AXES) {
    for (const v of axesDoc.axes[axis].values) {
      for (const b of v.brands) {
        if (b.brand === 'ades-internal') {
          assert.ok(existsSync(join(REPO, b.source)), `${v.id}: file default ADES tidak ada: ${b.source}`);
          continue;
        }
        const where = statementHasProvenance(b.brand, b.statement);
        if (!where) missing.push(`${v.id} / ${b.brand} :: ${b.statement.slice(0, 80)}`);
      }
    }
  }
  assert.deepEqual(missing, [], `statement tanpa provenance:\n${missing.join('\n')}`);
});

test('spot-check: 12 nilai (≥1 per sumbu) terverifikasi terhadap DESIGN.md sumbernya', () => {
  // Nilai yang dicek (id → brand DESIGN.md): kom-alternating-bands (apple),
  // grd-max-1280 (airbnb), rit-s3-120 (bugatti), rit-mobile-collapse (sentry),
  // tip-h1-modest (airbnb + starbucks), ana-btn-primary-pill (apple),
  // img-photo-carries-weight (airbnb), img-scrim-as-identity (deloitte),
  // mot-transition-033 (tesla), mot-pin-scroll-media (retool),
  // den-one-accent-scarce (airbnb).
  let total = 0;
  const perAxis = {};
  for (const axis of AXES) {
    perAxis[axis] = 0;
    for (const v of axesDoc.axes[axis].values) {
      for (const s of v.spotCheck ?? []) {
        assert.ok(s.brand && s.statement, `${v.id}: spotCheck tanpa brand/statement`);
        const text = designMd(s.brand);
        assert.ok(text.includes(s.statement),
          `${v.id}: spotCheck TIDAK ditemukan di design-md/${s.brand}/DESIGN.md :: ${s.statement.slice(0, 80)}`);
        total++;
        perAxis[axis]++;
      }
    }
    assert.ok(perAxis[axis] >= 1, `sumbu ${axis} tanpa spot-check DESIGN.md`);
  }
  assert.ok(total >= 8, `spot-check hanya ${total}, minimal 8`);
  assert.equal(total, 12, 'spot-check harus 12');
});

test('LY-S3: tangga [120,128,160] terverifikasi ulang dari korpus (bukan angka hafalan)', () => {
  const byValue = sectionSpacingByValue(brandsData);
  const brandsFor = (px) => (byValue.get(px) ?? []).map((c) => c.brand).sort();
  assert.deepEqual(brandsFor(120), ['bugatti', 'gitbook', 'replit', 'retool', 'suno']);
  assert.deepEqual(brandsFor(128), ['perplexity', 'prisma', 'ramp']);
  assert.deepEqual(brandsFor(160), ['deepseek', 'palantir', 'tailwindcss']);
  assert.deepEqual(brandsFor(144), ['v0']);
  const findValue = (axis, id) => axesDoc.axes[axis].values.find((v) => v.id === id);
  assert.deepEqual(new Set(findValue('ritme', 'rit-s3-120').brands.map((b) => b.brand)),
    new Set(brandsFor(120)));
  assert.deepEqual(new Set(findValue('ritme', 'rit-s3-128').brands.map((b) => b.brand)),
    new Set(brandsFor(128)));
  assert.deepEqual(new Set(findValue('ritme', 'rit-s3-160').brands.map((b) => b.brand)),
    new Set(brandsFor(160)));
  // 144 satu brand → fallback-corpus, bukan anggota tangga.
  assert.equal(findValue('ritme', 'rit-s3-144').status, 'fallback-corpus');
});

test('deal Kalimas beku konsisten dengan sumbu yang ditambang', () => {
  const layout = kalimas.deal.layout;
  assert.equal(layout.grid.contentMaxWidthPx, 1280);
  assert.equal(layout.grid.columns, 6);
  assert.equal(layout.grid.gutterPx, 24);
  assert.equal(layout.spacing.basePx, 8);
  for (const px of layout.spacing.sectionGapsPx) {
    assert.ok([120, 128, 160].includes(px), `section gap Kalimas ${px} di luar tangga LY-S3`);
  }
  assert.equal(layout.composition.rhythm, 'alternating-bands');
  assert.equal(kalimas.deal.typePairing.display, 'Manrope');
  assert.equal(kalimas.deal.hero.id, 'full-bleed-photo');
});

test('konflik: CX-* merujuk contradictions.json dengan posisi yang sama; konflik tangan punya brand + catatan', () => {
  for (const axis of AXES) {
    for (const c of axesDoc.axes[axis].conflicts) {
      assert.ok(c.id && c.notes && c.notes.length > 20, `${axis}: konflik tanpa id/notes`);
      assert.ok(Array.isArray(c.sideA?.brands) && c.sideA.brands.length >= 1, `${axis}/${c.id}: sideA kosong`);
      assert.ok(Array.isArray(c.sideB?.brands) && c.sideB.brands.length >= 1, `${axis}/${c.id}: sideB kosong`);
      if (c.id.startsWith('CX-')) {
        const src = contradictions.find((x) => x.id === c.id);
        assert.ok(src, `${c.id}: tidak ada di contradictions.json`);
        assert.equal(c.dimension, src.dimension, `${c.id}: dimension tidak cocok`);
        assert.equal(c.sideA.position, src.sideA.position, `${c.id}: posisi sideA tidak cocok`);
        assert.equal(c.sideB.position, src.sideB.position, `${c.id}: posisi sideB tidak cocok`);
        assert.deepEqual([...c.sideA.brands].sort(), [...src.sideA.brands].sort(), `${c.id}: brand sideA tidak cocok`);
        assert.deepEqual([...c.sideB.brands].sort(), [...src.sideB.brands].sort(), `${c.id}: brand sideB tidak cocok`);
      }
    }
  }
  const cxIds = Object.values(axesDoc.axes).flatMap((a) => a.conflicts.map((c) => c.id));
  for (const id of ['CX-001', 'CX-002', 'CX-003', 'CX-004', 'CX-005', 'CX-006']) {
    assert.ok(cxIds.includes(id), `kontradiksi ${id} tidak dipetakan ke sumbu mana pun`);
  }
});

test('gap: setiap gap punya apa + alasan; gap bukan nilai yang sudah ada', () => {
  for (const axis of AXES) {
    for (const g of axesDoc.axes[axis].gaps) {
      assert.ok(g.what && g.what.length > 5, `${axis}: gap tanpa what`);
      assert.ok(g.reason && g.reason.length > 20, `${axis}: gap tanpa reason`);
    }
  }
  // Fail-closed: sumbu paling kosong menurut axis-map tetap tercatat sebagai gap,
  // bukan diisi nilai karangan — motion dan anatomi memimpin jumlah gap.
  assert.ok(axesDoc.axes.motion.gaps.length >= 7, 'motion harus mencatat ≥7 gap');
  assert.ok(axesDoc.axes.anatomi.gaps.length >= 9, 'anatomi harus mencatat ≥9 gap');
  assert.ok(axesDoc.axes.densitas.gaps.length >= 2, 'densitas harus mencatat ≥2 gap');
});

test('kejujuran korpus motion: klaim 0-hit bisa dicek ulang dari brands.json', () => {
  const full = JSON.stringify(brandsData.brands);
  for (const term of ['"smooth"', '"webgl"', '"shader"', '"lerp"']) {
    // Istilah-istilah ini TIDAK BOLEH muncul sebagai kata kunci motion di korpus
    // (axis-map F-06; bila muncul, klaim gap motion harus direvisi).
    const hits = (full.match(new RegExp(term.replace(/"/g, ''), 'gi')) ?? []).length;
    assert.equal(hits, 0, `korpus ternyata menyebut ${term} ${hits}x — klaim gap motion kedaluwarsa`);
  }
  assert.equal((full.match(/lightbox/gi) ?? []).length, 0, 'korpus ternyata menyebut lightbox — klaim gap IMG kedaluwarsa');
  assert.equal((full.match(/preselect/gi) ?? []).length, 0, 'korpus ternyata menyebut preselect — klaim gap ANA kedaluwarsa');
  assert.equal((full.match(/bodyMin/gi) ?? []).length, 0, 'korpus ternyata menyebut bodyMin — klaim gap TIP kedaluwarsa');
});
