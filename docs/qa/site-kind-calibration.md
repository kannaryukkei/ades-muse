# Kalibrasi gate per jenis situs

Keputusan user 13 Des 2026 ~09:23: gate dikalibrasi **per jenis situs**,
bukan brief fungsional diterima di luar jangkauan ADES. Dokumen ini adalah
catatan berprinsipnya; implementasi kode ada di
`src/compiler/site-kind.mjs` (satu sumber kebenaran — checker, compiler,
validator, dan brief-to-contract semua membaca modul itu).

Jenis situs:

| Jenis | Arti | Deklarasi |
|---|---|---|
| `landing` | Halaman presentasi tanpa form/booking/transaksi | `siteKind: "landing"` di kontrak (atau tanpa deklarasi) |
| `functional` | Situs yang melakukan sesuatu: form, booking, transaksi, harga + FAQ yang harus tampil lengkap | `siteKind: "functional"` di kontrak |

**Tanpa deklarasi `siteKind`, gate lama (landing) berlaku — bukan silent
pass.** `brief-to-contract.mjs` menurunkan `siteKind` dari brief
(ada form/booking → `functional`, selebihnya `landing`); kontrak yang
diberikan operator (`--contract`) harus mendeklarasikannya sendiri.

## Tabel kalibrasi

| Gate | Aturan lama | Aturan baru | Berlaku | Alasan + sumber |
|---|---|---|---|---|
| F11 anggaran kata (hallmark) | ≤450 kata terlihat, semua situs | Landing: tetap 450. Fungsional: 450 + 20×layanan + 30×pasangan FAQ + 30×langkah form + 60 (footer, bila ada) | `functional` | Baris harga, jawaban FAQ, dan label/opsi form adalah data yang harus tampil lengkap — memotongnya berarti menyembunyikan harga atau mematahkan form. Tunjangan dihitung dari **jumlah unit di struktur halaman**, bukan dari jumlah kata render (anggaran tidak tumbuh karena copy panjang). Per-unit: layanan ~17 kata tipikal (nama 3 + deskripsi 12 + harga 2); FAQ ~21 kata tipikal; langkah form ~24 kata tipikal (label 2 + opsi 12 + hint 10). Footer 60 kata menutup provenance + kredit foto yang diwajibkan aturan ADES sendiri (`docs/qa/fictional-examples-exception.md`). Contoh hitung Pangkas Kalimas: 450 + 5×20 + 4×30 + 5×30 + 60 = **880** vs 791 kata aktual. |
| F11w kata per jendela 900px (hallmark, rendered) | ≤80 kata/jendela, semua kata dihitung | Ambang tetap 80 untuk kedua jenis; yang dihitung hanya kata **prosa** (isi `<form>`, baris harga `.ledger-row`/`.svc`, ringkasan `.summary`, tabel jam `.timetable`/`table` dikecualikan) | Semua | "Kata per layar" mengukur beban baca linear. Data terstruktur dicari (lookup), bukan dibaca dari atas ke bawah — prinsip scan-don't-read (Nielsen Norman Group, "How Users Read on the Web"). Alternatif yang ditolak: menaikkan ambang fungsional jadi 120 — itu akan mengizinkan prosa padat juga, padahal yang padat hanyalah chrome form. Ambang 80 tetap menggigit prosa (hero Pangkas Kalimas saja 62 kata/jendela). |
| T02 tinggi section di 1440 (taste-pregate) | Tidak ada section >1320px; band warn 708–1320px | Section non-form: tetap 1320px. Section yang memuat `<form>`: maks **1800px** (= 2 viewport @900px), tanpa band warn | Section ber-form (struktural — cap mengikuti form-nya, bukan label jenis situs) | Satu `<form>` adalah satu unit interaksi: memecahnya jadi dua section memutus urutan tab, elemen `<form>` itu sendiri, dan ringkasan live. Batas tetap ada — form 3 layar (>1800px) tetap FAIL. Section booking Pangkas Kalimas: 1483px ≤ 1800px. |
| X16 font body terkecil di 390px (ux-rules) | Semua `<p>`/`<li>` ≥16px | Prosa `<p>`/`<li>` tetap ≥16px. Teks **meta** (kelas tertutup: `hint`, `demo-note`, `meter-label`, `handles`, `credits`) boleh 12–15px, lantai absolut 12px. **Ditambah:** kontrol form yang membuka keyboard/picker (`input` teks/tanggal/jam/nomor, `select`, `textarea`) ≥16px tanpa kecuali — radio/checkbox/hidden tidak diukur (tidak menampilkan teks, tidak memicu zoom; Chromium memberi mereka default UA 13.3333px) | Semua | Alasan X16 sendiri adalah auto-zoom iOS — dan zoom itu hanya dipicu **form control <16px**, bukan `<p>`/`<li>` (dokumentasi WebKit/Safari; hibug.me, squirrelscan `mobile/input-zoom` — yang memeriksa persis kontrol keyboard/picker). Teks meta kecil adalah standar desain: Material Design menetapkan helper text 12sp (m1.material.io/components/text-fields.html) dan Material 3 menetapkan lantai 12sp untuk bodySmall/labelSmall. Yang diukur Pangkas Kalimas di bawah 16px hanyalah 5 elemen meta (hint form 13px, demo-note 13px, meter-label 13px, handles barber 14px) — semuanya non-prosa. Kelas di luar allowlist yang <16px tetap FAIL. |
| M14 layout shift font (motion) | size-adjust + preload | Tidak ada angka dikalibrasi. Compiler kini benar-benar memuat webfont yang dideklarasikan (`type.fonts` → `@font-face` src url() + `font-display:swap` + `<link rel="preload">`), dan M14 FAIL bila webfont dideklarasikan tanpa `@font-face` src url() | Semua | Akar M14 di Pangkas Kalimas: Manrope dideklarasikan di `type.families` tapi tidak ada file webfont yang dimuat — preload tanpa `@font-face` tidak memuat apa-apa. Perbaikan di compiler, bukan di ambang. |
| Batas kata per section (compiler warn) | `text.maxWordsPerSection` (160) untuk semua section | Section form di situs fungsional: 160 + 30×langkah form (angka 30 yang sama dengan tunjangan F11 — satu aturan, satu angka) | `functional` | Label + opsi + hint form tinggal di section form dan tidak bisa dipindah tanpa memecah form. |

