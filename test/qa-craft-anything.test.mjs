import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadManifest, getTool,
} from '../scripts/tools/index.mjs';
import { runPixelsCompare } from '../scripts/tools/craft-anything.mjs';
import { checkTradeDress } from '../scripts/qa-trade-dress.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, '..');
const TOOLS_DIR = join(REPO_ROOT, 'scripts', 'tools');

// --- Minimal PNG writer (pure node stdlib; no binary fixtures in repo) ---
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
/** Solid / split PNG. pixels: (x, y) => [r, g, b]. */
function writePng(path, w, h, pixels) {
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0;
    for (let x = 0; x < w; x++) {
      const [r, g, b] = pixels(x, y);
      const o = y * (1 + w * 3) + 1 + x * 3;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  writeFileSync(path, Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]));
}

const DARK = [0x1f, 0x24, 0x20];
const GREEN = [0x7f, 0xb0, 0x69];
// Sama seperti PNG uji live 13 Des 2026 (follow-up §5.1): setengah
// identik, setengah beda -> layout 46%, detail 68%.
function writeHalfDiffPair(dir) {
  const a = join(dir, 'a.png');
  const b = join(dir, 'b.png');
  writePng(a, 200, 100, () => DARK);
  writePng(b, 200, 100, (x) => (x < 100 ? DARK : GREEN));
  return { a, b };
}

function runNode(script, args, env = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    timeout: 120000,
    env: { ...process.env, ...env },
  });
}

function tmpSite() {
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-'));
  mkdirSync(join(dir, 'qa'), { recursive: true });
  writeFileSync(join(dir, 'index.html'), '<!doctype html><html><head><title>t</title></head><body><h1>Plain page</h1><p>Simple text.</p></body></html>\n');
  return dir;
}

function writeManifest(site, sources) {
  writeFileSync(join(site, 'qa', 'reference-sources.json'), JSON.stringify({ version: 1, sources }, null, 2));
}

function closeTo(actual, expected, eps = 0.001) {
  assert.ok(Math.abs(actual - expected) <= eps, `expected ${actual} ≈ ${expected}`);
}

// --- Real binary for integration tests: CRAFT_ANYTHING_BIN, or the
// extracted binary under ADES_TEST_TOOLS_DIR. Skipped otherwise.
function realBinaryPath() {
  if (process.env.CRAFT_ANYTHING_BIN && existsSync(process.env.CRAFT_ANYTHING_BIN)) return process.env.CRAFT_ANYTHING_BIN;
  const dir = process.env.ADES_TEST_TOOLS_DIR ?? '';
  const p = dir ? join(dir, 'craft-anything-0.7.0-linux-x86_64', 'bin', 'craft-anything-cli') : '';
  return p && existsSync(p) ? p : null;
}
const REAL_BIN = realBinaryPath();

test('tools manifest: craft-anything pinned v0.7.0 with verified linux-x64 sha256', () => {
  const { manifest } = loadManifest(REPO_ROOT);
  const entry = getTool(manifest, 'craft-anything');
  assert.ok(entry, 'data/tools.json must have a craft-anything entry');
  assert.equal(entry.pinned.version, '0.7.0');
  assert.equal(entry.license, 'MIT OR Apache-2.0');
  assert.equal(entry.status, 'downloadable');
  assert.equal(entry.wrapper, 'scripts/tools/craft-anything.mjs');
  assert.equal(entry.assets['linux-x64'].sha256, '841e9967166df83413f03642c367716fd3f0f0175d5b3dc8617d5e79502b9df5');
  assert.match(entry.command, /web-pixels-compare/, 'only web-pixels-compare may be wired');
  assert.doesNotMatch(entry.command, /mcp|rebuild/, 'wiring must not mention MCP or rebuild');
  assert.match(entry.rules, /DILARANG/, 'rules must record the builder/MCP ban');
});

