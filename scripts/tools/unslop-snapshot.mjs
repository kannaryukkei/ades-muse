#!/usr/bin/env node
/**
 * scripts/tools/unslop-snapshot.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Wrapper for unslop's snapshot.mjs (heydamir/unslop, CC BY 4.0).
 * Atribusi wajib bila mengutip/adaptasi: kredit ke Damir Sokolovsky
 * (@heydamir) + tautan balik ke https://github.com/heydamir/unslop.
 * Skrip (234 baris) diunduh saat runtime dari komit yang di-pin dan
 * diverifikasi SHA-256 — TIDAK di-commit ke repo. Saat jalan, skrip
 * butuh Playwright (atau Chrome sistem) — wrapper memeriksa dulu dan
 * keluar NOT_AVAILABLE bila tidak ada, bukan pura-pura memotret.
 * story.mjs / story-path.mjs (pipeline video) TIDAK di-wrap: itu
 * toolchain video, bukan alat QA (lihat data/tools.json,
 * entri unslop-story).
 *
 * Exit codes: diteruskan dari snapshot.mjs (0 snapshot tersimpan ·
 * 1 error, termasuk 'Playwright is not installed') · 2 NOT_AVAILABLE.
 *
 * Usage: node scripts/tools/unslop-snapshot.mjs <url-atau-file> <out.html> [label] [--install] [--dark|--light] [--width N] [--height N]
 *
 * Verified 13 Des 2026 (komit 896748a3, snapshot.mjs 10.118 byte,
 * sha256 20f2af03…): file ada di skills/unslop/scripts/snapshot.mjs;
 * impor hanya node stdlib + require dinamis playwright/playwright-core
 * (baris 52) dengan fallback Chrome sistem (baris 64). Run end-to-end
 * atas situs butuh node_modules Playwright (tidak ada di clone Fase 19
 * saat penulisan — lihat CLI_LAYER_REPORT.md §5).
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  loadManifest, getTool, toolsDir, downloadVerified, run, which,
  notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT,
} from './index.mjs';

export function findScript() {
  const cached = join(toolsDir(), 'unslop-snapshot.mjs');
  return existsSync(cached) ? cached : null;
}

export function hasBrowserRuntime(repoRoot) {
  if (repoRoot && existsSync(join(repoRoot, 'node_modules', 'playwright'))) return true;
  if (repoRoot && existsSync(join(repoRoot, 'node_modules', 'playwright-core'))) return true;
  for (const c of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (existsSync(c)) return true;
  }
  return which('chromium') || which('google-chrome');
}

export async function installScript(entry) {
  if (!entry.downloadUrl) throw new Error('data/tools.json: unslop-snapshot has no downloadUrl');
  if (!entry.sha256) throw new Error('data/tools.json: unslop-snapshot has no verified sha256 — refusing to download an unverified script');
  const dest = join(toolsDir(), 'unslop-snapshot.mjs');
  return downloadVerified(entry.downloadUrl, dest, entry.sha256);
}

export async function runUnslopSnapshot(target, outFile, { install = false, extraArgs = [], manifest: manifestOverride, repoRoot: repoRootOverride } = {}) {
  const loaded = manifestOverride ? { manifest: manifestOverride, repoRoot: repoRootOverride ?? null } : loadManifest();
  const entry = getTool(loaded.manifest, 'unslop-snapshot');
  if (!entry) return { ...notAvailable('unslop-snapshot', 'data/tools.json has no unslop-snapshot entry'), exitCode: NOT_AVAILABLE_EXIT };
  let script = findScript();
  if (!script) {
    if (!install) {
      return {
        ...notAvailable('unslop-snapshot', `skrip snapshot.mjs tidak terpasang. Jalankan: ades tools install unslop-snapshot (diunduh dari komit ${entry.pinned?.commit?.slice(0, 8) ?? '?'} + verifikasi SHA-256 ke ${toolsDir()}).`),
        exitCode: NOT_AVAILABLE_EXIT,
      };
    }
    try {
      await installScript(entry);
    } catch (err) {
      return { ...notAvailable('unslop-snapshot', `instalasi gagal: ${err.message}`), exitCode: NOT_AVAILABLE_EXIT };
    }
    script = findScript();
    if (!script) return { ...notAvailable('unslop-snapshot', 'instalasi selesai tapi skrip tidak ditemukan di cache'), exitCode: NOT_AVAILABLE_EXIT };
  }
  if (!hasBrowserRuntime(loaded.repoRoot)) {
    return {
      ...notAvailable('unslop-snapshot', 'snapshot.mjs butuh Playwright (npm install + npx playwright install chromium) atau Chrome sistem — keduanya tidak ditemukan. Skripnya sendiri akan gagal dengan "Playwright is not installed"; wrapper menolak jalan duluan supaya tidak ada snapshot palsu.'),
      exitCode: NOT_AVAILABLE_EXIT,
    };
  }
  const res = run(process.execPath, [script, target, outFile, ...extraArgs]);
  if (res.error) return { tool: 'unslop-snapshot', status: 'error', exitCode: 3, reason: `gagal menjalankan snapshot.mjs: ${res.error}`, summary: 'unslop snapshot: ERROR' };
  return {
    tool: 'unslop-snapshot',
    status: res.status === 0 ? 'clean' : 'error',
    exitCode: res.status ?? 1,
    target,
    outFile,
    summary: res.status === 0
      ? `unslop snapshot: tersimpan → ${outFile} (dari ${target})`
      : `unslop snapshot: gagal (exit ${res.status}) — ${(res.stderr || res.stdout || '').split('\n')[0]}`,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const positionals = argv.filter((a) => !a.startsWith('--'));
  const target = positionals[0];
  const outFile = positionals[1];
  const label = positionals[2];
  const install = argv.includes('--install');
  if (!target || !outFile) {
    console.error('Usage: node scripts/tools/unslop-snapshot.mjs <url-atau-file> <out.html> [label] [--install] [--dark|--light] [--width N] [--height N]');
    process.exit(1);
  }
  const extraArgs = [];
  if (label) extraArgs.push(label);
  for (const flag of ['--dark', '--light']) if (argv.includes(flag)) extraArgs.push(flag);
  for (const flag of ['--width', '--height']) {
    const i = argv.indexOf(flag);
    if (i >= 0 && argv[i + 1]) extraArgs.push(flag, argv[i + 1]);
  }
  const result = await runUnslopSnapshot(target, outFile, { install, extraArgs });
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('unslop-snapshot', result.reason));
  }
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  console.log(result.summary);
  process.exit(result.exitCode);
}
