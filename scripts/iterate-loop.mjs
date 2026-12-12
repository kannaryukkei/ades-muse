#!/usr/bin/env node
/**
 * iterate-loop.mjs — Fase 12: STEPWISE iteration loop with operator approval.
 *
 * Koreksi arah user 12 Des ~06:43: the loop NO LONGER runs N rounds
 * automatically. The old auto-runner (--rounds/--candidates, pick a
 * winner, repeat) is REMOVED — it is replaced by two explicit steps
 * with a human approval point between them:
 *
 *   1. ANALYZE (no execution):
 *        node scripts/iterate-loop.mjs <contract.json>
 *          --content <content.json> --step --out <workdir>
 *          [--report-dir <dir>] [--iteration <n>] [--label <name>]
 *      Renders the CURRENT contract, gates it, critiques it from the
 *      render, renders + gates + critiques one candidate per scaffold
 *      (monument / proof-first / narrative), proposes ONE iteration
 *      (best-scoring scaffold; tie → keep the current scaffold, i.e.
 *      smallest change), and writes:
 *        <report-dir>/iter-<n>-report.md   — short report: current
 *          condition + plan in the five explicit categories
 *          (DIHAPUS / DIPERTAHANKAN / DITAMBAH / DIEDIT / DIKURANGI)
 *          + references (filled by the agent from independent search)
 *        <report-dir>/iter-<n>-plan.json   — the same plan, machine
 *          readable, including the full proposed contract, with
 *          status "MENUNGGU ACC".
 *      Then it STOPS. Nothing is executed, no site is built, no file
 *      outside <workdir>/<report-dir> is touched.
 *
 *   2. EXECUTE (only with explicit approval):
 *        node scripts/iterate-loop.mjs --execute <plan.json> --acc
 *          --content <content.json> --out <dir>
 *      Without --acc it refuses (exit 1, nothing written). With --acc
 *      it builds the proposed contract from the plan, gates it
 *      (structural + repo validator — a failing gate aborts the run),
 *      critiques the result, and writes index.html +
 *      visual-contract.json + critique.json + EXECUTION_LOG.md to
 *      --out. The next iteration starts by running ANALYZE again on
 *      the new contract — there is no automatic chaining.
 *
 *   3. EXPLORE (bounded, no per-iteration ACC — for the
 *      experience-building / exploration phase, user direction
 *      12 Des 2026 ~07:04):
 *        node scripts/iterate-loop.mjs <contract.json>
 *          --content <content.json> --explore --max-iterations <n>
 *          --out <workdir> [--deploy-dir <dir>] [--label <name>]
 *      Runs iterations back-to-back WITHOUT stopping for ACC, each
 *      one deployed into --deploy-dir (default: the live example dir
 *      beside the base contract) so the operator can SEE the live
 *      site change. Hard limits (see exploreStop() in
 *      src/compiler/iterate.mjs): --max-iterations is REQUIRED
 *      (1–5); only scaffolds not yet tried are candidates; an
 *      iteration whose critique score REGRESSES is deployed once and
 *      then the run STOPS; a gate failure aborts the run. Every
 *      iteration still writes a short report in the five categories
 *      (DIHAPUS / DIPERTAHANKAN / DITAMBAH / DIEDIT / DIKURANGI).
 *      Returning to stepwise mode: run ANALYZE (--step) on the live
 *      contract — the next iteration stops at MENUNGGU ACC again.
 *
 * The reveal budget is recounted per build the same way Fase 11 did
 * it: a scratch build with revealCount 999 reports the emitted count,
 * which is then written into the contract before the real build.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContract } from '../src/compiler/validate-contract.mjs';
import { compileContract, scaffoldFor } from '../src/compiler/compile.mjs';
import { applyScaffold, categorizePlan, explorePick, exploreStop, reviseFromCritique, shapeFingerprint, SCAFFOLDS } from '../src/compiler/iterate.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VALIDATOR = join(ROOT, 'scripts', 'qa-creative-contract-v2.7.mjs');
const CRITIQUE = join(ROOT, 'scripts', 'critique-render.mjs');
const QA_SITE = join(ROOT, 'scripts', 'qa-site.mjs');
const QA_COMMERCIAL = join(ROOT, 'scripts', 'qa-commercial.mjs');
const ORCHESTRATE = join(ROOT, 'scripts', 'orchestrate.mjs');

const USAGE = `usage:
  analyze (no execution):
    node scripts/iterate-loop.mjs <contract.json> --content <content.json> --step --out <workdir> [--report-dir <dir>] [--iteration <n>] [--label <name>]
  execute (explicit approval only):
    node scripts/iterate-loop.mjs --execute <plan.json> --acc --content <content.json> --out <dir>
  explore (bounded, no per-iteration ACC — experience-building phase):
    node scripts/iterate-loop.mjs <contract.json> --content <content.json> --explore --max-iterations <n> --out <workdir> [--deploy-dir <dir>] [--label <name>]
  The auto multi-round mode (--rounds/--candidates) was removed by the
  12 Des 2026 direction correction: each iteration stops at a report and
  waits for operator ACC. The explore mode above is the bounded
  exception for the exploration phase (see docs/loop-iteration.md §2.2).`;

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--content') flags.content = argv[++i];
    else if (a === '--out') flags.out = argv[++i];
    else if (a === '--label') flags.label = argv[++i];
    else if (a === '--step') flags.step = true;
    else if (a === '--execute') flags.execute = argv[++i];
    else if (a === '--acc') flags.acc = true;
    else if (a === '--explore') flags.explore = true;
    else if (a === '--max-iterations') flags.maxIterations = Number(argv[++i]);
    else if (a === '--deploy-dir') flags.deployDir = argv[++i];
    else if (a === '--report-dir') flags.reportDir = argv[++i];
    else if (a === '--iteration') flags.iteration = Number(argv[++i]);
    else if (a === '--rounds' || a === '--candidates' || a === '--final-out') flags[a.slice(2)] = argv[++i];
    else if (!a.startsWith('--')) positional.push(a);
  }
  return { positional, flags };
}

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

/** Build a contract to HTML; recount the reveal budget first. */
function buildVariant(contract, content, outDir) {
  const scratch = clone(contract);
  scratch.motion = { ...(scratch.motion ?? {}), revealCount: 999 };
  const counted = compileContract(scratch, content, {
    resourcesDir: join(ROOT, 'data', 'resources'),
    patternsDir: join(ROOT, 'data', 'patterns'),
  });
  const final = clone(contract);
  final.motion = { ...(final.motion ?? {}), revealCount: counted.report.revealUsed };
  const built = compileContract(final, content, {
    resourcesDir: join(ROOT, 'data', 'resources'),
    patternsDir: join(ROOT, 'data', 'patterns'),
  });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'index.html'), built.html);
  writeFileSync(join(outDir, 'visual-contract.json'), `${JSON.stringify(final, null, 2)}\n`);
  return { contract: final, report: built.report };
}

