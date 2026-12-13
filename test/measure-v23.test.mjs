/**
 * measure-v23.test.mjs — tests for the ADES v2.3 rendered-QA gates.
 *
 * Unit tests for every helper in scripts/v23-measure.mjs (node:test, no
 * extra deps), plus integration tests that run the extended qa-site.mjs
 * and qa-commercial.mjs against a small fixture site built to PASS the
 * v2.3 gates, and against a BROKEN variant of it (marquee + kickers +
 * stateful widget removed, hover rules cut to 3).
 *
 * Fase 14 (QA_MAP §1): the v2.3 render checks (7)–(12) are DELETED and
 * the qa-site v2.3 gates are DEMOTED to diagnostics — so the BROKEN
 * variant now PASSES both scripts, and the tests below assert the new
 * behaviour: the diagnostics still record the degraded measurements
 * (:hover 3, no persistent motion, no stateful widget, no kickers)
 * without failing the build. The v2.3 measurements are still collected
 * (same helpers, same qa.json shape); only the verdict is gone.
 *
 * The fixture is COPIED into a temp dir before each run (fs.mkdtemp) —
 * qa output is never written into the repo fixture. The synthetic-site
 * inactive-path test likewise copies test/fixtures/synthetic-site to temp
 * first.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  countCssRules,
  hasSpringEasing,
  kickerMeetsLabelSpec,
  sectionSignature,
  emptyFieldRatio,
  distinctComponentKinds,
  detectStatefulWidget,
  normaliseText,
} from '../scripts/v23-measure.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureDir = join(repoRoot, 'test', 'fixtures', 'v23-site');

// ------------------------------------------------------------------ units
test('countCssRules: counts :hover and transition rules, not declarations', () => {
  assert.deepEqual(countCssRules('.a:hover { color: red; }'), { hover: 1, transition: 0 });
  assert.deepEqual(countCssRules('.e { transition: color .2s; }'), { hover: 0, transition: 1 });
  // A rule with two transition declarations is still ONE rule.
  assert.deepEqual(
    countCssRules('.e { transition: color .2s; transition: opacity .2s; }'),
    { hover: 0, transition: 1 },
  );
});

test('countCssRules: comma-separated selectors are one rule', () => {
  assert.deepEqual(countCssRules('.a:hover, .b:hover { color: red; }'), { hover: 1, transition: 0 });
});

test('countCssRules: /* */ comments are stripped first', () => {
  assert.deepEqual(
    countCssRules('/* .a:hover { } .b { transition: all .2s; } */ .c:hover { }'),
    { hover: 1, transition: 0 },
  );
});

test('countCssRules: rules inside @media blocks are counted', () => {
  assert.deepEqual(
    countCssRules('@media (max-width: 600px) { .c:hover { } .d { transition: all .2s; } }'),
    { hover: 1, transition: 1 },
  );
});

test('countCssRules: zero-count input', () => {
  assert.deepEqual(countCssRules(''), { hover: 0, transition: 0 });
  assert.deepEqual(countCssRules('body { color: red; }'), { hover: 0, transition: 0 });
  assert.deepEqual(countCssRules(null), { hover: 0, transition: 0 });
});

test('countCssRules: transition longhands count, vendor prefixes do not', () => {
  assert.deepEqual(countCssRules('.e { transition-property: opacity; }'), { hover: 0, transition: 1 });
  assert.deepEqual(countCssRules('.e { -webkit-transition: all .2s; }'), { hover: 0, transition: 0 });
});

test('hasSpringEasing: overshoot (2nd control value > 1) is a spring', () => {
  assert.equal(hasSpringEasing('.x { transition-timing-function: cubic-bezier(0.34,1.56,0.64,1); }'), true);
  // Borderline: y1 == 1 is NOT overshoot.
  assert.equal(hasSpringEasing('.x { transition-timing-function: cubic-bezier(0.22,1,0.36,1); }'), false);
  assert.equal(hasSpringEasing('.x { transition-timing-function: cubic-bezier(0.2,0.5,0.3,0.9); }'), false);
  assert.equal(hasSpringEasing('.x { transition: all .2s ease; }'), false);
  assert.equal(hasSpringEasing(''), false);
});

