// test/measure-v24.test.mjs — tests for the ADES v2.4 rendered-QA gates.
//
// Unit tests for every helper in scripts/v24-measure.mjs (node:test, no
// extra deps), plus integration tests that run qa-site.mjs and
// qa-commercial.mjs --v24 against a small fixture site built to PASS the
// v2.4 gates (test/fixtures/v24-site, "Pangkas Fajar"), and against three
// BROKEN variants, each isolating one v2.4 gate:
//   A (qa-commercial): H1 line 1 lengthened (wraps to 2 visual lines) +
//      5 extra signal-colour buttons (7 > cap 6) — checks (13) and (15)
//      used to FAIL, (14) and (16) still PASS.
//   B (qa-site): hero figure shrunk to 60px (measured row balance ~0.13–0.14) +
//      booking summary moved below the booking action at 390px — the
//      column-balance gate and the summary-order gate used to FAIL.
//   C (qa-commercial): hero re-laid-out as a single column, so the
//      illustration becomes a full-width band covering > 50% of the hero
//      — check (16) used to FAIL, (13)/(14)/(15) still PASS.
//
// Fase 14 (QA_MAP §1): (13) H1-wrap and (15) signal cap are DELETED,
// (14) focal-point is REPLACED by R-FOCUS in compile.mjs, (16) photo
// dominance is DEMOTED to a diagnostic, and the qa-site column-balance /
// summary-order gates are DEMOTED to diagnostics too. All three variants
// now PASS their script — the tests below assert the new behaviour: the
// measurements are still recorded (signal count 7, hero balance 0.14,
// summary below the action, photo area 0.5) without failing the build.
// The (14) replacement and the R-FOCUS result check live in the compiler,
// not here.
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
  hexToRgb,
  parseRgbTriplet,
  rgbSaturation,
  rgbLightness,
  sameRgb,
  isLoud,
  countLoudElements,
  countSignalElements,
  columnBalance,
  countVisualLines,
  photoDominant,
  perceivedWithinBudget,
} from '../scripts/v24-measure.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = join(repoRoot, 'test', 'fixtures', 'v24-site');
const v23FixtureDir = join(repoRoot, 'test', 'fixtures', 'v23-site');

// ------------------------------------------------------------------ units
test('hexToRgb: 6-digit, 3-digit, case-insensitive; invalid -> null', () => {
  assert.deepEqual(hexToRgb('#f59e0b'), [245, 158, 11]);
  assert.deepEqual(hexToRgb('#F59E0B'), [245, 158, 11]);
  assert.deepEqual(hexToRgb('#f90'), [255, 153, 0]);
  assert.deepEqual(hexToRgb('15803d'), [21, 128, 61]);
  assert.equal(hexToRgb('#f59e'), null);
  assert.equal(hexToRgb('#gggggg'), null);
  assert.equal(hexToRgb(''), null);
  assert.equal(hexToRgb(null), null);
});

test('parseRgbTriplet: rgb() and rgba(); invalid -> null', () => {
  assert.deepEqual(parseRgbTriplet('rgb(245, 158, 11)'), [245, 158, 11]);
  assert.deepEqual(parseRgbTriplet('rgba(21, 128, 61, 1)'), [21, 128, 61]);
  assert.equal(parseRgbTriplet('transparent'), null);
  assert.equal(parseRgbTriplet(''), null);
  assert.equal(parseRgbTriplet(null), null);
});

test('rgbSaturation: grey is 0, pure hue is 1', () => {
  assert.equal(rgbSaturation([128, 128, 128]), 0);
  assert.equal(rgbSaturation([255, 0, 0]), 1);
  assert.equal(rgbSaturation([0, 0, 0]), 0);
  assert.ok(rgbSaturation([245, 158, 11]) > 0.5, 'amber is saturated');
  // HSL saturation inflates for very light colours: bone reads 0.51
  // saturated even though it looks near-white. That is why the loud
  // proxy pairs saturation with a lightness guard (see isLoud).
  assert.ok(Math.abs(rgbSaturation([246, 239, 227]) - 0.51) < 0.02, 'bone reads ~0.51 saturated');
  assert.equal(rgbSaturation(null), 0);
});

test('rgbLightness: black 0, white 1, bone near-white', () => {
  assert.equal(rgbLightness([0, 0, 0]), 0);
  assert.equal(rgbLightness([255, 255, 255]), 1);
  assert.ok(Math.abs(rgbLightness([246, 239, 227]) - 0.93) < 0.02, 'bone is near-white');
  assert.ok(Math.abs(rgbLightness([180, 83, 9]) - 0.37) < 0.02, 'terracotta is dark');
  assert.equal(rgbLightness(null), 0);
});

