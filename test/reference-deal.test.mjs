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
import { deriveDeal, deriveLayout, hslToHex, REFERENCE_DEAL_VERSION, sectionSpacingByValue } from '../scripts/reference-deal.mjs';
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
// Fase 27: pool tambang (dipakai test byte-identik DENGAN pool —
// deal Kalimas dengan pool harus sama dengan baseline v2).
const pool = readJson('data/direction-axes.json');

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
  // Fase 24 (A1/A2/A3): kosakata token baru — canvas/primary/muted
  // terbukti referensi; ground/band/field sintesis ADES dari peran.
  assert.equal(byName.ground, '#211812');
  assert.equal(byName.band, '#33271F');
  assert.equal(byName.canvas, '#E9E9E7');
  assert.equal(byName.primary, '#962C3F');
  assert.equal(byName.muted, '#6E6153');
  assert.equal(byName.field, '#FFFFFF');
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

test('dealDirection default: referenceDerivedDeal ada, deal BUKAN dari katalog', () => {
  // Fase 24 (D15): deriveDeal adalah DEFAULT — tidak perlu opt-in lagi.
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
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

test('dealDirection opt-in katalog: palet dari katalog, layout tetap dari referensi (C-14)', () => {
  // Fase 24 (D15): katalog hanya via opt-in eksplisit. Deal katalog pun
  // WAJIB membawa layout (C-14) — diturunkan via sumbu layout
  // reference-deal, bukan dari katalog.
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
      useCatalogDeal: true, referenceIndex: index, referenceContradictions: [],
      referenceBrands: brands, benchmarkPalettes: benchmarks, seed: 7,
    },
  });
  assert.ok(out.referenceDerivedDeal, 'record harus membawa referenceDerivedDeal (dengan catalogOptIn: true)');
  assert.equal(out.referenceDerivedDeal.catalogOptIn, true);
  assert.ok(catalogs.palettes.some((p) => p.id === out.deal.palette.id), 'opt-in katalog: palet harus dari katalog');
  assert.ok(out.deal.layout, 'deal katalog opt-in WAJIB membawa layout (C-14)');
  assert.equal(out.deal.layout.grid.contentMaxWidthPx, 1280);
  assert.equal(out.deal.layout.grid.gutterPx, 24);
  assert.ok(out.plan.layout, 'plan.layout katalog opt-in bukan null');
  assert.equal(out.contractOverrides.type.displayWeight, undefined);
  assert.equal(out.contractOverrides.type.h2Weight, undefined);
});

test('dealDirection default tanpa indeks referensi: fail-closed (bukan jatuh ke katalog)', () => {
  // Fase 24 (D15): derive adalah default, dan derive butuh indeks
  // referensi — tanpa indeks tidak ada fallback katalog diam-diam.
  assert.throws(
    () => dealDirection({
      input: BRIEF, catalogs, history,
      opts: { referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks },
    }),
    /reference/i,
    'tanpa indeks referensi, jalur default harus THROW — bukan katalog',
  );
});

test('apply-direction: sistem tipe turunan referensi diterapkan ke kontrak', () => {
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
      referenceIndex: index,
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
  // Fase 24 (F-14): input BUKAN lagi kontrak golden Roda Pagi — kontrak
  // sintetis netral, dibangun dari fixture turunan referensi
  // (test/fixtures/d1d2/clean-contract.json) + field minimal yang
  // dibutuhkan compiler Fase 24 (scaffold, form steps, signalPlacements,
  // content.hours, directionApplied.deal.layout). Tidak ada satu pun
  // nilai/identitas Roda Pagi di input ini.
  const base = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'd1d2', 'clean-contract.json'), 'utf8'));
  const layout = {
    composition: { sections: [{ order: 1, id: 'hero', band: 'light' }, { order: 2, id: 'proof', band: 'dark' }] },
    grid: { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 },
    spacing: { sectionPaddingPx: 160, scalePx: [8, 16, 24, 48, 120, 128, 160], sectionGapsPx: [128, 160] },
  };
  const content = { hours: { openHour: 10, closeHour: 22, closedDayIndex: -1 } };
  const synthetic = (h2Weight) => ({
    ...base,
    scaffold: 'monument',
    hero: { framing: 'full-bleed-photo', copy: { kind: 'mood', promisesAttested: false } },
    form: { steps: [{ label: 'Pilih layanan', kind: 'service' }, { label: 'Tanggal', kind: 'date' }, { label: 'Jam', kind: 'time' }] },
    type: { ...base.type, displayWeight: 700, ...(h2Weight === undefined ? {} : { h2Weight }) },
    colorRoles: { ...base.colorRoles, signalPlacements: ['hero-cta'], signalMaxElements: 6 },
    sections: [
      { id: 'hero', name: 'Hero', layoutPattern: 'hero' },
      { id: 'proof', name: 'Bukti', layoutPattern: 'proof-strip' },
    ],
    directionApplied: { deal: { layout } },
  });
  const { html } = compileContract(synthetic(500), content);
  assert.match(html, /\.section-head h2\{[^}]*font-weight:500/);
  assert.match(html, /\.hero h1\{[^}]*font-weight:700/);
  const { html: html2 } = compileContract(synthetic(undefined), content);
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

