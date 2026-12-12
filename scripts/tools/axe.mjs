#!/usr/bin/env node
/**
 * scripts/tools/axe.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Wrapper for axe-core (Deques, MPL-2.0, 4.14.1) as a standalone run:
 * launch Chromium via Playwright, inject node_modules/axe-core/axe.min.js,
 * run axe.run, report violations. axe-core is ALREADY an ADES dependency
 * (package.json) and is injected the same way by scripts/qa-site.mjs —
 * this wrapper is the same check, runnable on demand from the CLI.
 * MPL-2.0 QA-only: axe-core is never bundled into the guest page.
 *
 * a11y is a FLOOR, not a verdict: 0 violations does not mean the page
 * is well designed (Fase 15 §C3: 0 pelanggaran atas v9, verdict user
 * tetap "sampah").
 *
 * Exit codes: 0 → 0 violations · 1 → ada violations · 2 NOT_AVAILABLE
 * (axe.min.js atau Playwright tidak ada) · 3 error eksekusi.
 *
 * Usage: node scripts/tools/axe.mjs <site-dir-atau-url>
 *   site dir → file://<dir>/index.html; URL → langsung dibuka.
 *
 * Verified 13 Des 2026: npm pack axe-core → tarball berisi
 * package/axe.min.js (distribusi terbukti). Run end-to-end atas situs
 * butuh node_modules terpasang (tidak ada di clone Fase 19 saat
 * penulisan — lihat CLI_LAYER_REPORT.md §5); wrapper TIDAK memalsukan
 * hasil bila dependensi tidak ada.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { loadManifest, notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT } from './index.mjs';

export async function runAxe(target, { manifest: manifestOverride, repoRoot: repoRootOverride } = {}) {
  const loaded = manifestOverride ? { manifest: manifestOverride, repoRoot: repoRootOverride ?? null } : loadManifest();
  const { repoRoot } = loaded;
  if (!repoRoot) {
    return { ...notAvailable('axe-core', 'repo root tidak ditemukan (data/tools.json tidak ketemu) — wrapper tidak bisa menemukan node_modules/axe-core'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const axePath = join(repoRoot, 'node_modules', 'axe-core', 'axe.min.js');
  if (!existsSync(axePath)) {
    return { ...notAvailable('axe-core', `axe.min.js tidak ada (${axePath}). Jalankan: npm install (axe-core adalah dependensi repo).`), exitCode: NOT_AVAILABLE_EXIT };
  }
  let chromium;
  try {
    const require = createRequire(join(repoRoot, 'package.json'));
    ({ chromium } = require('playwright'));
  } catch (err) {
    return { ...notAvailable('axe-core', `Playwright tidak bisa dimuat dari repo (${err.message}). Jalankan: npm install.`), exitCode: NOT_AVAILABLE_EXIT };
  }
  const isDir = existsSync(target) && !target.startsWith('http');
  const url = isDir
    ? pathToFileURL(join(resolve(target), 'index.html')).href
    : target;
  let browser;
  try {
    browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.addScriptTag({ content: readFileSync(axePath, 'utf8') });
    const results = await page.evaluate(() => axe.run(document, { resultTypes: ['violations'] }));
    const violations = results.violations ?? [];
    return {
      tool: 'axe-core',
      status: violations.length ? 'findings' : 'clean',
      exitCode: violations.length ? 1 : 0,
      url,
      violations: violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes?.length ?? 0, description: v.description })),
      summary: `axe-core: ${violations.length} violations (${violations.map((v) => `${v.id}:${v.impact}`).join(', ') || 'none'}) — ${url}`,
    };
  } catch (err) {
    return { tool: 'axe-core', status: 'error', exitCode: 3, reason: `axe run gagal: ${err.message}`, summary: 'axe-core: ERROR' };
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const target = argv.find((a) => !a.startsWith('--'));
  if (!target) {
    console.error('Usage: node scripts/tools/axe.mjs <site-dir-atau-url>');
    process.exit(1);
  }
  const result = await runAxe(target);
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('axe-core', result.reason));
  }
  if (result.status === 'error') {
    console.error(`axe-core: ${result.reason ?? result.summary}`);
    process.exit(3);
  }
  console.log(result.summary);
  for (const v of result.violations) console.log(`  ${v.impact ?? 'n/a'}  ${v.id} (${v.nodes} nodes) — ${v.description}`);
  process.exit(result.exitCode);
}
