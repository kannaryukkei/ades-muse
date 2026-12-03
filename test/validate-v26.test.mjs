// test/validate-v26.test.mjs — v2.6 contract validator tests (node:test, no deps).
//
// The validator runs on argv and calls process.exit, so it is always
// spawned as a child process (execFile), never imported.
//
// Every run sets ADES_PATTERNS_DIR to the frozen fixture library
// (test/fixtures/v25-patterns/, 10 names: the 5 v2.4 visual patterns +
// the 5 v2.5 motion patterns) so the suite runs anywhere and does not
// depend on the state of the real data/patterns/ library, which is still
// growing (run-it-anywhere rule, 2026-12-02: no test may read paths
// outside the repo — the fixture library IS inside the repo). v2.6 needs
// no new pattern library: the vocabulary enum is hardcoded in the
// validator.
//
// Count pins (verified by running the validator):
// - A valid v2.6 contract runs 429 checks: 400 in the v2.2+v2.3+v2.4+v2.5
//   base layers (the v2.5 contract's 400) + 29 in the v2.6 delta
//   (vocabulary 6 + interactions/G1 11 + signature 5 + rejected 3 +
//   budget caps 2 + page signature 2). The parent-object gate checks
//   (motion.vocabulary / motion.interactions / motion.signature /
//   motion.rejected / motion.budget) are only emitted when the parent is
//   missing, so a valid contract never sees them — the v2.5 pattern,
//   exactly.
// - A valid v2.5 contract runs 406 checks through the v2.6 validator
//   (400 base + the 6 emitted v2.6 delta checks) and fails exactly
//   those 6: V1, I1, S0, R1, B1, B2.
// - A valid v2.4 contract runs 371 checks (361 base + 5 v2.5 parent
//   gates + 5 v2.6 parent gates) and fails exactly those 10.
// - The Senja v2.2 contract runs 331 checks: its 260-check v2.2 portion
//   all passes, and all 71 delta checks fail (49 v2.3 + 12 v2.4 + 5 v2.5
//   + 5 v2.6).
//
// Two decisions the spec left to the builder, recorded here (SPEC-V26.md
// §3.2.4/§3.2.5):
// - P2 is only emitted when P1 passes: a count of zero IS the presence
//   failure, not a second failure (test page-no-signature expects
//   exactly [P1]).
// - I5 is only emitted when motion.signature is an object AND
//   motion.interactions is an array: without a signature there is no
//   pair to compare, and without an interactions array there is nowhere
//   for the pair to appear.
// - I3/S2 (effect-in-vocabulary) are only emitted when motion.vocabulary
//   is a non-empty array: the vocabulary is their parent, and a missing
//   or empty vocabulary would otherwise fail V1 + three I3 + S2 for one
//   root cause. This is the parent-gate pattern (§2.2), not a weakening:
//   on a contract WITH a vocabulary the checks emit exactly as counted.
// - Test signature-webgl-true-without-budget deviates from the spec's
//   single-failure expectation: setting budget.maxWebGL = 0 ALSO fails
//   the v2.5 budget-count check ('v2.5 WebGL canvases in the page
//   (data-webgl) <= motion.budget.maxWebGL', 1 <= 0), because the v2.5
//   count check shares the same cap. The test expects exactly those two
//   failures. No single mutation can fail S5 alone through the maxWebGL
//   path — the library-'none' path fails the v2.5 fallback check instead.
//   (Verified by running the variant; see BUILD-NOTES-CODE.md.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);
const VALIDATOR = join(REPO, 'scripts', 'qa-creative-contract-v2.6.mjs');
const FIXTURE_DIR = join(HERE, 'fixtures');
const FIXTURE_CONTRACT = join(FIXTURE_DIR, 'valid-v2.6-contract.json');
const V25_CONTRACT = join(FIXTURE_DIR, 'valid-v2.5-contract.json');
const V24_CONTRACT = join(FIXTURE_DIR, 'valid-v2.4-contract.json');
// Senja v2.2 contract — vendored as a fixture (contract verbatim + a stub
// site) so the suite runs anywhere. Never edit the vendored contract.
const SENJA_CONTRACT = join(FIXTURE_DIR, 'senja-v22', 'visual-contract.json');
const PATTERN_LIB = join(FIXTURE_DIR, 'v25-patterns');

