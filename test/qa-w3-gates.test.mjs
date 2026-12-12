import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

const exec = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('code-review-gate: menulis qa/code-review.json dengan ref HEAD yang benar', async () => {
  const { stdout } = await exec('git', ['rev-parse', 'HEAD'], { cwd: ROOT });
  const head = stdout.trim();
  let code = 0;
  try {
    await exec('node', [join(ROOT, 'scripts', 'code-review-gate.mjs')]);
  } catch (e) {
    code = e.code; // FAIL sah bila diff saat ini >1000 baris / tanpa test pendamping
  }
  assert.ok(code === 0 || code === 1, `exit code harus 0/1, dapat ${code}`);
  const report = JSON.parse(await readFile(join(ROOT, 'qa', 'code-review.json'), 'utf8'));
  assert.equal(report.tool, 'code-review-gate');
  const cr06 = report.checks.find((c) => c.id === 'CR06');
  assert.ok(cr06, 'CR06 (verifikasi verifikasi) harus ada');
  assert.equal(cr06.evidence.head, head, 'CR06 harus mencatat HEAD yang di-review');
  const cr01 = report.checks.find((c) => c.id === 'CR01');
  assert.ok(cr01.detail.includes('baris berubah'), 'CR01 harus melaporkan ukuran change');
});

test('run-lighthouse: NOT_VERIFIED (exit 2) bila binary lighthouse tidak terpasang', async () => {
  let hasBin = true;
  try { await exec('which', ['lighthouse']); } catch { hasBin = false; }
  if (hasBin) {
    test.skip('lighthouse terpasang di mesin ini — jalur NOT_VERIFIED tidak bisa diuji di sini');
    return;
  }
  let code = null;
  let out = '';
  try {
    ({ stdout: out } = await exec('node', [join(ROOT, 'scripts', 'run-lighthouse.mjs'), 'https://example.com']));
  } catch (e) {
    code = e.code;
    out = e.stdout || '';
  }
  assert.equal(code, 2, 'tanpa binary lighthouse harus exit 2 (NOT_VERIFIED), bukan hasil palsu');
  assert.match(out, /NOT_VERIFIED/);
  assert.match(out, /measure-web-vitals/, 'harus mengarahkan ke pengukur nyata web-vitals');
});
