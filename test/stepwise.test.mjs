/**
 * stepwise.test.mjs — Fase 12 (koreksi arah 12 Des 2026): the loop is
 * STEPWISE with operator approval. One test runs the real workflow
 * end to end on the Pilot 1 contract (it renders in Chromium, so it
 * takes ~40s — the same order as the suite's existing qa-site
 * integration tests):
 *
 *   analyze --step  → report + plan, status MENUNGGU ACC, nothing executed
 *   execute (no --acc) → refuses, exit 1, nothing written
 *   execute --acc   → builds + gates + critiques the approved proposal
 *
 * Pure plan-categorization tests live in test/iterate.test.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'bin', 'ades.mjs');
const PILOT_CONTRACT = join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json');
const PILOT_CONTENT = join(ROOT, 'examples', 'ades-landing-page', 'content.json');

function run(args) {
  return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
}

test('stepwise: analyze writes report + plan (MENUNGGU ACC) and executes nothing; execute needs --acc', { timeout: 180000 }, () => {
  const base = mkdtempSync(join(tmpdir(), 'ades-stepwise-'));
  const work = join(base, 'work');
  const reports = join(base, 'iterations');
  const execOut = join(base, 'executed');

  // 1. ANALYZE — must succeed and STOP at ACC.
  const a = run(['iterate', PILOT_CONTRACT, '--content', PILOT_CONTENT, '--step', '--out', work, '--report-dir', reports, '--iteration', '1', '--label', 'pilot1-iter-1']);
  assert.equal(a.status, 0, `analyze must exit 0: ${a.stdout}\n${a.stderr}`);
  assert.match(a.stdout, /MENUNGGU ACC/, 'analyze must say it waits for ACC');
  const reportPath = join(reports, 'iter-1-report.md');
  const planPath = join(reports, 'iter-1-plan.json');
  assert.ok(existsSync(reportPath), 'analyze must write iter-1-report.md');
  assert.ok(existsSync(planPath), 'analyze must write iter-1-plan.json');
  const report = readFileSync(reportPath, 'utf8');
  for (const section of ['DIHAPUS', 'DIPERTAHANKAN', 'DITAMBAH', 'DIEDIT', 'DIKURANGI']) {
    assert.ok(report.includes(`### ${section}`), `report must have the ${section} section`);
  }
  assert.match(report, /MENUNGGU ACC/, 'report must carry the MENUNGGU ACC status');
  const plan = JSON.parse(readFileSync(planPath, 'utf8'));
  assert.equal(plan.status, 'MENUNGGU ACC', 'plan status must be MENUNGGU ACC');
  assert.ok(plan.proposed?.contract, 'plan must carry the full proposed contract');
  assert.ok(Array.isArray(plan.candidates) && plan.candidates.length === 3, 'analyze must evaluate all 3 scaffolds');
  assert.ok(plan.candidates.every((c) => c.gate.ok), 'all 3 scaffold candidates must pass the gate');
  // Analyze writes only analysis evidence inside --out: no executed site.
  assert.ok(!existsSync(join(work, 'index.html')), 'analyze must not produce an executed index.html at the work root');

  // 2. EXECUTE without --acc — must refuse and write nothing.
  const noAcc = run(['iterate', '--execute', planPath, '--content', PILOT_CONTENT, '--out', execOut]);
  assert.notEqual(noAcc.status, 0, 'execute without --acc must fail');
  assert.match(noAcc.stdout + noAcc.stderr, /TANPA --acc/, 'refusal must name the missing --acc');
  assert.ok(!existsSync(join(execOut, 'index.html')), 'refused execute must write no index.html');

  // 3. EXECUTE with --acc — must build + gate + critique the proposal.
  const yesAcc = run(['iterate', '--execute', planPath, '--acc', '--content', PILOT_CONTENT, '--out', execOut]);
  assert.equal(yesAcc.status, 0, `execute --acc must exit 0: ${yesAcc.stdout}\n${yesAcc.stderr}`);
  assert.ok(existsSync(join(execOut, 'index.html')), 'executed run must write index.html');
  assert.ok(existsSync(join(execOut, 'visual-contract.json')), 'executed run must write visual-contract.json');
  assert.ok(existsSync(join(execOut, 'critique.json')), 'executed run must write critique.json');
  assert.ok(existsSync(join(execOut, 'EXECUTION_LOG.md')), 'executed run must write EXECUTION_LOG.md');
  const executed = JSON.parse(readFileSync(join(execOut, 'visual-contract.json'), 'utf8'));
  assert.equal(executed.scaffold, plan.proposed.scaffold, 'executed contract must be the approved proposal');
  const critique = JSON.parse(readFileSync(join(execOut, 'critique.json'), 'utf8'));
  assert.equal(typeof critique.score, 'number', 'executed run must carry a critique score');
});

test('stepwise: the removed auto multi-round mode fails loudly', () => {
  const res = run(['iterate', PILOT_CONTRACT, '--content', PILOT_CONTENT, '--rounds', '2', '--candidates', '2', '--out', join(tmpdir(), 'ades-stepwise-dead')]);
  assert.notEqual(res.status, 0, '--rounds must no longer run');
  assert.match(res.stdout + res.stderr, /DIHAPUS/, 'the failure must say the auto mode was removed');
});
