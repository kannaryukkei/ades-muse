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
 * Fase 23 (Tugas A): pemangkas waktu, tanpa melonggarkan gate apa pun.
 * - Judge inkremental + cache (scripts/judge-cache.mjs): stage statis
 *   yang input-nya byte-identik dengan run sebelumnya dipulihkan dari
 *   cache dan dicatat status `cached` (bukan silent pass); cache basi
 *   tidak pernah dipakai sebagai PASS. Render stage + binary stage
 *   tidak di-cache (lihat judge-cache.mjs).
 * - Stage paralel: taste-pregate tetap pertama (pre-gate), lalu
 *   hallmark sendiri (unslop membaca qa/hallmark.json — dependensi
 *   nyata), lalu sisanya bersamaan dengan konkurensi maks 3 (VM kecil,
 *   1.5 CPU). Tiap stage menulis qa/<stage>.json sendiri (file
 *   berbeda — aman paralel). Urutan laporan, exit code, dan verdict
 *   identik dengan sekuensial; ADES_REVIEW_SEQUENTIAL=1 memaksa
 *   perilaku lama untuk perbandingan/debug.
 * - `--only <a,b,c>`: jalankan hanya stage yang disebut (dipakai
 *   --local-first di run-pipeline.mjs: ronde perbaikan hanya
 *   menjalankan stage yang gagal). Verdict dihitung atas stage yang
 *   dijalankan saja; judge penuh tetap wajib sebagai bukti akhir
 *   (lihat run-pipeline.mjs).
 *
 * Usage: node scripts/qa-review.mjs <site-dir> [--round k] [--only a,b,c]
 *   Writes <site>/qa/review.json. Exit 0 when every stage passes,
 *   1 otherwise.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeInputHash, readCache, writeCache, CACHEABLE_STAGES } from './judge-cache.mjs';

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

export { STAGES as REVIEW_STAGES };

/** Konkurensi maks stage paralel (VM kecil, 1.5 CPU). */
export const MAX_PARALLEL = 3;

function readJsonIfExists(path) {
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return null;
  }
}

function reportPath(siteDir, stageId) {
  return join(siteDir, 'qa', `${stageId}.json`);
}

/** Jalankan satu stage sebagai subprocess; kembalikan { status, stdout, stderr, error }. */
function spawnStage(scriptPath, args) {
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [scriptPath, ...args], { encoding: 'utf8', timeout: 300000 });
    let stdout = '';
    let stderr = '';
    child.stdout?.on('data', (d) => { stdout += d; });
    child.stderr?.on('data', (d) => { stderr += d; });
    child.on('error', (err) => resolvePromise({ status: null, stdout, stderr, error: err }));
    child.on('close', (status) => resolvePromise({ status, stdout, stderr, error: null }));
  });
}

function tail(text) {
  return (text ?? '').trim().split('\n').slice(-6).join('\n');
}

/**
 * Terjemahkan hasil subprocess + laporan stage menjadi satu record
 * hasil — logika verdict yang SAMA dengan runner sekuensial lama
 * (tidak ada ambang yang diubah di sini).
 */
function interpretResult(stage, res, siteDir) {
  const report = readJsonIfExists(reportPath(siteDir, stage.id));
  const counts = report?.counts ?? null;
  if (res.status === 0 && report?.status === 'NOT_APPLICABLE') {
    return {
      stage: stage.id, script: stage.script, status: 'not_applicable',
      exitCode: 0, counts, detail: report?.reason ?? 'tidak berlaku untuk run ini',
      stdout: tail(res.stdout),
    };
  }
  if (res.status === 2 && report?.status === 'NOT_VERIFIED') {
    return {
      stage: stage.id, script: stage.script, status: 'not_verified',
      exitCode: 2, counts, detail: report?.reason ?? 'tool tidak tersedia',
      stdout: tail(res.stdout),
    };
  }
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
  } else if (report && report.verdict && !['PASS', 'SHIP', 'VETO PASS'].includes(report.verdict)) {
    status = 'fail';
    detail = report.verdict;
  }
  return {
    stage: stage.id, script: stage.script, status, exitCode: res.status,
    counts, detail, stdout: tail(res.stdout),
  };
}

/**
 * Jalankan satu stage: cek cache dulu (stage statis saja), bila miss
 * jalankan subprocess-nya lalu simpan hasilnya ke cache bila lolos.
 */