## Yang ditolak (bukan kalibrasi berprinsip)

- **Menaikkan F11 jadi 791 (atau berapa pun agar Pangkas Kalimas lolos).**
  Anggaran harus diturunkan dari unit fungsional, bukan dari total yang
  kebetulan ada. Formula di atas memberi 880 — lolos dengan margin, tapi
  margin itu datang dari tunjangan per-unit yang bulat dan berlaku umum,
  bukan dari penyesuaian ke 791.
- **Menaikkan ambang F11w jadi 120.** Lihat baris F11w di atas.
- **Menurunkan lantai font jadi 13px untuk semua teks.** Lantai prosa
  tetap 16px; yang berubah hanya cakupan ukur (meta vs prosa), dengan
  sumber standar desain yang dikutip.
- **Menghapus batas tinggi section untuk form.** Batas 1800px tetap ada.

## Pengujian

`test/site-kind.test.mjs`: fixture lolos/gagal untuk kedua jenis situs
(landing tetap ketat seperti dulu; fungsional memakai kalibrasi baru).
Fixture yang sama dengan `siteKind` berbeda harus memberi verdict berbeda
— itulah bukti kalibrasi berasal dari deklarasi jenis, bukan dari
pelonggaran global.

## Self-host font (M14)

Deklarasi di kontrak: `type.fonts: [{ family, file, weightRange }]`,
dengan `file` path relatif terhadap direktori kontrak (mis.
`assets/fonts/manrope-latin.woff2`). Compiler meng-emit `@font-face`
(`font-display:swap`) + `<link rel="preload" as="font">` dan
`@font-face` fallback dengan `size-adjust` (metrik dihitung fontTools,
metode yang sama dengan Space Grotesk/Inter — rata-rata advance ASCII
32–126 vs Liberation Sans sebagai proxy Arial; Manrope dihitung pada
wght 400, bobot teks terbanyak). File woff2 adalah biner: tidak bisa
di-push via connector — user meng-upload via GitHub web
(lihat `FONTS.md` di samping file font). Situs tanpa file font-nya
tidak boleh diklaim PASS di live.

## Rendered QA over `file://` — self-hosted fonts (13 Des 2026)

M14 requires self-hosted fonts, but every rendered checker loads the site
over `file://`, and Chromium CORS-blocks a `file://` page from loading its
own local woff2 (origin `null`): `Access to font at 'file:///...woff2' from
origin 'null' has been blocked by CORS policy`. On the real deployment
(GitHub Pages, same-origin https) the font loads. Measured on the Pangkas
Kalimas rerun-2 site (`runs/run-2026-12-13-02-40-03-ckhp/site/`): all 13
judge stages passed, yet `qa-site` FAILed with **32 MAJOR** — every one a
font console error / failed request at one of the sweep widths; no layout
or overflow finding among them. The process-step "offenders" (`right: 908`
at 320px) recorded in the same report were **not** findings
(`innerWidth == scrollWidth`, no page overflow).

Fix (harness correction, not a loosening — same precedent as the Q06
aborted-request classification): all four rendered checkers launch
Chromium with `--allow-file-access-from-files`, which makes the local
render behave like same-origin deployment for the site's own files.
A genuinely missing or corrupt font still fails as a failed request —
proven by the paired fixtures in `test/qa-site.test.mjs`
(`self-hosted-font` passes, same page with the woff2 deleted fails MAJOR).
Applied in: `scripts/qa-site.mjs`, `scripts/qa-hallmark.mjs`,
`scripts/qa-taste-pregate.mjs`, `scripts/qa-ux-rules.mjs`
(`scripts/qa-motion.mjs` is static and launches no browser).
