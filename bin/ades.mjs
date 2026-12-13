#!/usr/bin/env node
/**
 * ades — ADES compiler CLI (Node stdlib only, zero dependencies).
 *
 *   ades build <contract.json> [--content <content.json>] -o <dir> [--validate] [--assets-manifest <json>]
 *   ades validate <contract.json> [--assets-manifest <json>]
 *   ades brief <brief.json> -o <dir>
 *   ades iterate <contract.json> --content <content.json> --step --out <dir> [--report-dir <dir>] [--iteration <n>] [--label <name>]
 *     (Fase 12 bertahap, koreksi arah 12 Des 2026: ANALYZE saja — render +
 *     kritik + laporan iterasi + rencana; BERHENTI di titik ACC, tanpa
 *     eksekusi. Lihat docs/loop-iteration.md.)
 *   ades iterate --execute <plan.json> --acc --content <content.json> --out <dir>
 *     (Eksekusi rencana yang sudah di-ACC. Tanpa --acc, MENOLAK jalan.)
 *
 * --validate means: the contract must pass BOTH the structural check
 * (src/compiler/validate-contract.mjs) AND the repo validator
 * (scripts/qa-creative-contract-v2.7.mjs, when found by walking up from the
 * contract) — otherwise nothing is generated (exit 1). A contract that fails
 * validation is never silently built. (Fase 3C resolved the old
 * `promisesAttested` failure by declaring the H1 a mood line explicitly:
 * `hero.copy.kind: "mood"` + `moodNote`; Fase 4A removed the extra
 * `colorRoles.signalElements` key, so the Roda Pagi contract now passes
 * --validate when vendor/ + photos are staged in the output dir — see
 * docs/compiler.md. `ades build` does not copy those files itself.)
 * Fase 6A: a contract may declare `resources: [{resource, use}]` from
 * data/resources/ (see docs/resource-registry.md). The structural check
 * resolves each slug against the registry (found by walking up from the
 * contract, like data/patterns/) and fails on unknown or license-unverified
 * (status != verified) resources; the compiler credits verified resources
 * in the footer and never credits an unverified one.
 * Fase 7A: the compiler also collects what the contract's patterns and
 * motion settings REQUIRE (each pattern's `requiresResources` + the
 * motion-implied libs) and auto-vendors their runtime files: `ades build`
 * copies the registry vendor files into <output>/vendor/ before
 * --validate runs, so the repo validator finds motion.files beside the
 * generated contract. A required resource that is unknown or unverified
 * fails the build outright (the compiler throws; nothing is written).
 * Without --validate, `build` still generates, but prints every structural
 * warning and placeholder so the scaffold is never mistaken for a verified site.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileContract } from '../src/compiler/compile.mjs';
import { validateContract } from '../src/compiler/validate-contract.mjs';
import { briefToContract } from '../src/compiler/brief-to-contract.mjs';

const COMPILER_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT_HINT = resolve(COMPILER_DIR, '..');

function usage() {
  return `ades — ADES compiler (Visual Contract v2.7 -> scaffold HTML)

Usage:
  ades build <contract.json> [--content <content.json>] -o <dir> [--validate] [--assets-manifest <json>]
  ades validate <contract.json> [--assets-manifest <json>]
  ades brief <brief.json> -o <dir>
  ades iterate <contract.json> --content <content.json> --step --out <dir> [--report-dir <dir>] [--iteration <n>] [--label <name>]
  ades iterate --execute <plan.json> --acc --content <content.json> --out <dir>
  ades iterate <contract.json> --content <content.json> --explore --max-iterations <n> --out <dir> [--deploy-dir <dir>] [--label <name>]
  ades judge <site-dir> [--install]
  ades tools status [--json]
  ades tools install <slug>
  ades tools run <slug> [args...]
  ades run --interview <file> [--confirm <brief>] [--contract <kontrak>] [--out <dir>] [--design-approved] [--gate-round <n>] [--live-preview]
    (Fase 21: runner pipeline ujung-ke-ujung — wawancara -> brief ->
    konfirmasi operator -> stack -> direction -> design-preview -> gate ->
    contract -> build -> judge -> deploy -> handover. Berhenti setelah parse bila belum ada
    --confirm, dan berhenti di gate desain (exit 13) bila belum ada
    --design-approved. --contract = kontrak yang sudah dilengkapi operator
    (TODO draft sudah diisi). Laporan INPUT/OUTPUT/PROSES per tahap di runs/<id>/.)

--validate  refuse to generate unless the contract passes the structural check
            AND the repo validator (scripts/qa-creative-contract-v2.7.mjs).
            Without it, build still generates but prints all warnings.
iterate     Fase 12 bertahap (koreksi arah 12 Des 2026): --step MENGANALISIS
            saja — render + kritik + tulis laporan iterasi
            (iterations/iter-N-report.md + iter-N-plan.json) lalu BERHENTI
            di titik ACC; --execute HANYA jalan dengan --acc eksplisit.
            Tanpa ACC, loop tidak jalan sendiri ke iterasi berikutnya.
            A variant that fails a gate is rejected, never repaired by
            loosening the gate. Mode eksplorasi (--explore, 12 Des 2026):
            iterasi berulang TANPA ACC per iterasi untuk fase membangun
            pengalaman — berbatas wajib --max-iterations (1-5), hanya
            scaffold yang belum dicoba, berhenti setelah iterasi regresi,
            tiap iterasi di-deploy ke --deploy-dir agar terlihat live.
            See docs/loop-iteration.md.
judge       Fase 19: run the real impeccable engine binary (62-rule
            detector) over a built site dir. Downloads the pinned
            binary to ~/.cache/ades/tools on --install only; without
            the binary it exits NOT_AVAILABLE (2) and never fakes a
            pass. Writes <site>/qa/impeccable-binary.json and exits
            0 clean / 1 findings / 2 NOT_AVAILABLE.
tools       Fase 19: status/install/run for the external tools in
            data/tools.json (impeccable, sloplint, lighthouse,
            axe-core, design.md lint, unslop-snapshot, playwright,
            web-vitals). A tool that is not installed reports
            NOT_AVAILABLE instead of a fake pass. See
            data/tools.json for the pinned version / commit / SHA-256
            of each tool.
The compiler never invents copy: missing copy renders as a visible TODO
placeholder. The output is a scaffold starter, not a verified site — run
qa-site / qa-commercial on it, and a stranger test, before calling it done.`;
}

function findUp(startDir, relPath) {
  let dir = resolve(startDir);
  for (;;) {
    const candidate = join(dir, relPath);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o' || a === '--output' || a === '--out') flags.output = argv[++i];
    else if (a === '--content') flags.content = argv[++i];
    else if (a === '--assets-manifest') flags.assetsManifest = argv[++i];
    else if (a === '--tokens') flags.tokens = argv[++i];
    else if (a === '--rounds') flags.rounds = argv[++i];
    else if (a === '--candidates') flags.candidates = argv[++i];
    else if (a === '--final-out') flags['final-out'] = argv[++i];
    else if (a === '--step') flags.step = true;
    else if (a === '--execute') flags.execute = argv[++i];
    else if (a === '--acc') flags.acc = true;
    else if (a === '--explore') flags.explore = true;
    else if (a === '--max-iterations') flags['max-iterations'] = argv[++i];
    else if (a === '--deploy-dir') flags['deploy-dir'] = argv[++i];
    else if (a === '--report-dir') flags['report-dir'] = argv[++i];
    else if (a === '--iteration') flags.iteration = argv[++i];
    else if (a === '--label') flags.label = argv[++i];
    else if (a === '--interview') flags.interview = argv[++i];
    else if (a === '--confirm') flags.confirm = argv[++i];
    else if (a === '--contract') flags.contract = argv[++i];
    else if (a === '--pin-palette') flags['pin-palette'] = argv[++i];
    else if (a === '--pin-hero') flags['pin-hero'] = argv[++i];
    else if (a === '--pin-type') flags['pin-type'] = argv[++i];
    else if (a === '--pin-moment') flags['pin-moment'] = argv[++i];
    else if (a === '--run-id') flags['run-id'] = argv[++i];
    else if (a === '--stop-after') flags['stop-after'] = argv[++i];
    else if (a === '--gate-round') flags['gate-round'] = argv[++i];
    else if (a === '--json') flags.json = true;
    else if (a === '--install') flags.install = true;
    else if (a === '--validate') flags.validate = true;
    else if (a === '--help' || a === '-h') flags.help = true;
    else if (a.startsWith('--')) flags[a.slice(2)] = true;
    else positional.push(a);
  }
  return { positional, flags };
}

function readJson(path, label) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    console.error(`ades: cannot read ${label} ${path}: ${err.message}`);
    process.exit(1);
  }
}

function printValidation(result, title) {
  console.log(`${title}: ${result.total - result.failures.length}/${result.total} checks passed`);
  for (const f of result.failures) console.log(`  FAIL  ${f.check}${f.detail ? ` — ${f.detail}` : ''}`);
  // Fase 14: structural warnings (unknown fields, demoted prose minima)
  // are returned by validate-contract but were silently swallowed here.
  for (const w of result.warnings ?? []) console.log(`  WARN  ${w.check}${w.detail ? ` — ${w.detail}` : ''}`);
  return result.ok;
}

/** Run the repo validator against a contract path; returns { ran, ok, summary }. */
function runRepoValidator(contractPath, assetsManifest) {
  const script = findUp(dirname(resolve(contractPath)), 'scripts/qa-creative-contract-v2.7.mjs')
    ?? join(REPO_ROOT_HINT, 'scripts', 'qa-creative-contract-v2.7.mjs');
  if (!existsSync(script)) {
    return { ran: false, ok: false, summary: 'repo validator not found (scripts/qa-creative-contract-v2.7.mjs) — skipped, NOT a pass' };
  }
  const args = [script, contractPath];
  if (assetsManifest) args.push('--assets-manifest', assetsManifest);
  const res = spawnSync(process.execPath, args, { encoding: 'utf8' });
  const out = (res.stdout ?? '') + (res.stderr ?? '');
  const m = /(\d+)\/(\d+) checks passed/.exec(out);
  const fails = out.split('\n').filter((l) => l.startsWith('FAIL '));
  return {
    ran: true,
    ok: res.status === 0,
    summary: m ? `${m[1]}/${m[2]} repo-validator checks passed` : `repo validator exit ${res.status}`,
    fails,
  };
}