async function runOneStage(stage, siteDir, round) {
  const scriptPath = join(HERE, stage.script);
  if (!existsSync(scriptPath)) {
    return { stage: stage.id, status: 'not_verified', detail: `script ${stage.script} tidak ditemukan` };
  }
  const args = [siteDir, ...stage.args(round)];
  let inputHash = null;
  if (CACHEABLE_STAGES.has(stage.id)) {
    try {
      inputHash = computeInputHash(siteDir, stage.id);
      const hit = readCache(siteDir, stage.id, inputHash);
      if (hit) {
        // Pulihkan laporan stage agar direktori situs tetap konsisten
        // (tahap lain/orchestrate membaca qa/<stage>.json).
        if (hit.report) {
          mkdirSync(join(resolve(siteDir), 'qa'), { recursive: true });
          writeFileSync(reportPath(siteDir, stage.id), `${JSON.stringify(hit.report, null, 2)}\n`);
        }
        return {
          stage: stage.id, script: stage.script, status: 'cached',
          cachedFrom: hit.result.status, cachedAt: hit.cachedAt,
          exitCode: hit.result.exitCode, counts: hit.result.counts,
          detail: hit.result.detail, stdout: hit.result.stdout,
        };
      }
    } catch {
      inputHash = null; // hash/cache gagal -> jalan biasa, bukan gagal
    }
  }
  const res = await spawnStage(scriptPath, args);
  const result = interpretResult(stage, res, siteDir);
  if (inputHash && (result.status === 'pass' || result.status === 'not_applicable')) {
    try {
      writeCache(siteDir, stage.id, inputHash, result, readJsonIfExists(reportPath(siteDir, stage.id)));
    } catch { /* cache gagal ditulis -> hasil tetap berlaku */ }
  }
  return result;
}

/**
 * Jalankan daftar stage dengan batas konkurensi; hasil dikembalikan
 * dalam urutan daftar (bukan urutan selesai) agar laporan stabil.
 */
async function runWithLimit(stages, siteDir, round, limit) {
  const out = new Array(stages.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, stages.length) }, async () => {
    while (next < stages.length) {
      const i = next++;
      out[i] = await runOneStage(stages[i], siteDir, round);
    }
  });
  await Promise.all(workers);
  return out;
}

export async function runReview(siteDir, round = 1, { only = null, concurrency = MAX_PARALLEL } = {}) {
  const wanted = only ? new Set(only) : null;
  const selected = STAGES.filter((s) => !wanted || wanted.has(s.id));
  if (wanted) {
    const unknown = [...wanted].filter((id) => !STAGES.some((s) => s.id === id));
    if (unknown.length) throw new Error(`qa-review: stage tidak dikenal di --only: ${unknown.join(', ')}`);
  }
  const byId = new Map(selected.map((s) => [s.id, s]));
  const sequential = process.env.ADES_REVIEW_SEQUENTIAL === '1';
  const results = [];
  const runWave = async (ids) => {
    const wave = ids.map((id) => byId.get(id)).filter(Boolean);
    if (!wave.length) return;
    if (sequential || wave.length === 1) {
      for (const stage of wave) results.push(await runOneStage(stage, siteDir, round));
    } else {
      results.push(...await runWithLimit(wave, siteDir, round, concurrency));
    }
  };
  // Gelombang 1: taste-pregate sendiri (pre-gate deterministik).
  // Gelombang 2: hallmark sendiri (unslop membaca qa/hallmark.json).
  // Gelombang 3: sisanya paralel (konkurensi maks 3).
  await runWave(['taste-pregate']);
  await runWave(['hallmark']);
  await runWave(selected.filter((s) => s.id !== 'taste-pregate' && s.id !== 'hallmark').map((s) => s.id));
  // Susun ulang mengikuti urutan kanonik STAGES (bukan urutan gelombang).
  const order = new Map(STAGES.map((s, i) => [s.id, i]));
  results.sort((a, b) => order.get(a.stage) - order.get(b.stage));
  const failed = results.filter((r) => r.status !== 'pass' && r.status !== 'not_applicable' && r.status !== 'cached');
  return { siteDir, round, verdict: failed.length ? 'FAIL' : 'PASS', results };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const roundIdx = argv.indexOf('--round');
  const round = roundIdx >= 0 ? Number(argv[roundIdx + 1] ?? 1) : 1;
  const onlyIdx = argv.indexOf('--only');
  const only = onlyIdx >= 0 ? (argv[onlyIdx + 1] ?? '').split(',').map((s) => s.trim()).filter(Boolean) : null;
  if (!siteDir) {
    console.error('Usage: node scripts/qa-review.mjs <site-dir> [--round k] [--only a,b,c]');
    process.exit(2);
  }
  const { verdict, results } = await runReview(siteDir, round, { only }).catch((err) => {
    console.error(err.message);
    process.exit(2);
  });
  const outPath = join(resolve(siteDir), 'qa', 'review.json');
  mkdirSync(join(resolve(siteDir), 'qa'), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify({ tool: 'qa-review.mjs', stages: ['taste-pregate', 'hallmark', 'impeccable', 'impeccable-binary', 'unslop', 'ux-rules', 'anti-default', 'wdg', 'motion', 'skill-rules', 'slop-id', 'trade-dress', 'fidelity'], site: siteDir, round, verdict, results, only: only ?? undefined }, null, 2)}\n`);
  console.log(`\nREVIEW ${verdict} (round ${round})`);
  for (const r of results) {
    const c = r.counts ? ` — ${JSON.stringify(r.counts)}` : '';
    const cached = r.status === 'cached' ? ` (cached, dari ${r.cachedFrom})` : '';
    console.log(`  ${r.status === 'pass' || r.status === 'cached' ? 'PASS' : r.status.toUpperCase()} ${r.stage}${c}${r.detail ? ` (${r.detail})` : ''}${cached}`);
  }
  console.log(`Report: ${outPath}`);
  process.exit(verdict === 'PASS' ? 0 : 1);
}