test('hasSpringEasing: a spring token inside a comment does not count', () => {
  assert.equal(hasSpringEasing('/* cubic-bezier(0.34,1.56,0.64,1) */ .x { color: red; }'), false);
});

test('kickerMeetsLabelSpec: uppercase + tracking >= 0.12em', () => {
  const base = { textTransform: 'uppercase', letterSpacingPx: 1.68, fontSizePx: 12 };
  assert.equal(kickerMeetsLabelSpec(base), true);
  // Exactly at the 0.12em boundary: 0.12 * 16 = 1.92.
  assert.equal(kickerMeetsLabelSpec({ textTransform: 'uppercase', letterSpacingPx: 1.92, fontSizePx: 16 }), true);
  assert.equal(kickerMeetsLabelSpec({ textTransform: 'uppercase', letterSpacingPx: 1.91, fontSizePx: 16 }), false);
  // Not uppercase, or no tracking, fails even with wide spacing.
  assert.equal(kickerMeetsLabelSpec({ textTransform: 'none', letterSpacingPx: 5, fontSizePx: 16 }), false);
  assert.equal(kickerMeetsLabelSpec({ textTransform: 'uppercase', letterSpacingPx: 0, fontSizePx: 16 }), false);
  assert.equal(kickerMeetsLabelSpec({ textTransform: 'uppercase', letterSpacingPx: 2, fontSizePx: 0 }), false);
});

test('sectionSignature: equal structs give equal signatures, any field differs', () => {
  const a = { childCount: 5, hasGrid: false, hasImg: true, hasList: false, hasForm: false, firstChildDisplay: 'block' };
  assert.equal(sectionSignature(a), sectionSignature({ ...a }));
  assert.notEqual(sectionSignature(a), sectionSignature({ ...a, childCount: 4 }));
  assert.notEqual(sectionSignature(a), sectionSignature({ ...a, hasGrid: true }));
  assert.notEqual(sectionSignature(a), sectionSignature({ ...a, hasImg: false }));
  assert.notEqual(sectionSignature(a), sectionSignature({ ...a, hasList: true }));
  assert.notEqual(sectionSignature(a), sectionSignature({ ...a, hasForm: true }));
  assert.notEqual(sectionSignature(a), sectionSignature({ ...a, firstChildDisplay: 'grid' }));
});

test('emptyFieldRatio: content span over section height, clamped 0–1', () => {
  assert.ok(Math.abs(emptyFieldRatio(1000, 100, 900) - 0.2) < 1e-9);
  assert.equal(emptyFieldRatio(1000, 0, 1000), 0);
  assert.equal(emptyFieldRatio(1000, 0, 0), 1);
  // Content taller than the section clamps to 0, not negative.
  assert.equal(emptyFieldRatio(100, 0, 150), 0);
  // Inverted span clamps to 1.
  assert.equal(emptyFieldRatio(100, 200, 100), 1);
  // Degenerate section height: all empty.
  assert.equal(emptyFieldRatio(0, 0, 0), 1);
});

test('distinctComponentKinds: counts distinct strings only', () => {
  assert.equal(distinctComponentKinds(['badge', 'stat', 'badge', 'divider']), 3);
  assert.equal(distinctComponentKinds([]), 0);
  assert.equal(distinctComponentKinds(['button']), 1);
  assert.equal(distinctComponentKinds(null), 0);
});

test('detectStatefulWidget: priority order option-grid > accordion > tabs', () => {
  assert.equal(detectStatefulWidget({ hasOptionGrid: true, hasAccordion: true, hasTabs: true }), 'option-grid');
  assert.equal(detectStatefulWidget({ hasOptionGrid: false, hasAccordion: true, hasTabs: true }), 'accordion');
  assert.equal(detectStatefulWidget({ hasOptionGrid: false, hasAccordion: false, hasTabs: true }), 'tabs');
  assert.equal(detectStatefulWidget({ hasOptionGrid: false, hasAccordion: false, hasTabs: false }), null);
  assert.equal(detectStatefulWidget({}), null);
  assert.equal(detectStatefulWidget(null), null);
});

