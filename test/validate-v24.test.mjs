// test/validate-v24.test.mjs — v2.4 contract validator tests (node:test, no deps).
//
// The validator runs on argv and calls process.exit, so it is always
// spawned as a child process (execFile), never imported.
//
// Every run sets ADES_PATTERNS_DIR to the frozen fixture library
// (test/fixtures/v24-patterns/, 5 names) so the suite runs anywhere and
// does not depend on the state of the real data/patterns/ library, which
// the parallel library agent is still growing (run-it-anywhere rule,
// 2026-12-02: no test may read paths outside the repo — the fixture
// library IS inside the repo).
//
// Count pins (verified by running the validator):
// - A valid v2.4 contract runs 361 checks: 324 in the v2.2+v2.3 base
//   layers + 37 in the v2.4 delta (patterns 12 + colorRoles 9 + copy 5 +
//   focalPoint 2 + photo 2 + sections 7). The gate checks are only
//   emitted when the parent is missing, so a valid contract never sees
//   them.
// - A valid v2.3 contract runs 334 checks through the v2.4 validator
//   (322 base + the 12 emitted v2.4 delta checks) and fails exactly
//   those 12.
// - The Senja v2.2 contract runs 321 checks: its 260-check v2.2 portion
//   all passes, and all 61 delta checks fail (49 v2.3 + 12 v2.4).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);
const VALIDATOR = join(REPO, 'scripts', 'qa-creative-contract-v2.4.mjs');
const FIXTURE_DIR = join(HERE, 'fixtures');
const FIXTURE_CONTRACT = join(FIXTURE_DIR, 'valid-v2.4-contract.json');
const V23_CONTRACT = join(FIXTURE_DIR, 'valid-v2.3-contract.json');
// Senja v2.2 contract — vendored as a fixture (contract verbatim + a stub
// site) so the suite runs anywhere. Never edit the vendored contract.
const SENJA_CONTRACT = join(FIXTURE_DIR, 'senja-v22', 'visual-contract.json');
const PATTERN_LIB = join(FIXTURE_DIR, 'v24-patterns');

const VALID_TOTAL = 361;
const V23_TOTAL = 334;
const V23_PASSED = 322;
const V23_DELTA_FAILS = 12;
const SENJA_TOTAL = 321;
const SENJA_PASSED = 260;
const SENJA_DELTA_FAILS = 61;

function runValidator(contractPath) {
  return new Promise((resolvePromise) => {
    execFile('node', [VALIDATOR, contractPath],
      { timeout: 30000, env: { ...process.env, ADES_PATTERNS_DIR: PATTERN_LIB } },
      (err, stdout, stderr) => {
        resolvePromise({
          code: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
          stdout: String(stdout),
          stderr: String(stderr),
        });
      });
  });
}

// "FAIL  <check name> — <detail>" -> "<check name>"
function failNames(stdout) {
  return stdout
    .split('\n')
    .filter((line) => line.startsWith('FAIL'))
    .map((line) => line.replace(/^FAIL\s+/, '').split(' — ')[0]);
}

function loadFixtureContract() {
  return JSON.parse(readFileSync(FIXTURE_CONTRACT, 'utf8'));
}

// Copy the whole fixture dir to a temp dir and mutate the contract there.
// The validator reads index.html and the image stubs next to the contract,
// so a variant needs the full directory, not just the JSON.
function makeVariant(t, mutate) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-v24-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(FIXTURE_DIR, dir, { recursive: true });
  const contract = loadFixtureContract();
  mutate(contract);
  writeFileSync(join(dir, 'valid-v2.4-contract.json'), JSON.stringify(contract, null, 2) + '\n');
  return join(dir, 'valid-v2.4-contract.json');
}

// A variant must fail with EXACTLY the given check names (order-free).
// The verdict line goes to stderr (console.error); the check lines go to
// stdout — so the verdict is matched against the combined output.
async function assertFailsExactly(contractPath, expectedNames) {
  const { code, stdout, stderr } = await runValidator(contractPath);
  assert.notEqual(code, 0, `expected a non-zero exit; stdout:\n${stdout}`);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.4 FAIL/);
  const names = failNames(stdout);
  assert.deepEqual(
    [...names].sort(),
    [...expectedNames].sort(),
    `expected exactly these failures:\n${expectedNames.join('\n')}\nbut got:\n${names.join('\n')}`,
  );
}

