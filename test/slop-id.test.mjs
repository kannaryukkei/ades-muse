import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { scoreText, verdictFor } from '../scripts/qa-slop-id.mjs';
import { FLOOR_GATES, FINISH_IDS } from '../scripts/qa-hallmark.mjs';
import { readRenderedAccentPct } from '../scripts/qa-unslop.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const FIX = join(HERE, 'fixtures', 'slop-id');

function findCheck(report, id) {
  for (const pass of report.passes ?? []) {
    const found = (pass.items ?? []).find((c) => c.id === id);
    if (found) return found;
  }
  return undefined;
}

function makeSite(name, fixtureFile, hallmarkAccentPct) {
  const dir = mkdtempSync(join(tmpdir(), `ades-${name}-`));
  copyFileSync(join(FIX, fixtureFile), join(dir, 'index.html'));
  if (hallmarkAccentPct !== undefined && hallmarkAccentPct !== null) {
    mkdirSync(join(dir, 'qa'), { recursive: true });
    writeFileSync(join(dir, 'qa', 'hallmark.json'), JSON.stringify({
      tool: 'qa-hallmark.mjs',
      rendered: { viewport1440: { accentPct: hallmarkAccentPct, accentCount: 3 } },
    }));
  }
  return dir;
}

function runChecker(script, siteDir) {
  return spawnSync(process.execPath, [join(REPO_ROOT, 'scripts', script), siteDir], { encoding: 'utf8' });
}

// --- Detektor slop Indonesia: skor + ambang (arsitektur cc-polymath 20/30/50) ---

test('slop-id: copy blak-blakan skor < 20 (pass)', () => {
  const clean = readFileSync(join(FIX, 'clean.html'), 'utf8');
  const r = scoreText(clean);
  assert.ok(r.score < 20, `skor clean ${r.score} harus < 20`);
  assert.equal(verdictFor(r.score), 'pass');
});

test('slop-id: copy sloppy Indonesia skor >= 30 (fail)', () => {
  const sloppy = readFileSync(join(FIX, 'sloppy.html'), 'utf8');
  const r = scoreText(sloppy);
  assert.ok(r.score >= 30, `skor sloppy ${r.score} harus >= 30`);
  assert.equal(verdictFor(r.score), 'fail');
});

test('slop-id: ambang verdictFor 20/30', () => {
  assert.equal(verdictFor(0), 'pass');
  assert.equal(verdictFor(19), 'pass');
  assert.equal(verdictFor(20), 'warn');
  assert.equal(verdictFor(29), 'warn');
  assert.equal(verdictFor(30), 'fail');
  assert.equal(verdictFor(212), 'fail');
});

test('slop-id: CLI clean → exit 0 + PASS; sloppy → exit 1 + FAIL', () => {
  const cleanDir = makeSite('slop-clean', 'clean.html');
  const resClean = runChecker('qa-slop-id.mjs', cleanDir);
  assert.equal(resClean.status, 0, resClean.stdout + resClean.stderr);
  const cleanReport = JSON.parse(readFileSync(join(cleanDir, 'qa', 'slop-id.json'), 'utf8'));
  assert.equal(cleanReport.status, 'PASS');

  const sloppyDir = makeSite('slop-sloppy', 'sloppy.html');
  const resSloppy = runChecker('qa-slop-id.mjs', sloppyDir);
  assert.equal(resSloppy.status, 1, resSloppy.stdout + resSloppy.stderr);
  const sloppyReport = JSON.parse(readFileSync(join(sloppyDir, 'qa', 'slop-id.json'), 'utf8'));
  assert.equal(sloppyReport.status, 'FAIL');
  assert.ok(sloppyReport.score >= 30);
});

// --- Wiring U2-light ← R23r (Fase 19 resume lapis Test) ---

test('U2-light: memakai accentPct render dari hallmark.json bila ada', () => {
  const dirPass = makeSite('u2-render-pass', 'clean.html', 3.1);
  assert.equal(readRenderedAccentPct(dirPass), 3.1);
  const resPass = runChecker('qa-unslop.mjs', dirPass);
  const reportPass = JSON.parse(readFileSync(join(dirPass, 'qa', 'unslop.json'), 'utf8'));
  const u2Pass = findCheck(reportPass, 'U2-light');
  assert.ok(u2Pass, 'U2-light harus ada di laporan unslop');
  assert.equal(u2Pass.status, 'pass');
  assert.match(u2Pass.detail, /R23r render/);

  const dirFail = makeSite('u2-render-fail', 'clean.html', 9.5);
  runChecker('qa-unslop.mjs', dirFail);
  const reportFail = JSON.parse(readFileSync(join(dirFail, 'qa', 'unslop.json'), 'utf8'));
  const u2Fail = findCheck(reportFail, 'U2-light');
  assert.equal(u2Fail.status, 'fail');
  assert.match(u2Fail.detail, /R23r render/);
});

test('U2-light: fallback proxy statis bila hallmark.json tidak ada', () => {
  const dir = makeSite('u2-proxy', 'clean.html', null);
  assert.equal(readRenderedAccentPct(dir), null);
  runChecker('qa-unslop.mjs', dir);
  const report = JSON.parse(readFileSync(join(dir, 'qa', 'unslop.json'), 'utf8'));
  const u2 = findCheck(report, 'U2-light');
  assert.ok(u2);
  assert.match(u2.detail, /proxy statis/);
});

// --- Rename F17 → F05x (tabrakan id Floor 5 vs Finish) ---

test('hallmark: Floor 5 ber-id F05x, bukan F17; Finish F17 tetap ada', () => {
  const floorIds = FLOOR_GATES.map((g) => g.id);
  assert.ok(floorIds.includes('F05x'), `FLOOR_GATES harus memuat F05x, isinya: ${floorIds.join(',')}`);
  assert.ok(!floorIds.includes('F17'), 'FLOOR_GATES tidak boleh lagi memuat F17');
  assert.ok(FINISH_IDS.includes('F17'), 'FINISH_IDS harus tetap memuat F17 (Finish hallmark)');
});

test('skill-rules: SK-HALL-05 memetakan ke F05x', () => {
  const rules = JSON.parse(readFileSync(join(REPO_ROOT, 'data', 'skill-rules', 'hallmark.json'), 'utf8'));
  const sk = rules.rules.find((r) => r.id === 'SK-HALL-05');
  assert.ok(sk, 'SK-HALL-05 harus ada');
  assert.equal(sk.mapsTo, 'F05x');
  assert.ok(existsSync(join(REPO_ROOT, 'data', 'skill-rules', 'hallmark.json')));
});
