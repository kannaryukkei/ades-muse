import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const validator = resolve(root, 'scripts/qa-creative-contract.mjs');
const validPath = resolve(root, 'tests/fixtures/valid-visual-contract.json');

function runFixture(name) {
  return spawnSync(process.execPath, [validator, resolve(root, 'tests/fixtures', name)], { encoding: 'utf8' });
}
function runContract(contract) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-contract-'));
  const path = join(dir, 'contract.json');
  try {
    writeFileSync(path, JSON.stringify(contract, null, 2));
    return spawnSync(process.execPath, [validator, path], { encoding: 'utf8' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
function validContract() {
  return JSON.parse(readFileSync(validPath, 'utf8'));
}

test('accepts a valid Visual Contract v2 with explicit creative judgement', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT PASS/);
});
test('rejects a Visual Contract whose claimed contrast ratio is false', () => {
  const result = runFixture('invalid-visual-contract.json');
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT FAIL/);
});
test('rejects a direction without a load-bearing idea', () => {
  const contract = validContract();
  delete contract.loadBearingIdea;
  const result = runContract(contract);
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /field present: loadBearingIdea/);
});
test('rejects a major decision without its rejected alternative and cost', () => {
  const contract = validContract();
  contract.majorDecisions[0].rejectedAlternative = '';
  contract.majorDecisions[0].cost = '';
  const result = runContract(contract);
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /majorDecisions\[0\] includes decision/);
});
test('rejects predictions that omit responsive behaviour', () => {
  const contract = validContract();
  contract.precommitmentPredictions = contract.precommitmentPredictions.filter((p) => p.dimension !== 'responsive');
  const result = runContract(contract);
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /precommitmentPredictions contains 2–3 falsifiable claims|include responsive behaviour/);
});
test('rejects a creative direction whose source truth has no evidence label', () => {
  const contract = validContract();
  delete contract.stance.sourceTruthEvidence;
  const result = runContract(contract);
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /stance.sourceTruthEvidence is labelled/);
});
test('rejects a Visual Contract v1 file instead of silently treating it as v2', () => {
  const contract = validContract();
  contract.schemaVersion = 1;
  const result = runContract(contract);
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /schemaVersion is Visual Contract v2/);
});
