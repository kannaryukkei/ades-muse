import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dealDirection, directionMatchesContract, mapKind, hashSeed, uniquenessReview, loadBenchmarkPalettes } from '../scripts/direction.mjs';
import { applyDirection, recomputeContrast } from '../scripts/apply-direction.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const catalogs = JSON.parse(readFileSync(join(REPO, 'data', 'direction-catalogs.json'), 'utf8'));
const history = JSON.parse(readFileSync(join(REPO, 'data', 'direction-history.json'), 'utf8'));
const referenceIndex = JSON.parse(readFileSync(join(REPO, 'data', 'reference-learnings', 'index.json'), 'utf8'));
const referenceBrands = JSON.parse(readFileSync(join(REPO, 'data', 'reference-learnings', 'brands.json'), 'utf8'));
const benchmarks = loadBenchmarkPalettes(REPO);
const deriveOpts = () => ({ referenceIndex, referenceContradictions: [], referenceBrands, benchmarkPalettes: benchmarks });
// Brief derive-ready (sama dengan BRIEF di test/reference-deal.test.mjs):
// features.sections ada, jadi layout bisa diturunkan dari referensi.
const DERIVE_BRIEF = {
  business: { shortName: 'pangkas-kalimas', name: 'Pangkas Kalimas', kind: 'Barbershop', city: 'Surabaya' },
  direction: { colorNotes: 'Suka warna hangat (kayu, kulit, krem); hindari warna neon dan hijau terang.' },
  features: { galleryNeeded: true, sections: ['hero', 'harga', 'barber', 'galeri', 'cara-booking', 'faq', 'lokasi', 'booking', 'footer'] },
  content: { headlines: { 'Layanan & Harga': 'Harga di depan, tanpa kejutan.', Barber: 'Pilih barbermu, potonganmu konsisten.', Galeri: 'Di dalam Pangkas Kalimas.', 'Cara Booking': 'Tiga langkah, kursi beres.', 'Pertanyaan Umum': 'Yang sering ditanyakan.', 'Jam & Lokasi': 'Mampir kapan saja.', Booking: 'Booking kursi kamu.' } },
};
const cleanContract = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'd1d2', 'clean-contract.json'), 'utf8'));
// Fase 18 (Pekerja C): kontrak v9 DIBEKUKAN sebagai fixture — test ini
// memverifikasi MEKANISME (palet yang dipatok kontrak dihormati), bukan
// kontrak live. Dulu test membaca kontrak live
// (examples/ades-landing-page/visual-contract.json) yang bernama v9;
// sejak v13 kontrak live berpalet registry-proof + hero editorial, jadi
// test harus memakai fixture beku, bukan live.
const v9Contract = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'ades-v9-contract.json'), 'utf8'));

test('mapKind: klausa pertama brief jasa -> service', () => {
  assert.equal(mapKind('Jasa pembuatan landing page untuk usaha kecil', catalogs).kind, 'service');
});

test('mapKind: brief produk -> product, bukan service', () => {
  assert.equal(mapKind('Produk kopi arabika premium', catalogs).kind, 'product');
});

test('hashSeed deterministik', () => {
  assert.equal(hashSeed('ades-landing-page'), hashSeed('ades-landing-page'));
  assert.notEqual(hashSeed('ades-landing-page'), hashSeed('roda-pagi'));
});

test('dealDirection atas brief derive-ready: deal lengkap turunan referensi (DEFAULT, bukan katalog)', () => {
  const out = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: deriveOpts() });
  assert.ok(out.deal.palette && out.deal.palette.id.startsWith('ref-derived:'));
  assert.ok(!catalogs.palettes.some((p) => p.id === out.deal.palette.id), 'palet default BUKAN dari katalog');
  assert.ok(out.deal.hero && out.deal.hero.id === 'full-bleed-photo');
  assert.ok(out.deal.typePairing && out.deal.typePairing.display === 'Manrope');
  assert.ok(out.deal.moment && out.deal.moment.id === 'lightbox-gallery');
  assert.ok(out.deal.layout, 'deal default WAJIB membawa layout (C-14)');
  assert.equal(typeof out.historyTuple, 'string');
  assert.ok(out.contractOverrides);
  assert.ok(out.referenceDerivedDeal);
});

