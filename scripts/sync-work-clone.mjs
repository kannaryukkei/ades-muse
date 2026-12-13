#!/usr/bin/env node
/**
 * sync-work-clone.mjs — ADES-Muse Fase 23 (Tugas A.5): clone hangat.
 *
 * Jangan clone baru per kerjaan bila clone hangat bisa dipakai: satu
 * clone kerja disegarkan dengan `git fetch + git reset --hard
 * origin/main` — jauh lebih murah daripada clone penuh (termasuk
 * node_modules yang sudah ada di clone tidak ikut di-clone ulang).
 *
 * Perilaku:
 * - --clone <dir> (default: root repo ini) menunjuk clone kerja.
 * - MENOLAK jalan bila working tree kotor (perubahan TRACKED yang
 *   belum di-commit) KECUALI --force eksplisit — reset --hard akan
 *   membuang perubahan itu, dan itu tidak boleh terjadi diam-diam.
 *   File untracked tidak dihitung kotor (dan tidak disentuh sync).
 * - File untracked TIDAK disentuh reset --hard (git tidak menghapus
 *   untracked) — runs/ dan qa/ yang untracked di clone kerja tetap
 *   ada sesudah sync. (Diverifikasi test, bukan asumsi.)
 * - Mengembalikan clone ke origin/main persis: fetch dulu, lalu
 *   reset --hard origin/main. Bila origin/main tidak ada (remote
 *   belum di-fetch / branch tidak ada), gagal eksplisit, bukan
 *   reset ke sesuatu yang lain.
 * - Node stdlib + git CLI saja; tidak ada push, tidak ada merge.
 *
 * Usage:
 *   node scripts/sync-work-clone.mjs [--clone <dir>] [--force]
 * Exit: 0 tersinkron · 1 gagal git · 2 ditolak (tree kotor tanpa --force
 *   / bukan repo git / origin/main tidak ada).
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '..');

function git(cloneDir, args) {
  const res = spawnSync('git', args, { encoding: 'utf8', cwd: cloneDir });
  return {
    exitCode: res.status,
    stdout: (res.stdout ?? '').trim(),
    stderr: (res.stderr ?? '').trim(),
    error: res.error ? String(res.error) : null,
  };
}

export function isGitRepo(dir) {
  return git(dir, ['rev-parse', '--git-dir']).exitCode === 0;
}

/** Baris `git status --porcelain` untuk perubahan TRACKED saja.
 * File untracked TIDAK dihitung kotor: reset --hard tidak menyentuh
 * mereka, dan clone kerja normalnya memang punya runs/ + qa/
 * untracked — menghitung mereka akan menolak setiap sync. */
export function dirtyEntries(dir) {
  const res = git(dir, ['status', '--porcelain', '--untracked-files=no']);
  if (res.exitCode !== 0) throw new Error(`git status gagal di ${dir}: ${res.stderr || res.error || `exit ${res.exitCode}`}`);
  return res.stdout ? res.stdout.split('\n').filter(Boolean) : [];
}

export function syncWorkClone(cloneDir, { force = false } = {}) {
  const dir = resolve(cloneDir);
  if (!existsSync(dir)) return { ok: false, code: 2, reason: `clone tidak ada: ${dir}` };
  if (!isGitRepo(dir)) return { ok: false, code: 2, reason: `bukan repo git: ${dir}` };
  const dirty = dirtyEntries(dir);
  if (dirty.length && !force) {
    return {
      ok: false, code: 2,
      reason: `working tree kotor (${dirty.length} entri) — reset --hard akan membuang perubahan; jalankan lagi dengan --force bila memang mau membuangnya`,
      dirty,
    };
  }
  const fetch = git(dir, ['fetch', 'origin']);
  if (fetch.exitCode !== 0) {
    return { ok: false, code: 1, reason: `git fetch origin gagal: ${fetch.stderr || fetch.error || `exit ${fetch.exitCode}`}` };
  }
  const ref = git(dir, ['rev-parse', '--verify', 'origin/main']);
  if (ref.exitCode !== 0) {
    return { ok: false, code: 2, reason: 'origin/main tidak ada — remote belum punya branch main atau fetch tidak mengambilnya; tidak reset ke apa pun' };
  }
  const headBefore = git(dir, ['rev-parse', 'HEAD']).stdout;
  const reset = git(dir, ['reset', '--hard', 'origin/main']);
  if (reset.exitCode !== 0) {
    return { ok: false, code: 1, reason: `git reset --hard origin/main gagal: ${reset.stderr || reset.error || `exit ${reset.exitCode}`}` };
  }
  const headAfter = git(dir, ['rev-parse', 'HEAD']).stdout;
  return {
    ok: true, code: 0, clone: dir, headBefore, headAfter,
    discardedDirty: force ? dirty : [],
    note: 'file untracked (mis. runs/, qa/) tidak disentuh reset --hard',
  };
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const argv = process.argv.slice(2);
  const cloneIdx = argv.indexOf('--clone');
  const cloneDir = cloneIdx >= 0 ? argv[cloneIdx + 1] : REPO_ROOT;
  const force = argv.includes('--force');
  if (cloneIdx >= 0 && !cloneDir) {
    console.error('Usage: node scripts/sync-work-clone.mjs [--clone <dir>] [--force]');
    process.exit(2);
  }
  const result = syncWorkClone(cloneDir, { force });
  if (!result.ok) {
    console.error(`SYNC-WORK-CLONE DITOLAK/GAGAL: ${result.reason}`);
    if (result.dirty) for (const d of result.dirty.slice(0, 10)) console.error(`  ${d}`);
    process.exit(result.code);
  }
  console.log(`SYNC-WORK-CLONE OK: ${result.clone}`);
  console.log(`  HEAD ${result.headBefore} -> ${result.headAfter}`);
  if (result.discardedDirty.length) console.log(`  perubahan kotor yang dibuang (--force): ${result.discardedDirty.length}`);
  console.log(`  ${result.note}`);
  process.exit(0);
}
