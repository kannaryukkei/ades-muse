import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join, sep } from 'node:path';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';

/**
 * qa-creative-contract.test.mjs — tests for scripts/qa-creative-contract.mjs.
 *
 * What this file tests: the validator AS IT IS. The validator is a hand-rolled,
 * zero-dependency CLI: it reads one contract JSON file, validates it with
 * hard-coded checks (a v1.2 branch, a `validateV2` branch, a
 * `validateV2_1` branch, and a `validateV2_2` branch), prints one
 * `PASS  <check>` / `FAIL  <check>` line per check, and exits 0 (pass),
 * 1 (fail) or 2 (usage). It does NOT load schemas/*.json, it takes NO second
 * (schema) argument, and it exports NOTHING — so this file tests it only
 * through the CLI, by spawning it. Check names below are the validator's own
 * vocabulary (`v2 field present: ...`, `v2 contrast 0 ...`, `field present:
 * ...` for v1.2, `CONTRACT PASS` / `CONTRACT v2 PASS` / `CONTRACT v2.1 PASS` / `CONTRACT v2.2 PASS` /
 * `CONTRACT FAIL` / `CONTRACT v2 FAIL` / `CONTRACT v2.1 FAIL` / `CONTRACT v2.2 FAIL`).
 *
 * History: an earlier version of this file (PR #8) was written against a
 * schema-driven validator API (`auditSchema`, `validateContract`,
 * `normaliseHex`, `SUPPORTED_KEYWORDS`, a second CLI schema argument, and a
 * `contract conforms to visual-contract.schema.json` aggregate check) that
 * was never implemented — and the file itself was never executed, so it also
 * carried its own bugs (it read the v1.2 schema while validating a v2
 * fixture; the "valid" fixture was missing `brief` and two of the three
 * required major decisions, and failed the validator's own v2 branch 6 ways).
 * That version failed at import and `npm test` was red on main. This version
 * was rewritten 2026-12-02 to assert the validator's actual behaviour, and
 * the fixtures were fixed so the "valid" fixture is genuinely valid. The
 * validator itself was NOT changed by that fix. The v2.1 validator merge
 * (hand-rolled `validateV2_1()`, same file, 238 checks) landed the same day
 * (HEAD 714d34c).
 *
 * The branches below are pinned against SYNTHETIC fixtures, not a live
 * example site (de-Roda-Pagi Fase 2, 13 Des 2026): the v1.2 branch pins
 * test/fixtures/synthetic-v12.json (a frozen neutral contract for the
 * fictional nursery 'Kebun Daun'), the v2.1 branch pins
 * test/fixtures/synthetic-v21.json (the same fixture migrated to v2.1),
 * and the v2.2 branch pins test/fixtures/synthetic-site/visual-contract.json
 * (the same fixture migrated to v2.2, 245 checks) beside the synthetic
 * site in test/fixtures/synthetic-site/ (index.html + vendor JS + placeholder
 * images). The v2.2 section also covers the synthetic
 * test/fixtures/v22-cdn/ fixture (187 checks). No test in this file reads
 * a live example site: 'passing' must mean 'a well-formed contract', never
 * 'shaped like one example'.
 *
 * KNOWN GAPS — behaviour the validator does NOT enforce (deliberately not
 * asserted here, so a future fix can add the test alongside the check):
 * - No schema audit: an operator-supplied schema is never read, so there is
 *   no `auditSchema` / unsupported-keyword gate and no `contract conforms`
 *   aggregate check.
 * - `normaliseHex` extracts the first hex substring ("paper #F6F1E7" works,
 *   "largest" counts as large): embedded hexes and size notes are accepted
 *   by design (v1.2 schema documents them), NOT rejected.
 * - Contrast ratios are compared UNROUNDED against the WCAG AA threshold
 *   (fixed 2026-12-02; before that they were rounded to 2 decimals first,
 *   so 4.497:1 read as 4.50 and passed — pinned as a KNOWN LIMITATION
 *   until this fix). The ratio is still displayed rounded to 2 decimals;
 *   a failing check names the unrounded value in its detail, so the
 *   failure is explainable. Regression tests below pin the boundary:
 *   4.49686 fails, 4.49998 fails, 4.50009 passes.
 * - No additionalProperties enforcement on nested objects (extra fields
 *   inside e.g. palette.tokens are ignored).
 * - v2 branch does NOT check: duplicate palette hexes written as 3- vs
 *   6-digit forms, stance.for vs stance.against distinctness, prediction
 *   dimension coverage, type.scale.clamp values, hero-asset inventory
 *   matching, offer-visual distinctness, diagram-only offer imagery,
 *   raster resolution floors, or display density. Those requirements live
 *   in the v2.1 schema and the v2.1 validator design (archive/docs/v2.1/), where
 *   they belong — v2 is draft; v2.1 is merged (validateV2_1, 238 checks).
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const validator = resolve(root, 'scripts/qa-creative-contract.mjs');
const validPath = resolve(root, 'test/fixtures/valid-visual-contract.json');
const syntheticSiteDir = resolve(root, 'test/fixtures/synthetic-site');
const syntheticV22Path = resolve(syntheticSiteDir, 'visual-contract.json');
const kedaiPath = resolve(root, 'archive/examples/kedai-roti-arunika/visual-contract.json');
const v12FixturePath = resolve(root, 'test/fixtures/synthetic-v12.json');
const v21FixturePath = resolve(root, 'test/fixtures/synthetic-v21.json');
const v22FixtureDir = resolve(root, 'test/fixtures/v22-cdn');

function run(args) {
  return spawnSync(process.execPath, [validator, ...args], { encoding: 'utf8' });
}

function runFixture(name) {
  return run([resolve(root, 'test/fixtures', name)]);
}

function validContract() {
  return JSON.parse(readFileSync(validPath, 'utf8'));
}

const FIXTURE_INDEX = '<!doctype html><html><head><style>@media (prefers-reduced-motion: reduce){}</style></head><body></body></html>';

/**
 * Runs the CLI on a v2 contract object. The v2 branch checks the files the
 * contract declares, so the tmp dir gets what the branch looks for: an
 * index.html carrying the prefers-reduced-motion guard, and the two
 * declared asset files.
 */