test('normaliseText: lowercase, non-alphanumerics to spaces, collapse', () => {
  assert.equal(normaliseText('Buka Selasa–Minggu, 07.00–18.00'), 'buka selasa minggu 07 00 18 00');
  assert.equal(normaliseText('  Potong   Rapi  '), 'potong rapi');
  assert.equal(normaliseText(''), '');
  assert.equal(normaliseText(null), '');
});

// ------------------------------------------------------------- integration
function copyToTemp(src) {
  const dir = mkdtempSync(join(tmpdir(), 'v23-test-'));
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

function makeBrokenVariant(dir) {
  const indexPath = join(dir, 'index.html');
  let html = readFileSync(indexPath, 'utf8');
  // Remove the marquee block (markers inclusive) — the hero survives.
  html = html.replace(/<!-- MARQUEE-START -->[\s\S]*?<!-- MARQUEE-END -->\n?/, '');
  // Remove the option-grid widget.
  html = html.replace(/<!-- OPTGRID-START -->[\s\S]*?<!-- OPTGRID-END -->\n?/, '');
  // Remove every kicker line.
  html = html.split('\n').filter((l) => !l.includes('class="kicker"')).join('\n');
  // Remove every FAQ item line (each is one line; this also removes the
  // .faq-item CSS rule, which is harmless with no items left).
  html = html.split('\n').filter((l) => !l.includes('faq-item')).join('\n');
  // Cut :hover rules to 3 (each hover rule is one line in the fixture).
  let kept = 0;
  html = html.split('\n').filter((l) => {
    if (!l.includes(':hover')) return true;
    kept += 1;
    return kept <= 3;
  }).join('\n');
  writeFileSync(indexPath, html);
}

test('integration: fixture site PASSES both scripts with --v23', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  const site = runScript('qa-site.mjs', dir, ['--v23']);
  assert.equal(site.status, 0, `qa-site --v23 failed:\n${site.stdout}\n${site.stderr}`);
  // Fase 14 (QA_MAP §1): the v2.3 gates are diagnostics now, not gates —
  // the line says "measurements", not "gates: ACTIVE".
  assert.match(site.stdout, /v2\.3 measurements \(diagnostics, Fase 14 — no findings\): ACTIVE/);
  assert.match(site.stdout, /QA PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v23.active, true);
  assert.equal(qa.v23.cssCounts.hover, 12);
  assert.equal(qa.v23.cssCounts.transition, 12);
  assert.equal(qa.v23.springEasing, true);
  assert.equal(qa.v23.persistentMotion, true);
  assert.equal(qa.v23.statefulWidget, 'option-grid');
  assert.equal(qa.v23.h1Weight, 900);
  assert.equal(qa.v23.sections.length, 7);
  assert.ok(qa.v23.sections.every((s) => s.kicker), 'every section has a kicker');

  const comm = runScript('qa-commercial.mjs', dir, ['--v23']);
  assert.equal(comm.status, 0, `qa-commercial --v23 failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /COMMERCIAL PASS/);
  // Fase 14 (QA_MAP §1): the v2.3 render checks (7)–(12) are REMOVED —
  // there is no "v2.3 gates: 6/6 passed" line any more.
  assert.match(comm.stdout, /v2\.3 gates: REMOVED per QA_MAP §1 — no v2\.3 render gates remain/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.schemaVersion, '2.3');
  assert.equal(commercial.v23.active, true);
  // The v23 object remains as an empty shell for report compatibility.
  assert.equal(commercial.v23.checks.length, 0);
  // Only the KEEP universal checks remain (1 evidence, 4 primary CTA,
  // 5 hero visual — check 7 hero asset does not run: the v23 fixture
  // contract declares no hero.visualAssetPath).
  assert.equal(commercial.checks.length, 3);
  assert.ok(commercial.checks.every((c) => c.ok === true));
});

// Fase 14 (QA_MAP §1): the pieces this variant removes — marquee
// handoff, kickers, stateful widget, :hover rules, FAQ items — were all
// form gates (v2.3 render checks (11)/(12) and the qa-site v2.3 gates:
// min :hover, persistent motion, stateful widget, kicker, empty-field,
// component density). All of them are DELETED or DEMOTED to diagnostics,
// so the variant now PASSES both scripts. What the test asserts instead:
// the diagnostics still record the degraded measurements (so the
// information is not lost), and no finding is raised for them.
test('integration: BROKEN variant now PASSES both scripts — its defects were form gates (QA_MAP §1)', { timeout: 180000 }, () => {
  const dir = copyToTemp(fixtureDir);
  makeBrokenVariant(dir);
  const site = runScript('qa-site.mjs', dir, ['--v23']);
  const siteOut = `${site.stdout}\n${site.stderr}`;
  assert.equal(site.status, 0, `broken variant unexpectedly failed qa-site:\n${siteOut}`);
  assert.match(siteOut, /QA PASS/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.findings.length, 0, JSON.stringify(qa.findings, null, 2));
  // The diagnostics still measure the degradation — hover cut to 3,
  // marquee gone (no persistent motion), option-grid + accordion gone
  // (no stateful widget), every kicker removed.
  assert.equal(qa.v23.cssCounts.hover, 3);
  assert.equal(qa.v23.persistentMotion, false);
  assert.equal(qa.v23.statefulWidget, null);
  assert.ok(qa.v23.sections.every((s) => !s.kicker), 'every section lost its kicker');

  const comm = runScript('qa-commercial.mjs', dir, ['--v23']);
  const commOut = `${comm.stdout}\n${comm.stderr}`;
  assert.equal(comm.status, 0, `broken variant unexpectedly failed qa-commercial:\n${commOut}`);
  assert.match(commOut, /COMMERCIAL PASS/);
  assert.match(commOut, /v2\.3 gates: REMOVED per QA_MAP §1 — no v2\.3 render gates remain/);
  // The universal KEEP checks (1/4/5) still pass: evidence, CTA and
  // visual are untouched by the variant.
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  assert.equal(commercial.checks.length, 3);
  assert.ok(commercial.checks.every((c) => c.ok === true));
});

test('integration: without --v23 the v2.3 gates are NOT_APPLICABLE (synthetic site, v2.2 contract)', { timeout: 180000 }, () => {
  // The synthetic fixture site (test/fixtures/synthetic-site, v2.2
  // contract for the fictional nursery 'Kebun Daun', closed Monday) plays
  // the role the Roda Pagi example used to play: a pre-v2.3 site the v2.3
  // gates must ignore. It passes qa-site and qa-commercial outright (the
  // form, images, gutters and touch targets are all real), so a failure
  // here means the gates fired, not the site.
  assert.ok(existsSync(join(repoRoot, 'test', 'fixtures', 'synthetic-site', 'index.html')), 'synthetic-site fixture missing');
  const dir = copyToTemp(join(repoRoot, 'test', 'fixtures', 'synthetic-site'));
  const site = runScript('qa-site.mjs', dir, ['--closed-day', 'senin']);
  assert.equal(site.status, 0, `qa-site on synthetic site (no --v23) failed:\n${site.stdout}\n${site.stderr}`);
  assert.match(site.stdout, /v2\.3 gates: NOT_APPLICABLE/);
  const qa = JSON.parse(readFileSync(join(dir, 'qa', 'qa.json'), 'utf8'));
  assert.equal(qa.v23.active, false);
  assert.equal(qa.v23.sections.length, 0);

  const comm = runScript('qa-commercial.mjs', dir, []);
  assert.equal(comm.status, 0, `qa-commercial on synthetic site (no --v23) failed:\n${comm.stdout}\n${comm.stderr}`);
  assert.match(comm.stdout, /v2\.3 gates: NOT_APPLICABLE/);
  const commercial = JSON.parse(readFileSync(join(dir, 'qa', 'commercial.json'), 'utf8'));
  // The synthetic contract carries schemaVersion as the JSON number 2.2, and
  // qa-commercial stamps the contract's version verbatim when the v2.3
  // gates are inactive (pre-existing behaviour).
  assert.equal(commercial.schemaVersion, 2.2);
  assert.equal(commercial.v23.active, false);
  assert.ok(commercial.v23.checks.every((c) => c.status === 'not_applicable'));
});
