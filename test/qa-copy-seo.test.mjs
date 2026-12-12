import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLEAN_HTML, SLOPPY_HTML, stageSite, readReport } from './w3-fixtures.mjs';

const exec = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'scripts', 'qa-copy-seo.mjs');

async function runSite(html) {
  const dir = await stageSite(html);
  try {
    await exec('node', [SCRIPT, dir]);
    return { dir, code: 0 };
  } catch (e) {
    return { dir, code: e.code };
  }
}

test('qa-copy-seo: clean fixture passes (no FAIL)', async () => {
  const { dir, code } = await runSite(CLEAN_HTML);
  assert.equal(code, 0);
  const report = await readReport(dir, 'copy-seo');
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.counts.fail, 0);
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  assert.equal(byId.CP01, 'pass');
  assert.equal(byId.CP02, 'pass');
  assert.equal(byId.CP03, 'pass');
  assert.equal(byId.SE01, 'pass');
  assert.equal(byId.SE02, 'pass');
  assert.equal(byId.SE03, 'pass');
  assert.equal(byId.SE05, 'pass');
  assert.equal(byId.SE06, 'pass');
  assert.equal(byId.CP06, 'manual', 'three-question gate selalu manual (butuh stranger test)');
  assert.equal(byId.SE09, 'pass', 'JSON-LD ada — DOM-render tetap diverifikasi qa-site');
});

test('qa-copy-seo: sloppy fixture fails CP01–CP04 + SE01/SE02/SE03/SE05/SE06/SE07', async () => {
  const { dir, code } = await runSite(SLOPPY_HTML);
  assert.equal(code, 1);
  const report = await readReport(dir, 'copy-seo');
  assert.equal(report.verdict, 'FAIL');
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  for (const id of ['CP01', 'CP02', 'CP03', 'CP04', 'SE01', 'SE02', 'SE03', 'SE05', 'SE06', 'SE07']) {
    assert.equal(byId[id], 'fail', `${id} harus fail atas fixture sloppy`);
  }
  assert.equal(byId.SE09, 'manual', 'tanpa JSON-LD jangan klaim "no schema" dari HTML statis');
});
