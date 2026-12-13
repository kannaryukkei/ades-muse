// test/rendered-audit.test.mjs — tests for the ACFIX rendered-audit gates
// (A3/A5, docs/qa/rendered-audit.md), the --rendered-audit flag on
// scripts/qa-site.mjs.
//
// The gates are OPT-IN (--rendered-audit), following the v2.3–v2.6
// precedent: the v23–v26 fixtures still carry 12px kicker labels,
// 12px badges and 13.6px gallery captions, and the always-on flip
// (scripts/qa-site.mjs default) has not been re-proven against them —
// see replace-fixtures.md, F-16. The fixtures below are five small
// sites under test/fixtures/rendered-audit (a fictional bike
// workshop), all built to isolate the new gates:
//
//   clean          — passes with the flag: 1 H1, 6 sections, body >=
//                    16px, nav >= 14px, metadata >= 11px, disclosures
//                    >= 13px (via data-qa-role where the tag alone
//                    would misclassify), >= 20 contrast samples per
//                    width, mobile nav that opens / focuses / Escapes /
//                    closes by link.
//   clean-no-nav   — same site with no mobile menu at all: passes with
//                    the flag, mobile nav recorded NOT_APPLICABLE.
//   broken         — one defect of each gate kind: a 14px body paragraph,
//                    a second H1, overflow that appears only at 640px,
//                    and a low-contrast paragraph (#8a8a8a on paper).
//                    (Its Escape handler is broken too, but Fase 14 Q29
//                    accepts ANY keyboard-usable close pattern — the
//                    toggle closes the menu by keyboard — so the mobile
//                    nav passes; see the test.)
//   new-gates-only — only the defects the flag adds (second H1, 14px
//                    body, broken Escape): exits 0 WITHOUT the flag and
//                    1 WITH it, failing only on the H1 + type-floor
//                    gates — the broken Escape is no longer a failure
//                    (Q29: the toggle closes the menu by keyboard).
//   tiny           — a minimal page with ~8 contrast samples: PASSES
//                    WITH the flag too since Fase 14 (Q12, the >= 20
//                    samples floor, is DELETED); the sample count stays
//                    in the report as a diagnostic. Exits 0 without it.
//
// Each fixture is COPIED into a temp dir before each run (fs.mkdtemp) —
// qa output is never written into the repo fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixtureRoot = join(repoRoot, 'test', 'fixtures', 'rendered-audit');

function copyToTemp(name) {
  const dir = mkdtempSync(join(tmpdir(), 'rendered-audit-test-'));
  cpSync(join(fixtureRoot, name), dir, { recursive: true });
  return dir;
}

function runQaSite(dir, extraArgs = []) {
  return spawnSync('node', [join(repoRoot, 'scripts', 'qa-site.mjs'), dir, ...extraArgs], {
    encoding: 'utf8',
    timeout: 180000,
    cwd: repoRoot,
  });
}

function readQaJson(dir) {
  const p = join(dir, 'qa', 'qa.json');
  assert.ok(existsSync(p), `qa.json was not written at ${p}`);
  return JSON.parse(readFileSync(p, 'utf8'));
}

function findingsOf(report, area, severity) {
  return report.findings.filter((f) => (!area || f.area === area) && (!severity || f.severity === severity));
}

const WIDTHS = [320, 360, 390, 640, 768, 900, 1024, 1280, 1440, 1920];

// ------------------------------------------------------------------ clean
test('clean fixture passes with --rendered-audit: H1 1 at every width, zero floor violations, mobile nav passes', () => {
  const dir = copyToTemp('clean');
  const run = runQaSite(dir, ['--rendered-audit']);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const report = readQaJson(dir);
  assert.equal(report.renderedAudit.active, true);
  assert.equal(report.findings.length, 0, JSON.stringify(report.findings, null, 2));
  for (const width of WIDTHS) {
    const w = report.renderedAudit.widths[String(width)];
    assert.ok(w, `no rendered-audit entry for ${width}px`);
    assert.equal(w.h1Count, 1, `${width}px: expected 1 H1, found ${w.h1Count}`);
    assert.equal(w.violations.length, 0, `${width}px: floor violations ${JSON.stringify(w.violations)}`);
    assert.ok(w.contrast.measured >= 20, `${width}px: only ${w.contrast.measured} contrast samples`);
    assert.equal(w.contrast.failures, 0, `${width}px: ${w.contrast.failures} contrast failures`);
  }
  assert.equal(report.renderedAudit.mobileNav.applicable, true);
  assert.equal(report.renderedAudit.mobileNav.pass, true);
  assert.equal(report.summary.renderedAudit, 'ACTIVE');
});

// ---------------------------------------------------------- clean-no-nav
test('clean-no-nav passes with --rendered-audit and records the mobile nav as NOT_APPLICABLE', () => {
  const dir = copyToTemp('clean-no-nav');
  const run = runQaSite(dir, ['--rendered-audit']);
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const report = readQaJson(dir);
  assert.equal(report.renderedAudit.active, true);
  assert.equal(report.findings.length, 0, JSON.stringify(report.findings, null, 2));
  assert.equal(report.renderedAudit.mobileNav.applicable, false);
  assert.equal(report.renderedAudit.mobileNav.pass, null);
});

