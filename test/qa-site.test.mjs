// test/qa-site.test.mjs — tests for the aborted-request classification in
// scripts/qa-site.mjs (proof experiment, Pangkas Kalimas judge ronde 2).
//
// The widths sweep's next goto aborts lazy images that started loading in
// the setViewport → goto gap (measured 21ms from REQ-START to REQ-FAIL);
// the same files load OK on the reloaded page. Q06's intent is "a dead
// asset", so net::ERR_ABORTED is recorded for diagnosis (report.widths[w]
// .abortedRequests) but is NOT a MAJOR finding. This is a checker
// correction, not a loosening — the dead-asset fixture below proves a
// genuinely missing file still fails MAJOR. Precedent: the v16 clamp-parse
// fix in qa-unslop (a checker that mismeasures is corrected so it measures
// what the gate intends).
//
// NOTE on reproducing the race in a fixture: it is load-dependent (the
// renderer must be busy reflowing when the navigation commits) and could
// not be triggered reliably in a small fixture — two fixture geometries
// (staggered lazy images; a responsive card grid above them) both passed
// pre-fix with zero aborts. The classification is therefore covered
// deterministically by the predicate unit test below, the gate is proven
// intact by the dead-asset test, and the end-to-end proof is the real
// proof site: direct qa-site runs on it record abortedRequests at 640px
// (gallery-1/2) and 900px (gallery-2/3/4) with verdict PASS, and the
// pipeline judge passes on it (see the proof-experiment report).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isAbortedRequestFailure } from '../scripts/qa-site-requests.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureRoot = join(repoRoot, 'test', 'fixtures', 'qa-site');

function runQaSite(dir) {
  return spawnSync('node', [join(repoRoot, 'scripts', 'qa-site.mjs'), dir], {
    encoding: 'utf8',
    timeout: 180000,
    cwd: repoRoot,
  });
}

function readQa(dir) {
  return JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
}

test('qa-site: isAbortedRequestFailure classifies only navigation-cancelled loads', () => {
  assert.equal(isAbortedRequestFailure('net::ERR_ABORTED'), true);
  // A genuinely missing local file fails fast, not by abort.
  assert.equal(isAbortedRequestFailure('net::ERR_FILE_NOT_FOUND'), false);
  assert.equal(isAbortedRequestFailure('net::ERR_NAME_NOT_RESOLVED'), false);
  assert.equal(isAbortedRequestFailure('net::ERR_INTERNET_DISCONNECTED'), false);
  assert.equal(isAbortedRequestFailure('failed'), false);
  assert.equal(isAbortedRequestFailure(undefined), false);
  assert.equal(isAbortedRequestFailure(null), false);
  assert.equal(isAbortedRequestFailure(''), false);
});

test('qa-site: a genuinely missing local image still fails MAJOR (gate not loosened)', () => {
  // The dead-asset fixture has one eager above-fold <img> pointing at a
  // file that does not exist. It must still fail — the aborted-request
  // correction must not mask a dead asset. The report must also carry the
  // abortedRequests field (the recording path is wired even when empty).
  const dir = mkdtempSync(join(tmpdir(), 'qa-site-dead-asset-'));
  cpSync(join(fixtureRoot, 'dead-asset'), dir, { recursive: true });
  const r = runQaSite(dir);
  assert.equal(r.status, 1, `qa-site must exit 1 on a dead asset; stdout: ${r.stdout.slice(-800)}`);
  const qa = readQa(dir);
  assert.equal(qa.summary.major >= 1, true, 'dead asset must produce at least 1 MAJOR');
  const reqMajors = (qa.findings || []).filter((f) => f.severity === 'MAJOR' && f.area === 'requests');
  assert.equal(reqMajors.length >= 1, true, 'dead asset must produce a requests MAJOR');
  assert.ok(reqMajors.some((f) => f.evidence.includes('missing.jpg')), `requests MAJOR must name the missing file: ${JSON.stringify(reqMajors)}`);
  assert.ok(reqMajors.every((f) => !f.evidence.includes('ERR_ABORTED')), 'no requests MAJOR may come from an aborted load');
  assert.ok(Object.values(qa.widths || {}).every((w) => Array.isArray(w.abortedRequests)), 'every width must carry abortedRequests (recorded, not failed)');
});

test('qa-site: a correctly self-hosted woff2 loads over file:// QA — no font MAJOR', () => {
  // M14 requires self-hosted fonts, but Chromium CORS-blocks a file:// page
  // from loading its own woff2 (origin 'null'), so the rerun-2 proof site
  // failed qa-site with 32 MAJORs that were all font load failures. The
  // launch flag --allow-file-access-from-files makes the local render
  // behave like same-origin deployment. This fixture must pass clean.
  const dir = mkdtempSync(join(tmpdir(), 'qa-site-self-hosted-font-'));
  cpSync(join(fixtureRoot, 'self-hosted-font'), dir, { recursive: true });
  const r = runQaSite(dir);
  assert.equal(r.status, 0, `qa-site must exit 0 on a self-hosted font; stdout: ${r.stdout.slice(-1200)}`);
  const qa = readQa(dir);
  assert.equal(qa.summary.major, 0, `no MAJOR expected: ${JSON.stringify(qa.findings)}`);
  const fontFindings = (qa.findings || []).filter((f) => JSON.stringify(f).includes('woff2'));
  assert.equal(fontFindings.length, 0, `no woff2 finding expected: ${JSON.stringify(fontFindings)}`);
  for (const w of Object.values(qa.widths || {})) {
    assert.ok(!(w.consoleErrors || []).some((e) => e.includes('woff2')), 'no width may record a font console error');
    assert.ok(!(w.failedRequests || []).some((e) => e.includes('woff2')), 'no width may record a failed font request');
  }
});

test('qa-site: a missing self-hosted font still fails MAJOR (flag does not mask dead fonts)', () => {
  // Same page, woff2 deleted: the flag must NOT turn a dead font into a
  // pass — the gate stays intact.
  const dir = mkdtempSync(join(tmpdir(), 'qa-site-missing-font-'));
  cpSync(join(fixtureRoot, 'self-hosted-font'), dir, { recursive: true });
  unlinkSync(join(dir, 'assets', 'fonts', 'manrope-latin.woff2'));
  const r = runQaSite(dir);
  assert.equal(r.status, 1, `qa-site must exit 1 on a missing font; stdout: ${r.stdout.slice(-800)}`);
  const qa = readQa(dir);
  const fontMajors = (qa.findings || []).filter((f) => f.severity === 'MAJOR' && JSON.stringify(f).includes('manrope-latin.woff2'));
  assert.ok(fontMajors.length >= 1, `missing font must produce a MAJOR naming it: ${JSON.stringify(qa.findings)}`);
});