function runV2Contract(contract) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-v2-'));
  try {
    const contractFile = join(dir, 'contract.json');
    writeFileSync(contractFile, JSON.stringify(contract, null, 2));
    writeFileSync(join(dir, 'index.html'), FIXTURE_INDEX);
    mkdirSync(join(dir, 'assets'), { recursive: true });
    writeFileSync(join(dir, 'assets/hero-concept.webp'), 'fixture placeholder');
    writeFileSync(join(dir, 'assets/product-detail.webp'), 'fixture placeholder');
    return run([contractFile]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Runs the CLI on a v1.2 contract object (synthetic fixture, motion
 * neutralised to css-only so no vendor files are needed). The tmp dir gets
 * a minimal index.html with the guard string, which the v1.2 branch requires.
 */
function runV12Contract(contract) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-v12-'));
  try {
    const contractFile = join(dir, 'contract.json');
    writeFileSync(contractFile, JSON.stringify(contract, null, 2));
    writeFileSync(join(dir, 'index.html'), FIXTURE_INDEX);
    return run([contractFile]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * Runs the CLI on a contract object copied beside the synthetic fixture
 * site (test/fixtures/synthetic-site: index.html + vendor JS + placeholder
 * images). The v2.1 branch checks the files the contract declares, so the
 * contract must sit in a real site dir — a bare tmp dir would fail the
 * page-dependent checks for reasons that have nothing to do with the
 * mutation under test.
 */
function runSiteContract(contract) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-site-'));
  try {
    cpSync(syntheticSiteDir, dir, { recursive: true });
    writeFileSync(join(dir, 'visual-contract.json'), JSON.stringify(contract, null, 2));
    return run([join(dir, 'visual-contract.json')]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function neutralV12Contract() {
  return JSON.parse(readFileSync(v12FixturePath, 'utf8'));
}

function neutralV21Contract() {
  return JSON.parse(readFileSync(v21FixturePath, 'utf8'));
}

function v22Contract() {
  return JSON.parse(readFileSync(resolve(v22FixtureDir, 'visual-contract.json'), 'utf8'));
}

/**
 * Runs the CLI on a contract object beside a copy of the synthetic v22-cdn
 * fixture (its own index.html + vendor fallback + hero placeholder). The
 * optional mutators edit the copied contract and/or index.html in place,
 * so each negative control changes exactly what it targets and nothing else.
 */
function runV22Fixture({ contract: contractMutator, index: indexMutator } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-v22-'));
  try {
    cpSync(v22FixtureDir, dir, { recursive: true });
    if (contractMutator) {
      const contract = JSON.parse(readFileSync(join(dir, 'visual-contract.json'), 'utf8'));
      contractMutator(contract);
      writeFileSync(join(dir, 'visual-contract.json'), JSON.stringify(contract, null, 2));
    }
    if (indexMutator) {
      const indexPath = join(dir, 'index.html');
      writeFileSync(indexPath, indexMutator(readFileSync(indexPath, 'utf8')));
    }
    return run([join(dir, 'visual-contract.json')]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function neutralisedSynthetic() {
  const contract = neutralV12Contract();
  contract.motion = {
    library: 'css-only', files: [], heroLoadInMs: 0, revealCount: 0,
    parallaxPct: 0, parallaxCentred: true, parallaxOversizePct: 0, reducedMotion: true,
  };
  return contract;
}

function expectFailV2(result) {
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT v2 FAIL/);
}

function expectFailV12(result) {
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT FAIL/);
}

function expectFailV21(result) {
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT v2\.1 FAIL/);
}

function expectFailV22(result) {
  assert.equal(result.status, 1, result.stdout + '\n' + result.stderr);
  assert.match(result.stderr, /CONTRACT v2\.2 FAIL/);
}

function failLines(result) {
  return result.stdout.split('\n').filter((l) => l.startsWith('FAIL'));
}

function contrastContract(pair) {
  const contract = validContract();
  contract.palette.contrast = [pair];
  return contract;
}

/* ---------- CLI basics ---------- */

test('accepts the valid Visual Contract v2 fixture', () => {
  const result = runFixture('valid-visual-contract.json');
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT v2 PASS/);
  assert.match(result.stdout, /PASS {2}v2 field present: loadBearingIdea/);
});

test('rejects a Visual Contract whose claimed contrast ratio disagrees with the recomputed ratio', () => {
  const result = runFixture('invalid-visual-contract.json');
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 claimed ratio matches 21/);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 meets WCAG AA/);
});

test('exits 2 with usage when no contract path is given', () => {
  const result = run([]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Usage:/);
});

test('rejects a non-object contract', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ades-bad-'));
  try {
    const file = join(dir, 'arr.json');
    writeFileSync(file, '[]');
    const result = run([file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /contract must be a JSON object at the top level/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('rejects unparsable JSON', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ades-bad-'));
  try {
    const file = join(dir, 'bad.json');
    writeFileSync(file, '{ not json');
    const result = run([file]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /does not parse/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('rejects an unreadable contract file', () => {
  const result = run([resolve(root, 'test/fixtures/does-not-exist.json')]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /contract file unreadable/);
});

test('rejects an unsupported schemaVersion with the supported list', () => {
  const contract = validContract();
  contract.schemaVersion = 1;
  const result = runV2Contract(contract);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /unsupported Visual Contract schemaVersion=1; supported: 1\.2, 2, 2\.1, 2\.2/);
});

/* ---------- v2 required fields ---------- */

test('rejects a contract missing loadBearingIdea', () => {
  const contract = validContract();
  delete contract.loadBearingIdea;
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 field present: loadBearingIdea/);
});

test('reports every missing required field, not just the first', () => {
  const contract = validContract();
  delete contract.loadBearingIdea;
  delete contract.hero.framing;
  delete contract.stance.for;
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 field present: loadBearingIdea/);
  // Missing nested fields surface through the checks that read them:
  assert.match(result.stdout, /FAIL {2}v2 hero framing is recognised/);
  assert.match(result.stdout, /FAIL {2}v2 stance is complete/);
});

test('rejects unexpected top-level properties', () => {
  const contract = validContract();
  contract.undocumentedField = 'surprise';
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 known top-level field: undocumentedField/);
});

/* ---------- v2 types and bounds ---------- */

test('rejects a string where a number is required', () => {
  const contract = validContract();
  contract.spacing.minSideGutterPx = '24';
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 minSideGutterPx >= 16/);
});

test('rejects numeric bounds (bodyMinPx, maxLineLengthChars, scale ratio)', () => {
  const contract = validContract();
  contract.type.bodyMinPx = 14;             // minimum 15
  contract.spacing.maxLineLengthChars = 120; // maximum 90
  contract.type.scale.ratio = 1;             // must be > 1
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 bodyMinPx >= 15/);
  assert.match(result.stdout, /FAIL {2}v2 maxLineLengthChars is 1–90/);
  assert.match(result.stdout, /FAIL {2}v2 type scale is valid/);
});

test('rejects a malformed operator approval date', () => {
  const contract = validContract();
  contract.operatorApproval.date = '1 Dec 2026';
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 operator approval is complete/);
});

test('rejects an invalid majorDecisions reasonClass', () => {
  const contract = validContract();
  contract.majorDecisions[0].reasonClass = 'fashionable';
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 decision\[0\] reason class recognised/);
});

test('rejects an invalid sourceTruthEvidence value', () => {
  const contract = validContract();
  contract.stance.sourceTruthEvidence = 'GUESSWORK';
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 stance is complete/);
});

test('rejects a whitespace-only thesis', () => {
  const contract = validContract();
  contract.thesis = '                    ';
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 thesis is non-empty/);
});