function cmdValidate(positional, flags) {
  const contractPath = positional[0];
  if (!contractPath) { console.error(usage()); process.exit(1); }
  const contract = readJson(contractPath, 'contract');
  const dir = dirname(resolve(contractPath));
  const patternsDir = findUp(dir, 'data/patterns');
  const resourcesDir = findUp(dir, 'data/resources');
  const manifest = flags.assetsManifest ? readJson(flags.assetsManifest, 'assets manifest') : null;
  const result = validateContract(contract, { contractDir: dir, assetsManifest: manifest, patternsDir, resourcesDir });
  const structuralOk = printValidation(result, 'ades validate (structural, contract-only)');
  const repo = runRepoValidator(contractPath, flags.assetsManifest);
  console.log(`repo validator: ${repo.summary}`);
  if (repo.ran && !repo.ok) for (const f of repo.fails.slice(0, 20)) console.log(`  ${f}`);
  if (!repo.ran) console.log(`  NOTE  ${repo.summary}`);
  process.exit(structuralOk && (!repo.ran || repo.ok) ? 0 : 1);
}

function cmdBrief(positional, flags) {
  const briefPath = positional[0];
  if (!briefPath || !flags.output) { console.error(usage()); process.exit(1); }
  const brief = readJson(briefPath, 'brief');
  let out;
  try {
    out = briefToContract(brief);
  } catch (err) {
    console.error(`ades brief: ${err.message}`);
    process.exit(1);
  }
  mkdirSync(flags.output, { recursive: true });
  writeFileSync(join(flags.output, 'visual-contract.json'), `${JSON.stringify(out.contract, null, 2)}\n`);
  writeFileSync(join(flags.output, 'content.json'), `${JSON.stringify(out.content, null, 2)}\n`);
  console.log(`ades brief: wrote ${join(flags.output, 'visual-contract.json')} + content.json`);
  console.log('DRAFT contract — operatorApproval is "DRAFT — not operator-approved".');
  console.log('hero.copy.kind is not declared in a draft: declare promise or mood (and attest) before release.');
  for (const w of out.warnings) console.log(`  WARN  ${w}`);
  console.log('Next: review the draft, fill every TODO, then: ades build visual-contract.json --content content.json -o site/');
}

