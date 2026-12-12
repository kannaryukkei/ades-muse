#!/usr/bin/env node
/**
 * scripts/tools/playwright.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Probe status untuk Playwright (Microsoft, Apache-2.0) — driver
 * tunggal semua gate render ADES. Ini BUKAN runner: eksekusi nyata
 * Playwright adalah gate render itu sendiri (scripts/qa-site.mjs
 * dkk.). Probe ini hanya menjawab: apakah paket terpasang, versi
 * berapa, dan apakah browser ter-cache — supaya `ades tools status`
 * bisa melaporkan driver dengan jujur tanpa menjalankan satu pun gate.
 *
 * Exit codes: 0 probe selesai (installed true/false ada di JSON —
 * probe bukan verdict, jadi tidak ada NOT_AVAILABLE di sini).
 *
 * Usage: node scripts/tools/playwright.mjs [--json]
 *
 * Verified 13 Des 2026: cache browser ADA di VM ini —
 * ~/.cache/ms-playwright/chromium_headless_shell-1255 (+ ffmpeg-1013),
 * binary chrome-headless-shell ditemukan. Paket npm playwright di repo
 * di-pin 1.65.1 (package.json); npm latest 1.66.0.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { loadManifest, findRepoRoot } from './index.mjs';

export function probePlaywright() {
  const repoRoot = findRepoRoot();
  const pkgPath = repoRoot ? join(repoRoot, 'node_modules', 'playwright', 'package.json') : null;
  const installed = Boolean(pkgPath && existsSync(pkgPath));
  let version = null;
  if (installed) {
    try { version = JSON.parse(readFileSync(pkgPath, 'utf8')).version ?? null; } catch { version = null; }
  }
  const browserCache = join(homedir(), '.cache', 'ms-playwright');
  const browsers = existsSync(browserCache)
    ? readdirSync(browserCache).filter((d) => d.startsWith('chromium') || d.startsWith('firefox') || d.startsWith('webkit'))
    : [];
  return {
    tool: 'playwright',
    status: installed ? 'installed' : 'not-installed',
    installed,
    version,
    browsers,
    browserCache,
    summary: installed
      ? `playwright ${version ?? '?'} terpasang; browser ter-cache: ${browsers.join(', ') || 'tidak ada'}`
      : `playwright TIDAK terpasang di repo (jalankan: npm install); browser ter-cache: ${browsers.join(', ') || 'tidak ada'}`,
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const result = probePlaywright();
  const jsonOnly = process.argv.includes('--json');
  if (jsonOnly) console.log(JSON.stringify(result, null, 2));
  else console.log(result.summary);
  process.exit(0);
}
