// test/measure-v26.test.mjs — tests for the ADES v2.6 rendered-QA gate.
//
// Unit tests for every helper in scripts/v26-measure.mjs (node:test, no
// extra deps), plus integration tests that run qa-commercial.mjs --v26
// against a small fixture site built to PASS the v2.6 gate
// (test/fixtures/v26-site, "Pangkas Fajar" + motion layer + the
// data-signature wordmark), and against one BROKEN variant, which
// isolates the new gate:
//   G (qa-commercial): the pin is created OUT OF DOCUMENT ORDER —
//      instead of sticking in place, the pin-band is taken out of flow
//      with position:fixed at pin start, so the section after it
//      teleports up at entry and drops back at exit (the v2.5
//      test-build defect: 975px at entry, ~750px void at exit). Check
//      (20) must FAIL, and ONLY that one — (17)/(18) must still PASS
//      (the pin itself still holds its viewport top while fixed,
//      so (18) cannot catch this; that is the point of the new gate).
//      Fase 14 (QA_MAP §1): check (19) motion budget is DELETED, so
//      there is no (19) line to assert any more — the v2.5 gates are
//      2/2, not 3/3.
//
// The fixture is COPIED into a temp dir before each run (fs.mkdtemp) —
// qa output is never written into the repo fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  pinContinuityOk,
  pinContinuityJumps,
  pinContinuityPrePost,
  followerStates,
} from '../scripts/v26-measure.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = join(repoRoot, 'test', 'fixtures', 'v26-site');
const v25FixtureDir = join(repoRoot, 'test', 'fixtures', 'v25-site');

// ------------------------------------------------------------------ units
test('pinContinuityOk: a follower whose document top never moves passes; a teleport or a void fails', () => {
  // The passing fixture's real shape: absTop constant through the pass.
  const held = [
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'before' },
    { scrollY: 800, absTop: 5000, state: 'pinned' },
    { scrollY: 1200, absTop: 5000, state: 'pinned' },
    { scrollY: 1600, absTop: 5000, state: 'after' },
    { scrollY: 2000, absTop: 5000, state: 'after' },
  ];
  assert.equal(pinContinuityOk(held), true);
  // The v2.5 test-build defect, entry side: the section teleports 975px
  // at pin start.
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5975, state: 'pinned' },
    { scrollY: 800, absTop: 5975, state: 'pinned' },
    { scrollY: 1200, absTop: 5975, state: 'after' },
  ]), false);
  // The same defect, exit side: a ~750px void left at pin end.
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'pinned' },
    { scrollY: 800, absTop: 5000, state: 'pinned' },
    { scrollY: 1200, absTop: 4250, state: 'after' },
  ]), false);
  // The threshold is 2px, inclusive: exactly 2.0 passes, 2.1 fails.
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5002, state: 'after' },
  ]), true);
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5002.1, state: 'after' },
  ]), false);
  // An entry-only jump fails even when the exit is clean, and vice versa.
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5300, state: 'pinned' },
    { scrollY: 800, absTop: 5300, state: 'after' },
  ]), false);
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'pinned' },
    { scrollY: 800, absTop: 4700, state: 'after' },
  ]), false);
  // Fail-closed: too few samples, or a sample that is not a number.
  assert.equal(pinContinuityOk([{ scrollY: 0, absTop: 5000 }]), false);
  assert.equal(pinContinuityOk([]), false);
  assert.equal(pinContinuityOk(null), false);
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000 },
    { scrollY: 400, absTop: '5000' },
  ]), false);
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000 },
    { scrollY: 400, absTop: NaN },
  ]), false);
  // No state tags at all: only the step-to-step criterion can run, and a
  // flat series passes it (the pre/post comparison needs phases).
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000 },
    { scrollY: 400, absTop: 5000 },
  ]), true);
});

