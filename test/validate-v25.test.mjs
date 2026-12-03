// test/validate-v25.test.mjs — v2.5 contract validator tests (node:test, no deps).
//
// The validator runs on argv and calls process.exit, so it is always
// spawned as a child process (execFile), never imported.
//
// Every run sets ADES_PATTERNS_DIR to the frozen fixture library
// (test/fixtures/v25-patterns/, 10 names: the 5 v2.4 visual patterns +
// the 5 v2.5 motion patterns) so the suite runs anywhere and does not
// depend on the state of the real data/patterns/ library, which is still
// growing (run-it-anywhere rule, 2026-12-02: no test may read paths
// outside the repo — the fixture library IS inside the repo).
//
// Count pins (verified by running the validator):
// - A valid v2.5 contract runs 400 checks: 369 in the v2.2+v2.3+v2.4 base
//   layers (the v2.4 contract's 361 + 8 for its 4 vendored motion files,
//   2 checks each) + 31 in the v2.5 delta (patterns 14 + budget caps 3 +
//   lenis fields 3 + webgl 2 + cssScrollDriven 1 + page presence 5 +
//   budget counts 3). The parent-object gate checks (motion.budget /
//   motion.lenis / motion.webgl / pattern-library presence) are only
//   emitted when the parent is missing, so a valid contract never sees
//   them — the v2.4 pattern, exactly.
// - A valid v2.4 contract runs 366 checks through the v2.5 validator
//   (361 base + the 5 emitted v2.5 parent checks) and fails exactly
//   those 5.
// - The Senja v2.2 contract runs 326 checks: its 260-check v2.2 portion
//   all passes, and all 66 delta checks fail (49 v2.3 + 12 v2.4 + 5 v2.5).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = dirname(HERE);
const VALIDATOR = join(REPO, 'scripts', 'qa-creative-contract-v2.5.mjs');
const FIXTURE_DIR = join(HERE, 'fixtures');
const FIXTURE_CONTRACT = join(FIXTURE_DIR, 'valid-v2.5-contract.json');
const V24_CONTRACT = join(FIXTURE_DIR, 'valid-v2.4-contract.json');
// Senja v2.2 contract — vendored as a fixture (contract verbatim + a stub
// site) so the suite runs anywhere. Never edit the vendored contract.
const SENJA_CONTRACT = join(FIXTURE_DIR, 'senja-v22', 'visual-contract.json');
const PATTERN_LIB = join(FIXTURE_DIR, 'v25-patterns');

const VALID_TOTAL = 400;
const V24_TOTAL = 366;
const V24_PASSED = 361;
const V24_DELTA_FAILS = 5;
const SENJA_TOTAL = 326;
const SENJA_PASSED = 260;
const SENJA_DELTA_FAILS = 66;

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
  const dir = mkdtempSync(join(tmpdir(), 'ades-v25-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(FIXTURE_DIR, dir, { recursive: true });
  const contract = loadFixtureContract();
  mutate(contract);
  writeFileSync(join(dir, 'valid-v2.5-contract.json'), JSON.stringify(contract, null, 2) + '\n');
  if (htmlMutate) {
    const indexPath = join(dir, 'index.html');
    writeFileSync(indexPath, htmlMutate(readFileSync(indexPath, 'utf8')));
  }
  return join(dir, 'valid-v2.5-contract.json');
}

// A variant must fail with EXACTLY the given check names (order-free).
// The verdict line goes to stderr (console.error); the check lines go to
// stdout — so the verdict is matched against the combined output.
async function assertFailsExactly(contractPath, expectedNames) {
  const { code, stdout, stderr } = await runValidator(contractPath);
  assert.notEqual(code, 0, `expected a non-zero exit; stdout:\n${stdout}`);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.5 FAIL/);
  const names = failNames(stdout);
  assert.deepEqual(
    [...names].sort(),
    [...expectedNames].sort(),
    `expected exactly these failures:\n${expectedNames.join('\n')}\nbut got:\n${names.join('\n')}`,
  );
}

test('valid v2.5 contract passes: 400/400, CONTRACT v2.5 PASS', async () => {
  const { code, stdout } = await runValidator(FIXTURE_CONTRACT);
  assert.equal(code, 0, stdout);
  assert.match(stdout, new RegExp(`${VALID_TOTAL}/${VALID_TOTAL} checks passed\\.`));
  assert.match(stdout, /CONTRACT v2\.5 PASS/);
  assert.deepEqual(failNames(stdout), []);
});

