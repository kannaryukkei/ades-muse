import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadManifest, validateManifest, getTool,
} from '../scripts/tools/index.mjs';
import { parseSloplintOutput } from '../scripts/tools/sloplint.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(HERE, '..');
const TOOLS_DIR = join(REPO_ROOT, 'scripts', 'tools');

// Same slop fixture verified live 13 Des 2026 (impeccable: exit 2 with
// ai-color-palette / gradient-text / marquee; sloplint: 9 FAIL, 2 WARN).
const SLOP_HTML = `<!doctype html><html><head><style>
.hero h1{background:linear-gradient(90deg,#7c3aed,#3b82f6);-webkit-background-clip:text;color:transparent}
.card{border:1px solid #ddd;border-radius:12px;padding:16px}
</style></head><body>
<p class="kicker">OUR AMAZING PRODUCT</p><h1>Welcome — the best — solution — ever — made</h1>
<div class="card"><div class="card"><p>Nested card</p></div></div>
<marquee>Scrolling text forever</marquee>
</body></html>
`;
const CLEAN_HTML = '<!doctype html><html><head><title>t</title></head><body><h1>Plain page</h1><p>Simple text.</p></body></html>\n';

function tmpSite(html) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-tools-'));
  writeFileSync(join(dir, 'index.html'), html);
  return dir;
}

function runNode(script, args, env = {}) {
  return spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8',
    timeout: 120000,
    env: { ...process.env, ...env },
  });
}

