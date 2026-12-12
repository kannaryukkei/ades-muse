# Brand Stance ADES — Bukti dulu, janji belakangan

**Diputuskan: user, 12 Desember 2026 (Fase 17).**
**Berlaku untuk: seluruh repo ADES-Muse (compiler, QA, contoh, dokumentasi).**
**Sumber sikap: H1 Pilot 1 sejak v8 — "Jangan percaya kami. / Percaya angkanya."**

## Sikap (satu kalimat)

**Bukti dulu, janji belakangan.** Blak-blakan, padat angka, tanpa dekorasi.

ADES bukan agensi yang menjual janji. ADES adalah sistem yang mengubah brief
menjadi halaman yang live dan lolos QA — dan satu-satunya cara halaman ini
boleh meyakinkan pengunjung adalah dengan menunjukkan bukti yang bisa dibuka
dan dicek: situs yang live, angka yang ber-sumber, harga yang tetap.

## Keputusan yang diturunkan dari sikap

### 1. Urutan bukti-dulu
Hero → Bukti Angka → 3 Situs (showcase) → Kenapa → Cara Kerja → … — angka
dulu, lalu situs live, baru alasan dan harga. Tidak ada klaim sebelum bukti.

### 2. Bukti hidup: 3 situs, Senja paling ditekankan
Halaman menunjukkan 3 situs yang dibangun dengan ADES dan bisa dibuka
langsung oleh pengunjung — **Pangkas Senja paling ditekankan** (featured:
pertama, paling besar), lalu Arunika, lalu Roda Pagi. Penekanan itu bentuk,
bukan kata: Senja satu baris penuh, dua lainnya setengah lebar.

### 3. Tanpa gambar bila tidak ada gambar
Foto Pangkas Senja (8 file) dan Arunika (7 file) **tidak ada di repo** —
tangkapan layar atau foto pengganti adalah karangan. Showcase menampilkan
kartu teks + tautan live ke situsnya. Yang ditampilkan adalah yang ada;
yang tidak ada dicatat sebagai kekurangan di laporan, bukan ditutup-tutupi.

### 4. Angka tabular
Angka bukti memakai `font-variant-numeric: tabular-nums` (ledger, proof
strip, showcase) — angka yang bisa dicek tidak boleh goyang saat dibaca.

### 5. Voice: klaim tanpa bukti tidak naik
Klaim tanpa angka atau tautan yang bisa dicek tidak naik ke halaman. Kata
sifat tanpa bukti dipotong saat memangkas kata. H1 tetap statement dua
baris — mood line, bukan janji.

### 6. Palet: tidak berubah
Ink dominan, oranye `#F4600C` satu-satunya sinyal (maks 6 elemen). Identitas
v8 dipertahankan — yang berubah adalah susunan dan bukti, bukan warna.

### 7. Kejujuran ditulis di halaman
Batasan tetap tertulis: belum ada klien berbayar; testimoni + studi kasus
adalah contoh fiktif ber-label "Contoh" (pengecualian tertulis
`docs/qa/fictional-examples-exception.md`); Roda Pagi contoh internal,
bukan klien berbayar.

## Yang tidak dilakukan

- Janji hasil, garansi uang kembali (tidak ada), atau tier business (belum dijual).
- Testimoni atau angka hasil karangan tanpa label.
- Mockup atau tangkapan layar yang pura-pura jadi produk.
- Foto stok sebagai bukti.

## Deviasi tercatat

- **Phase shift alternasi:** menambah satu section (showcase, posisi 3)
  menggeser field gelap/terang semua section sesudahnya — kenapa, cara,
  testimoni, studi kasus, layanan, contoh nyata, FAQ, jam bertukar field.
  Dicatat Fase 17; diverifikasi visual lewat screenshot 1440 + 390.
- **Foto Senja/Arunika hilang:** 8 + 7 file foto tidak ada di repo — situs
  Senja/Arunika tetap live dan bisa dibuka, tapi gambar di dalamnya rusak
  (broken image). Showcase tidak menyembunyikan ini: ia menautkan ke situs
  live apa adanya.