/* ---------- v2 contrast (WCAG recomputation) ---------- */

test('3-digit hex contrast values are recomputed correctly', () => {
  const result = runV2Contract(contrastContract({
    text: '#000', background: '#fff', backgroundAsRendered: '#fff', ratio: 21, size: 'normal', pass: true,
  }));
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
});

test('REGRESSION (2026-12-02): 4.497:1 fails WCAG AA for normal text — the unrounded ratio is compared', () => {
  // #647a86 on white is 4.49686:1. Before 2026-12-02 the validator rounded
  // the recomputed ratio to 2 decimals, so it read 4.50 and passed — and
  // this test pinned that as a KNOWN LIMITATION. The threshold comparison
  // now uses the unrounded ratio, so the pair fails, on exactly the AA
  // check and nothing else.
  const result = runV2Contract(contrastContract({
    text: '#647a86', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: true,
  }));
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 meets WCAG AA — unrounded 4\.49686:1 is below WCAG AA for normal text/);
  assert.equal(failLines(result).length, 1, result.stdout);
});

test('a pair at 4.50:1 passes when its unrounded ratio is at or above the threshold (#088a20 is 4.50009:1)', () => {
  // No 8-bit hex pair computes to exactly 4.500000; #088a20 on white is
  // 4.50009:1 — the closest hex above the boundary. It displays as 4.50
  // and passes, because the comparison uses the true 4.50009, not the
  // rounded display value.
  const result = runV2Contract(contrastContract({
    text: '#088a20', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: true,
  }));
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
});

