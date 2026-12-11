# ARUNIKA Barbershop — ADES v2.7 example

**RECONSTRUCTED FROM FINAL HTML — no original brief.**

## Asal-usul

Contoh ini direkonstruksi pada 11 Des 2026 (Fase 5) dari file final
`Arunika_Barbershop.html` (single-file HTML, 2.886.535 byte,
SHA-256 `40e6ff4b6ef01a61616e43505c35d9d6b679dd9ee308c50e32de05a0e592dd6c`).
Kedua website ini dibuat **tanpa brief asli** — user menyuruh hasilkan website
dengan ADES sebagus mungkin, jadi setelah puluhan iterasi. Jadi **tidak ada
brief asli**; `brief.json` di sini adalah rekonstruksi, dan setiap fakta di
dalamnya berasal dari HTML final. Jangan pernah klaim brief asli ada.

Kekuatan khas situs ini: **sinergi keseluruhan section**. Empat layanan, tiga
barber, dan harga yang sama muncul di hero, marquee, kartu layanan, form
booking, dan ringkasan — satu sistem, bukan kumpulan section. Plus dinding
"Dibangun Dengan" yang menyebut sendiri 24 repo GitHub yang polanya dipakai
(+ 1 pola showcase + 1 penolakan beralasan = 26 kartu).

## Fakta (dari HTML, bukan karangan)

- Barbershop premium (demo) di Jl. Raya Darmo No. 88, Surabaya; buka setiap
  hari 10.00–21.00 WIB, booking terakhir 20.00.
- Layanan: Regular Cut Rp55.000 (45 mnt), Premium Cut + Cuci Rp85.000
  (60 mnt, Paling Laris), Beard Trim Rp35.000 (20 mnt),
  Full Package Rp120.000 (90 mnt).
- Barber: Andi (Fade & skin fade), Bimo (Classic cut & pompadour),
  Reza (Beard & full package).
- Booking 4 langkah (layanan, barber, tanggal & jam, nama) + ringkasan live
  + meter kelengkapan; handoff ke WhatsApp **nomor demo 0812-8888-1234**
  (footer menyatakan nomor demo). Bayar di tempat: tunai, QRIS, kartu debit.
- Testimoni 3 nama (Rizky Pratama, Dimas Saputra, Fajar Andriansyah) dan
  semua foto bersifat **ilustrasi** (footer) — bukan dokumentasi kerja
  nyata, bukan ulasan terverifikasi.
- 6 FAQ, 6 figure galeri, 4 langkah proses (scrollytelling sticky),
  marquee amber 43px (7 item unik × 2 loop), 62 elemen `.reveal`.
- Render Fase 5 (`workspace/ades-phase5/logs/render5.json`): 0px overflow
  di 1440 + 390; hero 761px/1081px; 26 kartu Dibangun Dengan terverifikasi
  dari DOM. Caveat: Google Fonts (Archivo) + GSAP CDN **gagal dimuat** di
  sandbox (`ERR_TUNNEL_CONNECTION_FAILED`) — fallback font dipakai;
  perilaku reveal saat scroll **tidak teruji** di run itu (hanya jumlah
  elemen yang terukur).

## Adaptasi kontrak (jujur dicatat, bukan disembunyikan)

1. **Kicker adalah label kontrak, bukan elemen sumber.** Arunika tidak
   punya elemen kicker (koreksi teardown v2.2 — tercatat di
   `section-head-h2-plus-sub`). `sections[].kicker` di sini label
   navigasi kontrak.
2. **FAQ dilipat ke galeri + jawaban dipangkas.** Sumber punya section FAQ
   sendiri (6 pertanyaan, jawaban panjang); compiler hanya me-render FAQ
   di dalam section gallery (pola Roda Pagi). Jawaban dipangkas ke versi
   faktual yang pendek supaya section galeri tetap ≤160 kata (152 kata
   hasil estimasi — mepet, jangan tambah kata tanpa cek ulang).
   Jawaban lengkap ada di HTML sumber. Caption galeri dipersingkat
   dengan alasan yang sama.