test('pinContinuityOk: a pre/post median shift over 2px fails even with no step-to-step jump', () => {
  // The follower drifts 1px per step (each step within threshold) but
  // ends 3px from where it started: the medians catch what the steps
  // miss. (A drift this small is not the known defect — the gate is
  // written for the teleport, and the median rule is its second net.)
  const drifted = [
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5001, state: 'before' },
    { scrollY: 800, absTop: 5002, state: 'pinned' },
    { scrollY: 1200, absTop: 5003, state: 'pinned' },
    { scrollY: 1600, absTop: 5003, state: 'after' },
    { scrollY: 2000, absTop: 5003, state: 'after' },
  ];
  assert.equal(pinContinuityOk(drifted), false);
  // A median shift of exactly 2px passes.
  assert.equal(pinContinuityOk([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'before' },
    { scrollY: 800, absTop: 5001, state: 'pinned' },
    { scrollY: 1200, absTop: 5002, state: 'after' },
    { scrollY: 1600, absTop: 5002, state: 'after' },
  ]), true);
});

test('pinContinuityJumps: every over-threshold step is reported with its scroll position and tops', () => {
  const jumps = pinContinuityJumps([
    { scrollY: 0, absTop: 5000 },
    { scrollY: 400, absTop: 5975 },
    { scrollY: 800, absTop: 5975 },
    { scrollY: 1200, absTop: 5225 },
  ]);
  assert.equal(jumps.length, 2);
  assert.deepEqual(jumps[0], { index: 1, scrollY: 400, from: 5000, to: 5975, jumpPx: 975 });
  assert.deepEqual(jumps[1], { index: 3, scrollY: 1200, from: 5975, to: 5225, jumpPx: 750 });
  assert.deepEqual(pinContinuityJumps([
    { scrollY: 0, absTop: 5000 },
    { scrollY: 400, absTop: 5001 },
  ]), []);
  assert.deepEqual(pinContinuityJumps([]), []);
  assert.deepEqual(pinContinuityJumps(null), []);
});

test('pinContinuityPrePost: medians are compared only when both sides exist', () => {
  const r = pinContinuityPrePost([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'before' },
    { scrollY: 800, absTop: 5000, state: 'pinned' },
    { scrollY: 1200, absTop: 5000, state: 'after' },
    { scrollY: 1600, absTop: 5000, state: 'after' },
  ]);
  assert.deepEqual(r, { applicable: true, preMedian: 5000, postMedian: 5000, shiftPx: 0, ok: true });
  // One stray sample must not move a median.
  const r2 = pinContinuityPrePost([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'before' },
    { scrollY: 800, absTop: 5100, state: 'before' },
    { scrollY: 1200, absTop: 5000, state: 'after' },
    { scrollY: 1600, absTop: 5000, state: 'after' },
  ]);
  assert.equal(r2.applicable, true);
  assert.equal(r2.ok, true);
  // A pin that never exits has no post-exit median: NOT_APPLICABLE.
  assert.deepEqual(pinContinuityPrePost([
    { scrollY: 0, absTop: 5000, state: 'before' },
    { scrollY: 400, absTop: 5000, state: 'pinned' },
  ]).applicable, false);
  // A pin that starts pinned has no pre-entry median: NOT_APPLICABLE.
  assert.deepEqual(pinContinuityPrePost([
    { scrollY: 0, absTop: 5000, state: 'pinned' },
    { scrollY: 400, absTop: 5000, state: 'after' },
  ]).applicable, false);
  assert.deepEqual(pinContinuityPrePost([]).applicable, false);
  assert.deepEqual(pinContinuityPrePost(null).applicable, false);
});

test('followerStates: before / pinned / after are derived from the pin\'s own held top', () => {
  // The passing fixture's real shape: top repeats at 0 from scrollY 3200.
  const states = followerStates([
    { scrollY: 2800, top: 210.2 },
    { scrollY: 3200, top: 0 },
    { scrollY: 3600, top: 0 },
    { scrollY: 4000, top: 0 },
    { scrollY: 4400, top: -50 },
  ]);
  assert.deepEqual(states, ['before', 'pinned', 'pinned', 'pinned', 'after']);
  // A pin that never holds has no pinned range: everything is 'before'.
  assert.deepEqual(followerStates([
    { scrollY: 0, top: 3010.2 },
    { scrollY: 400, top: 2610.2 },
    { scrollY: 800, top: 2210.2 },
  ]), ['before', 'before', 'before']);
  // A pin that holds to the bottom of the pass never exits.
  assert.deepEqual(followerStates([
    { scrollY: 0, top: 400 },
    { scrollY: 400, top: 0 },
    { scrollY: 800, top: 0 },
  ]), ['before', 'pinned', 'pinned']);
  // Sub-pixel rounding noise (<= 1.5px) does not break the hold.
  assert.deepEqual(followerStates([
    { scrollY: 0, top: 400 },
    { scrollY: 400, top: 0 },
    { scrollY: 800, top: 1.5 },
    { scrollY: 1200, top: 0 },
  ]), ['before', 'pinned', 'pinned', 'pinned']);
  assert.deepEqual(followerStates([]), []);
  assert.deepEqual(followerStates(null), []);
});