test('a pair at 4.499:1 fails even though it displays as 4.50 (#046efe is 4.49998:1)', () => {
  // #046efe on white is 4.49998:1 — the closest hex below the boundary.
  // It displays as 4.50 but the unrounded value is below 4.5, so it
  // fails on exactly the AA check.
  const result = runV2Contract(contrastContract({
    text: '#046efe', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: true,
  }));
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 meets WCAG AA — unrounded 4\.49998:1 is below WCAG AA for normal text/);
  assert.equal(failLines(result).length, 1, result.stdout);
});

test('an honest pass:false at 4.497:1 fails the combined AA check', () => {
  const result = runV2Contract(contrastContract({
    text: '#647a86', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: false,
  }));
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 meets WCAG AA/);
});

test('large text uses the 3:1 threshold (#8a8a8a on white is 3.45:1)', () => {
  const large = runV2Contract(contrastContract({
    text: '#8a8a8a', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 3.45, size: 'large', pass: true,
  }));
  assert.equal(large.status, 0, large.stdout + '\n' + large.stderr);

  const normal = runV2Contract(contrastContract({
    text: '#8a8a8a', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 3.45, size: 'normal', pass: true,
  }));
  expectFailV2(normal);
  assert.match(normal.stdout, /FAIL {2}v2 contrast 0 meets WCAG AA/);
});

test('contrast is computed against backgroundAsRendered, not background', () => {
  const result = runV2Contract(contrastContract({
    text: '#000000', background: '#ffffff', backgroundAsRendered: '#111111', ratio: 21, size: 'normal', pass: true,
  }));
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 claimed ratio matches 1\.11/);
});

test('contrast with an unparseable rendered colour fails the evidence check', () => {
  const result = runV2Contract(contrastContract({
    text: '#000000', background: '#ffffff', backgroundAsRendered: '#ffffffff', ratio: 21, size: 'normal', pass: true,
  }));
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 contrast 0 has complete colour evidence/);
});

/* ---------- v2 hero and imagery ---------- */

test('rejects identical desktop and mobile hero compositions', () => {
  const contract = validContract();
  contract.hero.mobileComposition = contract.hero.desktopComposition;
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 desktop\/mobile compositions differ/);
});

