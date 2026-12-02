// test/validate-v23.test.mjs — v2.3 contract validator tests (node:test, no deps).
//
// The validator runs on argv and calls process.exit, so it is always
// spawned as a child process (execFile), never imported.
//
// Count pins (verified by running the validator):
// - A valid v2.3 contract runs 322 checks: 252 in the v2.2 base layer +
//   70 in the v2.3 delta. (The 4 gate checks — proof / type.label /
//   rhythm / rhythm.jolt "is an object" — are only emitted when the parent
//   is missing, so a valid contract never sees them.)
// - The Senja v2.2 contract runs 309 checks: its 260-check v2.2 portion
//   all passes, and all 49 emitted delta checks fail.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);
const VALIDATOR = join(REPO, 'scripts', 'qa-creative-contract-v2.3.mjs');
const FIXTURE_DIR = join(HERE, 'fixtures');
const FIXTURE_CONTRACT = join(FIXTURE_DIR, 'valid-v2.3-contract.json');
// Senja v2.2 contract — vendored as a fixture (contract verbatim + a stub
// site: stub index.html, stub vendor files, stub images) so the suite runs
// anywhere. The real Pangkas Senja site stays in the goals workspace; the
// fixture is behaviourally identical — the validator gives 260/309 with the
// same 49 v2.3 delta failures on both. Never edit the vendored contract.
const SENJA_CONTRACT = join(FIXTURE_DIR, 'senja-v22', 'visual-contract.json');

const VALID_TOTAL = 322;
const SENJA_TOTAL = 309;
const SENJA_PASSED = 260;
const SENJA_DELTA_FAILS = 49;

function runValidator(contractPath) {
  return new Promise((resolvePromise) => {
    execFile('node', [VALIDATOR, contractPath], { timeout: 30000 }, (err, stdout, stderr) => {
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

// Copy the whole fixture dir (contract + stub index.html + stub assets)
// to a temp dir and mutate the contract there. The validator reads
// index.html and the image stubs next to the contract, so a variant needs
// the full directory, not just the JSON.
function makeVariant(t, mutate) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-v23-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(FIXTURE_DIR, dir, { recursive: true });
  const contract = loadFixtureContract();
  mutate(contract);
  writeFileSync(join(dir, 'valid-v2.3-contract.json'), JSON.stringify(contract, null, 2) + '\n');
  return join(dir, 'valid-v2.3-contract.json');
}

// A variant must fail with EXACTLY the given check names (order-free).
// The verdict line goes to stderr (console.error); the check lines go to
// stdout — so the verdict is matched against the combined output.
async function assertFailsExactly(contractPath, expectedNames) {
  const { code, stdout, stderr } = await runValidator(contractPath);
  assert.notEqual(code, 0, `expected a non-zero exit; stdout:\n${stdout}`);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.3 FAIL/);
  const names = failNames(stdout);
  assert.deepEqual(
    [...names].sort(),
    [...expectedNames].sort(),
    `expected exactly these failures:\n${expectedNames.join('\n')}\nbut got:\n${names.join('\n')}`,
  );
}

test('valid v2.3 contract passes: 322/322, CONTRACT v2.3 PASS', async () => {
  const { code, stdout } = await runValidator(FIXTURE_CONTRACT);
  assert.equal(code, 0, stdout);
  assert.match(stdout, new RegExp(`${VALID_TOTAL}/${VALID_TOTAL} checks passed\\.`));
  assert.match(stdout, /CONTRACT v2\.3 PASS/);
  assert.deepEqual(failNames(stdout), []);
});

test('missing-kicker: one section without kicker fails exactly that check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.sections[2].kicker; });
  await assertFailsExactly(p, ['v2.3 sections[2] (Cara Booking) kicker present (>= 3 chars)']);
});

test('display-weight-700: displayWeight 700 fails exactly the displayWeight check', async (t) => {
  const p = makeVariant(t, (c) => { c.type.displayWeight = 700; });
  await assertFailsExactly(p, ['v2.3 type.displayWeight is an integer >= 800']);
});

test('no-live-status: missing liveStatus fails exactly the liveStatus check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.hero.liveStatus; });
  await assertFailsExactly(p, ['v2.3 hero.liveStatus is a live-status element (>= 3 chars)']);
});

test('no-stateful-widget: missing statefulWidget fails exactly the statefulWidget check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.statefulWidget; });
  await assertFailsExactly(p, ['v2.3 motion.statefulWidget.kind is option-grid | accordion | tabs']);
});