// ------------------------------------------------------------- integration
function copyToTemp(src) {
  const dir = mkdtempSync(join(tmpdir(), 'v26-test-'));
  cpSync(src, dir, { recursive: true });
  return dir;
}

function runScript(script, dir, extraArgs = []) {
  return spawnSync('node', [join(repoRoot, 'scripts', script), dir, ...extraArgs], {
    encoding: 'utf8',
    timeout: 180000,
    cwd: repoRoot,
  });
}

// Variant G: the pin is created OUT OF DOCUMENT ORDER — the pin-band is
// taken out of flow with position:fixed at pin start instead of sticking
// in place, so the section after it teleports up at entry and drops back
// at exit (the v2.5 test-build defect, reproduced: 975px at entry, ~750px
// void at exit). The pin itself still HOLDS its viewport top (0) while
// fixed, so check (18) still passes — only check (20) can catch this.
// The wrap must lose its fixed 170vh height: with a fixed-height wrap the
// follower would not move when the band leaves the flow, and there would
// be no teleport to measure.
function makeVariantG(dir) {
  const p = join(dir, 'index.html');
  // Normalise CRLF: on a Windows checkout the fixture is read back with
  // \r\n, but the block template literal below is LF-only (Node
  // normalises CRLF to LF inside template literals) — without this,
  // includes() fails even though the block is in the fixture. No-op on
  // LF checkouts.
  const html = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  assert.ok(html.includes('.pin-wrap{height:170vh}'), 'pin-wrap rule not found in the fixture HTML');
  assert.ok(html.includes('.pin-band{position:sticky;'), 'pin-band rule not found in the fixture HTML');
  assert.ok(html.includes('</script>\n<script src="vendor/gsap.min.js"></script>'), 'vendor script anchor not found in the fixture HTML');
  const broken = html
    .replace('.pin-wrap{height:170vh}', '.pin-wrap{height:auto}')
    .replace('.pin-band{position:sticky;', '.pin-band{position:static;')
    .replace('</script>\n<script src="vendor/gsap.min.js"></script>', `</script>
<script>
// BROKEN variant G: the pin is created OUT OF DOCUMENT ORDER. Instead of
// sticking in place, the pin-band is taken out of flow with
// position:fixed at pin start: the section after it teleports up at
// entry and drops back at exit (the v2.5 test-build defect). The pin
// itself still holds its viewport top (0) while fixed, so check (18)
// still passes — only check (20) fails.
(function () {
  var band = document.querySelector('[data-pin]');
  var wrap = document.querySelector('.pin-wrap');
  if (!band || !wrap) return;
  var range = 800; // px of scroll the pin stays fixed
  function update() {
    var wrapTop = wrap.getBoundingClientRect().top + window.scrollY;
    var y = window.scrollY;
    if (y >= wrapTop && y <= wrapTop + range) {
      var r = wrap.getBoundingClientRect();
      band.style.position = 'fixed';
      band.style.top = '0px';
      band.style.left = r.left + 'px';
      band.style.width = r.width + 'px';
      band.style.zIndex = '5';
    } else {
      band.style.position = '';
      band.style.top = '';
      band.style.left = '';
      band.style.width = '';
      band.style.zIndex = '';
    }
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
})();
</script>
<script src="vendor/gsap.min.js"></script>`);
  writeFileSync(p, broken);
}

