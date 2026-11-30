import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const validator = resolve(root, 'scripts/qa-creative-contract.mjs');
function runFixture(name) {
  return spawnSync(process.execPath, [validator, resolve(root, 'tests/fixtures', name)], { encoding: 'utf8' });
}
test('accepts a valid, neutral Visual Contract fixture', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT PASS/);
});
test('rejects a Visual Contract whose claimed contrast ratio is false', () => {
  const result = runFixture('invalid-visual-contract.json');
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT FAIL/);
});
