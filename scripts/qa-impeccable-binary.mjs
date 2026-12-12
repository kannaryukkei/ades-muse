#!/usr/bin/env node
/**
 * qa-impeccable-binary.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Pipeline stage: the REAL impeccable engine binary as a judge stage
 * (D3, sesudah qa-impeccable.mjs yang statis). It runs the 62-rule
 * detector over the built site and records the verdict in
 * <site>/qa/impeccable-binary.json.
 *
 * Exit codes (konvensi ADES, bukan mentah dari tool):
 *   0  PASS — binary jalan, 0 findings
 *   1  FAIL — binary jalan, ada findings (daftar di laporan)
 *   2  NOT_VERIFIED — binary tidak tersedia (atau instalasi/download
 *      gagal, atau output tidak bisa diparse). Stage ini tercatat
 *      not_verified oleh qa-review.mjs dan mengeskalasi di
 *      orchestrate.mjs — TIDAK PERNAH silent pass.
 *
 * Ini melengkapi, bukan menggantikan, qa-impeccable.mjs (port statis
 * 10 rule IMP-01..IMP-10): port statis selalu jalan tanpa binary;
 * stage ini menjalankan detektor upstream yang sebenarnya bila binary
 * tersedia. Bila keduanya tidak sepakat, itu temuan tentang port-nya.
 *
 * Usage: node scripts/qa-impeccable-binary.mjs <site-dir> [--install]
 *   --install  download the pinned binary first (SHA-256 verified).
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runImpeccable } from './tools/impeccable.mjs';

export async function runImpeccableBinaryStage(siteDir, { install = false } = {}) {
  const site = resolve(siteDir);
  const target = existsSync(join(site, 'index.html')) ? site : site;
  const result = await runImpeccable(target, { install });
  const report = {
    tool: 'qa-impeccable-binary.mjs',
    stage: 'impeccable-binary',
    site,
    status: result.status === 'clean' ? 'PASS' : result.status === 'findings' ? 'FAIL' : 'NOT_VERIFIED',
    counts: { findings: result.findings?.length ?? 0, rules: 62 },
    findings: (result.findings ?? []).map((f) => ({
      rule: f.antipattern,
      name: f.name,
      severity: f.severity,
      file: f.file,
      line: f.line,
      snippet: f.snippet,
    })),
    summary: result.summary ?? result.reason ?? '',
    reason: result.reason ?? null,
    binary: result.binary ?? null,
    generatedAt: new Date().toISOString(),
  };
  mkdirSync(join(site, 'qa'), { recursive: true });
  writeFileSync(join(site, 'qa', 'impeccable-binary.json'), `${JSON.stringify(report, null, 2)}\n`);
  return { report, exitCode: report.status === 'PASS' ? 0 : report.status === 'FAIL' ? 1 : 2 };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const siteDir = argv.find((a) => !a.startsWith('--'));
  const install = argv.includes('--install');
  if (!siteDir) {
    console.error('Usage: node scripts/qa-impeccable-binary.mjs <site-dir> [--install]');
    process.exit(2);
  }
  const { report, exitCode } = await runImpeccableBinaryStage(siteDir, { install });
  console.log(`\nIMPECCABLE-BINARY ${report.status} — ${report.summary}`);
  if (report.status === 'NOT_VERIFIED') console.log(`  NOT_VERIFIED: ${report.reason}`);
  for (const f of report.findings.slice(0, 20)) console.log(`  ${f.severity ?? 'warning'}  ${f.rule} — ${f.file ?? ''}${f.line ? `:${f.line}` : ''} — ${f.snippet ?? ''}`);
  if (report.findings.length > 20) console.log(`  … +${report.findings.length - 20} findings lagi (lihat qa/impeccable-binary.json)`);
  console.log(`Report: ${join(resolve(siteDir), 'qa', 'impeccable-binary.json')}`);
  process.exit(exitCode);
}