const VALID_TOTAL = 429;
const V25_TOTAL = 406;
const V25_PASSED = 400;
const V25_DELTA_FAILS = 6;
const V24_TOTAL = 371;
const V24_PASSED = 361;
const V24_DELTA_FAILS = 10;
const SENJA_TOTAL = 331;
const SENJA_PASSED = 260;
const SENJA_DELTA_FAILS = 71;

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

// Copy the whole fixture dir to a temp dir and mutate the contract there
// (and, for page variants, the stub index.html next to it). The validator
// reads index.html and the vendored motion files next to the contract,
// so a variant needs the full directory, not just the JSON.
function makeVariant(t, mutate, htmlMutate) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-v26-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(FIXTURE_DIR, dir, { recursive: true });
  const contract = loadFixtureContract();
  mutate(contract);
  writeFileSync(join(dir, 'valid-v2.6-contract.json'), JSON.stringify(contract, null, 2) + '\n');
  if (htmlMutate) {
    const indexPath = join(dir, 'index.html');
    writeFileSync(indexPath, htmlMutate(readFileSync(indexPath, 'utf8')));
  }
  return join(dir, 'valid-v2.6-contract.json');
}

// A variant must fail with EXACTLY the given check names (order-free).
// The verdict line goes to stderr (console.error); the check lines go to
// stdout — so the verdict is matched against the combined output.
async function assertFailsExactly(contractPath, expectedNames) {
  const { code, stdout, stderr } = await runValidator(contractPath);
  assert.notEqual(code, 0, `expected a non-zero exit; stdout:\n${stdout}`);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.6 FAIL/);
  const names = failNames(stdout);
  assert.deepEqual(
    [...names].sort(),
    [...expectedNames].sort(),
    `expected exactly these failures:\n${expectedNames.join('\n')}\nbut got:\n${names.join('\n')}`,
  );
}

test('valid v2.6 contract passes: 429/429, CONTRACT v2.6 PASS', async () => {
  const { code, stdout } = await runValidator(FIXTURE_CONTRACT);
  assert.equal(code, 0, stdout);
  assert.match(stdout, new RegExp(`${VALID_TOTAL}/${VALID_TOTAL} checks passed\\.`));
  assert.match(stdout, /CONTRACT v2\.6 PASS/);
  assert.deepEqual(failNames(stdout), []);
});

test('missing-vocabulary: no motion.vocabulary array fails exactly the vocabulary check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.vocabulary; });
  await assertFailsExactly(p, ['v2.6 motion.vocabulary is an array of >= 1 effect name from the §8.4 list']);
});

test('empty-vocabulary: an empty vocabulary array fails exactly the vocabulary check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.vocabulary = []; });
  await assertFailsExactly(p, ['v2.6 motion.vocabulary is an array of >= 1 effect name from the §8.4 list']);
});

test('vocabulary-not-in-enum: an entry outside the §8.4 enum fails exactly its enum check', async (t) => {
  // 'glitch' is appended, not substituted: substituting would also break
  // the interaction that used the replaced name (its I3 check).
  const p = makeVariant(t, (c) => { c.motion.vocabulary.push('glitch'); });
  await assertFailsExactly(p, ['v2.6 motion.vocabulary[4] "glitch" is in the §8.4 vocabulary enum']);
});

test('duplicate-vocabulary: naming one effect twice fails exactly the uniqueness check', async (t) => {
  // Appended, not substituted, for the same reason as above: the
  // duplicate name is still in the enum, so only the uniqueness check
  // fails.
  const p = makeVariant(t, (c) => { c.motion.vocabulary.push('pop-in'); });
  await assertFailsExactly(p, ['v2.6 motion.vocabulary names are unique']);
});

test('missing-interactions: no motion.interactions array fails exactly the interactions check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.interactions; });
  await assertFailsExactly(p, ['v2.6 motion.interactions is an array of >= 1 strong interaction']);
});

test('interaction-bad-shape: an interaction without a purpose fails exactly its shape check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.interactions[0].purpose; });
  await assertFailsExactly(p, ['v2.6 motion.interactions[0] (Hero) has section + effect + trigger + purpose + fallback']);
});