test('dealDirection default: deal.layout + plan.layout tercatat; katalog opt-in pun membawa layout', () => {
  // Fase 24 (D15 + C-14): derive adalah default dan SELALU membawa
  // layout; plan.layout tidak pernah null lagi.
  const out = dealDirection({
    input: BRIEF, catalogs, history,
    opts: {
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
  const catalog = dealDirection({
    input: BRIEF, catalogs, history,
    opts: { useCatalogDeal: true, referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks, seed: 7 },
  });
  assert.ok(catalog.deal.layout, 'deal katalog opt-in WAJIB membawa layout (C-14, bukan null)');
  assert.ok(catalog.plan.layout, 'plan.layout katalog opt-in bukan null');
  assert.equal(catalog.plan.layout.grid.gutterPx, 24);
});

test('deriveLayout: berdiri sendiri, dipakai jalur katalog opt-in (C-14)', () => {
  const sel = selectedBarbershop();
  const { layout, derivation } = deriveLayout({
    selected: sel, principles: principlesFor(sel), brief: BRIEF, brandsData: brands,
  });
  assert.equal(layout.grid.contentMaxWidthPx, 1280);
  assert.equal(layout.grid.columns, 6);
  assert.equal(layout.grid.gutterPx, 24);
  assert.equal(layout.spacing.sectionPaddingPx, 160);
  assert.deepEqual(layout.composition.sections.map((s) => s.id), BRIEF.features.sections);
  assert.deepEqual(derivation.map((d) => d.axis), ['layout-composition', 'layout-grid', 'layout-spacing']);
  // Sama persis dengan layout yang dibawa deriveDeal (satu sumber).
  const { deal } = deriveDeal({
    selected: sel, principles: principlesFor(sel), brief: BRIEF,
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
  });
  assert.deepEqual(layout, deal.layout);
});

test('deriveDeal: palet katalog dengan nama berbeda tapi hex sama tetap DITOLAK (perbandingan hex)', () => {
  // Fase 24 (A1): sesudah rename, perbandingan nama menjadi vakum —
  // kesamaan katalog dicek dari HEX, bukan nama. Entri katalog yang
  // hex-nya sama dengan palet turunan (walau namanya beda semua) harus
  // tetap ditolak — kalau tidak, rename akan membuka lubang: palet
  // katalog bisa lolos sebagai "turunan" hanya dengan ganti nama.
  const sel = selectedBarbershop();
  const base = {
    selected: sel, principles: principlesFor(sel), brief: BRIEF,
    brandsData: brands, benchmarks, catalogPalettes: catalogs.palettes,
  };
  const { deal } = deriveDeal(base);
  const renamedCopy = {
    id: 'katalog-rename',
    tokens: deal.palette.tokens.map((t, i) => ({ name: `renamed-${i}`, hex: t.hex, role: t.role, roleText: t.roleText })),
  };
  assert.throws(
    () => deriveDeal({ ...base, catalogPalettes: [renamedCopy] }),
    /katalog/i,
    'palet turunan yang hex-nya sama dengan katalog (walau namanya beda) harus THROW',
  );
  // Kontrol: entri katalog yang hex-nya BEDA tidak boleh memicu throw.
  const different = {
    id: 'katalog-lain',
    tokens: deal.palette.tokens.map((t) => ({ ...t, hex: '#010203' })),
  };
  assert.doesNotThrow(() => deriveDeal({ ...base, catalogPalettes: [different] }));
});

test('LY-FALLBACK: PILOT_BRIEF (service-kind) lolos direction via korpus, provenance dicatat', () => {
  // S4 teratasi: referensi service (framer/webflow/arc) tanpa bukti grid —
  // grid + ritme + sebagian sumbu palet/tipe dicari lintas-korpus dengan
  // aturan + ambang yang sama, dan fallbacknya DICATAT (bukan disembunyikan).
  const pilotBrief = readJson('examples/ades-landing-page/brief.json');
  const out = dealDirection({
    input: pilotBrief, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks },
  });
  assert.ok(out.deal.layout, 'PILOT_BRIEF harus membawa layout');
  assert.deepEqual(out.deal.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 }, 'grid fallback = grid Kalimas (aturan sama, bukan default baru)');
  assert.equal(out.deal.layout.spacing.sectionGapsPx.length, 12, '12 gap untuk 12 section non-footer (13 section - footer)');
  assert.ok(out.deal.layout.spacing.sectionGapsPx.every((g) => [120, 128, 160].includes(g)), 'gap harus siklus tangga LY-S3');
  const fb = (out.referenceDerivedDeal?.derivation ?? []).find((d) => d.axis === 'ly-fallback');
  assert.ok(fb, 'fallback lintas-korpus harus dicatat sebagai entri ly-fallback');
  assert.ok(fb.notes.length >= 1, 'harus ada minimal satu catatan fallback');
  assert.ok(fb.notes.some((n) => n.startsWith('grid:')) || fb.notes.some((n) => n.includes('grid')), 'catatan harus menyebut grid');
  // Hue turunan dari framer accent-blue (kromatik) — bukan hue 0 dari #ffffff.
  const palette = (out.referenceDerivedDeal?.derivation ?? []).find((d) => d.axis === 'palette');
  assert.ok(palette?.value.includes('primary=#2C6C96'), `hue aksen pilot harus #2C6C96 (framer accent-blue, hue 204), dapat ${palette?.value}`);
});

test('LY-FALLBACK: deal Kalimas byte-identik dengan baseline (fallback tidak memicu)', () => {
  // Referensi terpilih Kalimas membawa semua bukti — tidak ada fallback
  // yang boleh memicu, jadi deal + derivation harus sama persis.
  // Baseline dibekukan di test/fixtures/kalimas-deal-baseline.json
  // (BENTUK v2 sejak Fase 27: 13 sumbu derivasi — 10 lama + anatomy/
  // motion/density; bentuk pra-Fase-27 disimpan di
  // kalimas-deal-baseline-v1.json agar klaim byte-identik sumbu lama
  // tetap bisa diverifikasi — lihat docs/qa/deal-shape-v2.md dan
  // test/direction-choice.test.mjs 're-freeze').
  // DIBEKUKAN ULANG Fase 28 (Pekerja A, hero/momen): kandidat hero/momen
  // kini id framing/form compiler nyata + gate per kandidat, jadi entri
  // derivasi hero + moment berubah (kandidat/skor/rule/notes) —
  // DEAL-nya TIDAK berubah (hero full-bleed-photo, momen
  // lightbox-gallery, palet/grid/spacing sama persis; diverifikasi
  // deepEqual sebelum re-freeze) dan 11 sumbu derivasi lain sama
  // persis. Lihat docs/qa/hero-moment-forms.md.
  // DITULIS dari dealDirection pra-LY-FALLBACK; nilai kuncinya —
  // palet, grid, gaps, sumbu derivasi — diverifikasi cocok dengan yang
  // tercatat sebelum perubahan, jadi fixture ini bukan lingkaran yang
  // ditulis ulang oleh kode yang diuji). /tmp TIDAK dipakai: ephemeral.
  const kalimasBrief = readJson('runs/proof-input/brief-confirmed.json');
  const baseline = readJson('test/fixtures/kalimas-deal-baseline.json');
  const out = dealDirection({
    input: kalimasBrief, catalogs, history,
    opts: { referenceIndex: index, referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks, directionAxes: pool },
  });
  // Invarian eksplisit (nilai tercatat pra-LY-FALLBACK) — test tidak
  // hanya membandingkan dengan fixture, tapi dengan nilai yang dicatat.
  const tokens = Object.fromEntries(out.deal.palette.tokens.map((t) => [t.name, t.hex]));
  assert.deepEqual(tokens, { ground: '#211812', band: '#33271F', canvas: '#E9E9E7', primary: '#962C3F', muted: '#6E6153', field: '#FFFFFF' });
  assert.deepEqual(out.deal.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 });
  assert.deepEqual(out.deal.layout.spacing.sectionGapsPx, [120, 128, 160, 120, 128, 160, 120, 128]);
  assert.deepEqual((out.referenceDerivedDeal?.derivation ?? []).map((d) => d.axis), ['canvas', 'palette', 'palette-gate', 'palette-verification', 'type', 'hero', 'moment', 'anatomy', 'motion', 'density', 'layout-composition', 'layout-grid', 'layout-spacing']);
  assert.deepEqual(out.deal, baseline.deal, 'deal Kalimas harus byte-identik dengan baseline v2 (Fase 27)');
  assert.deepEqual(out.referenceDerivedDeal?.derivation, baseline.derivation, 'derivation Kalimas harus byte-identik (tidak ada entri ly-fallback baru)');
});

