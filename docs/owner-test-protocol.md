# Protokol Owner-Test (OWNER — bukan stranger test) — Roda Pagi

> **STATUS: BELUM DIEKSEKUSI. PROTOKOL OWNER-TEST — BUKAN STRANGER TEST.**
>
> Peserta tes ini adalah **OWNER** (pemilik/operator ADES yang sudah
> membangun dan menilai build ini), **bukan stranger**. Owner sudah
> pernah melihat build ini, sudah memberi verdict atas build ini, dan
> karena itu **tidak memenuhi syarat §2 protokol stranger test**
> (`docs/stranger-test-protocol.md`).
>
> **Hasil owner-test TIDAK BOLEH dikutip sebagai bukti stranger test.**
> Tidak boleh ditulis, dikatakan, atau diisyaratkan bahwa "stranger test
> lolos", "4/5 stranger", atau klaim setara lainnya berdasarkan tes ini.
> Hasil owner-test adalah **sinyal internal saja** — alat bantu owner
> untuk merasakan sendiri apakah halaman Roda Pagi bisa dipakai, sebelum
> stranger test sungguhan dijalankan. Satu-satunya bukti stranger test
> yang sah adalah `docs/stranger-test-record.md` yang diisi dari 5 sesi
> stranger sungguhan mengikuti `docs/stranger-test-protocol.md`.
>
> Protokol ini adalah **adaptasi** dari protokol stranger test Fase 3C
> (skrip 5-second test + 4 task test Roda Pagi yang sama, jawaban yang
> diharapkan yang sama). Protokol stranger test **tidak digantikan** oleh
> dokumen ini dan tetap berlaku apa adanya.

## 1. Tujuan (owner-test)

Owner menguji sendiri, di HP, apakah Roda Pagi:

- (a) dalam 5 detik menjelaskan **apa yang dijual**, dan
- (b) dalam 5 detik menjelaskan **apa yang harus dilakukan selanjutnya**,
- lalu apakah tugas utama pengunjung bisa diselesaikan **tanpa tersangkut
  kontradiksi**.

Karena owner sudah tahu jawabannya, tes ini **tidak mengukur** apakah orang
asing memahami situs. Yang diukur hanyalah: apakah alurnya terasa mulus di
tangan owner, apakah ada friksi/kontradiksi yang terlihat, dan apakah ada
yang perlu diperbaiki sebelum merekrut 5 stranger. Temuan owner di sini
adalah daftar perbaikan, bukan skor kelolosan.

## 2. Siapa peserta (owner-test) — OWNER, bukan stranger

- Peserta: **OWNER** — satu orang, yaitu pemilik/operator ADES.
- Label peserta di record: **O1** (owner), bukan S1–S5.
- Peserta **tidak** memenuhi syarat stranger: sudah melihat build,
  sudah memberi verdict, sudah tahu harga/jam/alamat Roda Pagi.
- **Jumlah: 1 orang (owner).** Bukan 5. Jangan menambah "stranger"
  ke dalam tes ini — stranger hanya diuji lewat protokol stranger test.
- Bila owner sudah pernah menjalankan owner-test atas build yang sama,
  ulangi hanya setelah build berubah, dan catat itu sebagai putaran baru
  di record (bukan sebagai peserta baru).

## 3. Persiapan (owner, sebelum tes)

1. **Tentukan URL yang diuji dan tulis di record.** URL harus render yang
   sama dengan yang akan dirilis (build hasil `ades build` atau
   `index.html` emas), disajikan lewat HTTP(S). Jangan memakai `file://`.
   - *Catatan 11 Des 2026 (dari protokol stranger test §3): URL Pages
     `https://kannaryukkei.github.io/ades-muse/examples/roda-pagi/`
     dicek dan mengembalikan **404** — belum ada URL live yang
     terverifikasi untuk Roda Pagi. Owner harus menyediakan URL (deploy /
     serve lokal via LAN) dan mencatatnya persis di record sebelum tes
     dimulai. Tes yang URL-nya tidak tercatat = tidak sah, bahkan sebagai
     owner-test.*
