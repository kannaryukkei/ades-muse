#!/usr/bin/env node
/**
 * browser-pool.mjs — ADES-Muse Fase 23 (Tugas A.4): satu browser bersama.
 *
 * Orchestrate dulu menjalankan 4 Chromium sendiri (taste-pregate,
 * hallmark, ux-rules, qa-site) — tiap launch ~1–3 detik + profil baru.
 * Pool ini menjalankan SATU Chromium bersama (dengan
 * --allow-file-access-from-files + --remote-debugging-port) sebelum
 * runReview dan mematikannya sesudahnya; endpoint diteruskan via env
 * ADES_BROWSER_POOL_ENDPOINT ke stage render (qa-site, qa-hallmark,
 * qa-taste-pregate, qa-ux-rules) yang memakai chromium.connectOverCDP
 * bila env ada, dan fallback ke launch sendiri bila env TIDAK ada
 * (perilaku lama tidak berubah bila pool tidak dipakai) atau bila
 * connect ke pool gagal (pool mati di tengah jalan bukan alasan
 * judge gagal — stage tetap jalan dengan browser sendiri).
 *
 * Aturan pool:
 * - Alokasi port: minta port bebas ke OS (bind port 0), coba sampai
 *   3 port bila launch gagal (balapan port).
 * - Lock file: <tmpdir>/ades-browser-pool/pool-<port>.json berisi
 *   { pid, port, endpoint, startedAt } — pid adalah pid proses
 *   Chromium pool itu sendiri. Lock dengan pid mati = stale ->
 *   dibersihkan saat start berikutnya (bukan dibiarkan memblokir).
 * - Timeout start: endpoint /json/version harus menjawab dalam
 *   20 detik, kalau tidak proses dimatikan dan start melempar.
 * - Stage yang memakai pool TIDAK BOLEH menutup browser-nya
 *   (acquireBrowser mengembalikan owned:false); ia menutup page/
 *   context-nya sendiri. Hanya pemilik pool yang menutup browser.
 * - Launch kedua qa-site (--disable-webgl, probe GL) TIDAK disentuh:
 *   ia tetap launch sendiri.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const POOL_ENV = 'ADES_BROWSER_POOL_ENDPOINT';
export const POOL_START_TIMEOUT_MS = 20000;

const LOCK_DIR = join(tmpdir(), 'ades-browser-pool');

function lockPath(port) {
  return join(LOCK_DIR, `pool-${port}.json`);
}

export function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function freePort() {
  return new Promise((resolvePromise, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolvePromise(port));
    });
  });
}

async function endpointUp(endpoint, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${endpoint}/json/version`);
      if (res.ok) return true;
    } catch { /* belum siap */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

/** Bersihkan lock yang pid-nya sudah mati; kembalikan jumlah yang dibersihkan. */
export function cleanStaleLocks() {
  if (!existsSync(LOCK_DIR)) return 0;
  let cleaned = 0;
  for (const file of readdirSync(LOCK_DIR).filter((f) => f.startsWith('pool-') && f.endsWith('.json'))) {
    try {
      const lock = JSON.parse(readFileSync(join(LOCK_DIR, file), 'utf8'));
      if (!pidAlive(lock.pid)) {
        rmSync(join(LOCK_DIR, file), { force: true });
        cleaned++;
      }
    } catch {
      rmSync(join(LOCK_DIR, file), { force: true });
      cleaned++;
    }
  }
  return cleaned;
}

export function listPools() {
  if (!existsSync(LOCK_DIR)) return [];
  const out = [];
  for (const file of readdirSync(LOCK_DIR).filter((f) => f.startsWith('pool-') && f.endsWith('.json'))) {
    try {
      out.push(JSON.parse(readFileSync(join(LOCK_DIR, file), 'utf8')));
    } catch { /* lock rusak — dibersihkan di start berikutnya */ }
  }
  return out;
}

/**
 * Mulai satu Chromium bersama. Mengembalikan
 * { endpoint, port, pid, lockPath, child }.
 * Melempar bila browser tidak bisa start (pemanggil — orchestrate —
 * harus lanjut TANPA pool, bukan gagal).
 *
 * Browser dijalankan sebagai proses Chromium MENTAH (spawn binary
 * langsung, tanpa sesi CDP yang dipegang pemilik) — karena itulah
 * pola yang dirancang untuk connectOverCDP. Bila browser dijalankan
 * lewat Playwright (launch/launchPersistentContext), pemilik memegang
 * sesi CDP sendiri dan klien kedua dari proses lain TIDAK BISA
 * bernavigasi: page.goto-nya timeout 15 detik (terbukti 13 Des 2026:
 * goto anak-proses gagal sementara goto dalam proses yang sama lolos).
 * Binary yang dipakai: full Chromium bila ada, kalau tidak headless
 * shell dari registry Playwright (di VM ini hanya shell yang
 * terinstal; chromium.executablePath() menunjuk full Chromium yang
 * tidak ada). Spawn mentah butuh --no-sandbox (jalan sebagai root).
 * `pid` di lock adalah pid Chromium itu sendiri, jadi stale lock
 * terdeteksi dari pid yang benar.
 */
