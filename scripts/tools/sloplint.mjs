#!/usr/bin/env node
/**
 * scripts/tools/sloplint.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Wrapper for hallmark's sloplint (Nutlope/hallmark, MIT) — the static
 * tier (class M) of its 88 numbered gates. sloplint.mjs is a
 * zero-dependency Node script (4.426 baris); it is downloaded at
 * runtime from the pinned commit and verified by SHA-256 — it is NOT
 * committed to the repo. ADES already re-implements the Floor gates
 * in scripts/qa-hallmark.mjs; this wrapper runs the UPSTREAM checker
 * as an independent second opinion (the same gate text, a different
 * implementation — a disagreement between the two is a finding about
 * the port, not a silent pass for either side).
 *
 * HONEST DEVIATION — read this before trusting the exit code:
 * upstream sloplint exits 0 even when it reports FAILs (verified
 * 13 Des 2026: 9 FAIL, 2 WARN → exit 0). This wrapper therefore does
 * NOT forward the raw exit code: it parses the summary line
 * `sloplint: N FAIL, M WARN across K file(s).` and exits 1 when
 * FAIL > 0, 0 when FAIL = 0. Forwarding raw 0 would be a silent pass.
 *
 * Exit codes: 0 clean (0 FAIL) · 1 FAILs present · 2 NOT_AVAILABLE
 * (script not in cache) · 3 execution error.
 *
 * Usage: node scripts/tools/sloplint.mjs <file-atau-dir> [--install] [--json]
 *
 * Verified 13 Des 2026 (commit 04977e15, sloplint.mjs 231.740 byte,
 * sha256 23fb9490…): slop fixture → 9 FAIL (2a, 4, 19, 20, 34,
 * 48×3, 54) + 2 WARN, exit 0 upstream; clean page → 1 FAIL (34,
 * overflow-x) + 1 WARN — the "clean" page is NOT clean by hallmark
 * Floor, and the wrapper says so.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  loadManifest, getTool, toolsDir, downloadVerified, run,
  notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT,
} from './index.mjs';

export const SLOP_SUMMARY_RE = /sloplint:\s+(\d+)\s+FAIL,\s+(\d+)\s+WARN across (\d+) file\(s\)/;

/** Parse sloplint text output. Returns { fail, warn, files, failLines, raw }. */
export function parseSloplintOutput(text) {
  const m = SLOP_SUMMARY_RE.exec(text ?? '');
  const failLines = (text ?? '').split('\n').filter((l) => l.trim().startsWith('FAIL'));
  return {
    fail: m ? Number(m[1]) : failLines.length,
    warn: m ? Number(m[2]) : 0,
    files: m ? Number(m[3]) : 0,
    failLines,
    raw: text ?? '',
  };
}

export function findScript() {
  const cached = join(toolsDir(), 'sloplint.mjs');
  return existsSync(cached) ? cached : null;
}

export async function installScript(entry) {
  if (!entry.downloadUrl) throw new Error('data/tools.json: sloplint has no downloadUrl');
  if (!entry.sha256) throw new Error('data/tools.json: sloplint has no verified sha256 — refusing to download an unverified script');
  const dest = join(toolsDir(), 'sloplint.mjs');
  return downloadVerified(entry.downloadUrl, dest, entry.sha256);
}

export async function runSloplint(target, { install = false, manifest: manifestOverride } = {}) {
  const { manifest } = manifestOverride ? { manifest: manifestOverride } : loadManifest();
  const entry = getTool(manifest, 'sloplint');
  if (!entry) return { ...notAvailable('sloplint', 'data/tools.json has no sloplint entry'), exitCode: NOT_AVAILABLE_EXIT };
  let script = findScript();
  if (!script) {
    if (!install) {
      return {
        ...notAvailable('sloplint', `skrip sloplint tidak terpasang. Jalankan: ades tools install sloplint (diunduh dari komit ${entry.pinned?.commit?.slice(0, 8) ?? '?'} + verifikasi SHA-256 ke ${toolsDir()}).`),
        exitCode: NOT_AVAILABLE_EXIT,
      };
    }
    try {
      await installScript(entry);
    } catch (err) {
      return { ...notAvailable('sloplint', `instalasi gagal: ${err.message}`), exitCode: NOT_AVAILABLE_EXIT };
    }
    script = findScript();
    if (!script) return { ...notAvailable('sloplint', 'instalasi selesai tapi skrip tidak ditemukan di cache'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const res = run(process.execPath, [script, target]);
  if (res.error) return { tool: 'sloplint', status: 'error', exitCode: 3, reason: `gagal menjalankan sloplint: ${res.error}`, summary: 'sloplint: ERROR' };
  const parsed = parseSloplintOutput(res.stdout);
  const status = parsed.fail > 0 ? 'findings' : 'clean';
  return {
    tool: 'sloplint',
    status,
    exitCode: parsed.fail > 0 ? 1 : 0,
    counts: { fail: parsed.fail, warn: parsed.warn, files: parsed.files },
    failLines: parsed.failLines,
    script,
    summary: `sloplint: ${parsed.fail} FAIL, ${parsed.warn} WARN across ${parsed.files} file(s) — ${target}`,
    rawExitCode: res.status,
    rawNote: 'Upstream exits 0 even with FAILs; this wrapper exits 1 when FAIL > 0 (see header).',
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const target = argv.find((a) => !a.startsWith('--'));
  const install = argv.includes('--install');
  const jsonOnly = argv.includes('--json');
  if (!target) {
    console.error('Usage: node scripts/tools/sloplint.mjs <file-atau-dir> [--install] [--json]');
    process.exit(1);
  }
  const result = await runSloplint(target, { install });
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable('sloplint', result.reason));
  }
  if (result.status === 'error') {
    console.error(`sloplint: ${result.reason ?? result.summary}`);
    process.exit(3);
  }
  if (jsonOnly) {
    console.log(JSON.stringify({ counts: result.counts, failLines: result.failLines }, null, 2));
  } else {
    console.log(result.summary);
    for (const l of result.failLines) console.log(`  ${l.trim()}`);
  }
  process.exit(result.exitCode);
}