function stageAssets(sourceDir, outDir) {
  for (const sub of ['vendor', 'assets']) {
    const src = join(sourceDir, sub);
    if (existsSync(src)) cpSync(src, join(outDir, sub), { recursive: true });
  }
}

function gateVariant(contractPath) {
  const contract = JSON.parse(readFileSync(contractPath, 'utf8'));
  const structural = validateContract(contract, {
    contractDir: dirname(contractPath),
    patternsDir: join(ROOT, 'data', 'patterns'),
    resourcesDir: join(ROOT, 'data', 'resources'),
  });
  if (!structural.ok) {
    return { ok: false, reason: `structural ${structural.total - structural.failures.length}/${structural.total}: ${structural.failures.map((f) => `${f.check} — ${f.detail}`).join('; ')}` };
  }
  const res = spawnSync(process.execPath, [VALIDATOR, contractPath], { encoding: 'utf8' });
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  const m = /(\d+)\/(\d+) checks passed/.exec(out);
  if (res.status !== 0) {
    const fails = out.split('\n').filter((l) => l.startsWith('FAIL ')).slice(0, 5);
    return { ok: false, reason: `repo validator ${m ? m[1] + '/' + m[2] : `exit ${res.status}`}: ${fails.join('; ')}` };
  }
  return { ok: true, reason: `structural ${structural.total}/${structural.total} + validator ${m ? m[1] + '/' + m[2] : 'PASS'}` };
}

function runCritique(siteDir, label) {
  const outPath = join(siteDir, 'critique.json');
  const res = spawnSync(process.execPath, [CRITIQUE, siteDir, '--out', outPath, '--shots-dir', join(siteDir, 'critique-shots'), '--label', label], { encoding: 'utf8' });
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  if (res.status !== 0 || !existsSync(outPath)) {
    return { ok: false, reason: `critique-render failed: ${out.split('\n').slice(0, 3).join(' ')}` };
  }
  return { ok: true, critique: JSON.parse(readFileSync(outPath, 'utf8')), log: out.trim() };
}

/** Build + gate + critique one contract; returns the evidence record. */
function evaluate(contract, content, sourceDir, workDir, label) {
  const dir = join(workDir, label);
  stageAssets(sourceDir, dir);
  let built;
  try {
    built = buildVariant(contract, content, dir);
  } catch (err) {
    return { label, scaffold: scaffoldFor(contract), shape: shapeFingerprint(contract), gate: { ok: false, reason: `compiler threw: ${err.message}` }, score: Infinity };
  }
  const gate = gateVariant(join(dir, 'visual-contract.json'));
  if (!gate.ok) return { label, scaffold: scaffoldFor(contract), shape: shapeFingerprint(contract), gate, warnings: built.report.warnings, score: Infinity };
  const crit = runCritique(dir, label);
  if (!crit.ok) {
    return { label, scaffold: scaffoldFor(contract), shape: shapeFingerprint(contract), gate, warnings: built.report.warnings, score: Infinity, critiqueError: crit.reason };
  }
  return {
    label, scaffold: scaffoldFor(contract), shape: shapeFingerprint(contract),
    gate, warnings: built.report.warnings,
    score: crit.critique.score, findings: crit.critique.findings,
    measurements: {
      hero1440Height: crit.critique.viewports?.['1440']?.hero?.height ?? null,
      hero390Cta: crit.critique.viewports?.['390']?.hero
        ? { top: crit.critique.viewports['390'].hero.ctaTop, bottom: crit.critique.viewports['390'].hero.ctaBottom }
        : null,
      pageHeight1440: crit.critique.viewports?.['1440']?.pageHeight ?? null,
    },
  };
}

