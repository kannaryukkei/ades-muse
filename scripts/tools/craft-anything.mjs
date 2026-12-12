#!/usr/bin/env node
/**
 * scripts/tools/craft-anything.mjs — ADES-Muse Fase 23 (K15: Studi Referensi & Cek Fidelity).
 *
 * Wrapper for the real craft-anything CLI (storytold/craft-anything,
 * v0.7.0, MIT OR Apache-2.0, early alpha; 334 tool terverifikasi via
 * `craft-anything-cli commands`, 13 Des 2026). The binary is NEVER
 * committed to the repo — it is downloaded at runtime into
 * ADES_TOOLS_DIR (default ~/.cache/ades/tools) from the pinned
 * GitHub release and verified by SHA-256 before execution.
 *
 * ADES HANYA memakai SATU subcommand: `web-pixels-compare` (pure
 * computation, tanpa browser, tanpa AI backend) untuk stage QA
 * fidelity S8 (scripts/qa-fidelity.mjs). Yang DILARANG dan wrapper
 * ini TIDAK PERNAH jalankan:
 *   - `rebuild` / builder craft-anything (coding agent eksternal;
 *     melanggar agent-agnostic ADES; di luar kontrol compiler + gate)
 *   - `mcp` (server MCP craft-anything; mode Deep-nya terbukti
 *     membaca file arbitrer di luar --project, 13 Des 2026)
 *   - Deep mode (`--deep`) untuk referensi pihak ketiga.
 * Wrapper ini hanya menerima subcommand `pixels-compare`; apa pun
 * yang lain ditolak dengan pesan larangan (exit 1).
 *
 * Exit codes (wrapper):
 *   0  compare jalan, hasil JSON tercetak
 *   1  error eksekusi / subcommand dilarang / versi binary tidak cocok pin
 *   2  NOT_AVAILABLE (binary tidak terpasang — TIDAK PERNAH fake pass)
 *
 * Usage:
 *   node scripts/tools/craft-anything.mjs pixels-compare <before.png> <after.png>
 *     [--tolerance 24] [--no-common-area] [--install] [--json]
 *   --install  download the pinned tarball first (SHA-256 verified, lalu extract).
 *   --json     print only the compare-result JSON.
 *
 * Verified 13 Des 2026 (prebuilt resmi v0.7.0 linux-x86_64,
 * sha256 841e9967166df83413f03642c367716fd3f0f0175d5b3dc8617d5e79502b9df5):
 *   web-pixels-compare atas dua PNG 200x100 (setengah identik
 *   #1F2420, setengah beda #7FB069), common_area + tolerance 24
 *   -> layout 0.4615, detail 0.6837, differing 10000/20000,
 *   max_channel_delta 140; PNG identik -> layout 1.0, detail ~1.0.
 * Rumus similarity (dari kode upstream, website.rs): similarity =
 * (layout_similarity + perceptual_similarity) / 2.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  loadManifest, getTool, toolsDir, platformAsset, downloadVerified,
  makeExecutable, run, which, notAvailable, printNotAvailable, NOT_AVAILABLE_EXIT,
} from './index.mjs';

export const TOOL_SLUG = 'craft-anything';
export const FORBIDDEN_SUBCOMMANDS = ['rebuild', 'mcp', 'chat', 'setup'];

/** Extracted dir name for a tarball asset file (strip .tar.gz). */
export function extractedDirName(assetFile) {
  return assetFile.replace(/\.tar\.gz$/, '');
}

export function findBinary(entry) {
  const envBin = process.env.CRAFT_ANYTHING_BIN;
  if (envBin && existsSync(envBin)) return { path: envBin, source: `CRAFT_ANYTHING_BIN=${envBin}` };
  const { asset } = platformAsset(entry);
  if (asset) {
    const extracted = join(toolsDir(), extractedDirName(asset.file), 'bin', 'craft-anything-cli');
    if (existsSync(extracted)) return { path: extracted, source: `cache ${extracted}` };
  }
  if (which('craft-anything-cli')) return { path: 'craft-anything-cli', source: 'PATH' };
  return null;
}