test('dealDirection deterministik: derive sama untuk input sama; katalog opt-in sama untuk seed sama', () => {
  const a = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: deriveOpts() });
  const b = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: deriveOpts() });
  assert.deepEqual(a.deal, b.deal);
  assert.equal(a.historyTuple, b.historyTuple);
  // Katalog opt-in deterministik per seed — dipakai DERIVE_BRIEF (kind
  // place) karena layout katalog pun diturunkan dari referensi. Grid
  // service-kind pun kini bisa diturunkan lewat LY-FALLBACK lintas-korpus
  // (diuji di bawah), jadi determinisme di sini tidak bergantung kind.
  const c = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: { useCatalogDeal: true, seed: 7, ...deriveOpts() } });
  const d = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: { useCatalogDeal: true, seed: 7, ...deriveOpts() } });
  assert.deepEqual(c.deal, d.deal);
  assert.equal(c.historyTuple, d.historyTuple);
});

test('dealDirection menghormati palet + hero yang dipatok (palet v9) — via katalog opt-in', () => {
  // Pin dibuktikan lewat BRIEF (bukan kontrak v9): fixture kontrak v9
  // adalah service-kind, dan referensi service (framer/webflow/arc)
  // TIDAK punya bukti grid homepage/gutter — deriveLayout fail-closed
  // untuknya. Mekanisme pin (palet/hero) tidak bergantung pada
  // kind/input, jadi test memakai brief Barbershop (seleksi place:
  // airbnb/starbucks/apple) yang mematok palet v9 + hero demo-led.
  // Pin kontrak v9 sendiri diuji di bawah sebagai perilaku fail-closed.
  const pinBrief = { ...DERIVE_BRIEF, palette: { tokens: v9Contract.palette.tokens } };
  const out = dealDirection({ input: pinBrief, catalogs, history, opts: { useCatalogDeal: true, seed: 11, pinHero: 'demo-led', ...deriveOpts() } });
  assert.ok(out.deal.palette.id.startsWith('pinned:'), `palet yang dipatok harus pinned, dapat ${out.deal.palette.id}`);
  assert.equal(out.pinnedBy.palette, 'brief');
  assert.equal(out.paletteIdForHistory, 'ades-v9');
  assert.equal(out.deal.hero.id, 'demo-led');
  assert.ok(out.deal.layout, 'deal pin pun WAJIB membawa layout (C-14)');
  // Kontrak v9 (service-kind) + katalog opt-in: referensi service tanpa
  // bukti grid — DULU THROW (S4). LY-FALLBACK (Fase 24): grid dicari
  // lintas-korpus dengan aturan + ambang yang sama (1280/6/24), dan
  // fallbacknya DICATAT di derivation — bukan jalan tanpa layout, bukan
  // pelonggaran. Bila korpus pun kosong, tetap THROW (diuji di
  // reference-deal.test.mjs: deriveLayout tanpa index).
  const v9Out = dealDirection({ input: v9Contract, catalogs, history, opts: { useCatalogDeal: true, seed: 11, ...deriveOpts() } });
  assert.ok(v9Out.deal.layout, 'deal v9 katalog opt-in WAJIB membawa layout (C-14)');
  assert.deepEqual(v9Out.deal.layout.grid, { contentMaxWidthPx: 1280, columns: 6, gutterPx: 24 }, 'grid LY-FALLBACK lintas-korpus = grid Kalimas (aturan sama, bukan default baru)');
  const v9Fallback = (v9Out.referenceDerivedDeal?.derivation ?? []).find((d) => d.axis === 'ly-fallback');
  assert.ok(v9Fallback, 'fallback lintas-korpus harus dicatat di derivation (LY-FALLBACK)');
  assert.ok(v9Fallback.notes.some((n) => n.includes('grid')), `catatan fallback harus menyebut grid, dapat ${JSON.stringify(v9Fallback.notes)}`);
});