function mdList(items, emptyNote = '(tidak ada)') {
  if (!items || items.length === 0) return `- ${emptyNote}`;
  return items.map((i) => `- ${i}`).join('\n');
}

function findingsMd(findings) {
  if (!findings || findings.length === 0) return '(tidak ada temuan — render terukur bersih pada semua aturan)';
  return findings.map((f) => `- **[${f.severity}] ${f.code}** — ${f.area}: ${f.detail}`).join('\n');
}

function analyze(contractPath, content, opts) {
  const { outDir, reportDir, iteration, label } = opts;
  const baseContract = JSON.parse(readFileSync(contractPath, 'utf8'));
  const sourceDir = dirname(resolve(contractPath));
  mkdirSync(outDir, { recursive: true });
  mkdirSync(reportDir, { recursive: true });

  console.log(`iterate analyze [${label}] iter-${iteration}: kondisi saat ini dari ${contractPath}`);
  console.log(`bentuk saat ini: ${shapeFingerprint(baseContract)}`);

  const base = evaluate(baseContract, content, sourceDir, outDir, 'base');
  console.log(`  base (${base.scaffold}): gate ${base.gate.ok ? `PASS (${base.gate.reason})` : `REJECTED — ${base.gate.reason}`} — skor kritik ${base.score}`);

  const candidates = [];
  for (const scaffold of SCAFFOLDS) {
    const variant = applyScaffold(baseContract, scaffold);
    const ev = evaluate(variant, content, sourceDir, outDir, `candidate-${scaffold}`);
    candidates.push(ev);
    console.log(`  kandidat ${scaffold}: gate ${ev.gate.ok ? `PASS (${ev.gate.reason})` : `REJECTED — ${ev.gate.reason}`} — skor kritik ${ev.score}`);
  }

  // Propose ONE iteration: lowest critique score among gate-passing
  // candidates; on a tie keep the CURRENT scaffold (smallest change).
  // The proposal is NOT applied here — it waits for operator ACC.
  const passing = candidates.filter((c) => c.gate.ok && Number.isFinite(c.score));
  let proposed = null;
  let revision = { applied: [], skipped: [] };
  if (passing.length > 0) {
    passing.sort((a, b) => (a.score - b.score) || (a.scaffold === base.scaffold ? -1 : b.scaffold === base.scaffold ? 1 : 0));
    const best = passing[0];
    const bestContract = applyScaffold(baseContract, best.scaffold);
    revision = reviseFromCritique(bestContract, { findings: best.findings ?? [] });
    proposed = revision.contract;
    // A revision that breaks the gate is not proposed: fall back to the
    // unrevised candidate and record why.
    const check = validateContract(proposed, {
      contractDir: sourceDir, patternsDir: join(ROOT, 'data', 'patterns'), resourcesDir: join(ROOT, 'data', 'resources'),
    });
    if (!check.ok) {
      console.log(`  revisi dari kritik gagal validasi struktural (${check.failures.map((f) => f.check).join('; ')}) — proposal memakai kandidat tanpa revisi`);
      revision.skipped.push(`revisi dari kritik: gagal validasi struktural (${check.failures.map((f) => f.check).join('; ')}) — tidak diterapkan`);
      proposed = bestContract;
      revision.applied = [];
    }
  }
  const plan = proposed ? categorizePlan(baseContract, proposed, revision) : null;

  const planJson = {
    iteration, label, status: 'MENUNGGU ACC',
    createdAt: new Date().toISOString(),
    base: { contract: resolve(contractPath), scaffold: base.scaffold, shape: base.shape, gate: base.gate, score: base.score, findings: base.findings ?? [] },
    candidates: candidates.map((c) => ({ scaffold: c.scaffold, shape: c.shape, gate: c.gate, score: c.score, findings: c.findings ?? [] })),
    proposed: proposed ? { scaffold: scaffoldFor(proposed), shape: shapeFingerprint(proposed), contract: proposed } : null,
    revision: { applied: revision.applied, skipped: revision.skipped },
    plan: plan ? { dihapus: plan.dihapus, dipertahankan: plan.dipertahankan, ditambah: plan.ditambah, diedit: plan.diedit, dikurangi: plan.dikurangi, ditunda: plan.ditunda } : null,
    references: [],
  };
  const reportPath = join(reportDir, `iter-${iteration}-report.md`);
  const planPath = join(reportDir, `iter-${iteration}-plan.json`);
  writeFileSync(planPath, `${JSON.stringify(planJson, null, 2)}\n`);

  const report = `# Laporan Singkat Iterasi ${iteration} — ${label}

**Status: MENUNGGU ACC.** Laporan ini BUKAN eksekusi. Tidak ada yang
di-build, diubah, atau di-push dari laporan ini. Iterasi ${iteration}
hanya jalan bila operator memberi ACC eksplisit:
\`ades iterate --execute ${planPath} --acc --content <content.json> --out <dir>\`

## 1. Kondisi web saat ini (dari render, bukan dari kontrak)

Bentuk saat ini: \`${base.shape}\`
Gate: ${base.gate.ok ? `PASS (${base.gate.reason})` : `REJECTED — ${base.gate.reason}`}
Skor kritik render: **${base.score}** (10/kritikal + 3/major + 1/minor; 0 = bersih pada semua aturan terukur)
Ukuran terukur: hero @1440 ${base.measurements?.hero1440Height ?? '?'}px; CTA hero @390 ${base.measurements?.hero390Cta ? `top ${base.measurements.hero390Cta.top} / bottom ${base.measurements.hero390Cta.bottom} (fold 844)` : '?'}; tinggi halaman @1440 ${base.measurements?.pageHeight1440 ?? '?'}px.

Temuan kritik (berbasis ukuran render yang terukur — BUKAN penilaian rasa; lihat \`docs/loop-iteration.md\` §4 untuk batasannya):

${findingsMd(base.findings)}

## 2. Kandidat bentuk (masing-masing di-build, di-gate, dan di-render)

${candidates.map((c) => `- **${c.scaffold}**: gate ${c.gate.ok ? 'PASS' : `REJECTED — ${c.gate.reason}`} — skor kritik ${c.score}${c.score === Math.min(...passing.map((p) => p.score)) && c.gate.ok ? ' ← skor terendah' : ''}`).join('\n')}

## 3. Rencana iterasi ${iteration} (diusulkan, BELUM diterapkan)

${proposed ? `Bentuk yang diusulkan: **${scaffoldFor(proposed)}** — \`${shapeFingerprint(proposed)}\`` : 'Tidak ada proposal: tidak satu pun kandidat lolos gate.'}