test('rejects an empty imagery list', () => {
  const contract = validContract();
  contract.imagery = [];
  const result = runV2Contract(contract);
  expectFailV2(result);
  assert.match(result.stdout, /FAIL {2}v2 imagery is non-empty/);
});

/* ---------- v1.2 branch (canonical schema — previously untested) ---------- */

test('accepts the frozen synthetic v1.2 contract with its real motion files', () => {
  // The v1.2 branch is pinned against the frozen synthetic fixture
  // contract (test/fixtures/synthetic-v12.json) run beside the synthetic
  // site files, so the motion-file and reduced-motion-guard checks
  // exercise the real vendor JS and index.html.
  const result = runSiteContract(neutralV12Contract());
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /173\/173 checks passed/);
  assert.match(result.stdout, /CONTRACT PASS/);
  assert.doesNotMatch(result.stdout, /CONTRACT v2 PASS/);
});

test('the Kedai Roti contract fails only on its missing index.html (known gap)', () => {
  // examples/kedai-roti-arunika/index.html was deleted in PR #1, so the
  // v1.2 branch's prefers-reduced-motion guard check cannot pass. This
  // test documents that gap: restore the file and this test becomes a pass.
  const result = run([kedaiPath]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /CONTRACT FAIL/);
  const fails = failLines(result);
  assert.equal(fails.length, 1, result.stdout);
  assert.match(fails[0], /built index\.html contains a prefers-reduced-motion guard/);
});

test('accepts a v1.2 contract with neutralised motion in a tmp dir', () => {
  const result = runV12Contract(neutralisedSynthetic());
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /CONTRACT PASS/);
});

test('REGRESSION (2026-12-02): a 4.497:1 pair fails WCAG AA in the v1.2 branch too', () => {
  // Same rounding fix as the v2 branch, exercised through the v1.2
  // branch: #647a86 on white is 4.49686:1. The pair fails both its own
  // checks (the threshold check and the pass-flag check — the flag claims
  // a pass the pair does not have) and nothing else.
  const contract = neutralisedSynthetic();
  contract.palette.contrast[0] = {
    text: '#647a86', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: true,
  };
  const result = runSiteContract(contract);
  expectFailV12(result);
  const fails = failLines(result);
  assert.equal(fails.length, 2, result.stdout);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] \(#647a86 on #ffffff\): ratio 4\.5:1 >= 4\.5:1 \(normal\) — below WCAG AA for normal text — unrounded 4\.49686:1/);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\] \(#647a86 on #ffffff\): pass flag matches the threshold/);
});

test('rejects a v1.2 contract with a missing required field', () => {
  const contract = neutralisedSynthetic();
  delete contract.thesis;
  const result = runV12Contract(contract);
  expectFailV12(result);
  assert.match(result.stdout, /FAIL {2}field present: thesis/);
});

test('rejects over-long hero evidence text (v1.1 hero gate)', () => {
  const contract = neutralisedSynthetic();
  contract.hero.evidence = 'x'.repeat(200);
  const result = runV12Contract(contract);
  expectFailV12(result);
  assert.match(result.stdout, /FAIL {2}hero\.evidence is short evidence text below the hero \(10–140 chars\)/);
});

test('rejects uncentred parallax (v1.2 motion budget)', () => {
  const contract = neutralisedSynthetic();
  contract.motion.parallaxPct = 6;
  contract.motion.parallaxCentred = false;
  contract.motion.parallaxOversizePct = 18;
  const result = runV12Contract(contract);
  expectFailV12(result);
  assert.match(result.stdout, /FAIL {2}motion\.parallaxCentred is true when parallaxPct > 0/);
});

test('rejects a "none" library that still declares motion', () => {
  const contract = neutralisedSynthetic();
  contract.motion.library = 'none';
  contract.motion.heroLoadInMs = 900;
  contract.motion.revealCount = 3;
  contract.motion.parallaxPct = 6;
  contract.motion.parallaxOversizePct = 6;
  const result = runV12Contract(contract);
  expectFailV12(result);
  assert.match(result.stdout, /FAIL {2}motion\.library "none" means no motion declared/);
});

test('rejects a bodyMinPx below 15', () => {
  const contract = neutralisedSynthetic();
  contract.type.bodyMinPx = 14;
  const result = runV12Contract(contract);
  expectFailV12(result);
  assert.match(result.stdout, /FAIL {2}type\.bodyMinPx >= 15/);
});

