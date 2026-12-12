import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dealDirection, mapKind, hashSeed, uniquenessReview } from '../scripts/direction.mjs';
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
