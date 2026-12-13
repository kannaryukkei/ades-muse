# Pangkas Kalimas — ADES proof example (fictional barbershop, Surabaya)

**Satu tembakan bukti ADES, 13 Des 2026.** Barbershop fiktif di Surabaya —
bukan klien nyata. Semua nama, harga, nomor, dan testimoni di situs ini
adalah contoh/ilustrasi, bukan fakta. H1: "1 barber langgananmu di Surabaya".

## Asal-usul

Dibangun `ades run` dari `brief-confirmed.json` + wawancara, kontrak
`visual-contract.json` (`siteKind: "functional"` — situs dengan form booking
5 langkah). Run pertama (run-4, `runs/run-2026-12-13-02-17-18-wjot/`)
GAGAL di judge pada 4 akar struktural (anggaran kata, tinggi section form,
font minimal, font tidak di-load). User memilih **kalibrasi gate per jenis
situs** — lihat `docs/qa/site-kind-calibration.md` — bukan pelonggaran.
Setelah kalibrasi + perbaikan harness QA (`file://` tidak bisa memuat woff2
lokal), run `run-2026-12-13-02-51-05-yo9v` **PASS judge ronde 1**
(13/13 stage + `qa-site` 0 critical / 0 major / 1 minor).

## Deal desain

Dari airbnb / starbucks / apple (bukan dari katalog): palet oxblood
`#962C3F`, Manrope (self-host, OFL), hero full-bleed-photo, momen
lightbox-gallery. Jangan meniru bentuk Senja / Arunika / Roda Pagi.

## File biner — HARUS di-upload via GitHub web (tidak bisa push via connector)

- `assets/hero.jpg`, `assets/barber-raka.jpg`, `assets/barber-gilang.jpg`,
  `assets/barber-eko.jpg`, `assets/gallery-1.jpg`, `assets/gallery-2.jpg`,
  `assets/gallery-3.jpg`, `assets/gallery-4.jpg` (8 foto)
- `assets/fonts/manrope-latin.woff2` (font Manrope, OFL — lihat
  `assets/fonts/FONTS.md` untuk sumber + lisensi)
- `test/fixtures/qa-site/self-hosted-font/assets/fonts/manrope-latin.woff2`
  (fixture test yang sama — tanpa file ini `test/qa-site.test.mjs` gagal)

Sampai file-file itu ter-upload, situs live tampil tanpa foto/font aslinya.
Jangan klaim situs live lengkap sebelum upload terverifikasi.

## Isi direktori

- `index.html`, `visual-contract.json`, `brief.json`, `content.json`
- `assets/` (teks: `PHOTOS.md`, `fonts/FONTS.md`, `fonts/OFL.txt`)
- `vendor/` (GSAP + PhotoSwipe, vendored)
- `qa/` (laporan judge ronde 1 — JSON saja, tanpa screenshot PNG)