2. Siapkan 1 HP (perangkat utama pengunjung), stopwatch/timer, dan salinan
   `docs/owner-test-record.md`.
3. Jangan membuka situs di HP itu sebelum tes dimulai. Tutup tab/sesi
   sebelumnya supaya yang diuji adalah kesan pertama atas render itu,
   sejauh itu masih mungkin bagi seseorang yang sudah mengenal buildnya.
4. Catat dengan jujur: owner **tahu** jawaban yang diharapkan (§5–§6).
   Karena itu, nilai "berhasil/gagal" di sini **bukan** bukti bahwa
   pengunjung asing akan berhasil — catat juga di mana owner merasa
   "saya berhasil karena saya sudah tahu", bila itu terjadi.

## 4. Alur satu sesi owner-test (± 10–12 menit)

| Langkah | Durasi | Isi |
|---|---|---|
| 5-second test | ± 2 mnt | Tunjukkan render 5 detik, sembunyikan, jawab 2 pertanyaan (§5). |
| Task test | ± 5–8 mnt | Kerjakan 4 tugas (§6), satu per satu, tanpa bantuan. |
| Penutup | ± 1 mnt | Satu pertanyaan terbuka (§6, akhir). |

Tidak ada skrip persetujuan — tidak ada peserta luar yang perlu
persetujuan. Owner mencatat sendiri apa yang dilakukan, di mana mengetuk/
menggulir, berapa lama, dan kata-katanya sendiri (verbatim). Bila owner
tersangkut > 2 menit pada satu tugas, hentikan tugas itu dan catat
sebagai gagal (aturan yang sama dengan stranger test).

## 5. Skrip 5-second test (owner-test — adaptasi verbatim dari stranger test)

> *"Saya mau menunjukkan sebuah website selama 5 detik, lalu saya
> sembunyikan. Setelah itu saya tanya dua hal. Siap?"*

Tampilkan render (hero, posisi atas). Hitung **tepat 5 detik**. Sembunyikan
layar (kunci HP / tutup tab). Lalu tanyakan pada diri sendiri, persis
seperti ini:

> **Q1:** *"Website tadi menjual atau menawarkan apa?"*
> **Q2:** *"Kalau kamu pengunjung website itu, apa yang harus kamu lakukan
> selanjutnya?"*

**Mencatat:** tulis jawaban **kata-per-kata**, jangan parafrase.

**Penilaian untuk Roda Pagi** (sama dengan stranger test §5, dari brief):

| Pertanyaan | Diterima (lolos) | Tidak diterima (gagal) |
|---|---|---|
| Q1 — apa yang dijual | Menyebut bengkel/usaha sepeda: *"bengkel sepeda"*, *"servis sepeda"*, *"perbaikan sepeda"* | Hanya *"sepeda"* tanpa konteks jasa, atau jawaban tentang hal lain |
| Q2 — apa selanjutnya | Menyebut tindakan: *"booking/pesan servis"*, *"lihat layanan dan harga"*, *"isi form"* | Hanya mengulang Q1 (*"ya bengkel sepeda"*), *"nggak tahu"*, atau tindakan yang tidak ada di situs |