export async function startBrowserPool({ timeoutMs = POOL_START_TIMEOUT_MS } = {}) {
  cleanStaleLocks();
  mkdirSync(LOCK_DIR, { recursive: true });
  const { executable, headlessShell } = await resolveBrowserExecutable();
  let lastError = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const port = await freePort();
    const endpoint = `http://127.0.0.1:${port}`;
    const args = headlessShell
      ? ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, '--no-first-run', '--no-default-browser-check', 'about:blank']
      : ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files', `--remote-debugging-port=${port}`, '--no-first-run', '--no-default-browser-check', 'about:blank'];
    const child = spawn(executable, args, { stdio: 'ignore', detached: false });
    const lock = { pid: child.pid, port, endpoint, startedAt: new Date().toISOString() };
    writeFileSync(lockPath(port), `${JSON.stringify(lock, null, 2)}\n`);
    const up = await endpointUp(endpoint, timeoutMs);
    if (up && pidAlive(child.pid)) {
      return { ...lock, lockPath: lockPath(port), child };
    }
    lastError = new Error(`Chromium pool tidak menjawab di ${endpoint} dalam ${timeoutMs}ms (attempt ${attempt + 1})`);
    try { child.kill('SIGKILL'); } catch { /* sudah mati */ }
    rmSync(lockPath(port), { force: true });
  }
  throw lastError ?? new Error('Chromium pool gagal start');
}

/** Matikan pool: tutup proses Chromium + hapus lock. Idempotent. */
export async function stopBrowserPool(pool) {
  if (!pool) return;
  try {
    if (pool.child && pidAlive(pool.child.pid)) pool.child.kill('SIGTERM');
    else if (pidAlive(pool.pid)) process.kill(pool.pid, 'SIGTERM');
  } catch { /* sudah mati */ }
  // Beri waktu singkat untuk mati sendiri sebelum SIGKILL.
  for (let i = 0; i < 10; i++) {
    if (!pidAlive(pool.pid)) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  try {
    if (pidAlive(pool.pid)) process.kill(pool.pid, 'SIGKILL');
  } catch { /* sudah mati */ }
  if (pool.lockPath) rmSync(pool.lockPath, { force: true });
  else if (pool.port) rmSync(lockPath(pool.port), { force: true });
}

/**
 * Cari binary Chromium yang bisa di-spawn mentah. Full Chromium
 * (chromium.executablePath()) didahulukan; bila tidak ada, headless
 * shell dari registry Playwright (chromium_headless_shell-<rev>/).
 * Mengembalikan { executable, headlessShell } atau melempar bila
 * tidak ada yang ditemukan.
 */
export async function resolveBrowserExecutable() {
  const { chromium } = await import('playwright');
  const full = chromium.executablePath();
  if (existsSync(full)) return { executable: full, headlessShell: false };
  // Registry Playwright: <browsers>/chromium-<rev>/chrome-linux64/chrome
  // dan <browsers>/chromium_headless_shell-<rev>/chrome-headless-shell-linux64/chrome-headless-shell.
  const registry = join(full, '..', '..', '..');
  const revMatch = /chromium-(\d+)/.exec(full);
  const rev = revMatch ? revMatch[1] : null;
  if (existsSync(registry)) {
    const candidates = readdirSync(registry)
      .filter((d) => d.startsWith('chromium_headless_shell-') && (!rev || d.endsWith(`-${rev}`)))
      .sort();
    for (const dir of candidates) {
      const shell = join(registry, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
      if (existsSync(shell)) return { executable: shell, headlessShell: true };
    }
  }
  throw new Error(`tidak ada binary Chromium yang bisa di-spawn (full tidak ada: ${full}, headless shell tidak ditemukan di ${registry})`);
}

/**
 * Helper untuk stage render: bila ADES_BROWSER_POOL_ENDPOINT diset,
 * sambung ke browser bersama (owned:false — JANGAN ditutup pemakai);
 * bila env tidak ada atau connect gagal, launch sendiri seperti dulu
 * (owned:true — pemakai menutup seperti biasa).
 */
export async function acquireBrowser(chromium) {
  const endpoint = process.env[POOL_ENV];
  if (endpoint) {
    try {
      const browser = await chromium.connectOverCDP(endpoint);
      return { browser, owned: false, endpoint };
    } catch {
      // Pool tidak bisa dipakai — fallback ke launch sendiri.
    }
  }
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  return { browser, owned: true, endpoint: null };
}

/** Tutup browser hasil acquireBrowser — hanya bila owned (launch sendiri). */
export async function releaseBrowser(acquired) {
  if (acquired?.owned && acquired.browser) {
    try {
      await acquired.browser.close();
    } catch { /* sudah tertutup */ }
  }
}

const isMain = process.argv[1] && import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const cmd = process.argv[2];
  if (cmd === 'start') {
    const pool = await startBrowserPool();
    console.log(JSON.stringify({ endpoint: pool.endpoint, port: pool.port, pid: pool.pid }, null, 2));
    // Tetap hidup sampai dimatikan (dipakai manual/debug saja).
    await new Promise(() => {});
  } else if (cmd === 'clean') {
    console.log(JSON.stringify({ cleaned: cleanStaleLocks() }));
  } else if (cmd === 'list') {
    console.log(JSON.stringify(listPools(), null, 2));
  } else {
    console.error('Usage: node scripts/browser-pool.mjs <start|clean|list>');
    process.exit(2);
  }
}