function cmdBuild(positional, flags) {
  const contractPath = positional[0];
  if (!contractPath || !flags.output) { console.error(usage()); process.exit(1); }
  const contract = readJson(contractPath, 'contract');
  const content = flags.content ? readJson(flags.content, 'content pack') : {};
  const dir = dirname(resolve(contractPath));
  const patternsDir = findUp(dir, 'data/patterns');
  const resourcesDir = findUp(dir, 'data/resources');
  const manifest = flags.assetsManifest ? readJson(flags.assetsManifest, 'assets manifest') : null;
  const result = validateContract(contract, { contractDir: dir, assetsManifest: manifest, patternsDir, resourcesDir });
  const structuralOk = printValidation(result, 'ades build (structural, contract-only)');
  if (flags.validate && !structuralOk) {
    console.error('ades build --validate: structural validation failed — nothing generated.');
    process.exit(1);
  }
  if (!structuralOk) console.log('ades build: continuing WITHOUT --validate — output is an UNVALIDATED scaffold.');

  const { html, report } = (() => {
    try {
      // Fase 15C D2: --tokens <tokens.json> makes the token file the
      // source of truth for the :root palette vars (compileContract
      // throws on any mismatch). Without it, output is unchanged.
      const tokens = flags.tokens ? readJson(flags.tokens, 'tokens file') : null;
      return compileContract(contract, content, { resourcesDir, patternsDir, tokens });
    } catch (err) {
      // Fase 7A: an unknown/unverified REQUIRED resource fails the build.
      console.error(`ades build: ${err.message}`);
      process.exit(1);
    }
  })();
  mkdirSync(flags.output, { recursive: true });
  const outHtml = join(flags.output, 'index.html');
  const outContract = join(flags.output, 'visual-contract.json');
  writeFileSync(outHtml, html);
  writeFileSync(outContract, `${JSON.stringify(contract, null, 2)}\n`);
  console.log(`ades build: wrote ${outHtml} (${Buffer.byteLength(html, 'utf8')} B) + visual-contract.json`);
  // Fase 7A: auto-vendor — copy the registry vendor files the compiler
  // resolved into <output>/vendor/, BEFORE --validate runs (the repo
  // validator checks motion.files beside the generated contract). A file
  // that cannot be copied is warned about, not faked: the compiler only
  // emits <script> tags for files that exist in the repo, so a copy
  // failure here means the repo copy vanished between the two steps.
  for (const v of (report.vendorFiles ?? [])) {
    try {
      mkdirSync(join(flags.output, 'vendor'), { recursive: true });
      copyFileSync(v.src, join(flags.output, v.dest));
      console.log(`  vendor: copied ${v.resource} -> ${v.dest}`);
    } catch (err) {
      console.log(`  WARN  vendor: could not copy ${v.resource} (${v.src}): ${err.message}`);
    }
  }
  for (const m of (report.resourcesMissingVendor ?? [])) {
    console.log(`  WARN  vendor: ${m.resource} ${m.file} not staged in the repo (${m.expected}) — no <script> emitted`);
  }
  console.log(`  .reveal elements: ${report.revealUsed}/${report.revealDeclared} declared`);
  console.log(`  signal elements emitted: ${report.signalEmitted.length} (max ${report.signalMax}) — ${report.signalEmitted.join(', ')}`);
  if (report.resourcesDeclared) console.log(`  resources declared: ${report.resourcesDeclared}, credited: ${report.resourcesUsed.length} (${report.resourcesUsed.join(', ') || 'none'})`);
  if (report.resourcesRequired?.length) console.log(`  resources required: ${report.resourcesRequired.length} (${report.resourcesRequired.join(', ')}) — auto-vendored: ${report.resourcesAutoVendored.join(', ') || 'none'}`);
  for (const [section, n] of Object.entries(report.wordCounts)) {
    console.log(`  words[${section}]: ${n} (max ${contract.text?.maxWordsPerSection})`);
  }
  for (const p of report.placeholders) console.log(`  TODO  ${p}`);
  for (const w of report.warnings) console.log(`  WARN  ${w}`);

  if (flags.validate) {
    const repo = runRepoValidator(outContract, flags.assetsManifest);
    console.log(`repo validator on generated site: ${repo.summary}`);
    if (repo.ran && !repo.ok) {
      for (const f of repo.fails.slice(0, 20)) console.log(`  ${f}`);
      rmSync(outHtml, { force: true });
      rmSync(outContract, { force: true });
      console.error('ades build --validate: repo validator failed — generated files removed, nothing kept.');
      process.exit(1);
    }
    if (!repo.ran) console.log(`  NOTE  ${repo.summary}`);
  }
}

