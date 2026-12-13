/**
 * sync-work-clone.test.mjs — Fase 23 (Tugas A.5).
 *
 * Fixture: repo git SEMENTARA di /tmp (bare remote + clone kerja).
 * Clone kerja sungguhan TIDAK PERNAH dipakai sebagai fixture.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncWorkClone } from '../scripts/sync-work-clone.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'scripts', 'sync-work-clone.mjs');

function git(dir, args, env = {}) {
  const r = spawnSync('git', args, { encoding: 'utf8', cwd: dir, env: { ...process.env, ...env } });
  assert.equal(r.status, 0, `git ${args.join(' ')} gagal di ${dir}: ${r.stderr}`);
  return r.stdout.trim();
}

function makeRemote(t) {
  const base = mkdtempSync(join(tmpdir(), 'ades-warm-clone-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const remote = join(base, 'remote.git');
  const seed = join(base, 'seed');
  mkdirSync(seed, { recursive: true });
  git(base, ['init', '--bare', remote]);
  git(base, ['clone', remote, seed]);
  git(seed, ['config', 'user.email', 'test@example.local']);
  git(seed, ['config', 'user.name', 'Test']);
  writeFileSync(join(seed, 'file.txt'), 'v1\n');
  git(seed, ['add', '.']);
  git(seed, ['commit', '-m', 'v1']);
  git(seed, ['push', 'origin', 'HEAD:main']);
  git(base, ['--git-dir', remote, 'symbolic-ref', 'HEAD', 'refs/heads/main']);
  const work = join(base, 'work');
  git(base, ['clone', remote, work]);
  git(work, ['config', 'user.email', 'test@example.local']);
  git(work, ['config', 'user.name', 'Test']);
  const advance = (content) => {
    writeFileSync(join(seed, 'file.txt'), content);
    git(seed, ['add', '.']);
    git(seed, ['commit', '-m', content.trim()]);
    git(seed, ['push', 'origin', 'HEAD:main']);
    return git(seed, ['rev-parse', 'HEAD']);
  };
  return { base, remote, seed, work, advance };
}

test('sync memajukan clone ke origin/main', { timeout: 60000 }, (t) => {
  const { work, advance } = makeRemote(t);
  const head = advance('v2\n');
  const r = syncWorkClone(work);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.headAfter, head);
  assert.equal(readFileSync(join(work, 'file.txt'), 'utf8'), 'v2\n');
});

test('tree kotor ditolak tanpa --force; --force membuang perubahan', { timeout: 60000 }, (t) => {
  const { work, advance } = makeRemote(t);
  const head = advance('v2\n');
  writeFileSync(join(work, 'file.txt'), 'perubahan lokal yang belum commit\n');
  const before = git(work, ['rev-parse', 'HEAD']);
  const refused = syncWorkClone(work);
  assert.equal(refused.ok, false);
  assert.equal(refused.code, 2);
  assert.match(refused.reason, /kotor/);
  assert.equal(git(work, ['rev-parse', 'HEAD']), before, 'HEAD tidak boleh bergerak saat ditolak');
  const forced = syncWorkClone(work, { force: true });
  assert.equal(forced.ok, true, JSON.stringify(forced));
  assert.equal(forced.headAfter, head);
  assert.equal(readFileSync(join(work, 'file.txt'), 'utf8'), 'v2\n');
});

test('untracked runs/ dan qa/ dipertahankan sesudah sync', { timeout: 60000 }, (t) => {
  const { work, advance } = makeRemote(t);
  advance('v2\n');
  mkdirSync(join(work, 'runs', 'r1'), { recursive: true });
  mkdirSync(join(work, 'qa'), { recursive: true });
  writeFileSync(join(work, 'runs', 'r1', 'step-1-intake.json'), '{"keep":true}\n');
  writeFileSync(join(work, 'qa', 'review.json'), '{"keep":true}\n');
  const r = syncWorkClone(work);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(readFileSync(join(work, 'runs', 'r1', 'step-1-intake.json'), 'utf8'), '{"keep":true}\n');
  assert.equal(readFileSync(join(work, 'qa', 'review.json'), 'utf8'), '{"keep":true}\n');
});

test('bukan repo git ditolak; CLI exit 2 saat kotor', { timeout: 60000 }, (t) => {
  const base = mkdtempSync(join(tmpdir(), 'ades-warm-clone-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const notRepo = join(base, 'plain');
  mkdirSync(notRepo);
  assert.equal(syncWorkClone(notRepo).ok, false);
  assert.equal(syncWorkClone(notRepo).code, 2);
  const { work } = makeRemote(t);
  writeFileSync(join(work, 'file.txt'), 'kotor\n'); // ubah file TRACKED
  const cli = spawnSync(process.execPath, [SCRIPT, '--clone', work], { encoding: 'utf8' });
  assert.equal(cli.status, 2, cli.stdout + cli.stderr);
  assert.match(cli.stderr, /kotor/);
});
