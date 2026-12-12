#!/usr/bin/env node
/**
 * scripts/tools/design-md-lint.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Wrapper for @google/design.md lint (Google, Apache-2.0 — LICENSE file
 * ada di tarball npm 0.5.0; field 'license' di package.json kosong).
 * Dijalankan via npx (unduh saat runtime, tanpa instalasi global).
 * Ini LINT FORMAT struktural file DESIGN.md — bukan penilai rasa.
 *
 * Exit codes: 0 lint jalan (warnings tidak menggagalkan) ·
 * 1 summary.errors > 0 · 2 NOT_AVAILABLE (npx tidak ada / unduhan
 * gagal) · 3 error eksekusi.
 *
 * Usage: node scripts/tools/design-md-lint.mjs <DESIGN.md>
 *
 * Verified 13 Des 2026 (@google/design.md 0.5.0): --help → exit 0;
 * lint atas DESIGN.md contoh → JSON {findings: [1 warning "No YAML
 * content found"], summary: {errors: 0, warnings: 1, infos: 0}},
 * exit 0.
 */
import { run, which, notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT } from './index.mjs';

export function runDesignMdLint(file, { version = '0.5.0' } = {}) {
  if (!which('npx')) {
    return { ...notAvailable('design-md-lint', 'npx tidak ditemukan di mesin ini — @google/design.md tidak bisa dijalankan via npx.'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const res = run('npx', ['-y', `@google/design.md@${version}`, 'lint', file]);
  if (res.error) {
    return { tool: 'design-md-lint', status: 'error', exitCode: 3, reason: `gagal menjalankan npx: ${res.error}`, summary: 'design.md lint: ERROR' };
  }
  const text = (res.stdout ?? '').trim();
  let parsed = null;
  try {
    parsed = JSON.parse(text.slice(text.indexOf('{')));
  } catch {
    // npx may print progress lines before the JSON; without parsable
    // JSON the run is unverifiable, not a pass.
    return { tool: 'design-md-lint', status: 'error', exitCode: 3, reason: 'output lint bukan JSON yang bisa diparse — hasil TIDAK terverifikasi', summary: 'design.md lint: ERROR', raw: text.slice(0, 500) };
  }
  const summary = parsed.summary ?? {};
  const errors = summary.errors ?? 0;
  const warnings = summary.warnings ?? 0;
  return {
    tool: 'design-md-lint',
    status: errors > 0 ? 'findings' : 'clean',
    exitCode: errors > 0 ? 1 : 0,
    findings: parsed.findings ?? [],
    counts: { errors, warnings, infos: summary.infos ?? 0 },
    file,
    summary: `design.md lint: ${errors} errors, ${warnings} warnings, ${summary.infos ?? 0} infos — ${file}`,
    rawExitCode: res.status,
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const file = argv.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Usage: node scripts/tools/design-md-lint.mjs <DESIGN.md>');
    process.exit(1);
  }
  const result = runDesignMdLint(file);
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('design-md-lint', result.reason));
  }
  if (result.status === 'error') {
    console.error(`design.md lint: ${result.reason ?? result.summary}`);
    process.exit(3);
  }
  console.log(result.summary);
  for (const f of result.findings) console.log(`  ${f.severity ?? ''}  ${f.message ?? JSON.stringify(f)}`);
  process.exit(result.exitCode);
}