test('rejects an empty primary CTA', () => {
  const contract = neutralisedSynthetic();
  contract.cta.primary = '';
  const result = runV12Contract(contract);
  expectFailV12(result);
  assert.match(result.stdout, /FAIL {2}cta\.primary is the primary CTA text as rendered/);
});

/* ---------- v2.1 branch (merged 2026-12-02; the synthetic fixture is the v2.1 example) ---------- */

test('accepts the synthetic v2.1 contract', () => {
  // The v2.1 branch is pinned against the frozen synthetic fixture
  // contract (test/fixtures/synthetic-v21.json) run beside a copy of the
  // synthetic site (index.html + vendor JS + placeholder images),
  // exactly as the v2.1 migration did for the v1.2 branch. The
  // validator's disk-path binary checks run without an assets manifest,
  // exactly as in CI.
  const result = runSiteContract(neutralV21Contract());
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /238\/238 checks passed/);
  assert.match(result.stdout, /CONTRACT v2\.1 PASS/);
});

test('rejects a v2.1 contract with a re-added top-level cta and maxElements 12', () => {
  // The two planted defects from the merge's negative control: the gates
  // must gate on exactly these checks and nothing else.
  const contract = neutralV21Contract();
  contract.cta = { primary: 'Booking kunjungan' };
  contract.hero.maxElements = 12;
  const result = runSiteContract(contract);
  expectFailV21(result);
  const fails = failLines(result);
  assert.equal(fails.length, 3, result.stdout);
  assert.match(result.stdout, /FAIL {2}no unexpected top-level field: cta/);
  assert.match(result.stdout, /FAIL {2}no top-level cta object \(CTA lives at hero\.primaryCTA in v2\.1\)/);
  assert.match(result.stdout, /FAIL {2}hero\.maxElements is a crowding budget \(integer 1–10\) — maxElements=12/);
});

test('rejects a v1.2 contract flipped to schemaVersion 2.1', () => {
  // A v1.2 contract is not a v2.1 contract: the missing v2.1 fields
  // (stance, decisions, predictions, hero CTA/asset fields, imagery
  // union fields) plus the top-level cta must fail — 31 checks.
  const contract = neutralV12Contract();
  contract.schemaVersion = 2.1;
  const result = runSiteContract(contract);
  expectFailV21(result);
  const fails = failLines(result);
  assert.equal(fails.length, 31, result.stdout);
  assert.match(result.stdout, /FAIL {2}field present: stance/);
  assert.match(result.stdout, /FAIL {2}no top-level cta object/);
  assert.match(result.stdout, /FAIL {2}v2\.1 stance is complete/);
});

test('REGRESSION (2026-12-02): a 4.497:1 pair fails WCAG AA in the v2.1 branch too', () => {
  // Same rounding fix, exercised through validateV2_1: #647a86 on white
  // is 4.49686:1. The pair fails both its own checks (threshold + pass
  // flag) and nothing else.
  const contract = neutralV21Contract();
  contract.palette.contrast[0] = {
    text: '#647a86', background: '#ffffff', backgroundAsRendered: '#ffffff', ratio: 4.5, size: 'normal', pass: true,
  };
  const result = runSiteContract(contract);
  expectFailV21(result);
  const fails = failLines(result);
  assert.equal(fails.length, 2, result.stdout);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\]: ratio 4\.5:1 >= 4\.5:1 \(normal\) — unrounded 4\.49686:1 is below WCAG AA for normal text/);
  assert.match(result.stdout, /FAIL {2}palette\.contrast\[0\]: pass flag matches the threshold/);
});

/* ---------- v2.2 branch (2026-12-02; CDN bebas + fallback wajib) ---------- */

test('accepts the synthetic v2.2 contract (245 checks)', () => {
  // The synthetic fixture's own file beside its own site, with empty
  // external.dependencies (the build is fully local): the v2.2 branch
  // adds 7 checks over v2.1 (238) — the required `external` field, the
  // extra top-level key, and the 5-check external section (object +
  // array + no duplicates + no external URLs in the page + no
  // dependencies declared).
  const result = run([syntheticV22Path]);
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /245\/245 checks passed/);
  assert.match(result.stdout, /CONTRACT v2\.2 PASS/);
});

