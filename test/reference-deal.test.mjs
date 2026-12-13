/**
 * reference-deal.test.mjs — tests for the proof experiment (13 Des 2026):
 * deal DITURUNKAN dari pembelajaran referensi, bukan dari katalog.
 *
 * Node stdlib only (node:test, node:assert). Reads the REAL reference
 * index/brands, catalogs, history, and example contracts — no invented
 * fixtures for the happy path (the derivation must work on real data).
 * The fail-closed cases use minimal synthetic selections (documented).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor } from '../scripts/reference-learnings.mjs';
import { deriveDeal, hslToHex, REFERENCE_DEAL_VERSION } from '../scripts/reference-deal.mjs';
import { dealDirection, loadBenchmarkPalettes } from '../scripts/direction.mjs';
import { applyDirection } from '../scripts/apply-direction.mjs';
import { compileContract } from '../src/compiler/compile.mjs';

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
  direction: { colorNotes: 'Suka warna hangat (kayu, kulit, krem); hindari warna neon dan hijau terang.' },
  features: { galleryNeeded: true },
};

function selectedBarbershop() {
  return selectReferences({ kind: 'place', kindText: 'Barbershop', index });
}

test('seleksi barbershop: airbnb + starbucks (skor 7) lalu apple (skor 4)', () => {
  const sel = selectedBarbershop();
  assert.deepEqual(sel.map((s) => s.brand), ['airbnb', 'starbucks', 'apple']);
  assert.deepEqual(sel.map((s) => s.matchScore), [7, 7, 4]);
  assert.ok(sel[0].matchReasons.some((r) => r.includes('hospitality')));
  assert.ok(sel[1].matchReasons.some((r) => r.includes('coffee-retail')));
  assert.ok(sel[2].matchReasons.some((r) => r.includes('retail')));
});

test('seleksi barbershop: anthropic TIDAK lolos (konteks "ai" bukan substring "retail")', () => {
  const sel = selectedBarbershop();
  assert.ok(!sel.some((s) => s.brand === 'anthropic'), 'anthropic tidak boleh terpilih — "ai" adalah substring "retail", bukan konteks');
  // Bukti langsung: konteks "ai" tidak cocok dengan teks yang mengandung "retail".
  const sel2 = selectReferences({ kind: 'place', kindText: 'Barbershop retail', index });
  assert.ok(!sel2.some((s) => s.brand === 'anthropic'));
});

test('deriveDeal: palet disintesis (bukan katalog, bukan benchmark), satu aksen', () => {
  const sel = selectedBarbershop();
  const { deal, derivation } = deriveDeal({
    selected: sel, principles: principlesFor(sel), brief: BRIEF,
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
  });
  assert.equal(deal.palette.id, 'ref-derived:pangkas-kalimas');
  const byName = Object.fromEntries(deal.palette.tokens.map((t) => [t.name, t.hex]));
  assert.equal(byName.ink, '#211812');
  assert.equal(byName.slate, '#33271F');
  assert.equal(byName.paper, '#E9E9E7');
  assert.equal(byName.signal, '#962C3F');
  assert.equal(byName.steel, '#6E6153');
  assert.equal(byName.white, '#FFFFFF');
  assert.equal(deal.palette.tokens.filter((t) => t.role === 'signal').length, 1);
  assert.deepEqual(derivation.map((d) => d.axis), ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment']);
  for (const d of derivation) assert.ok(d.principles.length > 0 || d.axis === 'palette-verification' || d.axis === 'palette-gate', `${d.axis} harus mengutip prinsip (kecuali entri gate/verifikasi)`);
  const gateDeriv = derivation.find((d) => d.axis === 'palette-gate');
  assert.ok(gateDeriv && gateDeriv.value.includes('#F2E9D9') && gateDeriv.value.includes('#E9E9E7'), 'palette-gate harus mencatat pergeseran paper mentah -> binary-clean');
  const paletteDeriv = derivation.find((d) => d.axis === 'palette');
  assert.ok(paletteDeriv.notes.some((n) => n.includes('airbnb') && n.includes('#ff385c')));
});

test('deriveDeal: tipe satu keluarga Manrope, H1/H2 ukuran sama, bobot beda', () => {
  const sel = selectedBarbershop();
  const { deal, derivation } = deriveDeal({
    selected: sel, principles: principlesFor(sel), brief: BRIEF,
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
  });
  // Manrope, bukan Inter: Inter ditandai binary overused-font (probed),
  // Manrope adalah substitute starbucks yang binary-clean.
  assert.deepEqual(deal.typePairing.display, 'Manrope');
  assert.deepEqual(deal.typePairing.text, 'Manrope');
  assert.equal(deal.typeSystem.scale.h1, deal.typeSystem.scale.h2);
  // displayWeight 700 (airbnb) di-cap 500 oleh gate unslop U3;
  // h2Weight = displayWeight - 100 (langkah bobot dipertahankan).
  assert.equal(deal.typeSystem.displayWeight, 500);
  assert.equal(deal.typeSystem.h2Weight, 400);
  const typeDeriv = derivation.find((d) => d.axis === 'type');
  assert.ok(typeDeriv.notes.some((n) => n.includes('Manrope') && n.includes('overused-font')), 'derivation tipe harus mencatat alasan ganti Inter -> Manrope');
  assert.equal(deal.hero.id, 'full-bleed-photo');
  assert.equal(deal.moment.id, 'lightbox-gallery');
});

test('deriveDeal: fail closed bila prinsip one-accent tidak didukung >= 2 brand', () => {
  // Seleksi sintetis: hanya ysl (prinsipnya tidak menyebut "one accent").
  const sel = selectReferences({ kind: 'place', kindText: 'Barbershop', index })
    .filter((s) => s.brand === 'airbnb');
  const fakePrinciples = [{ principle: 'Withholding is a luxury signal: one 12px size for everything, hierarchy only from weight and placement', sources: [{ brand: 'ysl', source: 'design-md/ysl/DESIGN.md' }] }];
  assert.throws(
    () => deriveDeal({ selected: sel, principles: fakePrinciples, brief: BRIEF, brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes }),
    /one accent|canvas/i,
    'tanpa bukti prinsip, deriveDeal harus THROW — bukan jatuh ke katalog',
  );
});

test('dealDirection opt-in: referenceDerivedDeal ada, deal BUKAN dari katalog', () => {
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
      deriveFromReferences: true,
      referenceIndex: index,
      referenceContradictions: [],
      referenceBrands: brands,
      benchmarkPalettes: benchmarks,
    },
  });
  assert.ok(out.referenceDerivedDeal, 'record harus membawa referenceDerivedDeal');
  assert.equal(out.referenceDerivedDeal.version, REFERENCE_DEAL_VERSION);
  assert.ok(out.deal.palette.id.startsWith('ref-derived:'));
  assert.ok(!catalogs.palettes.some((p) => p.id === out.deal.palette.id), 'palet turunan bukan entri katalog');
  assert.equal(out.deal.hero.id, 'full-bleed-photo');
  assert.equal(out.deal.moment.id, 'lightbox-gallery');
  assert.equal(out.contractOverrides.type.families.join(' + '), 'Manrope');
  assert.equal(out.contractOverrides.type.displayWeight, 500);
  assert.equal(out.contractOverrides.type.h2Weight, 400);
  assert.equal(out.contractOverrides.type.scale.h1, out.contractOverrides.type.scale.h2);
  assert.ok(out.referenceLearnings.selected.map((s) => s.brand).join(',').includes('airbnb'));
});

test('dealDirection tanpa opt-in: perilaku katalog lama tidak berubah', () => {
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks },
  });
  assert.equal(out.referenceDerivedDeal, null);
  assert.ok(catalogs.palettes.some((p) => p.id === out.deal.palette.id), 'tanpa opt-in, palet harus dari katalog');
  assert.equal(out.contractOverrides.type.displayWeight, undefined);
  assert.equal(out.contractOverrides.type.h2Weight, undefined);
});

test('apply-direction: sistem tipe turunan referensi diterapkan ke kontrak', () => {
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
      deriveFromReferences: true, referenceIndex: index,
      referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks,
    },
  });
  const contract = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'd1d2', 'clean-contract.json'), 'utf8'));
  const { contract: merged } = applyDirection(contract, out);
  assert.equal(merged.type.families.join(' + '), 'Manrope');
  assert.equal(merged.type.scale.h1, merged.type.scale.h2);
  assert.equal(merged.type.displayWeight, 500);
  assert.equal(merged.type.h2Weight, 400);
  assert.equal(merged.hero.framing, 'full-bleed-photo');
  assert.equal(merged.directionApplied.referenceDerivedDeal.version, REFERENCE_DEAL_VERSION);
  assert.ok(merged.directionApplied.referenceDerivedDeal.derivation.length >= 6);
});

test('hslToHex: sintesis palet deterministik', () => {
  assert.equal(hslToHex(25, 30, 10), '#211812');
  assert.equal(hslToHex(38, 48, 90), '#F2E9D9');
  assert.equal(hslToHex(349, 55, 38), '#962C3F');
});

test('compiler: h2Weight dipakai di CSS, default = displayWeight', () => {
  const goldenContract = JSON.parse(readFileSync(join(REPO, 'examples', 'roda-pagi', 'visual-contract.json'), 'utf8'));
  const goldenContent = JSON.parse(readFileSync(join(REPO, 'examples', 'roda-pagi', 'content.json'), 'utf8'));
  const withH2 = JSON.parse(JSON.stringify(goldenContract));
  withH2.scaffold = 'monument';
  withH2.form = { steps: [{ label: 'Pilih layanan', kind: 'service' }, { label: 'Tanggal', kind: 'date' }, { label: 'Jam', kind: 'time' }] };
  withH2.type = { ...withH2.type, h2Weight: 500, displayWeight: 700 };
  const { html } = compileContract(withH2, goldenContent);
  assert.match(html, /\.section-head h2\{[^}]*font-weight:500/);
  assert.match(html, /\.hero h1\{[^}]*font-weight:700/);
  const noH2 = JSON.parse(JSON.stringify(withH2));
  delete noH2.type.h2Weight;
  const { html: html2 } = compileContract(noH2, goldenContent);
  assert.match(html2, /\.section-head h2\{[^}]*font-weight:700/);
});
