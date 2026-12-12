# Daftar Pertanyaan Wawancara Baku — ADES Fase 21

File mesin: `data/interview-questions.json` (32 pertanyaan, Q1–Q32).
File ini adalah versi yang bisa dibaca manusia + pemetaannya.
Parser: `scripts/parse-interview.mjs`.

## Cara memakai

Wawancara bisa dijawab dua cara, dan keduanya dipetakan parser yang sama:

1. **Teks bebas / catatan / transkrip** — parser mengekstrak jawaban dari
   baris berlabel (`Nama usaha: ...`) dan kata kunci.
2. **Terstruktur** — tulis `Q<n>:` di awal baris, mis. `Q1: Kopi Senja`.
   Parser memetakan `Q<n>` ke label baku pertanyaan itu lalu mengekstrak
   seperti teks bebas.

## Aturan yang tidak boleh dilanggar

- **Jawaban kosong/ambigu TIDAK ditebak.** Parser mencatatnya di laporan
  parse (`brief.interview`: tiap pertanyaan berstatus
  `answered` / `ambiguous` / `unanswered`), field-nya masuk `brief.missing`,
  dan pertanyaannya masuk `brief.clarifications`.
- **Jawaban "tidak ada" yang eksplisit tercatat sebagai terjawab**
  (nilai `null` / `[]`), bukan missing — mis. "Testimoni: tidak ada".
- **"Ambigu" artinya nilai ada tapi dari sinyal lemah**: jenis usaha yang
  hanya ditebak dari kata kunci (bukan label eksplisit), layanan tanpa
  harga, jam yang disebut tanpa rentang jam.
- Output parser adalah **DRAFT brief, bukan brief-v1 yang valid**: field
  wajib skema yang masih missing (mis. `content.h1Lines`, `hours` lengkap)
  harus dijawab lewat `clarifications` dulu.

## Pertanyaan → field brief

| ID | Pertanyaan (ringkas) | Field brief | Wajib |
|---|---|---|---|
| Q1 | Nama usaha/bisnisnya? | `business.name` | ya |
| Q2 | Bidang usahanya? | `business.kind` | ya |
| Q3 | Kota? | `business.city` | ya |
| Q4 | Alamat lengkap? | `business.address` | ya |
| Q5 | Nomor WhatsApp untuk pemesanan/konsultasi? | `contact.whatsapp` | ya |
| Q6 | Email yang boleh ditampilkan? | `contact.email` | tidak |
| Q7 | Akun Instagram? | `contact.instagram` | tidak |
| Q8 | Sudah punya website? | `contact.website` | tidak |
| Q9 | Siapa target pelanggannya? | `audience` | ya |
| Q10 | Apa yang harus dilakukan pengunjung setelah membuka website? | `direction.primaryAction` | ya |
| Q11 | Apa yang membuat usaha ini beda (yang bisa dibuktikan)? | `direction.thesis` | tidak |
| Q12 | Layanan/produk + harga masing-masing? | `services` | ya |
| Q13 | Paket/promo/harga khusus? | `promoNote` | tidak |
| Q14 | Testimoni nyata yang boleh ditampilkan? | `evidence.testimonials` | tidak |
| Q15 | Angka yang bisa dicek (pelanggan, tahun berdiri, rating)? | `evidence.stats` | tidak |
| Q16 | Contoh kerja/portofolio sebelumnya? | `evidence.portfolio` | tidak |
| Q17 | Gaya/nuansa yang diinginkan? | `direction.feeling` | ya |
| Q18 | Warna yang disukai / harus dihindari? | `direction.colorNotes` | tidak |
| Q19 | Website contoh/referensi yang disukai? | `references` | tidak |
| Q20 | Apa yang TIDAK boleh ada di website ini? | `direction.mustNotDo` | tidak |
| Q21 | Perlu galeri foto? | `features.galleryNeeded` | tidak |
| Q22 | Perlu booking/reservasi lewat website? | `features.booking` | tidak |
| Q23 | Perlu peta/lokasi? | `features.needsMap` | tidak |
| Q24 | Perlu adegan/animasi 3D? | `features.wants3d` | tidak |
| Q25 | Perlu teks berjalan (marquee)? | `features.wantsMarquee` | tidak |
| Q26 | Pertanyaan yang sering ditanyakan + jawabannya (FAQ)? | `content.faq` | tidak |
| Q27 | Foto usaha/produk yang tersedia, berapa jumlahnya? | `assets.photos` | tidak |
| Q28 | Ada logo usaha? | `assets.logoAvailable` | tidak |
| Q29 | Teks/copy sudah siap, atau dibuatkan dari wawancara? | `assets.copyReady` | tidak |
| Q30 | Budget klien? | `constraints.budget` | tidak |
| Q31 | Deadline? | `constraints.deadline` | tidak |
| Q32 | Jam buka/tutup + hari tutup? | `hours` | ya |

## Dari mana pertanyaan ini dikembangkan

- **Struktur brief Pilot 1** (`examples/ades-landing-page/brief.json` +
  `schemas/brief-v1.schema.json`): Q1–Q4, Q12, Q17, Q32 mengisi field wajib
  skema; Q26 mengisi `content.faq`.
- **Kebutuhan direction + visual contract**: Q9–Q11, Q17–Q20 (audiens,
  aksi utama, thesis, feeling, mustNotDo, warna).
- **Kebutuhan stack resolution** (`data/stack-decisions.json:featureFields`):
  Q21→galeri→photoswipe; Q22→booking→form + WA handoff;
  Q24→3D→threejs; Q25→marquee→magic-ui; Q19→referensi→firecrawl /
  screenshot-to-code / awesome-design-md; Q12→harga→hyperui + gstack.
- **Aturan anti-karangan** (Hallmark Floor 8, playbook ADES): Q14–Q16
  menanyakan bukti HANYA bila nyata dan boleh ditampilkan; "tidak ada"
  adalah jawaban sah dan tercatat.

Catatan: path `briefs/ades-landing-page-pilot1-brief.json` yang disebut di
brief tugas tidak ada di repo ini — brief Pilot 1 yang benar-benar dipakai
adalah `examples/ades-landing-page/brief.json` (sudah diverifikasi dengan
`find`; tidak ada direktori `briefs/` di clone).

## Contoh laporan parse (barbershop, wawancara teks bebas)

```
terekstrak: nama=Barbershop Rapi Jaya; missing 2 field (contact.email, contact.instagram).
interview: 13 answered, 0 ambiguous, 19 unanswered
  (Q1-Q5, Q9, Q12, Q14, Q17, Q19, Q22, Q27, Q32 answered;
   Q6, Q7, Q8, Q10, Q11, Q13, Q15, Q16, Q18, Q20, Q21, Q23-Q26, Q28-Q31 unanswered)
```

Uji: `test/parse-interview.test.mjs` — jawaban atas pertanyaan baku
terpetakan ke field yang benar; jawaban kosong tercatat belum terjawab;
jawaban "tidak ada" tercatat terjawab; jenis usaha dari kata kunci saja
ditandai ambigu.