test('sameRgb: exact match only', () => {
  assert.equal(sameRgb([21, 128, 61], [21, 128, 61]), true);
  assert.equal(sameRgb([21, 128, 61], [21, 128, 62]), false);
  assert.equal(sameRgb([21, 128, 61], null), false);
  assert.equal(sameRgb(null, null), false);
});

test('isLoud: heavy display type is loud; 700-weight type is not', () => {
  // Arunika's H1: 900 / 68.8px. Senja v2.2's H1: 700 / 84px — no focal point.
  assert.equal(isLoud({ fontSizePx: 68.8, fontWeight: 900, bgSaturation: 0, areaFrac: 0.2 }), true);
  assert.equal(isLoud({ fontSizePx: 84, fontWeight: 700, bgSaturation: 0, areaFrac: 0.2 }), false);
  // Boundary: 800 + 32px is loud; one px under is not.
  assert.equal(isLoud({ fontSizePx: 32, fontWeight: 800, bgSaturation: 0, areaFrac: 0 }), true);
  assert.equal(isLoud({ fontSizePx: 31, fontWeight: 800, bgSaturation: 0, areaFrac: 0 }), false);
  assert.equal(isLoud({ fontSizePx: 40, fontWeight: 799, bgSaturation: 0, areaFrac: 0 }), false);
  // Saturated background field: loud only when it covers >= 5% of the hero.
  assert.equal(isLoud({ fontSizePx: 12, fontWeight: 400, bgSaturation: 0.9, areaFrac: 0.1 }), true);
  assert.equal(isLoud({ fontSizePx: 12, fontWeight: 400, bgSaturation: 0.9, areaFrac: 0.04 }), false);
  assert.equal(isLoud({ fontSizePx: 12, fontWeight: 400, bgSaturation: 0.4, areaFrac: 0.5 }), false);
  // Lightness guard: a near-white field is quiet whatever its hue —
  // bone reads 0.51 saturated at 0.93 lightness, so saturation alone
  // would call a bone hero panel loud and fail a good build.
  assert.equal(isLoud({ fontSizePx: 12, fontWeight: 400, bgSaturation: 0.51, bgLightness: 0.93, areaFrac: 0.5 }), false);
  assert.equal(isLoud({ fontSizePx: 12, fontWeight: 400, bgSaturation: 0.91, bgLightness: 0.37, areaFrac: 0.1 }), true);
  // Lightness unknown: the guard is skipped (the in-page collector
  // always supplies it; this is the fallback for hand-built items).
  assert.equal(isLoud({ fontSizePx: 12, fontWeight: 400, bgSaturation: 0.9, areaFrac: 0.1 }), true);
});

test('countLoudElements: outermost-only — a loud descendant of a loud element is the same loud thing', () => {
  const h1 = { fontSizePx: 68, fontWeight: 900, bgSaturation: 0, bgLightness: 0, areaFrac: 0.2 };
  const items = [
    { ...h1, ancestorLoud: false }, // the H1
    { ...h1, ancestorLoud: true }, // its line-span (inherits 900/68px)
    { ...h1, ancestorLoud: true }, // its second line-span
    { fontSizePx: 12, fontWeight: 400, bgSaturation: 0, bgLightness: 0, areaFrac: 0, ancestorLoud: true },
  ];
  assert.equal(countLoudElements(items), 1);
  assert.equal(countLoudElements([]), 0);
  assert.equal(countLoudElements(null), 0);
  assert.equal(countLoudElements([
    { ...h1, ancestorLoud: false },
    { ...h1, ancestorLoud: false },
  ]), 2);
});

test('countSignalElements: outermost-only — a green button\'s green text child is one green', () => {
  const items = [
    { signal: true, ancestorSignal: false }, // green CTA button
    { signal: true, ancestorSignal: true }, // its text (inherits the colour)
    { signal: true, ancestorSignal: false }, // green live dot
  ];
  assert.equal(countSignalElements(items), 2);
  assert.equal(countSignalElements([]), 0);
  assert.equal(countSignalElements(null), 0);
});

