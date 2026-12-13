import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { selectReferences, principlesFor, conflictsFor, postureFor, tradeDressGuard } from '../scripts/reference-learnings.mjs';
import { dealDirection, mapKind } from '../scripts/direction.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const catalogs = JSON.parse(readFileSync(join(REPO, 'data', 'direction-catalogs.json'), 'utf8'));
const history = JSON.parse(readFileSync(join(REPO, 'data', 'direction-history.json'), 'utf8'));
const liveIndex = JSON.parse(readFileSync(join(REPO, 'data', 'reference-learnings', 'index.json'), 'utf8'));
const kopiBrief = JSON.parse(readFileSync(join(REPO, 'runs', 'proof-coffee-input', 'brief-confirmed.json'), 'utf8'));
const kalimasBrief = JSON.parse(readFileSync(join(REPO, 'runs', 'proof-input', 'brief-confirmed.json'), 'utf8'));

// Fixture indeks kecil (bukan data live 134 brand): cukup untuk menguji
// mekanisme seleksi, konflik, dan trade-dress guard secara deterministik.
const fixtureIndex = {
  version: 1,
  source: { repo: 'VoltAgent/awesome-design-md', commit: 'fixture', filesRead: 3 },
  categoryToKinds: {
    'Fintech & Crypto': ['product', 'service'],
    'Productivity & SaaS': ['software', 'service'],
    'Retro Web': [],
  },
  brands: {
    stripe: {
      source: 'design-md/stripe/DESIGN.md',
      category: 'Fintech & Crypto',
      businessContext: ['payments', 'fintech', 'b2b-saas'],
      businessDescription: 'Payment infrastructure.',
      audience: 'developers and businesses',
      principles: ['One filled button per band plus a product mockup per feature is a stronger argument than multiple CTAs.'],
      guardrails: { do: 6, dont: 6 },
      tradeDressRisk: ['Sohne 300 + indigo #533afd single pill per band + gradient mesh — do not reproduce whole'],
      knownGaps: [],
    },
    notion: {
      source: 'design-md/notion/DESIGN.md',
      category: 'Productivity & SaaS',
      businessContext: ['productivity', 'notes', 'collaboration'],
      businessDescription: 'All-in-one workspace.',
      audience: 'teams',
      principles: ['Rectangular buttons (8px) can be a deliberate differentiator against a market of pill-everywhere brands.'],
      guardrails: { do: 5, dont: 5 },
      tradeDressRisk: [],
      knownGaps: [],
    },
    'dell-1996': {
      source: 'design-md/dell-1996/DESIGN.md',
      category: 'Retro Web',
      businessContext: ['hardware', '1990s'],
      businessDescription: 'Retro hardware site.',
      audience: 'nostalgia readers',
      principles: ['Beige canvas, chunky bevels.'],
      guardrails: { do: 3, dont: 2 },
      tradeDressRisk: [],
      knownGaps: [],
    },
  },
};

const fixtureContradictions = [
  {
    id: 'CX-001',
    dimension: 'cta-radius',
    positions: ['pill', 'square'],
    sideA: { position: 'pill', brands: ['stripe'], examples: [{ brand: 'stripe', rule: 'Use pill buttons.' }] },
    sideB: { position: 'square', brands: ['notion'], examples: [{ brand: 'notion', rule: "Don't use pill-shaped buttons." }] },
    bothSides: [],
    status: 'candidate',
    resolution: 'Per-brand + per konteks; bukan aturan universal.',
  },
];

test('selectReferences: kind service cocok kategori Fintech + Productivity, Retro Web dikecualikan', () => {
  const out = selectReferences({ kind: 'service', kindText: 'Jasa pembuatan landing page', index: fixtureIndex });
  assert.deepEqual(out.map((s) => s.brand), ['notion', 'stripe']);
  assert.ok(out.every((s) => s.source.endsWith('DESIGN.md')));
  assert.ok(!out.some((s) => s.brand === 'dell-1996'), 'Retro Web tidak boleh jadi referensi arah');
});

test('selectReferences: kata kunci konteks bisnis menaikkan skor (payments -> stripe pertama)', () => {
  const out = selectReferences({ kind: 'service', kindText: 'Jasa pembayaran online payments', index: fixtureIndex });
  assert.equal(out[0].brand, 'stripe');
  assert.ok(out[0].matchReasons.some((r) => r.includes('payments')));
});

test('selectReferences deterministik dan dibatasi limit', () => {
  const a = selectReferences({ kind: 'service', kindText: '', index: fixtureIndex, limit: 1 });
  const b = selectReferences({ kind: 'service', kindText: '', index: fixtureIndex, limit: 1 });
  assert.deepEqual(a, b);
  assert.equal(a.length, 1);
});