test('dealDirection: histori yang menabrak memicu deal ulang (katalog opt-in); derive THROW', () => {
  const catalogOpts = { useCatalogDeal: true, seed: 42, ...deriveOpts() };
  const first = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: catalogOpts });
  const [palette, hero, moment] = first.historyTuple.split('|');
  const clashHistory = { ...history, entries: [...(history.entries ?? []), { kind: 'place', palette, hero, moment }] };
  const second = dealDirection({ input: DERIVE_BRIEF, catalogs, history: clashHistory, opts: catalogOpts });
  assert.notEqual(second.historyTuple, first.historyTuple);
  assert.ok(second.deal.attempts > 1);
  // Jalur derive tidak me-deal ulang diam-diam: histori yang menabrak
  // membuat derive GAGAL fail-closed (D15).
  const deriveFirst = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: deriveOpts() });
  const [p2, h2, m2] = deriveFirst.historyTuple.split('|');
  const deriveClash = { ...history, entries: [...(history.entries ?? []), { kind: 'place', palette: p2, hero: h2, moment: m2 }] };
  assert.throws(
    () => dealDirection({ input: DERIVE_BRIEF, catalogs, history: deriveClash, opts: deriveOpts() }),
    /histori|clash|menabrak/i,
    'derive dengan histori yang menabrak harus THROW, bukan deal ulang',
  );
});

test('uniquenessReview menandai palet vermilion (pangkas-senja)', () => {
  const ember = catalogs.palettes.find((p) => p.id === 'pangkas-senja');
  assert.ok(ember, 'katalog harus punya palet pangkas-senja');
  const review = uniquenessReview({ palette: ember }, null);
  assert.ok(Array.isArray(review.firedClusters) && review.firedClusters.length > 0);
  assert.equal(review.similarPromptWouldArriveHere, true);
  assert.ok(review.firedClusters.some((f) => f.cluster === 'V2'));
});

test('recomputeContrast menghitung ulang pasangan dari token', () => {
  const { pairs } = recomputeContrast(cleanContract.palette.tokens);
  assert.ok(pairs.length > 0);
  // Fixture Fase 24: ground #211812 di atas canvas #E9E9E7 = 14,35:1.
  const groundCanvas = pairs.find((p) => p.text.includes('#211812') && p.background.includes('#E9E9E7'));
  assert.ok(groundCanvas);
  assert.ok(Math.abs(groundCanvas.ratio - 14.35) < 0.05);
});

test('applyDirection: palet + hero + momen masuk ke kontrak', () => {
  const direction = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: deriveOpts() });
  const { contract: merged } = applyDirection(cleanContract, direction);
  // Fixture sudah dibangun dari deal yang sama (A8) — nama token sama,
  // yang dibuktikan: palet deal diterapkan (id + hex), bukan nama berubah.
  assert.equal(merged.directionApplied.deal.palette, direction.deal.palette.id);
  assert.deepEqual(
    merged.palette.tokens.map((t) => t.hex),
    direction.deal.palette.tokens.map((t) => t.hex),
  );
  assert.equal(merged.hero.framing, direction.deal.hero.id);
  assert.ok(merged.moments);
  assert.equal(merged.moments[0].id, direction.deal.moment.id);
  assert.ok(merged.directionApplied);
  assert.ok(Array.isArray(merged.directionApplied.droppedContrastPairs));
  assert.equal(merged.directionApplied.deal.palette, direction.deal.palette.id);
});

test('applyDirection menolak direction tanpa contractOverrides', () => {
  assert.throws(() => applyDirection(cleanContract, {}), /contractOverrides/);
});

