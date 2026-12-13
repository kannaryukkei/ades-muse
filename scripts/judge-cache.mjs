#!/usr/bin/env node
/**
 * judge-cache.mjs — ADES-Muse Fase 23 (Tugas A.1): judge inkremental + cache.
 *
 * Satu stage review yang deterministik dan statis (tidak memakai browser,
 * tidak memakai waktu, tidak menulis state antar-run) boleh dilewati bila
 * SEMUA input-nya byte-identik dengan run sebelumnya: hasilnya dipulihkan
 * dari cache dan dicatat sebagai status `cached` di review.json — bukan
 * silent pass. Cache yang basi (hash tidak cocok / format lama / versi
 * cache beda) TIDAK PERNAH dipakai sebagai PASS: stage jalan ulang.
 *
 * Stage yang DI-CACHE (input-nya bisa dienumerasi dengan yakin):
 *   impeccable, unslop, anti-default, wdg, motion, skill-rules, slop-id,
 *   trade-dress.
 *   Input tiap stage = (a) semua file situs di luar qa/, (b) file qa/ yang
 *   dibaca sebagai INPUT (finish-intake, unslop-signoff, design-decisions,
 *   reference-sources, fidelity-config, *-waivers, hallmark.json — yang
 *   terakhir dibaca unslop), (c) script stage itu sendiri + modul shared
 *   yang diimpor-nya + file data/*.json yang dirujuk sumber stage itu,
 *   (d) versi Node (lingkungan berubah = cache basi).
 *   File qa/ lain (laporan stage, review.json, orchestration.json,
 *   fingerprint-log.json, judge-cache/ sendiri) TIDAK masuk hash:
 *   laporan adalah output, bukan input.
 *
 * Stage yang TIDAK di-cache (bila ragu soal input, JANGAN cache):
 *   taste-pregate, hallmark, ux-rules — memakai render Chromium
 *   (pengukuran viewport/waktu, tidak deterministik byte-per-byte) dan
 *   hallmark menulis fingerprint-log.json yang mengubah run berikutnya.
 *   impeccable-binary — menjalankan binary eksternal (ketersediaan +
 *   versi binary di luar file yang di-hash).
 *   fidelity — memakai binary pixels-compare eksternal dan PNG yang
 *   dirujuk config bisa berada di luar direktori situs.
 *
 * Hanya hasil PASS dan NOT_APPLICABLE yang di-cache. FAIL dan
 * NOT_VERIFIED selalu jalan ulang — kegagalan yang mungkin flaky atau
 * lingkungan tidak boleh membeku jadi "gagal selamanya" di cache.
 *
 * Kunci volatile di JSON input (generatedAt/timestamp/startedAt/
 * finishedAt) dihapus sebelum hashing: stempel waktu bukan input
 * keputusan stage. Isi lain yang berubah (mis. hallmark.json yang
 * fingerprint-nya bertambah) tetap membatalkan cache — jujur.
 *
 * Cache hidup di <site>/qa/judge-cache/<stage>.json, jadi ia hidup
 * lintas ronde judge dalam satu run DAN saat orchestrate dijalankan
 * ulang pada direktori situs yang sama (juga ikut tersalin bila situs
 * disalin). Format:
 *   { version, stage, inputHash, result: {status, exitCode, counts,
 *     detail, stdout}, report: <isi qa/<stage>.json atau null>, cachedAt }
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

export const CACHE_VERSION = 1;

/** Stage review yang boleh di-cache — lihat header soal alasan tiap stage. */
export const CACHEABLE_STAGES = new Set([
  'impeccable', 'unslop', 'anti-default', 'wdg',
  'motion', 'skill-rules', 'slop-id', 'trade-dress',
]);

/** File qa/ yang dibaca stage sebagai INPUT (bukan laporan output). */
export const QA_INPUT_FILES = [
  'hallmark.json',
  'finish-intake.json',
  'unslop-signoff.json',
  'design-decisions.json',
  'reference-sources.json',
  'fidelity-config.json',
];

const VOLATILE_KEYS = new Set(['generatedAt', 'timestamp', 'startedAt', 'finishedAt']);
const CACHEABLE_STATUSES = new Set(['pass', 'not_applicable']);

function stripVolatile(value) {
  if (Array.isArray(value)) return value.map(stripVolatile);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (VOLATILE_KEYS.has(k)) continue;
      out[k] = stripVolatile(v);
    }
    return out;
  }
  return value;
}

function hashFile(h, path) {
  h.update(readFileSync(path));
}