test('adjacent-same-layout: two adjacent sections sharing a layoutPattern fail exactly the pair check', async (t) => {
  const p = makeVariant(t, (c) => { c.sections[3].layoutPattern = c.sections[2].layoutPattern; });
  await assertFailsExactly(p, ['v2.3 sections[2] and sections[3] have different layoutPattern values']);
});

test('no-proof: missing proof fails exactly the proof gate check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.proof; });
  await assertFailsExactly(p, ['v2.3 proof is an object']);
});

test('no-jolt: missing rhythm.jolt fails exactly the jolt gate check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.rhythm.jolt; });
  await assertFailsExactly(p, ['v2.3 rhythm.jolt is an object']);
});

test('no-spring: missing springEasing fails exactly the springEasing gate check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.springEasing; });
  await assertFailsExactly(p, ['v2.3 motion.springEasing is an array of >= 1 spring']);
});

test('h1lines-one-line: a single H1 line fails exactly the h1Lines length check', async (t) => {
  // highlightedLine is reset to 0 so the range check still passes and the
  // variant isolates the one defect (a single benefit line).
  const p = makeVariant(t, (c) => { c.hero.h1Lines = ['POTONG RAPI.']; c.hero.highlightedLine = 0; });
  await assertFailsExactly(p, ['v2.3 hero.h1Lines is an array of >= 2 benefit lines']);
});

test('action-color-equals-highlight: actionColor == highlightColor fails exactly the two action-colour checks', async (t) => {
  const p = makeVariant(t, (c) => { c.hero.actionColor = c.hero.highlightColor; });
  await assertFailsExactly(p, [
    'v2.3 hero.actionColor is a palette token whose role contains "action"',
    'v2.3 hero.actionColor differs from hero.highlightColor',
  ]);
});

test('Senja v2.2 contract: v2.2 portion passes (260/260), v2.3 delta fails with exactly the 49 delta checks', async () => {
  assert.ok(existsSync(SENJA_CONTRACT), `Senja contract not found (read-only): ${SENJA_CONTRACT}`);
  const senja = JSON.parse(readFileSync(SENJA_CONTRACT, 'utf8'));
  const { code, stdout, stderr } = await runValidator(SENJA_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.3 FAIL/);
  assert.match(stdout, new RegExp(`${SENJA_PASSED}/${SENJA_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, SENJA_DELTA_FAILS,
    `expected ${SENJA_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  // No v2.2-branch failure: every FAIL line is a v2.3 delta check.
  for (const name of names) assert.ok(name.startsWith('v2.3 '), `non-delta failure: ${name}`);
  // The failure list is exactly the delta checks: build the expected set
  // from the Senja contract's own section names.
  const expected = [
    'v2.3 hero.h1Lines is an array of >= 2 benefit lines',
    'v2.3 hero.highlightColor is a palette token',
    'v2.3 hero.liveStatus is a live-status element (>= 3 chars)',
    'v2.3 hero.actionColor is a palette token whose role contains "action"',
    'v2.3 hero.handoff.kind is marquee | ticker',
    ...senja.sections.flatMap((s, i) => [
      `v2.3 sections[${i}] (${s.name}) layoutPattern is a declared pattern`,
      `v2.3 sections[${i}] (${s.name}) kicker present (>= 3 chars)`,
      `v2.3 sections[${i}] (${s.name}) sub present (>= 3 chars)`,
      `v2.3 sections[${i}] (${s.name}) maxEmptyFieldRatio is 0–0.6`,
      `v2.3 sections[${i}] (${s.name}) minComponents is an integer >= 3`,
    ]),
    'v2.3 type.displayWeight is an integer >= 800',
    'v2.3 type.label is an object',
    'v2.3 proof is an object',
    'v2.3 motion.springEasing is an array of >= 1 spring',
    'v2.3 motion.persistentMotion.kind is marquee | ticker',
    'v2.3 motion.statefulWidget.kind is option-grid | accordion | tabs',
    'v2.3 motion.minHoverRules is an integer >= 10',
    'v2.3 motion.minTransitionRules is an integer >= 10',
    'v2.3 rhythm is an object',
  ];
  assert.deepEqual([...names].sort(), [...expected].sort());
});
