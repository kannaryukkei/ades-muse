#!/usr/bin/env node
/**
 * run-lighthouse.mjs — Eksekusi Lighthouse nyata di Step 6 (Fase 15 Bagian C, Pekerja 3).
 *
 * Sumber: lighthouse (GoogleChrome/lighthouse, Apache-2.0, skor 5, juara
 * qa.performance cadangan). Gap yang ditutup: ambang LCP ≤2,5 dtk / CLS ≤0,1 /
 * INP ≤200 ms selama ini hanya standar di atas kertas — TIDAK ADA satu pun
 * run Lighthouse di scripts/ (grep 0 hasil, audit Fase 8 batch2). Syarat
 * masuknya sebagai eksekusi, bukan standar: di-wire jadi run nyata di
 * Step 6; kalau tetap hanya target di handover, nilainya nol.
 *
 * Kejujuran: bila binary `lighthouse` tidak terpasang di mesin ini, skrip
 * TIDAK memalsukan hasil — ia keluar dengan status NOT_VERIFIED (exit 2)
 * dan instruksi instalasi. Lighthouse tetap cadangan standar/target
 * (web-vitals adalah pengukur nyata utama — scripts/measure-web-vitals.mjs).
 *
 * Usage: node scripts/run-lighthouse.mjs <url> [--out <dir>]
 *   Menjalankan lighthouse --output=json --only-categories=
 *   performance,accessibility,best-practices,seo --chrome-flags="--headless=new"
 *   dan menulis <out>/lighthouse.json. Exit 0 lolos ambang, 1 gagal ambang,
 *   2 NOT_VERIFIED (lighthouse tidak terpasang).
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const exec = promisify(execFile);

const THRESHOLDS = { lcpMs: 2500, cls: 0.1, inpMs: 200 };

async function which(cmd) {
  try { await exec('which', [cmd]); return true; } catch { return false; }
}

export async function run(url, outDir = 'qa') {
  if (!url) { console.error('usage: node scripts/run-lighthouse.mjs <url> [--out <dir>]'); return 2; }
  const hasBin = await which('lighthouse');
  if (!hasBin) {
    console.log('run-lighthouse: NOT_VERIFIED — binary `lighthouse` tidak ditemukan di mesin ini.');
    console.log('  Instal: npm install -g lighthouse  (lalu jalankan ulang). npx TIDAK dipakai otomatis — download paket besar bukan bagian dari run QA.');
    console.log('  Sementara itu ambang performa diukur nyata oleh web-vitals: node scripts/measure-web-vitals.mjs <url>');
    return 2;
  }
  const cmd = 'lighthouse';
  const cmdArgs = [url, '--output=json', '--output-path=stdout', '--only-categories=performance,accessibility,best-practices,seo', '--chrome-flags=--headless=new', '--quiet'];
  let stdout;
  try {
    ({ stdout } = await exec(cmd, cmdArgs, { maxBuffer: 64 * 1024 * 1024 }));
  } catch (e) {
    console.log(`run-lighthouse: NOT_VERIFIED — eksekusi lighthouse gagal: ${(e.message || '').split('\n')[0]}`);
    return 2;
  }
  let report;
  try { report = JSON.parse(stdout.slice(stdout.indexOf('{'))); }
  catch {
    console.log('run-lighthouse: NOT_VERIFIED — output lighthouse bukan JSON yang bisa diparse.');
    return 2;
  }
  const audits = report.audits || {};
  const lcp = audits['largest-contentful-paint']?.numericValue ?? null;
  const cls = audits['cumulative-layout-shift']?.numericValue ?? null;
  const inp = audits['interaction-to-next-paint']?.numericValue ?? null;
  const cats = report.categories || {};
  const summary = {
    tool: 'run-lighthouse', url, thresholds: THRESHOLDS,
    metrics: { lcpMs: lcp, cls, inpMs: inp },
    scores: Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, v.score])),
    generatedAt: new Date().toISOString(),
  };
  const fails = [];
  if (lcp !== null && lcp > THRESHOLDS.lcpMs) fails.push(`LCP ${Math.round(lcp)}ms > ${THRESHOLDS.lcpMs}ms`);
  if (cls !== null && cls > THRESHOLDS.cls) fails.push(`CLS ${cls} > ${THRESHOLDS.cls}`);
  if (inp !== null && inp > THRESHOLDS.inpMs) fails.push(`INP ${Math.round(inp)}ms > ${THRESHOLDS.inpMs}ms`);
  summary.verdict = fails.length ? 'FAIL' : 'PASS';
  summary.failures = fails;
  await mkdir(outDir, { recursive: true });
  await writeFile(join(outDir, 'lighthouse.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log(`run-lighthouse: ${summary.verdict} — LCP ${lcp === null ? 'n/a' : Math.round(lcp) + 'ms'} · CLS ${cls ?? 'n/a'} · INP ${inp === null ? 'n/a' : Math.round(inp) + 'ms'}${fails.length ? ` — ${fails.join('; ')}` : ''}`);
  return fails.length ? 1 : 0;
}

const args = process.argv.slice(2);
const url = args[0];
let outDir = 'qa';
const outIdx = args.indexOf('--out');
if (outIdx >= 0 && args[outIdx + 1]) outDir = args[outIdx + 1];
process.exitCode = await run(url, outDir);