test('missing-patterns: no motion.patterns array fails exactly the patterns check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.patterns; });
  await assertFailsExactly(p, ['v2.5 motion.patterns is an array of >= 2 named motion patterns']);
});

test('one-pattern: fewer than 2 motion patterns fails exactly the patterns count check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.patterns = c.motion.patterns.slice(0, 1); });
  // slice(0,1) keeps the scrub pattern only: the count check fails AND
  // the pin-inclusion check fails (no pin pattern left).
  await assertFailsExactly(p, [
    'v2.5 motion.patterns is an array of >= 2 named motion patterns',
    'v2.5 motion.patterns includes at least one pin pattern',
  ]);
});

test('unknown-pattern: a motion pattern name outside the library fails exactly its existence check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.patterns[4].pattern = 'not-a-real-motion-pattern'; });
  await assertFailsExactly(p, ['v2.5 motion.patterns[4] "not-a-real-motion-pattern" exists in the pattern library']);
});

test('non-kebab-pattern: a non-kebab-case motion pattern name fails exactly its shape check', async (t) => {
  // 'scrub-Parallax-hero' still contains "scrub" (so the scrub-inclusion
  // check passes) but fails kebab-case (capital P).
  const p = makeVariant(t, (c) => { c.motion.patterns[0].pattern = 'scrub-Parallax-hero'; });
  await assertFailsExactly(p, ['v2.5 motion.patterns[0] has a kebab-case pattern name and a source']);
});

test('duplicate-pattern: naming one motion pattern twice fails exactly the uniqueness check', async (t) => {
  // Duplicate the Lenis pattern onto the WebGL slot: scrub + pin stay
  // declared, so only the uniqueness check fails.
  const p = makeVariant(t, (c) => { c.motion.patterns[3].pattern = c.motion.patterns[2].pattern; });
  await assertFailsExactly(p, ['v2.5 motion pattern names are unique']);
});

test('no-source: a motion pattern without a source fails exactly its shape check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.patterns[0].source; });
  await assertFailsExactly(p, ['v2.5 motion.patterns[0] has a kebab-case pattern name and a source']);
});

test('no-scrub: no scrub pattern declared fails exactly the scrub-inclusion check', async (t) => {
  // Replace the scrub pattern with a visual pattern that EXISTS in the
  // library (so the existence + uniqueness checks still pass) but
  // contains no "scrub".
  const p = makeVariant(t, (c) => { c.motion.patterns[0].pattern = 'hero-promise-h1'; });
  await assertFailsExactly(p, ['v2.5 motion.patterns includes at least one scrub pattern']);
});

test('no-pin: no pin pattern declared fails exactly the pin-inclusion check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.patterns[1].pattern = 'hero-promise-h1'; });
  await assertFailsExactly(p, ['v2.5 motion.patterns includes at least one pin pattern']);
});

test('missing-budget: no motion.budget fails exactly the budget check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.budget; });
  await assertFailsExactly(p, ['v2.5 motion.budget is an object']);
});

test('budget-cap-3: maxPinnedSections 3 fails exactly that cap check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.budget.maxPinnedSections = 3; });
  await assertFailsExactly(p, ['v2.5 motion.budget.maxPinnedSections is an integer 0–2']);
});

test('budget-webgl-2: maxWebGL 2 fails exactly that cap check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.budget.maxWebGL = 2; });
  await assertFailsExactly(p, ['v2.5 motion.budget.maxWebGL is an integer 0–1']);
});

test('missing-lenis: no motion.lenis fails exactly the lenis check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.lenis; });
  await assertFailsExactly(p, ['v2.5 motion.lenis is an object']);
});

test('lenis-touch-false: disabledOnTouch false fails exactly that check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.lenis.disabledOnTouch = false; });
  await assertFailsExactly(p, ['v2.5 motion.lenis.disabledOnTouch is exactly true']);
});

test('lenis-reduced-false: disabledOnReducedMotion false fails exactly that check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.lenis.disabledOnReducedMotion = false; });
  await assertFailsExactly(p, ['v2.5 motion.lenis.disabledOnReducedMotion is exactly true']);
});

test('missing-webgl: no motion.webgl fails exactly the webgl check', async (t) => {
  const p = makeVariant(t, (c) => { delete c.motion.webgl; });
  await assertFailsExactly(p, ['v2.5 motion.webgl is an object']);
});

test('webgl-fallback-none: library ogl with fallback "none" fails exactly the fallback check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.webgl.fallback = 'none'; });
  await assertFailsExactly(p, ['v2.5 motion.webgl.fallback is "static-image" when a WebGL library is used, "none" when library is "none"']);
});

