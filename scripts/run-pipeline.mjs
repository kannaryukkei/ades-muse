#!/usr/bin/env node
/**
 * run-pipeline.mjs — ADES-Muse Fase 21 (Pekerja B): runner pipeline
 * ujung-ke-ujung. Satu perintah menjalankan seluruh alur ADES dari
 * wawancara sampai handover, dengan titik konfirmasi operator yang
 * tidak bisa dilewati diam-diam dan laporan 3 hal (INPUT / OUTPUT /
 * PROSES) untuk SETIAP tahap.
 *
 * Urutan tahap:
 *   1. intake     — baca jawaban wawancara atas DAFTAR PERTANYAAN BAKU
 *                   (data/interview-questions.json, Pekerja A); laporan
 *                   INPUT mencatat pertanyaan mana yang dijawab dan mana
 *                   yang kosong — yang kosong dicatat, tidak ditebak.
 *   2. parse      — scripts/parse-interview.mjs (Pekerja A) -> brief.json
 *                   + daftar pertanyaan klarifikasi, lalu BERHENTI.
 *                   Lanjut HANYA dengan --confirm <brief yang sudah
 *                   dikonfirmasi operator>.
 *   3. stack      — scripts/stack-resolve.mjs (Pekerja A) -> stack.json
 *   4. direction  — scripts/direction.mjs (deal D1, seeded dari brief),
 *                   lalu gate kelengkapan direction (Fase 25, Pekerja C):
 *                   scripts/qa-direction-completeness.mjs /
 *                   evaluateDirectionCompleteness — sumbu inti wajib
 *                   sourced/fallback-corpus; FAIL → ESCALATED (exit 1)
 *                   SEBELUM design-preview. Direction tipis tidak boleh
 *                   sampai ke tangan operator di design gate (operator
 *                   menilai DESAIN, bukan mengaudit kekayaan data) dan
 *                   build tidak boleh mulai dari direction yang tidak
 *                   bisa men-drive bentuk distinct.
 *   5. design-preview — scripts/design-preview.mjs (Fase 23 Tugas B):
 *                   design-board.html statis dari direction — tulang
 *                   (komposisi/grid/ritme/hero/tipe/palet), bukan situs.
 *   6. gate        — gate operator (Fase 23 Tugas B): BERHENTI dengan
 *                   exit 13 AWAITING_DESIGN_APPROVAL. Lanjut HANYA
 *                   dengan --design-approved (eksplisit). Tolak ->
 *                   iterasi direction -> preview baru; maks 3 ronde
 *                   gate lalu eskalasi (desain tidak disetujui).
 *                   Gate ini veto go/no-go ("layak dibangun atau
 *                   tidak"), BUKAN penyetir arah — arah tetap dari
 *                   referensi.
 *   7. contract   — draft dari brief (ades brief) ATAU kontrak yang
 *                   sudah dilengkapi operator (--contract), lalu
 *                   scripts/apply-direction.mjs (directionApplied).
 *                   Draft mentah TIDAK PERNAH lolos validasi
 *                   apply-direction: TODO (hero.copy.kind, sections,
 *                   destinasi CTA, aset foto) harus dilengkapi operator
 *                   dulu — itu bagian dari titik konfirmasi, bukan
 *                   sesuatu yang runner karang sendiri.
 *   8. build      — ades build --validate (compiler yang sudah ada)
 *   9. judge      — scripts/orchestrate.mjs (orkestrator wajib Fase 18);
 *                   FAIL -> kembali ke build, maks 3 ronde, lalu eskalasi.
 *                   --local-first (Fase 23): ronde perbaikan (>1) hanya
 *                   menjalankan stage yang gagal di ronde sebelumnya
 *                   (--only); SETELAH semua yang gagal lolos, judge
 *                   penuh (13 stage) TETAP dijalankan sekali sebagai
 *                   bukti akhir — judge akhir tidak bisa dilewati. Bila
 *                   ronde habis sebelum judge penuh itu jalan, run
 *                   dieskalasi (bukan lolos).
 *   10. deploy     — artefak siap deploy + ringkasan (tanpa URL karangan)
 *   11. handover   — paket handover; 7 gap menjual dicatat sebagai
 *                   langkah MANUAL operator, bukan modul palsu.
 *
 * Antarmuka yang diasumsikan dari Pekerja A (belum ada saat runner ini
 * ditulis — diverifikasi: scripts/parse-interview.mjs,
 * scripts/stack-resolve.mjs, dan data/stack-decisions.json TIDAK ADA
 * di clone ini pada 13 Des 2026; lihat step report bila tool tidak
 * ditemukan):
 *   node scripts/parse-interview.mjs <interview.txt> --out <brief.json>
 *   node scripts/stack-resolve.mjs <brief.json> --out <stack.json>
 *   stack.json: { core: [...], modules: [...], off: [...] }
 * Bila antarmuka asli Pekerja A berbeda, koordinator menyesuaikan
 * pemanggilan di STAGE 2 dan 3 saja — tahap lain tidak berubah.
 *
 * Test hook (HANYA untuk test, dicatat eksplisit di laporan):
 *   ADES_TOOL_DIR=<dir>        — pakai parse-interview.mjs /
 *                                stack-resolve.mjs dari <dir> itu
 *                                (stub test); step report menandai
 *                                stub:true dan run ditandai STUBBED.
 *   ADES_ORCHESTRATE=<path>    — pakai script orkestrator dari <path>
 *                                itu (stub test); dicatat sama.
 * Tanpa env itu, tool yang hilang = tahap NOT_VERIFIED dan run
 * BLOCKED (exit 11) — tidak pernah lolos diam-diam.
 *
 * Exit codes: 0 PASS (handover tertulis) · 1 FAIL/ESCALATED ·
 *   2 usage error · 10 AWAITING_CONFIRMATION (berhenti setelah parse) ·
 *   11 BLOCKED (tool wajib tidak ada / input tidak valid) ·
 *   12 STOPPED_AT (--stop-after, untuk inspeksi/test) ·
 *   13 AWAITING_DESIGN_APPROVAL (berhenti di gate desain — lanjut
 *   hanya dengan --design-approved; >3 ronde gate = eskalasi, exit 1).
 *
 * Laporan: runs/<id>/step-N-<nama>.json (INPUT/OUTPUT/PROSES per tahap)
 *   + runs/<id>/OPERATOR_SUMMARY.md (ringkasan manusiawi per run).
 * Node stdlib only, zero dependencies.
 *
 * Usage:
 *   node scripts/run-pipeline.mjs --interview <file.txt> [--out <runs-dir>] [--run-id <id>] [--stop-after <tahap>]
 *   node scripts/run-pipeline.mjs --confirm <brief.json> [--contract <visual-contract.json>] [--interview <file.txt>] [--pin-hero <id>] [--out <runs-dir>] [--run-id <id>] [--stop-after <tahap>] [--local-first] [--design-approved] [--gate-round <n>] [--live-preview]
 *   (atau: ades run --interview <file> [--confirm <brief>] [--contract <kontrak>] [--out <dir>])
 *   --local-first: ronde perbaikan judge (>1) hanya menjalankan stage yang gagal
 *   di ronde sebelumnya; setelah semua yang gagal lolos, judge penuh tetap
 *   dijalankan sekali sebagai bukti akhir (Fase 23).
 *   --design-approved: loloskan gate desain (tahap 6) — persetujuan operator
 *   atas design-board.html. Tanpa flag ini pipeline BERHENTI di gate (exit 13).
 *   --gate-round <n>: ronde gate ke-n (default 1); n > 3 tanpa approval = eskalasi.
 *   --live-preview: salin design-board.html ke examples/design-previews/<slug>/
 *   agar bisa di-push ke Pages dan dinilai operator di HP.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { directionMatchesContract, evaluateDirectionCompleteness } from './direction.mjs';
import { dealIdentity, evaluateDirectionDistance, MIN_DIFFERENT_AXES } from './qa-direction-distance.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');
const ADES_CLI = join(REPO_ROOT, 'bin', 'ades.mjs');
const MAX_JUDGE_ROUNDS = 3;
const MAX_GATE_ROUNDS = 3;

export const STAGES = [
  'intake', 'parse', 'stack', 'direction', 'design-preview', 'gate',
  'contract', 'build', 'judge', 'deploy', 'handover',
];

/** 7 gap menjual (Fase 20/21): tidak ada modulnya — langkah MANUAL operator. */
export const SELLING_GAPS = [
  { id: 'crm-pipeline', name: 'CRM & pipeline', manual: 'Catat lead di CRM/spreadsheet operator (nama, kontak, sumber, status); tidak ada modul CRM di ADES — jangan klaim ada.' },
  { id: 'penawaran-paket', name: 'Penawaran / paket', manual: 'Susun penawaran & paket harga dari brief + stack.json (core vs modul); kirim manual ke klien; harga di situs harus sama dengan penawaran.' },
  { id: 'portofolio-testimoni', name: 'Portofolio / testimoni nyata', manual: 'Minta izin tertulis klien sebelum memakai nama/logo/testimoni mereka; tanpa izin, tampilkan label "Contoh — ilustrasi, bukan klien nyata". Jangan karang testimoni.' },
  { id: 'komunikasi-klien', name: 'Komunikasi klien', manual: 'Balas brief/klarifikasi lewat kanal yang disepakati (WA +62 812-4602-7946 untuk Pilot 1); simpan jejak persetujuan operator per tahap.' },
  { id: 'closing-kontrak-bayar', name: 'Closing / kontrak / bayar', manual: 'Tutup kesepakatan dengan kontrak + pembayaran di luar ADES; ADES tidak memproses pembayaran dan tidak boleh mengklaim sudah dibayar.' },
  { id: 'manajemen-revisi', name: 'Manajemen revisi', manual: 'Hitung revisi terhadap paket yang disepakati (Starter: 2 revisi); revisi di luar paket = penawaran baru, bukan jalan pintas build.' },
  { id: 'analitik-purna-jual', name: 'Analitik konversi & purna jual', manual: 'Pasang analitik & pantau konversi setelah deploy; tindak lanjut purna jual (perawatan, update) dicatat manual — bukan modul ADES.' },
];

function usage() {
  return `ades run — runner pipeline ujung-ke-ujung (Fase 21)

Usage:
  node scripts/run-pipeline.mjs --interview <file.txt> [--out <runs-dir>] [--run-id <id>] [--stop-after <tahap>]
  node scripts/run-pipeline.mjs --confirm <brief.json> [--interview <file.txt>] [--out <runs-dir>] [--run-id <id>] [--stop-after <tahap>]

Tahap: ${STAGES.join(' → ')}
Berhenti setelah parse bila belum ada --confirm (exit 10, AWAITING_CONFIRMATION).
Berhenti di gate desain bila belum ada --design-approved (exit 13, AWAITING_DESIGN_APPROVAL).
Akhir tahap 4 (direction) ada gate kelengkapan direction (Fase 25): sumbu inti
wajib sourced/fallback-corpus; gagal → ESCALATED (exit 1) sebelum design-preview.
Setelah gate kelengkapan lolos, ada check jarak direction (Fase 27):
direction baru wajib berbeda >= 4 sumbu bernilai dari deal sebelumnya
(baseline Kalimas + file direction ronde sebelumnya bila --gate-round > 1);
terlalu dekat → ESCALATED (exit 1). File ronde sebelumnya dicari di
direktori runs yang sama; bila tidak ditemukan, tunjuk dengan
--prev-direction <file> (boleh diulang).
Laporan per tahap: <out>/<id>/step-N-<nama>.json + OPERATOR_SUMMARY.md.
Exit: 0 PASS · 1 FAIL/ESCALATED · 2 usage · 10 menunggu konfirmasi · 11 BLOCKED · 12 STOPPED_AT · 13 menunggu persetujuan desain.`;
}

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--interview') opts.interview = argv[++i];
    else if (a === '--confirm') opts.confirm = argv[++i];
    else if (a === '--contract') opts.contract = argv[++i];
    else if (a === '--out') opts.out = argv[++i];
    else if (a === '--run-id') opts.runId = argv[++i];
    else if (a === '--stop-after') opts.stopAfter = argv[++i];
    else if (a === '--pin-palette') opts.pinPalette = argv[++i];
    else if (a === '--pin-hero') opts.pinHero = argv[++i];
    else if (a === '--pin-type') opts.pinType = argv[++i];
    else if (a === '--pin-moment') opts.pinMoment = argv[++i];
    else if (a === '--local-first') opts.localFirst = true;
    else if (a === '--design-approved') opts.designApproved = true;
    else if (a === '--gate-round') opts.gateRound = Number(argv[++i]);
    else if (a === '--prev-direction') (opts.prevDirection ??= []).push(argv[++i]);
    else if (a === '--live-preview') opts.livePreview = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else { console.error(`run-pipeline: argumen tidak dikenal: ${a}\n${usage()}`); process.exit(2); }
  }
  return opts;
}

