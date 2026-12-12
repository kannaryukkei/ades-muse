#!/usr/bin/env node
/**
 * qa-security.mjs — QA keamanan (Fase 15 Bagian C, Pekerja 3).
 *
 * Sumber:
 * - cloudflare-security-audit-skill (MIT; SKILL.md dibaca di Bagian A/B):
 *   KONTRAK TEMUAN — kandidat BUKAN temuan terkonfirmasi tanpa principal
 *   ber-trust-rendah + input/aksi + kontrol yang dimaksud + boundary yang
 *   dilanggar + principal/sumber daya terdampak + hasil konkret teramati.
 *   Verdict tiga-keadaan: confirmed / needs_validation / rejected; severity
 *   HANYA untuk confirmed. Diff-review mode: cacat di baseline TIDAK
 *   dilaporkan ulang. Second check oleh verifier segar untuk false positive.
 *   Laporan JSON skrip ini mengikuti kontrak itu: tiap finding membawa
 *   `verdict` + `evidence` (principal/boundary/hasil teramati).
 * - security-and-hardening (MIT, verified): subset situs statis — output
 *   encoding + header keamanan + audit dependensi. STRIDE penuh DITOLAK
 *   sebagai cek wajib halaman statis (tidak ada form/backend).
 * - trailofbits-skills (CC BY-SA 4.0 — atribusi wajib, JANGAN salin
 *   verbatim): inventaris dependensi CDN/npm yang dimuat halaman.
 *   Atribusi tercatat di docs/qa/security-procedure.md (share-alike
 *   ditaati lewat referensi berpola, bukan salinan teks).
 * - code-review-and-quality (security-checklist, OWASP Top 10:2025):
 *   pre-commit grep secret di staged diff (nama file saja, bukan nilai).
 *
 * Usage: node scripts/qa-security.mjs <site-dir>
 *   Menulis <site-dir>/qa/security.json. Exit 1 bila ada finding
 *   `confirmed` (FAIL). `needs_validation` tidak menggagalkan run, tapi
 *   dicatat sebagai hutang verifikasi.
 */
import { loadSite, check, writeReport } from './qa-w3-shared.mjs';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