test('interaction-effect-not-in-vocabulary: an effect in the §8.4 enum but not in this build\'s vocabulary fails exactly its vocabulary check', async (t) => {
  // 'particles' IS in the §8.4 enum but is NOT in the fixture's
  // vocabulary — this proves the check binds to the build's own list,
  // not merely to the enum (SPEC-V26.md §3.2.2 decision 2).
  const p = makeVariant(t, (c) => { c.motion.interactions[0].effect = 'particles'; });
  await assertFailsExactly(p, ['v2.6 motion.interactions[0] effect "particles" is in motion.vocabulary']);
});

test('hero-two-interactions: a second strong interaction in Hero fails exactly the G1 check', async (t) => {
  // The added interaction uses an effect from the vocabulary, a valid
  // trigger and fallback, so only the per-section count fails — the G1
  // fix does not weaken the gate for two NON-signature interactions.
  const p = makeVariant(t, (c) => {
    c.motion.interactions.push({
      section: 'Hero', effect: 'pop-in', trigger: 'scroll',
      purpose: 'A second strong interaction in the hero', fallback: 'scroll-reveal',
    });
  });
  await assertFailsExactly(p, ['v2.6 section "Hero" has at most 1 strong interaction (signature excluded)']);
});

test('signature-excluded-from-g1: a v40-like contract — Hero with the signature + exactly 1 interaction — passes', async (t) => {
  // The fixture itself is already v40-like (signature in Hero + one
  // Hero interaction). This variant strips the other two interactions so
  // the ONLY interaction in the whole contract is the Hero annotation
  // toggle next to the signature: 429 - 6 (2 interactions x I2+I3+I4)
  // = 423 checks, all passing. On the old gate this Hero (signature +
  // toggle = 2 "interactions") failed G1; on v2.6 it passes BECAUSE the
  // signature is not counted per section.
  const p = makeVariant(t, (c) => { c.motion.interactions = c.motion.interactions.slice(0, 1); });
  const { code, stdout } = await runValidator(p);
  assert.equal(code, 0, stdout);
  assert.match(stdout, /423\/423 checks passed\./);
  assert.match(stdout, /CONTRACT v2\.6 PASS/);
  assert.deepEqual(failNames(stdout), []);
});

test('signature-in-interactions: the signature pair also listed as an interaction fails exactly the build-level check', async (t) => {
  // The Hero interaction's effect is CHANGED to the signature effect
  // (not added): the Hero still has 1 interaction, so I4 still passes
  // and only I5 fails.
  const p = makeVariant(t, (c) => { c.motion.interactions[0].effect = 'kinetic-typography'; });
  await assertFailsExactly(p, ['v2.6 motion.signature is declared at build level only, not also in motion.interactions']);
});

test('missing-signature: no motion.signature fails exactly the signature check (and no page check is emitted)', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.signature; });
  await assertFailsExactly(p, ['v2.6 motion.signature is an object']);
});

test('signature-section-unknown: a signature section outside sections[] fails exactly the section check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.signature.section = 'Tidak Ada'; });
  await assertFailsExactly(p, ['v2.6 motion.signature.section names a section in sections[]']);
});

test('signature-effect-not-in-vocabulary: a signature effect outside the vocabulary fails exactly the effect check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.signature.effect = 'particles'; });
  await assertFailsExactly(p, ['v2.6 motion.signature.effect is in motion.vocabulary']);
});

test('signature-justification-short: a justification under 20 chars fails exactly the justification check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.signature.justification = 'Too short.'; });
  await assertFailsExactly(p, ['v2.6 motion.signature.justification is present (>= 20 chars)']);
});

test('signature-webgl-not-boolean: a non-boolean signature.webgl fails exactly the boolean check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.signature.webgl = 'yes'; });
  await assertFailsExactly(p, ['v2.6 motion.signature.webgl is a boolean']);
});