test('craft-anything wrapper without a binary: clean NOT_AVAILABLE, exit 2, never a pass', () => {
  const emptyDir = mkdtempSync(join(tmpdir(), 'ades-tools-empty-'));
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a, b } = writeHalfDiffPair(dir);
  const res = runNode(join(TOOLS_DIR, 'craft-anything.mjs'), ['pixels-compare', a, b], { ADES_TOOLS_DIR: emptyDir, CRAFT_ANYTHING_BIN: '' });
  assert.equal(res.status, 2, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  assert.match(res.stdout, /NOT_AVAILABLE/);
  assert.match(res.stdout, /ades tools install craft-anything/);
});

test('craft-anything wrapper refuses builder/MCP subcommands', () => {
  for (const sub of ['rebuild', 'mcp']) {
    const res = runNode(join(TOOLS_DIR, 'craft-anything.mjs'), [sub, 'https://example.invalid', 'x']);
    assert.equal(res.status, 1, `${sub}: stdout: ${res.stdout}\nstderr: ${res.stderr}`);
    assert.match(res.stderr, /DILARANG/);
  }
});

test('craft-anything wrapper with the real binary: half-diff PNGs -> layout 46%, detail 68% (integration)', { skip: !REAL_BIN }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a, b } = writeHalfDiffPair(dir);
  const result = await runPixelsCompare(a, b, { manifest: loadManifest(REPO_ROOT).manifest });
  assert.equal(result.status, 'compared', JSON.stringify(result));
  closeTo(result.layout, 0.461538);
  closeTo(result.detail, 0.683742);
  closeTo(result.similarity, 0.572640);
  assert.equal(result.differingPixels, 10000);
  assert.equal(result.totalPixels, 20000);
  assert.equal(result.maxChannelDelta, 140);
  assert.equal(result.binaryVersion, '0.7.0');
});

test('craft-anything wrapper with the real binary: identical PNGs -> similarity 1.0 (integration)', { skip: !REAL_BIN }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a } = writeHalfDiffPair(dir);
  const result = await runPixelsCompare(a, a, { manifest: loadManifest(REPO_ROOT).manifest });
  assert.equal(result.status, 'compared', JSON.stringify(result));
  assert.equal(result.layout, 1);
  closeTo(result.similarity, 1);
  assert.equal(result.differingPixels, 0);
});

// --- Trade-dress guard ---
test('trade-dress: no declared reference -> NOT_APPLICABLE, exit 0', () => {
  const site = tmpSite();
  const { report, exitCode } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'NOT_APPLICABLE');
  assert.equal(exitCode, 0);
  assert.equal(report.violations.length, 0);
  const saved = JSON.parse(readFileSync(join(site, 'qa', 'trade-dress.json'), 'utf8'));
  assert.equal(saved.status, 'NOT_APPLICABLE');
});

test('trade-dress: reference without recorded permission -> FAIL', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'some-site', url: 'https://example.invalid/', owner: '', permission: '' }]);
  const { report, exitCode } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'FAIL');
  assert.equal(exitCode, 1);
  assert.ok(report.violations.some((v) => v.rule === 'source-no-permission'), JSON.stringify(report.violations));
});

test('trade-dress: Deep mode declared -> FAIL', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'x', url: 'https://example.invalid/', owner: 'operator', permission: 'milik sendiri', deepMode: true }]);
  const { report } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'FAIL');
  assert.ok(report.violations.some((v) => v.rule === 'deep-mode'));
});

test('trade-dress: recorded owned reference + clean build -> PASS', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'roda-pagi', url: 'https://kannaryukkei.github.io/ades-muse/examples/roda-pagi/', owner: 'operator', permission: 'milik operator', deepMode: false }]);
  const { report, exitCode } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'PASS', JSON.stringify(report.violations));
  assert.equal(exitCode, 0);
});

test('trade-dress: MCP invocation in a run file -> FAIL', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'roda-pagi', url: 'https://example.invalid/', owner: 'operator', permission: 'milik operator' }]);
  writeFileSync(join(site, 'qa', 'run-log.txt'), 'ran: craft-anything-cli mcp --project foo.cany\n');
  const { report } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'FAIL');
  assert.ok(report.violations.some((v) => v.rule === 'mcp-invocation'), JSON.stringify(report.violations));
});