test('integration: fixture site PASSES qa-commercial --v26 (checks (17)/(18) + (20))', { timeout: 240000 }, () => {
  const dir = copyToTemp(fixtureDir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v26']);
  assert.equal(comm.status, 0, `qa-commercial --v26 failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /COMMERCIAL PASS/);
  assert.match(comm.stdout, /v2\.6 gates: 1\/1 passed/);
  // Fase 14 (QA_MAP §1): check (19) motion budget is DELETED — the
  // v2.5 gates are 2/2, not 3/3.
  assert.match(comm.stdout, /v2\.5 gates: 2\/2 passed/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.6');
  assert.equal(commercial.v26.active, true);
  assert.equal(commercial.v26.checks.length, 1);
  assert.equal(commercial.v26.checks[0].id, 20);
  assert.equal(commercial.v26.checks[0].status, 'pass');
  assert.equal(commercial.v25.active, true);
  // Fase 14 (QA_MAP §1): check (19) is DELETED — the v2.5 checks are
  // (17) and (18) only.
  assert.equal(commercial.v25.checks.length, 2);
  assert.ok(commercial.v25.checks.every((c) => c.status === 'pass'));
  const pins = commercial.v26.measurements.pins;
  assert.equal(pins.length, 1);
  assert.equal(pins[0].followerPresent, true);
  assert.equal(pins[0].ok, true);
  assert.equal(pins[0].jumps.length, 0);
  // Q4 (SPEC-V26.md §7): the observed max jump on the PASSING case.
  // The threshold is 2px; if this number ever approaches it, the
  // threshold needs calibration on a real build before freezing.
  assert.ok(typeof pins[0].maxJumpPx === 'number' && pins[0].maxJumpPx <= 2,
    `passing fixture maxJumpPx ${pins[0].maxJumpPx} — expected <= 2px`);
  assert.equal(commercial.v25.measurements.pin.held, true);
});

test('integration: variant G FAILS qa-commercial check (20) pin continuity — and only that one', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantG(dir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v26']);
  const out = `${comm.stdout}\n${comm.stderr}`;
  assert.notEqual(comm.status, 0, 'variant G unexpectedly passed qa-commercial');
  assert.match(out, /FAIL {2}v2\.6 \(20\) pin entry\/exit continuity/);
  assert.match(out, /PASS {2}v2\.5 \(17\) scrub actually scrubs/);
  assert.match(out, /PASS {2}v2\.5 \(18\) pin actually pins/);
  // Fase 14 (QA_MAP §1): check (19) motion budget is DELETED — no (19)
  // line exists any more; the v2.5 gates are 2/2 and the v2.6 gate 0/1.
  assert.match(out, /v2\.5 gates: 2\/2 passed/);
  assert.match(out, /v2\.6 gates: 0\/1 passed/);
  assert.doesNotMatch(out, /v2\.5 \(19\)/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.v26.checks[0].status, 'fail');
  const pins = commercial.v26.measurements.pins;
  assert.equal(pins.length, 1);
  assert.equal(pins[0].ok, false);
  assert.ok(pins[0].jumps.length >= 1, 'expected at least one step-to-step jump on variant G');
  assert.ok(pins[0].maxJumpPx > 2, `variant G maxJumpPx ${pins[0].maxJumpPx} — expected a teleport well over 2px`);
  // The old gates cannot see it: the pin still holds while fixed.
  assert.equal(commercial.v25.measurements.pin.held, true);
  assert.equal(commercial.v25.measurements.scrub.changed, true);
});

test('integration: without --v26 the v2.6 gate is NOT_APPLICABLE (v2.5 contract)', { timeout: 240000 }, () => {
  assert.ok(existsSync(join(v25FixtureDir, 'index.html')), 'v25-site fixture missing');
  const dir = copyToTemp(v25FixtureDir);
  const comm = runScript('qa-commercial.mjs', dir, []);
  assert.equal(comm.status, 0, `qa-commercial on the v25 fixture failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /v2\.6 gates: NOT_APPLICABLE/);
  // Fase 14 (QA_MAP §1): check (19) is DELETED — the v2.5 gates are
  // 2/2, not 3/3.
  assert.match(comm.stdout, /v2\.5 gates: 2\/2 passed/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.5');
  assert.equal(commercial.v26.active, false);
  assert.ok(commercial.v26.checks.every((c) => c.status === 'not_applicable'));
  assert.equal(commercial.v25.active, true);
});