**Kriteria "lolos" untuk owner-test — SINYAL INTERNAL SAJA, BUKAN KLAIM
STRANGER TEST:** owner menjawab kedua pertanyaan dengan benar. Bila owner
hanya bisa menjawab Q1 (tidak bisa Q2), hero **gagal** sebagai sinyal
internal — sama seperti aturan stranger test (*"If they can only answer
(a), the hero has failed."*). Hasil ini **tidak** membuktikan apa pun
tentang stranger, dan **tidak boleh** dilaporkan sebagai hasil stranger
test.

## 6. Daftar tugas task test (owner-test — Roda Pagi)

Tugas diambil dari `visitorJob` di brief: *"See services and prices,
check hours and location, and book a service."* Kerjakan satu per satu,
dalam urutan ini, dengan kata-kata persis di bawah.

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
> **T4 — alamat.** *"Di mana alamat bengkel ini?"*
> Jawaban yang diharapkan: **Jl. Cihampelas No. 88, Bandung**.

**Aturan penilaian per tugas (sama dengan stranger test §6):**

- **Berhasil** — menemukan jawaban yang diharapkan tanpa bantuan, dari
  situs itu sendiri (boleh dari bagian mana pun: hero, daftar layanan,
  FAQ, jam & lokasi).
- **Gagal** — menyerah, menjawab salah, atau **tersangkut > 2 menit**
  pada satu tugas.
- **Kontradiksi** — menemukan dua bagian situs yang saling bertentangan
  (mis. hero bilang satu hal, form bilang hal lain), atau jawaban yang
  ditemukan bertentangan dengan jawaban yang diharapkan karena situsnya
  sendiri tidak konsisten. **Satu kontradiksi = task test GAGAL sebagai
  sinyal internal**, berapa pun skornya. Catat kedua pernyataan yang
  bertentangan itu verbatim.

**Kriteria "lolos" untuk owner-test — SINYAL INTERNAL SAJA, BUKAN KLAIM
STRANGER TEST:** owner menyelesaikan **ketiga** tugas inti (T1–T3)
tanpa bantuan, **dan** tidak ada kontradiksi yang ditemukan. T4 dicatat
sebagai konteks, tidak memengaruhi lolos/gagal. Sekali lagi: ini **bukan**
kriteria lolos stranger test (yang butuh ≥ 4/5 dari 5 stranger). Hasil
owner-test yang "lolos" **tidak** memenuhi gate stranger test.

**Penutup (setelah T1–T4), tanyakan verbatim:**

> *"Satu hal terakhir: kalau kamu benar-benar butuh servis sepeda, apakah
> kamu percaya sama website ini? Kenapa?"*

Tulis jawabannya verbatim. Jawaban ini **bukan** skor — ini bahan
diagnosis, dan tidak mengubah lolos/gagal owner-test.

## 7. Status eksekusi — BELUM DIEKSEKUSI

**Yang sudah ada:** protokol ini + template record kosong
(`docs/owner-test-record.md`).

**Yang belum ada:** satu sesi owner-test pun yang dijalankan, satu hasil
pun yang dicatat, URL live Roda Pagi yang terverifikasi (Pages masih 404
per 11 Des 2026).

**Yang dibutuhkan untuk mengeksekusi:** URL render Roda Pagi yang live
dan tercatat (§3 butir 1), satu sesi owner ± 10–12 menit di HP mengikuti
skrip §5–§6 kata-per-kata, dan pengisian `docs/owner-test-record.md`.

## 8. Setelah eksekusi — apa yang terjadi dengan hasilnya

- **"Lolos" sebagai sinyal internal:** catat tanggal, URL, dan record
  owner di `docs/owner-test-record.md`. Artinya hanya: owner sendiri
  bisa memakai situs tanpa tersangkut. **Gate stranger test tetap
  belum terpenuhi.** Langkah berikutnya tetap: jalankan stranger test
  dengan 5 stranger sungguhan mengikuti
  `docs/stranger-test-protocol.md`.
- **Gagal sebagai sinyal internal:** build **tidak** langsung dinyatakan
  tidak releasable atas dasar owner-test saja (owner bukan stranger) —
  tetapi daftar perbaikan dari temuan verbatim **wajib** ditulis,
  diperbaiki, lalu owner-test diulang atas build yang diperbaiki.
  Bila perbaikan itu mengubah hero atau tugas inti, stranger test
  (bila sudah sempat dijalankan) harus diulang dengan 5 stranger baru.
- **Larangan kutip (tegas):** hasil owner-test tidak boleh dikutip di
  penawaran, paket (`products/starter/PACKAGE.md`), portofolio, atau
  dokumen mana pun sebagai bukti stranger test, bukti "diuji pengguna",
  atau bukti "lolos 5-second test / task test" tanpa kualifikasi
  "owner-test (bukan stranger test)". Satu-satunya penyebutan yang sah:
  *"owner-test internal oleh owner (bukan stranger test): [hasil]"*.
- Hasil dicatat apa adanya, termasuk kegagalan. Record yang sudah diisi
  tidak boleh diedit ulang untuk mempercantik hasil.
