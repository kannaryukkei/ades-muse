# Protokol Stranger Test (Fase 3C, 11 Des 2026)

> **STATUS: BELUM DIEKSEKUSI.** Dokumen ini adalah protokol yang siap
> dijalankan, bukan laporan hasil. Belum ada stranger sungguhan yang
> menjalankan tes ini. Tidak ada hasil, skor, atau kutipan di dokumen ini
> yang boleh dianggap sudah terjadi — template pencatatan
> (`STRANGER_TEST_RECORD.md`) sengaja kosong. Alasan dan syarat eksekusi
> ada di §8.

Protokol ini mengoperasionalkan check 1 (5-second test) dan check 2
(task test) dari `docs/sellable-bar.md`. Check 3 (trust), 4 (specificity),
dan 5 (owner verdict) adalah gate terpisah dan **tidak** dicakup tes ini.

Build pertama yang diuji dengan protokol ini: **Roda Pagi**
(`examples/roda-pagi/`). Protokol ditulis generik — bagian yang bergantung
pada build ditandai `[ISI PER BUILD]` dan sudah diisi untuk Roda Pagi.

## 1. Tujuan

Membuktikan bahwa orang yang **belum pernah melihat situs ini** bisa,
tanpa bantuan:

- (a) dalam 5 detik memahami **apa yang dijual** bisnis ini, dan
- (b) dalam 5 detik memahami **apa yang harus dilakukan selanjutnya**,
- lalu menyelesaikan tugas utama pengunjung **tanpa tersangkut
  kontradiksi**.

Tes ini mengukur apakah situsnya menjual — bukan apakah kodenya bersih.
Situs yang lolos semua gate teknis tapi gagal di sini **tidak releasable**.

## 2. Siapa "stranger" yang memenuhi syarat

Seorang peserta sah bila **semua** poin ini benar:

1. Belum pernah melihat situs/build ini dalam bentuk apa pun (render,
   screenshot, demo, cerita tentang isinya).
2. Bukan owner bisnis, bukan pembangun situs, bukan kontributor ADES, dan
   bukan orang yang pernah memberi verdict atas build ini.
3. Bisa membaca Bahasa Indonesia (situs Roda Pagi berbahasa Indonesia).
4. Bersedia mencoba di HP — perangkat utama pengunjung situs ini.
   (Varian desktop boleh dijalankan sebagai putaran kedua, dengan 5
   stranger yang sama sekali berbeda; jangan mencampur HP dan desktop
   dalam satu sampel 5 orang.)
5. Bukan orang yang direkrut dengan iming-iming "tolong bilang bagus" —
   tidak ada arahan hasil sebelum tes.

**Jumlah: 5 orang.** Bukan 3 (sampel terlalu kecil untuk ambang 4/5) dan
bukan 10 (biaya rekrutmen tanpa nilai tambah untuk gate ini).

**Rekrutmen yang sah:** kenalan yang belum terlibat, rekan kerja dari tim
lain, anggota komunitas — siapa pun yang memenuhi §2. **Tidak sah:**
keluarga/teman dekat yang sudah mendengar tentang proyek ini, sesama
pembangun, atau orang yang sudah menonton demo. Bila peserta dibayar,
catat jumlahnya di record (pembayaran tidak boleh dikaitkan dengan hasil).

**Aturan re-test:** bila build gagal dan diperbaiki, uji ulang dengan
**5 stranger BARU**. Jangan pernah menguji ulang orang yang sama pada
build yang sama — mereka bukan stranger lagi.

## 3. Persiapan (operator, sebelum hari-H)

1. **Tentukan URL yang diuji dan tulis di record.** URL harus render
   yang sama dengan yang akan dirilis (build hasil `ades build` atau
   `index.html` emas), disajikan lewat HTTP(S). Jangan memakai `file://`.
   - *Catatan 11 Des 2026: URL Pages
     `https://kannaryukkei.github.io/ades-muse/examples/roda-pagi/`
     dicek dan mengembalikan 404 — belum ada URL live yang terverifikasi
     untuk Roda Pagi. Operator harus menyediakan URL (deploy / serve
     lokal via LAN) dan mencatatnya persis di record sebelum tes dimulai.
     Tes yang URL-nya tidak tercatat = tidak sah.*
2. Siapkan 1 HP (atau minta peserta memakai HP-nya sendiri — catat
   pilihannya), stopwatch/timer, dan salinan `STRANGER_TEST_RECORD.md`.
3. Isi bagian `[ISI PER BUILD]` di record: URL, tanggal, nama build,
   jawaban yang diharapkan (§5–§6).