3. **Nama token ASLI dipertahankan (tema gelap).** Berbeda dengan Senja,
   token Arunika memakai nama asli situs (bg/surface/ink/amber/wa) karena
   compiler meng-hardcode halaman kertas-terang (`body` background
   `var(--paper)`, teks `var(--ink)`). Memetakan ulang ke nama compiler
   akan membalik tema dan memalsukan desain — lihat gap compiler #1.
   Token `ink-3` (#98917f) dipakai sumber untuk teks tersier tapi tidak
   dimasukkan supaya palet tetap ketat; penghilangannya dicatat di
   `palette.contrastNote`, bukan disembunyikan.
4. **H1 compiler vs H1 asli.** Compiler mewarnai SEMUA baris non-lead
   dengan actionColor; Arunika hanya mewarnai baris ke-3 ("Harga jelas.").
   Kontrak memakai lead = ink (baris 1) + action = amber (baris 2–3) —
   baris 2 ikut amber di scaffold, padahal di sumber polos. Dicatat
   sebagai gap compiler.
5. **Buka setiap hari tidak bisa dinyatakan compiler.** `hours.closedDayIndex`
   di content memakai `-1` (tidak ada hari yang cocok dengan `getDay()`),
   karena compiler tidak punya representasi "buka 7 hari". Efek samping:
   logika pill compiler tetap mengira Minggu tutup + jam hardcode 08.00
   (jam Roda Pagi) — dicatat sebagai gap compiler.
6. **Motion.** GSAP dimuat dari CDN jsdelivr di sumber (lihat
   `external.dependencies`); tidak ada file vendor di contoh ini
   (`motion.files: []`). `revealCount: 62` adalah hitungan DOM terukur.
   Tidak ada klaim durasi hero load-in (tidak terukur di sumber) —
   `heroLoadInMs: 0`.

## Yang TIDAK ikut ter-push (aset biner)

Foto hero + 6 foto galeri ter-embed sebagai base64 data URI di HTML sumber
— tidak ada file mandiri di `examples/arunika/assets/`, dan **tidak ada
pernyataan hak cipta / kredit fotografer di HTML** (berbeda dengan Senja).
`imagery[].localFile` menunjuk path kanonis (`assets/*.jpg`) yang **belum
ada di repo**; `rights` menyatakan "no rights statement in the HTML" apa
adanya. Jangan pernah klaim foto-foto ini berlisensi. Upload/ekstrak aset
adalah langkah user-side (via GitHub web); sampai saat itu,
`ades build --validate` dengan contractDir akan gagal di pemeriksaan
keberadaan file — itu diharapkan.

## Gap compiler yang dibuktikan contoh ini

1. **Tema gelap tidak bisa di-render.** CSS compiler meng-hardcode
   `var(--paper)` (terang) sebagai background body dan `var(--ink)` (gelap)
   sebagai teks, plus `var(--orange)`/`--steel`/`--slate`/`--white`.
   Kontrak tema gelap dengan nama token asli menghasilkan variabel
   tak-terdefinisi di scaffold. Ini gap terbesar Fase 5.
2. **Tidak ada renderer `card-grid` / `testimonials` / `cta-band` /
   `reference-grid` / `process` (sticky).** 6 dari 11 section Arunika jadi
   generic shell: Layanan (kartu), Kenapa (grid asimetris), Proses
   (scrollytelling sticky), Kata Pelanggan, CTA band, Dibangun Dengan.
3. **Form compiler bukan form Arunika.** Compiler hanya punya layanan +
   nama + tanggal + harga live; Arunika punya barber + slot jam + ringkasan
   live + meter + handoff WhatsApp. Plus script booking compiler
   meng-hardcode aturan drop-off + cutoff 10.00 + jam 08.00 (Roda Pagi).
4. **Section id hardcode.** `sectionId()` memetakan nama berisi "galeri"
   ke `bengkel` (asumsi Roda Pagi); nav `#galeri` / `#testimoni` sumber
   tidak cocok dengan id scaffold. Dicatat, bukan diperbaiki diam-diam.
5. **Reveal budget.** Compiler hanya punya ~15 slot `.reveal`; sumber
   punya 62. Scaffold akan memperingatkan "reveal budget not used up".
6. **Motion files kosong.** Lihat poin 6 di atas.

## Status validasi

- Struktural (replika independen `validate5.py` dari
  `src/compiler/validate-contract.mjs`, tanpa eksekusi kode repo):
  **165/165 PASS**; estimasi kata/section semua ≤160 (galeri 152).
- Validator repo (`qa-creative-contract-v2.7`, target 394/394),
  `qa-site`, `qa-commercial`, dan regenerasi `ades build` **BELUM
  dijalankan di sesi ini** — eksekusi kode repo tertahan flag
  execution-risk; harus dijalankan parent/user setelah konfirmasi.
  Jangan klaim 394/394 sebelum run itu ada.
- Stranger test: belum dijalankan (tidak ada akses orang eksternal).