export async function installBinary(entry) {
  const { key, asset } = platformAsset(entry);
  if (!asset) throw new Error(`no pinned craft-anything asset for this platform (${process.platform}-${process.arch})`);
  if (!asset.sha256) {
    throw new Error(`no verified SHA-256 for craft-anything ${key} in data/tools.json — refusing to download an unverified binary (compare with the release SHA256SUMS.txt first)`);
  }
  const dest = join(toolsDir(), asset.file);
  const res = await downloadVerified(asset.url, dest, asset.sha256);
  // Extract only the CLI binary from the tarball (system tar; the
  // tarball is a release artifact, not repo content).
  const dirName = extractedDirName(asset.file);
  const member = `${dirName}/bin/craft-anything-cli`;
  const extracted = run('tar', ['--no-same-owner', '-xzf', dest, '-C', toolsDir(), member]);
  if (extracted.error || extracted.status !== 0) {
    throw new Error(`gagal mengekstrak ${member} dari ${dest}: ${extracted.error ?? (extracted.stderr || '').split('\n')[0] ?? `tar exit ${extracted.status}`}`);
  }
  const binPath = join(toolsDir(), member);
  makeExecutable(binPath);
  return { ...res, key, binary: binPath };
}

/** Check the binary reports the pinned version. Returns { ok, version, reason? }. */
export function checkBinaryVersion(binaryPath, entry) {
  const pinned = entry?.pinned?.version;
  const res = run(binaryPath, ['--version']);
  const text = `${res.stdout ?? ''} ${res.stderr ?? ''}`.trim();
  const m = /(\d+\.\d+\.\d+)/.exec(text);
  const version = m ? m[1] : null;
  if (!version) return { ok: false, version, reason: `tidak bisa membaca versi binary (${text.slice(0, 120) || '(no output)'})` };
  if (pinned && version !== pinned) {
    return { ok: false, version, reason: `versi binary ${version} tidak cocok dengan pin data/tools.json (${pinned}) — jangan pakai binary ini` };
  }
  return { ok: true, version };
}

/**
 * Run web-pixels-compare over two PNGs (pure computation).
 * Returns { status, exitCode, layout, detail, similarity,
 * differingPixels, totalPixels, maxChannelDelta, summary, reason?, binary? }.
 * status: 'compared' | 'NOT_AVAILABLE' | 'error'.
 * similarity = (layout + perceptual) / 2 — rumus upstream
 * (crates/ai/src/rebuild/kinds/website.rs, picture_likeness).
 * Never throws for a missing tool — that is a result, not a crash.
 */
