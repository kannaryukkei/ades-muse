#!/usr/bin/env node
/**
 * qa-fidelity.mjs — ADES Fase 23 (K15: Studi Referensi & Cek Fidelity).
 *
 * Stage QA fidelity S8: membandingkan screenshot hasil build dengan
 * screenshot referensi memakai craft-anything `web-pixels-compare`
 * (pure computation; rumus upstream: similarity =
 * (layout_similarity + perceptual_similarity) / 2 — layout = pangsa
 * tile 16px yang warna rata-ratanya cocok dalam ambang per-channel 24,
 * detail = mean SSIM brightness; terverifikasi dari kode + uji live
 * 13 Des 2026: PNG uji 200x100 -> layout 46%, detail 68%).
 *
 * Konfigurasi run: <site>/qa/fidelity-config.json
 *   {
 *     "referencePng": "qa/reference.png",   // path relatif ke site-dir (atau absolut)
 *     "buildPng": "qa/build.png",
 *     "threshold": 0.8,                     // similarity minimum — DIPUTUS OPERATOR PER PROYEK
 *     "referenceSource": "roda-pagi",       // id di qa/reference-sources.json / data/reference-sources.json
 *     "tolerance": 24,                      // opsional, default 24 (sama dengan upstream)
 *     "commonArea": true                    // opsional, default true
 *   }
 *
 * Ambang similarity DIBACA dari konfigurasi run/proyek — BUKAN angka
 * tetap di kode. Bila ambang tidak diset padahal konfigurasi fidelity
 * ada -> FAIL eksplisit "ambang belum diputus operator" (bukan silent
 * pass, bukan default sembunyi). Bila TIDAK ADA konfigurasi fidelity
 * sama sekali -> NOT_APPLICABLE (run ini tidak memakai cek fidelity;
 * tercatat eksplisit di review, bukan lolos diam-diam).
 *
 * Guard: bila referenceSource dideklarasikan, guard trade-dress
 * (scripts/qa-trade-dress.mjs) harus PASS atas run ini — referensi
 * tanpa sumber+izin tercatat tidak boleh dipakai sebagai pembanding.
 *
 * Exit codes (konvensi ADES): 0 PASS · 1 FAIL · 2 NOT_VERIFIED
 * (binary craft-anything tidak tersedia) · 0 NOT_APPLICABLE.
 *
 * Usage: node scripts/qa-fidelity.mjs <site-dir> [--install]
 *   Menulis <site>/qa/fidelity.json.
 */
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPixelsCompare } from './tools/craft-anything.mjs';
import { checkTradeDress } from './qa-trade-dress.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));

