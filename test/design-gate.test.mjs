/**
 * design-gate.test.mjs — Fase 23 (Tugas B): gate operator di run-pipeline.
 *
 * - Tanpa --design-approved pipeline BERHENTI di gate (exit 13,
 *   AWAITING_DESIGN_APPROVAL) — preview sudah terbangun, contract
 *   belum disentuh.
 * - Dengan --design-approved pipeline lanjut (contract dst.).
 * - Ronde gate > 3 tanpa approval -> eskalasi (exit 1, bukan 13).
 * - Run lama (kontrak + direction sudah ada) tetap kena gate: berhenti
 *   tanpa approval, lanjut dengan approval.
 *
 * STUB: tool Pekerja A (parse/stack) + orkestrator perekam disalin
 * polanya dari test/run-pipeline.test.mjs (stub lokal di direktori
 * sementara, dicatat stub:true di laporan run). Tanpa hook itu, tool
 * hilang = BLOCKED — bukan lolos.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUNNER = join(ROOT, 'scripts', 'run-pipeline.mjs');
const PILOT_BRIEF = join(ROOT, 'examples', 'ades-landing-page', 'brief.json');
const PILOT_CONTRACT = join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json');

const QUESTIONS_STUB = {
  version: 'stub-1',
  questions: [
    { id: 'q-business-name', question: 'Nama bisnisnya apa?', briefField: 'business.name', required: true },
    { id: 'q-business-kind', question: 'Bisnis ini bergerak di bidang apa?', briefField: 'business.kind', required: true },
  ],
};

const PARSE_STUB = `#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const out = process.argv[process.argv.indexOf('--out') + 1];
writeFileSync(out, JSON.stringify({ business: { name: 'Bisnis Contoh', kind: 'service', city: '' }, content: { h1Lines: ['Layanan terbaik', 'di kota kami'] }, services: [{ name: 'Layanan A', priceIdr: 100000 }], hours: { openDays: 'Senin-Sabtu', openTime: '09:00', closeTime: '17:00', closedDay: 'Minggu' }, contact: { whatsapp: '' } }, null, 2) + '\\n');
`;

const STACK_STUB = `#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
const out = process.argv[process.argv.indexOf('--out') + 1];
writeFileSync(out, JSON.stringify({ core: ['static-site'], modules: [], off: ['crm', 'payments'] }, null, 2) + '\\n');
`;

// Orkestrator perekam (pola run-pipeline.test.mjs): ronde penuh #1 FAIL
// (wdg), ronde #2+ PASS — cukup untuk membuktikan gate lolos lalu
// pipeline jalan sampai handover.
const ORCHESTRATE_RECORD_STUB = `#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const site = process.argv[2];
const args = process.argv.slice(3);
const roundIdx = args.indexOf('--round');
const round = roundIdx >= 0 ? Number(args[roundIdx + 1]) : 1;
mkdirSync(join(site, 'qa'), { recursive: true });
const pass = (results) => ({ tool: 'STUB orchestrate-record', verdict: 'PASS', escalations: [], review: { verdict: 'PASS', results } });
const fail = (results) => ({ tool: 'STUB orchestrate-record', verdict: 'FAIL', escalations: [], review: { verdict: 'FAIL', results } });
const report = round === 1
  ? fail([{ stage: 'wdg', status: 'fail' }, { stage: 'slop-id', status: 'pass' }])
  : pass([{ stage: 'wdg', status: 'pass' }, { stage: 'slop-id', status: 'pass' }]);
writeFileSync(join(site, 'qa', 'orchestration.json'), JSON.stringify(report, null, 2) + '\\n');
console.log('STUB ORCHESTRATE ' + report.verdict);
process.exit(report.verdict === 'PASS' ? 0 : 1);
`;

function makeWork(t) {
  const base = mkdtempSync(join(ROOT, '.tmp-design-gate-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const toolDir = join(base, 'tools');
  mkdirSync(toolDir, { recursive: true });
  writeFileSync(join(toolDir, 'interview-questions.json'), `${JSON.stringify(QUESTIONS_STUB, null, 2)}\n`);
  writeFileSync(join(toolDir, 'parse-interview.mjs'), PARSE_STUB);
  writeFileSync(join(toolDir, 'stack-resolve.mjs'), STACK_STUB);
  writeFileSync(join(toolDir, 'orchestrate-record.mjs'), ORCHESTRATE_RECORD_STUB);
  const runsRoot = join(base, 'runs');
  mkdirSync(runsRoot, { recursive: true });
  return { base, toolDir, runsRoot };
}

function runPipeline(args, env = {}) {
  return spawnSync(process.execPath, [RUNNER, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
}

function readStep(runDir, n, name) {
  return JSON.parse(readFileSync(join(runDir, `step-${n}-${name}.json`), 'utf8'));
}

test('gate: tanpa --design-approved berhenti exit 13, preview terbangun, contract belum disentuh', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-gate-stop',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 13, `harus exit 13 AWAITING_DESIGN_APPROVAL: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-gate-stop');
  const s5 = readStep(runDir, 5, 'design-preview');
  assert.equal(s5.status, 'PASS');
  assert.ok(s5.output.durationMs >= 0 && s5.output.durationMs < 10000, `preview harus terbangun dalam hitungan detik, dapat ${s5.output.durationMs} ms`);
  assert.ok(existsSync(join(runDir, 'design-preview', 'design-board.html')), 'design-board.html harus ada');
  assert.ok(existsSync(join(runDir, 'design-preview', 'design-preview.json')), 'design-preview.json harus ada');
  assert.match(s5.output.livePreviewUrlOncePushed, /examples\/design-previews\//, 'step preview harus mencatat jalur live yang direncanakan');
  const s6 = readStep(runDir, 6, 'gate');
  assert.equal(s6.status, 'WAITING');
  assert.equal(s6.output.decision, 'AWAITING_DESIGN_APPROVAL');
  assert.equal(s6.input.gateRound, 1);
  assert.match(s6.input.livePreviewUrlOncePushed, /design-board\.html$/, 'step gate harus mencatat URL preview');
  assert.ok(!existsSync(join(runDir, 'step-7-contract.json')), 'contract TIDAK BOLEH jalan sebelum gate disetujui');
  assert.ok(!existsSync(join(runDir, 'contract')), 'direktori contract tidak boleh ada sebelum gate');
  const summary = readFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), 'utf8');
  assert.match(summary, /AWAITING_DESIGN_APPROVAL/);
  assert.match(summary, /design-board\.html/);
});

test('gate: dengan --design-approved lanjut ke contract (stop-after contract)', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-gate-ok', '--stop-after', 'contract', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-gate-ok');
  const s6 = readStep(runDir, 6, 'gate');
  assert.equal(s6.status, 'PASS');
  assert.equal(s6.output.decision, 'APPROVED');
  const s7 = readStep(runDir, 7, 'contract');
  assert.equal(s7.status, 'PASS');
  assert.ok(s7.output.directionApplied, 'kontrak harus punya directionApplied');
});

test('gate: --stop-after design-preview dan --stop-after gate bekerja', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const r1 = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-gate-stop-preview', '--stop-after', 'design-preview',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r1.status, 12, `stop-after design-preview harus exit 12: ${r1.stdout}\n${r1.stderr}`);
  assert.ok(existsSync(join(runsRoot, 't-gate-stop-preview', 'design-preview', 'design-board.html')));
  assert.ok(!existsSync(join(runsRoot, 't-gate-stop-preview', 'step-6-gate.json')), 'gate belum jalan bila berhenti di preview');
  const r2 = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-gate-stop-gate', '--stop-after', 'gate', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r2.status, 12, `stop-after gate harus exit 12: ${r2.stdout}\n${r2.stderr}`);
  assert.ok(existsSync(join(runsRoot, 't-gate-stop-gate', 'step-6-gate.json')));
  assert.ok(!existsSync(join(runsRoot, 't-gate-stop-gate', 'step-7-contract.json')));
});

test('gate: ronde > 3 tanpa approval -> eskalasi exit 1 (bukan 13)', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-gate-escalate', '--gate-round', '4',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 1, `ronde gate 4 tanpa approval harus exit 1 ESCALATED: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-gate-escalate');
  const s6 = readStep(runDir, 6, 'gate');
  assert.equal(s6.status, 'FAIL');
  assert.equal(s6.output.decision, 'ESCALATED');
  assert.equal(s6.input.gateRound, 4);
  assert.match(readFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), 'utf8'), /ESCALATED/);
  assert.ok(!existsSync(join(runDir, 'step-7-contract.json')), 'tidak boleh lanjut ke contract setelah eskalasi gate');
  // Ronde 3 tanpa approval masih berhenti 13 (bukan eskalasi) — diuji
  // di runsRoot SEGAR, terpisah dari run ronde-4 di atas: bila memakai
  // runsRoot yang sama, scan ronde-sebelumnya menemukan direction
  // ronde-4 yang identik (derivasi deterministik, brief sama) dan
  // check jarak (Fase 27) gagal di tahap 4 — itu perilaku yang benar
  // untuk direction yang tidak direvisi, bukan yang diuji di sini.
  // Yang diuji di sini adalah batas ronde gate, bukan interaksi jarak.
  const { toolDir: toolDir3, runsRoot: runsRoot3 } = makeWork(t);
  const r3 = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot3, '--run-id', 't-gate-round3', '--gate-round', '3',
  ], { ADES_TOOL_DIR: toolDir3 });
  assert.equal(r3.status, 13, `ronde gate 3 tanpa approval masih exit 13: ${r3.stdout}\n${r3.stderr}`);
});

test('gate: run lama (kontrak + direction sudah ada) tetap kena gate; approval -> handover', { timeout: 180000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const stub = join(toolDir, 'orchestrate-record.mjs');
  // Tanpa approval: berhenti di gate walau kontrak sudah lengkap.
  const rStop = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-gate-old-stop',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(rStop.status, 13, `run lama tanpa approval harus exit 13: ${rStop.stdout}\n${rStop.stderr}`);
  // Dengan approval: jalan penuh sampai handover (judge stub: ronde 1 FAIL, ronde 2 PASS).
  const rGo = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--pin-hero', 'editorial-asymmetric', '--pin-type', 'fraunces-inter',
    '--out', runsRoot, '--run-id', 't-gate-old-go', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir, ADES_ORCHESTRATE: stub });
  assert.equal(rGo.status, 0, `run lama dengan approval harus exit 0 PASS: ${rGo.stdout}\n${rGo.stderr}`);
  const runDir = join(runsRoot, 't-gate-old-go');
  assert.equal(readStep(runDir, 6, 'gate').status, 'PASS');
  assert.equal(readStep(runDir, 9, 'judge').status, 'PASS');
  assert.ok(existsSync(join(runDir, 'HANDOVER.md')), 'handover harus tertulis setelah judge lolos');
  assert.ok(existsSync(join(runDir, 'step-11-handover.json')), 'handover adalah tahap 11 (penomoran baru)');
});
