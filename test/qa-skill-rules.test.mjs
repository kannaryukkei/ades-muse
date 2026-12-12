import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, copyFileSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSkillRules } from '../scripts/qa-skill-rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FIX = join(HERE, 'fixtures', 'skill-rules');

function stage(t, name) {
  const dir = mkdtempSync(join(tmpdir(), `skill-rules-${name}-`));
  copyFileSync(join(FIX, `${name}.html`), join(dir, 'index.html'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const byId = (checks, id) => checks.find((c) => c.id === id);

const OWN_22 = [
  'SK-TASTE-19', 'SK-TASTE-20', 'SK-TASTE-21', 'SK-HALL-20',
  'SK-UNSL-10', 'SK-UNSL-11', 'SK-UNSL-12',
  'SK-IMP-11', 'SK-IMP-12', 'SK-IMP-13', 'SK-IMP-14', 'SK-IMP-15', 'SK-IMP-16',
  'SK-CCP-01', 'SK-CCP-02', 'SK-CCP-03', 'SK-CCP-04', 'SK-CCP-05', 'SK-CCP-06', 'SK-CCP-07',
  'SK-COPY-06', 'SK-FED-08',
];

test('qa-skill-rules.mjs: clean fixture lolos, 22 cek sendiri jalan, laporan 250 aturan', (t) => {
  const dir = stage(t, 'clean');
  const report = runSkillRules(dir);
  assert.equal(report.gatePass, true);
  assert.equal(report.counts.fail ?? 0, 0, JSON.stringify(report.checks.filter((c) => c.status === 'fail')));
  assert.equal(report.checks.length, 250);
  assert.equal(report.ownChecksRun, 22);
  for (const id of OWN_22) assert.ok(byId(report.checks, id), `${id} tercatat`);
  // Tanpa form = na; tanpa temuan slop = pass.
  assert.equal(byId(report.checks, 'SK-TASTE-21').status, 'na');
  assert.equal(byId(report.checks, 'SK-CCP-06').status, 'pass');
  assert.equal(byId(report.checks, 'SK-IMP-13').status, 'pass');
  assert.equal(byId(report.checks, 'SK-IMP-16').status, 'pass');
  // Aturan manual + delegated tercatat, bukan vonis.
  assert.ok((report.counts.manual ?? 0) > 0);
  assert.ok((report.counts.delegated ?? 0) > 0);
  // Laporan tertulis ke qa/skill-rules.json.
  const onDisk = JSON.parse(readFileSync(join(dir, 'qa', 'skill-rules.json'), 'utf8'));
  assert.equal(onDisk.gatePass, true);
  assert.equal(onDisk.checks.length, 250);
});

test('qa-skill-rules.mjs: sloppy fixture gagal pada cek fail yang tepat', (t) => {
  const dir = stage(t, 'sloppy');
  const report = runSkillRules(dir);
  assert.equal(report.gatePass, false);
  const expectFail = [
    'SK-TASTE-19', 'SK-TASTE-21', 'SK-HALL-20',
    'SK-UNSL-10', 'SK-UNSL-11', 'SK-UNSL-12',
    'SK-IMP-11', 'SK-IMP-12', 'SK-IMP-13', 'SK-IMP-15', 'SK-IMP-16',
    'SK-CCP-01', 'SK-CCP-02', 'SK-CCP-03', 'SK-CCP-04', 'SK-CCP-05', 'SK-CCP-06',
    'SK-COPY-06',
  ];
  for (const id of expectFail) {
    assert.equal(byId(report.checks, id)?.status, 'fail', `${id} harus fail`);
  }
  const expectWarn = ['SK-TASTE-20', 'SK-IMP-14', 'SK-CCP-07', 'SK-FED-08'];
  for (const id of expectWarn) {
    assert.equal(byId(report.checks, id)?.status, 'warn', `${id} harus warn`);
  }
  // Detail menyebut bukti temuan, bukan vonis kosong.
  assert.match(byId(report.checks, 'SK-TASTE-19').detail, /-6\.12345/);
  assert.match(byId(report.checks, 'SK-CCP-01').detail, /delve into/);
  assert.match(byId(report.checks, 'SK-CCP-06').detail, /skor \d+\/100/);
  assert.match(byId(report.checks, 'SK-COPY-06').detail, /Learn More/);
});

test('qa-skill-rules.mjs: stage terdaftar di qa-review.mjs', () => {
  const src = readFileSync(join(HERE, '..', 'scripts', 'qa-review.mjs'), 'utf8');
  assert.match(src, /id: 'skill-rules', script: 'qa-skill-rules\.mjs'/);
});