### DIHAPUS
${mdList(plan?.dihapus)}

### DIPERTAHANKAN
${mdList(plan?.dipertahankan)}

### DITAMBAH
${mdList(plan?.ditambah)}

### DIEDIT
${mdList(plan?.diedit)}

### DIKURANGI
${mdList(plan?.dikurangi)}

### DITUNDA (butuh manusia, bukan loop)
${mdList(plan?.ditunda, '(tidak ada — semua revisi bisa diterapkan loop)')}

## 4. Referensi (dicari mandiri untuk kebutuhan iterasi ini)

_Belum diisi oleh perintah ini — agen yang menjalankan analisis wajib
mengisi bagian ini dari pencarian mandiri SEBELUM meminta ACC. Tiap
referensi harus punya tujuan spesifik; referensi tanpa tujuan jangan
dipakai. Format per referensi: apa, dari mana, untuk tujuan apa, dan
apa yang diambil darinya._

## 5. Titik persetujuan

- **ACC:** \`ades iterate --execute ${planPath} --acc --content <content.json> --out <dir>\`
- **Tolak / ubah:** jangan jalankan perintah di atas; tulis revisi
  rencana di laporan ini dan jalankan analisis ulang.
- Tanpa \`--acc\`, eksekusi MENOLAK jalan (exit 1, tidak ada file yang ditulis).
- Setelah eksekusi, jalankan analisis lagi pada kontrak baru untuk
  laporan iterasi ${iteration + 1} — tidak ada perangkaian otomatis.
`;
  writeFileSync(reportPath, report);
  console.log(`\niterate analyze [${label}]: laporan iterasi ${iteration} ditulis ke ${reportPath}`);
  console.log(`rencana (plan JSON): ${planPath}`);
  console.log('STATUS: MENUNGGU ACC — tidak ada eksekusi yang jalan.');
  return { reportPath, planPath };
}

