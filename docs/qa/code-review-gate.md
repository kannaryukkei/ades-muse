# Gate Pra-Merge Step 5→6 — Fase 15 Bagian C (Pekerja 3)

Sumber: **code-review-and-quality** (`addyosmani/agent-skills`, MIT, skor 5;
SKILL.md + `references/shared/security-checklist.md` dibaca penuh di
Bagian A/B). Gate ini menilai **diff kode ADES** (compiler, skrip QA,
generator), BUKAN halaman tamu. Objeknya beda tegas dari QA rasa/desain
(Step 6 menilai render) dan review browser (Playwright menilai render).
Adopsi per-skill (`skills/code-review-and-quality/` saja), bukan install
bundle 26 skill.

Bagian mesin: `scripts/code-review-gate.mjs` (CR01–CR06, menulis
`qa/code-review.json`). Dokumen ini memegang prosedur review manusianya.

## 1. Review lima sumbu (checklist bernama)

1. **Correctness** — cocok spek? edge case null/kosong/batas? error path?
   off-by-one/race?
2. **Readability** — nama deskriptif, tanpa `temp`/`data` tanpa konteks;
   abstraksi harus "membayar" kompleksitasnya; jangan generalisasi
   sebelum pemakaian ketiga.
3. **Architecture** — ikut pola existing? duplikasi? dependensi searah?
   refactor mengurangi atau hanya memindah kompleksitas (hitung konsep
   yang harus dipegang pembaca)?
4. **Security** — lihat §4 (checklist OWASP Top 10:2025).
5. **Performance** — N+1, loop tak berbatas, re-render tak perlu, pagination.

Structural remedies bernama: ganti rantai kondisional dengan
dispatcher/model bertipe; hapus abstraksi pass-through; pindahkan logika
fitur keluar dari modul shared; pakai ulang canonical helper daripada
near-duplicate.

## 2. Label severitas wajib di tiap temuan

- **Critical** — blokir merge.
- Tanpa prefix = **Required**.
- **Nit** (opsional) / **Optional:** / **Consider:** / **FYI**.

Tanpa label, author membuang waktu di semua komentar. **Nol temuan
adalah hasil valid; jangan mengarang temuan.**

## 3. Uji mutasi (CR03 + prosedur)

Balik satu kondisi yang ditambah change (hapus negasi, tukar `&&`→`||`),
jalankan suite, kembalikan file — mutasi yang tetap hijau = temuan
(test case yang hilang disebutkan namanya). Disiplin TDD Iron Law
(superpowers): cek QA baru harus gagal dulu di output lama.

## 4. Ukuran change (CR01)

~100 baris = bagus, ~300 = masih oke bila satu perubahan logis,
~1000 = pecah. Sinyal ukuran file ~1000 baris total (bukan hard cap) —
pisahkan refactor dari penambahan fitur.

## 5. Verifikasi verifikasi (CR06)

Sebelum menjalankan test/probe, pastikan checkout bersih dan
`git rev-parse HEAD` cocok dengan ref yang di-review, dan sebutkan ref
itu di review. Review test dulu, baru implementasi.

## 6. Disiplin dependensi (CR04)

Satu dependensi per change; baca changelog (semver bukan jaminan);
review diff lockfile, bukan hanya `package.json`; jangan
`npm audit fix --force` otomatis; install-script gate (bootstrap dengan
script dimatikan, setujui skrip per paket secara eksplisit).

## 7. Security checklist (OWASP Top 10:2025, sitasi `A06:2025`)

- Pre-commit grep secret di staged diff (nama file saja, bukan nilai — CR02).
- Header keamanan (CSP `default-src 'self'`, HSTS, nosniff,
  `X-Frame-Options: DENY`).
- Validasi input allowlist di boundary; query berparameter; output
  ter-encode (anti-XSS).
- Destructive path ops — resolve symlink dulu, allowlist root, depth
  minimum, bukti ownership.
- Error production generik (tanpa stack/SQL).