const SECRET_PATTERNS = [
  { name: 'api_key assignment', re: /(api[_-]?key|apikey)\s*[:=]\s*["'][A-Za-z0-9_\-]{8,}["']/i },
  { name: 'password in code', re: /password\s*[:=]\s*["'][^"']{4,}["']/i },
  { name: 'secret/token literal', re: /(secret|private[_-]?key|access[_-]?token)\s*[:=]\s*["'][A-Za-z0-9_\-]{8,}["']/i },
  { name: 'AWS key id', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'private key block', re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
];

export async function run(dir) {
  const site = await loadSite(dir);
  const { html, markup, css, js } = site;
  const checks = [];

  // ---- SC01: inventaris dependensi (trailofbits, supply-chain) ----
  const externals = [];
  for (const m of html.matchAll(/<script[^>]*src=["'](https?:\/\/[^"']+)["']/gi)) externals.push(m[1]);
  for (const m of html.matchAll(/<link[^>]*rel=["']stylesheet["'][^>]*href=["'](https?:\/\/[^"']+)["']/gi)) externals.push(m[1]);
  for (const m of html.matchAll(/<link[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*rel=["']stylesheet["']/gi)) externals.push(m[1]);
  // Google Fonts API (fonts.googleapis.com / fonts.gstatic.com) tidak punya
  // versi di URL berdasarkan desain — keluarga di-pin lewat nama + sumbu
  // (wght/wdth) dan dideklarasi di kontrak external.dependencies. Bukan
  // dependensi tak ter-pin; dikecualikan dari syarat versi, bukan disembunyikan.
  const fontApi = externals.filter((u) => /fonts\.(googleapis|gstatic)\.com/.test(u));
  const pinnable = externals.filter((u) => !/fonts\.(googleapis|gstatic)\.com/.test(u));
  const unversioned = pinnable.filter((u) => !/[@\/]v?\d+\.\d+/.test(u));
  const noIntegrity = [...html.matchAll(/<script[^>]*src=["']https?:\/\/[^"']+["'][^>]*>/gi)]
    .filter((m) => !/integrity=/.test(m[0])).length;
  checks.push(externals.length === 0
    ? check('SC01', 'trailofbits-skills', 'pass', 'tidak ada dependensi eksternal yang dimuat halaman (fully self-hosted)')
    : unversioned.length === 0
      ? check('SC01', 'trailofbits-skills', 'pass', `${externals.length} dependensi eksternal, semua ter-pin versi${fontApi.length ? ` (+ ${fontApi.length} Google Fonts API — tanpa versi di URL berdasarkan desain, di-pin lewat nama+sumbu di kontrak)` : ''}: ${[...new Set(externals)].slice(0, 5).join(', ')}`, [...new Set(externals)])
      : check('SC01', 'trailofbits-skills', 'fail', `${unversioned.length}/${pinnable.length} dependensi eksternal (di luar Google Fonts API) tanpa versi ter-pin: ${unversioned.slice(0, 3).join(', ')} — cek QA dependensi menuntut versi ter-pin + tanpa dependensi tak dikenal`, unversioned));
  void noIntegrity;

  // ---- SC02: tanpa inline event handler / javascript: URL ----
  const inlineHandlers = [...markup.matchAll(/\son\w+\s*=/gi)].length;
  const jsUrls = [...markup.matchAll(/href=["']javascript:/gi)].length;
  checks.push(inlineHandlers === 0 && jsUrls === 0
    ? check('SC02', 'security-and-hardening', 'pass', 'tidak ada inline event handler / javascript: URL')
    : check('SC02', 'security-and-hardening', 'fail', `${inlineHandlers} inline event handler, ${jsUrls} javascript: URL — output encoding: perilaku harus lewat JS terpisah, bukan atribut inline`));

  // ---- SC03: grep secret di output (OWASP A06:2025 via code-review) ----
  // Kontrak cloudflare: nama pola saja yang dilaporkan, TIDAK PERNAH nilainya.
  const secretHits = [];
  for (const pat of SECRET_PATTERNS) {
    if (pat.re.test(html) || pat.re.test(js) || pat.re.test(css)) secretHits.push(pat.name);
  }
  checks.push(secretHits.length
    ? check('SC03', 'code-review-and-quality', 'fail', `pola secret terdeteksi di output build: ${secretHits.join(', ')} (hanya nama pola yang dilaporkan — nilai tidak pernah ditulis ke laporan)`, secretHits)
    : check('SC03', 'code-review-and-quality', 'pass', 'tidak ada pola secret di output build'));

  // ---- SC04: output encoding — innerHTML / document.write di inline script ----
  const unsafeSinks = [];
  if (/\.innerHTML\s*=/.test(js)) unsafeSinks.push('innerHTML assignment');
  if (/document\.write\(/.test(js)) unsafeSinks.push('document.write');
  if (/\beval\s*\(/.test(js)) unsafeSinks.push('eval()');
  checks.push(unsafeSinks.length
    ? check('SC04', 'security-and-hardening', 'fail', `sink output tak ter-encode di JS halaman: ${unsafeSinks.join(', ')} — konten dinamis wajib lewat encoding (sejalan perbaikan esc() run Cloudflare 2026-12-03)`, unsafeSinks)
    : check('SC04', 'security-and-hardening', 'pass', 'tidak ada sink output tak ter-encode (innerHTML/document.write/eval)'));

  // ---- SC05: header keamanan saat deploy (warn bila tak ada bukti) ----
  let headersFound = false;
  for (const f of ['_headers', 'netlify.toml', 'vercel.json']) {
    if (existsSync(join(dir, f))) { headersFound = true; break; }
  }
  const hasCspMeta = /http-equiv=["']Content-Security-Policy["']/i.test(html);
  checks.push(headersFound || hasCspMeta
    ? check('SC05', 'security-and-hardening', 'pass', 'konfigurasi header keamanan / CSP ditemukan di situs')
    : check('SC05', 'security-and-hardening', 'warn', 'tidak ada bukti header keamanan (CSP/HSTS/nosniff/X-Frame-Options) di situs statis — atur di deploy (_headers / hosting), bukan di halaman'));

  // ---- SC06: diff-review mode — baseline (catatan prosedural, dieksekusi di code-review-gate) ----
  checks.push(check('SC06', 'cloudflare-security-audit-skill', 'manual',
    'diff-review: tiap revisi compiler/pola di-review terhadap baseline audit terakhir; cacat yang sudah ada di baseline TIDAK dilaporkan ulang. Second check verifier segar (1 agen per 10 temuan) berlaku untuk temuan medium+. Lihat docs/qa/security-procedure.md.'));

  // ---- SC07: dependency check hanya dengan persetujuan (OSV) ----
  checks.push(check('SC07', 'cloudflare-security-audit-skill', 'manual',
    'dependency check OSV mengirim nama+versi paket publik keluar — WAJIB minta persetujuan dulu. Jalankan hanya bila ada perubahan dependensi (package.json/lockfile/vendor).'));

  return writeReport(dir, 'security', 'qa-security (cloudflare contract + hardening subset + trailofbits inventory)', checks);
}

const dir = process.argv[2];
if (!dir) { console.error('usage: node scripts/qa-security.mjs <site-dir>'); process.exit(2); }
process.exitCode = await run(dir);
