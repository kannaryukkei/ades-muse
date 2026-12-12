import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSite, countByStatus, writeReport } from '../scripts/qa-w3-shared.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('qa-w3-shared: loadSite mengecualikan vendor dari JS + markup tanpa style/script', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ades-w3-shared-'));
  await mkdir(join(dir, 'vendor'), { recursive: true });
  await writeFile(join(dir, 'vendor', 'gsap.min.js'), 'ease: "power4.out"; ease: "expo";', 'utf8');
  await writeFile(join(dir, 'app.js'), 'ease: "power2.out";', 'utf8');
  await writeFile(join(dir, 'index.html'), `<!doctype html><html><head><style>
/* komentar CSS berisi "<a inside a CLOSED" yang menipu regex tag */
.btn{color:#111}</style>
<script src="./vendor/gsap.min.js"></script>
<script src="./app.js"></script></head>
<body><aside aria-label="Ringkasan">x</aside><a href="#hero">Link</a></body></html>`, 'utf8');
  const site = await loadSite(dir);
  assert.ok(!site.js.includes('power4'), 'JS vendor (gsap.min.js) TIDAK BOLEH masuk js — false positive ease');
  assert.ok(site.js.includes('power2.out'), 'JS aplikasi sendiri tetap terbaca');
  assert.ok(!site.markup.includes('<style'), 'markup tanpa <style>');
  assert.ok(!site.markup.includes('menipu regex'), 'markup tanpa isi CSS');
  assert.ok(site.markup.includes('<aside'), 'markup tetap berisi <aside> (tag asli)');
  assert.ok(!/<(?:a|button)\b[^>]*>/.test(site.markup.replace(/<aside[\s\S]*?<\/aside>/g, '').replace(/<a href="#hero">Link<\/a>/, '')),
    'setelah <aside> dan link asli dihapus, tidak ada tag <a>/<button> tersisa — <aside> tidak boleh tertangkap regex <a');
  assert.equal(site.text.includes('Link'), true);
});

test('qa-w3-shared: countByStatus + writeReport menulis qa/<nama>.json', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ades-w3-shared-'));
  const checks = [
    { id: 'X01', source: 'test', status: 'pass', detail: 'ok' },
    { id: 'X02', source: 'test', status: 'fail', detail: 'buruk' },
    { id: 'X03', source: 'test', status: 'manual', detail: 'butuh manusia' },
  ];
  assert.deepEqual(countByStatus(checks), { pass: 1, fail: 1, warn: 0, manual: 1, na: 0 });
  const code = await writeReport(dir, 'shared-test', 'tes shared', checks);
  assert.equal(code, 1, 'ada FAIL → exit 1');
  const report = JSON.parse(await readFile(join(dir, 'qa', 'shared-test.json'), 'utf8'));
  assert.equal(report.verdict, 'FAIL');
  assert.equal(report.checks.length, 3);
  void ROOT;
});
