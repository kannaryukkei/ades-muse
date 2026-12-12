#!/usr/bin/env node
/**
 * scripts/tools/lighthouse.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Thin wrapper that delegates to the existing scripts/run-lighthouse.mjs
 * (Fase 15 Bagian C, Pekerja 3). Lighthouse itself (GoogleChrome,
 * Apache-2.0) is an npm package; it is NOT installed by this wrapper —
 * the operator installs it (`npm install -g lighthouse`) and this
 * wrapper reports NOT_AVAILABLE (exit 2) when the binary is absent,
 * exactly like run-lighthouse.mjs does. Lighthouse is a MEASURING
 * tool, not the standard: the thresholds (LCP ≤2500ms, CLS ≤0.1,
 * INP ≤200ms) are ADES's, not Lighthouse's score.
 *
 * Exit codes (forwarded from run-lighthouse.mjs): 0 lolos ambang ·
 * 1 gagal ambang · 2 NOT_VERIFIED (binary tidak terpasang / run gagal).
 *
 * Usage: node scripts/tools/lighthouse.mjs <url> [--out <dir>]
 *
 * Verified 13 Des 2026 (lighthouse 13.8.0 via npx): --version → 13.8.0;
 * full run atas situs uji lokal dengan CHROME_PATH ke chrome-headless-shell
 * cache Playwright → performance 0.91 / accessibility 0.54 / seo 0.8,
 * LCP 0.6s, CLS 0, exit 0.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadManifest, findRepoRoot, run, which, notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT } from './index.mjs';

export function runLighthouse(url, { outDir = 'qa' } = {}) {
  const { repoRoot } = loadManifest();
  const script = repoRoot ? join(repoRoot, 'scripts', 'run-lighthouse.mjs') : null;
  if (!script || !existsSync(script)) {
    return { ...notAvailable('lighthouse', 'scripts/run-lighthouse.mjs tidak ditemukan di repo — wrapper tidak bisa mendelegasikan'), exitCode: NOT_AVAILABLE_EXIT };
  }
  if (!which('lighthouse')) {
    return { ...notAvailable('lighthouse', 'binary `lighthouse` tidak ditemukan di mesin ini. Instal: npm install -g lighthouse (lalu jalankan ulang). npx TIDAK dipakai otomatis — download paket besar bukan bagian dari run QA.'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const res = run(process.execPath, [script, url, '--out', outDir], { stdio: 'inherit' });
  const status = res.status === 0 ? 'pass' : res.status === 1 ? 'fail' : 'NOT_VERIFIED';
  return { tool: 'lighthouse', status, exitCode: res.status ?? 1, url, outDir };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const url = argv.find((a) => !a.startsWith('--'));
  const outIdx = argv.indexOf('--out');
  const outDir = outIdx >= 0 && argv[outIdx + 1] ? argv[outIdx + 1] : 'qa';
  if (!url) {
    console.error('Usage: node scripts/tools/lighthouse.mjs <url> [--out <dir>]');
    process.exit(1);
  }
  const result = runLighthouse(url, { outDir });
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('lighthouse', result.reason));
  }
  if (result.status === 'NOT_VERIFIED') {
    console.log('run-lighthouse: NOT_VERIFIED — lihat output di atas.');
    process.exit(2);
  }
  process.exit(result.exitCode);
}