function hashSeed(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h) % 100000;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function runCmd(cmd, args, { cwd = REPO_ROOT } = {}) {
  const res = spawnSync(cmd, args, { encoding: 'utf8', cwd });
  return {
    command: [cmd, ...args].join(' '),
    exitCode: res.status,
    stdout: (res.stdout ?? '').trim(),
    stderr: (res.stderr ?? '').trim(),
    error: res.error ? String(res.error) : null,
  };
}

/** Tool wajib: kanonik di scripts/, atau override test via ADES_TOOL_DIR. */
function resolveTool(name) {
  const overrideDir = process.env.ADES_TOOL_DIR;
  if (overrideDir) {
    const p = join(resolve(overrideDir), name);
    if (existsSync(p)) return { path: p, stub: true, source: `ADES_TOOL_DIR=${overrideDir} (override test)` };
  }
  const canonical = join(REPO_ROOT, 'scripts', name);
  if (existsSync(canonical)) return { path: canonical, stub: false, source: 'scripts/ (kanonik)' };
  return { path: canonical, stub: false, source: 'scripts/ (kanonik)', missing: true };
}

function resolveOrchestrate() {
  if (process.env.ADES_ORCHESTRATE) {
    const p = resolve(process.env.ADES_ORCHESTRATE);
    if (existsSync(p)) return { path: p, stub: true, source: `ADES_ORCHESTRATE=${p} (override test)` };
  }
  const canonical = join(REPO_ROOT, 'scripts', 'orchestrate.mjs');
  if (existsSync(canonical)) return { path: canonical, stub: false, source: 'scripts/orchestrate.mjs (kanonik, orkestrator wajib Fase 18)' };
  return { path: canonical, stub: false, source: 'scripts/orchestrate.mjs (kanonik)', missing: true };
}

/** Daftar pertanyaan wawancara baku (Pekerja A).
 * Antarmuka yang diasumsikan (file belum ada saat runner ini ditulis —
 * diverifikasi 13 Des 2026: data/interview-questions.json TIDAK ADA):
 *   data/interview-questions.json:
 *   { version, questions: [{ id, question, briefField, required }] }
 *   - id: mis. "q-business-name"; question: teks pertanyaan;
 *     briefField: field brief yang diisi jawaban ini (mis.
 *     "business.name"); required: true bila wajib dijawab.
 * File jawaban wawancara (teks atau JSON) memakai id yang sama:
 *   teks: satu baris per jawaban, "q-business-name: Bengkel Maju"
 *   JSON: { "answers": { "q-business-name": "Bengkel Maju" } }
 * Bila file pertanyaan belum ada, intake TIDAK memblokir run — ia
 * mencatat mappingAvailable:false dan wawancara diperlakukan sebagai
 * teks bebas yang tidak bisa dipetakan ke pertanyaan baku. Yang TIDAK
 * pernah dilakukan: menebak jawaban yang kosong.
 * Test hook: ADES_TOOL_DIR/interview-questions.json (stub, dicatat). */
export function resolveInterviewQuestions() {
  const overrideDir = process.env.ADES_TOOL_DIR;
  if (overrideDir) {
    const p = join(resolve(overrideDir), 'interview-questions.json');
    if (existsSync(p)) return { path: p, stub: true, source: `ADES_TOOL_DIR=${overrideDir} (override test)`, missing: false };
  }
  const canonical = join(REPO_ROOT, 'data', 'interview-questions.json');
  if (existsSync(canonical)) return { path: canonical, stub: false, source: 'data/interview-questions.json (kanonik, Pekerja A)', missing: false };
  return { path: canonical, stub: false, source: 'data/interview-questions.json (kanonik)', missing: true };
}

export function loadInterviewQuestions() {
  const resolved = resolveInterviewQuestions();
  if (resolved.missing) return { ...resolved, questions: [] };
  try {
    const data = readJson(resolved.path);
    const questions = Array.isArray(data.questions) ? data.questions : [];
    return { ...resolved, version: data.version ?? null, questions };
  } catch (e) {
    return { ...resolved, questions: [], error: e.message };
  }
}

/** Petakan jawaban wawancara ke id pertanyaan baku. */
export function parseInterviewAnswers(text) {
  const answers = {};
  let format = 'text';
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === 'object' && parsed.answers && typeof parsed.answers === 'object') {
      format = 'json';
      for (const [k, v] of Object.entries(parsed.answers)) answers[k] = String(v ?? '');
      return { answers, format };
    }
  } catch { /* bukan JSON — lanjut sebagai teks */ }
  for (const line of text.split('\n')) {
    const m = /^\s*(q-[a-z0-9-]+)\s*[:=]\s*(.+?)\s*$/.exec(line);
    if (m) { answers[m[1]] = m[2]; continue; }
    // Format baku daftar pertanyaan (data/interview-questions.json):
    // "Q<n>: <jawaban>" — mis. "Q1: Kopi Senja". Tanpa ini, intake
    // melaporkan semua pertanyaan belum terjawab padahal dijawab
    // (temuan proof run Pilot 1, Fase 21).
    const qm = /^\s*\[?(Q\d{1,2})\b[\].:)]?\s+(.+?)\s*$/.exec(line);
    if (qm) answers[qm[1]] = qm[2];
  }
  return { answers, format };
}

/** Pertanyaan klarifikasi deterministik dari celah brief (bukan karangan). */
function clarificationQuestions(brief) {
  const q = [];
  const b = brief?.business ?? {};
  const h = brief?.hours ?? {};
  if (!b.name) q.push('Nama bisnis klien belum ada di brief — siapa nama bisnisnya?');
  if (!b.kind) q.push('Jenis bisnis belum jelas — bisnis ini bergerak di bidang apa?');
  if (!b.city && !b.address) q.push('Lokasi belum ada — di kota/alamat mana bisnis ini?');
  if (!Array.isArray(brief?.services) || brief.services.length === 0) q.push('Layanan/produk belum didaftar — apa saja yang dijual, dan berapa harganya?');
  if (!h.openTime && !h.openDays) q.push('Jam operasional belum ada — hari & jam buka berapa?');
  if (!Array.isArray(brief?.palette?.tokens) || brief.palette.tokens.length === 0) q.push('Palet belum dipilih — apakah klien punya warna brand, atau biarkan direction (D1) yang deal?');
  if (!brief?.heroFraming && !brief?.direction?.heroFraming) q.push('Framing hero belum dipilih — bagaimana hero layar pertama seharusnya terlihat?');
  if (!Array.isArray(brief?.content?.h1Lines) || brief.content.h1Lines.length < 2) q.push('H1 belum ditulis (butuh >= 2 baris) — kalimat utama apa yang harus dibaca pengunjung dalam 5 detik?');
  if (!Array.isArray(brief?.imagery) || brief.imagery.length === 0) q.push('Foto belum ada — foto apa yang boleh dipakai untuk hero? (Tanpa foto, hero jadi placeholder TODO.)');
  if (!brief?.contact && !brief?.business?.phone && !brief?.business?.whatsapp) q.push('Kontak klien belum ada — nomor/kanal apa untuk tombol hubungi & penawaran?');
  return q;
}