function execute(planPath, content, outDir) {
  const plan = JSON.parse(readFileSync(planPath, 'utf8'));
  if (plan.status !== 'MENUNGGU ACC') {
    console.error(`iterate execute: plan ${planPath} berstatus "${plan.status}" (bukan "MENUNGGU ACC") — tidak dieksekusi.`);
    process.exit(1);
  }
  if (!plan.proposed?.contract) {
    console.error(`iterate execute: plan ${planPath} tidak berisi kontrak yang diusulkan — tidak ada yang bisa dieksekusi.`);
    process.exit(1);
  }
  mkdirSync(outDir, { recursive: true });
  const log = [];
  const say = (s) => { log.push(s); console.log(s); };
  say(`iterate execute: ACC diterima untuk iterasi ${plan.iteration} (${plan.label}) — plan ${planPath}`);
  say(`proposal: ${plan.proposed.shape}`);
  // The structural gate checks imagery + motion files on disk relative
  // to the contract dir — stage them beside the build, exactly as
  // analyze does for each candidate (assets are never invented, only
  // copied from beside the base contract).
  stageAssets(dirname(resolve(plan.base.contract)), outDir);
  let built;
  try {
    built = buildVariant(plan.proposed.contract, content, outDir);
  } catch (err) {
    say(`BUILD FAILED: ${err.message}`);
    writeFileSync(join(outDir, 'EXECUTION_LOG.md'), `# Log eksekusi iterasi ${plan.iteration}\n\n${log.join('\n')}\n`);
    process.exit(1);
  }
  say(`build: reveal ${built.report.revealUsed}/${built.report.revealDeclared} — warnings: ${built.report.warnings.length}`);
  for (const w of built.report.warnings) say(`  WARN  ${w}`);
  const gate = gateVariant(join(outDir, 'visual-contract.json'));
  say(`gate: ${gate.ok ? `PASS (${gate.reason})` : `REJECTED — ${gate.reason}`}`);
  if (!gate.ok) {
    say('eksekusi DIBATALKAN: proposal gagal gate — tidak ada yang di-QA, tidak ada yang di-push.');
    writeFileSync(join(outDir, 'EXECUTION_LOG.md'), `# Log eksekusi iterasi ${plan.iteration}\n\n${log.join('\n')}\n`);
    process.exit(1);
  }
  const crit = runCritique(outDir, `iter-${plan.iteration}-executed`);
  if (!crit.ok) {
    say(`critique FAILED: ${crit.reason}`);
    writeFileSync(join(outDir, 'EXECUTION_LOG.md'), `# Log eksekusi iterasi ${plan.iteration}\n\n${log.join('\n')}\n`);
    process.exit(1);
  }
  say(`kritik hasil eksekusi: skor ${crit.critique.score}, ${crit.critique.findings.length} temuan`);
  for (const f of crit.critique.findings) say(`  [${f.severity}] ${f.code} — ${f.area}: ${f.detail}`);
  say(`\neksekusi selesai. File di ${outDir} (index.html + visual-contract.json + critique.json).`);
  say(`Langkah berikut: jalankan analisis lagi pada kontrak baru untuk laporan iterasi ${plan.iteration + 1}.`);
  writeFileSync(join(outDir, 'EXECUTION_LOG.md'), `# Log eksekusi iterasi ${plan.iteration}\n\nACC: ${new Date().toISOString()} (flag --acc eksplisit, plan ${planPath})\n\n${log.join('\n')}\n`);
}

/** Rendered QA for one explore iteration (same scripts as a release
 *  build). A QA run that finds only the known sandbox artifacts
 *  (blocked Google Fonts, lazy below-fold images) still exits 0, so
 *  the counts are read from the JSON it writes, never from the exit
 *  code. Returns nulls when a QA script did not produce its JSON. */
function runQa(siteDir) {
  const out = { site: null, commercial: null, orchestrate: null };
  spawnSync(process.execPath, [QA_SITE, siteDir], { encoding: 'utf8' });
  spawnSync(process.execPath, [QA_COMMERCIAL, siteDir], { encoding: 'utf8' });
  try {
    const qa = JSON.parse(readFileSync(join(siteDir, 'qa', 'qa.json'), 'utf8'));
    out.site = qa.summary ?? { critical: null, major: null, minor: null };
  } catch { /* no qa.json — recorded as null, not faked */ }
  try {
    const com = JSON.parse(readFileSync(join(siteDir, 'qa', 'commercial.json'), 'utf8'));
    const fails = (com.checks ?? []).filter((c) => c.ok === false).map((c) => c.name);
    out.commercial = { passed: com.passed, total: com.total, fails };
  } catch { /* no commercial.json — recorded as null, not faked */ }
  // Fase 18: tiap iterasi juga menjalankan orkestrator WAJIB (semua
  // tahap D1–D6 + traceability + eskalasi). Orkestrator menjalankan
  // ulang qa-site/qa-commercial di dalamnya; hasilnya dicatat di
  // qa/orchestration.json dan diringkas di sini — tidak ada tahap yang
  // bisa dilewati dengan hanya menjalankan qa-site + qa-commercial.
  spawnSync(process.execPath, [ORCHESTRATE, siteDir, '--round', '1'], { encoding: 'utf8' });
  try {
    const orch = JSON.parse(readFileSync(join(siteDir, 'qa', 'orchestration.json'), 'utf8'));
    out.orchestrate = { verdict: orch.verdict, review: orch.review?.verdict ?? null, escalations: orch.escalations ?? [] };
  } catch { /* no orchestration.json — recorded as null, not faked */ }
  return out;
}

/** Copy one iteration's live files into the deploy dir (the live
 *  example dir). Screenshots/PNGs are NOT copied — precedent: QA
 *  PNGs are never pushed. The push itself is the agent's step
 *  (connector approval); this only stages the files. */
function deployFiles(iterDir, deployDir) {
  mkdirSync(join(deployDir, 'qa'), { recursive: true });
  copyFileSync(join(iterDir, 'index.html'), join(deployDir, 'index.html'));
  copyFileSync(join(iterDir, 'visual-contract.json'), join(deployDir, 'visual-contract.json'));
  if (existsSync(join(iterDir, 'qa', 'qa.json'))) copyFileSync(join(iterDir, 'qa', 'qa.json'), join(deployDir, 'qa', 'qa.json'));
  if (existsSync(join(iterDir, 'qa', 'commercial.json'))) copyFileSync(join(iterDir, 'qa', 'commercial.json'), join(deployDir, 'qa', 'commercial.json'));
}

/** Stamp the contract with a factual explore record. Only
 *  operatorApproval is touched: it names the run, the iteration, and
 *  the scaffold switch — nothing about taste or value is claimed.
 *  Other narrative fields (majorDecisions, signatureElement) still
 *  describe the earlier scaffold; the iteration report flags that
 *  lag explicitly instead of rewriting history. */