/** File data/*.json yang dirujuk sebuah script stage (dua gaya penulisan). */
export function dataFilesReferenced(scriptPath, repoRoot) {
  const src = readFileSync(scriptPath, 'utf8');
  const names = new Set();
  for (const m of src.matchAll(/['"]data\/([A-Za-z0-9._-]+\.json)['"]/g)) names.add(m[1]);
  for (const m of src.matchAll(/'data',\s*'([A-Za-z0-9._-]+\.json)'/g)) names.add(m[1]);
  const out = [];
  for (const name of [...names].sort()) {
    const p = join(repoRoot, 'data', name);
    if (existsSync(p)) out.push(p);
  }
  return out;
}

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(p, out);
    else if (entry.isFile()) out.push(p);
  }
  return out;
}

/**
 * Hash sha256 atas semua input stage. Deterministik: file diurutkan,
 * path relatif ikut di-hash, isi JSON input di-hash sesudah kunci
 * volatile dihapus.
 */
export function computeInputHash(siteDir, stageId, { scriptsDir = HERE, repoRoot = resolve(HERE, '..') } = {}) {
  const site = resolve(siteDir);
  const scripts = scriptsDir;
  const repo = repoRoot;
  const h = createHash('sha256');
  h.update(`judge-cache v${CACHE_VERSION}\n`);
  h.update(`stage=${stageId}\n`);
  h.update(`node=${process.version}\n`);

  // (a) semua file situs di luar qa/ (path relatif + isi).
  for (const file of walkFiles(site)) {
    const rel = relative(site, file);
    if (rel === 'qa' || rel.startsWith('qa/') || rel.startsWith('qa\\')) continue;
    h.update(`site:${rel}\n`);
    hashFile(h, file);
  }
  // (b) file qa/ yang dibaca sebagai INPUT.
  const qaDir = join(site, 'qa');
  for (const name of QA_INPUT_FILES) {
    const p = join(qaDir, name);
    if (!existsSync(p)) { h.update(`qa-missing:${name}\n`); continue; }
    h.update(`qa:${name}\n`);
    try {
      h.update(JSON.stringify(stripVolatile(JSON.parse(readFileSync(p, 'utf8')))));
    } catch {
      hashFile(h, p);
    }
  }
  for (const file of existsSync(qaDir) ? readdirSync(qaDir).filter((f) => f.endsWith('-waivers.json')) : []) {
    h.update(`qa:${file}\n`);
    try {
      h.update(JSON.stringify(stripVolatile(JSON.parse(readFileSync(join(qaDir, file), 'utf8')))));
    } catch {
      hashFile(h, join(qaDir, file));
    }
  }
  // (c) kode stage + modul shared + data yang dirujuk.
  const stageScript = join(scripts, `qa-${stageId}.mjs`);
  const codeFiles = [stageScript, join(scripts, 'qa-review-shared.mjs'), join(scripts, 'qa-direction-shared.mjs'), join(scripts, 'qa-hallmark.mjs')];
  for (const p of codeFiles) {
    if (!existsSync(p)) { h.update(`code-missing:${p}\n`); continue; }
    h.update(`code:${relative(repo, p)}\n`);
    hashFile(h, p);
  }
  if (existsSync(stageScript)) {
    for (const p of dataFilesReferenced(stageScript, repo)) {
      h.update(`data:${relative(repo, p)}\n`);
      hashFile(h, p);
    }
  }
  return h.digest('hex');
}

export function cachePath(siteDir, stageId) {
  return join(resolve(siteDir), 'qa', 'judge-cache', `${stageId}.json`);
}

/**
 * Baca cache stage. Mengembalikan entri cache bila valid dan hash cocok,
 * atau null bila tidak ada / basi / rusak / versi beda — pemanggil lalu
 * menjalankan stage seperti biasa (tidak pernah PASS dari cache basi).
 */
export function readCache(siteDir, stageId, inputHash) {
  if (!CACHEABLE_STAGES.has(stageId)) return null;
  const p = cachePath(siteDir, stageId);
  if (!existsSync(p)) return null;
  try {
    const entry = JSON.parse(readFileSync(p, 'utf8'));
    if (!entry || typeof entry !== 'object') return null;
    if (entry.version !== CACHE_VERSION) return null;
    if (entry.stage !== stageId) return null;
    if (entry.inputHash !== inputHash) return null;
    if (!entry.result || !CACHEABLE_STATUSES.has(entry.result.status)) return null;
    if (typeof entry.cachedAt !== 'string') return null;
    return entry;
  } catch {
    return null; // cache rusak -> jalan ulang, bukan gagal
  }
}

/** Simpan hasil stage (hanya PASS / NOT_APPLICABLE yang disimpan). */
export function writeCache(siteDir, stageId, inputHash, result, report) {
  if (!CACHEABLE_STAGES.has(stageId)) return null;
  if (!result || !CACHEABLE_STATUSES.has(result.status)) return null;
  const entry = {
    version: CACHE_VERSION,
    stage: stageId,
    inputHash,
    result: {
      status: result.status,
      exitCode: result.exitCode ?? null,
      counts: result.counts ?? null,
      detail: result.detail ?? '',
      stdout: result.stdout ?? '',
    },
    report: report ?? null,
    cachedAt: new Date().toISOString(),
  };
  const p = cachePath(siteDir, stageId);
  mkdirSync(join(resolve(siteDir), 'qa', 'judge-cache'), { recursive: true });
  writeFileSync(p, `${JSON.stringify(entry, null, 2)}\n`);
  return entry;
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const [siteDir, stageId] = process.argv.slice(2);
  if (!siteDir || !stageId) {
    console.error('Usage: node scripts/judge-cache.mjs <site-dir> <stage-id>');
    process.exit(2);
  }
  const hash = computeInputHash(siteDir, stageId);
  const hit = readCache(siteDir, stageId, hash);
  console.log(JSON.stringify({ stage: stageId, cacheable: CACHEABLE_STAGES.has(stageId), inputHash: hash, hit: Boolean(hit), cachedAt: hit?.cachedAt ?? null }, null, 2));
}
