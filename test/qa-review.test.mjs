/**
 * qa-review.test.mjs — Fase 23 (Tugas A.2): stage paralel.
 *
 * Hasil paralel harus identik dengan sekuensial: bandingkan review
 * atas DUA salinan fixture yang sama (satu sekuensial via
 * ADES_REVIEW_SEQUENTIAL=1, satu paralel default) — stage, status,
 * exitCode, counts, dan detail harus sama; verdict sama.
 * Perbandingan memakai salinan terpisah agar cache run pertama tidak
 * mengotori run kedua.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReview } from '../scripts/qa-review.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = join(ROOT, 'test', 'fixtures', 'v27-static-site');

function copyFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-qa-review-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const site = join(dir, 'site');
  cpSync(FIXTURE, site, { recursive: true });
  return site;
}

function summarize(result) {
  return {
    verdict: result.verdict,
    results: result.results.map((r) => ({
      stage: r.stage, status: r.status, exitCode: r.exitCode,
      counts: r.counts, detail: r.detail,
    })),
  };
}

test('paralel identik dengan sekuensial (review.json + per-stage)', { timeout: 300000 }, async (t) => {
  const seqSite = copyFixture(t);
  const parSite = copyFixture(t);
  const prev = process.env.ADES_REVIEW_SEQUENTIAL;
  process.env.ADES_REVIEW_SEQUENTIAL = '1';
  let sequential;
  try {
    sequential = await runReview(seqSite, 1);
  } finally {
    if (prev === undefined) delete process.env.ADES_REVIEW_SEQUENTIAL;
    else process.env.ADES_REVIEW_SEQUENTIAL = prev;
  }
  const parallel = await runReview(parSite, 1);
  assert.deepEqual(
    summarize(parallel),
    summarize(sequential),
    'hasil paralel harus identik dengan sekuensial (stage/status/exitCode/counts/detail)',
  );
});

test('--only hanya menjalankan stage yang disebut', { timeout: 120000 }, async (t) => {
  const site = copyFixture(t);
  const r = await runReview(site, 1, { only: ['slop-id', 'wdg'] });
  assert.deepEqual(r.results.map((x) => x.stage), ['wdg', 'slop-id'], 'hasil diurutkan kanonik, bukan urutan --only');
  await assert.rejects(() => runReview(site, 1, { only: ['tidak-ada'] }), /tidak dikenal/);
});