test('valid v2.4 contract passes: 361/361, CONTRACT v2.4 PASS', async () => {
  const { code, stdout } = await runValidator(FIXTURE_CONTRACT);
  assert.equal(code, 0, stdout);
  assert.match(stdout, new RegExp(`${VALID_TOTAL}/${VALID_TOTAL} checks passed\\.`));
  assert.match(stdout, /CONTRACT v2\.4 PASS/);
  assert.deepEqual(failNames(stdout), []);
});

test('missing-patterns: no patterns array fails exactly the patterns check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.patterns; });
  await assertFailsExactly(p, ['v2.4 patterns is an array of >= 3 named patterns']);
});

test('two-patterns: fewer than 3 patterns fails exactly the patterns count check', async (t) => {
  const p = makeVariant(t, (c) => { c.patterns = c.patterns.slice(0, 2); });
  await assertFailsExactly(p, ['v2.4 patterns is an array of >= 3 named patterns']);
});

test('unknown-pattern: a pattern name outside the library fails exactly its existence check', async (t) => {
  const p = makeVariant(t, (c) => { c.patterns[4].pattern = 'not-a-real-pattern'; });
  await assertFailsExactly(p, ['v2.4 patterns[4] "not-a-real-pattern" exists in the pattern library']);
});

test('non-kebab-pattern: a non-kebab-case pattern name fails exactly its shape check', async (t) => {
  const p = makeVariant(t, (c) => { c.patterns[0].pattern = 'HeroPromiseH1'; });
  await assertFailsExactly(p, ['v2.4 patterns[0] has a kebab-case pattern name and a source']);
});

test('duplicate-pattern: naming one pattern twice fails exactly the uniqueness check', async (t) => {
  const p = makeVariant(t, (c) => { c.patterns[1].pattern = c.patterns[0].pattern; });
  await assertFailsExactly(p, ['v2.4 pattern names are unique']);
});

test('no-source: a pattern without a source fails exactly its shape check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.patterns[0].source; });
  await assertFailsExactly(p, ['v2.4 patterns[0] has a kebab-case pattern name and a source']);
});

test('missing-role: a palette token without a role fails exactly the coverage check', async (t) => {
  // Delete the terra (brand) role: brand/background/signal counts still
  // pass, so the coverage check is the only failure.
  const p = makeVariant(t, (c) => { delete c.colorRoles.roles.terra; });
  await assertFailsExactly(p, ['v2.4 colorRoles.roles covers every palette token exactly once']);
});

test('signal-cap-7: signalMaxElements 7 fails exactly the system-cap check', async (t) => {
  const p = makeVariant(t, (c) => { c.colorRoles.signalMaxElements = 7; });
  await assertFailsExactly(p, ['v2.4 colorRoles.signalMaxElements is an integer 1–6 (system cap 6)']);
});

test('signal-hex-is-brand: signalHex pointing at a brand token fails exactly the signal-hex check', async (t) => {
  const p = makeVariant(t, (c) => { c.colorRoles.signalHex = '#f59e0b'; });
  await assertFailsExactly(p, ['v2.4 colorRoles.signalHex equals a signal-role token hex']);
});

test('long-h1-line: an H1 line over maxWordsPerLine fails exactly its word-count check', async (t) => {
  const p = makeVariant(t, (c) => { c.hero.h1Lines[0] = 'POTONG RAPI SEKARANG JUGA.'; });
  await assertFailsExactly(p, ['v2.4 hero.h1Lines[0] is <= 3 words (a promise, not a sentence)']);
});

test('wrong-focal-point: loudElement not "h1" fails exactly the loudElement check', async (t) => {
  const p = makeVariant(t, (c) => { c.hero.focalPoint.loudElement = 'h2'; });
  await assertFailsExactly(p, ['v2.4 hero.focalPoint.loudElement is exactly "h1"']);
});

