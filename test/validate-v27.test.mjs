import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);
const VALIDATOR = join(REPO, 'scripts', 'qa-creative-contract-v2.7.mjs');
const FIXTURE = join(HERE, 'fixtures', 'v27-static-site', 'visual-contract.json');

function run(path) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [VALIDATOR, path], {
      cwd: REPO,
      env: { ...process.env, ADES_PATTERNS_DIR: join(REPO, 'data', 'patterns') },
      timeout: 30000,
    }, (error, stdout, stderr) => resolve({
      code: error?.code ?? 0,
      stdout,
      stderr,
    }));
  });
}

test('v2.7 static fixture passes without a motion pattern, pin, scrub, signature or ticker', async () => {
  const result = await run(FIXTURE);
  assert.equal(result.code, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT v2\.7 PASS/);
  assert.match(result.stdout, /v2\.7 none mode has no data-pin marker/);
  assert.match(result.stdout, /v2\.7 none mode has no data-signature marker/);
});

test('v2.7 selective mode accepts a declared hero entrance and requires an actual motion choice', async (t) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'ades-v27-selective-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));
  const siteDir = join(tempRoot, 'site');
  cpSync(join(HERE, 'fixtures', 'v27-static-site'), siteDir, { recursive: true });
  cpSync(join(HERE, 'fixtures', 'assets'), join(tempRoot, 'assets'), { recursive: true });
  const contractPath = join(siteDir, 'visual-contract.json');
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  contract.motion.mode = 'selective';
  contract.motion.rationale = 'A short, restrained hero entrance introduces the primary action without delaying access to the content.';
  contract.motion.library = 'css-only';
  contract.motion.heroLoadInMs = 500;
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const accepted = await run(contractPath);
  assert.equal(accepted.code, 0, accepted.stdout + '\n' + accepted.stderr);
  assert.match(accepted.stdout, /CONTRACT v2\.7 PASS/);
  contract.motion.heroLoadInMs = 0;
  contract.motion.library = 'none';
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const rejected = await run(contractPath);
  assert.notEqual(rejected.code, 0, rejected.stdout);
  assert.match(rejected.stdout, /v2\.7 selective mode declares at least one motion technique/);
});

test('v2.7 none mode rejects a motion pattern added to the declaration', async (t) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'ades-v27-none-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));
  const siteDir = join(tempRoot, 'site');
  cpSync(join(HERE, 'fixtures', 'v27-static-site'), siteDir, { recursive: true });
  cpSync(join(HERE, 'fixtures', 'assets'), join(tempRoot, 'assets'), { recursive: true });
  const contractPath = join(siteDir, 'visual-contract.json');
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  contract.motion.patterns = [{ pattern: 'pinned-hero-chapter', source: 'test fixture' }];
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const result = await run(contractPath);
  assert.notEqual(result.code, 0, result.stdout);
  assert.match(result.stdout, /v2\.7 none mode has no patterns/);
});


test('v2.7 permits omitting public people only with an explicit reason; frozen legacy versions still require a named person', async (t) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'ades-v27-proof-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));
  const siteDir = join(tempRoot, 'site');
  cpSync(join(HERE, 'fixtures', 'v27-static-site'), siteDir, { recursive: true });
  cpSync(join(HERE, 'fixtures', 'assets'), join(tempRoot, 'assets'), { recursive: true });
  const contractPath = join(siteDir, 'visual-contract.json');
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  contract.proof.namedPeople = [];
  contract.proof.namedPeopleOmissionReason = 'No individual is verified and approved for public identification in this project brief; the prototype intentionally omits staff profiles.';
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const accepted = await run(contractPath);
  assert.equal(accepted.code, 0, accepted.stdout + '\n' + accepted.stderr);
  assert.match(accepted.stdout, /reasoned public-profile omission/);

  delete contract.proof.namedPeopleOmissionReason;
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const rejected = await run(contractPath);
  assert.notEqual(rejected.code, 0, rejected.stdout);
  assert.match(rejected.stdout, /namedPeopleOmissionReason/);

  contract.schemaVersion = 2.6;
  contract.proof.namedPeopleOmissionReason = 'No individual is verified and approved for public identification in this project brief; the prototype intentionally omits staff profiles.';
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const legacy = await run(contractPath);
  assert.notEqual(legacy.code, 0, legacy.stdout);
  assert.match(legacy.stdout, /v2.3-v2.6: at least one named person/);
});


test('v2.7 commercial QA permits an explicitly reasoned omission, not an unexplained empty people list', () => {
  const commercialQA = readFileSync(join(REPO, 'scripts', 'qa-commercial.mjs'), 'utf8');
  assert.match(commercialQA, /v27Active && omissionReason\.length >= 20/);
  assert.match(commercialQA, /empty list is permitted only in v2\.7 with namedPeopleOmissionReason/);
});
