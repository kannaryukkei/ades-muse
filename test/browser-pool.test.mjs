/**
 * browser-pool.test.mjs — Fase 23 (Tugas A.4): satu browser bersama.
 *
 * Memakai Chromium sungguhan (Playwright terinstal). Salinan fixture
 * v27-static-site dipakai untuk uji stage memakai pool.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  POOL_ENV, cleanStaleLocks, listPools,
  startBrowserPool, stopBrowserPool, acquireBrowser,
} from '../scripts/browser-pool.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = join(ROOT, 'test', 'fixtures', 'v27-static-site');
const LOCK_DIR = join(tmpdir(), 'ades-browser-pool');

function copyFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ades-pool-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const site = join(dir, 'site');
  cpSync(FIXTURE, site, { recursive: true });
  return site;
}

test('pool start sekali; dua acquire berbagi browser yang sama', { timeout: 120000 }, async (t) => {
  const pool = await startBrowserPool();
  t.after(async () => { await stopBrowserPool(pool); });
  assert.ok(pool.endpoint.startsWith('http://127.0.0.1:'));
  assert.ok(existsSync(pool.lockPath), 'lock file harus ditulis');
  assert.ok(await fetch(`${pool.endpoint}/json/version`).then((r) => r.ok));

  process.env[POOL_ENV] = pool.endpoint;
  t.after(() => { delete process.env[POOL_ENV]; });
  const { chromium } = await import('playwright');
  const a = await acquireBrowser(chromium);
  const b = await acquireBrowser(chromium);
  assert.equal(a.owned, false);
  assert.equal(b.owned, false);
  // Buktinya satu browser: context yang dibuat lewat acquire A
  // terlihat dari acquire B.
  const ctx = await a.browser.newContext();
  await (await ctx.newPage()).goto('about:blank');
  assert.ok(b.browser.contexts().length >= 1, 'B harus melihat context milik A');
  await ctx.close();
});

test('release menutup browser; stale lock dipulihkan', { timeout: 120000 }, async (t) => {
  // Lock palsu dengan pid yang pasti mati.
  mkdirSync(LOCK_DIR, { recursive: true });
  const stale = join(LOCK_DIR, 'pool-59999.json');
  writeFileSync(stale, JSON.stringify({ pid: 999999, port: 59999, endpoint: 'http://127.0.0.1:59999', startedAt: new Date().toISOString() }));
  assert.equal(cleanStaleLocks(), 1, 'lock stale harus dibersihkan');
  assert.ok(!existsSync(stale));
  assert.ok(!listPools().some((p) => p.port === 59999));

  const pool = await startBrowserPool();
  const endpoint = pool.endpoint;
  await stopBrowserPool(pool);
  assert.ok(!existsSync(pool.lockPath), 'lock harus dihapus saat stop');
  assert.equal(await fetch(`${endpoint}/json/version`).then((r) => r.ok).catch(() => false), false, 'endpoint harus mati sesudah stop');
});

test('stage memakai pool bila env diset; fallback bila pool mati', { timeout: 180000 }, async (t) => {
  const site = copyFixture(t);
  const stage = join(ROOT, 'scripts', 'qa-ux-rules.mjs');
  const runStage = (env) => spawnSync(process.execPath, [stage, site], { encoding: 'utf8', env: { ...process.env, ...env } });

  const plain = runStage({});
  assert.ok([0, 1].includes(plain.status), `stage tanpa pool harus selesai: ${plain.stderr.slice(-300)}`);

  const pool = await startBrowserPool();
  t.after(async () => { await stopBrowserPool(pool); });
  const pooled = runStage({ [POOL_ENV]: pool.endpoint });
  assert.equal(pooled.status, plain.status, `exit stage dengan pool harus sama dengan tanpa pool (plain=${plain.status}, pooled=${pooled.status}): ${pooled.stderr.slice(-300)}`);
  assert.ok(await fetch(`${pool.endpoint}/json/version`).then((r) => r.ok), 'pool harus tetap hidup sesudah stage (stage tidak boleh menutupnya)');

  // Pool mati -> fallback ke launch sendiri, stage tetap jalan.
  const dead = runStage({ [POOL_ENV]: 'http://127.0.0.1:9' });
  assert.equal(dead.status, plain.status, 'fallback tanpa pool harus memberi exit yang sama');
});
