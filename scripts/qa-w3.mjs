#!/usr/bin/env node
/**
 * qa-w3.mjs — Runner agregasi QA Fase 15 Bagian C (Pekerja 3).
 *
 * Menjalankan, berurutan: qa-copy-seo → qa-components → qa-security →
 * qa-runtime. Tiap tahap menulis qa/*.json sendiri dan exit 1 bila gagal;
 * runner hanya mengagregasi dan menulis qa/w3.json. Tidak mencakup
 * D1/D2 (Pekerja 1) dan D3–D6 (Pekerja 2, scripts/qa-review.mjs) —
 * jangan duplikasi; lihat docs/qa/wiring-44.md untuk peta lengkap.
 *
 * Usage: node scripts/qa-w3.mjs <site-dir>
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const exec = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const STAGES = ['qa-copy-seo', 'qa-components', 'qa-security', 'qa-runtime'];

export async function run(dir) {
  const results = [];
  for (const stage of STAGES) {
    try {
      const { stdout, stderr } = await exec('node', [join(HERE, `${stage}.mjs`), dir]);
      process.stdout.write(stdout);
      if (stderr) process.stderr.write(stderr);
      results.push({ stage, status: 'pass' });
    } catch (e) {
      process.stdout.write(e.stdout || '');
      process.stderr.write(e.stderr || '');
      results.push({ stage, status: 'fail', code: e.code });
    }
  }
  const fails = results.filter((r) => r.status === 'fail').length;
  const summary = { tool: 'qa-w3', verdict: fails ? 'FAIL' : 'PASS', stages: results, generatedAt: new Date().toISOString() };
  await mkdir(join(dir, 'qa'), { recursive: true });
  await writeFile(join(dir, 'qa', 'w3.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
  console.log(`qa-w3: ${summary.verdict} — ${results.filter((r) => r.status === 'pass').length}/${results.length} tahap lolos`);
  return fails ? 1 : 0;
}

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/qa-w3.mjs <site-dir>'); process.exit(2); }
process.exitCode = await run(dir);
