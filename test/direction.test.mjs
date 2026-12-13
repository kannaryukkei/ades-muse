import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dealDirection, directionMatchesContract, mapKind, hashSeed, uniquenessReview } from '../scripts/direction.mjs';
import { applyDirection, recomputeContrast } from '../scripts/apply-direction.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const catalogs = JSON.parse(readFileSync(join(REPO, 'data', 'direction-catalogs.json'), 'utf8'));
const history = JSON.parse(readFileSync(join(REPO, 'data', 'direction-history.json'), 'utf8'));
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

test('dealDirection atas brief (tanpa palet): deal lengkap dari katalog', () => {
  const brief = { business: { shortName: 'toko-kopi', name: 'Toko Kopi', kind: 'Jasa pembuatan landing page untuk usaha kecil' } };
  const out = dealDirection({ input: brief, catalogs, history, opts: { seed: 42 } });
  assert.ok(out.deal.palette && catalogs.palettes.some((p) => p.id === out.deal.palette.id));
  assert.ok(out.deal.hero && catalogs.heroes.some((h) => h.id === out.deal.hero.id));
  assert.ok(out.deal.typePairing && catalogs.typePairings.some((t) => t.id === out.deal.typePairing.id));
  assert.ok(out.deal.moment && catalogs.moments.some((m) => m.id === out.deal.moment.id));
  assert.equal(typeof out.historyTuple, 'string');
  assert.ok(out.deal.attempts >= 1 && out.deal.attempts <= 50);
  assert.ok(out.contractOverrides);
});

test('dealDirection deterministik untuk seed yang sama', () => {
  const brief = { business: { shortName: 'toko-kopi', name: 'Toko Kopi', kind: 'Jasa pembuatan landing page untuk usaha kecil' } };
  const a = dealDirection({ input: brief, catalogs, history, opts: { seed: 7 } });
  const b = dealDirection({ input: brief, catalogs, history, opts: { seed: 7 } });
  assert.deepEqual(a.deal, b.deal);
  assert.equal(a.historyTuple, b.historyTuple);
});

test('dealDirection menghormati palet + hero yang dipatok kontrak (v9)', () => {
  const out = dealDirection({ input: v9Contract, catalogs, history, opts: { seed: 11 } });
  assert.ok(out.deal.palette.id.startsWith('pinned:'), `palet kontrak harus pinned, dapat ${out.deal.palette.id}`);
  assert.equal(out.pinnedBy.palette, 'contract');
  assert.equal(out.paletteIdForHistory, 'ades-v9');
  assert.equal(out.deal.hero.id, 'demo-led');
});

test('dealDirection: histori yang menabrak memicu deal ulang', () => {
  const first = dealDirection({ input: cleanContract, catalogs, history, opts: { seed: 42 } });
  const [palette, hero, moment] = first.historyTuple.split('|');
  const clashHistory = { ...history, entries: [...(history.entries ?? []), { kind: 'service', palette, hero, moment }] };
  const second = dealDirection({ input: cleanContract, catalogs, history: clashHistory, opts: { seed: 42 } });
  assert.notEqual(second.historyTuple, first.historyTuple);
  assert.ok(second.deal.attempts > 1);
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
  const inkPaper = pairs.find((p) => p.text.includes('#1A1512') && p.background.includes('#F7F2E8'));
  assert.ok(inkPaper);
  assert.ok(Math.abs(inkPaper.ratio - 16.23) < 0.05);
});

test('applyDirection: palet + hero + momen masuk ke kontrak', () => {
  const brief = { business: { shortName: 'toko-kopi', name: 'Toko Kopi', kind: 'Jasa pembuatan landing page untuk usaha kecil' } };
  const direction = dealDirection({ input: brief, catalogs, history, opts: { seed: 42 } });
  const { contract: merged } = applyDirection(cleanContract, direction);
  assert.notEqual(JSON.stringify(merged.palette.tokens.map((t) => t.name)), JSON.stringify(cleanContract.palette.tokens.map((t) => t.name)));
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