function cmdIterate(positional, flags) {
  // Koreksi arah 12 Des 2026: mode sekali-jalan N ronde DIHAPUS.
  // --rounds/--candidates/--final-out ditolak dengan pesan yang
  // mengarahkan ke mode bertahap; --step (analisis) dan --execute
  // (dengan --acc) adalah jalan utama. Pengecualian berbatas:
  // --explore (mode eksplorasi, 12 Des 2026) — iterasi berulang
  // tanpa ACC, tapi wajib --max-iterations dan berhenti pada
  // kondisi yang dideklarasikan di docs/loop-iteration.md §2.2.
  if (flags.rounds !== undefined || flags.candidates !== undefined || flags['final-out'] !== undefined) {
    console.error('ades iterate: mode sekali-jalan N ronde (--rounds/--candidates) DIHAPUS oleh koreksi arah 12 Des 2026.');
    console.error('Gunakan mode bertahap: `ades iterate <kontrak> --content <content> --step --out <dir>` (analisis, berhenti di ACC),');
    console.error('lalu `ades iterate --execute <plan.json> --acc --content <content> --out <dir>` (eksekusi). Lihat docs/loop-iteration.md.');
    process.exit(1);
  }
  const script = findUp(dirname(resolve(positional[0] ?? '.')), 'scripts/iterate-loop.mjs')
    ?? join(REPO_ROOT_HINT, 'scripts', 'iterate-loop.mjs');
  if (!existsSync(script)) {
    console.error('ades iterate: scripts/iterate-loop.mjs not found — cannot run the loop.');
    process.exit(1);
  }
  const args = [script];
  if (flags.execute) {
    if (!flags.acc) {
      console.error('ades iterate: TANPA --acc, loop TIDAK jalan. Beri persetujuan eksplisit: --execute <plan.json> --acc');
      process.exit(1);
    }
    if (!flags.content || !flags.output) { console.error(usage()); process.exit(1); }
    args.push('--execute', flags.execute, '--acc', '--content', flags.content, '--out', flags.output);
  } else if (flags.explore) {
    if (flags.step) {
      console.error('ades iterate: --explore tidak bisa digabung dengan --step. Pilih satu: explore (tanpa ACC, berbatas) atau step (berhenti di ACC).');
      process.exit(1);
    }
    const contractPath = positional[0];
    if (!contractPath || !flags.content || !flags.output || flags['max-iterations'] === undefined) { console.error(usage()); process.exit(1); }
    args.push(contractPath, '--content', flags.content, '--explore', '--max-iterations', String(flags['max-iterations']), '--out', flags.output);
    if (flags['deploy-dir']) args.push('--deploy-dir', flags['deploy-dir']);
    if (flags['report-dir']) args.push('--report-dir', flags['report-dir']);
    if (flags.label) args.push('--label', flags.label);
  } else if (flags.step) {
    const contractPath = positional[0];
    if (!contractPath || !flags.content || !flags.output) { console.error(usage()); process.exit(1); }
    args.push(contractPath, '--content', flags.content, '--step', '--out', flags.output);
    if (flags['report-dir']) args.push('--report-dir', flags['report-dir']);
    if (flags.iteration) args.push('--iteration', String(flags.iteration));
    if (flags.label) args.push('--label', flags.label);
  } else {
    console.error(usage());
    process.exit(1);
  }
  const res = spawnSync(process.execPath, args, { encoding: 'utf8', stdio: 'inherit' });
  process.exit(res.status ?? 1);
}