4. Jangan membuka situs di depan peserta sebelum tes. Jangan menjelaskan
   bisnisnya, harganya, atau cara booking. Satu-satunya konteks yang boleh
   diberikan adalah skrip di §5–§6.

## 4. Alur satu sesi (± 10–12 menit per orang)

| Langkah | Durasi | Isi |
|---|---|---|
| Persetujuan | ± 1 mnt | Baca skrip persetujuan (§7). Peserta boleh berhenti kapan saja. |
| 5-second test | ± 2 mnt | Tunjukkan render 5 detik, sembunyikan, tanyakan 2 pertanyaan (§5). |
| Task test | ± 5–8 mnt | Beri 3 tugas inti (§6), satu per satu, tanpa bantuan. |
| Penutup | ± 1 mnt | Satu pertanyaan terbuka (§6, akhir). Ucapkan terima kasih. |

Operator **diam** selama peserta bekerja. Tidak ada petunjuk, tidak ada
"maksudnya…", tidak ada koreksi. Yang dicatat: apa yang peserta lakukan,
di mana mereka mengetuk/menggulir, berapa lama, dan kata-kata mereka
sendiri (verbatim). Bila peserta bertanya "apakah ini benar?", jawab:
*"Coba saja seperti kalau kamu benar-benar mau pakai situs ini."*

## 5. Skrip 5-second test (verbatim)

> *"Saya mau menunjukkan sebuah website selama 5 detik, lalu saya
> sembunyikan. Setelah itu saya tanya dua hal. Siap?"*

Tampilkan render (hero, posisi atas). Hitung **tepat 5 detik**. Sembunyikan
layar (kunci HP / tutup tab). Lalu tanyakan, persis seperti ini:

> **Q1:** *"Website tadi menjual atau menawarkan apa?"*
> **Q2:** *"Kalau kamu pengunjung website itu, apa yang harus kamu lakukan
> selanjutnya?"*

**Mencatat:** tulis jawaban peserta **kata-per-kata**, jangan parafrase.
Boleh ada satu pertanyaan klarifikasi netral (*"Maksudnya gimana?"*)
bila jawabannya tidak jelas — catat klarifikasinya juga.

**Penilaian untuk Roda Pagi** (isi per build dari brief):

| Pertanyaan | Diterima (lolos) | Tidak diterima (gagal) |
|---|---|---|
| Q1 — apa yang dijual | Menyebut bengkel/usaha sepeda: *"bengkel sepeda"*, *"servis sepeda"*, *"perbaikan sepeda"* | Hanya *"sepeda"* tanpa konteks jasa, atau jawaban tentang hal lain |
| Q2 — apa selanjutnya | Menyebut tindakan: *"booking/pesan servis"*, *"lihat layanan dan harga"*, *"isi form"* | Hanya mengulang Q1 (*"ya bengkel sepeda"*), *"nggak tahu"*, atau tindakan yang tidak ada di situs |

**Kriteria lolos 5-second test:** minimal **4 dari 5** peserta menjawab
**kedua** pertanyaan dengan benar. Bila **2 orang atau lebih** hanya bisa
menjawab Q1 (tidak bisa Q2), hero **GAGAL** — persis seperti yang
ditulis di sellable-bar: *"If they can only answer (a), the hero has
failed."*

## 6. Daftar tugas task test (Roda Pagi)

Tugas diambil dari `visitorJob` di brief: *"See services and prices,
check hours and location, and book a service."* Berikan satu per satu,
dalam urutan ini, dengan kata-kata persis di bawah. Jangan menjelaskan
istilah (mis. jangan menjelaskan apa itu "tune-up").

> **T1 — harga.** *"Kamu mau tahu berapa harga tune-up dasar di bengkel
> ini. Cari tahu dari website-nya."*
> Jawaban yang diharapkan: **Rp150.000**.
>
> **T2 — jam.** *"Apakah bengkel ini buka hari Minggu? Cari tahu dari
> website-nya."*
> Jawaban yang diharapkan: **Tutup / tidak buka hari Minggu**.
>
> **T3 — booking hari ini.** *"Kamu mau booking servis supaya sepedamu
> dikerjakan hari ini juga. Apa yang harus kamu lakukan, dan sampai jam
> berapa?"*
> Jawaban yang diharapkan: **isi form booking sebelum jam 10.00** (dan
> antar/drop-off sepeda ke toko).
>
> **T4 — alamat (opsional, pencatat konteks).** *"Di mana alamat bengkel
> ini?"*
> Jawaban yang diharapkan: **Jl. Cihampelas No. 88, Bandung**.

**Aturan penilaian per tugas:**