// ------------------------------------------------------------------ broken
test('broken fixture fails with --rendered-audit, one finding of each gate kind', () => {
  const dir = copyToTemp('broken');
  const run = runQaSite(dir, ['--rendered-audit']);
  assert.equal(run.status, 1, run.stdout + run.stderr);
  const report = readQaJson(dir);
  const messages = report.findings.map((f) => `${f.severity} ${f.area}: ${f.message}`);
  // Second H1 at every width (Q08 gates on VISIBLE H1s — both are visible).
  assert.ok(messages.some((m) => m.includes('exactly one H1 required at 320px — found 2')), messages.join('\n'));
  // 14px body paragraph at every width.
  assert.ok(messages.some((m) => m.includes('BODY text 14px < 15px floor')), messages.join('\n'));
  // Overflow only at 640px — the .wide strip is display:none elsewhere.
  const overflow = messages.filter((m) => m.includes('horizontal overflow'));
  assert.equal(overflow.length, 1, overflow.join('\n'));
  assert.ok(overflow[0].includes('640px'), overflow.join('\n'));
  // Low-contrast paragraph (#8a8a8a on paper) at every width.
  assert.ok(messages.some((m) => m.includes('320px contrast')), messages.join('\n'));
  // Fase 14 (QA_MAP §4, Q29): the mobile nav is judged by keyboard
  // usability, not one choreography. This fixture's Escape handler is
  // broken, but the toggle closes the menu by keyboard, so all three
  // steps pass — "keyboard open / reach / close" — and there is no
  // mobile-nav finding. (The old "Escape" finding and the "close by
  // link" step no longer exist.)
  const navSteps = report.renderedAudit.mobileNav.steps;
  assert.equal(report.renderedAudit.mobileNav.pass, true);
  assert.deepEqual(
    navSteps.map((s) => s.step),
    [
      'keyboard open: focusing the toggle and pressing Enter opens the menu',
      'keyboard reach: Tab reaches a link inside the open menu',
      'keyboard close: Escape or the toggle closes the menu by keyboard',
    ],
  );
  assert.ok(navSteps.every((s) => s.pass), JSON.stringify(navSteps, null, 2));
  assert.equal(messages.filter((m) => m.includes('mobile nav')).length, 0, messages.join('\n'));
});

// ---------------------------------------------------------- new-gates-only
test('new-gates-only exits 0 without the flag and 1 with it, failing only on the new gates', () => {
  const plainDir = copyToTemp('new-gates-only');
  const plain = runQaSite(plainDir, []);
  assert.equal(plain.status, 0, plain.stdout + plain.stderr);
  const plainReport = readQaJson(plainDir);
  assert.equal(findingsOf(plainReport, 'rendered-audit').length, 0, 'no rendered-audit finding without the flag');

  const flaggedDir = copyToTemp('new-gates-only');
  const flagged = runQaSite(flaggedDir, ['--rendered-audit']);
  assert.equal(flagged.status, 1, flagged.stdout + flagged.stderr);
  const report = readQaJson(flaggedDir);
  const messages = report.findings.map((f) => `${f.severity} ${f.area}: ${f.message}`);
  assert.ok(messages.some((m) => m.includes('exactly one H1 required at 320px — found 2')), messages.join('\n'));
  assert.ok(messages.some((m) => m.includes('BODY text 14px < 15px floor')), messages.join('\n'));
  // Fase 14 (QA_MAP §4, Q29): the broken Escape handler is no longer a
  // failure — the toggle closes the menu by keyboard, so the menu is
  // keyboard-usable and all three steps pass.
  assert.equal(report.renderedAudit.mobileNav.pass, true);
  assert.equal(messages.filter((m) => m.includes('mobile nav')).length, 0, messages.join('\n'));
  // No overflow and no contrast failure: those defects are not in this
  // fixture, so the flag adds nothing else.
  assert.equal(messages.filter((m) => m.includes('horizontal overflow')).length, 0, messages.join('\n'));
  assert.equal(messages.filter((m) => m.includes('contrast') && m.includes('rendered-audit')).length, 0, messages.join('\n'));
});

// -------------------------------------------------------------------- tiny
// Fase 14 (QA_MAP §4, Q12): the >= 20 contrast-samples floor is DELETED
// — a deliberately small page is not punished for having little text.
// The tiny fixture now exits 0 WITH the flag too; the sample count
// (~8) stays in the report as a diagnostic.
test('tiny fixture passes with --rendered-audit (Q12 floor DELETED, QA_MAP §4) and exits 0 without it', () => {
  const flaggedDir = copyToTemp('tiny');
  const flagged = runQaSite(flaggedDir, ['--rendered-audit']);
  assert.equal(flagged.status, 0, flagged.stdout + flagged.stderr);
  const report = readQaJson(flaggedDir);
  assert.equal(report.renderedAudit.active, true);
  assert.equal(report.findings.length, 0, JSON.stringify(report.findings, null, 2));
  // The low sample count is still recorded, only as a diagnostic now.
  assert.ok(report.renderedAudit.widths['320'].contrast.measured < 20,
    `320px: ${report.renderedAudit.widths['320'].contrast.measured} samples — expected the old floor to still be unmet`);
  assert.equal(report.renderedAudit.widths['320'].contrast.failures, 0);
  assert.equal(report.renderedAudit.mobileNav.applicable, false);

  const plainDir = copyToTemp('tiny');
  const plain = runQaSite(plainDir, []);
  assert.equal(plain.status, 0, plain.stdout + plain.stderr);
});
