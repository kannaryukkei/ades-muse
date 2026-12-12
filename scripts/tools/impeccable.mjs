#!/usr/bin/env node
/**
 * scripts/tools/impeccable.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Wrapper for the real impeccable engine binary (pbakaus/impeccable,
 * Apache-2.0, 62-rule antipattern detector). The binary is NEVER
 * committed to the repo — it is downloaded at runtime into
 * ADES_TOOLS_DIR (default ~/.cache/ades/tools) from the pinned
 * GitHub release and verified by SHA-256 before execution.
 *
 * Exit codes (this wrapper forwards the tool's own codes):
 *   0  detect ran, 0 findings (clean)
 *   2  detect ran, findings present (the findings JSON is printed;
 *      exit 2 is the tool's own contract, NOT a wrapper error)
 *   1  detect errored (stderr first line is printed)
 *   2 + output contains NOT_AVAILABLE  the binary is not installed
 *      (disambiguation: when the tool is missing the stdout is the
 *      NOT_AVAILABLE JSON object, not a findings array — see
 *      CLI_LAYER_REPORT.md). `ades judge` and the pipeline stage
 *      (scripts/qa-impeccable-binary.mjs) use the module function
 *      below and normalize to the ADES 0/1/2 convention instead, so
 *      no caller has to parse this collision.
 *
 * Usage: node scripts/tools/impeccable.mjs <site-dir-atau-file> [--install] [--json]
 *   --install  download the pinned binary first (SHA-256 verified).
 *   --json     print only the findings JSON (plus the summary line on stderr).
 *
 * Verified 13 Des 2026 (engine-v0.1.46, linux-x64):
 *   engine-probe → "impeccable-engine 0.1.46"
 *   detect --list-rules --json → 62 rules
 *   detect --json <slop fixture> → exit 2, findings
 *     ai-color-palette / gradient-text / marquee
 *   detect --json <clean page> → exit 0, []
 *   SHA-256 of the downloaded binary matched the published
 *   .sha256 file (a00d3aeb…).
 * Caveat (jujur): nested-cards was NOT flagged on the slop fixture
 * (two nested <div class="card">) — the static detector catches
 * some rules only from rendered pages / other shapes. The wrapper
 * reports exactly what the tool reports; it never adds findings.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  loadManifest, getTool, toolsDir, platformAsset, downloadVerified,
  makeExecutable, run, which, notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT,
} from './index.mjs';

export function findBinary(entry) {
  const envBin = process.env.IMPECCABLE_BIN;
  if (envBin && existsSync(envBin)) return { path: envBin, source: `IMPECCABLE_BIN=${envBin}` };
  const { asset } = platformAsset(entry);
  if (asset) {
    const cached = join(toolsDir(), asset.file);
    if (existsSync(cached)) return { path: cached, source: `cache ${cached}` };
  }
  if (which('impeccable')) return { path: 'impeccable', source: 'PATH' };
  return null;
}

export async function installBinary(entry) {
  const { key, asset } = platformAsset(entry);
  if (!asset) throw new Error(`no pinned impeccable asset for this platform (${process.platform}-${process.arch})`);
  if (!asset.sha256) {
    throw new Error(`no verified SHA-256 for impeccable ${key} in data/tools.json — refusing to download an unverified binary (compare with the release .sha256 file first)`);
  }
  const dest = join(toolsDir(), asset.file);
  const res = await downloadVerified(asset.url, dest, asset.sha256);
  makeExecutable(dest);
  return { ...res, key };
}

/**
 * Run the real detector over target (site dir or file).
 * Returns { status, exitCode, findings, summary, reason?, binary? }.
 * status: 'clean' | 'findings' | 'NOT_AVAILABLE' | 'error'.
 * Never throws for a missing tool — that is a result, not a crash.
 */
export async function runImpeccable(target, { install = false, manifest: manifestOverride } = {}) {
  const { manifest } = manifestOverride ? { manifest: manifestOverride } : loadManifest();
  const entry = getTool(manifest, 'impeccable');
  if (!entry) return { ...notAvailable('impeccable', 'data/tools.json has no impeccable entry'), exitCode: NOT_AVAILABLE_EXIT };
  let binary = findBinary(entry);
  if (!binary) {
    if (!install) {
      return {
        ...notAvailable('impeccable', `binary tidak terpasang. Jalankan: ades tools install impeccable (pinned ${entry.pinned?.release ?? '?'}; diunduh ke ${toolsDir()} + verifikasi SHA-256), atau set IMPECCABLE_BIN.`),
        exitCode: NOT_AVAILABLE_EXIT,
      };
    }
    try {
      await installBinary(entry);
    } catch (err) {
      return { ...notAvailable('impeccable', `instalasi gagal: ${err.message}`), exitCode: NOT_AVAILABLE_EXIT };
    }
    binary = findBinary(entry);
    if (!binary) return { ...notAvailable('impeccable', 'instalasi selesai tapi binary tidak ditemukan di cache'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const res = run(binary.path, ['detect', '--json', target]);
  if (res.error) return { tool: 'impeccable', status: 'error', exitCode: 1, findings: [], reason: `gagal menjalankan binary: ${res.error}`, summary: 'impeccable detect: ERROR' };
  let findings = [];
  try {
    const parsed = JSON.parse(res.stdout.slice(res.stdout.indexOf('[')));
    if (!Array.isArray(parsed)) throw new Error('output bukan array JSON');
    findings = parsed;
  } catch (err) {
    return { tool: 'impeccable', status: 'error', exitCode: 1, findings: [], reason: `output detect bukan JSON yang bisa diparse: ${err.message}`, summary: 'impeccable detect: ERROR', rawExitCode: res.status };
  }
  if (res.status === 0) {
    return { tool: 'impeccable', status: 'clean', exitCode: 0, findings, binary: binary.source, summary: `impeccable detect: clean (0 findings over ${target})`, rawExitCode: 0 };
  }
  if (res.status === 2) {
    const ids = [...new Set(findings.map((f) => f.antipattern))];
    return { tool: 'impeccable', status: 'findings', exitCode: 2, findings, binary: binary.source, summary: `impeccable detect: ${findings.length} findings (${ids.join(', ')}) over ${target}`, rawExitCode: 2 };
  }
  return { tool: 'impeccable', status: 'error', exitCode: 1, findings, reason: `detect exit ${res.status}: ${(res.stderr || '').split('\n')[0] || '(no stderr)'}`, summary: 'impeccable detect: ERROR', rawExitCode: res.status };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const target = argv.find((a) => !a.startsWith('--'));
  const install = argv.includes('--install');
  const jsonOnly = argv.includes('--json');
  if (!target) {
    console.error('Usage: node scripts/tools/impeccable.mjs <site-dir-atau-file> [--install] [--json]');
    process.exit(1);
  }
  const result = await runImpeccable(target, { install });
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('impeccable', result.reason));
  }
  if (result.status === 'error') {
    console.error(`impeccable: ${result.reason ?? result.summary}`);
    process.exit(1);
  }
  if (jsonOnly) {
    console.log(JSON.stringify(result.findings, null, 2));
    console.error(result.summary);
  } else {
    console.log(result.summary);
    for (const f of result.findings) console.log(`  ${f.severity ?? 'warning'}  ${f.antipattern} — ${f.file ?? ''}${f.line ? `:${f.line}` : ''} — ${f.snippet ?? f.name ?? ''}`);
  }
  // Forward the tool's own exit code (0 clean / 2 findings).
  process.exit(result.exitCode);
}