- **Berhasil** — peserta menemukan jawaban yang diharapkan tanpa bantuan,
  dari situs itu sendiri (boleh dari bagian mana pun: hero, daftar
  layanan, FAQ, jam & lokasi).
- **Gagal** — peserta menyerah, menjawab salah, atau **tersangkut >
  2 menit** pada satu tugas (operator menghentikan tugas itu dengan
  kalimat: *"Tidak apa-apa, kita lanjut ke tugas berikutnya."* — dan
  mencatatnya sebagai gagal).
- **Kontradiksi** — peserta menemukan dua bagian situs yang saling
  bertentangan (mis. hero bilang satu hal, form bilang hal lain), atau
  jawaban yang mereka temukan bertentangan dengan jawaban yang diharapkan
  karena situsnya sendiri tidak konsisten. **Satu kontradiksi yang
  ditemukan siapa pun = task test GAGAL**, berapa pun skornya. Catat
  kedua pernyataan yang bertentangan itu verbatim.

**Kriteria lolos task test:** minimal **4 dari 5** peserta menyelesaikan
**ketiga** tugas inti (T1–T3) tanpa bantuan, **dan** tidak ada kontradiksi
yang ditemukan siapa pun. T4 dicatat sebagai konteks, tidak memengaruhi
lolos/gagal.

**Penutup (setelah T1–T4), tanyakan verbatim:**

> *"Satu hal terakhir: kalau kamu benar-benar butuh servis sepeda, apakah
> kamu percaya sama website ini? Kenapa?"*

Tulis jawabannya verbatim. Jawaban ini **bukan** skor — ini bahan
diagnosis untuk check trust/specificity, dan tidak mengubah lolos/gagal
task test.

## 7. Skrip persetujuan (baca sebelum tes)

> *"Ini tes untuk websitenya, bukan tes untuk kamu. Tidak ada jawaban
> salah — kalau ada yang membingungkan, itu salah websitenya. Saya akan
> mencatat apa yang kamu lakukan dan katakan, tapi tanpa nama kamu —
> kamu tercatat sebagai S1/S2 dan seterusnya. Kamu boleh berhenti kapan
> saja. Boleh mulai?"*

Jangan mencatat nama, nomor HP, atau data pribadi apa pun. Peserta hanya
dikenali sebagai **S1–S5** di record.

## 8. Status eksekusi — BELUM DIEKSEKUSI

**Yang sudah ada:** protokol ini + template record kosong.

**Yang belum ada:** 5 stranger, URL live yang terverifikasi, satu sesi pun
yang dijalankan, satu hasil pun yang dicatat.

**Mengapa belum dieksekusi dari sini:** tidak ada panel/penyedia user-test
yang terhubung ke lingkungan ini (tidak ada konektor atau layanan
pengujian stranger yang tersedia untuk dijalankan dari VM ini), dan
stranger test mensyaratkan manusia sungguhan yang belum pernah melihat
build — sesuatu yang tidak bisa disimulasikan oleh agen, screenshot, atau
tes otomatis. Mengarang hasil tes akan melanggar prinsip yang sama
dengan mengarang attestasi: **jangan mencatat fakta yang tidak ada.**

**Yang dibutuhkan untuk mengeksekusi:**

1. URL render Roda Pagi yang live dan tercatat (lihat §3 butir 1 — saat
   ini belum ada yang terverifikasi).
2. 5 stranger yang memenuhi §2 (rekrutmen oleh operator — agen tidak
   bisa merekrut manusia).
3. Satu operator yang menjalankan sesi (± 60–75 menit total untuk 5 orang)
   mengikuti skrip §5–§7 kata-per-kata dan mengisi
   `STRANGER_TEST_RECORD.md`.
4. Bila gagal: daftar perbaikan dari catatan verbatim → perbaiki → uji
   ulang dengan 5 stranger baru (§2).

## 9. Setelah eksekusi — apa yang terjadi dengan hasilnya

- **Lolos (kedua sub-tes lolos):** catat tanggal, URL, dan 5 record di
  `STRANGER_TEST_RECORD.md`. Gate stranger test terpenuhi untuk build
  itu. Check 5 (owner verdict ≥ 7) tetap harus dipenuhi secara terpisah
  sebelum rilis.
- **Gagal:** build **tidak releasable** pada gate ini. Tulis daftar
  perbaikan dari temuan verbatim (bukan dari tebakan), perbaiki, lalu
  uji ulang dengan 5 stranger baru. Jangan mengubah ambang (4/5) atau
  mengecualikan peserta supaya lolos — itu melonggarkan gate demi lolos.
- Hasil dicatat apa adanya, termasuk kegagalan. Record yang sudah diisi
  tidak boleh diedit ulang untuk mempercantik hasil.