/** Slug longgar untuk mencocokkan nama bisnis antar run (huruf kecil, non-alnum -> '-'). */
export function slugifyLoose(s) {
  return String(s ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * Cari file direction ronde-ronde sebelumnya untuk situs yang sama di
 * direktori runs yang sama (Fase 27, Pekerja 2). Dipakai check jarak
 * tahap 4 bila --gate-round > 1: ronde baru harus BERBEDA dari ronde
 * yang ditolak operator, bukan mengulang deal yang sama.
 *
 * Pencocokan (salah satu cukup): slug direction sama, identitas deal
 * sama (dealIdentity — sufiks ref-derived:<nama> / slug / palette.id),
 * atau nama bisnis di brief run itu sama (brief.json di run dir).
 * Run saat ini (currentRunDir) tidak pernah ikut. File yang tidak bisa
 * dibaca dilewati diam-diam (bukan crash) — ketidakhadiran file
 * ditangani fail-closed oleh pemanggil.
 * Mengembalikan [{file, runId, mtimeMs}] terurut terbaru dulu.
 */
export function findPreviousRoundDirections(runsRoot, currentRunDir, match = {}) {
  const found = [];
  let entries = [];
  try {
    entries = readdirSync(runsRoot, { withFileTypes: true });
  } catch {
    return found;
  }
  const currentResolved = resolve(currentRunDir);
  const matchBusiness = match.businessName ? slugifyLoose(match.businessName) : null;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = join(runsRoot, entry.name);
    if (resolve(dir) === currentResolved) continue;
    let dirFiles = [];
    try {
      dirFiles = readdirSync(join(dir, 'direction')).filter((f) => f.endsWith('-direction.json'));
    } catch {
      continue;
    }
    let briefBusiness = null;
    try {
      const b = readJson(join(dir, 'brief.json'));
      briefBusiness = slugifyLoose(b?.business?.shortName ?? b?.business?.name ?? '');
    } catch {
      briefBusiness = null;
    }
    for (const file of dirFiles) {
      const filePath = join(dir, 'direction', file);
      let record = null;
      try {
        record = readJson(filePath);
      } catch {
        continue;
      }
      const sameSlug = match.slug && record?.slug && record.slug === match.slug;
      const identity = dealIdentity(record);
      const sameIdentity = match.dealIdentity && identity && identity === match.dealIdentity;
      const sameBusiness = matchBusiness && briefBusiness && briefBusiness === matchBusiness;
      if (!sameSlug && !sameIdentity && !sameBusiness) continue;
      let mtimeMs = 0;
      try {
        mtimeMs = statSync(filePath).mtimeMs;
      } catch {
        mtimeMs = 0;
      }
      found.push({ file: filePath, runId: entry.name, mtimeMs });
    }
  }
  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return found;
}

export function runPipeline(opts) {
  const startedAt = new Date().toISOString();
  const runId = opts.runId ?? `run-${startedAt.slice(0, 19).replace(/[:T]/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;
  const runsRoot = resolve(opts.out ?? join(REPO_ROOT, 'runs'));
  const runDir = join(runsRoot, runId);
  mkdirSync(runDir, { recursive: true });
  const steps = [];
  let stubbed = false;
  let status = 'PASS';
  let exitCode = 0;
  let failure = null;

  const writeStep = (n, name, report) => {
    const file = join(runDir, `step-${n}-${name}.json`);
    writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
    steps.push({ n, name, file, status: report.status });
    return report;
  };
  const stepReport = (n, name, status, input, output, process, extra = {}) => {
    const now = new Date().toISOString();
    return writeStep(n, name, {
      runId, step: n, name, status, startedAt: extra.startedAt ?? now, finishedAt: now,
      input, output, process, ...(extra.error ? { error: extra.error } : {}),
      ...(extra.rounds ? { rounds: extra.rounds } : {}),
    });
  };

  // ---------- 1. intake ----------
  // Intake menerima jawaban atas DAFTAR PERTANYAAN BAKU
  // (data/interview-questions.json, Pekerja A) — bukan teks bebas tanpa
  // struktur. Laporan INPUT mencatat pertanyaan mana yang dijawab dan
  // mana yang kosong; yang kosong dicatat, tidak ditebak.
  const t1 = new Date().toISOString();
  let interviewText = null;
  let interviewPath = null;
  let intakeAnswers = { questionsFile: null, mappingAvailable: false, answered: [], unanswered: [], unansweredRequired: [], answers: {} };
  if (opts.interview) {
    interviewPath = resolve(opts.interview);
    if (!existsSync(interviewPath)) {
      stepReport(1, 'intake', 'NOT_VERIFIED',
        { interviewFile: interviewPath },
        { interviewCopy: null },
        { commands: [], rules: ['run-pipeline: file wawancara harus ada sebelum intake'], decisions: [], notes: ['File wawancara tidak ditemukan — run BLOCKED.'] },
        { startedAt: t1, error: `file wawancara tidak ditemukan: ${interviewPath}` });
      return finish('BLOCKED', 11, 'file wawancara tidak ditemukan');
    }
    interviewText = readFileSync(interviewPath, 'utf8');
    copyFileSync(interviewPath, join(runDir, 'interview.txt'));
    const qList = loadInterviewQuestions();
    if (qList.stub) stubbed = true;
    if (!qList.missing && !qList.error) {
      const { answers, format } = parseInterviewAnswers(interviewText);
      const answered = [];
      const unanswered = [];
      const unansweredRequired = [];
      for (const q of qList.questions) {
        const v = (answers[q.id] ?? '').trim();
        if (v) answered.push(q.id);
        else {
          unanswered.push(q.id);
          if (q.required) unansweredRequired.push(q.id);
        }
      }
      intakeAnswers = { questionsFile: qList.path, mappingAvailable: true, format, answered, unanswered, unansweredRequired, answers };
      writeFileSync(join(runDir, 'interview-answers.json'), `${JSON.stringify({ questionsFile: qList.path, stub: qList.stub, answered, unanswered, unansweredRequired, answers }, null, 2)}\n`);
    } else {
      intakeAnswers = { questionsFile: qList.path, mappingAvailable: false, answered: [], unanswered: [], unansweredRequired: [], answers: {}, note: qList.missing ? 'data/interview-questions.json BELUM ADA (Pekerja A) — jawaban tidak bisa dipetakan ke pertanyaan baku' : `daftar pertanyaan tidak bisa dibaca: ${qList.error}` };
    }
  }
  stepReport(1, 'intake', 'PASS',
    { interviewFile: interviewPath, confirmFile: opts.confirm ? resolve(opts.confirm) : null, questionsFile: intakeAnswers.questionsFile, mappingAvailable: intakeAnswers.mappingAvailable, questionIds: intakeAnswers.mappingAvailable ? [...intakeAnswers.answered, ...intakeAnswers.unanswered] : null },
    { interviewCopy: opts.interview ? join(runDir, 'interview.txt') : null, interviewAnswers: opts.interview && intakeAnswers.mappingAvailable ? join(runDir, 'interview-answers.json') : null, bytes: interviewText ? Buffer.byteLength(interviewText, 'utf8') : 0, lines: interviewText ? interviewText.split('\n').length : 0, answered: intakeAnswers.answered, unanswered: intakeAnswers.unanswered, unansweredRequired: intakeAnswers.unansweredRequired },
    { commands: opts.interview ? [`baca ${interviewPath}`] : [], rules: ['run-pipeline §1: intake merujuk daftar pertanyaan baku (data/interview-questions.json); jawaban kosong/ambigu dicatat sebagai belum terjawab, bukan ditebak'], decisions: [], notes: [opts.interview ? (intakeAnswers.mappingAvailable ? `Terjawab ${intakeAnswers.answered.length} pertanyaan, kosong ${intakeAnswers.unanswered.length} (${intakeAnswers.unansweredRequired.length} wajib).` : 'Daftar pertanyaan baku belum ada — wawancara diterima sebagai teks bebas tanpa pemetaan (dicatat, bukan dianggap lengkap).') : 'Tidak ada file wawancara — run dimulai dari brief yang sudah dikonfirmasi.'] },
    { startedAt: t1 });

  // ---------- 2. parse (titik konfirmasi operator) ----------
  const t2 = new Date().toISOString();
  const briefPath = join(runDir, 'brief.json');
  const questionsPath = join(runDir, 'clarifying-questions.json');
  let brief = null;
  if (opts.confirm) {
    const confirmPath = resolve(opts.confirm);
    if (!existsSync(confirmPath)) {
      stepReport(2, 'parse', 'NOT_VERIFIED',
        { confirmFile: confirmPath },
        { brief: null },
        { commands: [], rules: ['run-pipeline: --confirm harus menunjuk file brief yang ada'], decisions: [], notes: ['File brief konfirmasi tidak ditemukan — run BLOCKED.'] },
        { startedAt: t2, error: `file brief --confirm tidak ditemukan: ${confirmPath}` });
      return finish('BLOCKED', 11, 'file brief --confirm tidak ditemukan');
    }
    try { brief = readJson(confirmPath); } catch (e) {
      stepReport(2, 'parse', 'NOT_VERIFIED',
        { confirmFile: confirmPath }, { brief: null },
        { commands: [], rules: ['run-pipeline: brief konfirmasi harus JSON valid'], decisions: [], notes: [`Brief tidak bisa dibaca sebagai JSON: ${e.message}`] },
        { startedAt: t2, error: e.message });
      return finish('BLOCKED', 11, 'brief --confirm bukan JSON valid');
    }
    copyFileSync(confirmPath, briefPath);
    const questions = clarificationQuestions(brief);
    writeFileSync(questionsPath, `${JSON.stringify({ brief: 'brief.json (sudah dikonfirmasi operator)', questions, answered: true, unansweredQuestionIds: intakeAnswers.unanswered, unansweredRequiredQuestionIds: intakeAnswers.unansweredRequired }, null, 2)}\n`);
    stepReport(2, 'parse', 'SKIPPED',
      { confirmFile: confirmPath, note: 'brief sudah dikonfirmasi operator — parse tidak dijalankan ulang', unansweredQuestions: intakeAnswers.unanswered, unansweredRequiredQuestions: intakeAnswers.unansweredRequired },
      { brief: briefPath, questions: questionsPath, questionCount: questions.length, unansweredQuestions: intakeAnswers.unanswered },
      { commands: [`baca ${confirmPath}`], rules: ['run-pipeline: --confirm berarti operator sudah menyetujui brief ini; parse dilewati, bukan diulang diam-diam', 'run-pipeline §1: pertanyaan wawancara yang kosong dicatat sebagai belum terjawab, bukan ditebak'], decisions: [{ decision: 'Parse dilewati karena brief sudah dikonfirmasi', source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §2: --confirm = persetujuan operator' } }], notes: questions.length ? [`${questions.length} celah masih tercatat di clarifying-questions.json — operator sudah menyetujui brief apa adanya.`] : ['Tidak ada celah tersisa di brief.'] },
      { startedAt: t2 });
  } else {
    if (!opts.interview) {
      stepReport(2, 'parse', 'NOT_VERIFIED',
        {}, { brief: null },
        { commands: [], rules: ['run-pipeline: butuh --interview atau --confirm'], decisions: [], notes: ['Tidak ada wawancara maupun brief konfirmasi — run BLOCKED.'] },
        { startedAt: t2, error: 'butuh --interview atau --confirm' });
      return finish('BLOCKED', 11, 'butuh --interview atau --confirm');
    }
    const tool = resolveTool('parse-interview.mjs');
    if (tool.missing) {
      stepReport(2, 'parse', 'NOT_VERIFIED',
        { interviewFile: interviewPath, tool: tool.path },
        { brief: null },
        { commands: [], rules: ['run-pipeline: parse-interview.mjs (Pekerja A) wajib ada'], decisions: [], notes: ['scripts/parse-interview.mjs BELUM ADA di clone ini (tugas Pekerja A, paralel). Run BLOCKED — bukan lolos. Beri ADES_TOOL_DIR berisi stub bila ini test.'] },
        { startedAt: t2, error: 'scripts/parse-interview.mjs tidak ditemukan' });
      return finish('BLOCKED', 11, 'scripts/parse-interview.mjs belum ada (Pekerja A)');
    }
    if (tool.stub) stubbed = true;
    const r = runCmd(process.execPath, [tool.path, interviewPath, '--out', briefPath]);
    if (r.exitCode !== 0 || !existsSync(briefPath)) {
      stepReport(2, 'parse', 'FAIL',
        { interviewFile: interviewPath, tool: tool.path, stub: tool.stub },
        { brief: null },
        { commands: [r.command], rules: ['run-pipeline: parse harus exit 0 dan menulis brief.json'], decisions: [], notes: [`parse-interview gagal (exit ${r.exitCode}). stdout: ${r.stdout.slice(-500)} stderr: ${r.stderr.slice(-500)}`] },
        { startedAt: t2, error: `parse-interview exit ${r.exitCode}` });
      return finish('FAIL', 1, 'parse-interview gagal');
    }
    try { brief = readJson(briefPath); } catch (e) {
      stepReport(2, 'parse', 'FAIL', { interviewFile: interviewPath, tool: tool.path, stub: tool.stub }, { brief: briefPath },
        { commands: [r.command], rules: ['run-pipeline: brief hasil parse harus JSON valid'], decisions: [], notes: [`brief.json tidak valid: ${e.message}`] },
        { startedAt: t2, error: e.message });
      return finish('FAIL', 1, 'brief hasil parse bukan JSON valid');
    }
    const questions = clarificationQuestions(brief);
    writeFileSync(questionsPath, `${JSON.stringify({ brief: 'brief.json (hasil parse, BELUM dikonfirmasi)', questions, answered: false, unansweredQuestionIds: intakeAnswers.unanswered, unansweredRequiredQuestionIds: intakeAnswers.unansweredRequired }, null, 2)}\n`);
    stepReport(2, 'parse', 'WAITING',
      { interviewFile: interviewPath, tool: tool.path, stub: tool.stub, unansweredQuestions: intakeAnswers.unanswered, unansweredRequiredQuestions: intakeAnswers.unansweredRequired },
      { brief: briefPath, questions: questionsPath, questionCount: questions.length, unansweredQuestions: intakeAnswers.unanswered },
      { commands: [r.command], rules: ['run-pipeline §2: parse BERHENTI di titik konfirmasi — lanjut hanya dengan --confirm', 'run-pipeline §1: jawaban kosong/ambigu dicatat sebagai field belum terjawab di laporan parse, bukan ditebak diam-diam'], decisions: [{ decision: 'Berhenti setelah parse; menunggu konfirmasi operator', source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §2 + docs/loop-iteration.md (ACC eksplisit)' } }], notes: [`${questions.length} pertanyaan klarifikasi ditulis ke clarifying-questions.json.`, ...(intakeAnswers.unanswered.length ? [`Pertanyaan wawancara belum terjawab: ${intakeAnswers.unanswered.join(', ')} — minta operator menjawab sebelum/saat konfirmasi.`] : []), 'Jalankan lagi dengan --confirm <brief-yang-sudah-dikonfirmasi> untuk melanjutkan.'] },
      { startedAt: t2 });
    return finish('AWAITING_CONFIRMATION', 10, 'menunggu konfirmasi operator atas brief hasil parse');
  }

  // ---------- 3. stack ----------
  const t3 = new Date().toISOString();
  const stackPath = join(runDir, 'stack.json');
  const stackTool = resolveTool('stack-resolve.mjs');
  if (stackTool.missing) {
    stepReport(3, 'stack', 'NOT_VERIFIED',
      { brief: briefPath, tool: stackTool.path },
      { stack: null },
      { commands: [], rules: ['run-pipeline: stack-resolve.mjs (Pekerja A) wajib ada'], decisions: [], notes: ['scripts/stack-resolve.mjs BELUM ADA di clone ini (tugas Pekerja A, paralel). Run BLOCKED — bukan lolos.'] },
      { startedAt: t3, error: 'scripts/stack-resolve.mjs tidak ditemukan' });
    return finish('BLOCKED', 11, 'scripts/stack-resolve.mjs belum ada (Pekerja A)');
  }
  if (stackTool.stub) stubbed = true;
  const rStack = runCmd(process.execPath, [stackTool.path, briefPath, '--out', stackPath]);
  if (rStack.exitCode !== 0 || !existsSync(stackPath)) {
    stepReport(3, 'stack', 'FAIL',
      { brief: briefPath, tool: stackTool.path, stub: stackTool.stub },
      { stack: null },
      { commands: [rStack.command], rules: ['run-pipeline: stack-resolve harus exit 0 dan menulis stack.json { core, modules, off }'], decisions: [], notes: [`stack-resolve gagal (exit ${rStack.exitCode}). stderr: ${rStack.stderr.slice(-500)}`] },
      { startedAt: t3, error: `stack-resolve exit ${rStack.exitCode}` });
    return finish('FAIL', 1, 'stack-resolve gagal');
  }
  let stack = null;
  try { stack = readJson(stackPath); } catch { /* dicatat di bawah */ }
  const stackOk = stack && Array.isArray(stack.core) && Array.isArray(stack.modules) && Array.isArray(stack.off);
  stepReport(3, 'stack', stackOk ? 'PASS' : 'FAIL',
    { brief: briefPath, tool: stackTool.path, stub: stackTool.stub, decisionsFile: 'data/stack-decisions.json (milik Pekerja A; dibaca oleh stack-resolve, bukan runner)' },
    { stack: stackPath, core: stack?.core ?? null, modules: stack?.modules ?? null, off: stack?.off ?? null },
    { commands: [rStack.command], rules: ['run-pipeline: stack.json wajib punya { core, modules, off } — modul yang off TIDAK dibangun, dicatat sebagai gap/manual bila relevan'], decisions: [{ decision: `Stack dipakai apa adanya dari stack-resolve (${(stack?.core ?? []).length} core, ${(stack?.modules ?? []).length} modules, ${(stack?.off ?? []).length} off)`, source: { repo: 'ades-muse', rule: 'stack-resolve.mjs + data/stack-decisions.json (Pekerja A)' } }], notes: stackOk ? [] : ['stack.json tidak punya { core, modules, off } — format tidak sesuai antarmuka yang diasumsikan.'] },
    { startedAt: t3, ...(stackOk ? {} : { error: 'stack.json tidak sesuai format { core, modules, off }' }) });
  if (!stackOk) return finish('FAIL', 1, 'stack.json tidak sesuai format');
  if (checkStop('stack')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after stack');

  // ---------- 4. direction ----------
  const t4 = new Date().toISOString();
  const directionDir = join(runDir, 'direction');
  mkdirSync(directionDir, { recursive: true });
  const seed = hashSeed(JSON.stringify(brief));
  const directionScript = join(REPO_ROOT, 'scripts', 'direction.mjs');
  let directionPath = null;
  let direction = null;
  // Reuse deal yang sudah ada (re-run situs yang sudah di-deal) — Fase 22
  // (Pekerja C) REUSE GATE. File direction HANYA dipakai ulang bila
  // COCOK dengan kontrak yang sedang dibangun (directionMatchesContract
  // di scripts/direction.mjs: keempat sumbu deal — palet [isi token,
  // bukan id "pinned:<slug>"], type [families], hero, momen — sama
  // dengan contract.directionApplied + isi kontrak saat ini, dan versi
  // record sama). Bila kontrak TIDAK membawa directionApplied, reuse
  // TIDAK PERNAH dicoba — fresh-deal. Bila tidak ada kandidat yang
  // cocok, JANGAN menimpa kontrak dengan arah basi: fresh-deal di bawah
  // (bukan eskalasi — file basi adalah keadaan rutin setelah kontrak
  // direvisi; penolakan dicatat di notes step-4 agar operator melihat
  // alasannya). Pin operator MENANG atas reuse: pin yang tidak cocok
  // dengan file kandidat menolak kandidat itu — fresh-deal di bawah
  // menerapkan pin tersebut.
  // Jebakan yang ditutup (Fase 22 leg B, terbukti): --contract menunjuk
  // kontrak live v15 (system-ui, paper #F5F5F5) sementara di direktori
  // yang sama ada direction-v13.json (Fraunces/Inter, paper #F6F4EE);
  // kode lama mengurutkan direction-v* lebih dulu dan memakai
  // candidates[0] bila pin cocok — pin yang tidak diberikan dianggap
  // cocok — sehingga arah basi menimpa kontrak v15 dan judge gagal
  // (cream-palette + overused-font).
  const reuseNotes = [];
  if (opts.contract) {
    let contractJson = null;
    try {
      contractJson = readJson(resolve(opts.contract));
    } catch {
      reuseNotes.push('Kontrak --contract tidak bisa dibaca sebagai JSON — reuse tidak dicoba; fresh-deal.');
    }
    if (contractJson?.directionApplied?.deal) {
      const cDir = dirname(resolve(opts.contract));
      const candidates = existsSync(cDir)
        ? readdirSync(cDir).filter((f) => /direction/i.test(f) && f.endsWith('.json') && !/history|catalogs/i.test(f))
        : [];
      // Utamakan file yang dirujuk contract.directionApplied
      // (directionSlug), lalu direction-v*, lalu sisanya — TAPI tiap
      // kandidat tetap harus lolos gate cocok + pin; urutan hanya
      // menentukan siapa dicoba dulu, bukan siapa dipakai.
      const refSlug = contractJson.directionApplied?.directionSlug;
      candidates.sort((a, b) => {
        const score = (f) => (refSlug && f === `${refSlug}-direction.json` ? 2 : f.startsWith('direction-v') ? 1 : 0);
        return score(b) - score(a);
      });
      const rejections = [];
      for (const file of candidates) {
        let reuse;
        try {
          reuse = readJson(join(cDir, file));
        } catch {
          rejections.push(`${file}: file direction tidak bisa dibaca sebagai JSON`);
          continue;
        }
        // Pin operator menang atas reuse: satu pin yang tidak cocok
        // dengan file ini menolak file ini (bukan reuse lalu pin
        // diabaikan, bukan reuse ditolak diam-diam).
        const pinMismatches = [];
        if (opts.pinHero && opts.pinHero !== reuse.deal?.hero?.id) pinMismatches.push(`pin --pin-hero ${opts.pinHero} != deal hero ${reuse.deal?.hero?.id ?? '?'}`);
        if (opts.pinType && opts.pinType !== reuse.deal?.typePairing?.id) pinMismatches.push(`pin --pin-type ${opts.pinType} != deal typePairing ${reuse.deal?.typePairing?.id ?? '?'}`);
        if (opts.pinMoment && opts.pinMoment !== reuse.deal?.moment?.id) pinMismatches.push(`pin --pin-moment ${opts.pinMoment} != deal moment ${reuse.deal?.moment?.id ?? '?'}`);
        if (opts.pinPalette && opts.pinPalette !== reuse.deal?.palette?.id && opts.pinPalette !== reuse.paletteIdForHistory) pinMismatches.push(`pin --pin-palette ${opts.pinPalette} != deal palette ${reuse.deal?.palette?.id ?? '?'} (paletteIdForHistory ${reuse.paletteIdForHistory ?? '?'})`);
        if (pinMismatches.length > 0) {
          rejections.push(`${file}: pin operator menolak reuse — ${pinMismatches.join('; ')}`);
          continue;
        }
        const { match, mismatches } = directionMatchesContract(reuse, contractJson);
        if (!match) {
          rejections.push(`${file}: tidak cocok dengan kontrak — ${mismatches.join('; ')}`);
          continue;
        }
        const slug = reuse.slug ?? contractJson.directionApplied?.directionSlug ?? 'site';
        directionPath = join(directionDir, `${slug}-direction.json`);
        copyFileSync(join(cDir, file), directionPath);
        direction = reuse;
        break;
      }
      if (!direction) {
        reuseNotes.push(rejections.length > 0
          ? `Reuse DITOLAK — tidak ada file direction yang cocok dengan kontrak (fresh-deal di bawah): ${rejections.join(' | ')}`
          : 'Reuse DITOLAK — tidak ada file direction di direktori kontrak; fresh-deal di bawah.');
      }
    } else if (contractJson) {
      reuseNotes.push('Kontrak tidak membawa directionApplied.deal — tidak ada arah yang bisa dipakai ulang; fresh-deal.');
    }
  }
  // Laporan tahap 4 ditulis di dua cabang di bawah (reuse / fresh-deal),
  // lalu gate kelengkapan Fase 25 (di bawah) menambahkan hasilnya ke
  // laporan yang sama sebelum run lanjut ke design-preview.
  let step4Report = null;
  if (directionPath) {
    step4Report = stepReport(4, 'direction', 'PASS',
      { brief: briefPath, catalogs: 'data/direction-catalogs.json', seed, pins: { palette: opts.pinPalette ?? null, hero: opts.pinHero ?? null, type: opts.pinType ?? null, moment: opts.pinMoment ?? null }, reuseFrom: directionPath, historyTuple: direction.historyTuple ?? null },
      { direction: directionPath, deal: direction.deal ?? null, kind: direction.kind ?? null, referenceLearnings: direction.referenceLearnings ? { brands: (direction.referenceLearnings.selected ?? []).map((s) => s.brand), posture: direction.referenceLearnings.posture ?? null, conflicts: (direction.referenceLearnings.conflicts ?? []).map((c) => c.id) } : null },
      { commands: [`salin file direction yang sudah ada -> ${directionPath}`], rules: ['scripts/direction.mjs: deal pertama berlaku; re-deal tuple yang sudah ada di histori DITOLAK', 'run-pipeline §4: re-run situs yang sudah di-deal memakai lagi file direction-nya — bukan re-deal, bukan karangan', 'run-pipeline §4 (Fase 22 Pekerja C): reuse HANYA bila file direction cocok dengan contract.directionApplied + isi kontrak (palet/type/hero/momen + versi, dicek directionMatchesContract) dan pin operator cocok — file basi tidak pernah menimpa kontrak'], decisions: [{ decision: `Reuse deal ${direction.historyTuple ?? ''} (sudah di histori; re-deal dilarang; cocok dengan kontrak + pin)`, source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §4 + data/direction-history.json' } }], notes: ['History TIDAK diubah (tanpa --record): satu run tidak boleh mengotori history deal bersama.'] },
      { startedAt: t4 });
  } else {
    const directionArgs = [directionScript, briefPath, '--out', directionDir, '--seed', String(seed)];
    // Pin eksplisit (fitur direction.mjs; brief yang mem-pin axis menang
    // atas deal). Dipakai mis. bila katalog berisi framing yang compiler
    // tolak (temuan 13 Des 2026: "evidence-strip" ada di
    // data/direction-catalogs.json tapi ditolak compile.mjs Fase 14 C-03).
    if (opts.pinPalette) directionArgs.push('--pin-palette', opts.pinPalette);
    if (opts.pinHero) directionArgs.push('--pin-hero', opts.pinHero);
    if (opts.pinType) directionArgs.push('--pin-type', opts.pinType);
    if (opts.pinMoment) directionArgs.push('--pin-moment', opts.pinMoment);
    const rDir = runCmd(process.execPath, directionArgs);
    const dirFiles = existsSync(directionDir) ? readdirSync(directionDir).filter((f) => f.endsWith('-direction.json')) : [];
    directionPath = dirFiles.length ? join(directionDir, dirFiles[0]) : null;
    if (rDir.exitCode !== 0 || !directionPath) {
      stepReport(4, 'direction', 'FAIL',
        { brief: briefPath, catalogs: 'data/direction-catalogs.json', history: 'data/direction-history.json (HANYA dibaca; --record TIDAK dipakai — runner tidak mengubah history bersama)' },
        { direction: directionPath },
        { commands: [rDir.command], rules: ['scripts/direction.mjs: deal pertama berlaku; re-deal hanya bila clash history', 'run-pipeline: seed deterministik dari isi brief agar deal bisa direproduksi'], decisions: [], notes: [`direction.mjs gagal (exit ${rDir.exitCode}). stdout: ${rDir.stdout.slice(-500)} stderr: ${rDir.stderr.slice(-500)}`] },
        { startedAt: t4, error: `direction.mjs exit ${rDir.exitCode}` });
      return finish('FAIL', 1, 'direction gagal');
    }
    direction = readJson(directionPath);
    step4Report = stepReport(4, 'direction', 'PASS',
      { brief: briefPath, catalogs: 'data/direction-catalogs.json', referenceLearningsIndex: 'data/reference-learnings/index.json', seed, pins: { palette: opts.pinPalette ?? null, hero: opts.pinHero ?? null, type: opts.pinType ?? null, moment: opts.pinMoment ?? null } },
      { direction: directionPath, deal: direction.deal ?? null, kind: direction.kind ?? null, referenceLearnings: direction.referenceLearnings ? { brands: (direction.referenceLearnings.selected ?? []).map((s) => s.brand), posture: direction.referenceLearnings.posture ?? null, conflicts: (direction.referenceLearnings.conflicts ?? []).map((c) => c.id) } : null },
      { commands: [rDir.command], rules: ['scripts/direction.mjs (taste-skill: deal, never choose by taste; frontend-design: two-pass plan)', 'Brief menang atas deal pada axis yang di-pin brief (D1)', 'Fase 22 (gelas kosong): guardrail + postur arah dari pembelajaran referensi (data/reference-learnings/), BUKAN dari verdict user dan BUKAN dari default Roda Pagi — deal (palet/hero/momen) tidak berubah karena record ini'], decisions: [{ decision: `Deal dipakai: palet ${direction.deal?.palette?.id ?? '?'}, hero ${direction.deal?.hero?.id ?? '?'}, moment ${direction.deal?.moment?.id ?? '?'}`, source: { repo: 'ades-muse', rule: 'scripts/direction.mjs + data/direction-catalogs.json' } }, ...(direction.referenceLearnings?.selected ?? []).map((s) => ({ decision: `Referensi arah: ${s.brand} (${s.source}) — ${s.matchReasons.join('; ')}`, source: { repo: 'VoltAgent/awesome-design-md', rule: s.source } }))], notes: ['History TIDAK diubah (tanpa --record): satu run tidak boleh mengotori history deal bersama.', ...reuseNotes, ...(direction.referenceLearnings ? [`Postur referensi: ${direction.referenceLearnings.posture}`] : ['Pembelajaran referensi TIDAK tersedia (index.json tidak ditemukan) — direction jalan tanpa record referensi.'])] },
      { startedAt: t4 });
  }
  // ---------- 4b. gate kelengkapan direction (Fase 25, Pekerja C) ----------
  // Dijalankan di AKHIR tahap 4 — SETELAH direction didapat (fresh-deal
  // ATAU reuse via directionMatchesContract — gate jalan pada direction
  // yang benar-benar dipakai), SEBELUM tahap 5 (design-preview). TIDAK
  // ada tahap baru / penomoran ulang.
  // Alasan titik ini: direction tipis tidak boleh sampai ke tangan
  // operator di design gate — operator menilai DESAIN, bukan mengaudit
  // kekayaan data; dan build tidak boleh mulai dari direction yang tidak
  // bisa men-drive bentuk distinct. Gate ini menilai BUKTI (axisCoverage
  // vs derivation), bukan rasa — rasa tetap di tangan operator di tahap 6.
  // FAIL → run BERHENTI exit 1 (ESCALATED) sebelum design-preview.
  // Aturan ambang (docs/qa/direction-schema.md): sumbu inti (komposisi,
  // grid, ritme, tipografi, imagery) wajib sourced atau fallback-corpus;
  // gap/default-flagged pada sumbu inti = FAIL, kecuali default-flagged
  // bersumber catalog:<id> pada katalog opt-in eksplisit (dilaporkan,
  // tidak menggagalkan). Sumbu non-inti boleh berstatus apa pun asal
  // dideklarasikan dengan alasan. Sumbu yang tidak dideklarasikan = FAIL.
  const completenessGate = evaluateDirectionCompleteness(direction, { requireRecorded: false });
  let completenessComputed = false;
  if (completenessGate.computedFrom === 'computed' && completenessGate.pass && directionPath) {
    // Direction reuse lawas tanpa axisCoverage: coverage dihitung dari
    // derivation yang ada di file itu (deterministik, bukan karangan)
    // dan ditulis ke salinan direction di run dir, agar downstream +
    // operator melihat record yang sama dengan yang dinilai gate.
    direction = { ...direction, axisCoverage: completenessGate.axes };
    writeFileSync(directionPath, `${JSON.stringify(direction, null, 2)}\n`);
    completenessComputed = true;
  }
  // Hasil gate dicatat di step-4-direction.json (bukan file baru).
  step4Report.output.completenessGate = {
    pass: completenessGate.pass,
    score: completenessGate.score,
    gaps: completenessGate.gaps,
    defaults: completenessGate.defaults,
    catalogOptIn: completenessGate.catalogOptIn,
    catalogExemptions: completenessGate.catalogExemptions,
    failures: completenessGate.failures,
    axisCoverageComputedFromDerivation: completenessComputed,
  };
  step4Report.process.rules.push('run-pipeline §4 (Fase 25): gate kelengkapan direction — sumbu inti (komposisi, grid, ritme, tipografi, imagery) wajib sourced atau fallback-corpus; gap/default-flagged pada sumbu inti = FAIL, kecuali default-flagged bersumber catalog:<id> pada katalog opt-in eksplisit (dilaporkan, tidak menggagalkan); sumbu non-inti boleh berstatus apa pun asal dideklarasikan dengan alasan');
  step4Report.process.notes.push(
    completenessGate.pass
      ? `Gate kelengkapan PASS (skor ${completenessGate.score}/8 sumbu sourced/fallback-corpus; gap: ${completenessGate.gaps.join(', ') || 'tidak ada'}; default-flagged: ${completenessGate.defaults.join(', ') || 'tidak ada'}).`
      : `Gate kelengkapan FAIL: ${completenessGate.failures.join('; ')}`,
    ...(completenessComputed ? ['axisCoverage tidak ada di file direction reuse — dihitung dari derivation file itu dan ditulis ke salinan direction di run dir.'] : []),
  );
  if (!completenessGate.pass) {
    step4Report.status = 'FAIL';
    const s4 = steps.find((x) => x.n === 4);
    if (s4) s4.status = 'FAIL';
  }
  writeFileSync(join(runDir, 'step-4-direction.json'), `${JSON.stringify(step4Report, null, 2)}\n`);
  if (!completenessGate.pass) {
    return finish('ESCALATED', 1, `gate kelengkapan direction gagal — ${completenessGate.failures.join('; ')} (lihat step-4-direction.json; perbaiki brief/referensi agar derivation mengisi sumbu itu, atau lengkapi direction; jangan longgarkan gate)`);
  }
  // ---------- 4c. check jarak direction (Fase 27, Pekerja 2) ----------
  // Dijalankan SETELAH gate kelengkapan lolos — dengan sengaja sesudah,
  // bukan sebelum. Alasan urutan: (1) direction tipis gagal di gate
  // kelengkapan apa pun jaraknya — kegagalan bukti dilaporkan dulu,
  // dan jarak atas nilai yang tidak ada (slot kosong) tidak bermakna;
  // (2) jarak adalah soal kebaruan terhadap pendahulu, bukan soal
  // kecukupan bukti — dua pertanyaan yang berbeda, dua gate yang
  // berbeda, masing-masing dengan pesannya sendiri. FAIL → run
  // BERHENTI exit 1 (ESCALATED) sebelum design-preview, sama seperti
  // gate kelengkapan. Pendahulu: baseline Kalimas (selalu — kecuali
  // direction ini ADALAH Kalimas, dikenali dari identitas deal, lalu
  // dilewati sebagai NOT_APPLICABLE) + file direction ronde
  // sebelumnya bila --gate-round > 1 (dicari di runsRoot yang sama
  // + --prev-direction eksplisit; file ronde sebelumnya TIDAK PERNAH
  // dilewati atas dasar identitas — ronde baru yang mengulang deal
  // yang ditolak operator harus gagal). Bila gate-round > 1 tapi
  // tidak ada file ronde sebelumnya yang ditemukan, BUKAN fail-closed
  // (putusan integrasi Fase 27, membatalkan aturan fail-closed
  // pekerja 2): tidak ada invarian bahwa ronde sebelumnya tinggal
  // di --out yang sama (operator bebas pilih --out; test memakai dir
  // sementara) — ketidakadaan file bukan bukti kesamaan, dan
  // fail-closed di sini membuat batas ronde gate (Fase 23: ronde > 3
  // eskalasi di tahap 6) tidak pernah tercapai, karena setiap
  // --gate-round > 1 di dir baru gagal dulu di tahap 4. Yang
  // dibandingkan hanya baseline Kalimas (fixture ter-commit, selalu
  // ada); ketidakadaan file dicatat transparan di note distanceGate,
  // bukan lolos diam-diam.
  const distanceGateRound = Number.isInteger(opts.gateRound) && opts.gateRound >= 1 ? opts.gateRound : 1;
  let distanceGate = null;
  const distancePredecessors = [];
  const distanceLoadFailures = [];
  const baselinePath = join(REPO_ROOT, 'test', 'fixtures', 'kalimas-deal-baseline.json');
  try {
    distancePredecessors.push({ label: 'kalimas-baseline', record: readJson(baselinePath), skipIfSameIdentity: true });
  } catch (e) {
    distanceLoadFailures.push(`baseline Kalimas tidak bisa dibaca (${baselinePath}): ${e.message} — jarak tidak bisa diverifikasi (fail-closed)`);
  }
  let previousRoundFiles = [];
  let previousRoundNote = null;
  if (distanceGateRound > 1) {
    const explicit = (opts.prevDirection ?? []).map((f) => resolve(f));
    const scanned = findPreviousRoundDirections(runsRoot, runDir, {
      slug: direction?.slug ?? null,
      dealIdentity: dealIdentity(direction),
      businessName: brief?.business?.shortName ?? brief?.business?.name ?? null,
    }).map((f) => f.file);
    previousRoundFiles = [...new Set([...explicit, ...scanned])];
    if (previousRoundFiles.length === 0) {
      previousRoundNote = `--gate-round ${distanceGateRound} tapi tidak ada file direction ronde sebelumnya di ${runsRoot} — hanya baseline Kalimas yang dibandingkan; bila ronde sebelumnya ada di tempat lain, tunjuk dengan --prev-direction <file>`;
    }
  }
  if (!distanceGate) {
    for (const f of previousRoundFiles) {
      try {
        distancePredecessors.push({ label: `previous:${f}`, record: readJson(f), skipIfSameIdentity: false });
      } catch (e) {
        distanceLoadFailures.push(`file direction ronde sebelumnya tidak bisa dibaca (${f}): ${e.message} — jarak tidak bisa diverifikasi (fail-closed)`);
      }
    }
    distanceGate = distanceLoadFailures.length > 0
      ? {
          pass: false, status: 'fail', threshold: MIN_DIFFERENT_AXES, minDistance: null,
          comparableAxes: 0,
          predecessors: distancePredecessors.map((p) => ({ label: p.label, identity: dealIdentity(p.record), skippedAsSelf: false, error: null, distance: null, comparable: 0, axes: [] })),
          newIdentity: dealIdentity(direction), failures: distanceLoadFailures,
        }
      : evaluateDirectionDistance(direction, distancePredecessors, { threshold: MIN_DIFFERENT_AXES });
    if (previousRoundNote) {
      distanceGate = { ...distanceGate, note: [distanceGate.note, previousRoundNote].filter(Boolean).join(' ') };
    }
  }
  // Hasil check dicatat di step-4-direction.json (bukan file baru).
  step4Report.output.distanceGate = {
    pass: distanceGate.pass,
    status: distanceGate.status,
    threshold: distanceGate.threshold,
    minDistance: distanceGate.minDistance,
    comparableAxes: distanceGate.comparableAxes,
    predecessors: distanceGate.predecessors,
    failures: distanceGate.failures,
    newIdentity: distanceGate.newIdentity,
    ...(distanceGate.note ? { note: distanceGate.note } : {}),
    gateRound: distanceGateRound,
    previousRoundFiles,
  };
  step4Report.process.rules.push('run-pipeline §4 (Fase 27): check jarak direction — direction baru wajib berbeda >= 4 sumbu bernilai (palet per peran, tipe display/text, hero, momen, grid, spacing; + anatomi/motion/densitas bila ada di kedua deal) dari SETIAP pendahulu (baseline Kalimas + file direction ronde sebelumnya bila gate-round > 1); yang membandingkan adalah NILAI deal, bukan slug — ganti nama saja tidak lolos');
  step4Report.process.notes.push(
    distanceGate.status === 'not_applicable'
      ? `Check jarak NOT_APPLICABLE — ${distanceGate.note ?? 'tidak ada pendahulu yang bisa dibandingkan (deal pertama)'}.`
      : distanceGate.pass
        ? `Check jarak PASS (jarak minimum ${distanceGate.minDistance}/${distanceGate.comparableAxes} sumbu berbeda, ambang ${distanceGate.threshold}; ronde gate ${distanceGateRound}; file ronde sebelumnya: ${previousRoundFiles.length ? previousRoundFiles.join(', ') : 'tidak ada'}.`
        : `Check jarak FAIL: ${distanceGate.failures.join('; ')}`,
  );
  if (!distanceGate.pass) {
    step4Report.status = 'FAIL';
    const s4d = steps.find((x) => x.n === 4);
    if (s4d) s4d.status = 'FAIL';
  }
  writeFileSync(join(runDir, 'step-4-direction.json'), `${JSON.stringify(step4Report, null, 2)}\n`);
  if (!distanceGate.pass) {
    return finish('ESCALATED', 1, `check jarak direction gagal — ${distanceGate.failures.join('; ')} (lihat step-4-direction.json field distanceGate; jangan longgarkan ambang)`);
  }
  if (checkStop('direction')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after direction');

  // ---------- 5. design-preview (Fase 23 Tugas B) ----------
  // Board statis dari direction.json — tulang (komposisi/grid/ritme/
  // hero/tipe/palet), bukan situs. Preview HARUS merefleksikan
  // direction (scripts/design-preview.mjs membaca direction.json;
  // tidak ada nilai hardcode contoh di sana). Waktu build preview
  // diukur — bukti "preview dalam hitungan detik".
  const t5p = new Date().toISOString();
  const previewStarted = Date.now();
  const previewDir = join(runDir, 'design-preview');
  const previewScript = join(REPO_ROOT, 'scripts', 'design-preview.mjs');
  const previewSlug = direction?.slug ?? 'site';
  const livePreviewRel = `examples/design-previews/${previewSlug}/design-board.html`;
  const livePreviewPath = join(REPO_ROOT, livePreviewRel);
  const livePreviewUrl = `https://kannaryukkei.github.io/ades-muse/${livePreviewRel}`;
  const previewArgs = [previewScript, directionPath, '--out', previewDir];
  if (opts.livePreview) previewArgs.push('--live-out', livePreviewPath);
  const rPreview = runCmd(process.execPath, previewArgs);
  const previewMs = Date.now() - previewStarted;
  const previewHtml = join(previewDir, 'design-board.html');
  const previewOk = rPreview.exitCode === 0 && existsSync(previewHtml);
  stepReport(5, 'design-preview', previewOk ? 'PASS' : 'FAIL',
    { direction: directionPath, livePreviewRequested: Boolean(opts.livePreview) },
    { previewDir, previewHtml, previewJson: join(previewDir, 'design-preview.json'), durationMs: previewMs, livePreviewPath: opts.livePreview ? livePreviewPath : null, livePreviewUrlOncePushed: livePreviewUrl, hasLayout: Boolean(direction?.plan?.layout ?? direction?.deal?.layout) },
    { commands: [rPreview.command], rules: ['scripts/design-preview.mjs: board membaca direction.json — ubah direction, board berubah (bukan hardcode)', 'run-pipeline §5: preview adalah artefak gate, bukan situs — tidak ada klaim lolos QA dari board ini', 'run-pipeline §5: path live dicatat sebagai "sekali di-push" — URL belum live sampai operator/koordinator push (runner TIDAK push)'], decisions: [{ decision: `Preview dibangun dari direction ${previewSlug} (${previewMs} ms)`, source: { repo: 'ades-muse', rule: 'scripts/design-preview.mjs + run-pipeline.mjs §5' } }], notes: previewOk ? [`Preview tertulis dalam ${previewMs} ms.`, opts.livePreview ? `Salinan live ditulis ke ${livePreviewRel} — push ke Pages agar bisa dinilai di HP (${livePreviewUrl} setelah push).` : `Salinan live BELUM ditulis (tanpa --live-preview). Jalur live yang direncanakan: ${livePreviewRel} (${livePreviewUrl} setelah push).`, ...(direction?.plan?.layout ?? direction?.deal?.layout ? [] : ['Direction ini TIDAK membawa layout (deal katalog) — board mencatat ketiadaan layout, bukan mengarang.'])] : [`design-preview gagal (exit ${rPreview.exitCode}). stdout: ${rPreview.stdout.slice(-300)} stderr: ${rPreview.stderr.slice(-300)}`] },
    { startedAt: t5p, ...(previewOk ? {} : { error: `design-preview exit ${rPreview.exitCode}` }) });
  if (!previewOk) return finish('FAIL', 1, 'design-preview gagal');
  if (checkStop('design-preview')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after design-preview');

  // ---------- 6. gate (Fase 23 Tugas B) — veto go/no-go operator ----------
  // Gate ini BUKAN penyetir arah: arah tetap dari referensi (tahap 4);
  // gate hanya memutuskan desain layak dibangun atau tidak, dari board
  // tahap 5. Lanjut HANYA dengan --design-approved (eksplisit).
  // Ronde gate dihitung dari --gate-round yang diteruskan operator
  // (default 1); pipeline TIDAK menyimpan hitungan antar run — yang
  // dicatat di sini adalah ronde yang dinyatakan operator. Tolak ->
  // revisi direction/brief -> run lagi dengan --gate-round <n+1>;
  // maks 3 ronde, lalu eskalasi (exit 1, bukan 13).
  const t6g = new Date().toISOString();
  const gateRound = Number.isInteger(opts.gateRound) && opts.gateRound >= 1 ? opts.gateRound : 1;
  const gateInput = { previewHtml, livePreviewPath: opts.livePreview ? livePreviewPath : null, livePreviewUrlOncePushed: livePreviewUrl, gateRound, maxGateRounds: MAX_GATE_ROUNDS, designApproved: Boolean(opts.designApproved) };
  if (opts.designApproved) {
    stepReport(6, 'gate', 'PASS',
      gateInput,
      { decision: 'APPROVED', gateRound },
      { commands: [], rules: ['run-pipeline §6: gate diloloskan HANYA oleh --design-approved eksplisit dari operator — tidak ada persetujuan diam-diam', 'run-pipeline §6: gate = veto go/no-go atas board tahap 5; arah tetap dari referensi (tahap 4)'], decisions: [{ decision: `Operator menyetujui desain ronde gate ${gateRound} (board ${previewHtml}) — lanjut ke contract`, source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §6: --design-approved' } }], notes: [`Persetujuan eksplisit via --design-approved (ronde gate ${gateRound}).`, `Board yang disetujui: ${previewHtml}${opts.livePreview ? ` (salinan live: ${livePreviewRel})` : ''}.`] },
      { startedAt: t6g });
  } else if (gateRound > MAX_GATE_ROUNDS) {
    stepReport(6, 'gate', 'FAIL',
      gateInput,
      { decision: 'ESCALATED', gateRound },
      { commands: [], rules: ['run-pipeline §6: maks 3 ronde gate — desain yang tidak disetujui setelah 3 ronde dieskalasi, bukan diloloskan diam-diam'], decisions: [{ decision: `Desain tidak disetujui setelah ${MAX_GATE_ROUNDS} ronde gate — eskalasi ke operator`, source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §6: MAX_GATE_ROUNDS' } }], notes: [`Ronde gate ${gateRound} > maks ${MAX_GATE_ROUNDS} tanpa --design-approved. Operator memutuskan: ubah arah/brief secara fundamental, atau hentikan.`] },
      { startedAt: t6g, error: `desain tidak disetujui setelah ${MAX_GATE_ROUNDS} ronde gate` });
    return finish('ESCALATED', 1, `desain tidak disetujui setelah ${MAX_GATE_ROUNDS} ronde gate — dieskalasi ke operator`);
  } else {
    stepReport(6, 'gate', 'WAITING',
      gateInput,
      { decision: 'AWAITING_DESIGN_APPROVAL', gateRound, previewHtml, livePreviewUrlOncePushed: livePreviewUrl },
      { commands: [], rules: ['run-pipeline §6: tanpa --design-approved, pipeline BERHENTI di gate (exit 13) — tidak pernah lanjut diam-diam ke contract', 'run-pipeline §6: gate = veto go/no-go atas board tahap 5; tolak = iterasi direction (layout deal baru dari referensi) -> preview baru, maks 3 ronde'], decisions: [{ decision: `Berhenti di gate ronde ${gateRound}; menunggu persetujuan operator atas board`, source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §6 + docs/loop-iteration.md (ACC eksplisit)' } }], notes: [`Buka board: ${previewHtml}${opts.livePreview ? ` (atau setelah push: ${livePreviewUrl})` : ` (jalur live setelah push: ${livePreviewUrl})`}.`, 'Setuju: jalankan lagi dengan --design-approved (ronde gate yang sama).', `Tolak: revisi direction/brief, jalankan lagi dengan --gate-round ${gateRound + 1} (maks ${MAX_GATE_ROUNDS} ronde).`] },
      { startedAt: t6g });
    return finish('AWAITING_DESIGN_APPROVAL', 13, `menunggu persetujuan operator atas design board (ronde gate ${gateRound}/${MAX_GATE_ROUNDS}) — board: ${previewHtml}`);
  }
  if (checkStop('gate')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after gate');

  // ---------- 7. contract ----------
  const t5 = new Date().toISOString();
  const contractDir = join(runDir, 'contract');
  mkdirSync(contractDir, { recursive: true });
  const draftContract = join(contractDir, 'visual-contract.json');
  const contentPath = join(contractDir, 'content.json');
  const commands5 = [];
  let contractSource = null;
  let contractOk = false;
  let applyNote = '';
  if (opts.contract) {
    // Kontrak yang sudah dilengkapi operator (TODO draft sudah diisi:
    // hero.copy.kind, sections, destinasi CTA, aset). Disalin apa adanya
    // beserta content.json + assets/ di sebelahnya — runner tidak
    // mengarang isinya.
    const src = resolve(opts.contract);
    if (!existsSync(src)) {
      stepReport(7, 'contract', 'NOT_VERIFIED', { contractFile: src }, { contract: null },
        { commands: [], rules: ['run-pipeline: --contract harus menunjuk file kontrak yang ada'], decisions: [], notes: ['File kontrak tidak ditemukan — run BLOCKED.'] },
        { startedAt: t5, error: `file kontrak --contract tidak ditemukan: ${src}` });
      return finish('BLOCKED', 11, 'file kontrak --contract tidak ditemukan');
    }
    contractSource = src;
    copyFileSync(src, draftContract);
    const srcDir = dirname(src);
    if (existsSync(join(srcDir, 'content.json'))) copyFileSync(join(srcDir, 'content.json'), contentPath);
    else writeFileSync(contentPath, '{}\n');
    if (existsSync(join(srcDir, 'assets'))) cpSync(join(srcDir, 'assets'), join(contractDir, 'assets'), { recursive: true });
    if (existsSync(join(srcDir, 'vendor'))) cpSync(join(srcDir, 'vendor'), join(contractDir, 'vendor'), { recursive: true });
    contractOk = true;
    commands5.push(`salin ${src} -> ${draftContract} (+ content.json + assets/ + vendor/ bila ada)`);
  } else {
    const rBrief = runCmd(process.execPath, [ADES_CLI, 'brief', briefPath, '-o', contractDir]);
    commands5.push(rBrief.command);
    contractOk = rBrief.exitCode === 0 && existsSync(draftContract);
    if (!contractOk) {
      stepReport(7, 'contract', 'FAIL',
        { brief: briefPath, direction: directionPath },
        { contract: null },
        { commands: commands5, rules: ['src/compiler/brief-to-contract.mjs: draft dari brief'], decisions: [], notes: [`ades brief gagal (exit ${rBrief.exitCode}). stderr: ${rBrief.stderr.slice(-500)}`] },
        { startedAt: t5, error: `ades brief exit ${rBrief.exitCode}` });
      return finish('FAIL', 1, 'contract gagal');
    }
  }
  const rApply = runCmd(process.execPath, [join(REPO_ROOT, 'scripts', 'apply-direction.mjs'), draftContract, directionPath, '--out', draftContract, '--content', contentPath]);
  commands5.push(rApply.command);
  applyNote = rApply.stdout.slice(-300) || rApply.stderr.slice(-300);
  contractOk = rApply.exitCode === 0 && existsSync(draftContract);
  stepReport(7, 'contract', contractOk ? 'PASS' : 'FAIL',
    { brief: briefPath, direction: directionPath, contractSource },
    { contract: draftContract, content: contentPath, directionApplied: contractOk ? (readJson(draftContract).directionApplied ?? null) : null },
    { commands: commands5, rules: ['src/compiler/brief-to-contract.mjs: draft TIDAK pernah mengarang copy — yang tidak ada di brief jadi TODO', 'scripts/apply-direction.mjs: direction mengubah kontrak SEBELUM build; gagal validasi = gagal, tidak ada yang ditulis', 'run-pipeline: draft mentah tidak lolos apply-direction bila TODO belum dilengkapi operator — lengkapi via --contract, jangan longgarkan validator'], decisions: [{ decision: contractSource ? 'Kontrak operator + direction yang di-deal' : 'Kontrak = draft dari brief + direction yang di-deal; belum ada klaim lolos QA', source: { repo: 'ades-muse', rule: 'brief-to-contract.mjs + apply-direction.mjs' } }], notes: contractOk ? [] : [`apply-direction gagal (exit ${rApply.exitCode}): ${applyNote}`] },
    { startedAt: t5, ...(contractOk ? {} : { error: `apply-direction exit ${rApply.exitCode}` }) });
  if (!contractOk) return finish('FAIL', 1, 'contract gagal');
  if (checkStop('contract')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after contract');

  // ---------- 8. build ----------
  const t6 = new Date().toISOString();
  const siteDir = join(runDir, 'site');
  mkdirSync(siteDir, { recursive: true });
  // Aset foto yang dirujuk kontrak harus ada di samping kontrak hasil
  // build (validator mengecek file di samping visual-contract.json).
  if (existsSync(join(contractDir, 'assets'))) cpSync(join(contractDir, 'assets'), join(siteDir, 'assets'), { recursive: true });
  const rBuild = runCmd(process.execPath, [ADES_CLI, 'build', draftContract, '--content', contentPath, '-o', siteDir, '--validate']);
  const buildOk = rBuild.exitCode === 0 && existsSync(join(siteDir, 'index.html'));
  // Atestasi operator (bukan hasil build): design-decisions, finish-intake,
  // unslop-signoff ditulis OPERATOR untuk versi ini dan ikut disalin dari
  // direktori sumber kontrak bila ada — judge (tahap 7) membacanya dari
  // site/qa/. Runner TIDAK mengarang isinya; bila tidak ada, judge
  // mengeskalasi seperti biasa. Tanpa jalur ini, judge pada run segar
  // tidak pernah bisa lolos (tiga file selalu tidak ada).
  const operatorQa = [];
  if (buildOk && contractSource) {
    const qaSrc = join(dirname(contractSource), 'qa');
    for (const f of ['design-decisions.json', 'finish-intake.json', 'unslop-signoff.json']) {
      const src = join(qaSrc, f);
      if (existsSync(src)) {
        mkdirSync(join(siteDir, 'qa'), { recursive: true });
        copyFileSync(src, join(siteDir, 'qa', f));
        operatorQa.push(f);
      }
    }
  }
  stepReport(8, 'build', buildOk ? 'PASS' : 'FAIL',
    { contract: draftContract, content: contentPath },
    { site: siteDir, indexHtml: buildOk ? join(siteDir, 'index.html') : null },
    { commands: [rBuild.command], rules: ['bin/ades.mjs build --validate: kontrak harus lolos structural check + repo validator v2.7, kalau tidak TIDAK ADA yang di-generate', 'run-pipeline: build gagal = eskalasi langsung (mengulang input yang sama tidak akan mengubah hasil)'], decisions: [], notes: buildOk ? [`Build lolos --validate. ${rBuild.stdout.split('\n').slice(-3).join(' ')}`, ...(operatorQa.length ? [`Atestasi operator disalin ke site/qa/: ${operatorQa.join(', ')} (ditulis operator, bukan pipeline).`] : ['Tidak ada atestasi operator di direktori sumber kontrak — judge akan mengeskalasi.'])] : [`Build gagal (exit ${rBuild.exitCode}). stdout: ${rBuild.stdout.slice(-800)} stderr: ${rBuild.stderr.slice(-500)}`] },
    { startedAt: t6, ...(buildOk ? {} : { error: `ades build --validate exit ${rBuild.exitCode}` }) });
  if (!buildOk) return finish('FAIL', 1, 'build --validate gagal — kontrak tidak lolos; perbaiki brief/kontrak, jangan longgarkan gate');
  if (checkStop('build')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after build');

  // ---------- 9. judge (loop maks 3 ronde, lalu eskalasi) ----------
  const t7 = new Date().toISOString();
  const orch = resolveOrchestrate();
  if (orch.missing) {
    stepReport(9, 'judge', 'NOT_VERIFIED',
      { site: siteDir, tool: orch.path },
      { orchestration: null },
      { commands: [], rules: ['scripts/orchestrate.mjs adalah orkestrator WAJIB Fase 18 — tahap yang tidak jalan = NOT_VERIFIED = FAIL'], decisions: [], notes: ['scripts/orchestrate.mjs tidak ditemukan — run BLOCKED, bukan lolos.'] },
      { startedAt: t7, error: 'scripts/orchestrate.mjs tidak ditemukan' });
    return finish('BLOCKED', 11, 'scripts/orchestrate.mjs tidak ditemukan');
  }
  if (orch.stub) stubbed = true;
  const rounds = [];
  let judgePassed = false;
  let judgeRounds = 0;
  // --local-first (Fase 23): stage yang gagal di ronde sebelumnya.
  // null = ronde berikut penuh (ronde 1, atau gagalnya bukan dari
  // stage review — mis. qa-site/eskalasi — sehingga tidak ada daftar
  // stage yang bisa diulang parsial).
  let pendingFailed = null;
  let partialPassedWithoutFullProof = false;
  for (let round = 1; round <= MAX_JUDGE_ROUNDS; round++) {
    const entry = { round };
    if (round > 1) {
      // Loop kembali ke build (input sama, deterministik) lalu judge lagi.
      const rb = runCmd(process.execPath, [ADES_CLI, 'build', draftContract, '--content', contentPath, '-o', siteDir, '--validate']);
      entry.build = { command: rb.command, exitCode: rb.exitCode, stdoutTail: rb.stdout.slice(-300) };
      if (rb.exitCode !== 0) { rounds.push(entry); break; }
    }
    const localFirstRound = Boolean(opts.localFirst) && round > 1 && Array.isArray(pendingFailed) && pendingFailed.length > 0;
    const only = localFirstRound ? pendingFailed : null;
    entry.kind = localFirstRound ? 'partial' : 'full';
    if (only) entry.only = [...only];
    const orchArgs = [orch.path, siteDir, '--round', String(round)];
    if (only) orchArgs.push('--only', only.join(','));
    const ro = runCmd(process.execPath, orchArgs);
    const orchReport = existsSync(join(siteDir, 'qa', 'orchestration.json')) ? readJson(join(siteDir, 'qa', 'orchestration.json')) : null;
    entry.judge = { command: ro.command, exitCode: ro.exitCode, verdict: orchReport?.verdict ?? null, escalations: orchReport?.escalations ?? [], stdoutTail: ro.stdout.slice(-400) };
    rounds.push(entry);
    judgeRounds = round;
    if (ro.exitCode === 0 && orchReport?.verdict === 'PASS') {
      if (localFirstRound) {
        // Ronde parsial lolos — BUKAN bukti akhir. Lanjut ke judge
        // penuh sekali (ronde berikut); bila ronde sudah habis,
        // run dieskalasi, bukan lolos.
        pendingFailed = null;
        if (round === MAX_JUDGE_ROUNDS) { partialPassedWithoutFullProof = true; break; }
        continue;
      }
      judgePassed = true;
      break;
    }
    // Gagal: daftar stage review yang gagal jadi bahan ronde parsial
    // berikut (bila --local-first). Gagal di luar review (eskalasi /
    // qa-site / commercial) tidak punya daftar stage — ronde berikut
    // penuh.
    const failed = (orchReport?.review?.results ?? [])
      .filter((r) => r.status === 'fail' || r.status === 'not_verified')
      .map((r) => r.stage);
    pendingFailed = failed.length ? failed : null;
  }
  stepReport(9, 'judge', judgePassed ? 'PASS' : 'FAIL',
    { site: siteDir, tool: orch.path, stub: orch.stub, maxRounds: MAX_JUDGE_ROUNDS, localFirst: Boolean(opts.localFirst) },
    { orchestration: join(siteDir, 'qa', 'orchestration.json'), verdict: judgePassed ? 'PASS' : 'FAIL' },
    { commands: rounds.flatMap((r) => [r.build?.command, r.judge?.command].filter(Boolean)), rules: ['scripts/orchestrate.mjs (Fase 18): 11 stage, stage tak jalan = NOT_VERIFIED = FAIL; judge FAIL mengembalikan build ke builder, orkestrator tidak pernah meng-override verdict', 'run-pipeline: FAIL -> loop ke build maks 3 ronde, lalu eskalasi ke operator', 'run-pipeline §9 (Fase 23 --local-first): ronde perbaikan hanya menjalankan stage yang gagal (--only); SETELAH semua yang gagal lolos, judge penuh (13 stage) TETAP dijalankan sekali sebagai bukti akhir — judge akhir tidak bisa dilewati'], decisions: [{ decision: judgePassed ? `Lolos judge di ronde ${judgeRounds}${opts.localFirst ? ' (termasuk satu judge penuh akhir sebagai bukti)' : ''}` : `Gagal judge ${judgeRounds} ronde — dieskalasi, TIDAK diloloskan diam-diam`, source: { repo: 'ades-muse', rule: 'scripts/orchestrate.mjs + run-pipeline.mjs §7' } }], notes: judgePassed ? (opts.localFirst ? [`Ronde: ${rounds.map((r) => `ronde ${r.round} ${r.kind}${r.only ? ` (hanya ${r.only.join(', ')})` : ''}`).join(' → ')} — judge penuh akhir lolos di ronde ${judgeRounds}.`] : []) : ['Eskalasi: orkestrator menolak build ini. Operator memutuskan langkah berikut (perbaiki brief/kontrak/direction, atau hentikan) — runner tidak memilih sendiri.', ...(partialPassedWithoutFullProof ? ['Ronde parsial terakhir lolos TAPI ronde habis sebelum judge penuh akhir dijalankan — tanpa bukti akhir, run TIDAK diloloskan.'] : [])] },
    { startedAt: t7, rounds, ...(judgePassed ? {} : { error: `judge gagal ${judgeRounds} ronde — dieskalasi` }) });
  if (!judgePassed) return finish('ESCALATED', 1, `judge gagal ${judgeRounds} ronde — dieskalasi ke operator`);
  if (checkStop('judge')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after judge');

  // ---------- 10. deploy ----------
  const t8 = new Date().toISOString();
  const deployDir = join(runDir, 'deploy');
  mkdirSync(deployDir, { recursive: true });
  copyFileSync(join(siteDir, 'index.html'), join(deployDir, 'index.html'));
  copyFileSync(draftContract, join(deployDir, 'visual-contract.json'));
  const deploySummary = {
    artifact: deployDir, files: ['index.html', 'visual-contract.json'],
    liveUrl: null,
    note: 'Belum ada URL live: deploy ke GitHub Pages dilakukan operator/koordinator dengan push (runner ini TIDAK push). Jangan klaim URL sebelum deploy benar-benar terjadi.',
  };
  writeFileSync(join(runDir, 'deploy-summary.json'), `${JSON.stringify(deploySummary, null, 2)}\n`);
  stepReport(10, 'deploy', 'PASS',
    { site: siteDir },
    { deployDir, summary: join(runDir, 'deploy-summary.json'), liveUrl: null },
    { commands: [`salin site/ -> ${deployDir}`], rules: ['run-pipeline: deploy = artefak siap deploy; URL live HANYA dicatat bila deploy benar-benar terjadi'], decisions: [{ decision: 'liveUrl dicatat null — tidak ada URL karangan', source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §8: jangan mengarang live URL' } }], notes: ['Langkah deploy (push ke Pages) ada di paket handover sebagai langkah manual operator.'] },
    { startedAt: t8 });
  if (checkStop('deploy')) return finish('STOPPED_AT', 12, 'berhenti di --stop-after deploy');

  // ---------- 11. handover ----------
  const t9 = new Date().toISOString();
  const handover = {
    runId, generatedAt: new Date().toISOString(), site: siteDir, deployDir,
    liveUrl: null,
    documents: ['brief.json', 'stack.json', 'direction/*-direction.json', 'contract/visual-contract.json', 'deploy-summary.json', 'OPERATOR_SUMMARY.md'],
    manualSteps: SELLING_GAPS.map((g) => ({ gap: g.name, id: g.id, type: 'MANUAL — bukan modul ADES', step: g.manual })),
    note: 'Tujuh gap menjual di atas TIDAK punya modul di ADES. Semuanya langkah manual operator; jangan pernah disajikan sebagai fitur otomatis.',
  };
  writeFileSync(join(runDir, 'handover.json'), `${JSON.stringify(handover, null, 2)}\n`);
  const handoverMd = [`# Handover — ${runId}`, '', `Site (lokal): \`${siteDir}\``, `Artefak deploy: \`${deployDir}\``, 'Live URL: _belum ada — deploy manual oleh operator (push ke GitHub Pages)._', '', '## Dokumen', ...handover.documents.map((d) => `- ${d}`), '', '## Langkah MANUAL operator (7 gap menjual — bukan modul)', ...handover.manualSteps.map((s, i) => `${i + 1}. **${s.gap}** — ${s.step}`), ''].join('\n');
  writeFileSync(join(runDir, 'HANDOVER.md'), handoverMd);
  stepReport(11, 'handover', 'PASS',
    { site: siteDir, deployDir, gaps: SELLING_GAPS.map((g) => g.id) },
    { handover: join(runDir, 'handover.json'), handoverMd: join(runDir, 'HANDOVER.md') },
    { commands: [], rules: ['run-pipeline: 7 gap menjual = langkah manual; testimoni/klien tidak pernah dikarang'], decisions: [{ decision: 'Handover diserahkan dengan 7 langkah manual eksplisit', source: { repo: 'ades-muse', rule: 'run-pipeline.mjs §9 + SELLING_GAPS' } }], notes: [] },
    { startedAt: t9 });

  return finish('PASS', 0, 'pipeline selesai — handover tertulis');

  function checkStop(stage) {
    return opts.stopAfter === stage;
  }

  function finish(finalStatus, code, note) {
    status = finalStatus;
    exitCode = code;
    failure = code === 0 ? null : note;
    const summary = [
      `# Operator Summary — ${runId}`,
      '',
      `Status: **${status}** (exit ${exitCode})`,
      `Mulai: ${startedAt} — selesai: ${new Date().toISOString()}`,
      `Run dir: \`${runDir}\``,
      stubbed ? '' : null,
      stubbed ? '**PERHATIAN: run ini memakai tool OVERRIDE/STUB (ADES_TOOL_DIR / ADES_ORCHESTRATE). Hasilnya BUKAN bukti verifikasi — hanya untuk test.**' : null,
      failure ? `Catatan: ${failure}` : null,
      '',
      '## Tahap',
      ...steps.map((s) => `- step-${s.n}-${s.name}: ${s.status}`),
      ...STAGES.filter((s) => !steps.some((x) => x.name === s)).map((s) => `- ${s}: TIDAK DIJALANKAN`),
      '',
      '## Yang harus dilakukan operator',
      ...(status === 'AWAITING_CONFIRMATION'
        ? ['1. Baca `brief.json` + `clarifying-questions.json` di run dir.', '2. Perbaiki/jawab pertanyaan klarifikasi pada brief.', '3. Jalankan lagi: `ades run --confirm <brief-yang-sudah-dikonfirmasi> --out <runs-dir>` (boleh tambah `--interview <file>` untuk jejak).']
        : status === 'AWAITING_DESIGN_APPROVAL'
          ? ['1. Buka design board: `design-preview/design-board.html` di run dir (atau URL live di step-6-gate.json bila sudah di-push).', '2. Nilai TULANG-nya (komposisi/grid/ritme/hero/tipe/palet) — bukan konten lengkap.', '3. Setuju: jalankan lagi dengan `--design-approved` (tambah flag lain yang sama).', '4. Tolak: revisi direction/brief, jalankan lagi dengan `--gate-round <n+1>` (maks 3 ronde gate).']
        : status === 'BLOCKED'
          ? [`1. Atasi blocker: ${failure}.`, '2. Jalankan lagi dari awal.']
          : status === 'ESCALATED' || status === 'FAIL'
            ? ((failure ?? '').includes('jarak direction')
              ? ['1. Baca `step-4-direction.json` (field distanceGate) — pendahulu mana yang terlalu dekat + tabel per sumbu (apa yang sama, apa yang beda).', '2. Ubah arah agar >= 4 sumbu bernilai BERBEDA (aksen, hero, momen, tipe, grid, ritme) — ganti nama/slug saja tidak cukup, karena check membandingkan NILAI deal. Bila ini ronde gate > 1, ronde baru harus berbeda dari ronde yang ditolak, bukan mengulangnya.', '3. Jalankan lagi dengan `--gate-round <n+1>`. Jangan longgarkan ambang.']
            : (failure ?? '').includes('kelengkapan direction')
              ? ['1. Baca `step-4-direction.json` (field completenessGate) — sumbu inti mana yang kosong dan kenapa.', '2. Perbaiki brief/referensi agar derivation mengisi sumbu itu, atau lengkapi direction; jangan longgarkan gate.', '3. Jalankan lagi dari awal.']
              : [`1. Baca laporan judge: \`site/qa/orchestration.json\` dan \`step-9-judge.json\`.`, '2. Putuskan: perbaiki brief/kontrak/direction, atau hentikan. Runner tidak memilih sendiri.'])
            : status === 'STOPPED_AT'
              ? [`1. Run berhenti di --stop-after ${opts.stopAfter} (inspeksi/test).`, '2. Jalankan lagi tanpa --stop-after untuk melanjutkan.']
              : ['1. Deploy artefak di `deploy/` (push ke GitHub Pages — manual, bukan oleh runner).', '2. Kerjakan 7 langkah manual di `HANDOVER.md`.', '3. Catat live URL yang sebenarnya setelah deploy.']),
      '',
      '## Laporan per tahap (INPUT / OUTPUT / PROSES)',
      ...steps.map((s) => `- \`step-${s.n}-${s.name}.json\``),
      '',
    ].filter((l) => l !== null).join('\n');
    writeFileSync(join(runDir, 'OPERATOR_SUMMARY.md'), summary);
    const result = { runId, runDir, status, exitCode, failure, stubbed, steps: steps.map((s) => ({ step: s.n, name: s.name, status: s.status, file: s.file })) };
    console.log(`run-pipeline: ${status} (exit ${exitCode}) — ${runDir}`);
    if (failure) console.log(`  ${failure}`);
    console.log(`  Ringkasan operator: ${join(runDir, 'OPERATOR_SUMMARY.md')}`);
    return result;
  }
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.interview && !opts.confirm)) {
    console.log(usage());
    process.exit(opts.help ? 0 : 2);
  }
  const result = runPipeline(opts);
  process.exit(result.exitCode);
}
