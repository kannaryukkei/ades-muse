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
import { deriveDeal, hslToHex, REFERENCE_DEAL_VERSION, sectionSpacingByValue } from '../scripts/reference-deal.mjs';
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
  // sections = kebutuhan brief (Fase 23 Tugas B): komposisi layout
  // diturunkan dari daftar ini — sama dengan runs/proof-input/brief-confirmed.json.
  features: { galleryNeeded: true, sections: ['hero', 'harga', 'barber', 'galeri', 'cara-booking', 'faq', 'lokasi', 'booking', 'footer'] },
  content: { headlines: { 'Layanan & Harga': 'Harga di depan, tanpa kejutan.', Barber: 'Pilih barbermu, potonganmu konsisten.', Galeri: 'Di dalam Pangkas Kalimas.', 'Cara Booking': 'Tiga langkah, kursi beres.', 'Pertanyaan Umum': 'Yang sering ditanyakan.', 'Jam & Lokasi': 'Mampir kapan saja.', Booking: 'Booking kursi kamu.' } },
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
  assert.deepEqual(derivation.map((d) => d.axis), ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment', 'layout-composition', 'layout-grid', 'layout-spacing']);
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

test('deriveDeal: layout diturunkan dari referensi (komposisi + grid + spacing)', () => {
  const sel = selectedBarbershop();
  const { deal, derivation } = deriveDeal({
    selected: sel, principles: principlesFor(sel), brief: BRIEF,
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
  });
  // Komposisi: urutan = brief.features.sections, band selang-seling mulai terang.
  assert.deepEqual(deal.layout.composition.sections.map((s) => s.id), BRIEF.features.sections);
  assert.deepEqual(deal.layout.composition.sections.map((s) => s.band),
    ['light', 'dark', 'light', 'dark', 'light', 'dark', 'light', 'dark', 'light']);
  assert.equal(deal.layout.composition.sections[1].title, 'Harga di depan, tanpa kejutan.');
  assert.equal(deal.layout.composition.sections[0].title, null, 'hero tidak punya headline di brief — title null, bukan karangan');
  // Grid: angka homepage airbnb (1280px, 6 kolom) + gutter yang disepakati 2 brand.
  assert.equal(deal.layout.grid.contentMaxWidthPx, 1280);
  assert.equal(deal.layout.grid.columns, 6);
  assert.equal(deal.layout.grid.gutterPx, 24);
  // Spacing LY-S3: tangga section-level korpus [120, 128, 160]px —
  // puncak 160px; gap per section = siklus tangga menurut urutan.
  assert.equal(deal.layout.spacing.sectionPaddingPx, 160);
  assert.deepEqual(deal.layout.spacing.scalePx, [8, 16, 24, 48, 120, 128, 160]);
  assert.deepEqual(deal.layout.spacing.sectionGapsPx, [120, 128, 160, 120, 128, 160, 120, 128]);
  const spacingDeriv = derivation.find((d) => d.axis === 'layout-spacing');
  assert.ok(spacingDeriv.rule.startsWith('LY-S3'), 'spacing harus diturunkan aturan LY-S3 (bukan LY-S1/2 tile)');
  for (const [value, brands] of [[120, ['bugatti', 'gitbook', 'replit', 'retool', 'suno']], [128, ['perplexity', 'prisma', 'ramp']], [160, ['deepseek', 'palantir', 'tailwindcss']]]) {
    for (const b of brands) {
      assert.ok(spacingDeriv.principles.some((p) => p.brand === b), `tangga ${value}px harus mengutip ${b}`);
    }
  }
  assert.ok(!spacingDeriv.principles.some((p) => /product-tile/i.test(p.principle)), 'derivasi spacing TIDAK boleh mengutip komponen product-tile (category error lama)');
  assert.ok(spacingDeriv.notes.some((n) => n.includes('TIDAK CUKUP')), 'derivasi spacing harus mencatat bukti terpilih (airbnb/apple/starbucks) tidak cukup');
  // Tiap nilai layout mencatat rule + prinsip + brand + sumber DESIGN.md.
  for (const axis of ['layout-composition', 'layout-grid', 'layout-spacing']) {
    const d = derivation.find((x) => x.axis === axis);
    assert.ok(d, `${axis} harus ada di derivation`);
    assert.ok(d.rule.length > 0, `${axis} harus mencatat rule`);
    assert.ok(d.principles.length > 0, `${axis} harus mengutip prinsip`);
    for (const p of d.principles) {
      assert.ok(p.brand, `${axis}: tiap prinsip harus mencatat brand`);
      assert.ok(/DESIGN\.md$/.test(p.source ?? ''), `${axis}: tiap prinsip harus mencatat sumber DESIGN.md, dapat ${p.source}`);
    }
  }
  const gridDeriv = derivation.find((d) => d.axis === 'layout-grid');
  assert.ok(gridDeriv.principles.some((p) => p.brand === 'airbnb' && p.principle.includes('1280px')), 'grid harus mengutip pola max-content airbnb');
  assert.ok(gridDeriv.principles.some((p) => p.brand === 'airbnb' && p.principle.includes('6-column')), 'grid harus mengutip pola 6-column airbnb (homepage, bukan 2-column detail)');
  assert.ok(gridDeriv.principles.some((p) => p.brand === 'apple' && p.principle.includes('padding 24px')), 'gutter harus mengutip padding kartu apple (kesepakatan 2 brand)');
});

test('deriveDeal: layout fail closed bila brief tanpa sections', () => {
  const sel = selectedBarbershop();
  const noSections = { ...BRIEF, features: { galleryNeeded: true } };
  assert.throws(
    () => deriveDeal({ selected: sel, principles: principlesFor(sel), brief: noSections, brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes }),
    /sections/i,
    'tanpa daftar section di brief, layout tidak boleh dikarang',
  );
});

test('deriveDeal: layout fail closed bila referensi tanpa pola layout', () => {
  const sel = selectedBarbershop();
  const noLayoutBrands = { brands: brands.brands.map((b) => ({ ...b, layoutPatterns: [], components: [] })) };
  assert.throws(
    () => deriveDeal({ selected: sel, principles: principlesFor(sel), brief: BRIEF, brandsData: noLayoutBrands, benchmarks, catalogPalettes: catalogs.palettes }),
    /layout|lebar konten|grid/i,
    'tanpa layoutPatterns/components referensi, layout harus THROW — bukan jatuh ke angka katalog',
  );
});

test('sectionSpacingByValue: tangga LY-S3 dari korpus nyata (120/128/160), tanpa positif-palsu', () => {
  const m = sectionSpacingByValue(brands);
  const brandsOf = (v) => (m.get(v) ?? []).map((c) => c.brand).sort();
  assert.deepEqual(brandsOf(120), ['bugatti', 'gitbook', 'replit', 'retool', 'suno']);
  assert.deepEqual(brandsOf(128), ['perplexity', 'prisma', 'ramp']);
  assert.deepEqual(brandsOf(160), ['deepseek', 'palantir', 'tailwindcss']);
  assert.deepEqual(brandsOf(144), ['v0'], '144 hanya v0 (1 brand) — dikecualikan aturan >= 2 brand');
  assert.ok(!m.has(200), '200px gitbook (closing CTA band) bukan nilai section — tidak boleh tertangkap');
  assert.ok(!m.has(361), '361px vite (tinggi sel headline) bukan nilai section — tidak boleh tertangkap');
  assert.ok(!m.has(208), '208px lovable (rentang 80-208, 1 brand) bukan anak tangga — tidak boleh tertangkap');
  for (const v of [120, 128, 160]) {
    for (const c of m.get(v)) assert.ok(/DESIGN\.md$/.test(c.source ?? ''), `${c.brand} harus mencatat sumber DESIGN.md`);
  }
});

test('deriveDeal: layout-spacing fail closed bila korpus tanpa kesepakatan section', () => {
  const sel = selectedBarbershop();
  const noSpacing = { brands: brands.brands.map((b) => ({ ...b, spacingRhythm: [] })) };
  assert.throws(
    () => deriveDeal({ selected: sel, principles: principlesFor(sel), brief: BRIEF, brandsData: noSpacing, benchmarks, catalogPalettes: catalogs.palettes }),
    /ritme spacing/i,
    'tanpa nilai section-level yang disepakati, spacing harus THROW — bukan jatuh ke padding tile/kartu',
  );
});

test('dealDirection opt-in: deal.layout + plan.layout tercatat; tanpa opt-in tidak ada', () => {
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
  assert.equal(out.deal.layout.grid.contentMaxWidthPx, 1280);
  assert.equal(out.deal.layout.grid.columns, 6);
  assert.equal(out.plan.layout.grid.gutterPx, 24);
  assert.equal(out.plan.layout.spacing.sectionPaddingPx, 160);
  assert.deepEqual(out.plan.layout.spacing.sectionGapsPx, [120, 128, 160, 120, 128, 160, 120, 128]);
  assert.equal(out.plan.layout.composition.sections.length, 9);
  const plain = dealDirection({
    input: BRIEF, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks },
  });
  assert.equal(plain.deal.layout, undefined, 'deal katalog tidak membawa layout');
  assert.equal(plain.plan.layout, null, 'plan katalog mencatat layout null, bukan karangan');
});