test('trade-dress: rebuild invocation in a run file -> FAIL', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'roda-pagi', url: 'https://example.invalid/', owner: 'operator', permission: 'milik operator' }]);
  writeFileSync(join(site, 'qa', 'run-log.txt'), 'ran: craft-anything-cli rebuild https://example.invalid "buat yang sama"\n');
  const { report } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'FAIL');
  assert.ok(report.violations.some((v) => v.rule === 'rebuild-invocation'));
});

test('trade-dress: forbidden reference text copied into the build -> FAIL', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'roda-pagi', url: 'https://example.invalid/', owner: 'operator', permission: 'milik operator', forbiddenText: ['Bengkel Sepeda Paling Cepat Se-Bandung'] }]);
  writeFileSync(join(site, 'index.html'), '<!doctype html><html><body><h1>Bengkel Sepeda Paling Cepat Se-Bandung</h1></body></html>\n');
  const { report } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'FAIL');
  assert.ok(report.violations.some((v) => v.rule === 'copied-text'), JSON.stringify(report.violations));
});

test('trade-dress: forbidden reference asset in the build -> FAIL', () => {
  const site = tmpSite();
  writeManifest(site, [{ id: 'roda-pagi', url: 'https://example.invalid/', owner: 'operator', permission: 'milik operator', forbiddenAssets: ['logo-roda.png'] }]);
  writeFileSync(join(site, 'logo-roda.png'), 'fake-png-bytes');
  const { report } = checkTradeDress(site, { outDir: join(site, 'qa') });
  assert.equal(report.status, 'FAIL');
  assert.ok(report.violations.some((v) => v.rule === 'copied-asset'));
});

// --- Fidelity stage S8 ---
test('fidelity: no config -> NOT_APPLICABLE, exit 0', async () => {
  const { runFidelityStage } = await import('../scripts/qa-fidelity.mjs');
  const site = tmpSite();
  const { report, exitCode } = await runFidelityStage(site);
  assert.equal(report.status, 'NOT_APPLICABLE');
  assert.equal(exitCode, 0);
  assert.equal(JSON.parse(readFileSync(join(site, 'qa', 'fidelity.json'), 'utf8')).status, 'NOT_APPLICABLE');
});

test('fidelity: config without a threshold -> FAIL, "ambang belum diputus operator"', async () => {
  const { runFidelityStage } = await import('../scripts/qa-fidelity.mjs');
  const site = tmpSite();
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a, b } = writeHalfDiffPair(dir);
  writeFileSync(join(site, 'qa', 'fidelity-config.json'), JSON.stringify({ referencePng: a, buildPng: b }));
  const { report, exitCode } = await runFidelityStage(site);
  assert.equal(report.status, 'FAIL');
  assert.equal(exitCode, 1);
  assert.match(report.reason, /ambang belum diputus operator/);
});

test('fidelity: config + binary missing -> NOT_VERIFIED, exit 2', async () => {
  const { runFidelityStage } = await import('../scripts/qa-fidelity.mjs');
  const site = tmpSite();
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a, b } = writeHalfDiffPair(dir);
  writeFileSync(join(site, 'qa', 'fidelity-config.json'), JSON.stringify({ referencePng: a, buildPng: b, threshold: 0.9 }));
  const emptyDir = mkdtempSync(join(tmpdir(), 'ades-tools-empty-'));
  const prevTools = process.env.ADES_TOOLS_DIR;
  const prevBin = process.env.CRAFT_ANYTHING_BIN;
  process.env.ADES_TOOLS_DIR = emptyDir;
  process.env.CRAFT_ANYTHING_BIN = '';
  try {
    const { report, exitCode } = await runFidelityStage(site);
    assert.equal(report.status, 'NOT_VERIFIED');
    assert.equal(exitCode, 2);
  } finally {
    if (prevTools === undefined) delete process.env.ADES_TOOLS_DIR; else process.env.ADES_TOOLS_DIR = prevTools;
    if (prevBin === undefined) delete process.env.CRAFT_ANYTHING_BIN; else process.env.CRAFT_ANYTHING_BIN = prevBin;
  }
});