export async function runPixelsCompare(before, after, { commonArea = true, tolerance = 24, install = false, manifest: manifestOverride } = {}) {
  const { manifest } = manifestOverride ? { manifest: manifestOverride } : loadManifest();
  const entry = getTool(manifest, TOOL_SLUG);
  if (!entry) return { ...notAvailable(TOOL_SLUG, 'data/tools.json has no craft-anything entry'), exitCode: NOT_AVAILABLE_EXIT };
  let binary = findBinary(entry);
  if (!binary) {
    if (!install) {
      return {
        ...notAvailable(TOOL_SLUG, `binary tidak terpasang. Jalankan: ades tools install craft-anything (pinned ${entry.pinned?.version ?? '?'}; tarball diunduh ke ${toolsDir()} + verifikasi SHA-256 + extract), atau set CRAFT_ANYTHING_BIN.`),
        exitCode: NOT_AVAILABLE_EXIT,
      };
    }
    try {
      await installBinary(entry);
    } catch (err) {
      return { ...notAvailable(TOOL_SLUG, `instalasi gagal: ${err.message}`), exitCode: NOT_AVAILABLE_EXIT };
    }
    binary = findBinary(entry);
    if (!binary) return { ...notAvailable(TOOL_SLUG, 'instalasi selesai tapi binary tidak ditemukan di cache'), exitCode: NOT_AVAILABLE_EXIT };
  }
  const versionCheck = checkBinaryVersion(binary.path, entry);
  if (!versionCheck.ok) {
    return { tool: TOOL_SLUG, status: 'error', exitCode: 1, reason: versionCheck.reason, summary: 'craft-anything web-pixels-compare: ERROR' };
  }
  const args = [
    'web-pixels-compare',
    '--before', JSON.stringify({ path: before }),
    '--after', JSON.stringify({ path: after }),
    '--tolerance', String(tolerance),
  ];
  if (commonArea) args.push('--common-area');
  const res = run(binary.path, args);
  if (res.error) return { tool: TOOL_SLUG, status: 'error', exitCode: 1, reason: `gagal menjalankan binary: ${res.error}`, summary: 'craft-anything web-pixels-compare: ERROR' };
  let evidence;
  try {
    evidence = JSON.parse(res.stdout);
  } catch (err) {
    return { tool: TOOL_SLUG, status: 'error', exitCode: 1, reason: `output web-pixels-compare bukan JSON yang bisa diparse: ${err.message}`, summary: 'craft-anything web-pixels-compare: ERROR', rawExitCode: res.status };
  }
  if (res.status !== 0 || evidence?.error) {
    const msg = evidence?.error?.message ?? evidence?.error ?? `web-pixels-compare exit ${res.status}`;
    return { tool: TOOL_SLUG, status: 'error', exitCode: 1, reason: String(msg), summary: 'craft-anything web-pixels-compare: ERROR', rawExitCode: res.status };
  }
  const r = evidence.result ?? {};
  const layout = typeof r.layout_similarity === 'number' ? r.layout_similarity : null;
  const detail = typeof r.perceptual_similarity === 'number' ? r.perceptual_similarity : null;
  if (layout === null || detail === null) {
    return { tool: TOOL_SLUG, status: 'error', exitCode: 1, reason: 'evidence web-pixels-compare tanpa layout_similarity/perceptual_similarity (pastikan --common-area dipakai)', summary: 'craft-anything web-pixels-compare: ERROR', rawExitCode: res.status };
  }
  const similarity = (layout + detail) / 2;
  return {
    tool: TOOL_SLUG,
    status: 'compared',
    exitCode: 0,
    layout,
    detail,
    similarity,
    differingPixels: r.differing_pixels ?? null,
    totalPixels: r.total_pixels ?? null,
    maxChannelDelta: r.max_channel_delta ?? null,
    comparable: r.comparable ?? null,
    identical: r.identical ?? null,
    summary: evidence.summary ?? `layout ${(layout * 100).toFixed(0)}%, detail ${(detail * 100).toFixed(0)}%, similarity ${(similarity * 100).toFixed(1)}%`,
    evidenceId: evidence.id ?? null,
    binary: binary.source,
    binaryVersion: versionCheck.version,
    rawExitCode: res.status,
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const sub = argv.find((a) => !a.startsWith('--'));
  if (sub !== 'pixels-compare') {
    if (sub && FORBIDDEN_SUBCOMMANDS.includes(sub)) {
      console.error(`craft-anything: subcommand '${sub}' DILARANG di ADES (builder/MCP craft-anything tidak dipakai — K15 hanya memakai web-pixels-compare via wrapper ini).`);
    } else {
      console.error('Usage: node scripts/tools/craft-anything.mjs pixels-compare <before.png> <after.png> [--tolerance N] [--no-common-area] [--install] [--json]');
      console.error('Hanya pixels-compare yang diizinkan; builder (rebuild) dan MCP craft-anything DILARANG di ADES.');
    }
    process.exit(1);
  }
  const rest = argv.slice(argv.indexOf(sub) + 1);
  const positional = rest.filter((a) => !a.startsWith('--'));
  const install = rest.includes('--install');
  const jsonOnly = rest.includes('--json');
  const commonArea = !rest.includes('--no-common-area');
  const tolIdx = rest.indexOf('--tolerance');
  const tolerance = tolIdx >= 0 ? Number(rest[tolIdx + 1] ?? 24) : 24;
  if (positional.length !== 2 || !Number.isFinite(tolerance)) {
    console.error('Usage: node scripts/tools/craft-anything.mjs pixels-compare <before.png> <after.png> [--tolerance N] [--no-common-area] [--install] [--json]');
    process.exit(1);
  }
  const result = await runPixelsCompare(positional[0], positional[1], { commonArea, tolerance, install });
  if (result.status === 'NOT_AVAILABLE') {
    process.exit(printNotAvailable(TOOL_SLUG, result.reason));
  }
  if (result.status === 'error') {
    console.error(`craft-anything: ${result.reason ?? result.summary}`);
    process.exit(1);
  }
  if (jsonOnly) {
    console.log(JSON.stringify({ layout: result.layout, detail: result.detail, similarity: result.similarity, differingPixels: result.differingPixels, totalPixels: result.totalPixels, maxChannelDelta: result.maxChannelDelta, summary: result.summary }, null, 2));
  } else {
    console.log(result.summary);
    console.log(`  layout ${(result.layout * 100).toFixed(2)}% · detail ${(result.detail * 100).toFixed(2)}% · similarity ${(result.similarity * 100).toFixed(2)}% · differing ${result.differingPixels}/${result.totalPixels} · max delta ${result.maxChannelDelta}`);
  }
  process.exit(result.exitCode);
}