test('LY-FALLBACK: tanpa korpus tetap THROW (fail-closed, bukan katalog diam-diam)', () => {
  // Batas fail-closed LY-FALLBACK: korpus (brandsData untuk grid/ritme,
  // referenceIndex untuk prinsip) adalah SATU-SATUNYA pool fallback.
  // Tanpa pool itu, sumbu tanpa bukti di referensi terpilih tetap THROW.
  const sel = selectedBarbershop();
  assert.throws(
    () => deriveLayout({ selected: sel, principles: principlesFor(sel), brief: BRIEF, brandsData: null }),
    /max content|layoutPattern/i,
    'deriveLayout tanpa brandsData (tidak ada pool korpus) harus THROW',
  );
  const thin = [{ brand: 'todoist', source: 'design-md/todoist/DESIGN.md' }];
  assert.throws(
    () => deriveDeal({ selected: thin, principles: principlesFor(thin), brief: BRIEF, brandsData: brands }),
    /canvas/i,
    'deriveDeal fixture tipis tanpa referenceIndex harus THROW (tidak ada prinsip canvas di terpilih maupun korpus-prinsip)',
  );
  assert.throws(
    () => dealDirection({ input: BRIEF, catalogs, history, opts: { referenceContradictions: [], referenceBrands: brands, benchmarkPalettes: benchmarks } }),
    /tidak tersedia|tidak ditemukan/i,
    'dealDirection tanpa indeks referensi harus THROW (bukan jatuh ke katalog)',
  );
});