// Fase 19 (Lapis CLI): run the real impeccable engine binary over a
// built site. Normalizes the tool's raw exit codes to the ADES
// convention (0 clean / 1 findings / 2 NOT_AVAILABLE) and writes
// <site>/qa/impeccable-binary.json (same shape as the pipeline stage
// scripts/qa-impeccable-binary.mjs). Never fakes a pass.
async function cmdJudge(positional, flags) {
  const siteDir = positional[0];
  if (!siteDir) { console.error(usage()); process.exit(1); }
  const { runImpeccable } = await import('../scripts/tools/impeccable.mjs');
  const site = resolve(siteDir);
  const result = await runImpeccable(site, { install: Boolean(flags.install) });
  const report = {
    tool: 'ades judge',
    stage: 'impeccable-binary',
    site,
    status: result.status === 'clean' ? 'PASS' : result.status === 'findings' ? 'FAIL' : 'NOT_VERIFIED',
    counts: { findings: result.findings?.length ?? 0, rules: 62 },
    findings: result.findings ?? [],
    summary: result.summary ?? result.reason ?? '',
    reason: result.reason ?? null,
    binary: result.binary ?? null,
    generatedAt: new Date().toISOString(),
  };
  mkdirSync(join(site, 'qa'), { recursive: true });
  writeFileSync(join(site, 'qa', 'impeccable-binary.json'), `${JSON.stringify(report, null, 2)}\n`);
  if (result.status === 'NOT_AVAILABLE') {
    console.log(JSON.stringify({ tool: 'impeccable', status: 'NOT_AVAILABLE', reason: result.reason }, null, 2));
    process.exit(2);
  }
  if (result.status === 'error') {
    console.error(`ades judge: ${result.reason ?? result.summary}`);
    process.exit(1);
  }
  console.log(report.summary);
  for (const f of result.findings) console.log(`  ${f.severity ?? 'warning'}  ${f.antipattern} — ${f.file ?? ''}${f.line ? `:${f.line}` : ''} — ${f.snippet ?? f.name ?? ''}`);
  console.log(`Report: ${join(site, 'qa', 'impeccable-binary.json')}`);
  process.exit(report.status === 'PASS' ? 0 : 1);
}