test('columnBalance: shortest over tallest; empty column drags it to 0; < 2 columns is null', () => {
  assert.equal(columnBalance([427, 427]), 1);
  assert.equal(columnBalance([984, 369]), 0.38); // R2 booking void
  assert.equal(columnBalance([100, 35]), 0.35); // rematch booking void
  assert.equal(columnBalance([100, 51]), 0.51); // Arunika's worst real row
  assert.equal(columnBalance([0, 100]), 0); // empty navy circle
  assert.equal(columnBalance([0, 0]), 0);
  assert.equal(columnBalance([100]), null);
  assert.equal(columnBalance([]), null);
  assert.equal(columnBalance(null), null);
});

test('countVisualLines: distinct rounded tops; empty is 0', () => {
  assert.equal(countVisualLines([100, 100, 165]), 2);
  assert.equal(countVisualLines([100]), 1);
  assert.equal(countVisualLines([100.4, 100.2]), 1); // both round to 100 — sub-pixel noise, not a second line
  assert.equal(countVisualLines([100.4, 100.6]), 2); // 100 vs 101 after rounding
  assert.equal(countVisualLines([]), 0);
  assert.equal(countVisualLines(null), 0);
});

test('photoDominant: >= 50% of the hero area is dominant', () => {
  assert.equal(photoDominant(0.5), true);
  assert.equal(photoDominant(0.52), true);
  assert.equal(photoDominant(0.49), false);
  assert.equal(photoDominant(0.27), false); // the fixture illustration
  assert.equal(photoDominant(null), false);
});

test('perceivedWithinBudget: the perceived count against the declared budget', () => {
  assert.equal(perceivedWithinBudget(10, 14), true);
  assert.equal(perceivedWithinBudget(14, 14), true);
  assert.equal(perceivedWithinBudget(15, 14), false);
  assert.equal(perceivedWithinBudget(17, 7), false); // rematch vs its declared 7
});