test('applyDirection (C-11): signalPlacements yang hilang DITURUNKAN dari fitur kontrak, bukan dikarang', () => {
  // Pilot 1: primaryCTA + liveStatus + highlightedLine 0, tanpa section
  // form/timetable -> ['header a.cta', 'hero a.cta', 'span.status',
  // 'h1 .line.hl'] (4 <= anggaran 6). Anggaran (signalMaxElements=6)
  // dari kontrak, tidak diubah.
  const pilotContract = JSON.parse(readFileSync(join(REPO, 'examples', 'ades-landing-page', 'visual-contract.json'), 'utf8'));
  const pilotContent = JSON.parse(readFileSync(join(REPO, 'examples', 'ades-landing-page', 'content.json'), 'utf8'));
  assert.equal(pilotContract.colorRoles.signalPlacements, undefined, 'fixture: kontrak Pilot 1 belum mendeklarasikan signalPlacements');
  const pilotBrief = JSON.parse(readFileSync(join(REPO, 'examples', 'ades-landing-page', 'brief.json'), 'utf8'));
  const pilotDirection = dealDirection({ input: pilotBrief, catalogs, history, opts: deriveOpts() });
  const { contract: mergedPilot } = applyDirection(pilotContract, pilotDirection, { content: pilotContent });
  assert.deepEqual(mergedPilot.colorRoles.signalPlacements, ['header a.cta', 'hero a.cta', 'span.status', 'h1 .line.hl']);
  assert.equal(mergedPilot.colorRoles.signalMaxElements, 6, 'anggaran dari kontrak, tidak diubah');
  assert.ok(mergedPilot.directionApplied.changes.some((x) => x.startsWith('signalPlacements:')), 'penurunan harus tercatat di changes');
  // Roda Pagi: + section form + timetable + baris jam tutup (Minggu) ->
  // 6 penempatan (submit + closed-day ikut), pas dengan anggaran 6.
  const rodaContract = JSON.parse(readFileSync(join(REPO, 'examples', 'roda-pagi', 'visual-contract.json'), 'utf8'));
  const rodaContent = JSON.parse(readFileSync(join(REPO, 'examples', 'roda-pagi', 'content.json'), 'utf8'));
  const { contract: mergedRoda } = applyDirection(rodaContract, pilotDirection, { content: rodaContent });
  assert.deepEqual(mergedRoda.colorRoles.signalPlacements, ['header a.cta', 'hero a.cta', 'button.submit', 'span.status', '.timetable .closed .day', 'h1 .line.hl']);
  // Tanpa content: closed-day tidak bisa diverifikasi -> tidak dicatat.
  const { contract: mergedNoContent } = applyDirection(rodaContract, pilotDirection);
  assert.ok(!mergedNoContent.colorRoles.signalPlacements.includes('.timetable .closed .day'), 'tanpa content, closed-day tidak boleh dikarang');
  // Daftar yang SUDAH dideklarasikan tidak pernah ditimpa (Kalimas).
  const kalimasContract = JSON.parse(readFileSync(join(REPO, 'examples', 'proof-barbershop', 'visual-contract.json'), 'utf8'));
  const { contract: mergedKalimas } = applyDirection(kalimasContract, pilotDirection);
  assert.deepEqual(mergedKalimas.colorRoles.signalPlacements, kalimasContract.colorRoles.signalPlacements, 'deklarasi yang ada harus dipertahankan');
});

test('applyDirection (C-11): tanpa signalMaxElements GAGAL (anggaran tidak dikarang)', () => {
  const noBudget = JSON.parse(JSON.stringify(cleanContract));
  delete noBudget.colorRoles.signalMaxElements;
  const direction = dealDirection({ input: DERIVE_BRIEF, catalogs, history, opts: deriveOpts() });
  assert.throws(() => applyDirection(noBudget, direction), /signalMaxElements/);
});

