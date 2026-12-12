// test/measure-v25.test.mjs — tests for the ADES v2.5 rendered-QA gates.
//
// Unit tests for every helper in scripts/v25-measure.mjs (node:test, no
// extra deps), plus integration tests that run qa-site.mjs and
// qa-commercial.mjs --v25 against a small fixture site built to PASS the
// v2.5 gates (test/fixtures/v25-site, "Pangkas Fajar" + motion layer), and
// against six BROKEN variants, each isolating one v2.5 gate:
//   A (qa-commercial): scrub tween's yPercent 0 — it runs but moves
//      nothing — check (17) must FAIL, (18)/(19) must still PASS.
//   B (qa-commercial): .pin-band position sticky -> relative — check (18)
//      must FAIL, (17)/(19) must still PASS.
//   C (qa-site): the reduced-motion guard removed from the Lenis init —
//      gate (a) must FAIL, (b) and the scroll pass must still PASS.
//   D (qa-site): the WebGL fallback <img> removed — gate (b) must FAIL,
//      (a) and the scroll pass must still PASS.
//   E (qa-commercial): data-horizontal added to the WebGL band (1 > cap 0)
//      — check (19) used to FAIL, (17)/(18) still PASS. Fase 14 (QA_MAP
//      §1): (19) motion budget is DELETED — a horizontal section where
//      the old budget allowed none is form, not a defect — so variant E
//      now PASSES qa-commercial; the budget is still measured (horizontal
//      1 against the old cap 0) as a diagnostic record.
//   F (qa-site): a scroll-triggered tween moves LAYOUT (the pin-wrap's
//      marginTop 500 -> 0) instead of a transform — the scroll pass CLS
//      gate must FAIL. Note the scrub itself is NOT the negative control
//      here, and the reason is worth knowing: a scrub that animates a
//      layout property with GSAP's default smoothing (scrub: true) only
//      scores CLS ~0.01 in this harness — Chrome attributes smooth
//      scroll-linked movement to the scroll, so it is not instability
//      by the browser's own measure (verified with a probe: a -600px
//      marginTop scrub moves the figure 600px and records one entry of
//      0.0115). The gate catches layout motion that fires WHILE scrolling
//      but is not linked to the scroll position — a reveal/pin tween on
//      a layout property, which is the real builder mistake.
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
  scrubChanged,
  pinHeld,
  layoutShiftOk,
  lenisOffUnderReducedMotion,
  webglFallbackVisible,
  withinBudget,
  countAttributeMarkers,
} from '../scripts/v25-measure.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = join(repoRoot, 'test', 'fixtures', 'v25-site');
const v24FixtureDir = join(repoRoot, 'test', 'fixtures', 'v24-site');

// ------------------------------------------------------------------ units
test('scrubChanged: a transform or opacity difference is a scrub; identical readings are not', () => {
  const a = { transform: 'matrix(1, 0, 0, 1, 0, 0)', opacity: '1' };
  assert.equal(scrubChanged(a, { ...a }), false);
  assert.equal(scrubChanged(a, { transform: 'matrix(1, 0, 0, 1, 0, -25.6125)', opacity: '1' }), true);
  assert.equal(scrubChanged(a, { transform: a.transform, opacity: '0.5' }), true);
  assert.equal(scrubChanged(a, { transform: a.transform, opacity: '0.995' }), false); // <= 0.01: noise, not a scrub
  assert.equal(scrubChanged(a, { transform: a.transform, opacity: '0.98' }), true);
  // 'none' vs a matrix is a change; both 'none' is not.
  assert.equal(scrubChanged({ transform: 'none', opacity: '1' }, { transform: 'matrix(1, 0, 0, 1, 0, -10)', opacity: '1' }), true);
  assert.equal(scrubChanged(null, a), false);
  assert.equal(scrubChanged(a, null), false);
});