test('tools manifest loads and validates (data/tools.json)', () => {
  const { manifest } = loadManifest(REPO_ROOT);
  assert.equal(validateManifest(manifest).length, 0, JSON.stringify(validateManifest(manifest)));
  assert.ok(manifest.tools.length >= 8, `expected >= 8 tools, got ${manifest.tools.length}`);
  const slugs = manifest.tools.map((t) => t.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate slug in manifest');
  for (const t of manifest.tools) {
    assert.match(t.upstream, /^https:\/\//, `${t.slug}: upstream must be https`);
    assert.ok(t.license, `${t.slug}: license required`);
    assert.ok(['downloadable', 'bundled-script', 'unavailable'].includes(t.status), `${t.slug}: bad status`);
    if (t.status === 'unavailable') assert.ok(t.reason, `${t.slug}: unavailable requires a reason`);
    else assert.ok(t.command, `${t.slug}: runnable tool requires a command`);
  }
});

test('tools manifest: impeccable pinned release has a verified linux-x64 sha256', () => {
  const { manifest } = loadManifest(REPO_ROOT);
  const imp = getTool(manifest, 'impeccable');
  assert.equal(imp.pinned.release, 'engine-v0.1.46');
  assert.match(imp.assets['linux-x64'].sha256, /^[0-9a-f]{64}$/, 'linux-x64 sha256 must be a verified hex digest');
  assert.equal(imp.assets['linux-x64'].sha256, 'a00d3aeb0bee19a4264246756f0bb9d7f2cc0ee60c9f9e9b78b3eb7c47be50e4');
  const slop = getTool(manifest, 'sloplint');
  assert.match(slop.sha256, /^[0-9a-f]{64}$/, 'sloplint sha256 must be a verified hex digest');
});

test('impeccable wrapper without a binary: clean NOT_AVAILABLE, exit 2, never a pass', (t) => {
  const emptyDir = mkdtempSync(join(tmpdir(), 'ades-tools-empty-'));
  const site = tmpSite(CLEAN_HTML);
  const res = runNode(join(TOOLS_DIR, 'impeccable.mjs'), [site], { ADES_TOOLS_DIR: emptyDir });
  assert.equal(res.status, 2, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  assert.match(res.stdout, /NOT_AVAILABLE/, 'must say NOT_AVAILABLE');
  assert.match(res.stdout, /ades tools install impeccable/, 'must tell the operator how to install');
  assert.doesNotMatch(res.stdout, /clean \(0 findings\)/, 'must never claim clean without running');
});

test('sloplint wrapper without the script: clean NOT_AVAILABLE, exit 2', () => {
  const emptyDir = mkdtempSync(join(tmpdir(), 'ades-tools-empty-'));
  const site = tmpSite(CLEAN_HTML);
  const res = runNode(join(TOOLS_DIR, 'sloplint.mjs'), [site], { ADES_TOOLS_DIR: emptyDir });
  assert.equal(res.status, 2, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  assert.match(res.stdout, /NOT_AVAILABLE/);
  assert.match(res.stdout, /ades tools install sloplint/);
});

test('sloplint parser: upstream summary line + FAIL lines (upstream exits 0 even with FAILs)', () => {
  const sample = `slop-site/index.html
  FAIL 2a :2 purple-to-blue gradient text on .hero h1 | fix: One anchor hue, solid ink
  FAIL 34 :1 no overflow-x: clip on html and body | fix: overflow-x: clip on both html and body
  WARN F23 :1 the document lacks lang on <html> | fix: Name the language
sloplint: 9 FAIL, 2 WARN across 1 file(s).
`;
  const parsed = parseSloplintOutput(sample);
  assert.equal(parsed.fail, 9);
  assert.equal(parsed.warn, 2);
  assert.equal(parsed.files, 1);
  assert.equal(parsed.failLines.length, 2);
});

test('qa-impeccable-binary stage without a binary: NOT_VERIFIED report + exit 2', () => {
  const emptyDir = mkdtempSync(join(tmpdir(), 'ades-tools-empty-'));
  const site = tmpSite(CLEAN_HTML);
  const res = runNode(join(REPO_ROOT, 'scripts', 'qa-impeccable-binary.mjs'), [site], { ADES_TOOLS_DIR: emptyDir });
  assert.equal(res.status, 2, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  const report = JSON.parse(readFileSync(join(site, 'qa', 'impeccable-binary.json'), 'utf8'));
  assert.equal(report.status, 'NOT_VERIFIED');
  assert.equal(report.stage, 'impeccable-binary');
  assert.match(report.reason, /tidak terpasang/);
  assert.match(res.stdout, /NOT_VERIFIED/);
});

// --- Integration: only when ADES_TEST_TOOLS_DIR points at a dir with
// the real tools (e.g. a cache dir holding impeccable-linux-x64 and
// sloplint.mjs). Skipped otherwise — the suite must stay green offline.
const TEST_TOOLS_DIR = process.env.ADES_TEST_TOOLS_DIR ?? '';
const hasBinary = TEST_TOOLS_DIR && existsSync(join(TEST_TOOLS_DIR, 'impeccable-linux-x64'));
const hasSloplint = TEST_TOOLS_DIR && existsSync(join(TEST_TOOLS_DIR, 'sloplint.mjs'));

test('impeccable wrapper with the real binary: slop fixture → exit 2 + findings (integration)', { skip: !hasBinary }, () => {
  const site = tmpSite(SLOP_HTML);
  const res = runNode(join(TOOLS_DIR, 'impeccable.mjs'), [site], { ADES_TOOLS_DIR: TEST_TOOLS_DIR });
  assert.equal(res.status, 2, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  assert.match(res.stdout, /ai-color-palette/);
  assert.match(res.stdout, /gradient-text/);
  assert.match(res.stdout, /marquee/);
});

test('impeccable wrapper with the real binary: clean page → exit 0 (integration)', { skip: !hasBinary }, () => {
  const site = tmpSite(CLEAN_HTML);
  const res = runNode(join(TOOLS_DIR, 'impeccable.mjs'), [site], { ADES_TOOLS_DIR: TEST_TOOLS_DIR });
  assert.equal(res.status, 0, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  assert.match(res.stdout, /clean \(0 findings over/);
});

test('sloplint wrapper with the real script: slop fixture → exit 1, 9 FAIL (integration)', { skip: !hasSloplint }, () => {
  const site = tmpSite(SLOP_HTML);
  const res = runNode(join(TOOLS_DIR, 'sloplint.mjs'), [site], { ADES_TOOLS_DIR: TEST_TOOLS_DIR });
  assert.equal(res.status, 1, `stdout: ${res.stdout}\nstderr: ${res.stderr}`);
  assert.match(res.stdout, /9 FAIL, 2 WARN/);
});

test('adoption-cli.json: 73 records, none empty, counts match Fase 15 (44/16/13)', () => {
  const data = JSON.parse(readFileSync(join(REPO_ROOT, 'data', 'adoption-cli.json'), 'utf8'));
  const records = data.records ?? data;
  assert.equal(records.length, 73, `expected 73 records, got ${records.length}`);
  const slugs = new Set();
  const counts = { 'LAYAK MASUK': 0, ANTRE: 0, DITOLAK: 0 };
  for (const r of records) {
    assert.ok(r.slug && typeof r.slug === 'string', `record without slug: ${JSON.stringify(r)}`);
    assert.ok(!slugs.has(r.slug), `duplicate slug: ${r.slug}`);
    slugs.add(r.slug);
    assert.ok(['adopted', 'not_adopted'].includes(r.status), `${r.slug}: bad status ${r.status}`);
    if (r.status === 'adopted') assert.ok(r.as, `${r.slug}: adopted requires 'as' (wrapper/command name)`);
    else assert.ok(r.reason && r.reason.length > 10, `${r.slug}: not_adopted requires a real reason`);
    assert.ok(r.reason && r.reason.length > 10, `${r.slug}: reason required`);
    if (r.fase15) counts[r.fase15] = (counts[r.fase15] ?? 0) + 1;
  }
  assert.deepEqual(counts, { 'LAYAK MASUK': 44, ANTRE: 16, DITOLAK: 13 });
});