test('webgl-none-with-static-fallback: library "none" with fallback "static-image" fails exactly the fallback check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.webgl.library = 'none'; });
  await assertFailsExactly(p, ['v2.5 motion.webgl.fallback is "static-image" when a WebGL library is used, "none" when library is "none"']);
});

test('css-scroll-driven-string: a non-boolean cssScrollDriven fails exactly that check', async (t) => {
  const p = makeVariant(t, (c) => { c.motion.cssScrollDriven = 'yes'; });
  await assertFailsExactly(p, ['v2.5 motion.cssScrollDriven is a boolean']);
});

test('page-no-scrub: a declared scrub pattern with no data-scrub element fails exactly the page check', async (t) => {
  const p = makeVariant(t, (c) => { /* contract unchanged */ },
    // No trailing '\n' in the search string: on a CRLF checkout the line
    // ends '\r\n', so a '\n'-terminated pattern never matches and the
    // replace silently no-ops, leaving the fixture unmutated.
    (html) => html.replace('  <div data-scrub>Hero visual — scrubbed parallax (marker only, not rendered).</div>', ''));
  await assertFailsExactly(p, ['v2.5 page marks scrubbed elements with data-scrub']);
});

test('page-no-fallback: a WebGL library with no data-webgl-fallback image fails exactly the page check', async (t) => {
  const p = makeVariant(t, (c) => { /* contract unchanged */ },
    // No trailing '\n' — same CRLF reason as page-no-scrub above.
    (html) => html.replace('  <img data-webgl-fallback src="assets/hero.jpg" alt="Static-image fallback for the WebGL canvas">', ''));
  await assertFailsExactly(p, ['v2.5 page has a static-image fallback (data-webgl-fallback) for the WebGL canvas']);
});

test('page-two-pins: a second data-pin element over the budget fails exactly the budget-count check', async (t) => {
  const p = makeVariant(t, (c) => { /* contract unchanged: budget maxPinnedSections 1 */ },
    (html) => html.replace('  <div data-pin>Pinned chapter (marker only, not rendered).</div>',
      '  <div data-pin>Pinned chapter (marker only, not rendered).</div>\n  <div data-pin>A second pinned chapter — over budget.</div>'));
  await assertFailsExactly(p, ['v2.5 pinned elements in the page (data-pin) <= motion.budget.maxPinnedSections']);
});

test('v2.4 contract fails v2.5 with exactly the 5 delta checks', async () => {
  assert.ok(existsSync(V24_CONTRACT), `v2.4 contract not found (read-only): ${V24_CONTRACT}`);
  const { code, stdout, stderr } = await runValidator(V24_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.5 FAIL/);
  assert.match(stdout, new RegExp(`${V24_PASSED}/${V24_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, V24_DELTA_FAILS,
    `expected ${V24_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  for (const name of names) assert.ok(name.startsWith('v2.5 '), `non-delta failure: ${name}`);
  const expected = [
    'v2.5 motion.patterns is an array of >= 2 named motion patterns',
    'v2.5 motion.budget is an object',
    'v2.5 motion.lenis is an object',
    'v2.5 motion.webgl is an object',
    'v2.5 motion.cssScrollDriven is a boolean',
  ];
  assert.deepEqual([...names].sort(), [...expected].sort());
});

test('Senja v2.2 contract: v2.2 portion passes (260/260), delta fails with exactly the 66 checks (49 v2.3 + 12 v2.4 + 5 v2.5)', async () => {
  assert.ok(existsSync(SENJA_CONTRACT), `Senja contract not found (read-only): ${SENJA_CONTRACT}`);
  const { code, stdout, stderr } = await runValidator(SENJA_CONTRACT);
  assert.notEqual(code, 0, stdout);
  assert.match(`${stdout}\n${stderr}`, /CONTRACT v2\.5 FAIL/);
  assert.match(stdout, new RegExp(`${SENJA_PASSED}/${SENJA_TOTAL} checks passed\\.`));
  const names = failNames(stdout);
  assert.equal(names.length, SENJA_DELTA_FAILS,
    `expected ${SENJA_DELTA_FAILS} delta failures, got ${names.length}:\n${names.join('\n')}`);
  // No v2.2-branch failure: every FAIL line is a v2.3, v2.4 or v2.5 delta check.
  for (const name of names) {
    assert.ok(name.startsWith('v2.3 ') || name.startsWith('v2.4 ') || name.startsWith('v2.5 '), `non-delta failure: ${name}`);
  }
  // The v2.5 subset is exactly the 5 parent checks.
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
});