test('pinHeld: two samples with the same top >= 100px of scroll apart hold; a monotonic descent does not', () => {
  // The passing fixture's real shape: top repeats at 0 from scrollY 3200.
  const held = [
    { scrollY: 2800, top: 210.2 }, { scrollY: 3200, top: 0 }, { scrollY: 3600, top: 0 }, { scrollY: 4000, top: 0 },
  ];
  assert.equal(pinHeld(held), true);
  assert.equal(pinHeld([
    { scrollY: 0, top: 3010.2 }, { scrollY: 400, top: 2610.2 }, { scrollY: 800, top: 2210.2 },
  ]), false);
  // Exactly 100px apart, same top: holds. 99px apart: does not.
  assert.equal(pinHeld([{ scrollY: 100, top: 0 }, { scrollY: 200, top: 0 }]), true);
  assert.equal(pinHeld([{ scrollY: 100, top: 0 }, { scrollY: 199, top: 0 }]), false);
  // Sub-pixel rounding noise is forgiven (<= 1.5px); a real move is not.
  assert.equal(pinHeld([{ scrollY: 0, top: 0 }, { scrollY: 200, top: 1.5 }]), true);
  assert.equal(pinHeld([{ scrollY: 0, top: 0 }, { scrollY: 200, top: 1.6 }]), false);
  assert.equal(pinHeld([{ scrollY: 0, top: 0 }]), false); // one sample proves nothing
  assert.equal(pinHeld([]), false);
  assert.equal(pinHeld(null), false);
});

test('layoutShiftOk: CLS < 0.1 is fine; 0.1 is already a fail', () => {
  assert.equal(layoutShiftOk(0), true);
  assert.equal(layoutShiftOk(0.09), true);
  assert.equal(layoutShiftOk(0.1), false);
  assert.equal(layoutShiftOk(0.5), false);
  assert.equal(layoutShiftOk(null), false);
  assert.equal(layoutShiftOk(NaN), false);
});

test('lenisOffUnderReducedMotion: no lenis class AND an immediate scroll — both, or it fails', () => {
  assert.equal(lenisOffUnderReducedMotion({ hasLenisClass: false, scrollImmediate: true }), true);
  assert.equal(lenisOffUnderReducedMotion({ hasLenisClass: true, scrollImmediate: true }), false);
  assert.equal(lenisOffUnderReducedMotion({ hasLenisClass: false, scrollImmediate: false }), false);
  assert.equal(lenisOffUnderReducedMotion({ hasLenisClass: true, scrollImmediate: false }), false);
  assert.equal(lenisOffUnderReducedMotion({ hasLenisClass: false, scrollImmediate: null }), false);
  assert.equal(lenisOffUnderReducedMotion(null), false);
});

test('webglFallbackVisible: visible AND zero JS errors — either half alone fails', () => {
  assert.equal(webglFallbackVisible({ fallbackVisible: true, jsErrors: 0 }), true);
  assert.equal(webglFallbackVisible({ fallbackVisible: true, jsErrors: 1 }), false);
  assert.equal(webglFallbackVisible({ fallbackVisible: false, jsErrors: 0 }), false);
  assert.equal(webglFallbackVisible({ fallbackVisible: false, jsErrors: 2 }), false);
  assert.equal(webglFallbackVisible(null), false);
});

test('withinBudget: count against the cap; non-integers and non-numbers fail closed', () => {
  assert.equal(withinBudget(1, 1), true);
  assert.equal(withinBudget(0, 0), true);
  assert.equal(withinBudget(0, 1), true);
  assert.equal(withinBudget(2, 1), false);
  assert.equal(withinBudget(1.5, 2), false);
  assert.equal(withinBudget(1, '1'), false);
  assert.equal(withinBudget(null, 1), false);
  assert.equal(withinBudget(1, null), false);
});

test('countAttributeMarkers: comments do not count; data-webgl-fallback is not data-webgl; data-pinned is not data-pin', () => {
  const html = '<div data-scrub></div>\n'
    + '<!-- <div data-pin></div> -->\n'
    + '<div data-pin></div><div data-pinned></div>\n'
    + '<canvas data-webgl="hero"></canvas><img data-webgl-fallback src="x.svg">\n'
    + '<div data-horizontal></div>';
  assert.equal(countAttributeMarkers(html, 'data-scrub'), 1);
  assert.equal(countAttributeMarkers(html, 'data-pin'), 1); // the commented one is not counted
  assert.equal(countAttributeMarkers(html, 'data-webgl'), 1); // the fallback img is not a canvas
  assert.equal(countAttributeMarkers(html, 'data-horizontal'), 1);
  assert.equal(countAttributeMarkers(html, 'data-missing'), 0);
  assert.equal(countAttributeMarkers('', 'data-pin'), 0);
  assert.equal(countAttributeMarkers(null, 'data-pin'), 0);
  assert.equal(countAttributeMarkers('<div data-pin>', 'data-pin'), 1);
  // A marker inside a JS string still counts — the validator and QA
  // are a proxy there; the live-DOM count in qa-commercial is the
  // authority. Documented, not hidden.
  assert.equal(countAttributeMarkers("<script>document.querySelector('[data-pin]')</script>", 'data-pin'), 1);
});