test('principlesFor: dedup + sumber brand tercatat', () => {
  const selected = selectReferences({ kind: 'service', kindText: '', index: fixtureIndex });
  const principles = principlesFor(selected);
  assert.equal(principles.length, 2);
  assert.ok(principles.every((p) => p.sources.length >= 1 && p.sources[0].source.endsWith('DESIGN.md')));
});

test('conflictsFor: hanya kontradiksi yang menyentuh referensi terpilih, status tetap candidate', () => {
  const selected = selectReferences({ kind: 'service', kindText: '', index: fixtureIndex });
  const conflicts = conflictsFor(selected, fixtureContradictions);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].id, 'CX-001');
  assert.equal(conflicts[0].status, 'candidate');
  // Referensi yang tidak menyentuh kontradiksi -> kosong, bukan karangan.
  assert.deepEqual(conflictsFor([{ brand: 'dell-1996' }], fixtureContradictions), []);
});

test('postureFor: satu kalimat menyebut brand terpilih', () => {
  const selected = selectReferences({ kind: 'service', kindText: '', index: fixtureIndex });
  const posture = postureFor(selected, principlesFor(selected));
  assert.ok(posture.includes('notion') && posture.includes('stripe'));
  assert.equal(postureFor([], []), null);
});

test('tradeDressGuard: >=2 hex distintif dari satu brand -> warn; 1 hex -> diam', () => {
  const brandsData = { brands: [{ brand: 'stripe', source: 'design-md/stripe/DESIGN.md', palette: { roles: [{ name: 'indigo', hex: '#533AFD' }, { name: 'cream', hex: '#FFF6E9' }] }, typography: { display: { family: 'Sohne' } } }] };
  const two = tradeDressGuard({ tokens: [{ name: 'a', hex: '#533AFD' }, { name: 'b', hex: '#FFF6E9' }], brandsData });
  assert.equal(two.length, 1);
  assert.equal(two[0].brand, 'stripe');
  const one = tradeDressGuard({ tokens: [{ name: 'a', hex: '#533AFD' }], brandsData });
  assert.equal(one.length, 0);
  // Putih/hitam murni diabaikan — bukan penanda distintif.
  const bw = tradeDressGuard({ tokens: [{ name: 'a', hex: '#FFFFFF' }, { name: 'b', hex: '#000000' }], brandsData });
  assert.equal(bw.length, 0);
});

test('dealDirection tanpa indeks referensi: THROW fail-closed (bukan katalog diam-diam)', () => {
  // Sejak Fase 24 D15, deal turunan referensi adalah jalur DEFAULT — jadi
  // tanpa pembelajaran referensi tidak ada deal sama sekali. Premis lama
  // ("deal SAMA dengan dan tanpa indeks") SUDAH MATI by design: indeks
  // yang hilang bukan lagi "tidak mengubah deal", melainkan kegagalan
  // fail-closed — jangan pakai katalog diam-diam.
  const brief = { business: { shortName: 'toko-kopi', name: 'Toko Kopi', kind: 'Jasa pembuatan landing page untuk usaha kecil' } };
  assert.throws(
    () => dealDirection({ input: brief, catalogs, history, opts: { seed: 7 } }),
    /tidak tersedia|tidak ditemukan/,
    'dealDirection tanpa indeks referensi harus THROW (bukan jatuh ke katalog)',
  );
});

test('dealDirection dengan indeks tipis (fixture 3 brand): THROW — referensi tanpa bukti tidak bisa menurunkan deal', () => {
  // Fixture notion/stripe/dell-1996 cukup untuk seleksi/konflik/trade-dress,
  // tapi TIDAK membawa bukti canvas/one-accent/tipe/hero/momen — deriveDeal
  // fail-closed (korpus-prinsip fixture pun tidak membawa buktinya).
  // Ini membuktikan LY-FALLBACK bukan jalan pintas: korpus yang tipis
  // tetap THROW, bukan mengarang deal.
  const brief = { business: { shortName: 'toko-kopi', name: 'Toko Kopi', kind: 'Jasa pembuatan landing page untuk usaha kecil' } };
  assert.throws(
    () => dealDirection({ input: brief, catalogs, history, opts: { seed: 7, referenceIndex: fixtureIndex, referenceContradictions: fixtureContradictions } }),
    /canvas|prinsip/i,
    'dealDirection atas referensi tipis tanpa bukti canvas harus THROW',
  );
});