test('signature-webgl-true-without-budget: a WebGL signature with maxWebGL 0 fails the consistency check — and the v2.5 budget-count check that shares the cap', async (t) => {
  // SPEC-V26.md §3.2.5 #17 expected exactly [S5]; that is unachievable
  // through the maxWebGL path: the v2.5 budget-count check counts the
  // same cap (1 canvas <= 0 fails). See the header comment above.
  const p = makeVariant(t, (c) => { c.motion.signature.webgl = true; c.motion.budget.maxWebGL = 0; });
  await assertFailsExactly(p, [
    'v2.6 motion.signature.webgl true requires budget.maxWebGL 1 and a WebGL library',
    'v2.5 WebGL canvases in the page (data-webgl) <= motion.budget.maxWebGL',
  ]);
});

test('missing-rejected: no motion.rejected array fails exactly the rejected check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.rejected; });
  await assertFailsExactly(p, ['v2.6 motion.rejected is a non-empty array']);
});

test('rejected-empty: an empty rejected array fails exactly the rejected check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.rejected = []; });
  await assertFailsExactly(p, ['v2.6 motion.rejected is a non-empty array']);
});

test('rejected-entry-empty: an empty rejected entry fails exactly its entry check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.rejected[0] = ''; });
  await assertFailsExactly(p, ['v2.6 motion.rejected[0] names a rejected effect (>= 3 chars)']);
});

test('budget-maxInteractionsPerSection-2: maxInteractionsPerSection 2 fails exactly that cap check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.budget.maxInteractionsPerSection = 2; });
  await assertFailsExactly(p, ['v2.6 motion.budget.maxInteractionsPerSection is exactly 1']);
});

test('budget-maxSignatureElements-0: maxSignatureElements 0 fails exactly that cap check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.budget.maxSignatureElements = 0; });
  await assertFailsExactly(p, ['v2.6 motion.budget.maxSignatureElements is exactly 1']);
});

test('page-no-signature: a declared signature with no data-signature element fails exactly the page check', async (t) => {
  const p = makeVariant(t, (c) => { /* contract unchanged */ },
    // No trailing '\n' in the search string: on a CRLF checkout the line
    // ends '\r\n', so a '\n'-terminated pattern never matches and the
    // replace silently no-ops, leaving the fixture unmutated.
    (html) => html.replace('  <div data-signature>Pinned monument (marker only, not rendered).</div>', ''));
  // P2 is NOT emitted here: a count of zero is the presence failure
  // (P1), not a second failure. See the header comment above.
  await assertFailsExactly(p, ['v2.6 page marks the signature element with data-signature']);
});

test('page-two-signatures: a second data-signature element fails exactly the exactly-one check', async (t) => {
  const p = makeVariant(t, (c) => { /* contract unchanged */ },
    (html) => html.replace('  <div data-signature>Pinned monument (marker only, not rendered).</div>',
      '  <div data-signature>Pinned monument (marker only, not rendered).</div>\n  <div data-signature>A second signature element — over budget.</div>'));
  await assertFailsExactly(p, ['v2.6 exactly one data-signature element in the page']);
});