// ------------------------------------------------------------- integration
function copyToTemp(src) {
  const dir = mkdtempSync(join(tmpdir(), 'v25-test-'));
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

function editIndex(dir, oldText, newText) {
  const p = join(dir, 'index.html');
  const html = readFileSync(p, 'utf8');
  assert.ok(html.includes(oldText), `expected fixture text not found: ${oldText.slice(0, 60)}`);
  writeFileSync(p, html.replace(oldText, newText));
}

// Variant A: the scrub tween runs but moves nothing (yPercent 0).
function makeVariantA(dir) {
  editIndex(dir, 'yPercent: -6, ease: \'none\',', 'yPercent: 0, ease: \'none\',');
}

// Variant B: the pin band scrolls with the page (position relative).
function makeVariantB(dir) {
  editIndex(dir, '.pin-band{position:sticky;', '.pin-band{position:relative;');
}

// Variant C: Lenis initialises even under prefers-reduced-motion.
function makeVariantC(dir) {
  editIndex(dir,
    'if (!reduceMotion && !isTouch && typeof Lenis !== \'undefined\') {',
    'if (!isTouch && typeof Lenis !== \'undefined\') {');
}

// Variant D: the WebGL fallback image is gone.
function makeVariantD(dir) {
  editIndex(dir,
    '<img data-webgl-fallback src="assets/hero.svg" alt="Gradasi dusk — gambar statis pengganti shader WebGL" width="800" height="600">',
    '');
}

// Variant E: a horizontal section where the budget allows none.
function makeVariantE(dir) {
  editIndex(dir, '<div class="webgl-band">', '<div class="webgl-band" data-horizontal>');
}

// Variant F: the scrub is replaced by a scroll-triggered tween that
// moves layout (the pin-wrap's marginTop 500 -> 0) instead of a
// transform. The tween fires when the pin-wrap scrolls into view, so
// the pin-wrap and everything below it shift while the scroll pass
// runs — CLS ~0.16, comfortably over the 0.1 line (300px only reaches
// ~0.106, too close to the line to be a stable test). The scrub itself
// stays transform-only in the passing fixture for a reason: see the
// header comment on why a layout-property scrub is not the control.
function makeVariantF(dir) {
  const p = join(dir, 'index.html');
  // Normalise CRLF: on a Windows checkout (git core.autocrlf, no
  // .gitattributes in the repo) the fixture is read back with \r\n, but
  // the oldBlock template literal below is LF-only (Node normalises CRLF
  // to LF inside template literals) — without this, includes() fails even
  // though the block is in the fixture. No-op on LF checkouts.
  const html = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const oldBlock = `  // Scrub: the hero visual drifts against the scroll (transform only —
  // never layout, so the scroll pass measures no layout shift).
  if (!reduceMotion && hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.to('[data-scrub]', {
      yPercent: -6, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
  }`;
  assert.ok(html.includes(oldBlock), 'scrub block not found in the fixture HTML');
  writeFileSync(p, html.replace(oldBlock, `  // BROKEN variant F: a scroll-triggered tween that moves LAYOUT
  // (marginTop) instead of a transform — the pin-wrap and everything
  // below it shift while the page scrolls.
  if (!reduceMotion && hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.from('.pin-wrap', {
      marginTop: 500, ease: 'none', duration: 1,
      scrollTrigger: { trigger: '.pin-wrap', start: 'top 80%' },
    });
  }`));
}

test('integration: fixture site PASSES both scripts with --v25', { timeout: 240000 }, () => {
  const dir = copyToTemp(fixtureDir);
  const site = runScript('qa-site.mjs', dir, ['--v25']);
  assert.equal(site.status, 0, `qa-site --v25 failed:\n${site.stdout}\n${site.stderr}`);
  assert.match(site.stdout, /v2\.5 gates: ACTIVE/);
  assert.match(site.stdout, /v2\.5 Lenis under reduced motion: PASS/);
  assert.match(site.stdout, /v2\.5 WebGL fallback \(WebGL disabled, file:\/\/\): PASS/);
  assert.match(site.stdout, /v2\.5 scroll pass \(1440px\): PASS — CLS 0 over 15 scroll steps/);
  assert.match(site.stdout, /QA PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v25.active, true);
  assert.equal(qa.v25.lenisReducedMotion.pass, true);
  assert.equal(qa.v25.lenisReducedMotion.hasLenisClass, false);
  assert.equal(qa.v25.lenisReducedMotion.scrollImmediate, true);
  assert.equal(qa.v25.webglFallback.pass, true);
  assert.equal(qa.v25.webglFallback.fallbackVisible, true);
  assert.equal(qa.v25.webglFallback.jsErrors.length, 0);
  assert.equal(qa.v25.scrollPass.pass, true);
  assert.equal(qa.v25.scrollPass.cls, 0);
  assert.equal(qa.v25.scrollPass.maxOverflowPx, 0);

  const comm = runScript('qa-commercial.mjs', dir, ['--v25']);
  assert.equal(comm.status, 0, `qa-commercial --v25 failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /COMMERCIAL PASS/);
  // Fase 14 (QA_MAP §1): check (19) motion budget is DELETED, so the
  // v2.5 gates are 2/2, not 3/3 — only the KEEP behaviour checks (17)
  // scrub and (18) pin remain.
  assert.match(comm.stdout, /v2\.5 gates: 2\/2 passed/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.5');
  assert.equal(commercial.v25.active, true);
  assert.equal(commercial.v25.checks.length, 2);
  assert.ok(commercial.v25.checks.every((c) => c.status === 'pass'));
  const m = commercial.v25.measurements;
  assert.equal(m.scrub.changed, true);
  assert.equal(m.scrub.before.transform, 'matrix(1, 0, 0, 1, 0, 0)');
  assert.notEqual(m.scrub.after.transform, m.scrub.before.transform);
  assert.equal(m.pin.held, true);
  assert.equal(m.pin.samples.length, 1);
  // The budget is still measured (as a diagnostic record) even though
  // the (19) gate is gone.
  assert.deepEqual(m.budget, { pinned: 1, webgl: 1, horizontal: 0, caps: { maxPinnedSections: 1, maxWebGL: 1, maxHorizontalSections: 0 } });
});

test('integration: variant A FAILS qa-commercial check (17) scrub — and only that one', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantA(dir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v25']);
  const out = `${comm.stdout}\n${comm.stderr}`;
  assert.notEqual(comm.status, 0, 'variant A unexpectedly passed qa-commercial');
  assert.match(out, /FAIL {2}v2\.5 \(17\) scrub actually scrubs/);
  assert.match(out, /PASS {2}v2\.5 \(18\) pin actually pins/);
  // Fase 14 (QA_MAP §1): check (19) motion budget is DELETED, so there
  // is no (19) line at all — the gate count is 1/2, not 1/3.
  assert.match(out, /v2\.5 gates: 1\/2 passed/);
  assert.doesNotMatch(out, /v2\.5 \(19\)/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.v25.measurements.scrub.changed, false);
  assert.equal(commercial.v25.measurements.pin.held, true);
});

test('integration: variant B FAILS qa-commercial check (18) pin — and only that one', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantB(dir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v25']);
  const out = `${comm.stdout}\n${comm.stderr}`;
  assert.notEqual(comm.status, 0, 'variant B unexpectedly passed qa-commercial');
  assert.match(out, /FAIL {2}v2\.5 \(18\) pin actually pins/);
  assert.match(out, /PASS {2}v2\.5 \(17\) scrub actually scrubs/);
  // Fase 14 (QA_MAP §1): check (19) motion budget is DELETED, so there
  // is no (19) line at all — the gate count is 1/2, not 1/3.
  assert.match(out, /v2\.5 gates: 1\/2 passed/);
  assert.doesNotMatch(out, /v2\.5 \(19\)/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.v25.measurements.pin.held, false);
  assert.equal(commercial.v25.measurements.scrub.changed, true);
});

test('integration: variant C FAILS qa-site gate (a) Lenis under reduced motion — (b) and the scroll pass still pass', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantC(dir);
  const site = runScript('qa-site.mjs', dir, ['--v25']);
  const out = `${site.stdout}\n${site.stderr}`;
  assert.notEqual(site.status, 0, 'variant C unexpectedly passed qa-site');
  assert.match(out, /v2\.5 Lenis is still active under prefers-reduced-motion/);
  assert.match(out, /v2\.5 WebGL fallback \(WebGL disabled, file:\/\/\): PASS/);
  assert.match(out, /v2\.5 scroll pass \(1440px\): PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v25.lenisReducedMotion.pass, false);
  assert.equal(qa.v25.lenisReducedMotion.hasLenisClass, true);
  assert.equal(qa.v25.webglFallback.pass, true);
  assert.equal(qa.v25.scrollPass.pass, true);
});

test('integration: variant D FAILS qa-site gate (b) WebGL fallback — (a) and the scroll pass still pass', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantD(dir);
  const site = runScript('qa-site.mjs', dir, ['--v25']);
  const out = `${site.stdout}\n${site.stderr}`;
  assert.notEqual(site.status, 0, 'variant D unexpectedly passed qa-site');
  assert.match(out, /v2\.5 WebGL fallback does not render with WebGL disabled/);
  assert.match(out, /v2\.5 Lenis under reduced motion: PASS/);
  assert.match(out, /v2\.5 scroll pass \(1440px\): PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v25.webglFallback.pass, false);
  assert.equal(qa.v25.webglFallback.fallbackPresent, false);
  assert.equal(qa.v25.lenisReducedMotion.pass, true);
  assert.equal(qa.v25.scrollPass.pass, true);
});

// Fase 14 (QA_MAP §1): check (19) motion budget is DELETED — a
// horizontal section where the old budget allowed none is form, not a
// defect. Variant E now PASSES qa-commercial; the budget measurement
// still records horizontal 1 against the old cap 0 as a diagnostic.
test('integration: variant E now PASSES qa-commercial — (19) motion budget is DELETED (QA_MAP §1)', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantE(dir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v25']);
  const out = `${comm.stdout}\n${comm.stderr}`;
  assert.equal(comm.status, 0, `variant E unexpectedly failed qa-commercial:\n${out}`);
  assert.match(out, /COMMERCIAL PASS/);
  assert.match(out, /v2\.5 gates: 2\/2 passed/);
  assert.match(out, /PASS {2}v2\.5 \(17\) scrub actually scrubs/);
  assert.match(out, /PASS {2}v2\.5 \(18\) pin actually pins/);
  assert.doesNotMatch(out, /v2\.5 \(19\)/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.v25.measurements.budget.horizontal, 1);
  assert.equal(commercial.v25.measurements.budget.caps.maxHorizontalSections, 0);
});

test('integration: variant F FAILS the qa-site scroll pass — a layout-property motion tween shifts layout', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantF(dir);
  const site = runScript('qa-site.mjs', dir, ['--v25']);
  const out = `${site.stdout}\n${site.stderr}`;
  assert.notEqual(site.status, 0, 'variant F unexpectedly passed qa-site');
  assert.match(out, /v2\.5 scroll pass: cumulative layout shift .* >= 0\.1 while scrolling/);
  assert.match(out, /v2\.5 Lenis under reduced motion: PASS/);
  assert.match(out, /v2\.5 WebGL fallback \(WebGL disabled, file:\/\/\): PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v25.scrollPass.pass, false);
  assert.ok(qa.v25.scrollPass.cls >= 0.1, `CLS ${qa.v25.scrollPass.cls} < 0.1 — the layout scrub did not shift enough`);
});

test('integration: without --v25 the v2.5 gates are NOT_APPLICABLE (v2.4 contract)', { timeout: 240000 }, () => {
  assert.ok(existsSync(join(v24FixtureDir, 'index.html')), 'v24-site fixture missing');
  const dir = copyToTemp(v24FixtureDir);
  const site = runScript('qa-site.mjs', dir, ['--v24']);
  assert.equal(site.status, 0, `qa-site --v24 on the v24 fixture failed:\n${site.stdout}\n${site.stderr}`);
  assert.match(site.stdout, /v2\.5 gates: NOT_APPLICABLE/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v25.active, false);

  const comm = runScript('qa-commercial.mjs', dir, ['--v24']);
  assert.equal(comm.status, 0, `qa-commercial --v24 on the v24 fixture failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /v2\.5 gates: NOT_APPLICABLE/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.4');
  assert.equal(commercial.v25.active, false);
  assert.ok(commercial.v25.checks.every((c) => c.status === 'not_applicable'));
});
