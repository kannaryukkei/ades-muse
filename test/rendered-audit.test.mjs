// test/rendered-audit.test.mjs — tests for the ACFIX rendered-audit gates
// (A3/A5, docs/qa/rendered-audit.md), the --rendered-audit flag on
// scripts/qa-site.mjs.
//
// The gates are OPT-IN (--rendered-audit), following the v2.3–v2.6
// precedent: the canonical proof build (Roda Pagi) and the v23–v26
// fixtures still carry 13–14px label/disclaimer copy, so an always-on
// gate would fail them. The fixtures below are five small sites under
// test/fixtures/rendered-audit ("Bengkel Roda", a bike workshop), all
// built to isolate the new gates:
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
//                    a broken Escape handler, and a low-contrast
//                    paragraph (#8a8a8a on paper).
//   new-gates-only — only the three defects the flag adds (second H1,
//                    14px body, broken Escape): exits 0 WITHOUT the
//                    flag and 1 WITH it.
//   tiny           — a minimal page with ~8 contrast samples: fails WITH
//                    the flag ONLY on the >= 20 samples floor, and
//                    exits 0 without it.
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
  // Second H1 at every width.
  assert.ok(messages.some((m) => m.includes('exactly one H1 required at 320px — found 2')), messages.join('\n'));
  // 14px body paragraph at every width.
  assert.ok(messages.some((m) => m.includes('BODY text 14px < 15px floor')), messages.join('\n'));
  // Overflow only at 640px — the .wide strip is display:none elsewhere.
  const overflow = messages.filter((m) => m.includes('horizontal overflow'));
  assert.equal(overflow.length, 1, overflow.join('\n'));
  assert.ok(overflow[0].includes('640px'), overflow.join('\n'));
  // Broken Escape handler.
  assert.ok(messages.some((m) => m.includes('mobile nav at 390px: Escape')), messages.join('\n'));
  // Low-contrast paragraph (#8a8a8a on paper) at every width.
  assert.ok(messages.some((m) => m.includes('320px contrast')), messages.join('\n'));
  // The mobile-nav close-by-link step still passes: the menu opens and
  // the link closes it — only Escape is broken.
  const navSteps = report.renderedAudit.mobileNav.steps;
  assert.equal(navSteps.find((s) => s.step.startsWith('close by link')).pass, true);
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
  assert.ok(messages.some((m) => m.includes('mobile nav at 390px: Escape')), messages.join('\n'));
  // No overflow and no contrast failure: those defects are not in this
  // fixture, so the flag adds nothing else.
  assert.equal(messages.filter((m) => m.includes('horizontal overflow')).length, 0, messages.join('\n'));
  assert.equal(messages.filter((m) => m.includes('contrast') && m.includes('rendered-audit')).length, 0, messages.join('\n'));
});

// -------------------------------------------------------------------- tiny
test('tiny fixture fails with --rendered-audit ONLY on the >= 20 contrast-samples floor, and exits 0 without it', () => {
  const flaggedDir = copyToTemp('tiny');
  const flagged = runQaSite(flaggedDir, ['--rendered-audit']);
  assert.equal(flagged.status, 1, flagged.stdout + flagged.stderr);
  const report = readQaJson(flaggedDir);
  const majors = findingsOf(report, 'rendered-audit', 'MAJOR');
  assert.equal(majors.length, WIDTHS.length, JSON.stringify(majors, null, 2));
  for (const f of majors) {
    assert.match(f.message, /only \d+ measurable contrast samples — at least 20 required/);
  }
  assert.equal(report.renderedAudit.mobileNav.applicable, false);

  const plainDir = copyToTemp('tiny');
  const plain = runQaSite(plainDir, []);
  assert.equal(plain.status, 0, plain.stdout + plain.stderr);
});