function stampExplore(contract, { iteration, label, max, fromScaffold, toScaffold }) {
  const c = clone(contract);
  c.operatorApproval = {
    ...(c.operatorApproval ?? {}),
    by: `Muse (operator) — explore ${label} iter-${iteration}: scaffold ${fromScaffold} → ${toScaffold}, tanpa ACC per iterasi (mode eksplorasi, batas maks ${max} iterasi)`,
    version: `2.7 (${label} iter-${iteration}: scaffold ${toScaffold} — bentuk dieksplorasi live; keputusan akhir tetap butuh verdict operator)`,
  };
  return c;
}

/**
 * EXPLORE — bounded auto-iteration for the experience-building phase.
 * No per-iteration ACC by design; the bounds are the safety:
 * --max-iterations is REQUIRED (1–5), only untried scaffolds are
 * candidates, a regressing iteration is deployed once and then the
 * run stops, and a gate failure aborts the run. Each iteration is
 * built + gated + critiqued + QA'd and DEPLOYED into deployDir, with
 * a short report in the five categories. The run ends by returning
 * to stepwise mode: the next iteration is an ANALYZE (--step) on the
 * live contract, which stops at MENUNGGU ACC again.
 */
function explore(contractPath, content, opts) {
  const { outDir, reportDir, deployDir, maxIterations, label } = opts;
  const baseContract = JSON.parse(readFileSync(contractPath, 'utf8'));
  const sourceDir = dirname(resolve(contractPath));
  mkdirSync(outDir, { recursive: true });
  mkdirSync(reportDir, { recursive: true });
  mkdirSync(deployDir, { recursive: true });

  const log = [];
  const say = (s) => { log.push(s); console.log(s); };
  say(`iterate explore [${label}]: maks ${maxIterations} iterasi, tanpa ACC per iterasi — deploy ke ${deployDir}`);
  say(`bentuk awal: ${shapeFingerprint(baseContract)}`);

  let current = baseContract;
  const tried = [scaffoldFor(baseContract)];
  let done = 0;
  let regressionDeployed = false;
  let stopReason = null;

  while (true) {
    const stop = exploreStop({ done, max: maxIterations, triedCount: tried.length, regressionDeployed, noCandidate: false });
    if (stop.stop) { stopReason = stop.reason; break; }
    const i = done + 1;
    const base = evaluate(current, content, sourceDir, outDir, `explore-${i}-base`);
    say(`\n--- explore iter-${i} (dari ${scaffoldFor(current)}, skor base ${base.score}) ---`);
    if (!base.gate.ok) {
      say(`explore BERHENTI: base iter-${i} gagal gate — ${base.gate.reason}`);
      stopReason = `base iter-${i} gagal gate (${base.gate.reason})`;
      break;
    }
    const candidates = [];
    for (const scaffold of SCAFFOLDS) {
      if (tried.includes(scaffold)) continue;
      const ev = evaluate(applyScaffold(current, scaffold), content, sourceDir, outDir, `explore-${i}-candidate-${scaffold}`);
      candidates.push(ev);
      say(`  kandidat ${scaffold}: gate ${ev.gate.ok ? `PASS (${ev.gate.reason})` : `REJECTED — ${ev.gate.reason}`} — skor kritik ${ev.score}`);
    }
    const pick = explorePick(scaffoldFor(current), candidates);
    if (!pick) {
      stopReason = exploreStop({ done, max: maxIterations, triedCount: tried.length, regressionDeployed, noCandidate: true }).reason;
      say(`explore BERHENTI: ${stopReason}`);
      break;
    }
    let proposed = applyScaffold(current, pick.scaffold);
    const revision = reviseFromCritique(proposed, { findings: pick.findings ?? [] });
    proposed = revision.contract;
    const check = validateContract(proposed, {
      contractDir: sourceDir, patternsDir: join(ROOT, 'data', 'patterns'), resourcesDir: join(ROOT, 'data', 'resources'),
    });
    if (!check.ok) {
      say(`  revisi dari kritik gagal validasi struktural (${check.failures.map((f) => f.check).join('; ')}) — iterasi memakai kandidat tanpa revisi`);
      revision.skipped.push(`revisi dari kritik: gagal validasi struktural (${check.failures.map((f) => f.check).join('; ')}) — tidak diterapkan`);
      proposed = applyScaffold(current, pick.scaffold);
      revision.applied = [];
    }
    proposed = stampExplore(proposed, { iteration: i, label, max: maxIterations, fromScaffold: scaffoldFor(current), toScaffold: pick.scaffold });
    const plan = categorizePlan(current, proposed, revision);

    const dir = join(outDir, `iter-${i}`);
    stageAssets(sourceDir, dir);
    let built;
    try {
      built = buildVariant(proposed, content, dir);
    } catch (err) {
      say(`explore BERHENTI: build iter-${i} gagal — ${err.message}`);
      stopReason = `build iter-${i} gagal (${err.message})`;
      break;
    }
    const gate = gateVariant(join(dir, 'visual-contract.json'));
    say(`  build iter-${i}: reveal ${built.report.revealUsed}/${built.report.revealDeclared} — gate ${gate.ok ? `PASS (${gate.reason})` : `REJECTED — ${gate.reason}`}`);
    if (!gate.ok) {
      say('explore BERHENTI: proposal gagal gate — iterasi ini TIDAK di-deploy, tidak ada yang di-push.');
      stopReason = `proposal iter-${i} gagal gate (${gate.reason})`;
      break;
    }
    const crit = runCritique(dir, `explore-${i}`);
    if (!crit.ok) {
      say(`explore BERHENTI: critique iter-${i} gagal — ${crit.reason}`);
      stopReason = `critique iter-${i} gagal (${crit.reason})`;
      break;
    }
    // Regression is judged on the FINAL built critique score, not the
    // pre-revision candidate score: reviseFromCritique may fix the
    // finding that made the candidate score badly (e.g. narrative's
    // proof-late is fixed by moving proof to position 2), and the
    // deployed page is the revised one.
    const isRegression = crit.critique.score > base.score;
    say(`  kritik iter-${i}: skor ${crit.critique.score}${isRegression ? ` — REGRESI vs base ${base.score}` : ''}`);
    for (const f of crit.critique.findings) say(`    [${f.severity}] ${f.code} — ${f.area}: ${f.detail}`);
    const qa = runQa(dir);
    say(`  QA iter-${i}: qa-site ${qa.site ? `${qa.site.critical ?? '?'} CRITICAL / ${qa.site.major ?? '?'} MAJOR / ${qa.site.minor ?? '?'} MINOR` : 'tidak jalan'} — qa-commercial ${qa.commercial ? `${qa.commercial.passed}/${qa.commercial.total}` : 'tidak jalan'} — orchestrate ${qa.orchestrate ? qa.orchestrate.verdict : 'tidak jalan'}`);
    if (qa.commercial?.fails?.length) for (const f of qa.commercial.fails) say(`    FAIL commercial: ${f}`);

    deployFiles(dir, deployDir);
    say(`  DEPLOYED iter-${i} → ${deployDir} (index.html + visual-contract.json + qa/*.json). Push ke main agar LIVE di Pages.`);

    const planJson = {
      iteration: i, label, status: 'EXPLORE — DIEKSEKUSI',
      createdAt: new Date().toISOString(),
      mode: 'explore', maxIterations,
      base: { scaffold: scaffoldFor(current), shape: shapeFingerprint(current), gate: base.gate, score: base.score, findings: base.findings ?? [] },
      picked: { scaffold: pick.scaffold, shape: shapeFingerprint(proposed), gate, score: crit.critique.score, findings: crit.critique.findings ?? [], regression: isRegression },
      candidates: candidates.map((c) => ({ scaffold: c.scaffold, gate: c.gate, score: c.score, findings: c.findings ?? [] })),
      revision: { applied: revision.applied, skipped: revision.skipped },
      plan: { dihapus: plan.dihapus, dipertahankan: plan.dipertahankan, ditambah: plan.ditambah, diedit: plan.diedit, dikurangi: plan.dikurangi, ditunda: plan.ditunda },
      qa,
      deployedTo: deployDir,
    };
    const reportPath = join(reportDir, `explore-${i}-report.md`);
    const planPath = join(reportDir, `explore-${i}-plan.json`);
    writeFileSync(planPath, `${JSON.stringify(planJson, null, 2)}\n`);
    const report = `# Laporan Singkat Explore Iterasi ${i} — ${label}

**Status: EXPLORE — DIEKSEKUSI (tanpa ACC per iterasi, dalam run explore
berbatas maks ${maxIterations} iterasi).** File live di-deploy ke
\`${deployDir}\` — push ke main agar terlihat di Pages.

## Bentuk

Dari \`${shapeFingerprint(current)}\` (skor kritik ${base.score})
ke \`${shapeFingerprint(proposed)}\` (skor kritik ${crit.critique.score})${isRegression ? ' — **REGRESI: skor naik vs base; run berhenti setelah iterasi ini.**' : ''}

Gate: PASS (${gate.reason})
QA: qa-site ${qa.site ? `${qa.site.critical ?? '?'} CRITICAL / ${qa.site.major ?? '?'} MAJOR / ${qa.site.minor ?? '?'} MINOR` : 'tidak jalan'} — qa-commercial ${qa.commercial ? `${qa.commercial.passed}/${qa.commercial.total}` : 'tidak jalan'}${qa.commercial?.fails?.length ? ` (fail: ${qa.commercial.fails.join('; ')})` : ''} — orchestrate ${qa.orchestrate ? qa.orchestrate.verdict : 'tidak jalan'}${qa.orchestrate?.escalations?.length ? ` (eskalasi: ${qa.orchestrate.escalations.join('; ')})` : ''}
Ukuran terukur: hero @1440 ${crit.critique.viewports?.['1440']?.hero?.height ?? '?'}px; CTA hero @390 ${crit.critique.viewports?.['390']?.hero ? `top ${crit.critique.viewports['390'].hero.ctaTop} / bottom ${crit.critique.viewports['390'].hero.ctaBottom} (fold 844)` : '?'}; tinggi halaman @1440 ${crit.critique.viewports?.['1440']?.pageHeight ?? '?'}px.

Temuan kritik hasil eksekusi:
${findingsMd(crit.critique.findings)}

## Rencana yang diterapkan

### DIHAPUS
${mdList(plan.dihapus)}

### DIPERTAHANKAN
${mdList(plan.dipertahankan)}

### DITAMBAH
${mdList(plan.ditambah)}

### DIEDIT
${mdList(plan.diedit)}

### DIKURANGI
${mdList(plan.dikurangi)}

### DITUNDA (butuh manusia, bukan loop)
${mdList(plan.ditunda, '(tidak ada — semua revisi bisa diterapkan loop)')}

## Catatan jujur

- Kritik loop mengukur geometri render, bukan rasa — verdict akhir
  tetap mata operator (lihat \`docs/loop-iteration.md\` §4).
- Field narasi kontrak (\`majorDecisions\`, \`signatureElement\`)
  masih mendeskripsikan scaffold sebelumnya; hanya
  \`operatorApproval\` yang dicap otomatis per iterasi explore.
  Bila bentuk ini dipertahankan, tulis ulang narasi itu oleh manusia.
- Kembali ke mode bertahap: \`ades iterate <kontrak-live> --content
  <content.json> --step --out <dir>\` — iterasi berikutnya berhenti
  di MENUNGGU ACC.
`;
    writeFileSync(reportPath, report);
    say(`  laporan: ${reportPath}`);

    current = built.contract;
    tried.push(pick.scaffold);
    done += 1;
    if (isRegression) regressionDeployed = true;
  }

  say(`\nexplore [${label}] selesai: ${done} iterasi di-deploy. Alasan berhenti: ${stopReason ?? '—'}`);
  say('Kembali ke mode bertahap: jalankan ANALYZE (--step) pada kontrak live — iterasi berikutnya berhenti di MENUNGGU ACC.');
  writeFileSync(join(outDir, 'EXPLORE_LOG.md'), `# Log explore ${label}\n\nMaks iterasi: ${maxIterations}. Iterasi di-deploy: ${done}.\nAlasan berhenti: ${stopReason ?? '—'}\nDeploy dir: ${deployDir}\n\n${log.join('\n')}\n`);
}

