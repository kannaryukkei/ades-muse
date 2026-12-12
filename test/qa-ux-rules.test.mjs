import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSite } from '../scripts/qa-direction-shared.mjs';
import { runStaticChecks } from '../scripts/qa-ux-rules.mjs';
import { buildTokens } from '../scripts/tokens.mjs';
import { stageFixture, byId, readQa, CLEAN_CONTRACT } from './fixtures/d1d2/stage.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

function staticChecks(t, name, contract, tokensFile = null) {
  const dir = stageFixture(t, name, contract);
  const site = loadSite(dir);
  let tokensPath = null;
  if (tokensFile) {
    const { tokens } = buildTokens(contract);
    tokensPath = join(dir, 'tokens.json');
    writeFileSync(tokensPath, `${JSON.stringify(tokens, null, 2)}\n`);
  }
  return { dir, checks: runStaticChecks(site, tokensPath) };
}

test('fixture bersih: semua cek statis pass/warn/na, tidak ada fail', (t) => {
  const { checks } = staticChecks(t, 'clean', CLEAN_CONTRACT, true);
  const fails = checks.filter((c) => c.status === 'fail');
  assert.deepEqual(fails, [], `tidak boleh ada fail: ${JSON.stringify(fails)}`);
  assert.equal(byId(checks, 'X01').status, 'pass');
  assert.equal(byId(checks, 'X06').status, 'pass');
  assert.equal(byId(checks, 'X07').status, 'pass');
  assert.equal(byId(checks, 'X13').status, 'pass');
  assert.equal(byId(checks, 'X19').status, 'pass');
  assert.equal(byId(checks, 'X27').status, 'pass');
  assert.equal(byId(checks, 'X28').status, 'pass');
  assert.equal(byId(checks, 'X30').status, 'pass');
  assert.equal(byId(checks, 'X23').status, 'na');
  assert.equal(byId(checks, 'X24').status, 'na');
});

test('fixture ceroboh: X01/X03/X04/X05/X06/X07/X09/X10/X13/X15/X17/X18/X19/X21/X23 gagal', (t) => {
  const { checks } = staticChecks(t, 'sloppy', JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'd1d2', 'sloppy-contract.json'), 'utf8')));
  for (const id of ['X01', 'X03', 'X04', 'X05', 'X06', 'X07', 'X09', 'X10', 'X13', 'X15', 'X17', 'X18', 'X19', 'X21', 'X23']) {
    assert.equal(byId(checks, id).status, 'fail', `${id} harus fail pada fixture ceroboh (dapat ${byId(checks, id)?.status}: ${byId(checks, id)?.detail})`);
  }
  assert.equal(byId(checks, 'X27').status, 'not_verified');
  assert.equal(byId(checks, 'X20').status, 'warn');
  assert.equal(byId(checks, 'X30').status, 'warn');
  assert.equal(byId(checks, 'X31').status, 'warn');
});

test('X12 gagal bila maxLineLengthChars kontrak > 75', (t) => {
  const long = JSON.parse(JSON.stringify(CLEAN_CONTRACT));
  long.spacing.maxLineLengthChars = 90;
  const { checks } = staticChecks(t, 'clean', long);
  assert.equal(byId(checks, 'X12').status, 'fail');
});

test('X27 gagal bila tokens.json tanpa tema terang', (t) => {
  const dir = stageFixture(t, 'clean');
  const { tokens } = buildTokens(CLEAN_CONTRACT);
  delete tokens.color.light;
  const tokensPath = join(dir, 'tokens.json');
  writeFileSync(tokensPath, `${JSON.stringify(tokens, null, 2)}\n`);
  const checks = runStaticChecks(loadSite(dir), tokensPath);
  assert.equal(byId(checks, 'X27').status, 'fail');
});

test('CLI qa-ux-rules --no-render: exit 0 bersih, exit 1 ceroboh, laporan tertulis', (t) => {
  const cleanDir = stageFixture(t, 'clean');
  const { tokens } = buildTokens(CLEAN_CONTRACT);
  writeFileSync(join(cleanDir, 'tokens.json'), `${JSON.stringify(tokens, null, 2)}\n`);
  execFileSync('node', ['scripts/qa-ux-rules.mjs', cleanDir, '--no-render'], { cwd: REPO, encoding: 'utf8' });
  const cleanReport = readQa(cleanDir, 'ux-rules.json');
  assert.equal(cleanReport.verdict, 'PASS');
  assert.equal(byId(cleanReport.checks, 'X08').status, 'not_verified');
  const sloppyDir = stageFixture(t, 'sloppy');
  assert.throws(
    () => execFileSync('node', ['scripts/qa-ux-rules.mjs', sloppyDir, '--no-render'], { cwd: REPO, encoding: 'utf8' }),
    (err) => err.status === 1,
  );
  const sloppyReport = readQa(sloppyDir, 'ux-rules.json');
  assert.equal(sloppyReport.verdict, 'FAIL');
});

test('CLI qa-ux-rules (rendered) atas fixture bersih: X08/X14/X16 pass di 390px', (t) => {
  const dir = stageFixture(t, 'clean');
  const { tokens } = buildTokens(CLEAN_CONTRACT);
  writeFileSync(join(dir, 'tokens.json'), `${JSON.stringify(tokens, null, 2)}\n`);
  execFileSync('node', ['scripts/qa-ux-rules.mjs', dir], { cwd: REPO, encoding: 'utf8', timeout: 60000 });
  const report = readQa(dir, 'ux-rules.json');
  assert.equal(report.verdict, 'PASS');
  assert.equal(byId(report.checks, 'X08').status, 'pass');
  assert.equal(byId(report.checks, 'X14').status, 'pass');
  assert.equal(byId(report.checks, 'X16').status, 'pass');
});
