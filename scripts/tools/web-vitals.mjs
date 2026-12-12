#!/usr/bin/env node
/**
 * scripts/tools/web-vitals.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Thin wrapper that delegates to the existing
 * scripts/measure-web-vitals.mjs (web-vitals iife 5.3.0, sudah di-vendor
 * di scripts/vendor/web-vitals.iife.js; GoogleChrome, Apache-2.0).
 * Satu-satunya pengukur performa nyata (LCP/CLS/INP field data via
 * Playwright); tidak ada script yang di-emit ke halaman tamu.
 *
 * Exit codes: diteruskan dari measure-web-vitals.mjs (0 pengukuran
 * selesai · 2 NOT_VERIFIED bila Playwright/browser tidak tersedia).
 *
 * Usage: node scripts/tools/web-vitals.mjs <url>
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadManifest, run, notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT } from './index.mjs';

export function runWebVitals(url) {
  const { repoRoot } = loadManifest();
  const script = repoRoot ? join(repoRoot, 'scripts', 'measure-web-vitals.mjs') : null;
  if (!script || !existsSync(script)) {
    return { ...notAvailable('web-vitals', 'scripts/measure-web-vitals.mjs tidak ditemukan di repo — wrapper tidak bisa mendelegasikan'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const iife = join(repoRoot, 'scripts', 'vendor', 'web-vitals.iife.js');
  if (!existsSync(iife)) {
    return { ...notAvailable('web-vitals', 'scripts/vendor/web-vitals.iife.js tidak ada di repo — pengukuran tidak bisa jalan'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const res = run(process.execPath, [script, url], { stdio: 'inherit' });
  return { tool: 'web-vitals', status: res.status === 0 ? 'pass' : 'NOT_VERIFIED', exitCode: res.status ?? 1, url };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const url = argv.find((a) => !a.startsWith('--'));
  if (!url) {
    console.error('Usage: node scripts/tools/web-vitals.mjs <url>');
    process.exit(1);
  }
  const result = runWebVitals(url);
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('web-vitals', result.reason));
  }
  process.exit(result.exitCode);
}