export async function runFidelityStage(siteDir, { install = false } = {}) {
  const site = resolve(siteDir);
  const configPath = join(site, 'qa', 'fidelity-config.json');
  const reportPath = join(site, 'qa', 'fidelity.json');
  mkdirSync(join(site, 'qa'), { recursive: true });
  const base = {
    tool: 'qa-fidelity.mjs',
    stage: 'fidelity',
    site,
    generatedAt: new Date().toISOString(),
  };
  const write = (report) => {
    writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    return report;
  };
  if (!existsSync(configPath)) {
    const report = {
      ...base,
      status: 'NOT_APPLICABLE',
      reason: 'tidak ada qa/fidelity-config.json — run ini tidak memakai cek fidelity-vs-reference (ambang maupun pembanding tidak dikonfigurasi); tercatat eksplisit, bukan lolos diam-diam',
    };
    write(report);
    return { report, exitCode: 0 };
  }
  let config;
  try {
    config = JSON.parse(readFileSync(configPath, 'utf8'));
  } catch (err) {
    const report = { ...base, status: 'FAIL', reason: `qa/fidelity-config.json tidak bisa dibaca sebagai JSON: ${err.message}` };
    write(report);
    return { report, exitCode: 1 };
  }
  // Ambang diputus operator per proyek — tanpa ambang, FAIL eksplisit.
  if (typeof config.threshold !== 'number' || !Number.isFinite(config.threshold) || config.threshold <= 0 || config.threshold > 1) {
    const report = {
      ...base,
      status: 'FAIL',
      reason: 'ambang belum diputus operator — qa/fidelity-config.json ada tapi tanpa threshold similarity yang valid (angka 0 < threshold <= 1); stage tidak memakai default sembunyi',
      config: { referencePng: config.referencePng ?? null, buildPng: config.buildPng ?? null, threshold: config.threshold ?? null },
    };
    write(report);
    return { report, exitCode: 1 };
  }
  const referencePng = config.referencePng ? resolve(site, config.referencePng) : null;
  const buildPng = config.buildPng ? resolve(site, config.buildPng) : null;
  if (!referencePng || !existsSync(referencePng)) {
    const report = { ...base, status: 'FAIL', reason: `referencePng tidak ditemukan: ${config.referencePng ?? '(tidak diset)'}` };
    write(report);
    return { report, exitCode: 1 };
  }
  if (!buildPng || !existsSync(buildPng)) {
    const report = { ...base, status: 'FAIL', reason: `buildPng tidak ditemukan: ${config.buildPng ?? '(tidak diset)'}` };
    write(report);
    return { report, exitCode: 1 };
  }
  // Guard trade-dress atas referensi yang dipakai sebagai pembanding.
  if (config.referenceSource) {
    const { report: guard } = checkTradeDress(site, { outDir: join(site, 'qa') });
    if (guard.status === 'FAIL') {
      const report = { ...base, status: 'FAIL', reason: `guard trade-dress gagal atas referensi '${config.referenceSource}' — lihat qa/trade-dress.json (${guard.violations.length} pelanggaran)` };
      write(report);
      return { report, exitCode: 1 };
    }
    if (guard.status === 'NOT_APPLICABLE') {
      const report = { ...base, status: 'FAIL', reason: `referensi '${config.referenceSource}' dipakai sebagai pembanding tapi tidak tercatat sumber+izinnya (guard trade-dress NOT_APPLICABLE) — catat dulu di qa/reference-sources.json` };
      write(report);
      return { report, exitCode: 1 };
    }
  }
  const tolerance = typeof config.tolerance === 'number' ? config.tolerance : 24;
  const commonArea = config.commonArea !== false;
  const result = await runPixelsCompare(referencePng, buildPng, { commonArea, tolerance, install });
  if (result.status === 'NOT_AVAILABLE') {
    const report = { ...base, status: 'NOT_VERIFIED', reason: result.reason, counts: null };
    write(report);
    return { report, exitCode: 2 };
  }
  if (result.status === 'error') {
    const report = { ...base, status: 'NOT_VERIFIED', reason: result.reason ?? result.summary, counts: null };
    write(report);
    return { report, exitCode: 2 };
  }
  const pass = result.similarity >= config.threshold;
  const report = {
    ...base,
    status: pass ? 'PASS' : 'FAIL',
    threshold: config.threshold,
    similarity: result.similarity,
    layout: result.layout,
    detail: result.detail,
    counts: {
      differingPixels: result.differingPixels,
      totalPixels: result.totalPixels,
      maxChannelDelta: result.maxChannelDelta,
    },
    comparable: result.comparable,
    identical: result.identical,
    referencePng: config.referencePng,
    buildPng: config.buildPng,
    referenceSource: config.referenceSource ?? null,
    tolerance,
    commonArea,
    summary: result.summary,
    reason: pass
      ? `similarity ${(result.similarity * 100).toFixed(2)}% >= ambang operator ${(config.threshold * 100).toFixed(0)}% (layout ${(result.layout * 100).toFixed(1)}%, detail ${(result.detail * 100).toFixed(1)}%)`
      : `similarity ${(result.similarity * 100).toFixed(2)}% < ambang operator ${(config.threshold * 100).toFixed(0)}% (layout ${(result.layout * 100).toFixed(1)}%, detail ${(result.detail * 100).toFixed(1)}%)`,
    binary: result.binary ?? null,
    binaryVersion: result.binaryVersion ?? null,
  };
  write(report);
  return { report, exitCode: pass ? 0 : 1 };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const install = argv.includes('--install');
  if (!siteDir) {
    console.error('Usage: node scripts/qa-fidelity.mjs <site-dir> [--install]');
    process.exit(2);
  }
  const { report, exitCode } = await runFidelityStage(siteDir, { install });
  console.log(`\nFIDELITY ${report.status} — ${report.reason}`);
  if (report.similarity !== undefined) {
    console.log(`  similarity ${(report.similarity * 100).toFixed(2)}% (layout ${(report.layout * 100).toFixed(2)}%, detail ${(report.detail * 100).toFixed(2)}%) vs ambang ${(report.threshold * 100).toFixed(0)}%`);
  }
  console.log(`Report: ${join(resolve(siteDir), 'qa', 'fidelity.json')}`);
  process.exit(exitCode);
}
