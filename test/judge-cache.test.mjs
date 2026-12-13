/**
 * judge-cache.test.mjs — Fase 23 (Tugas A.1): judge inkremental + cache.
 *
 * Memakai salinan fixture v27-static-site di /tmp (bukan situs live).
 * Stage statis diuji lewat runReview({ only }) agar jalur cache yang
 * sama dengan produksi yang dieksekusi.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReview } from '../scripts/qa-review.mjs';
import { CACHEABLE_STAGES, computeInputHash, readCache, writeCache, cachePath } from '../scripts/judge-cache.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = join(ROOT, 'test', 'fixtures', 'v27-static-site');

function copyFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-judge-cache-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const site = join(dir, 'site');
  cpSync(FIXTURE, site, { recursive: true });
  return site;
}

test('input sama -> cached; input berubah -> jalan ulang', { timeout: 120000 }, async (t) => {
  const site = copyFixture(t);
  const first = await runReview(site, 1, { only: ['slop-id'] });
  assert.equal(first.results[0].status, 'pass', JSON.stringify(first.results));
  assert.ok(existsSync(cachePath(site, 'slop-id')), 'cache harus ditulis sesudah stage lolos');
  const second = await runReview(site, 1, { only: ['slop-id'] });
  assert.equal(second.results[0].status, 'cached');
  assert.equal(second.results[0].cachedFrom, 'pass');
  assert.equal(second.verdict, 'PASS', 'cached tidak mengubah verdict');
  assert.deepEqual(second.results[0].counts, first.results[0].counts);

  // Ubah satu kata di konten -> hash berubah -> jalan ulang (bukan cached).
  const htmlPath = join(site, 'index.html');
  const html = readFileSync(htmlPath, 'utf8');
  writeFileSync(htmlPath, html.replace('Senja', 'Fajar'));
  const third = await runReview(site, 1, { only: ['slop-id'] });
  assert.equal(third.results[0].status, 'pass', 'input berubah harus jalan ulang, bukan cached');
  const fourth = await runReview(site, 1, { only: ['slop-id'] });
  assert.equal(fourth.results[0].status, 'cached', 'sesudah jalan ulang, cache baru terbentuk');
});

test('cache basi/rusak -> jalan ulang, tidak pernah PASS dari cache basi', { timeout: 120000 }, async (t) => {
  const site = copyFixture(t);
  const first = await runReview(site, 1, { only: ['trade-dress'] });
  assert.ok(['pass', 'not_applicable'].includes(first.results[0].status), JSON.stringify(first.results));
  const p = cachePath(site, 'trade-dress');
  assert.ok(existsSync(p), 'cache trade-dress harus ada');

  // Format lama (versi beda) -> basi.
  const entry = JSON.parse(readFileSync(p, 'utf8'));
  writeFileSync(p, JSON.stringify({ ...entry, version: 999 }));
  assert.equal(readCache(site, 'trade-dress', computeInputHash(site, 'trade-dress')), null);

  // Isi rusak (bukan JSON) -> basi.
  writeFileSync(p, 'bukan json {{{');
  assert.equal(readCache(site, 'trade-dress', computeInputHash(site, 'trade-dress')), null);

  // Hash tidak cocok -> basi.
  writeFileSync(p, JSON.stringify({ ...entry, inputHash: '0'.repeat(64) }));
  assert.equal(readCache(site, 'trade-dress', computeInputHash(site, 'trade-dress')), null);

  // Dan runReview tetap jalan ulang (bukan cached) dengan cache rusak.
  const rerun = await runReview(site, 1, { only: ['trade-dress'] });
  assert.notEqual(rerun.results[0].status, 'cached');
});

test('stage render/binary tidak di-cache', { timeout: 120000 }, async (t) => {
  assert.ok(!CACHEABLE_STAGES.has('taste-pregate'));
  assert.ok(!CACHEABLE_STAGES.has('hallmark'));
  assert.ok(!CACHEABLE_STAGES.has('ux-rules'));
  assert.ok(!CACHEABLE_STAGES.has('impeccable-binary'));
  assert.ok(!CACHEABLE_STAGES.has('fidelity'));
  const site = copyFixture(t);
  const first = await runReview(site, 1, { only: ['hallmark'] });
  const second = await runReview(site, 1, { only: ['hallmark'] });
  assert.notEqual(second.results[0].status, 'cached', 'hallmark harus jalan ulang tiap ronde');
  assert.equal(first.results[0].status, second.results[0].status, 'verdict hallmark stabil antar ronde');
});

test('writeCache menolak menyimpan FAIL (gagal selalu jalan ulang)', { timeout: 30000 }, (t) => {
  const site = copyFixture(t);
  const hash = computeInputHash(site, 'slop-id');
  const saved = writeCache(site, 'slop-id', hash, { status: 'fail', exitCode: 1 }, null);
  assert.equal(saved, null);
  assert.ok(!existsSync(cachePath(site, 'slop-id')));
});
