#!/usr/bin/env node
/**
 * qa-review.mjs — ADES-Muse Fase 15 Bagian C, runner tahap D3–D6.
 *
 * Runs the review + QA stages in order and collects their verdicts:
 *   1. taste-pregate  (D3 pre-gate, deterministic; must pass first)
 *   2. hallmark       (D3 review gate: Floor hard gate + fingerprint)
 *   3. impeccable     (D3 judge: 10 static detector rules, Fase 18)
 *   3b. impeccable-binary (D3 judge: the REAL 62-rule engine binary,
 *      Fase 19 — runs when the binary is installed, NOT_VERIFIED +
 *      escalation when it is not; never a silent pass)
 *   4. unslop         (D4 anti-slop checklist)
 *   5. ux-rules       (D2: 38 implemented UX rules as X01–X31, Fase 18)
 *   6. anti-default   (D1 veto V1–V8, full post-build run, Fase 18)
 *   7. wdg            (D5 compliance render QA, 104 rules)
 *   8. motion         (D6 motion rules + gsap token conformance)
 *   9. skill-rules    (Fase 19: 22 aturan static/regex baru dari lapis
 *                      skill — taste/hallmark/unslop/impeccable/
 *                      cc-polymath/copywriting/frontend-design — plus
 *                      record manual/delegated untuk 228 aturan lainnya)
 *   10. slop-id        (Fase 19 resume lapis Test: detektor slop Bahasa
 *                      Indonesia — arsitektur skor berbobot cc-polymath
 *                      20/30/50, frasa Indonesia; v13 skor 10 PASS)
 *   11. trade-dress    (Fase 23 K15: guard trade-dress craft-anything —
 *                      referensi harus tercatat sumber+izinnya, Deep/
 *                      MCP/rebuild dilarang; NOT_APPLICABLE bila run
 *                      ini tidak mendeklarasikan referensi)
 *   12. fidelity       (Fase 23 K15: stage QA fidelity S8, web_pixels_compare
 *                      via craft-anything; ambang similarity diputus
 *                      operator per proyek di qa/fidelity-config.json;
 *                      NOT_APPLICABLE bila tidak dikonfigurasi)
 *
 * Sebuah stage berstatus NOT_APPLICABLE (tidak ada yang perlu dicek
 * pada run ini — mis. tidak ada referensi/fidelity yang dikonfigurasi)
 * dicatat eksplisit di review.json dan TIDAK menggagalkan verdict:
 * itu ketiadaan objek cek, bukan lolos diam-diam. Yang menggagalkan
 * adalah FAIL dan NOT_VERIFIED (tahap tidak jalan).
 *
 * Fase 18 (Pekerja C): ux-rules and anti-default used to run ONLY when
 * the operator remembered to run them — they were not in STAGES at
 * all. They are stages now: a stage that cannot run (missing script,
 * crash) is recorded as NOT_VERIFIED and fails the run. No stage can
 * be skipped: this runner is the mandatory QA entry point (see
 * scripts/orchestrate.mjs), and it fails the whole run when any stage
 * is missing, crashes, or FAILs.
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
  // Fase 18: taste-pregate hanya menerima --round 1–3 (TASTE_MAX_ROUNDS);
  // ronde orkestrator bisa lebih besar (ronde 4 = iterasi ke-4 sesudah
  // perbaikan). Tanpa clamp, --round 4 membuat taste exit 2 TANPA
  // mengukur dan review membaca laporan basi (ditemukan live 12 Des:
  // orchestrate ronde 4 melaporkan T12 909 kata dari ronde 3, padahal
  // HTML saat itu sudah 894 kata). Clamp ke 3: ronde taste adalah
  // hitungan iterasi taste dalam satu run, bukan ronde orkestrator.
  { id: 'taste-pregate', script: 'qa-taste-pregate.mjs', args: (round) => ['--round', String(Math.min(Math.max(round, 1), 3))] },
  { id: 'hallmark', script: 'qa-hallmark.mjs', args: () => [] },
  { id: 'impeccable', script: 'qa-impeccable.mjs', args: () => [] },
  { id: 'impeccable-binary', script: 'qa-impeccable-binary.mjs', args: () => [] },
  { id: 'unslop', script: 'qa-unslop.mjs', args: () => [] },
  { id: 'ux-rules', script: 'qa-ux-rules.mjs', args: () => [] },
  { id: 'anti-default', script: 'qa-anti-default.mjs', args: () => [] },
  { id: 'wdg', script: 'qa-wdg.mjs', args: () => [] },
  { id: 'motion', script: 'qa-motion.mjs', args: () => [] },
  { id: 'skill-rules', script: 'qa-skill-rules.mjs', args: () => [] },
  { id: 'slop-id', script: 'qa-slop-id.mjs', args: () => [] },
  { id: 'trade-dress', script: 'qa-trade-dress.mjs', args: () => [] },
  { id: 'fidelity', script: 'qa-fidelity.mjs', args: () => [] },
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
    // Fase 23 K15: a stage that exits 0 AND writes a report with
    // status NOT_APPLICABLE has nothing to check on this run (e.g.
    // no reference declared, no fidelity configured) — recorded
    // explicitly as not_applicable, never as a pass, and it does not
    // fail the verdict (absence of a check object, not a silent pass).
    if (res.status === 0 && report?.status === 'NOT_APPLICABLE') {
      results.push({
        stage: stage.id, script: stage.script, status: 'not_applicable',
        exitCode: 0, counts, detail: report?.reason ?? 'tidak berlaku untuk run ini',
        stdout: (res.stdout ?? '').trim().split('\n').slice(-6).join('\n'),
      });
      continue;
    }
    // Fase 19: a stage that exits 2 AND writes a report with status
    // NOT_VERIFIED is a stage that could not run (tool missing) —
    // recorded as not_verified, never as a pass or a silent fail.
    // Any other non-zero exit stays 'fail'. (Only the binary-judge
    // stage uses this contract today; the gate on report.status keeps
    // other stages' exit-2 usage errors from being misread.)
    if (res.status === 2 && report?.status === 'NOT_VERIFIED') {
      results.push({
        stage: stage.id, script: stage.script, status: 'not_verified',
        exitCode: 2, counts, detail: report?.reason ?? 'tool tidak tersedia',
        stdout: (res.stdout ?? '').trim().split('\n').slice(-6).join('\n'),
      });
      continue;
    }
    if (res.error) {
      status = 'not_verified';
      detail = `gagal dijalankan: ${res.error.message}`;
    } else if (res.status !== 0) {
      status = 'fail';
      detail = `exit ${res.status}`;
    } else if (report && report.gatePass === false) {
      status = 'fail';
      detail = report.gate ?? 'gate FAIL';
    } else if (report && report.verdict && !['PASS', 'SHIP', 'VETO PASS'].includes(report.verdict)) {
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
  const failed = results.filter((r) => r.status !== 'pass' && r.status !== 'not_applicable');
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
  writeFileSync(outPath, `${JSON.stringify({ tool: 'qa-review.mjs', stages: ['taste-pregate', 'hallmark', 'impeccable', 'impeccable-binary', 'unslop', 'ux-rules', 'anti-default', 'wdg', 'motion', 'skill-rules', 'slop-id', 'trade-dress', 'fidelity'], site: siteDir, round, verdict, results }, null, 2)}\n`);
  console.log(`\nREVIEW ${verdict} (round ${round})`);
  for (const r of results) {
    const c = r.counts ? ` — ${JSON.stringify(r.counts)}` : '';
    console.log(`  ${r.status === 'pass' ? 'PASS' : r.status.toUpperCase()} ${r.stage}${c}${r.detail ? ` (${r.detail})` : ''}`);
  }
  console.log(`Report: ${outPath}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
}
