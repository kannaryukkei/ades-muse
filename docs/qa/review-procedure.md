# Prosedur review (D3 — impeccable)

Metodologi review ADES dari impeccable (mitsuhiko/impeccable,
audited 12 Des 2026). Ini **prosedur**, bukan skor: impeccable
memberi skor Nielsen /40, tetapi skor itu **tidak diadopsi** —
duel D3 membuktikan skor 23/40 "Acceptable" membantah verdict
user "sampah". Nielsen mengukur usability, bukan rasa. Yang
diadopsi: dual-agent, 5 persona, cognitive load, dan "The brief wins".

## Dual-agent (anti-anchoring)

Dua agen review yang terisolasi:

- **Agen A — Assessment.** Review desain dari screenshot + interaksi
  live. A tidak membaca hasil B sebelum selesai.
- **Agen B — Detektor + browser.** Menjalankan cek otomatis
  (taste-pregate, hallmark, unslop, wdg, motion) dan mengukur
  render (Playwright).

A selesai dulu, baru hasilnya digabung dengan B. Bila review
dijalankan inline dalam satu konteks (tanpa isolasi), baris pertama
laporan WAJIB:

```
⚠️ DEGRADED: single-context
```

Isolasi yang gagal harus terlihat, bukan disembunyikan.

## 5 persona

Setiap review dibaca dari lima sudut pandang — bukan lima orang
yang harus disenangkan, melainkan lima cara halaman bisa gagal:

| Persona | Pertanyaan |
|---|---|
| Alex (skeptis) | Apakah klaim ini bisa dicek? Apa yang disembunyikan? |
| Jordan (pragmatis) | Bisakah saya menyelesaikan tugas saya dalam 30 detik? |
| Sam (estetika) | Apakah ini terlihat disengaja, atau generik? |
| Riley (aksesibilitas) | Bisakah saya memakai ini dengan keyboard / pembaca layar / kontras rendah? |
| Casey (konteks) | Apakah ini masuk akal untuk orang yang baru pertama kali datang? |

Setiap persona mencatat **red flag**-nya sendiri. Red flag yang
muncul dari ≥2 persona naik jadi finding.

## Cognitive load

Checklist 8 item (impeccable §cognitive-load): satu layar = satu
tugas; ≤4 item per grup; ≤4 opsi per titik keputusan; tidak ada
teks yang harus dibaca dua kali untuk dimengerti; tidak ada elemen
yang bersaing untuk perhatian pertama; aksi utama terlihat tanpa
scroll; tidak ada jargon tanpa penjelasan; tidak ada pilihan yang
berakibat sama.

## "The brief wins"

Brief yang di-pin mengalahkan peringatan pola. Bila sebuah pola
(impeccable, hallmark, taste, atau unslop) menyarankan X tetapi
brief yang disetujui user bilang Y, **Y yang menang** — dan
keputusan itu dicatat di laporan dengan alasannya. Contoh yang
sudah diputuskan di ADES:

- H1 mood line ("Jangan percaya kami. Percaya angkanya.") — brief
  mem-pin mood line; taste T03 menuntut kategori di H1. Resolusi:
  mood line lolos hanya bila sub-headline menyebut kategori DAN
  layar pertama memuat fakta keras (T04). v9 gagal di kedua syarat,
  jadi T03 tetap FAIL.
- Contoh fiktif ber-label "Contoh — ilustrasi, bukan klien nyata"
  diizinkan (putusan user 12 Des 2026); bukti karangan tanpa label
  tetap FAIL (hallmark F06, taste T09).

## Format laporan review

- **Baris pertama hero review:** `ship` atau `fix`, diikuti maks
  5 finding teratas.
- **Kata pertama finish review:** `recapture`, `rebuild`, `fix`,
  atau `ship` — satu kata yang menyatakan arah, bukan ringkasan.
- **Severity:** P0 (blokir ship), P1 (perbaiki sebelum ship),
  P2 (perbaiki bila sempat), P3 (catatan).
- **Snapshot + tren:** tiap review menyimpan snapshot hasil
  (fingerprint hallmark + `qa/review.json`) sehingga tren antar
  build terlihat — apakah halaman membaik atau hanya berubah.

## Yang TIDAK diadopsi (dan kenapa)

- **Skor Nielsen /40 sebagai verdict.** 23/40 "Acceptable" atas v8
  membantah verdict user "sampah". Skor usability bukan verdict rasa.
- **Daftar font default terlarang.** Selera satu penulis, overfit —
  ADES tidak melarang font berdasarkan daftar.
- **Checklist heuristik Nielsen sebagai gate.** Dipakai sebagai
  bahan persona, bukan sebagai cek lolos/gagal.
