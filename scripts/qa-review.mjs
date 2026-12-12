#!/usr/bin/env node
/**
 * qa-review.mjs — ADES-Muse Fase 15 Bagian C, runner tahap D3–D6.
 *
 * Runs the review + QA stages in order and collects their verdicts:
 *   1. taste-pregate  (D3 pre-gate, deterministic; must pass first)
 *   2. hallmark       (D3 review gate: Floor hard gate + fingerprint)
 *   3. unslop         (D4 anti-slop checklist)
 *   4. wdg            (D5 compliance render QA, 104 rules)
 *   5. motion         (D6 motion rules + gsap token conformance)
 *
 * The taste pre-gate runs first on purpose: a page that fails the
 * deterministic checks is not worth a human-style review yet.
 *
 * Each stage is its own script with its own exit code and its own
 * qa/*.json report; this runner only aggregates. A stage that cannot
 * run (missing script, crash) is recorded as NOT_VERIFIED and fails
 * the run — a missing check is never silently treated as a pass.
 *
 * Usage: node scripts/qa-review.mjs <site-dir> [--round k]
 *   Writes <site>/qa/review.json. Exit 0 when every stage passes,
 *   1 otherwise.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const STAGES = [
  { id: 'taste-pregate', script: 'qa-taste-pregate.mjs', args: (round) => ['--round', String(round)] },
  { id: 'hallmark', script: 'qa-hallmark.mjs', args: () => [] },
  { id: 'unslop', script: 'qa-unslop.mjs', args: () => [] },
  { id: 'wdg', script: 'qa-wdg.mjs', args: () => [] },
  { id: 'motion', script: 'qa-motion.mjs', args: () => [] },
];

function readJsonIfExists(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

export function runReview(siteDir, round = 1) {
  const results = [];
  for (const stage of STAGES) {
    const scriptPath = join(HERE, stage.script);
    if (!existsSync(scriptPath)) {
      results.push({ stage: stage.id, status: 'not_verified', detail: `script ${stage.script} tidak ditemukan` });
      continue;
    }
    const res = spawnSync(process.execPath, [scriptPath, siteDir, ...stage.args(round)], {
      encoding: 'utf8',
      timeout: 300000,
    });
    const report = readJsonIfExists(join(siteDir, 'qa', `${stage.id === 'taste-pregate' ? 'taste-pregate' : stage.id}.json`));
    const counts = report?.counts ?? null;
    let status = 'pass';
    let detail = '';
    if (res.error) {
      status = 'not_verified';
      detail = `gagal dijalankan: ${res.error.message}`;
    } else if (res.status !== 0) {
      status = 'fail';
      detail = `exit ${res.status}`;
    } else if (report && report.gatePass === false) {
      status = 'fail';
      detail = report.gate ?? 'gate FAIL';
    } else if (report && report.verdict && report.verdict !== 'PASS' && report.verdict !== 'SHIP') {
      status = 'fail';
      detail = report.verdict;
    }
    results.push({
      stage: stage.id,
      script: stage.script,
      status,
      exitCode: res.status,
      counts,
      detail,
      stdout: (res.stdout ?? '').trim().split('\n').slice(-6).join('\n'),
    });
  }
  const failed = results.filter((r) => r.status !== 'pass');
  return { siteDir, round, verdict: failed.length ? 'FAIL' : 'PASS', results };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const roundIdx = argv.indexOf('--round');
  const round = roundIdx >= 0 ? Number(argv[roundIdx + 1] ?? 1) : 1;
  if (!siteDir) {
    console.error('Usage: node scripts/qa-review.mjs <site-dir> [--round k]');
    process.exit(2);
  }
  const { verdict, results } = runReview(siteDir, round);
  const outPath = join(resolve(siteDir), 'qa', 'review.json');
  const { mkdirSync, writeFileSync } = await import('node:fs');
  mkdirSync(join(resolve(siteDir), 'qa'), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify({ tool: 'qa-review.mjs', stages: ['taste-pregate', 'hallmark', 'unslop', 'wdg', 'motion'], site: siteDir, round, verdict, results }, null, 2)}\n`);
  console.log(`\nREVIEW ${verdict} (round ${round})`);
  for (const r of results) {
    const c = r.counts ? ` — ${JSON.stringify(r.counts)}` : '';
    console.log(`  ${r.status === 'pass' ? 'PASS' : r.status.toUpperCase()} ${r.stage}${c}${r.detail ? ` (${r.detail})` : ''}`);
  }
  console.log(`Report: ${outPath}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
}