// ------------------------------------------------------------- integration
function copyToTemp(src) {
  const dir = mkdtempSync(join(tmpdir(), 'v24-test-'));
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

function editContract(dir, mutate) {
  const p = join(dir, 'visual-contract.json');
  const c = JSON.parse(readFileSync(p, 'utf8'));
  mutate(c);
  writeFileSync(p, JSON.stringify(c, null, 2) + '\n');
}

// Variant A: H1 line 1 lengthened (HTML + contract, so check 7 still
// passes) + 5 extra signal-colour buttons in #pesan (2 + 5 = 7 > cap 6).
function makeVariantA(dir) {
  const indexPath = join(dir, 'index.html');
  let html = readFileSync(indexPath, 'utf8');
  html = html.replace('<span>Potong rapi,</span>', '<span>Potong rapi sekali,</span>');
  html = html.replace(
    '    <a class="btn" href="#beranda">Booking potong</a>',
    '    <a class="btn" href="#beranda">Booking potong</a>\n'
    + '    <a class="btn" href="#pesan">Booking potong</a>\n'.repeat(5).trimEnd(),
  );
  writeFileSync(indexPath, html);
  editContract(dir, (c) => { c.hero.h1Lines[0] = 'Potong rapi sekali'; });
}

// Variant B: hero figure shrunk to a 60px band (hero row balance 0.14)
// + booking summary moved below the booking action.
function makeVariantB(dir) {
  const indexPath = join(dir, 'index.html');
  // Normalise CRLF: on a Windows checkout (git core.autocrlf, no
  // .gitattributes in the repo) the fixture is read back with \r\n, but
  // the `summary` literal below ends with \n — without this, includes()
  // fails even though the div is in the fixture. No-op on LF checkouts.
  let html = readFileSync(indexPath, 'utf8').replace(/\r\n/g, '\n');
  html = html.replace(
    '<img src="assets/hero.svg" alt="Ilustrasi: barber memotong rambut klien di kursi" width="800" height="600">',
    '<img src="assets/hero.svg" alt="Ilustrasi: barber memotong rambut klien di kursi" style="height:60px;width:100%;object-fit:cover">',
  );
  const summary = '    <div class="summary"><p>Ringkasan: Potong Reguler — Andi · Rp45.000 · Selasa, 9 Desember 2026 · Jam 10.00</p></div>\n';
  assert.ok(html.includes(summary), 'summary div not found in the fixture HTML');
  html = html.replace(summary, '');
  html = html.replace(
    '    <a class="btn" href="#beranda">Booking potong</a>',
    '    <a class="btn" href="#beranda">Booking potong</a>\n' + summary.trimEnd(),
  );
  writeFileSync(indexPath, html);
}

// Variant C: hero re-laid-out as a single column with a tall full-width
// illustration band (900px), so the illustration covers > 50% of the
// hero area. (The 1fr grid alone only reaches 0.47 — the figure's
// height:100% img resolves against the grid's min-height, not the
// intrinsic ratio — so the band needs an explicit height to dominate.)
function makeVariantC(dir) {
  const indexPath = join(dir, 'index.html');
  let html = readFileSync(indexPath, 'utf8');
  html = html.replace(
    '.hero .wrap{display:grid;grid-template-columns:58fr 42fr;',
    '.hero .wrap{display:grid;grid-template-columns:1fr;',
  );
  html = html.replace(
    '<img src="assets/hero.svg" alt="Ilustrasi: barber memotong rambut klien di kursi" width="800" height="600">',
    '<img src="assets/hero.svg" alt="Ilustrasi: barber memotong rambut klien di kursi" style="height:900px;width:100%;object-fit:cover">',
  );
  writeFileSync(indexPath, html);
}

test('integration: fixture site PASSES both scripts with --v24', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  const site = runScript('qa-site.mjs', dir, ['--v24']);
  assert.equal(site.status, 0, `qa-site --v24 failed:\n${site.stdout}\n${site.stderr}`);
  // Fase 14 (QA_MAP §1): the v2.4 gates are diagnostics now — the line
  // says "measurements", not "gates: ACTIVE".
  assert.match(site.stdout, /v2\.4 measurements \(diagnostics, Fase 14 — no findings\): ACTIVE/);
  assert.match(site.stdout, /QA PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v24.active, true);
  assert.equal(qa.v24.sections.length, 7);
  for (const s of qa.v24.sections) {
    assert.ok(s.worstBalance === null || s.worstBalance >= 0.45,
      `section "${s.name}" worst balance ${s.worstBalance} < 0.45`);
  }
  assert.equal(qa.v24.summaryOrder.applicable, true);
  assert.equal(qa.v24.summaryOrder.pass, true);

  const comm = runScript('qa-commercial.mjs', dir, ['--v24']);
  assert.equal(comm.status, 0, `qa-commercial --v24 failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /COMMERCIAL PASS/);
  // Fase 14 (QA_MAP §1): (13)/(15) DELETED, (14) REPLACED by R-FOCUS,
  // (16) a diagnostic — no "v2.4 gates: 4/4 passed" line any more.
  assert.match(comm.stdout, /v2\.4 gates: REMOVED per QA_MAP §1 — no v2\.4 gating checks remain/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.4');
  assert.equal(commercial.v24.active, true);
  // Only the (16) diagnostic record remains in v24.checks.
  assert.equal(commercial.v24.checks.length, 1);
  assert.equal(commercial.v24.checks[0].id, 16);
  assert.equal(commercial.v24.checks[0].status, 'info');
  const m = commercial.v24.measurements;
  // Fase 14: h1WrapLines is gone with check (13) — the H1 wrap is no
  // longer measured as a gate input.
  assert.equal(m.loudElements.length, 1);
  assert.equal(m.loudElements[0].tag, 'h1');
  assert.equal(m.perceivedHeroElements1440, 10);
  assert.equal(m.perceivedHeroElements390, 10);
  assert.equal(m.signalElements.length, 2);
  assert.equal(m.signalHex, '#15803d');
  assert.equal(m.signalCap, 6);
  assert.ok(m.photoAreaFrac < 0.5, `photo area ${m.photoAreaFrac} >= 0.5`);
  assert.equal(m.photoType, 'illustration');
});

// Fase 14 (QA_MAP §1): (13) H1-wrap and (15) signal cap are DELETED — a
// wrapping editorial H1 and a 7th signal-colour button are form, not
// defects. Variant A now PASSES qa-commercial; the measurements still
// record what the old gates would have failed on.
test('integration: variant A now PASSES qa-commercial — (13) H1-wrap and (15) signal cap are DELETED (QA_MAP §1)', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantA(dir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v24']);
  const out = `${comm.stdout}\n${comm.stderr}`;
  assert.equal(comm.status, 0, `variant A unexpectedly failed qa-commercial:\n${out}`);
  assert.match(out, /COMMERCIAL PASS/);
  assert.match(out, /v2\.4 gates: REMOVED per QA_MAP §1/);
  // No (13)/(15) failure lines exist any more.
  assert.doesNotMatch(out, /v2\.4 \(13\)/);
  assert.doesNotMatch(out, /v2\.4 \(15\)/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  const m = commercial.v24.measurements;
  // The measurements still show the old violations as data: 7 signal
  // elements (old cap 6), and the lengthened H1 line 1.
  assert.equal(m.signalElements.length, 7);
  assert.ok(m.loudElements[0].text.includes('Potong rapi sekali'),
    `H1 line 1 was not lengthened: ${m.loudElements[0].text}`);
  // (16) still reports as a diagnostic, and the photo is untouched.
  assert.equal(commercial.v24.checks[0].status, 'info');
  assert.ok(m.photoAreaFrac < 0.5, `photo area ${m.photoAreaFrac} >= 0.5`);
  // Check 2 is gone with the hero element-count gate (REPLACE → R-HERO):
  // the extra buttons outside the hero no longer produce a count line.
  assert.doesNotMatch(out, /hero element count/);
});

// Fase 14 (QA_MAP §1): the qa-site column-balance and summary-order
// gates are DEMOTED to diagnostics (QA_MAP §4: Q46/Q47). Variant B now
// PASSES qa-site; the diagnostics still record the imbalance and the
// below-the-action summary.
test('integration: variant B now PASSES qa-site — column balance and summary order are diagnostics (QA_MAP §4)', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantB(dir);
  const site = runScript('qa-site.mjs', dir, ['--v24']);
  const out = `${site.stdout}\n${site.stderr}`;
  assert.equal(site.status, 0, `variant B unexpectedly failed qa-site:\n${out}`);
  assert.match(out, /QA PASS/);
  assert.match(out, /v2\.4 section "beranda": worst column balance 0\.1[34] \(reference 0\.45\)/);
  assert.match(out, /v2\.4 summary order \(390px, diagnostic\): summary below the action \(diagnostic only, not a failure\)/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.findings.length, 0, JSON.stringify(qa.findings, null, 2));
  const hero = qa.v24.sections.find((s) => s.name === 'beranda');
  assert.ok(hero.worstBalance >= 0.1 && hero.worstBalance < 0.15, `expected the deliberately imbalanced hero row to remain below the 0.45 reference; got ${hero.worstBalance}`);
  assert.equal(qa.v24.summaryOrder.applicable, true);
  assert.equal(qa.v24.summaryOrder.pass, false);
});

// Fase 14 (QA_MAP §1): (16) photo dominance is DEMOTED to a diagnostic
// ("hero X% foto", no verdict). Variant C now PASSES qa-commercial; the
// diagnostic still reports the band as photo-dominant at the old 0.5 line.
test('integration: variant C now PASSES qa-commercial — (16) photo dominance is a diagnostic only (QA_MAP §1)', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeVariantC(dir);
  const comm = runScript('qa-commercial.mjs', dir, ['--v24']);
  const out = `${comm.stdout}\n${comm.stderr}`;
  assert.equal(comm.status, 0, `variant C unexpectedly failed qa-commercial:\n${out}`);
  assert.match(out, /COMMERCIAL PASS/);
  assert.match(out, /INFO {2}v2\.4 \(16\) photo-type\/dominance \(diagnostic\)/);
  assert.match(out, /photoType illustration; photo area 0\.\d+ of the hero \(photo-dominant at the old 0\.5 line — informational only\)/);
  assert.doesNotMatch(out, /FAIL {2}v2\.4 \(16\)/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.v24.checks[0].status, 'info');
  assert.ok(commercial.v24.measurements.photoAreaFrac >= 0.5,
    `photo area ${commercial.v24.measurements.photoAreaFrac} < 0.5 — the band did not dominate`);
});

test('integration: without --v24 the v2.4 gates are NOT_APPLICABLE (v2.3 contract)', { timeout: 180000 }, () => {
  assert.ok(existsSync(join(v23FixtureDir, 'index.html')), 'v23-site fixture missing');
  const dir = copyToTemp(v23FixtureDir);
  const site = runScript('qa-site.mjs', dir, ['--v23']);
  assert.equal(site.status, 0, `qa-site --v23 on the v23 fixture failed:\n${site.stdout}\n${site.stderr}`);
  assert.match(site.stdout, /v2\.4 gates: NOT_APPLICABLE/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v24.active, false);
  assert.equal(qa.v24.sections.length, 0);

  const comm = runScript('qa-commercial.mjs', dir, ['--v23']);
  assert.equal(comm.status, 0, `qa-commercial --v23 on the v23 fixture failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /v2\.4 gates: NOT_APPLICABLE/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.3');
  assert.equal(commercial.v24.active, false);
  assert.ok(commercial.v24.checks.every((c) => c.status === 'not_applicable'));
});