test('accepts the synthetic v22-cdn fixture (187 checks)', () => {
  // The fixture's own dir: index.html referencing the CDN GSAP + the
  // Google Fonts URL, the local vendor/gsap.min.js fallback with its
  // loader, and a minimal valid v2.2 contract.
  const result = run([resolve(v22FixtureDir, 'visual-contract.json')]);
  assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
  assert.match(result.stdout, /187\/187 checks passed/);
  assert.match(result.stdout, /CONTRACT v2\.2 PASS/);
});

test('rejects a v2.1 contract flipped to schemaVersion 2.2 (missing external)', () => {
  // A v2.1 contract is not a v2.2 contract: the missing `external` object
  // fails exactly 4 checks. (The schemaVersion check itself passes — the
  // flip sets it to 2.2 — so the count is 4, not 5.)
  const contract = neutralV21Contract();
  contract.schemaVersion = 2.2;
  const result = runSiteContract(contract);
  expectFailV22(result);
  const fails = failLines(result);
  assert.equal(fails.length, 4, result.stdout);
  assert.match(result.stdout, /FAIL {2}field present: external/);
  assert.match(result.stdout, /FAIL {2}external is an object/);
  assert.match(result.stdout, /FAIL {2}external\.dependencies is an array/);
  assert.match(result.stdout, /FAIL {2}external\.dependencies has no duplicate URLs/);
});

test('rejects a v2.2 contract whose motion.files has an undeclared CDN URL', () => {
  const contract = JSON.parse(readFileSync(syntheticV22Path, 'utf8'));
  contract.motion.files = [...contract.motion.files, 'https://cdn.example.com/gsap.min.js'];
  const result = runSiteContract(contract);
  expectFailV22(result);
  const fails = failLines(result);
  assert.equal(fails.length, 1, result.stdout);
  assert.match(result.stdout, /FAIL {2}motion\.files\[2\] is a CDN URL declared in external\.dependencies \(kind js\)/);
});

test('rejects a v2.2 contract with a declared CDN js dependency whose fallback file does not exist', () => {
  const result = runV22Fixture({
    contract: (c) => { c.external.dependencies[0].fallback.localPath = 'vendor/missing.js'; },
  });
  expectFailV22(result);
  const fails = failLines(result);
  assert.equal(fails.length, 1, result.stdout);
  assert.match(result.stdout, /FAIL {2}external\.dependencies\[0\]\.fallback file exists on disk — vendor\/missing\.js/);
});

test('rejects a v2.2 contract with a declared font dependency and no generic fallback in the page CSS', () => {
  // The font URL still appears in the page and the detail still names a
  // generic family — only the page CSS loses its generic fallback, so
  // exactly the CSS check fails.
  const result = runV22Fixture({
    index: (html) => html.replace("font-family:'TestFont',system-ui,sans-serif", "font-family:'TestFont'"),
  });
  expectFailV22(result);
  const fails = failLines(result);
  assert.equal(fails.length, 1, result.stdout);
  assert.match(result.stdout, /FAIL {2}external\.dependencies\[1\]\.page CSS has a generic fallback for that family — family=TestFont/);
});

test('rejects a v2.2 contract with an undeclared external URL in its index.html', () => {
  const result = runV22Fixture({
    index: (html) => html.replace(
      '<script src="https://cdn.example.com/gsap.min.js"></script>',
      '<script src="https://cdn.example.com/gsap.min.js"></script>\n<script src="https://cdn.example.com/evil.js"></script>',
    ),
  });
  expectFailV22(result);
  const fails = failLines(result);
  assert.equal(fails.length, 1, result.stdout);
  assert.match(result.stdout, /FAIL {2}external URL in the built page is declared: https:\/\/cdn\.example\.com\/evil\.js/);
});

test('rejects a phantom declaration (declared URL not in the page)', () => {
  // An `other` / degrades-gracefully dependency passes every per-dep
  // check on its own merits, so only the "appears in the page" check fails.
  const result = runV22Fixture({
    contract: (c) => {
      c.external.dependencies.push({
        url: 'https://cdn.example.com/extra.css',
        kind: 'other',
        purpose: 'Phantom stylesheet never loaded by the page',
        fallback: { kind: 'degrades-gracefully', detail: 'the page still renders fully without this stylesheet' },
      });
    },
  });
  expectFailV22(result);
  const fails = failLines(result);
  assert.equal(fails.length, 1, result.stdout);
  assert.match(result.stdout, /FAIL {2}external\.dependencies\[2\] URL appears in the built page/);
});
