# Lensa Timur — ADES proof example (fictional camera store, Surabaya)

**Keluarga visual kedua ADES, 14 Des 2026.** Toko kamera & perlengkapan
fotografi fiktif di Surabaya — bukan klien nyata. Semua nama, harga,
nomor, dan stok di situs ini adalah contoh/ilustrasi, bukan fakta.
H1: "KAMERA BERGARANSI, STOK BISA DICEK."

## Asal-usul

Dibangun `ades run` dari wawancara + `brief.json` (brief terkonfirmasi),
kontrak `visual-contract.json` (`siteKind: "landing"` — katalog padat +
galeri produk, tanpa form booking; order/cek stok via WhatsApp).

Lintasan jarak direction vs Pangkas Kalimas (ambang check jarak ≥4 sumbu
beda): Kopi Kertajaya berhenti di 3/15 (eskalasi sebelum board); brief
kedua yang memang lebih berbeda (sejuk/padat/product-led) menghasilkan
board Lensa Timur jarak 6/15 — board pertama keluarga kedua yang tercapai
(Fase 29). Build Fase 30 eskalasi di judge: impeccable-binary menolak
font Geist (`overused-font`; kandidat Geist tak pernah di-probe sebelum
masuk pool — cacat pool, kini Geist dieksklusi seperti Inter). User
menyetujui delta Geist→Manrope (opsi A, 14 Des 2026): re-derivasi
Manrope menang, jarak 4/15 persis ambang, sumbu lain identik board.
Judge Fase 31 **PASS** (13/13 stage review + `qa-site` 0/0/0 +
komersial 4/4) setelah perbaikan umum tombol di compiler (label panjang
tidak melebarkan halaman di viewport 320px).

## Deal desain

Dari airbnb / apple / hp (bukan dari katalog; seleksi referensi belum
mengenal bisnis kamera — dicatat jujur): palet biru baja `#2C6196`,
kanvas netral `#E9E9E9`, Manrope satu keluarga (self-host, OFL), hero
editorial-asymmetric, momen lightbox-gallery, grid 1280/6/24, ritme
compact [120,128]px. Jangan meniru bentuk Senja / Arunika / Roda Pagi /
Pangkas Kalimas / Kopi Kertajaya.

## File biner — HARUS di-upload via GitHub web (tidak bisa push via connector)

- `assets/hero.jpg`, `assets/produk-kamera-1.jpg`,
  `assets/produk-kamera-2.jpg`, `assets/produk-lensa-1.jpg`,
  `assets/produk-lensa-2.jpg`, `assets/gallery-1.jpg`,
  `assets/gallery-2.jpg`, `assets/gallery-3.jpg`, `assets/gallery-4.jpg`
  (9 foto Pexels — sumber + lisensi di `assets/PHOTOS.md`)
- `assets/fonts/manrope-latin.woff2` (font Manrope, OFL — lihat
  `assets/fonts/FONTS.md`)

Sampai file biner itu ada di repo, halaman live tidak memuat foto/font
aslinya — jangan klaim situs utuh sebelum upload terverifikasi.
URL setelah push + upload:
https://kannaryukkei.github.io/ades-muse/examples/proof-camera/
