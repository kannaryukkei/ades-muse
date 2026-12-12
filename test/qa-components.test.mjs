import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLEAN_HTML, SLOPPY_HTML, stageSite, readReport } from './w3-fixtures.mjs';

const exec = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'scripts', 'qa-components.mjs');

async function runSite(html, extra = {}) {
  const dir = await stageSite(html, extra);
  try {
    await exec('node', [SCRIPT, dir]);
    return { dir, code: 0 };
  } catch (e) {
    return { dir, code: e.code };
  }
}

test('qa-components: clean fixture passes (no FAIL)', async () => {
  const { dir, code } = await runSite(CLEAN_HTML);
  assert.equal(code, 0);
  const report = await readReport(dir, 'components');
  assert.equal(report.verdict, 'PASS');
  assert.equal(report.counts.fail, 0);
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  assert.equal(byId.CM02, 'pass');
  assert.equal(byId.CM03, 'pass');
  assert.equal(byId.CM04, 'pass');
  assert.equal(byId.CM06, 'pass');
  assert.equal(byId.CM07, 'pass');
});

test('qa-components: sloppy fixture fails CM02/CM03/CM06', async () => {
  const { dir, code } = await runSite(SLOPPY_HTML);
  assert.equal(code, 1);
  const report = await readReport(dir, 'components');
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  assert.equal(byId.CM02, 'fail', 'tanpa :focus-visible/:disabled');
  assert.equal(byId.CM03, 'fail', 'emoji sebagai ikon');
  assert.equal(byId.CM06, 'fail', '3 keluarga font');
  assert.equal(byId.CM04, 'warn', 'SVG 16px bukan konvensi Lucide');
});

test('qa-components: dua sistem komponen / dua set ikon = FAIL', async () => {
  const mixed = CLEAN_HTML.replace('</body>',
    '<div data-slot="card" class="btn-primary card-body" data-lucide="star" data-tabler="home"></div></body>');
  const { dir, code } = await runSite(mixed);
  assert.equal(code, 1);
  const report = await readReport(dir, 'components');
  const byId = Object.fromEntries(report.checks.map((c) => [c.id, c.status]));
  assert.equal(byId.CM01, 'fail', 'shadcn + daisyUI tercampur');
  assert.equal(byId.CM05, 'fail', 'Lucide + Tabler tercampur');
});