// --- Fase 27 bagian 3: seleksi membaca konteks bisnis dari brief ---
// Bukti utama: Kopi Kertajaya. Sebelum perbaikan, kindText "Kedai kopi
// specialty" hanya cocok kategori (+3) dengan SEMUA brand E-commerce &
// Retail — starbucks seri 3 dan kalah urut abjad dari airbnb/meta/mydealz.
// Sesudah perbaikan, kata kunci "kopi" (business.kind, nama, thesis,
// layanan, audiens — dibaca dari brief ASLI, bukan karangan) memetakan
// ke konteks indeks coffee-retail + food-beverage, dan starbucks menang
// telak 11 — lewat skor atas konteks, BUKAN lewat nama brand.

test('F27-3 Kopi Kertajaya (brief asli): starbucks terpilih PERTAMA, mydealz TIDAK terpilih', () => {
  const kindText = kopiBrief.business.kind; // "Kedai kopi specialty" (field brief asli)
  assert.equal(mapKind(kindText, catalogs).kind, 'place');
  const out = selectReferences({ kind: 'place', kindText, index: liveIndex, brief: kopiBrief });
  assert.deepEqual(out.map((s) => s.brand), ['starbucks', 'apple', 'hp']);
  assert.deepEqual(out.map((s) => s.matchScore), [11, 4, 4]);
  assert.ok(!out.some((s) => s.brand === 'mydealz'), 'mydealz (situs deal) tidak boleh terpilih untuk kedai kopi');
  assert.ok(out[0].matchReasons.some((r) => r.includes('coffee-retail')), 'alasan starbucks harus menyebut konteks coffee-retail');
  assert.ok(out[0].matchReasons.some((r) => r.includes('kopi')), 'alasan starbucks harus menelusur ke kata kunci brief "kopi"');
});

test('F27-3 Kopi kindText saja (tanpa brief): starbucks tetap pertama — perbaikan jalan sebelum call-site diubah', () => {
  const out = selectReferences({ kind: 'place', kindText: 'Kedai kopi specialty', index: liveIndex });
  assert.deepEqual(out.map((s) => s.brand), ['starbucks', 'apple', 'hp']);
  assert.deepEqual(out.map((s) => s.matchScore), [11, 4, 4]);
  assert.ok(!out.some((s) => s.brand === 'mydealz'));
});

test('F27-3 Kalimas TIDAK BERUBAH: kindText saja maupun +brief tetap airbnb/starbucks/apple 7/7/4', () => {
  const kindOnly = selectReferences({ kind: 'place', kindText: 'Barbershop', index: liveIndex });
  assert.deepEqual(kindOnly.map((s) => s.brand), ['airbnb', 'starbucks', 'apple']);
  assert.deepEqual(kindOnly.map((s) => s.matchScore), [7, 7, 4]);
  const withBrief = selectReferences({ kind: 'place', kindText: kalimasBrief.business.kind, index: liveIndex, brief: kalimasBrief });
  assert.deepEqual(withBrief.map((s) => s.brand), ['airbnb', 'starbucks', 'apple']);
  assert.deepEqual(withBrief.map((s) => s.matchScore), [7, 7, 4]);
});

test('F27-3 peta kata kunci umum, bukan hardcode kopi: hotel -> airbnb pertama; resto -> konteks food-beverage/hospitality', () => {
  const hotel = selectReferences({ kind: 'place', kindText: 'Hotel melati di Bandung', index: liveIndex });
  assert.equal(hotel[0].brand, 'airbnb');
  assert.equal(hotel[0].matchScore, 11);
  assert.ok(hotel[0].matchReasons.some((r) => r.includes('hospitality')));
  const resto = selectReferences({ kind: 'place', kindText: 'Restoran keluarga', index: liveIndex });
  assert.deepEqual(resto.map((s) => s.brand), ['airbnb', 'starbucks', 'apple']);
  assert.deepEqual(resto.map((s) => s.matchScore), [7, 7, 4]);
  assert.ok(!resto.some((s) => s.brand === 'mydealz'));
});

test('F27-3 param context (teks mentah) ikut dibaca; brief tak berbentuk objek -> perilaku lama', () => {
  const viaContext = selectReferences({ kind: 'place', kindText: 'Kedai', index: liveIndex, context: 'kedai kopi' });
  assert.equal(viaContext[0].brand, 'starbucks');
  assert.equal(viaContext[0].matchScore, 11);
  // brief null / string / {} tidak boleh throw dan tidak boleh mengubah
  // seleksi fixture yang sudah ada.
  for (const brief of [null, 'bukan-objek', {}]) {
    const out = selectReferences({ kind: 'service', kindText: 'Jasa pembuatan landing page', index: fixtureIndex, brief });
    assert.deepEqual(out.map((s) => s.brand), ['notion', 'stripe']);
  }
});