test('two-loud: maxLoudElements 2 fails exactly the maxLoudElements check', async (t) => {
  const p = makeVariant(t, (c) => { c.hero.focalPoint.maxLoudElements = 2; });
  await assertFailsExactly(p, ['v2.4 hero.focalPoint.maxLoudElements is exactly 1']);
});

test('no-photo: missing hero.photo fails exactly the photo gate check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.hero.photo; });
  await assertFailsExactly(p, ['v2.4 hero.photo is an object']);
});

test('bad-photo-type: an unrecognised photoType fails exactly the photoType check', async (t) => {
  const p = makeVariant(t, (c) => { c.hero.photo.photoType = 'stockSmile'; });
  await assertFailsExactly(p, ['v2.4 hero.photo.photoType is humanMoment | interior | product | illustration | other']);
});

test('low-column-balance: minColumnBalance 0.3 fails exactly that section check', async (t) => {
  const p = makeVariant(t, (c) => { c.sections[0].minColumnBalance = 0.3; });
  await assertFailsExactly(p, ['v2.4 sections[0] (Hero) minColumnBalance is 0.4–0.9']);
});

test('v2.3 contract fails v2.4 with exactly the 12 delta checks', async () => {
  assert.ok(existsSync(V23_CONTRACT), `v2.3 contract not found (read-only): ${V23_CONTRACT}`);
  const v23 = JSON.parse(readFileSync(V23_CONTRACT, 'utf8'));
  const { code, stdout, stderr } = await runValidator(V23_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.4 FAIL/);
  assert.match(stdout, new RegExp(`${V23_PASSED}/${V23_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, V23_DELTA_FAILS,
    `expected ${V23_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  for (const name of names) assert.ok(name.startsWith('v2.4 '), `non-delta failure: ${name}`);
  const expected = [
    'v2.4 patterns is an array of >= 3 named patterns',
    'v2.4 colorRoles is an object',
    'v2.4 hero.copy is an object',
    'v2.4 hero.focalPoint is an object',
    'v2.4 hero.photo is an object',
    ...v23.sections.map((s, i) => `v2.4 sections[${i}] (${s.name}) minColumnBalance is 0.4–0.9`),
  ];
  assert.deepEqual([...names].sort(), [...expected].sort());
});

test('Senja v2.2 contract: v2.2 portion passes (260/260), delta fails with exactly the 61 checks (49 v2.3 + 12 v2.4)', async () => {
  assert.ok(existsSync(SENJA_CONTRACT), `Senja contract not found (read-only): ${SENJA_CONTRACT}`);
  const senja = JSON.parse(readFileSync(SENJA_CONTRACT, 'utf8'));
  const { code, stdout, stderr } = await runValidator(SENJA_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.4 FAIL/);
  assert.match(stdout, new RegExp(`${SENJA_PASSED}/${SENJA_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, SENJA_DELTA_FAILS,
    `expected ${SENJA_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  // No v2.2-branch failure: every FAIL line is a v2.3 or v2.4 delta check.
  for (const name of names) {
    assert.ok(name.startsWith('v2.3 ') || name.startsWith('v2.4 '), `non-delta failure: ${name}`);
  }
  // The v2.4 subset is exactly the 12 delta checks (5 gates + 7 sections).
  const v24 = names.filter((n) => n.startsWith('v2.4 '));
  assert.equal(v24.length, 12, `expected 12 v2.4 failures, got ${v24.length}:\n${v24.join('\n')}`);
  const expectedV24 = [
    'v2.4 patterns is an array of >= 3 named patterns',
    'v2.4 colorRoles is an object',
    'v2.4 hero.copy is an object',
    'v2.4 hero.focalPoint is an object',
    'v2.4 hero.photo is an object',
    ...senja.sections.map((s, i) => `v2.4 sections[${i}] (${s.name}) minColumnBalance is 0.4–0.9`),
  ];
  assert.deepEqual([...v24].sort(), [...expectedV24].sort());
});
