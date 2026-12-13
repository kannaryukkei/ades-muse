#!/usr/bin/env node
/**
 * orchestrate.mjs — ADES-Muse Fase 18 (Pekerja C): orkestrator WAJIB.
 *
 * The pipeline's single mandatory QA entry point. It runs the stages
 * in the assembly-line order of docs/qa/orchestration.md §2 and
 * refuses to let any stage be skipped:
 *
 *   D1 deal (checked: contract.directionApplied exists — the build
 *      must come from a dealt direction, not from a hand-edited
 *      palette/hero) → BUILD (already done by the caller; this script
 *      runs on the built site dir) → D3 taste-pregate → D3 hallmark →
 *      D3 impeccable → D3 impeccable-binary (Fase 19: real engine
 *      binary; NOT_VERIFIED fails the run + escalates, never a
 *      silent pass) → D4 unslop → D2 ux-rules → D1 anti-default →
 *      D5 wdg → D6 motion → S8 trade-dress + fidelity (Fase 23 K15:
 *      NOT_APPLICABLE when the run declares no reference / no
 *      fidelity config — recorded, not escalated) → rendered qa-site
 *      → commercial QA.
 *
 * Rules (orchestration.md §3):
 * - A stage that cannot run (missing script, crash) is NOT_VERIFIED
 *   and FAILS the whole run — never a silent pass (qa-review.mjs).
 * - Traceability: every design decision in qa/design-decisions.json
 *   must cite its rule source (repo + specific rule). A decision
 *   without a source is an escalation, not a pass.
 * - Judge authority: a FAIL from a JUDGE stage (hallmark, impeccable,
 *   unslop) sends the build back to the builder — the orchestrator
 *   never overrides it by re-dealing or editing the verdict.
 * - Escalation: when the run cannot decide (a stage not_verified, a
 *   missing sign-off, a missing Finish intake, an untraced decision),
 *   the run STOPS here with verdict FAIL + an escalations list for
 *   the operator. Muse does not silently pick a side.
 *
 * Sign-offs this script requires to be PRESENT (not to be invented):
 * - qa/unslop-signoff.json (U8 template test + 5-line direction +
 *   U9 process) — without it, U8/U9 stay MANUAL and the run escalates.
 * - qa/finish-intake.json (hallmark Finish F1–F26, via
 *   qa-hallmark.mjs) — without it, the run escalates (Finish
 *   unanswered, not "passed").
 * - qa/design-decisions.json — one record per first-screen design
 *   decision with { decision, source: { repo, rule }, detail }.
 *
 * Usage: node scripts/orchestrate.mjs <site-dir> [--round k]
 *          [--skip-site] [--skip-commercial] [--only a,b,c]
 *   [--only ...] = ronde parsial --local-first (Fase 23): hanya stage
 *   yang disebut yang dijalankan; qa-site/commercial + eskalasi
 *   D1/traceability/sign-off dilewati di ronde itu dan WAJIB diperiksa
 *   judge penuh berikutnya. Ronde parsial bukan bukti akhir.
 *   Writes <site>/qa/orchestration.json. Exit 0 only when the review
 *   passes, rendered QA has 0 criticals, commercial QA passes, and
 *   there are no open escalations.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runReview } from './qa-review.mjs';
import { startBrowserPool, stopBrowserPool, POOL_ENV } from './browser-pool.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const QA_SITE = join(HERE, 'qa-site.mjs');
const QA_COMMERCIAL = join(HERE, 'qa-commercial.mjs');

function readJsonIfExists(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function runScript(scriptPath, args) {
  if (!existsSync(scriptPath)) return { ran: false, status: null, stdout: '', stderr: `script tidak ditemukan: ${scriptPath}` };
  const res = spawnSync(process.execPath, [scriptPath, ...args], { encoding: 'utf8', timeout: 600000 });
  return {
    ran: true,
    status: res.status,
    stdout: (res.stdout ?? '').trim().split('\n').slice(-4).join('\n'),
    stderr: (res.stderr ?? '').trim().split('\n').slice(-4).join('\n'),
  };
}

export async function orchestrate(siteDir, { round = 1, skipSite = false, skipCommercial = false, only = null } = {}) {
  const site = resolve(siteDir);
  const partial = Array.isArray(only) && only.length > 0;
  const escalations = [];
  const contract = readJsonIfExists(join(site, 'visual-contract.json'));

  // --- Fase 23: satu Chromium bersama untuk semua stage render.
  // Best effort: bila pool gagal start, lanjut TANPA pool — stage
  // render fallback ke launch sendiri (perilaku lama). Pool TIDAK
  // boleh menggagalkan judge.
  let pool = null;
  let poolNote = null;
  try {
    pool = await startBrowserPool();
    process.env[POOL_ENV] = pool.endpoint;
    poolNote = `browser pool ${pool.endpoint}`;
  } catch (err) {
    poolNote = `browser pool gagal start (${err.message}) — lanjut tanpa pool`;
  }
  try {
    return await orchestrateInner(site, { round, skipSite, skipCommercial, only, partial, escalations, contract, poolNote });
  } finally {
    if (pool) {
      delete process.env[POOL_ENV];
      await stopBrowserPool(pool);
    }
  }
}

async function orchestrateInner(site, { round, skipSite, skipCommercial, only, partial, escalations, contract, poolNote }) {

  // --- D1 precondition: the build must come from a dealt direction.
  // (Ronde parsial --local-first: hanya verdict stage yang diulang yang
  // dinilai; eskalasi D1/traceability/sign-off tetap dicatat di judge
  // penuh berikutnya — ronde parsial tidak boleh lolos diam-diam atas
  // dasar eskalasi yang tidak diperiksa.)
  if (!contract) {
    if (!partial) escalations.push('visual-contract.json tidak ditemukan/bukan JSON — D1 tidak bisa diverifikasi');
  } else if (!contract.directionApplied) {
    if (!partial) escalations.push('kontrak tanpa directionApplied — build ini tidak berasal dari deal D1 (taste-skill); jalankan scripts/direction.mjs + apply-direction.mjs dulu');
  }

  // --- Traceability: every design decision cites repo + rule.
  const decisions = readJsonIfExists(join(site, 'qa', 'design-decisions.json'));
  let tracedDecisions = 0;
  if (!decisions) {
    if (!partial) escalations.push('qa/design-decisions.json tidak ada — keputusan desain layar pertama tidak tertelusur ke repo+aturan');
  } else {
    const list = Array.isArray(decisions.decisions) ? decisions.decisions : [];
    tracedDecisions = list.length;
    const untraced = list.filter((d) => !d?.source?.repo || !d?.source?.rule);
    if (!partial) {
      if (!list.length) escalations.push('qa/design-decisions.json kosong — tidak ada keputusan desain yang dicatat');
      if (untraced.length) {
        escalations.push(`${untraced.length} keputusan desain tanpa sumber aturan (repo+rule): ${untraced.map((d) => d.decision ?? '?').slice(0, 3).join('; ')}`);
      }
    }
  }

  // --- The review stages (D3 → D6, in order, none skippable).
  // Ronde parsial (only) menjalankan HANYA stage yang disebut.
  const review = await runReview(site, round, { only });
  for (const r of review.results) {
    if (r.status === 'not_verified') {
      escalations.push(`tahap ${r.stage} NOT_VERIFIED (${r.detail}) — tahap tidak jalan, bukan lolos`);
    }
  }

  // --- Sign-offs that must be present.
  const hallmark = readJsonIfExists(join(site, 'qa', 'hallmark.json'));
  if (!partial) {
    if (!hallmark?.finish?.provided) {
      escalations.push('Finish F1–F26 belum dijawab (qa/finish-intake.json tidak ada) — judge D3 belum memberi verdict terstruktur');
    }
    if (!existsSync(join(site, 'qa', 'unslop-signoff.json'))) {
      escalations.push('qa/unslop-signoff.json tidak ada — U8 (template test + direction 5 baris) dan U9 (proses) belum ditandatangani');
    }
  }

  // --- Rendered + commercial QA (dilewati di ronde parsial — judge
  // penuh berikutnya yang memeriksanya; ronde parsial bukan bukti akhir).
  let siteQa = null;
  if (partial) {
    siteQa = { ran: false, skipped: 'local-first-partial' };
  } else if (!skipSite) {
    const r = runScript(QA_SITE, [site]);
    const qa = readJsonIfExists(join(site, 'qa', 'qa.json'));
    siteQa = { ran: r.ran, exitCode: r.status, summary: qa?.summary ?? null, stdout: r.stdout, stderr: r.stderr };
    if (!r.ran) escalations.push(`qa-site tidak jalan — ${r.stderr || r.stdout}`);
    else if (r.status !== 0) escalations.push(`qa-site verdict FAIL (exit ${r.status}) — ${qa?.summary ? `${qa.summary.critical} CRITICAL, ${qa.summary.major} MAJOR, ${qa.summary.minor} MINOR` : (r.stderr || r.stdout)}`);
    else if ((qa?.summary?.critical ?? 0) > 0) escalations.push(`qa-site: ${qa.summary.critical} CRITICAL`);
  }
  let commercial = null;
  if (partial) {
    commercial = { ran: false, skipped: 'local-first-partial' };
  } else if (!skipCommercial) {
    const r = runScript(QA_COMMERCIAL, [site]);
    const com = readJsonIfExists(join(site, 'qa', 'commercial.json'));
    commercial = { ran: r.ran, exitCode: r.status, passed: com?.passed ?? null, total: com?.total ?? null, fails: (com?.checks ?? []).filter((c) => c.ok === false).map((c) => c.name) };
    if (!r.ran) escalations.push(`qa-commercial tidak jalan — ${r.stderr || r.stdout}`);
    else if (r.status !== 0) escalations.push(`qa-commercial verdict FAIL (exit ${r.status}) — ${(commercial.fails ?? []).length ? commercial.fails.join('; ') : (r.stderr || r.stdout)}`);
    else if ((commercial.fails ?? []).length) escalations.push(`qa-commercial FAIL: ${commercial.fails.join('; ')}`);
  }

  const verdict = review.verdict === 'PASS' && escalations.length === 0 ? 'PASS' : 'FAIL';
  return {
    tool: 'orchestrate.mjs',
    site,
    round,
    verdict,
    partial: partial || undefined,
    only: partial ? only : undefined,
    browserPool: poolNote ?? undefined,
    review: { verdict: review.verdict, results: review.results },
    siteQa,
    commercial,
    traceability: {
      directionApplied: Boolean(contract?.directionApplied),
      directionDeal: contract?.directionApplied?.deal ?? null,
      designDecisions: tracedDecisions,
      finishIntakeProvided: Boolean(hallmark?.finish?.provided),
      unslopSignoffPresent: existsSync(join(site, 'qa', 'unslop-signoff.json')),
    },
    escalations,
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const roundIdx = argv.indexOf('--round');
  const round = roundIdx >= 0 ? Number(argv[roundIdx + 1] ?? 1) : 1;
  const skipSite = argv.includes('--skip-site');
  const skipCommercial = argv.includes('--skip-commercial');
  const onlyIdx = argv.indexOf('--only');
  const only = onlyIdx >= 0 ? (argv[onlyIdx + 1] ?? '').split(',').map((s) => s.trim()).filter(Boolean) : null;
  if (!siteDir) {
    console.error('Usage: node scripts/orchestrate.mjs <site-dir> [--round k] [--skip-site] [--skip-commercial] [--only a,b,c]');
    process.exit(2);
  }
  let result;
  try {
    result = await orchestrate(siteDir, { round, skipSite, skipCommercial, only });
  } catch (err) {
    console.error(err.message);
    process.exit(2);
  }
  const outPath = join(resolve(siteDir), 'qa', 'orchestration.json');
  mkdirSync(join(resolve(siteDir), 'qa'), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(result, null, 2)}\n`);
  console.log(`\nORCHESTRATE ${result.verdict} (round ${round})`);
  console.log(`  review: ${result.review.verdict} — ${result.review.results.map((r) => `${r.stage}:${r.status}`).join(' ')}`);
  if (result.siteQa) console.log(`  qa-site: exit ${result.siteQa.exitCode} — ${JSON.stringify(result.siteQa.summary)}`);
  if (result.commercial) console.log(`  qa-commercial: ${result.commercial.passed}/${result.commercial.total}`);
  console.log(`  traceability: direction=${result.traceability.directionApplied} decisions=${result.traceability.designDecisions} finish=${result.traceability.finishIntakeProvided} signoff=${result.traceability.unslopSignoffPresent}`);
  if (result.escalations.length) {
    console.log('  ESKALASI (ke operator — jangan dipilih diam-diam):');
    for (const e of result.escalations) console.log(`    - ${e}`);
  }
  console.log(`Report: ${outPath}`);
  process.exit(result.verdict === 'PASS' ? 0 : 1);
}
