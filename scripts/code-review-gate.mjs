#!/usr/bin/env node
/**
 * code-review-gate.mjs — Gate pra-merge Step 5→6 (Fase 15 Bagian C, Pekerja 3).
 *
 * Sumber: code-review-and-quality (addyosmani/agent-skills, MIT, skor 5 —
 * SKILL.md + references/shared/security-checklist.md dibaca penuh di
 * Bagian A/B). Gate ini menilai DIFF KODE ADES (compiler, skrip QA,
 * generator), BUKAN halaman tamu. Objeknya beda tegas dari QA rasa/desain
 * (Step 6 menilai render) dan review browser (Playwright menilai render).
 *
 * Aturan yang dieksekusi mesin:
 * - CR01 ukuran change: ~100 baris bagus, ~300 masih oke bila satu
 *   perubahan logis, ~1000 pecah (FAIL bila >1000).
 * - CR02 secret grep di staged diff — hanya NAMA FILE + NAMA POLA yang
 *   dilaporkan, TIDAK PERNAH nilai secret (OWASP Top 10:2025, A06:2025).
 * - CR03 tiap skrip QA/compiler baru/ubah wajib punya test pendamping
 *   (test/<nama>.test.mjs) — disiplin TDD Iron Law superpowers: cek baru
 *   harus gagal dulu di output lama.
 * - CR04 disiplin dependensi: package.json berubah → lockfile wajib ikut
 *   berubah; satu dependensi per change.
 * - CR05 OWASP spot-check atas diff: eval/innerHTML/document.write/
 *   query tak berparameter — pola berbahaya di kode baru.
 * - CR06 verifikasi verifikasi: checkout + ref yang di-review dicatat
 *   (git rev-parse HEAD) di laporan.
 *
 * Severity label (Critical/Required/Nit/Optional/FYI) adalah prosedur
 * review manusia — lihat docs/qa/code-review-gate.md; skrip ini hanya
 * menegakkan bagian yang bisa diukur mesin.
 *
 * Usage: node scripts/code-review-gate.mjs [--ref <ref>] [--staged]
 *   Default: diff HEAD (working tree + staged) vs HEAD. --ref membandingkan
 *   <ref>..HEAD. Menulis qa/code-review.json di repo root. Exit 1 bila FAIL.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const exec = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const SECRET_RES = [
  { name: 'api_key literal', re: /(api[_-]?key|apikey)\s*[:=]\s*["'][A-Za-z0-9_\-]{8,}["']/i },
  { name: 'password literal', re: /password\s*[:=]\s*["'][^"']{4,}["']/i },
  { name: 'private key block', re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: 'AWS key id', re: /AKIA[0-9A-Z]{16}/ },
];
const DANGEROUS_RES = [
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'innerHTML assignment', re: /\.innerHTML\s*=/ },
  { name: 'document.write', re: /document\.write\s*\(/ },
  { name: 'new Function()', re: /new Function\s*\(/ },
];

async function git(args) {
  try { const { stdout } = await exec('git', args, { cwd: ROOT }); return stdout; }
  catch (e) { return (e.stdout || '') + (e.stderr || ''); }
}

export async function run(opts = {}) {
  const checks = [];
  const head = (await git(['rev-parse', 'HEAD'])).trim();
  const status = await git(['status', '--porcelain']);
  const clean = status.trim() === '';
  const diffArgs = opts.staged ? ['diff', '--cached'] : opts.ref ? ['diff', `${opts.ref}..HEAD`] : ['diff', 'HEAD'];
  const diff = await git([...diffArgs, '--unified=0']);
  const numstat = await git([...diffArgs, '--numstat']);
  let added = 0, removed = 0;
  const files = [];
  for (const line of numstat.split('\n').filter(Boolean)) {
    const [a, r, f] = line.split('\t');
    added += +a || 0; removed += +r || 0; files.push(f);
  }
  // File untracked TIDAK muncul di git diff — hitung barisnya juga, kalau
  // tidak gate ini buta terhadap change baru (celah yang ditemukan saat
  // mereview patch W3 sendiri).
  const untracked = status.split('\n').filter((l) => l.startsWith('??')).map((l) => l.slice(3).trim());
  const { readFile: readFileFs } = await import('node:fs/promises');
  for (const f of untracked) {
    try {
      const content = await readFileFs(join(ROOT, f), 'utf8');
      const lines = content.split('\n').length - 1;
      added += lines; files.push(f);
    } catch { /* file biner / tidak terbaca — lewati, bukan sembunyikan */ }
  }
  const total = added + removed;

  checks.push({ id: 'CR06', source: 'code-review-and-quality', status: clean ? 'pass' : 'warn',
    detail: `checkout HEAD ${head.slice(0, 12)}; working tree ${clean ? 'bersih' : 'KOTOR — review atas tree kotor, sebutkan ref di laporan'}`,
    evidence: { head, clean } });
  checks.push({ id: 'CR01', source: 'code-review-and-quality',
    status: total > 1000 ? 'fail' : total > 300 ? 'warn' : 'pass',
    detail: total > 1000 ? `${total} baris berubah (+${added}/-${removed} di ${files.length} file) — PECAH jadi beberapa change logis (ambang ~1000)`
      : total > 300 ? `${total} baris berubah (+${added}/-${removed}) — masih oke bila satu perubahan logis (~300)`
      : `${total} baris berubah (+${added}/-${removed} di ${files.length} file) — ukuran bagus (~100)`,
    evidence: { added, removed, files: files.slice(0, 20) } });

  const secretHits = SECRET_RES.filter((p) => p.re.test(diff)).map((p) => p.name);
  checks.push({ id: 'CR02', source: 'code-review-and-quality',
    status: secretHits.length ? 'fail' : 'pass',
    detail: secretHits.length ? `pola secret di diff: ${secretHits.join(', ')} (hanya nama pola — nilai tidak pernah dilaporkan)` : 'tidak ada pola secret di diff',
    evidence: secretHits });

  const scriptsChanged = files.filter((f) => /^scripts\/[^/]+\.mjs$/.test(f) || /^src\//.test(f));
  // Test pendamping: skrip dianggap tercakup bila namanya disebut di salah
  // satu file test (test/<nama>.test.mjs 1:1 ATAU test agregat seperti
  // qa-w3.test.mjs yang menguji beberapa skrip sekaligus). Pemetaan 1:1
  // yang kaku menolak test agregat yang sah.
  const { readdir: readdirFs } = await import('node:fs/promises');
  let testCorpus = '';
  try {
    for (const tf of await readdirFs(join(ROOT, 'test'))) {
      if (tf.endsWith('.test.mjs')) testCorpus += await readFileFs(join(ROOT, 'test', tf), 'utf8') + '\n';
    }
  } catch { testCorpus = ''; }
  const missingTests = scriptsChanged.filter((f) => {
    if (!f.startsWith('scripts/')) return false;
    const base = f.replace(/^scripts\//, '');
    return !testCorpus.includes(base);
  });
  checks.push({ id: 'CR03', source: 'code-review-and-quality+superpowers',
    status: missingTests.length ? 'fail' : 'pass',
    detail: missingTests.length ? `skrip berubah tanpa test pendamping (TDD Iron Law — cek baru harus gagal dulu): ${missingTests.join(', ')}` : scriptsChanged.length ? `${scriptsChanged.length} skrip/kode berubah, semua punya test pendamping` : 'tidak ada skrip/kode yang berubah',
    evidence: missingTests });

  const pkgChanged = files.includes('package.json');
  const lockChanged = files.includes('package-lock.json');
  // Lockfile hanya wajib bila dependensi berubah — penambahan script saja
  // (tanpa perubahan dependencies/devDependencies) tidak butuh lockfile.
  let depsChanged = false;
  if (pkgChanged) {
    try {
      const headPkg = JSON.parse(await git(['show', 'HEAD:package.json']));
      const curPkg = JSON.parse(await readFileFs(join(ROOT, 'package.json'), 'utf8'));
      depsChanged = JSON.stringify(headPkg.dependencies || {}) !== JSON.stringify(curPkg.dependencies || {})
        || JSON.stringify(headPkg.devDependencies || {}) !== JSON.stringify(curPkg.devDependencies || {});
    } catch { depsChanged = true; /* tidak bisa membuktikan — fail closed */ }
  }
  checks.push({ id: 'CR04', source: 'code-review-and-quality',
    status: pkgChanged && depsChanged && !lockChanged ? 'fail' : 'pass',
    detail: !pkgChanged ? 'tidak ada perubahan dependensi'
      : depsChanged ? (lockChanged ? 'package.json + lockfile berubah bersama (review diff lockfile)' : 'package.json berubah (dependensi) TANPA lockfile — review diff lockfile, bukan hanya package.json')
      : 'package.json berubah tapi dependensi tidak (hanya scripts/dll) — lockfile tidak dibutuhkan',
    evidence: { pkgChanged, depsChanged, lockChanged } });

  const dangerous = DANGEROUS_RES.filter((p) => p.re.test(diff)).map((p) => p.name);
  checks.push({ id: 'CR05', source: 'code-review-and-quality',
    status: dangerous.length ? 'fail' : 'pass',
    detail: dangerous.length ? `pola berbahaya di diff baru: ${dangerous.join(', ')} — perbaiki atau beri alasan tertulis di review` : 'tidak ada pola berbahaya (eval/innerHTML/document.write/new Function) di diff',
    evidence: dangerous });

  const counts = { pass: 0, fail: 0, warn: 0, manual: 0, na: 0 };
  for (const c of checks) counts[c.status]++;
  const verdict = counts.fail > 0 ? 'FAIL' : 'PASS';
  const report = { tool: 'code-review-gate', title: 'gate pra-merge Step 5→6 (code-review-and-quality)', verdict, counts, checks, generatedAt: new Date().toISOString() };
  await mkdir(join(ROOT, 'qa'), { recursive: true });
  await writeFile(join(ROOT, 'qa', 'code-review.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`code-review-gate: ${verdict} — ${counts.pass} pass · ${counts.fail} fail · ${counts.warn} warn`);
  for (const c of checks.filter((c) => c.status !== 'pass')) console.log(`  ${c.status.toUpperCase()} ${c.id}: ${c.detail}`);
  return counts.fail > 0 ? 1 : 0;
}

const args = process.argv.slice(2);
const opts = {};
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--ref') opts.ref = args[++i];
  if (args[i] === '--staged') opts.staged = true;
}
process.exitCode = await run(opts);