test('fidelity: half-diff PNGs vs ambang operator 0.9 -> FAIL, vs 0.5 -> PASS (integration)', { skip: !REAL_BIN }, async () => {
  const { runFidelityStage } = await import('../scripts/qa-fidelity.mjs');
  const site = tmpSite();
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a, b } = writeHalfDiffPair(dir);
  writeFileSync(join(site, 'qa', 'fidelity-config.json'), JSON.stringify({ referencePng: a, buildPng: b, threshold: 0.9 }));
  let r = await runFidelityStage(site);
  assert.equal(r.report.status, 'FAIL');
  assert.equal(r.exitCode, 1);
  closeTo(r.report.similarity, 0.572640);
  assert.match(r.report.reason, /< ambang operator 90%/);
  writeFileSync(join(site, 'qa', 'fidelity-config.json'), JSON.stringify({ referencePng: a, buildPng: b, threshold: 0.5 }));
  r = await runFidelityStage(site);
  assert.equal(r.report.status, 'PASS', JSON.stringify(r.report));
  assert.equal(r.exitCode, 0);
});

test('fidelity: referenceSource without recorded source+permission -> FAIL', { skip: !REAL_BIN }, async () => {
  const { runFidelityStage } = await import('../scripts/qa-fidelity.mjs');
  const site = tmpSite();
  const dir = mkdtempSync(join(tmpdir(), 'ades-craft-png-'));
  const { a, b } = writeHalfDiffPair(dir);
  writeFileSync(join(site, 'qa', 'fidelity-config.json'), JSON.stringify({ referencePng: a, buildPng: b, threshold: 0.5, referenceSource: 'situs-tanpa-izin' }));
  const { report, exitCode } = await runFidelityStage(site);
  assert.equal(report.status, 'FAIL');
  assert.equal(exitCode, 1);
  assert.match(report.reason, /guard trade-dress gagal/);
});

// --- qa-review wires both stages; a run with no reference records
// them as not_applicable instead of failing or silently passing.
test('qa-review: trade-dress + fidelity recorded not_applicable when the run declares nothing', () => {
  const site = tmpSite();
  const res = runNode(join(REPO_ROOT, 'scripts', 'qa-review.mjs'), [site, '--round', '1']);
  const review = JSON.parse(readFileSync(join(site, 'qa', 'review.json'), 'utf8'));
  assert.ok(review.stages.includes('trade-dress'), JSON.stringify(review.stages));
  assert.ok(review.stages.includes('fidelity'), JSON.stringify(review.stages));
  const byId = new Map(review.results.map((r) => [r.stage, r]));
  assert.equal(byId.get('trade-dress').status, 'not_applicable');
  assert.equal(byId.get('fidelity').status, 'not_applicable');
  void res;
});

// --- Ledger promotion ---
test('adoption ledger: craft-anything is layak_masuk via K15 (CLI + Test adopted, Skill not)', () => {
  const ledger = JSON.parse(readFileSync(join(REPO_ROOT, 'data', 'adoption-ledger.json'), 'utf8'));
  const rec = ledger.records.find((r) => r.slug === 'craft-anything');
  assert.ok(rec, 'ledger must contain craft-anything');
  assert.equal(rec.class, 'layak_masuk');
  assert.equal(rec.cli.status, 'adopted');
  assert.match(rec.cli.as, /craft-anything\.mjs/);
  assert.equal(rec.test.status, 'adopted');
  assert.match(rec.test.as, /qa-fidelity\.mjs/);
  assert.match(rec.test.as, /qa-trade-dress\.mjs/);
  assert.equal(rec.skill.status, 'not_adopted');
  assert.equal(ledger.summary.total, 74);
  assert.equal(ledger.summary.cli.adopted, 9);
  assert.equal(ledger.summary.test.adopted, 33);
  assert.equal(ledger.summary.adoptedInAnyLayer, 47);
  assert.equal(ledger.summary.adoptedInNoLayer, 27);
});