// Fase 19 (Lapis CLI): status/install/run for the external tools in
// data/tools.json. `status` probes live availability; `install`
// downloads the pinned tool (SHA-256 verified) into ADES_TOOLS_DIR;
// `run` forwards to the wrapper (or the existing delegated script).
async function cmdTools(positional, flags) {
  const [sub, slug, ...rest] = positional;
  const toolsIndex = await import('../scripts/tools/index.mjs');
  const { manifest, repoRoot } = toolsIndex.loadManifest();
  const known = manifest.tools.map((t) => t.slug).join(', ');
  if (sub === 'status') {
    const rows = toolsIndex.probeAvailability(manifest, repoRoot);
    if (flags.json) {
      console.log(JSON.stringify({ tool: 'ades tools status', generatedAt: new Date().toISOString(), tools: rows }, null, 2));
      return;
    }
    console.log('ades tools status:');
    for (const r of rows) console.log(`  ${r.installed ? 'READY  ' : 'MISSING'} ${r.slug} [${r.status}] — ${r.detail}`);
    console.log('MISSING = tool tidak terpasang — wrapper keluar NOT_AVAILABLE (exit 2), bukan lolos.');
    return;
  }
  if (sub === 'install') {
    if (!slug) { console.error('Usage: ades tools install <slug>'); process.exit(1); }
    const entry = toolsIndex.getTool(manifest, slug);
    if (!entry) { console.error(`ades tools: unknown tool "${slug}". Known: ${known}`); process.exit(1); }
    if (entry.status === 'unavailable') { console.log(`ades tools: ${slug} is unavailable — ${entry.reason}`); process.exit(2); }
    if (slug === 'impeccable') {
      const { installBinary } = await import('../scripts/tools/impeccable.mjs');
      const res = await installBinary(entry);
      console.log(`ades tools: impeccable ${res.key} installed → ${res.dest} (${res.bytes} B, sha256 verified)`);
      return;
    }
    if (slug === 'sloplint') {
      const { installScript } = await import('../scripts/tools/sloplint.mjs');
      const res = await installScript(entry);
      console.log(`ades tools: sloplint installed → ${res.dest} (${res.bytes} B, sha256 verified)`);
      return;
    }
    if (slug === 'unslop-snapshot') {
      const { installScript } = await import('../scripts/tools/unslop-snapshot.mjs');
      const res = await installScript(entry);
      console.log(`ades tools: unslop-snapshot installed → ${res.dest} (${res.bytes} B, sha256 verified)`);
      return;
    }
    console.log(`ades tools: ${slug} — ${entry.install ?? 'no installer; see data/tools.json'}`);
    return;
  }
  if (sub === 'run') {
    if (!slug) { console.error('Usage: ades tools run <slug> [args...]'); process.exit(1); }
    const entry = toolsIndex.getTool(manifest, slug);
    if (!entry) { console.error(`ades tools: unknown tool "${slug}". Known: ${known}`); process.exit(1); }
    if (entry.status === 'unavailable') { console.log(`ades tools: ${slug} is unavailable — ${entry.reason}`); process.exit(2); }
    const delegated = { lighthouse: 'run-lighthouse.mjs', 'web-vitals': 'measure-web-vitals.mjs' };
    const script = delegated[slug]
      ? join(repoRoot, 'scripts', delegated[slug])
      : join(repoRoot, 'scripts', 'tools', `${slug}.mjs`);
    if (!existsSync(script)) {
      console.error(`ades tools: wrapper tidak ditemukan: ${script}`);
      process.exit(1);
    }
    const args = [...rest];
    if (flags.output) args.push('--out', flags.output);
    if (flags.json) args.push('--json');
    if (flags.install) args.push('--install');
    const res = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', stdio: 'inherit' });
    process.exit(res.status ?? 1);
  }
  console.error(usage());
  process.exit(1);
}