function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  if (flags.rounds !== undefined || flags.candidates !== undefined || flags.finalOut !== undefined) {
    console.error('iterate: mode sekali-jalan N ronde (--rounds/--candidates) DIHAPUS oleh koreksi arah 12 Des 2026.');
    console.error('Gunakan mode bertahap: analyze dengan --step, lalu execute dengan --acc. Lihat docs/loop-iteration.md.');
    console.error(USAGE);
    process.exit(1);
  }
  if (flags.execute) {
    if (!flags.acc) {
      console.error('iterate execute: TANPA --acc, loop TIDAK jalan. Beri persetujuan eksplisit: --execute <plan.json> --acc');
      process.exit(1);
    }
    if (!flags.content || !flags.out) { console.error(USAGE); process.exit(1); }
    const content = JSON.parse(readFileSync(flags.content, 'utf8'));
    execute(resolve(flags.execute), content, resolve(flags.out));
    return;
  }
  if (flags.explore) {
    if (flags.step) {
      console.error('iterate: --explore tidak bisa digabung dengan --step. Pilih satu: explore (tanpa ACC, berbatas) atau step (berhenti di ACC).');
      process.exit(1);
    }
    // Fail closed: tanpa batas maks yang eksplisit, mode explore
    // MENOLAK jalan — iterasi tanpa ACC tidak boleh tak berbatas.
    if (!Number.isInteger(flags.maxIterations) || flags.maxIterations < 1 || flags.maxIterations > 5) {
      console.error('iterate explore: --max-iterations <1–5> WAJIB diisi. Tanpa batas maks, mode explore menolak jalan.');
      process.exit(1);
    }
    const contractPath = positional[0];
    if (!contractPath || !flags.content || !flags.out) { console.error(USAGE); process.exit(1); }
    const content = JSON.parse(readFileSync(flags.content, 'utf8'));
    explore(resolve(contractPath), content, {
      outDir: resolve(flags.out),
      reportDir: flags.reportDir ? resolve(flags.reportDir) : join(resolve(flags.out), 'iterations'),
      deployDir: flags.deployDir ? resolve(flags.deployDir) : dirname(resolve(contractPath)),
      maxIterations: flags.maxIterations,
      label: flags.label ?? 'explore',
    });
    return;
  }
  if (flags.step) {
    const contractPath = positional[0];
    const iteration = Number.isInteger(flags.iteration) && flags.iteration >= 1 ? flags.iteration : 1;
    if (!contractPath || !flags.content || !flags.out) { console.error(USAGE); process.exit(1); }
    const content = JSON.parse(readFileSync(flags.content, 'utf8'));
    analyze(resolve(contractPath), content, {
      outDir: resolve(flags.out),
      reportDir: flags.reportDir ? resolve(flags.reportDir) : join(resolve(flags.out), 'iterations'),
      iteration,
      label: flags.label ?? `iter-${iteration}`,
    });
    return;
  }
  console.error(USAGE);
  process.exit(1);
}

main();
