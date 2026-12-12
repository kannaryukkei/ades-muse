import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLEAN_HTML, SLOPPY_HTML, stageSite, readReport } from './w3-fixtures.mjs';

const exec = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

async function runScript(script, dir) {
  try {
    await exec('node', [join(ROOT, 'scripts', script), dir]);
    return 0;
  } catch (e) {
    return e.code;
  }
}

test('qa-security: clean fixture passes; sloppy fails SC02/SC03/SC04', async () => {
  const clean = await stageSite(CLEAN_HTML, { _headers: '/*\n  Content-Security-Policy: default-src \'self\'\n' });
  assert.equal(await runScript('qa-security.mjs', clean), 0);
  const cleanReport = await readReport(clean, 'security');
  assert.equal(cleanReport.verdict, 'PASS');
  assert.equal(cleanReport.counts.fail, 0);
  const byIdClean = Object.fromEntries(cleanReport.checks.map((c) => [c.id, c.status]));
  assert.equal(byIdClean.SC05, 'pass', '_headers ditemukan');
  assert.equal(byIdClean.SC06, 'manual', 'diff-review prosedural');
  assert.equal(byIdClean.SC07, 'manual', 'dependency check OSV butuh persetujuan');

  const sloppy = await stageSite(SLOPPY_HTML);
  assert.equal(await runScript('qa-security.mjs', sloppy), 1);
  const report = await readReport(sloppy, 'security');
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  assert.equal(byId.SC02, 'fail', 'inline onclick');
  assert.equal(byId.SC03, 'fail', 'api_key literal — hanya nama pola yang dilaporkan');
  assert.equal(byId.SC04, 'fail', 'innerHTML assignment');
  const sc03 = report.checks.find((c) => c.id === 'SC03');
  assert.ok(!JSON.stringify(sc03).includes('sk-abcdefgh'), 'nilai secret TIDAK PERNAH masuk laporan');
});

test('qa-security: dependensi eksternal tanpa versi ter-pin = FAIL (SC01)', async () => {
  const html = CLEAN_HTML.replace('</head>',
    '<script src="https://cdn.example.com/widget.js"></script></head>');
  const dir = await stageSite(html);
  assert.equal(await runScript('qa-security.mjs', dir), 1);
  const report = await readReport(dir, 'security');
  assert.equal(report.checks.find((c) => c.id === 'SC01').status, 'fail');
});

test('qa-runtime: clean fixture passes; sloppy fails RT02/RT03/RT04/RT05', async () => {
  const clean = await stageSite(CLEAN_HTML);
  assert.equal(await runScript('qa-runtime.mjs', clean), 0);
  const cleanReport = await readReport(clean, 'runtime');
  assert.equal(cleanReport.verdict, 'PASS');
  const byIdClean = Object.fromEntries(cleanReport.checks.map((c) => [c.id, c.status]));
  assert.equal(byIdClean.RT02, 'pass', 'pin + scrub berpasangan');
  assert.equal(byIdClean.RT03, 'pass', 'lenis default kanonis');
  assert.equal(byIdClean.RT07, 'pass', 'H1 fluid-3');
  assert.equal(byIdClean.RT08, 'pass', 'PhotoSwipe ESM dinamis');
  assert.equal(byIdClean.RT10, 'manual', 'web-vitals butuh run nyata');

  const sloppy = await stageSite(SLOPPY_HTML);
  assert.equal(await runScript('qa-runtime.mjs', sloppy), 1);
  const report = await readReport(sloppy, 'runtime');
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  assert.equal(byId.RT02, 'fail', 'pin tanpa scrub');
  assert.equal(byId.RT03, 'fail', 'syncTouch true + duration 2.5');
  assert.equal(byId.RT04, 'fail', 'TorusKnot hardcode');
  assert.equal(byId.RT05, 'fail', 'marquee digerakkan JS');
});

test('qa-w3: runner mengagregasi 4 tahap; clean lolos, sloppy gagal', async () => {
  const clean = await stageSite(CLEAN_HTML, { _headers: '/*\n  Content-Security-Policy: default-src \'self\'\n' });
  assert.equal(await runScript('qa-w3.mjs', clean), 0);
  const { readFile } = await import('node:fs/promises');
  const summary = JSON.parse(await readFile(join(clean, 'qa', 'w3.json'), 'utf8'));
  assert.equal(summary.verdict, 'PASS');
  assert.equal(summary.stages.length, 4);

  const sloppy = await stageSite(SLOPPY_HTML);
  assert.equal(await runScript('qa-w3.mjs', sloppy), 1);
  const summary2 = JSON.parse(await readFile(join(sloppy, 'qa', 'w3.json'), 'utf8'));
  assert.equal(summary2.verdict, 'FAIL');
});