test('v2.5 contract fails v2.6 with exactly the 6 delta checks', async () => {
  assert.ok(existsSync(V25_CONTRACT), `v2.5 contract not found (read-only): ${V25_CONTRACT}`);
  const { code, stdout, stderr } = await runValidator(V25_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.6 FAIL/);
  assert.match(stdout, new RegExp(`${V25_PASSED}/${V25_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, V25_DELTA_FAILS,
    `expected ${V25_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  for (const name of names) assert.ok(name.startsWith('v2.6 '), `non-delta failure: ${name}`);
  const expected = [
    'v2.6 motion.vocabulary is an array of >= 1 effect name from the §8.4 list',
    'v2.6 motion.interactions is an array of >= 1 strong interaction',
    'v2.6 motion.signature is an object',
    'v2.6 motion.rejected is a non-empty array',
    'v2.6 motion.budget.maxInteractionsPerSection is exactly 1',
    'v2.6 motion.budget.maxSignatureElements is exactly 1',
  ];
  assert.deepEqual([...names].sort(), [...expected].sort());
});

test('v2.4 contract fails v2.6 with exactly the 10 delta checks', async () => {
  assert.ok(existsSync(V24_CONTRACT), `v2.4 contract not found (read-only): ${V24_CONTRACT}`);
  const { code, stdout, stderr } = await runValidator(V24_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.6 FAIL/);
  assert.match(stdout, new RegExp(`${V24_PASSED}/${V24_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, V24_DELTA_FAILS,
    `expected ${V24_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  for (const name of names) {
    assert.ok(name.startsWith('v2.5 ') || name.startsWith('v2.6 '), `non-delta failure: ${name}`);
  }
  // The v2.5 subset is exactly the 5 parent checks; the v2.6 subset is
  // exactly the 5 parent gates (the v2.4 contract has no motion.budget,
  // so B0 is emitted instead of B1+B2).
  const v25 = names.filter((n) => n.startsWith('v2.5 '));
  assert.equal(v25.length, 5, `expected 5 v2.5 failures, got ${v25.length}:\n${v25.join('\n')}`);
  const expectedV25 = [
    'v2.5 motion.patterns is an array of >= 2 named motion patterns',
    'v2.5 motion.budget is an object',
    'v2.5 motion.lenis is an object',
    'v2.5 motion.webgl is an object',
    'v2.5 motion.cssScrollDriven is a boolean',
  ];
  assert.deepEqual([...v25].sort(), [...expectedV25].sort());
  const v26 = names.filter((n) => n.startsWith('v2.6 '));
  assert.equal(v26.length, 5, `expected 5 v2.6 failures, got ${v26.length}:\n${v26.join('\n')}`);
  const expectedV26 = [
    'v2.6 motion.vocabulary is an array of >= 1 effect name from the §8.4 list',
    'v2.6 motion.interactions is an array of >= 1 strong interaction',
    'v2.6 motion.signature is an object',
    'v2.6 motion.rejected is a non-empty array',
    'v2.6 motion.budget is an object',
  ];
  assert.deepEqual([...v26].sort(), [...expectedV26].sort());
});

test('Senja v2.2 contract: v2.2 portion passes (260/260), delta fails with exactly the 71 checks (49 v2.3 + 12 v2.4 + 5 v2.5 + 5 v2.6)', async () => {
  assert.ok(existsSync(SENJA_CONTRACT), `Senja contract not found (read-only): ${SENJA_CONTRACT}`);
  const { code, stdout, stderr } = await runValidator(SENJA_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.6 FAIL/);
  assert.match(stdout, new RegExp(`${SENJA_PASSED}/${SENJA_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, SENJA_DELTA_FAILS,
    `expected ${SENJA_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  // No v2.2-branch failure: every FAIL line is a v2.3, v2.4, v2.5 or
  // v2.6 delta check.
  for (const name of names) {
    assert.ok(name.startsWith('v2.3 ') || name.startsWith('v2.4 ') || name.startsWith('v2.5 ') || name.startsWith('v2.6 '), `non-delta failure: ${name}`);
  }
  // The v2.5 subset is exactly the 5 parent checks; the v2.6 subset is
  // exactly the 5 parent gates.
  const v25 = names.filter((n) => n.startsWith('v2.5 '));
  assert.equal(v25.length, 5, `expected 5 v2.5 failures, got ${v25.length}:\n${v25.join('\n')}`);
  const expectedV25 = [
    'v2.5 motion.patterns is an array of >= 2 named motion patterns',
    'v2.5 motion.budget is an object',
    'v2.5 motion.lenis is an object',
    'v2.5 motion.webgl is an object',
    'v2.5 motion.cssScrollDriven is a boolean',
  ];
  assert.deepEqual([...v25].sort(), [...expectedV25].sort());
  const v26 = names.filter((n) => n.startsWith('v2.6 '));
  assert.equal(v26.length, 5, `expected 5 v2.6 failures, got ${v26.length}:\n${v26.join('\n')}`);
  const expectedV26 = [
    'v2.6 motion.vocabulary is an array of >= 1 effect name from the §8.4 list',
    'v2.6 motion.interactions is an array of >= 1 strong interaction',
    'v2.6 motion.signature is an object',
    'v2.6 motion.rejected is a non-empty array',
    'v2.6 motion.budget is an object',
  ];
  assert.deepEqual([...v26].sort(), [...expectedV26].sort());
});
