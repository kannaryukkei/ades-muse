#!/usr/bin/env node
/**
 * scripts/tools/index.mjs — ADES-Muse Fase 19 (Pekerja A — Lapis CLI).
 *
 * Shared library for the external-tool wrappers in scripts/tools/.
 * Node stdlib only, zero dependencies.
 *
 * Contract (berlaku untuk SEMUA wrapper):
 * - A tool that is not available exits NOT_AVAILABLE (exit 2) with a
 *   reason — it NEVER fakes a pass.
 * - A tool that runs forwards its real result: the wrapper prints a
 *   one-line summary + the tool's JSON (when the tool emits JSON) and
 *   exits with the tool's verdict translated as documented in
 *   data/tools.json (raw exit codes are reported in the output, never
 *   hidden). The one exception is sloplint: upstream exits 0 even
 *   with FAILs, so its wrapper parses the summary and exits 1 when
 *   FAIL > 0 — otherwise the wrapper would be a silent pass.
 * - Binaries are NEVER committed to the repo (they cannot be pushed
 *   via the GitHub connector). They are downloaded at runtime into
 *   ADES_TOOLS_DIR (default ~/.cache/ades/tools) and verified by
 *   SHA-256 before execution. Text scripts (.mjs) are downloaded the
 *   same way from a pinned commit — except web-vitals, whose iife was
 *   already vendored in the repo before Fase 19.
 *
 * The manifest (data/tools.json) is the single source of truth for
 * tool metadata: slug, upstream, license, status, pinned version /
 * commit / SHA-256, and the command that is run.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync, readdirSync } from 'node:fs';
import { get } from 'node:https';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOOLS_MANIFEST_REL = join('data', 'tools.json');
export const NOT_AVAILABLE_EXIT = 2;

export function toolsDir() {
  return process.env.ADES_TOOLS_DIR
    ? resolve(process.env.ADES_TOOLS_DIR)
    : join(homedir(), '.cache', 'ades', 'tools');
}

/** Walk up from startDir until data/tools.json is found; null when absent. */
export function findManifestPath(startDir = dirname(fileURLToPath(import.meta.url))) {
  let dir = resolve(startDir);
  for (;;) {
    const candidate = join(dir, TOOLS_MANIFEST_REL);
    if (existsSync(candidate)) return candidate;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Repo root = the directory that holds data/tools.json. Null when not found. */
export function findRepoRoot(startDir) {
  const manifestPath = findManifestPath(startDir);
  return manifestPath ? dirname(dirname(manifestPath)) : null;
}

export function loadManifest(startDir) {
  const manifestPath = findManifestPath(startDir);
  if (!manifestPath) {
    throw new Error(`tools manifest not found (looked for ${TOOLS_MANIFEST_REL} walking up from ${resolve(startDir ?? '.')})`);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  return { manifest, manifestPath, repoRoot: dirname(dirname(manifestPath)) };
}

export function getTool(manifest, slug) {
  return (manifest.tools ?? []).find((t) => t.slug === slug) ?? null;
}

export const TOOL_STATUSES = ['downloadable', 'bundled-script', 'unavailable'];

/** Validate the manifest shape. Returns an array of problem strings (empty = valid). */
export function validateManifest(manifest) {
  const problems = [];
  if (!manifest || typeof manifest !== 'object') return ['manifest is not an object'];
  if (!Array.isArray(manifest.tools) || !manifest.tools.length) return ['manifest.tools is empty or not an array'];
  const seen = new Set();
  for (const t of manifest.tools) {
    const where = `tool ${t?.slug ?? '(no slug)'}`;
    if (!t.slug || typeof t.slug !== 'string') { problems.push(`${where}: missing slug`); continue; }
    if (seen.has(t.slug)) problems.push(`${where}: duplicate slug`);
    seen.add(t.slug);
    if (!t.upstream || !/^https:\/\//.test(t.upstream)) problems.push(`${where}: upstream must be an https URL`);
    if (!t.license || typeof t.license !== 'string') problems.push(`${where}: missing license`);
    if (!TOOL_STATUSES.includes(t.status)) problems.push(`${where}: status must be one of ${TOOL_STATUSES.join('/')}`);
    if (t.status === 'unavailable' && !t.reason) problems.push(`${where}: status unavailable requires a reason`);
    if (t.status !== 'unavailable' && !t.command) problems.push(`${where}: runnable tool requires a command`);
    if (t.status !== 'unavailable' && !t.wrapper && t.slug !== 'lighthouse' && t.slug !== 'web-vitals') {
      problems.push(`${where}: runnable tool requires a wrapper (or a documented delegation)`);
    }
  }
  return problems;
}

/** The NOT_AVAILABLE result object. Wrappers print it as JSON and exit 2. */
export function notAvailable(tool, reason) {
  return { tool, status: 'NOT_AVAILABLE', reason };
}

export function printNotAvailable(tool, reason) {
  console.log(JSON.stringify(notAvailable(tool, reason), null, 2));
  return NOT_AVAILABLE_EXIT;
}

/** Run a command synchronously; returns { status, stdout, stderr, error }. */
export function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
  return {
    status: res.status,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
    error: res.error ? String(res.error.message ?? res.error) : null,
  };
}

/** True when a command resolves on PATH (which/where). */
export function which(cmd) {
  const probe = process.platform === 'win32' ? 'where' : 'which';
  try {
    return run(probe, [cmd]).status === 0;
  } catch {
    return false;
  }
}

/** Download a URL (following up to 5 redirects) to dest, then verify SHA-256. */
export function downloadVerified(url, dest, sha256) {
  return new Promise((resolvePromise, rejectPromise) => {
    const fetch = (currentUrl, redirectsLeft) => {
      get(currentUrl, { headers: { 'User-Agent': 'ades-tools/1.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
          res.resume();
          fetch(res.headers.location, redirectsLeft - 1);
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          rejectPromise(new Error(`download failed: ${currentUrl} → HTTP ${res.statusCode}`));
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (sha256) {
            const actual = createHash('sha256').update(buf).digest('hex');
            if (actual !== sha256.toLowerCase()) {
              rejectPromise(new Error(`SHA-256 mismatch for ${currentUrl}: expected ${sha256}, got ${actual} — file NOT written`));
              return;
            }
          }
          mkdirSync(dirname(dest), { recursive: true });
          writeFileSync(dest, buf);
          resolvePromise({ dest, bytes: buf.length, sha256: sha256 ?? createHash('sha256').update(buf).digest('hex') });
        });
        res.on('error', rejectPromise);
      }).on('error', rejectPromise);
    };
    fetch(url, 5);
  });
}

export function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function makeExecutable(path) {
  if (process.platform !== 'win32') chmodSync(path, 0o755);
}

/** Pick the pinned asset for this platform (key: linux-x64, linux-arm64, darwin-x64, darwin-arm64, windows-x64). */
export function platformAsset(entry) {
  const platform = process.platform;
  const arch = process.arch;
  const key = platform === 'darwin' ? `darwin-${arch}` : platform === 'win32' ? 'windows-x64' : `linux-${arch}`;
  return { key, asset: entry?.assets?.[key] ?? null };
}

/**
 * Live availability probe for every manifest tool. Used by
 * `ades tools status`. Never throws for a single tool: a probe
 * failure is reported as installed:false with the error as detail.
 * Returns [{ slug, name, status, installed, detail }].
 */
export function probeAvailability(manifest, repoRoot) {
  const dir = toolsDir();
  const out = [];
  for (const t of manifest.tools ?? []) {
    let installed = false;
    let detail = '';
    try {
      switch (t.slug) {
        case 'impeccable': {
          const { key, asset } = platformAsset(t);
          const cached = asset ? join(dir, asset.file) : null;
          const envBin = process.env.IMPECCABLE_BIN;
          if (envBin && existsSync(envBin)) { installed = true; detail = `IMPECCABLE_BIN=${envBin}`; }
          else if (cached && existsSync(cached)) { installed = true; detail = `cached: ${cached}`; }
          else if (which('impeccable')) { installed = true; detail = 'impeccable on PATH'; }
          else detail = `not installed — run: ades tools install impeccable (pinned ${t.pinned?.release ?? '?'}, platform ${key})`;
          break;
        }
        case 'craft-anything': {
          const { key, asset } = platformAsset(t);
          const envBin = process.env.CRAFT_ANYTHING_BIN;
          const extracted = asset ? join(dir, asset.file.replace(/\.tar\.gz$/, ''), 'bin', 'craft-anything-cli') : null;
          if (envBin && existsSync(envBin)) { installed = true; detail = `CRAFT_ANYTHING_BIN=${envBin}`; }
          else if (extracted && existsSync(extracted)) { installed = true; detail = `cached: ${extracted}`; }
          else if (which('craft-anything-cli')) { installed = true; detail = 'craft-anything-cli on PATH'; }
          else detail = `not installed — run: ades tools install craft-anything (pinned ${t.pinned?.version ?? '?'}, platform ${key}); ADES hanya memakai web-pixels-compare (builder/MCP dilarang)`;
          break;
        }
        case 'sloplint': {
          const cached = join(dir, 'sloplint.mjs');
          installed = existsSync(cached);
          detail = installed ? `cached: ${cached}` : 'not installed — run: ades tools install sloplint';
          break;
        }
        case 'unslop-snapshot': {
          const cached = join(dir, 'unslop-snapshot.mjs');
          const hasPlaywright = repoRoot ? existsSync(join(repoRoot, 'node_modules', 'playwright')) : false;
          installed = existsSync(cached) && (hasPlaywright || which('chromium') || which('google-chrome') || existsSync('/usr/bin/chromium'));
          detail = installed ? `cached: ${cached} (+ Playwright/Chrome present)` : `script cached: ${existsSync(cached)}; needs Playwright or system Chrome to run`;
          break;
        }
        case 'lighthouse': {
          installed = which('lighthouse');
          detail = installed ? 'lighthouse on PATH' : 'not installed — run: npm install -g lighthouse (or npx lighthouse)';
          break;
        }
        case 'axe-core': {
          const axe = repoRoot ? join(repoRoot, 'node_modules', 'axe-core', 'axe.min.js') : null;
          installed = Boolean(axe && existsSync(axe));
          detail = installed ? `vendored via node_modules: ${axe}` : 'not installed — run: npm install (repo dependency)';
          break;
        }
        case 'design-md-lint': {
          installed = which('design.md') || which('designmd');
          detail = installed ? 'design.md on PATH' : 'not installed locally — runs via npx on demand (npm package @google/design.md@0.5.0)';
          break;
        }
        case 'playwright': {
          const pkg = repoRoot ? join(repoRoot, 'node_modules', 'playwright', 'package.json') : null;
          const browsers = join(homedir(), '.cache', 'ms-playwright');
          const browserDirs = existsSync(browsers) ? readdirSync(browsers).filter((d) => d.startsWith('chromium')) : [];
          installed = Boolean(pkg && existsSync(pkg));
          detail = installed
            ? `playwright ${JSON.parse(readFileSync(pkg, 'utf8')).version ?? '?'}; browsers cached: ${browserDirs.join(', ') || 'none'}`
            : `not installed — run: npm install; browsers cached: ${browserDirs.join(', ') || 'none'}`;
          break;
        }
        case 'web-vitals': {
          const iife = repoRoot ? join(repoRoot, 'scripts', 'vendor', 'web-vitals.iife.js') : null;
          installed = Boolean(iife && existsSync(iife));
          detail = installed ? `vendored: ${iife}` : 'vendored iife missing from repo';
          break;
        }
        default: {
          installed = false;
          detail = t.reason ?? 'no probe — see manifest';
          break;
        }
      }
    } catch (err) {
      installed = false;
      detail = `probe error: ${err.message}`;
    }
    out.push({ slug: t.slug, name: t.name, status: t.status, installed, detail });
  }
  return out;
}