// Fase 21: runner pipeline ujung-ke-ujung. Hanya meneruskan ke
// scripts/run-pipeline.mjs; semua logika dan gate ada di sana.
function cmdRun(positional, flags) {
  if (!flags.interview && !flags.confirm) { console.error(usage()); process.exit(1); }
  const script = join(REPO_ROOT_HINT, 'scripts', 'run-pipeline.mjs');
  if (!existsSync(script)) {
    console.error('ades run: scripts/run-pipeline.mjs not found — cannot run the pipeline.');
    process.exit(1);
  }
  const args = [script];
  if (flags.interview) args.push('--interview', flags.interview);
  if (flags.confirm) args.push('--confirm', flags.confirm);
  if (flags.contract) args.push('--contract', flags.contract);
  if (flags['pin-palette']) args.push('--pin-palette', flags['pin-palette']);
  if (flags['pin-hero']) args.push('--pin-hero', flags['pin-hero']);
  if (flags['pin-type']) args.push('--pin-type', flags['pin-type']);
  if (flags['pin-moment']) args.push('--pin-moment', flags['pin-moment']);
  if (flags.output) args.push('--out', flags.output);
  if (flags['run-id']) args.push('--run-id', flags['run-id']);
  if (flags['stop-after']) args.push('--stop-after', flags['stop-after']);
  if (flags['local-first']) args.push('--local-first');
  if (flags['design-approved']) args.push('--design-approved');
  if (flags['gate-round']) args.push('--gate-round', flags['gate-round']);
  if (flags['live-preview']) args.push('--live-preview');
  const res = spawnSync(process.execPath, args, { encoding: 'utf8', stdio: 'inherit' });
  process.exit(res.status ?? 1);
}

async function main() {
  const { positional, flags } = parseArgs(process.argv.slice(2));
  if (flags.help || positional.length === 0) { console.log(usage()); process.exit(flags.help ? 0 : 1); }
  const [cmd, ...rest] = positional;
  if (cmd === 'build') cmdBuild(rest, flags);
  else if (cmd === 'validate') cmdValidate(rest, flags);
  else if (cmd === 'brief') cmdBrief(rest, flags);
  else if (cmd === 'iterate') cmdIterate(rest, flags);
  else if (cmd === 'run') cmdRun(rest, flags);
  else if (cmd === 'judge') await cmdJudge(rest, flags);
  else if (cmd === 'tools') await cmdTools(rest, flags);
  else { console.error(`ades: unknown command "${cmd}"\n${usage()}`); process.exit(1); }
}

main();
