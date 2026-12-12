import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAntiDefault } from '../scripts/qa-anti-default.mjs';
import { stageFixture, stageEmptyDir, byId, readQa } from './fixtures/d1d2/stage.mjs';
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

test('veto atas fixture bersih: VETO PASS, tidak ada fail', (t) => {
  const dir = stageFixture(t, 'clean');
  const report = runAntiDefault(dir);
  assert.equal(report.verdict, 'VETO PASS');
  assert.equal(report.counts.fail ?? 0, 0);
});

test('veto atas fixture ceroboh: V4 kartu identik + V5 chrome + V6 numeral + V8 reveal gagal', (t) => {
  const contract = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'd1d2', 'clean-contract.json'), 'utf8'));
  contract.motion.revealCount = 34;
  const dir = stageFixture(t, 'sloppy', contract);
  const report = runAntiDefault(dir);
  assert.equal(report.verdict, 'VETO FAIL 4');
  for (const id of ['V4', 'V5', 'V6', 'V8']) {
    assert.equal(byId(report.checks, id).status, 'fail', `${id} harus fail pada fixture ceroboh`);
  }
});

test('V1/V2 pada palet yang dipatok brief tidak pernah fail (warn saja)', (t) => {
  const dir = stageFixture(t, 'clean');
  const report = runAntiDefault(dir);
  for (const id of ['V1', 'V2']) {
    assert.notEqual(byId(report.checks, id).status, 'fail', `${id} tidak boleh fail pada palet brief`);
    assert.equal(byId(report.checks, id).pinnedByBrief, true);
  }
});

test('veto atas v9 nyata: VETO FAIL 4 (V4, V5, V6, V8) — cocok duel D1', (t) => {
  const dir = stageEmptyDir(t, 'v9copy');
  cpSync(join(REPO, 'examples', 'ades-landing-page'), dir, { recursive: true });
  const report = runAntiDefault(dir);
  assert.equal(report.verdict, 'VETO FAIL 4');
  for (const id of ['V4', 'V5', 'V6', 'V8']) {
    assert.equal(byId(report.checks, id).status, 'fail', `${id} harus fail di v9`);
  }
  assert.equal(byId(report.checks, 'V3').status, 'pass');
});

test('CLI qa-anti-default: exit 1 pada v9, exit 0 pada fixture bersih', (t) => {
  const cleanDir = stageFixture(t, 'clean');
  execFileSync('node', ['scripts/qa-anti-default.mjs', cleanDir], { cwd: REPO, encoding: 'utf8' });
  const report = readQa(cleanDir, 'anti-default.json');
  assert.ok(report);
  assert.equal(report.verdict, 'VETO PASS');
  const v9Dir = stageEmptyDir(t, 'v9cli');
  cpSync(join(REPO, 'examples', 'ades-landing-page'), v9Dir, { recursive: true });
  assert.throws(
    () => execFileSync('node', ['scripts/qa-anti-default.mjs', v9Dir], { cwd: REPO, encoding: 'utf8' }),
    (err) => err.status === 1,
  );
});
