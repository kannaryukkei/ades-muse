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

test('v2.7 namedPeople brief-driven exception: empty array with labelled reason passes as WAIVED', async (t) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'ades-v27-named-people-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));
  const siteDir = join(tempRoot, 'site');
  cpSync(join(HERE, 'fixtures', 'v27-static-site'), siteDir, { recursive: true });
  cpSync(join(HERE, 'fixtures', 'assets'), join(tempRoot, 'assets'), { recursive: true });
  const contractPath = join(siteDir, 'visual-contract.json');
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  contract.proof.namedPeople = [];
  contract.proof.namedPeopleForbiddenByBrief = true;
  contract.proof.namedPeopleOmissionReason = 'The brief explicitly forbids staff identities for this benchmark site.';
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const result = await run(contractPath);
  assert.equal(result.code, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT v2\.7 PASS/);
  assert.match(result.stdout, /WAIVED — brief-driven exception/);
  assert.match(result.stdout, /v2\.7 proof\.namedPeople omission is labelled, not silent/);
});

test('v2.7 namedPeople: empty array without the exception fields still fails', async (t) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'ades-v27-named-people-fail-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));
  const siteDir = join(tempRoot, 'site');
  cpSync(join(HERE, 'fixtures', 'v27-static-site'), siteDir, { recursive: true });
  cpSync(join(HERE, 'fixtures', 'assets'), join(tempRoot, 'assets'), { recursive: true });
  const contractPath = join(siteDir, 'visual-contract.json');
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  contract.proof.namedPeople = [];
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const result = await run(contractPath);
  assert.notEqual(result.code, 0, result.stdout);
  assert.match(result.stdout, /v2\.3 proof\.namedPeople is an array of >= 1 named person/);
});

test('v2.7 namedPeople: omission fields without the brief flag, or alongside names, still fail', async (t) => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'ades-v27-named-people-misuse-'));
  t.after(() => rmSync(tempRoot, { recursive: true, force: true }));
  const siteDir = join(tempRoot, 'site');
  cpSync(join(HERE, 'fixtures', 'v27-static-site'), siteDir, { recursive: true });
  cpSync(join(HERE, 'fixtures', 'assets'), join(tempRoot, 'assets'), { recursive: true });
  const contractPath = join(siteDir, 'visual-contract.json');
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  // Reason present but the brief does not forbid staff identities: no waiver.
  contract.proof.namedPeople = [];
  contract.proof.namedPeopleForbiddenByBrief = false;
  contract.proof.namedPeopleOmissionReason = 'No real person was verified for public identification.';
  writeFileSync(contractPath, JSON.stringify(contract, null, 2));
  const noFlag = await run(contractPath);
  assert.notEqual(noFlag.code, 0, noFlag.stdout);
  assert.match(noFlag.stdout, /v2\.7 proof\.namedPeople omission is labelled, not silent/);
  // Names present AND omission fields present: contradictory, no waiver.
  const contract2 = JSON.parse(readFileSync(join(HERE, 'fixtures', 'v27-static-site', 'visual-contract.json'), 'utf8'));
  contract2.proof.namedPeopleForbiddenByBrief = true;
  contract2.proof.namedPeopleOmissionReason = 'The brief explicitly forbids staff identities for this benchmark site.';
  writeFileSync(contractPath, JSON.stringify(contract2, null, 2));
  const withNames = await run(contractPath);
  assert.notEqual(withNames.code, 0, withNames.stdout);
  assert.match(withNames.stdout, /v2\.7 proof\.namedPeople omission is labelled, not silent/);
});
