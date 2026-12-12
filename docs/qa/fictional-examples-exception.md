# Pengecualian Tertulis: Contoh Fiktif Berlabel

**Diputuskan user: 12 Desember 2026 ~16:45 (keputusan atas Fase 15).**
**Berlaku untuk: seluruh repo ADES-Muse (compiler, QA, contoh, dokumentasi).**
**Diwiring: Fase 15 Bagian C (D1/D2).**

## Aturan

1. **Contoh fiktif ber-label DIIZINKAN.** Testimoni, studi kasus, angka hasil,
   dan contoh portofolio yang dibuat-buat (bukan klien/hasil nyata) boleh
   tampil di output ADES **asal ber-label persis**:
   > **"Contoh — ilustrasi, bukan klien nyata"**
2. **Bukti karangan tanpa label tetap FAIL.** Klaim apa pun yang dibaca
   sebagai bukti nyata (testimoni bernama, angka hasil, nama klien,
   portofolio) tanpa label di atas adalah karangan — QA gagal.
3. **Larangan absolut TIDAK diadopsi mentah-mentah.** Dua sumber melarang
   bukti karangan tanpa kecuali:
   - hallmark Floor 8 ("No invented proof"), dan
   - taste-skill ("No invented proof").
   Keduanya **tidak berlaku apa adanya** di ADES. Pengecualian ini yang
   berlaku: fiktif ber-label diizinkan, fiktif tanpa label gagal.
   Alasannya tercatat di keputusan user 12 Des ~16:45: ADES butuh mengisi
   lubang isi (testimoni bernama + hasil terukur, studi kasus klien
   berangka, contoh portofolio tambahan, proof di samping CTA harga)
   sebelum punya klien nyata — dan label adalah pembedanya.

## Yang diwiring (bukan sekadar dokumen)

- **QA (W2, D3):** `scanInventedProof` di `scripts/qa-review-shared.mjs`
  sudah mengimplementasikan pengecualian ini: contoh ber-label lolos,
  bukti tanpa label gagal. Dokumen ini merujuk implementasi itu, bukan
  menentangnya.
- **Contoh live (Pilot 1 v8):** 3 testimoni + 3 studi kasus fiktif di
  `examples/ades-landing-page/` memakai label ini. Label harus tetap
  ada di output compiler — bila compiler kelak mengubah format label,
  QA harus diperbarui bersamaan.

## Yang tetap dilarang

- Label yang disamarkan (ukuran kecil tak terbaca, warna nyaris
  transparan, label hanya di footnote yang tidak terlihat) = tanpa label.
- Angka/hasil yang diklaim sebagai hasil nyata ADES (mis. "menaikkan
  konversi 40%") tanpa label dan tanpa sumber = FAIL, bukan "contoh".
- Mengubah label menjadi kata lain ("ilustrasi saja", "demo") tanpa
  persetujuan user = bukan label yang disetujui; QA memperlakukan
  sebagai tanpa label.

## Perubahan aturan ini

Hanya user yang bisa mengubahnya. Bila suatu saat ADES punya klien nyata
dan contoh fiktif tidak lagi dibutuhkan, keputusan pencabutan dicatat di
sini dengan tanggal dan diganti implementasi QA-nya dalam satu patch yang
sama — jangan cabut dokumen tanpa cabut kode, dan sebaliknya.
