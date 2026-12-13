/**
 * run-pipeline.test.mjs — Fase 21 (Pekerja B): test runner pipeline.
 *
 * STUB: semua tool Pekerja A di sini adalah STUB LOKAL yang ditulis
 * test ini sendiri ke direktori sementara (bukan file asli):
 *   - parse-interview.mjs, stack-resolve.mjs, interview-questions.json,
 *     orchestrate-fail.mjs (orkestrator palsu yang selalu FAIL).
 * Mereka diaktifkan lewat ADES_TOOL_DIR / ADES_ORCHESTRATE — hook yang
 * dicatat eksplisit di laporan tiap run (stub:true). Tanpa hook itu,
 * tool yang hilang = BLOCKED, bukan lolos (test 4).
 *
 * Catatan: direktori run SEMENTARA dibuat DI DALAM repo (bukan /tmp),
 * karena validator kontrak menemukan data/patterns + data/resources
 * dengan berjalan naik dari direktori kontrak (findUp) — run di luar
 * repo gagal validasi karena alasan lokasi, bukan karena kontrak.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeAxisCoverage } from '../scripts/direction.mjs';
import { findPreviousRoundDirections } from '../scripts/run-pipeline.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RUNNER = join(ROOT, 'scripts', 'run-pipeline.mjs');
const CLI = join(ROOT, 'bin', 'ades.mjs');
const PILOT_BRIEF = join(ROOT, 'examples', 'ades-landing-page', 'brief.json');
const PILOT_CONTRACT = join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json');
const CANONICAL_QUESTIONS = join(ROOT, 'data', 'interview-questions.json');
// Baseline deal Kalimas (bukti nyata) — derivation-nya dipinjam fixture
// reuse di bawah agar gate kelengkapan Fase 25 bisa berjalan; yang diuji
// di sana adalah reuse, bukan bukti fixture.
const KALIMAS_BASELINE = JSON.parse(readFileSync(join(ROOT, 'test', 'fixtures', 'kalimas-deal-baseline.json'), 'utf8'));

const QUESTIONS_STUB = {
  version: 'stub-1',
  _note: 'STUB TEST — bukan file asli Pekerja A (data/interview-questions.json).',
  questions: [
    { id: 'q-business-name', question: 'Nama bisnisnya apa?', briefField: 'business.name', required: true },
    { id: 'q-business-kind', question: 'Bisnis ini bergerak di bidang apa?', briefField: 'business.kind', required: true },
    { id: 'q-city', question: 'Di kota mana bisnis ini?', briefField: 'business.city', required: false },
    { id: 'q-services', question: 'Apa saja layanan/produk dan harganya?', briefField: 'services', required: true },
    { id: 'q-hours', question: 'Hari dan jam buka?', briefField: 'hours', required: false },
    { id: 'q-contact', question: 'Kontak yang bisa dihubungi klien?', briefField: 'contact', required: true },
  ],
};

const PARSE_STUB = `#!/usr/bin/env node
// STUB TEST — bukan scripts/parse-interview.mjs asli (Pekerja A).
import { readFileSync, writeFileSync } from 'node:fs';
const text = readFileSync(process.argv[2], 'utf8');
const out = process.argv[process.argv.indexOf('--out') + 1];
const lines = text.split('\\n');
const pick = (id) => { for (const l of lines) { const m = new RegExp('^\\\\s*' + id + '\\\\s*[:=]\\\\s*(.+?)\\\\s*$').exec(l); if (m) return m[1].trim(); } return undefined; };
const name = pick('q-business-name') || 'Bisnis Contoh';
writeFileSync(out, JSON.stringify({ business: { name, kind: pick('q-business-kind') || 'service', city: pick('q-city') || '' }, content: { h1Lines: ['Layanan terbaik', 'di kota kami'] }, services: [{ name: 'Layanan A', priceIdr: 100000 }], hours: { openDays: 'Senin-Sabtu', openTime: '09:00', closeTime: '17:00', closedDay: 'Minggu' }, contact: { whatsapp: pick('q-contact') || '' } }, null, 2) + '\\n');
`;

const STACK_STUB = `#!/usr/bin/env node
// STUB TEST — bukan scripts/stack-resolve.mjs asli (Pekerja A).
import { writeFileSync } from 'node:fs';
const out = process.argv[process.argv.indexOf('--out') + 1];
writeFileSync(out, JSON.stringify({ core: ['static-site'], modules: [], off: ['crm', 'payments'] }, null, 2) + '\\n');
`;

const ORCHESTRATE_FAIL_STUB = `#!/usr/bin/env node
// STUB TEST — orkestrator palsu yang selalu FAIL. Bukan scripts/orchestrate.mjs asli.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const site = process.argv[2];
mkdirSync(join(site, 'qa'), { recursive: true });
writeFileSync(join(site, 'qa', 'orchestration.json'), JSON.stringify({ tool: 'STUB orchestrate-fail', verdict: 'FAIL', escalations: ['STUB: judge selalu gagal (test eskalasi)'] }, null, 2) + '\\n');
console.log('STUB ORCHESTRATE FAIL');
process.exit(1);
`;

function makeWork(t, { questions = true, parse = true, stack = true, orchestrateFail = false } = {}) {
  const base = mkdtempSync(join(ROOT, '.tmp-run-pipeline-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const toolDir = join(base, 'tools');
  mkdirSync(toolDir, { recursive: true });
  if (questions) writeFileSync(join(toolDir, 'interview-questions.json'), `${JSON.stringify(QUESTIONS_STUB, null, 2)}\n`);
  if (parse) writeFileSync(join(toolDir, 'parse-interview.mjs'), PARSE_STUB);
  if (stack) writeFileSync(join(toolDir, 'stack-resolve.mjs'), STACK_STUB);
  if (orchestrateFail) writeFileSync(join(toolDir, 'orchestrate-fail.mjs'), ORCHESTRATE_FAIL_STUB);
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

test('intake memetakan jawaban ke daftar pertanyaan baku; parse BERHENTI tanpa --confirm', { timeout: 60000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const interview = join(toolDir, 'wawancara.txt');
  writeFileSync(interview, 'q-business-name: Bengkel Maju\nq-business-kind: bengkel motor\nq-services: servis ringan Rp150000; ganti oli Rp80000\n');
  const r = runPipeline(['--interview', interview, '--out', runsRoot, '--run-id', 't1'], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 10, `harus exit 10 AWAITING_CONFIRMATION: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't1');
  const s1 = readStep(runDir, 1, 'intake');
  assert.equal(s1.status, 'PASS');
  assert.deepEqual(s1.output.answered, ['q-business-name', 'q-business-kind', 'q-services']);
  assert.deepEqual(s1.output.unanswered, ['q-city', 'q-hours', 'q-contact']);
  assert.deepEqual(s1.output.unansweredRequired, ['q-contact']);
  assert.equal(s1.input.mappingAvailable, true);
  const s2 = readStep(runDir, 2, 'parse');
  assert.equal(s2.status, 'WAITING');
  assert.deepEqual(s2.output.unansweredQuestions, ['q-city', 'q-hours', 'q-contact']);
  assert.ok(existsSync(join(runDir, 'brief.json')), 'brief hasil parse harus ditulis');
  const cq = JSON.parse(readFileSync(join(runDir, 'clarifying-questions.json'), 'utf8'));
  assert.deepEqual(cq.unansweredQuestionIds, ['q-city', 'q-hours', 'q-contact']);
  assert.equal(cq.answered, false);
  assert.ok(!existsSync(join(runDir, 'step-3-stack.json')), 'tidak boleh lanjut ke stack tanpa konfirmasi');
  assert.match(readFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), 'utf8'), /AWAITING_CONFIRMATION/);
});

test('intake tanpa daftar pertanyaan baku mencatat mapping tidak tersedia (tidak menebak)', { timeout: 60000 }, (t) => {
  // Bila Pekerja A sudah menulis data/interview-questions.json, daftar
  // kanonik itulah yang dipakai — test menyesuaikan, bukan gagal.
  const { toolDir, runsRoot } = makeWork(t, { questions: false });
  const interview = join(toolDir, 'wawancara.txt');
  writeFileSync(interview, 'q-business-name: Bengkel Maju\n');
  const r = runPipeline(['--interview', interview, '--out', runsRoot, '--run-id', 't2'], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 10, `harus exit 10: ${r.stdout}\n${r.stderr}`);
  const s1 = readStep(join(runsRoot, 't2'), 1, 'intake');
  if (existsSync(CANONICAL_QUESTIONS)) {
    assert.equal(s1.input.mappingAvailable, true, 'daftar kanonik sudah ada — intake harus memakainya');
  } else {
    assert.equal(s1.input.mappingAvailable, false);
    assert.deepEqual(s1.output.answered, []);
    assert.match(JSON.stringify(s1.process.notes), /belum ada/);
  }
});

test('lanjut dengan --confirm: stack/direction/contract + laporan 3 hal lengkap per tahap', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't3', '--stop-after', 'contract', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't3');
  for (const [n, name] of [[1, 'intake'], [2, 'parse'], [3, 'stack'], [4, 'direction'], [5, 'design-preview'], [6, 'gate'], [7, 'contract']]) {
    const s = readStep(runDir, n, name);
    assert.ok(s.input !== undefined && s.input !== null, `step ${n} harus punya input`);
    assert.ok(s.output !== undefined && s.output !== null, `step ${n} harus punya output`);
    assert.ok(s.process !== undefined, `step ${n} harus punya proses`);
    assert.ok(Array.isArray(s.process.commands), `step ${n} proses.commands harus array`);
    assert.ok(Array.isArray(s.process.rules) && s.process.rules.length > 0, `step ${n} proses.rules tidak boleh kosong`);
    assert.ok(['PASS', 'SKIPPED'].includes(s.status), `step ${n} harus PASS/SKIPPED, dapat ${s.status}`);
  }
  const s2 = readStep(runDir, 2, 'parse');
  assert.equal(s2.status, 'SKIPPED', 'parse dilewati bila --confirm diberikan');
  const s3 = readStep(runDir, 3, 'stack');
  assert.deepEqual(s3.output.core, ['static-site']);
  const s5 = readStep(runDir, 7, 'contract');
  assert.ok(s5.output.directionApplied, 'kontrak harus punya directionApplied dari apply-direction');
  assert.ok(!existsSync(join(runDir, 'step-8-build.json')), 'harus berhenti di --stop-after contract');
});

test('tool Pekerja A hilang tanpa override → BLOCKED, bukan lolos diam-diam', { timeout: 60000 }, (t) => {
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const interview = join(runsRoot, 'wawancara.txt');
  writeFileSync(interview, 'Nama bisnis: Bengkel Maju\n');
  const env = { ...process.env };
  delete env.ADES_TOOL_DIR;
  delete env.ADES_ORCHESTRATE;
  const r = spawnSync(process.execPath, [RUNNER, '--interview', interview, '--out', runsRoot, '--run-id', 't4'], { encoding: 'utf8', env });
  // Bila file Pekerja A sudah ada di clone ini, run tidak lagi BLOCKED
  // di parse — test menyesuaikan dengan keadaan repo yang sebenarnya.
  const runDir = join(runsRoot, 't4');
  const s2 = readStep(runDir, 2, 'parse');
  if (!existsSync(join(ROOT, 'scripts', 'parse-interview.mjs'))) {
    assert.equal(r.status, 11, `harus exit 11 BLOCKED: ${r.stdout}\n${r.stderr}`);
    assert.equal(s2.status, 'NOT_VERIFIED');
  } else {
    assert.ok([10, 11].includes(r.status));
  }
});

test('ades run: CLI meneruskan ke runner dan berhenti setelah parse', { timeout: 60000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const interview = join(toolDir, 'wawancara.txt');
  writeFileSync(interview, 'q-business-name: Bengkel Maju\nq-business-kind: bengkel motor\n');
  const r = spawnSync(process.execPath, [CLI, 'run', '--interview', interview, '--out', runsRoot, '--run-id', 't5'], { encoding: 'utf8', env: { ...process.env, ADES_TOOL_DIR: toolDir } });
  assert.equal(r.status, 10, `ades run harus exit 10: ${r.stdout}\n${r.stderr}`);
  assert.ok(existsSync(join(runsRoot, 't5', 'step-2-parse.json')));
});

test('draft tanpa --contract gagal di tahap contract (gate tidak dilonggarkan)', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--out', runsRoot, '--run-id', 't6', '--stop-after', 'contract', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir });
  assert.equal(r.status, 1, `draft mentah harus gagal di contract: ${r.stdout}\n${r.stderr}`);
  const s5 = readStep(join(runsRoot, 't6'), 7, 'contract');
  assert.equal(s5.status, 'FAIL');
  assert.match(JSON.stringify(s5.process.notes), /apply-direction/);
});

test('judge gagal 3 ronde lalu eskalasi (bukan lolos diam-diam)', { timeout: 120000 }, (t) => {
  const { toolDir, runsRoot } = makeWork(t, { orchestrateFail: true });
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--pin-hero', 'editorial-asymmetric', '--pin-type', 'fraunces-inter',
    '--out', runsRoot, '--run-id', 't7', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir, ADES_ORCHESTRATE: join(toolDir, 'orchestrate-fail.mjs') });
  assert.equal(r.status, 1, `harus exit 1 ESCALATED: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't7');
  const s7 = readStep(runDir, 9, 'judge');
  assert.equal(s7.status, 'FAIL');
  assert.equal(s7.rounds.length, 3, 'maksimal 3 ronde judge');
  assert.ok(s7.rounds.every((x) => x.judge?.verdict === 'FAIL'));
  assert.match(readFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), 'utf8'), /ESCALATED/);
  assert.ok(!existsSync(join(runDir, 'step-10-deploy.json')), 'tidak boleh lanjut ke deploy setelah eskalasi');
  assert.ok(!existsSync(join(runDir, 'HANDOVER.md')), 'tidak boleh ada handover setelah eskalasi');
});

test('intake: jawaban format "Q<n>:" terpetakan ke pertanyaan baku (REGRESI Fase 21)', async () => {
  const { parseInterviewAnswers } = await import('../scripts/run-pipeline.mjs');
  const { answers } = parseInterviewAnswers('Q1: Kopi Senja\nQ5: 0812-3456-7890\nQ23: tidak\n');
  assert.equal(answers.Q1, 'Kopi Senja');
  assert.equal(answers.Q5, '0812-3456-7890');
  assert.equal(answers.Q23, 'tidak');
});

test('direction: kontrak v15 + direction-v13 basi TIDAK dipakai ulang (REGRESI Fase 22 leg B)', { timeout: 60000 }, (t) => {
  // Jebakan nyata: di direktori kontrak live ada direction-v13.json
  // (Fraunces/Inter, paper #F6F4EE) sementara kontrak v15 membawa
  // directionApplied system-ui + paper #F5F5F5. Kode lama memakai
  // candidates[0] (direction-v* dulu) bila pin cocok — tanpa pin, file
  // apa pun cocok — sehingga arah basi menimpa kontrak v15 dan judge
  // gagal (cream-palette + overused-font). Aturan baru (Fase 22
  // Pekerja C): reuse HANYA bila file cocok dengan kontrak; bila tidak
  // cocok, fresh-deal dan penolakan dicatat di notes step-4.
  // Test ini memakai file live (kontrak + direction-v13) agar regresi
  // mengikat jebakan yang sebenarnya, bukan fixture.
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-reuse-stale', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-reuse-stale');
  const s4 = readStep(runDir, 4, 'direction');
  assert.equal(s4.status, 'PASS');
  assert.doesNotMatch(JSON.stringify(s4.process.decisions), /Reuse deal/, 'arah basi v13 tidak boleh dipakai ulang');
  assert.match(JSON.stringify(s4.process.notes), /Reuse DITOLAK/);
  assert.match(JSON.stringify(s4.process.notes), /paper kontrak #F5F5F5 vs direction #F6F4EE/);
  assert.match(JSON.stringify(s4.process.notes), /type tidak cocok/);
  // Fresh-deal, bukan salinan v13: paper dari brief (#F5F5F5, dipatok
  // brief — stabil apa pun seed/slug deal) dan tuple file direction
  // yang ditulis BUKAN tuple v13. Type/hero/momen fresh-deal TIDAK
  // di-assert: slug deal diturunkan dari nama direktori run (perilaku
  // lama direction.mjs — brief disalin ke runs/<id>/brief.json), jadi
  // deal segar bisa berbeda antar run-id.
  assert.equal(s4.output.deal?.palette?.tokens?.find((tok) => tok.name === 'paper')?.hex, '#F5F5F5');
  const dirFiles = readdirSync(join(runDir, 'direction')).filter((f) => f.endsWith('-direction.json'));
  assert.equal(dirFiles.length, 1, `harus ada tepat satu file direction hasil fresh-deal, dapat ${dirFiles}`);
  const fresh = JSON.parse(readFileSync(join(runDir, 'direction', dirFiles[0]), 'utf8'));
  assert.notEqual(fresh.historyTuple, 'registry-proof|editorial-asymmetric|scroll-progress');
  assert.notEqual(fresh.deal?.palette?.tokens?.find((tok) => tok.name === 'paper')?.hex, '#F6F4EE');
});

// Fixture reuse yang COCOK: salinan kontrak live + file direction yang
// deal-nya sama dengan directionApplied kontrak (token palet identik,
// families dari contract.type.families, hero + momen dari
// directionApplied.deal). SEMUA sumbu diturunkan dari kontrak live —
// JANGAN hardcode hero/momen: kontrak v15 (editorial-asymmetric +
// scroll-progress) berubah jadi v16 (evidence-strip +
// horizontal-gallery), dan fixture yang meng-hardcode v15 DITOLAK gate
// dengan benar. Dibangun dari kontrak live agar tetap cocok bila kontrak
// berubah.
function makeMatchingContractDir(t, base, { derivation = KALIMAS_BASELINE.derivation } = {}) {
  const siteDir = join(base, 'site');
  mkdirSync(siteDir, { recursive: true });
  const contract = JSON.parse(readFileSync(PILOT_CONTRACT, 'utf8'));
  copyFileSync(PILOT_CONTRACT, join(siteDir, 'visual-contract.json'));
  const applied = contract.directionApplied?.deal ?? {};
  const families = contract.type?.families ?? ['system-ui'];
  const face = families[0] ?? 'system-ui';
  const matching = {
    version: 1,
    slug: 'ades-landing-page',
    kind: 'service',
    deal: {
      palette: { id: 'pinned:ades-landing-page', tokens: contract.palette.tokens },
      typePairing: { id: face, display: face, text: face },
      hero: { id: applied.hero ?? contract.hero?.framing },
      moment: { id: applied.moment ?? (contract.moments ?? [])[0]?.id },
    },
    historyTuple: `pinned:ades-landing-page|${applied.hero}|${applied.moment}`,
    paletteIdForHistory: 'pinned:ades-landing-page',
  };
  // Fase 25: fixture reuse membawa derivation + axisCoverage agar gate
  // kelengkapan tahap 4 bisa berjalan. Derivation dipinjam dari baseline
  // Kalimas (bukti nyata dari repo, bukan karangan); yang diuji di sini
  // adalah reuse, bukan bukti fixture — coverage dihitung dengan fungsi
  // asli (computeAxisCoverage) dari derivation itu. Uji direction tipis
  // di bawah meneruskan derivation yang dipangkas lewat opsi ini.
  matching.referenceLearnings = { selected: [{ brand: 'airbnb' }, { brand: 'apple' }, { brand: 'starbucks' }] };
  matching.referenceDerivedDeal = { version: 1, derivation };
  matching.axisCoverage = computeAxisCoverage(matching);
  writeFileSync(join(siteDir, 'direction-matching.json'), `${JSON.stringify(matching, null, 2)}\n`);
  return join(siteDir, 'visual-contract.json');
}

test('direction: file direction yang COCOK dengan kontrak dipakai ulang (REGRESI Fase 22)', { timeout: 60000 }, (t) => {
  const { base, runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const contractPath = makeMatchingContractDir(t, base);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', contractPath,
    '--out', runsRoot, '--run-id', 't-reuse-ok', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-reuse-ok');
  const s4 = readStep(runDir, 4, 'direction');
  assert.equal(s4.status, 'PASS');
  assert.match(JSON.stringify(s4.process.decisions), /Reuse deal/);
  // Nilai yang diharapkan diturunkan dari kontrak live (bukan hardcode):
  // reuse menyalin file fixture apa adanya, jadi output deal harus sama
  // dengan directionApplied kontrak live.
  const live = JSON.parse(readFileSync(PILOT_CONTRACT, 'utf8'));
  const applied = live.directionApplied?.deal ?? {};
  assert.equal(s4.output.deal?.typePairing?.id, (live.type?.families ?? ['system-ui'])[0]);
  assert.equal(s4.output.deal?.palette?.tokens?.find((tok) => tok.name === 'paper')?.hex, (live.palette?.tokens ?? []).find((tok) => tok.name === 'paper')?.hex);
  assert.equal(s4.output.deal?.hero?.id, applied.hero);
  assert.equal(s4.output.deal?.moment?.id, applied.moment);
  assert.ok(existsSync(join(runDir, 'direction', 'ades-landing-page-direction.json')), 'file direction reuse harus disalin ke run dir');
});

test('direction: pin operator yang tidak cocok dengan file reuse MENOLAK reuse (REGRESI Fase 22)', { timeout: 60000 }, (t) => {
  // Fixture yang sama dengan test reuse-ok, tapi operator mem-pin type
  // fraunces-inter — pin tidak cocok dengan file reuse (system-ui) —
  // maka reuse DITOLAK dan fresh-deal menerapkan pin tersebut.
  const { base, runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const contractPath = makeMatchingContractDir(t, base);
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', contractPath,
    '--pin-type', 'fraunces-inter',
    '--out', runsRoot, '--run-id', 't-reuse-pin', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-reuse-pin');
  const s4 = readStep(runDir, 4, 'direction');
  assert.equal(s4.status, 'PASS');
  assert.doesNotMatch(JSON.stringify(s4.process.decisions), /Reuse deal/, 'pin yang tidak cocok harus menolak reuse');
  assert.match(JSON.stringify(s4.process.notes), /pin operator menolak reuse/);
  assert.match(JSON.stringify(s4.process.notes), /--pin-type fraunces-inter != deal typePairing system-ui/);
  assert.equal(s4.output.deal?.typePairing?.id, 'fraunces-inter', 'fresh-deal harus menerapkan pin operator');
});

// ---------------------------------------------------------------------------
// Fase 25 (Pekerja C): gate kelengkapan direction di akhir tahap 4.

test('direction: direction tipis yang COCOK dengan kontrak DIHENTIKAN gate kelengkapan sebelum design-preview (Fase 25)', { timeout: 60000 }, (t) => {
  // Fixture reuse yang deal-nya cocok (jadi reuse lolos), tapi
  // derivation-nya tipis: tanpa layout-grid + layout-spacing → grid dan
  // ritme gap. Gate tahap 4 harus menghentikan run (ESCALATED, exit 1)
  // SEBELUM design-preview — direction tipis tidak boleh sampai ke
  // tangan operator di design gate.
  const { base, runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const thinDerivation = KALIMAS_BASELINE.derivation.filter((e) =>
    ['canvas', 'palette', 'type', 'hero', 'moment', 'layout-composition'].includes(e.axis));
  const contractPath = makeMatchingContractDir(t, base, { derivation: thinDerivation });
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', contractPath,
    '--out', runsRoot, '--run-id', 't-thin-direction',
  ]);
  assert.equal(r.status, 1, `harus exit 1 ESCALATED: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-thin-direction');
  const s4 = readStep(runDir, 4, 'direction');
  assert.equal(s4.status, 'FAIL');
  assert.equal(s4.output.completenessGate.pass, false);
  assert.match(s4.output.completenessGate.failures.join('; '), /sumbu inti grid/);
  assert.match(s4.output.completenessGate.failures.join('; '), /sumbu inti ritme/);
  assert.ok(!existsSync(join(runDir, 'step-5-design-preview.json')), 'tidak boleh lanjut ke design-preview');
  assert.ok(!existsSync(join(runDir, 'design-preview', 'design-board.html')), 'tidak boleh ada design board');
  const summary = readFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), 'utf8');
  assert.match(summary, /ESCALATED/);
  assert.match(summary, /kelengkapan direction/);
});

test('direction: Kalimas lolos gate kelengkapan tahap 4 (Fase 25, skor Fase 27)', { timeout: 60000 }, (t) => {
  // Proof input Kalimas (brief + kontrak yang sudah dilengkapi operator):
  // fresh-deal dari brief harus lolos gate tahap 4 (skor 8/8 Fase 27 —
  // komposisi, grid, ritme, tipografi, anatomi, imagery, densitas
  // sourced; motion fallback-corpus; 0 gap) dan berhenti di
  // --stop-after direction (exit 12).
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const brief = join(ROOT, 'runs', 'proof-input', 'brief-confirmed.json');
  const contract = join(ROOT, 'runs', 'proof-input', 'contract', 'visual-contract.json');
  assert.ok(existsSync(brief) && existsSync(contract), 'proof input Kalimas harus ada di runs/proof-input/');
  const r = runPipeline([
    '--confirm', brief, '--contract', contract,
    '--out', runsRoot, '--run-id', 't-kalimas-gate', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-kalimas-gate');
  const s4 = readStep(runDir, 4, 'direction');
  assert.equal(s4.status, 'PASS');
  assert.equal(s4.output.completenessGate.pass, true);
  assert.equal(s4.output.completenessGate.score, 8);
  assert.deepEqual(s4.output.completenessGate.gaps, []);
  assert.deepEqual(s4.output.completenessGate.defaults, []);
  assert.equal(s4.output.completenessGate.catalogOptIn, false);
});

// ---------------------------------------------------------------------------
// Fase 23 (Tugas A.3): --local-first.
// STUB orkestrator perekam: menulis qa/orchestration.json + mencatat
// tiap pemanggilan ke ADES_ORCH_CALLS_FILE. Mode via ADES_ORCH_STUB_MODE:
//   default: full#1 FAIL (wdg), partial PASS, full#2+ PASS.
//   escalate-first: full#1 FAIL tanpa stage gagal (eskalasi non-review),
//     full#2 FAIL (wdg), partial PASS, full#3+ PASS.
// Bukan scripts/orchestrate.mjs asli.
const ORCHESTRATE_RECORD_STUB = `#!/usr/bin/env node
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const site = process.argv[2];
const args = process.argv.slice(3);
const roundIdx = args.indexOf('--round');
const round = roundIdx >= 0 ? Number(args[roundIdx + 1]) : 1;
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1].split(',') : null;
const callsFile = process.env.ADES_ORCH_CALLS_FILE;
const mode = process.env.ADES_ORCH_STUB_MODE || 'default';
const prev = existsSync(callsFile) ? readFileSync(callsFile, 'utf8').split('\\n').filter(Boolean) : [];
const fullCalls = prev.filter((l) => JSON.parse(l).only === null).length;
appendFileSync(callsFile, JSON.stringify({ round, only }) + '\\n');
mkdirSync(join(site, 'qa'), { recursive: true });
const pass = (results) => ({ tool: 'STUB orchestrate-record', verdict: 'PASS', escalations: [], review: { verdict: 'PASS', results } });
const fail = (results, escalations) => ({ tool: 'STUB orchestrate-record', verdict: 'FAIL', escalations, review: { verdict: 'FAIL', results } });
let report;
if (only) {
  report = pass(only.map((s) => ({ stage: s, status: 'pass' })));
} else if (mode === 'escalate-first' && fullCalls === 0) {
  report = fail([{ stage: 'wdg', status: 'pass' }, { stage: 'slop-id', status: 'pass' }], ['STUB: eskalasi non-review (bukan dari stage)']);
} else if (fullCalls === 0) {
  report = fail([{ stage: 'wdg', status: 'fail' }, { stage: 'slop-id', status: 'pass' }], []);
} else if (mode === 'escalate-first' && fullCalls === 1) {
  report = fail([{ stage: 'wdg', status: 'fail' }, { stage: 'slop-id', status: 'pass' }], []);
} else {
  report = pass([{ stage: 'wdg', status: 'pass' }, { stage: 'slop-id', status: 'pass' }]);
}
writeFileSync(join(site, 'qa', 'orchestration.json'), JSON.stringify(report, null, 2) + '\\n');
console.log('STUB ORCHESTRATE ' + report.verdict + (only ? ' only=' + only.join(',') : ' full'));
process.exit(report.verdict === 'PASS' ? 0 : 1);
`;

function makeRecordStub(t, toolDir) {
  writeFileSync(join(toolDir, 'orchestrate-record.mjs'), ORCHESTRATE_RECORD_STUB);
  return join(toolDir, 'orchestrate-record.mjs');
}

test('--local-first: ronde 2 hanya stage gagal; judge penuh akhir tetap jalan dan lolos', { timeout: 180000 }, (t) => {
  const { toolDir, runsRoot, base } = makeWork(t);
  const stub = makeRecordStub(t, toolDir);
  const callsFile = join(base, 'orch-calls.jsonl');
  writeFileSync(callsFile, '');
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--pin-hero', 'editorial-asymmetric', '--pin-type', 'fraunces-inter',
    '--out', runsRoot, '--run-id', 't-local-first', '--local-first', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir, ADES_ORCHESTRATE: stub, ADES_ORCH_CALLS_FILE: callsFile });
  assert.equal(r.status, 0, `harus exit 0 PASS: ${r.stdout}\n${r.stderr}`);
  const s7 = readStep(join(runsRoot, 't-local-first'), 9, 'judge');
  assert.equal(s7.status, 'PASS');
  assert.equal(s7.input.localFirst, true);
  assert.equal(s7.rounds.length, 3, 'ronde 1 penuh gagal, ronde 2 parsial lolos, ronde 3 penuh bukti akhir');
  assert.equal(s7.rounds[0].kind, 'full');
  assert.equal(s7.rounds[0].judge.verdict, 'FAIL');
  assert.equal(s7.rounds[1].kind, 'partial');
  assert.deepEqual(s7.rounds[1].only, ['wdg'], 'ronde 2 hanya menjalankan stage yang gagal');
  assert.equal(s7.rounds[1].judge.verdict, 'PASS');
  assert.equal(s7.rounds[2].kind, 'full', 'judge penuh akhir TIDAK boleh dilewati');
  assert.equal(s7.rounds[2].judge.verdict, 'PASS');
  const calls = readFileSync(callsFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert.deepEqual(calls.map((c) => c.only), [null, ['wdg'], null]);
  assert.ok(existsSync(join(runsRoot, 't-local-first', 'HANDOVER.md')), 'handover harus ditulis setelah judge penuh lolos');
});

test('--local-first: ronde parsial lolos di ronde terakhir tanpa judge penuh -> eskalasi', { timeout: 180000 }, (t) => {
  const { toolDir, runsRoot, base } = makeWork(t);
  const stub = makeRecordStub(t, toolDir);
  const callsFile = join(base, 'orch-calls.jsonl');
  writeFileSync(callsFile, '');
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--pin-hero', 'editorial-asymmetric', '--pin-type', 'fraunces-inter',
    '--out', runsRoot, '--run-id', 't-local-first-noproof', '--local-first', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir, ADES_ORCHESTRATE: stub, ADES_ORCH_CALLS_FILE: callsFile, ADES_ORCH_STUB_MODE: 'escalate-first' });
  assert.equal(r.status, 1, `harus exit 1 ESCALATED (tanpa bukti akhir): ${r.stdout}\n${r.stderr}`);
  const s7 = readStep(join(runsRoot, 't-local-first-noproof'), 9, 'judge');
  assert.equal(s7.status, 'FAIL');
  assert.equal(s7.rounds.length, 3);
  assert.equal(s7.rounds[1].kind, 'full', 'gagal non-review di ronde 1 -> ronde 2 tetap penuh');
  assert.equal(s7.rounds[2].kind, 'partial');
  assert.equal(s7.rounds[2].judge.verdict, 'PASS');
  assert.match(JSON.stringify(s7.process.notes), /tanpa bukti akhir/);
  assert.ok(!existsSync(join(runsRoot, 't-local-first-noproof', 'HANDOVER.md')), 'tidak boleh ada handover tanpa judge penuh');
});

test('tanpa --local-first perilaku lama tidak berubah (ronde 2 tetap penuh)', { timeout: 180000 }, (t) => {
  const { toolDir, runsRoot, base } = makeWork(t);
  const stub = makeRecordStub(t, toolDir);
  const callsFile = join(base, 'orch-calls.jsonl');
  writeFileSync(callsFile, '');
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--pin-hero', 'editorial-asymmetric', '--pin-type', 'fraunces-inter',
    '--out', runsRoot, '--run-id', 't-no-local-first', '--design-approved',
  ], { ADES_TOOL_DIR: toolDir, ADES_ORCHESTRATE: stub, ADES_ORCH_CALLS_FILE: callsFile });
  assert.equal(r.status, 0, `harus exit 0 PASS: ${r.stdout}\n${r.stderr}`);
  const s7 = readStep(join(runsRoot, 't-no-local-first'), 9, 'judge');
  assert.equal(s7.rounds.length, 2, 'tanpa flag: ronde 1 penuh gagal, ronde 2 penuh lolos');
  assert.ok(s7.rounds.every((x) => x.kind === 'full'));
  const calls = readFileSync(callsFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert.deepEqual(calls.map((c) => c.only), [null, null]);
});

// ---------------------------------------------------------------------------
// Fase 27 (Pekerja 2): check jarak direction di akhir tahap 4 (4c).
//
// Latar: Kopi Kertajaya menurunkan deal identik Kalimas dan lolos semua
// gate sampai gate ronde 1 menolak board-nya. Check jarak membandingkan
// NILAI deal (bukan slug) terhadap baseline Kalimas + file direction
// ronde sebelumnya; terlalu dekat → step-4 FAIL + ESCALATED (exit 1)
// sebelum design-preview. Urutan: SETELAH gate kelengkapan — direction
// tipis gagal di kelengkapan dulu (test Fase 25 di atas tidak berubah).

const KOPI_BRIEF = join(ROOT, 'runs', 'proof-coffee-gate', 'brief.json');
const KOPI_DIRECTION = join(ROOT, 'runs', 'proof-coffee-gate', 'direction', 'proof-coffee-gate-direction.json');

test('direction: deal terlalu dekat dengan Kalimas DIHENTIKAN check jarak sebelum design-preview (Fase 27)', { timeout: 60000 }, (t) => {
  // Brief Kopi yang sebenarnya (runs/proof-coffee-gate/brief.json):
  // fresh-deal-nya terlalu dekat dengan baseline Kalimas (jarak < 4
  // sumbu — tercatat 0 pada derivasi Fase 26, 2 pada derivasi Fase 27
  // pekerja 1 yang sedang berjalan; yang diikat di sini adalah
  // ambangnya, bukan angka persisnya, agar test tidak rapuh terhadap
  // perbaikan derivasi yang sah).
  assert.ok(existsSync(KOPI_BRIEF), 'brief Kopi harus ada di runs/proof-coffee-gate/');
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const r = runPipeline([
    '--confirm', KOPI_BRIEF,
    '--out', runsRoot, '--run-id', 't-distance-kopi', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 1, `harus exit 1 ESCALATED: ${r.stdout}\n${r.stderr}`);
  const runDir = join(runsRoot, 't-distance-kopi');
  const s4 = readStep(runDir, 4, 'direction');
  assert.equal(s4.status, 'FAIL');
  assert.equal(s4.output.completenessGate.pass, true, 'gate kelengkapan lolos dulu — yang menggagalkan adalah jarak');
  assert.equal(s4.output.distanceGate.pass, false);
  assert.equal(s4.output.distanceGate.status, 'fail');
  assert.equal(s4.output.distanceGate.threshold, 4);
  assert.ok(s4.output.distanceGate.minDistance < 4, `jarak harus < ambang 4, dapat ${s4.output.distanceGate.minDistance}`);
  assert.equal(s4.output.distanceGate.newIdentity, 'kopi-kertajaya');
  assert.match(s4.output.distanceGate.failures.join('; '), /kalimas-baseline/);
  assert.match(JSON.stringify(s4.process.notes), /Check jarak FAIL/);
  assert.ok(!existsSync(join(runDir, 'step-5-design-preview.json')), 'tidak boleh lanjut ke design-preview');
  assert.ok(!existsSync(join(runDir, 'design-preview', 'design-board.html')), 'tidak boleh ada design board');
  const summary = readFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), 'utf8');
  assert.match(summary, /ESCALATED/);
  assert.match(summary, /jarak direction/);
  assert.match(summary, /distanceGate/);
});

test('direction: deal yang cukup beda (Pilot) LOLOS check jarak dan lanjut (Fase 27)', { timeout: 60000 }, (t) => {
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const r = runPipeline([
    '--confirm', PILOT_BRIEF, '--contract', PILOT_CONTRACT,
    '--out', runsRoot, '--run-id', 't-distance-pilot', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const s4 = readStep(join(runsRoot, 't-distance-pilot'), 4, 'direction');
  assert.equal(s4.status, 'PASS');
  assert.equal(s4.output.distanceGate.pass, true);
  assert.equal(s4.output.distanceGate.status, 'pass');
  assert.ok(s4.output.distanceGate.minDistance >= 4, `jarak Pilot vs Kalimas harus >= 4, dapat ${s4.output.distanceGate.minDistance}`);
  assert.match(JSON.stringify(s4.process.notes), /Check jarak PASS/);
});

test('direction: Kalimas sendiri LOLOS check jarak sebagai NOT_APPLICABLE (Fase 27)', { timeout: 60000 }, (t) => {
  // Proof input Kalimas: fresh-deal-nya ADALAH baseline — satu-satunya
  // pendahulu adalah dirinya sendiri, jadi check tercatat
  // NOT_APPLICABLE (lolos dengan alasan), bukan FAIL.
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const brief = join(ROOT, 'runs', 'proof-input', 'brief-confirmed.json');
  const contract = join(ROOT, 'runs', 'proof-input', 'contract', 'visual-contract.json');
  assert.ok(existsSync(brief) && existsSync(contract), 'proof input Kalimas harus ada di runs/proof-input/');
  const r = runPipeline([
    '--confirm', brief, '--contract', contract,
    '--out', runsRoot, '--run-id', 't-distance-kalimas', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 12, `harus exit 12 STOPPED_AT: ${r.stdout}\n${r.stderr}`);
  const s4 = readStep(join(runsRoot, 't-distance-kalimas'), 4, 'direction');
  assert.equal(s4.status, 'PASS');
  assert.equal(s4.output.distanceGate.pass, true);
  assert.equal(s4.output.distanceGate.status, 'not_applicable');
  assert.equal(s4.output.distanceGate.newIdentity, 'pangkas-kalimas');
  assert.ok(s4.output.distanceGate.predecessors.every((p) => p.skippedAsSelf));
  assert.match(JSON.stringify(s4.process.notes), /NOT_APPLICABLE/);
});

test('direction: gate-round 2 membandingkan juga file direction ronde sebelumnya (Fase 27)', { timeout: 60000 }, (t) => {
  // Run ronde 1 (palsu tapi dari file nyata): direktori run berisi
  // direction Kopi yang ditolak + brief Kopi. Ronde 2 dengan brief
  // yang sama harus gagal — bukan hanya vs baseline, tapi juga vs
  // ronde 1 (deal yang diulang tanpa perubahan).
  assert.ok(existsSync(KOPI_BRIEF) && existsSync(KOPI_DIRECTION), 'file Kopi harus ada di runs/proof-coffee-gate/');
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const prevDir = join(runsRoot, 't-distance-prev');
  mkdirSync(join(prevDir, 'direction'), { recursive: true });
  copyFileSync(KOPI_DIRECTION, join(prevDir, 'direction', 't-distance-prev-direction.json'));
  copyFileSync(KOPI_BRIEF, join(prevDir, 'brief.json'));
  const r = runPipeline([
    '--confirm', KOPI_BRIEF,
    '--out', runsRoot, '--run-id', 't-distance-round2', '--gate-round', '2', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 1, `harus exit 1 ESCALATED: ${r.stdout}\n${r.stderr}`);
  const s4 = readStep(join(runsRoot, 't-distance-round2'), 4, 'direction');
  assert.equal(s4.status, 'FAIL');
  assert.equal(s4.output.distanceGate.pass, false);
  assert.equal(s4.output.distanceGate.gateRound, 2);
  const prev = s4.output.distanceGate.predecessors.find((p) => p.label.startsWith('previous:'));
  assert.ok(prev, 'file ronde sebelumnya harus masuk daftar pendahulu');
  assert.ok(prev.distance < 4, `jarak vs ronde 1 harus < 4, dapat ${prev.distance}`);
  assert.match(s4.output.distanceGate.failures.join('; '), /previous:/);
  assert.ok(s4.output.distanceGate.previousRoundFiles.length >= 1);
});

test('direction: gate-round 2 tanpa file ronde sebelumnya BUKAN fail-closed — hanya baseline dibandingkan, dicatat di note (Fase 27 integrasi)', { timeout: 60000 }, (t) => {
  // runsRoot sementara yang kosong: tidak ada run lain yang bisa jadi
  // ronde sebelumnya. Putusan integrasi Fase 27 (membatalkan aturan
  // fail-closed pekerja 2): ketidakadaan file bukan bukti kesamaan —
  // tidak ada invarian bahwa ronde sebelumnya tinggal di --out yang
  // sama, dan fail-closed membuat batas ronde gate (Fase 23) tidak
  // pernah tercapai. Yang dibandingkan hanya baseline Kalimas;
  // ketidakadaan file dicatat transparan di note, bukan lolos diam-diam.
  // Untuk brief Kopi, hasilnya tetap FAIL — karena jarak vs baseline
  // hanya 3 (< 4; Fase 28 Pekerja A: hero Kopi kini editorial-asymmetric,
  // jarak naik 2 -> 3 dari aksen + grid + hero), bukan karena file hilang.
  const { runsRoot } = makeWork(t, { questions: false, parse: false, stack: false });
  const r = runPipeline([
    '--confirm', KOPI_BRIEF,
    '--out', runsRoot, '--run-id', 't-distance-round2-missing', '--gate-round', '2', '--stop-after', 'direction',
  ]);
  assert.equal(r.status, 1, `harus exit 1 ESCALATED: ${r.stdout}\n${r.stderr}`);
  const s4 = readStep(join(runsRoot, 't-distance-round2-missing'), 4, 'direction');
  assert.equal(s4.status, 'FAIL');
  assert.equal(s4.output.distanceGate.pass, false);
  assert.equal(s4.output.distanceGate.minDistance, 3, 'jarak vs baseline saja (tanpa pendahulu ronde); Fase 28: hero Kopi editorial-asymmetric menaikkan jarak 2 -> 3');
  assert.deepEqual(s4.output.distanceGate.previousRoundFiles, []);
  assert.match(s4.output.distanceGate.failures.join('; '), /kalimas-baseline/);
  assert.doesNotMatch(s4.output.distanceGate.failures.join('; '), /tidak ditemukan/);
  assert.match(s4.output.distanceGate.note ?? '', /tidak ada file direction ronde sebelumnya/);
});

test('findPreviousRoundDirections: hanya run situs yang sama yang ditemukan; run lain + run sendiri dilewati', (t) => {
  const { base } = makeWork(t);
  const runsRoot = join(base, 'runs');
  mkdirSync(runsRoot, { recursive: true });
  const writeRun = (id, { slug, paletteId, business, corrupt = false } = {}) => {
    const dir = join(runsRoot, id);
    mkdirSync(join(dir, 'direction'), { recursive: true });
    if (business) writeFileSync(join(dir, 'brief.json'), JSON.stringify({ business: { shortName: business } }));
    writeFileSync(join(dir, 'direction', `${id}-direction.json`),
      corrupt ? '{ rusak' : JSON.stringify({ slug, deal: { palette: { id: paletteId, tokens: [] }, hero: { id: 'h' }, moment: { id: 'm' } } }));
    return dir;
  };
  writeRun('round-1', { slug: 'round-1', paletteId: 'ref-derived:kopi-kertajaya', business: 'Kopi Kertajaya' });
  writeRun('other-site', { slug: 'other-site', paletteId: 'ref-derived:toko-lain', business: 'Toko Lain' });
  writeRun('corrupt', { slug: 'corrupt', paletteId: 'ref-derived:kopi-kertajaya', business: 'Kopi Kertajaya', corrupt: true });
  const current = join(runsRoot, 'round-2');
  mkdirSync(join(current, 'direction'), { recursive: true });
  writeFileSync(join(current, 'direction', 'round-2-direction.json'), JSON.stringify({ slug: 'round-2', deal: { palette: { id: 'ref-derived:kopi-kertajaya', tokens: [] } } }));
  const found = findPreviousRoundDirections(runsRoot, current, {
    slug: 'round-2', dealIdentity: 'kopi-kertajaya', businessName: 'Kopi Kertajaya',
  });
  assert.deepEqual(found.map((f) => f.runId), ['round-1'], 'hanya ronde 1 situs yang sama; situs lain, file rusak, dan run sendiri dilewati');
  assert.deepEqual(findPreviousRoundDirections(join(base, 'tidak-ada'), current, {}), []);
});