test('LY-FALLBACK: fixture tipis tanpa pool korpus tetap THROW; dengan korpus lolos (tercatat)', () => {
  // Tanpa brandsData tidak ada pool korpus untuk grid/ritme — fixture yang
  // referensi terpilihnya tanpa pola layout tetap THROW (fail-closed).
  // Dengan korpus, LY-FALLBACK MENYELAMATKAN fixture tipis (itu gunanya)
  // — tapi fallbacknya harus tercatat di derivation.
  const thinSelected = [{ brand: 'todoist', source: 'design-md/todoist/DESIGN.md' }];
  const thinPrinciples = principlesFor(thinSelected);
  assert.throws(
    () => deriveLayout({ selected: thinSelected, principles: thinPrinciples, brief: BRIEF, brandsData: null }),
    /tidak ada|tidak bisa/i,
    'deriveLayout atas referensi tanpa pola layout, tanpa brandsData, harus THROW (tidak ada pool korpus untuk fallback)',
  );
  const rescued = deriveLayout({ selected: thinSelected, principles: thinPrinciples, brief: BRIEF, brandsData: brands, referenceIndex: index });
  assert.deepEqual(rescued.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 }, 'grid fallback korpus = grid Kalimas');
  const fb = rescued.derivation.find((d) => d.axis === 'ly-fallback');
  assert.ok(fb, 'fallback lintas-korpus harus dicatat di derivation');
  assert.ok(fb.notes.some((n) => n.includes('grid')), 'catatan fallback harus menyebut grid');
});