// Fase 22 (Pekerja C) — reuse gate: directionMatchesContract.
// Fixture beku dari jebakan nyata: kontrak v15 (system-ui, paper
// #F5F5F5) vs direction-v13.json (Fraunces/Inter, paper #F6F4EE).
// Nilai disalin dari file live 13 Des 2026; test ini memakai fixture
// inline (bukan file live) agar tidak goyah saat kontrak live berubah.
const V15_TOKENS = [
  { name: 'ink', hex: '#1F2420' },
  { name: 'slate', hex: '#2A332D' },
  { name: 'paper', hex: '#F5F5F5' },
  { name: 'orange', hex: '#7FB069' },
  { name: 'steel', hex: '#5A655E' },
  { name: 'white', hex: '#FFFFFF' },
];
const v15Contract = {
  palette: { tokens: V15_TOKENS },
  type: { families: ['system-ui'] },
  hero: { framing: 'editorial-asymmetric' },
  moments: [{ id: 'scroll-progress' }],
  directionApplied: {
    directionSlug: 'pilot-e2e-3',
    deal: { palette: 'pinned:pilot-e2e-3', typePairing: 'system-ui', hero: 'editorial-asymmetric', moment: 'scroll-progress' },
  },
};
const v13Direction = {
  version: 1,
  slug: 'ades-landing-page',
  kind: 'service',
  deal: {
    palette: {
      id: 'pinned:ades-landing-page',
      tokens: V15_TOKENS.map((t) => (t.name === 'paper' ? { ...t, hex: '#F6F4EE' } : t)),
    },
    typePairing: { id: 'fraunces-inter', display: 'Fraunces', text: 'Inter' },
    hero: { id: 'editorial-asymmetric' },
    moment: { id: 'scroll-progress' },
  },
  historyTuple: 'registry-proof|editorial-asymmetric|scroll-progress',
  paletteIdForHistory: 'registry-proof',
};
const matchingDirection = {
  version: 1,
  slug: 'ades-landing-page',
  kind: 'service',
  deal: {
    palette: { id: 'pinned:ades-landing-page', tokens: V15_TOKENS },
    typePairing: { id: 'system-ui', display: 'system-ui', text: 'system-ui' },
    hero: { id: 'editorial-asymmetric' },
    moment: { id: 'scroll-progress' },
  },
  historyTuple: 'pinned:ades-landing-page|editorial-asymmetric|scroll-progress',
  paletteIdForHistory: 'pinned:ades-landing-page',
};

test('directionMatchesContract: direction v13 basi DITOLAK untuk kontrak v15 (REGRESI Fase 22)', () => {
  const { match, mismatches } = directionMatchesContract(v13Direction, v15Contract);
  assert.equal(match, false);
  assert.match(mismatches.join('; '), /paper kontrak #F5F5F5 vs direction #F6F4EE/);
  assert.match(mismatches.join('; '), /type tidak cocok: kontrak system-ui vs direction Fraunces \+ Inter/);
});

test('directionMatchesContract: direction yang cocok DIIZINKAN — palet dibandingkan dari isi token, bukan id pinned:<slug>', () => {
  // Id palet fixture ('pinned:ades-landing-page') BERBEDA dengan
  // directionApplied.palette ('pinned:pilot-e2e-3') — slug berbeda —
  // tapi tokennya identik, jadi harus cocok. Perbandingan id saja
  // akan menolak reuse yang sah ini.
  const { match, mismatches } = directionMatchesContract(matchingDirection, v15Contract);
  assert.equal(match, true, `harus cocok, dapat: ${mismatches.join('; ')}`);
  assert.deepEqual(mismatches, []);
});

test('directionMatchesContract: version berbeda DITOLAK', () => {
  const { match, mismatches } = directionMatchesContract({ ...matchingDirection, version: 99 }, v15Contract);
  assert.equal(match, false);
  assert.match(mismatches.join('; '), /version direction 99/);
});

test('directionMatchesContract: kontrak tanpa directionApplied DITOLAK', () => {
  const { match, mismatches } = directionMatchesContract(matchingDirection, { palette: { tokens: V15_TOKENS } });
  assert.equal(match, false);
  assert.match(mismatches.join('; '), /tidak membawa directionApplied/);
});

test('directionMatchesContract: hero yang diedit operator setelah directionApplied DITOLAK', () => {
  const edited = { ...v15Contract, hero: { framing: 'demo-led' } };
  const { match, mismatches } = directionMatchesContract(matchingDirection, edited);
  assert.equal(match, false);
  assert.match(mismatches.join('; '), /hero\.framing kontrak saat ini demo-led/);
});
