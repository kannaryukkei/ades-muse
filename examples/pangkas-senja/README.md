# Pangkas Senja — ADES v2.7 example

**RECONSTRUCTED FROM FINAL HTML — no original brief.**

## Asal-usul

Contoh ini direkonstruksi pada 11 Des 2026 (Fase 5) dari file final
`Pangkas_Senja_Hero_v41.html` (single-file HTML, 2.271.415 byte,
SHA-256 `c7663dd379174198eedc8ae1f58f1c5998919535caf6e9d995db989fac38a7cb`).
Kedua website ini dibuat **tanpa brief asli** — user menyuruh hasilkan website
dengan ADES sebagus mungkin, jadi setelah puluhan iterasi. Jadi **tidak ada
brief asli**; `brief.json` di sini adalah rekonstruksi, dan setiap fakta di
dalamnya berasal dari HTML final. Jangan pernah klaim brief asli ada.

Kekuatan khas situs ini: **hero section**. Foto full-bleed yang digelapkan
total sebagai tanah, kata SENJA raksasa (~90vw) sebagai monumen di atasnya,
pin + scale saat scroll, dan lapisan anotasi ahli (eye-toggle) di atas foto.

## Fakta (dari HTML, bukan karangan)

- Barbershop demo (fiktif) di Jl. Prawirotaman No. 14, Yogyakarta; sejak 2019;
  4 kursi, 3 barber bernama: Bimo (Potong klasik), Arka (Fade modern),
  Dimas (Cukur jenggot).
- Layanan: Potong Reguler Rp45.000, Potong + Cuci Rp65.000,
  Cukur Jenggot Rp30.000, Potong Anak Rp35.000, Paket Senja Rp95.000.
- Jam: Selasa–Minggu 09.00–20.00, Senin tutup; slot terakhir 19.00;
  booking hari yang sama hanya sebelum 10.00.
- Form demo 5 langkah (layanan, barber, tanggal, jam, nama) + ringkasan live;
  **tidak ada nomor WhatsApp** — situs menyatakan itu sendiri.
- Foto hero + 4 foto galeri berlisensi (Wikimedia Commons, CC BY-SA 4.0 /
  CC BY 2.0), foto barber via Pexels — semuanya ilustrasi, bukan foto
  Pangkas Senja. Pemetaan figure galeri ke foto (clipper/cukur/peralatan/
  kursi) disimpulkan dari urutan kredit di footer — bukan pernyataan
  eksplisit HTML — dan dicatat begitu di `imagery[].loadEvidence`.
- Render Fase 5 (`workspace/ades-phase5/logs/render5.json`): 0px overflow
  di 1440 + 390; hero 900px/844px; wordmark 374,4px @1440 dan 101,4px @390;
  pin-scale di-drive: skala 1,0 → 0,5657 (scrollY 400) → 0,3 (scrollY 800)
  di 1440; di 390 tidak ada pin-scale (transform none).

## Adaptasi kontrak (jujur dicatat, bukan disembunyikan)

1. **Kicker adalah label kontrak, bukan elemen sumber.** Senja v28
   menghapus kicker seragam (H2 raksasa tanpa kicker di #layanan).
   `sections[].kicker` di sini adalah label navigasi kontrak.
2. **FAQ dilipat ke galeri.** Sumber punya section FAQ sendiri (3
   pertanyaan); compiler hanya me-render FAQ di dalam section gallery
   (pola Roda Pagi). FAQ ke-4 ("Jam berapa slot terakhir?") **dirakit dari
   fakta booking di sumber** (slot terakhir 19.00, tutup 20.00, Senin
   tutup) — bukan entri FAQ asli — dan jawaban FAQ dipangkas ke versi
   faktual yang pendek supaya section galeri tetap ≤160 kata.
   Jawaban lengkap ada di HTML sumber.
3. **Caption galeri dipersingkat** dengan alasan yang sama (≤160 kata).
4. **Nama token disesuaikan ke compiler, tanpa mengubah warna.**
   Compiler meng-hardcode nama token (`--paper`, `--ink`, `--orange`,
   `--steel`, `--slate`, `--white`) di CSS-nya. Nama token kontrak memakai
   nama itu; nama asli situs (espresso/cream/ember/warmSlate) tercatat di
   `role` tiap token. Tidak ada token `slate`: sumber tidak punya field
   gelap kedua berbentuk hex (sekunder gelapnya adalah rgba) — lihat
   gap compiler di bawah.
5. **H1 kontrak vs wordmark.** H1 asli adalah `<h1 class="visually-hidden">`
   (identitas + lokasi); elemen visual yang lantang adalah wordmark SENJA
   (bukan h1, `aria-hidden`). `hero.focalPoint` tetap menamai `h1` karena
   gate v2.7 mewajibkannya — penyimpangan ini dicatat di sini.
6. **Motion.** GSAP + ScrollTrigger + Lenis di-embed sebagai data-URI
   script di build single-file; tidak ada file vendor di contoh ini
   (`motion.files: []`). Lenis OFF di touch + reduced motion — bukti:
   guard `if (!isTouch && window.Lenis)` + komentar "OFF on touch +
   reduced motion (contract policy)" + aturan CSS `prefers-reduced-motion`
   di sumber.

## Yang TIDAK ikut ter-push (aset biner)

Foto hero + 4 foto galeri + 3 foto barber + font Fraunces/Inter semuanya
ter-embed sebagai base64 data URI di HTML sumber — tidak ada file mandiri
di `examples/pangkas-senja/assets/`. `imagery[].localFile` menunjuk path
kanonis (`assets/*.jpg`) yang **belum ada di repo**; `loadEvidence`
menyatakannya apa adanya. Upload/ekstrak aset adalah langkah user-side
(via GitHub web); sampai saat itu, `ades build --validate` dengan
contractDir akan gagal di pemeriksaan keberadaan file — itu diharapkan,
bukan bug yang harus ditutup dengan attestasi palsu.

## Gap compiler yang dibuktikan contoh ini

1. **Tidak ada renderer steps tanpa foto.** `renderSteps` selalu me-render
   `<img>` dari imagery role `offer`; Proses Senja (4 langkah bernomor,
   tanpa foto) tidak bisa di-render — section memakai layoutPattern
   `process` (generic shell + TODO).
2. **Tidak ada renderer `card-grid` / `cta-band`.** Section Barber
   (carousel) dan "Potong hari ini?" (CTA band) jadi generic shell.
3. **Tidak ada renderer barber-picker / slot jam / ringkasan live di form.**
   Form compiler hanya punya layanan + nama + tanggal; form Senja punya
   5 langkah + barber + slot jam + ringkasan + progress.
4. **Token `slate` hardcode tanpa fallback.** CSS compiler memakai
   `var(--slate)` (figcaption steps, border, footer) — tanpa token itu
   properti hilang begitu saja.
5. **Motion files kosong.** Lihat poin 6 di atas.

## Status validasi

- Struktural (replika independen `validate5.py` dari
  `src/compiler/validate-contract.mjs`, tanpa eksekusi kode repo):
  **145/145 PASS**; estimasi kata/section semua ≤160.
- Validator repo (`qa-creative-contract-v2.7`, target 394/394),
  `qa-site`, `qa-commercial`, dan regenerasi `ades build` **BELUM
  dijalankan di sesi ini** — eksekusi kode repo tertahan flag
  execution-risk; harus dijalankan parent/user setelah konfirmasi.
  Jangan klaim 394/394 sebelum run itu ada.
- Stranger test: belum dijalankan (tidak ada akses orang eksternal).
