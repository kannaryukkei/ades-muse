# Direction Choice — derivasi jadi pilihan di antara alternatif (Fase 27 Bagian 1)

Tanggal: 13 Des 2026. Kode: `scripts/reference-deal.mjs` (mesin pilihan
+ `deriveDealSlots`), `scripts/direction.mjs` (pemetaan sumbu baru saja).
Test: `test/direction-choice.test.mjs` (13 test, semua lolos 13 Des 2026
bersama `test/reference-deal.test.mjs` + `test/direction-wiring.test.mjs`:
45/45).

## Masalah yang diperbaiki

Tiap sumbu dulu argmax deterministik atas konsensus global; brief hampir
tidak masuk derivasi; gate mempersempit ruang feasible sampai satu titik
dan aturan memilih titik "paling aman". Bukti: Kopi Kertajaya menurunkan
deal IDENTIK dengan Kalimas — board ditolak di gate ronde 1.

## Mekanisme

Untuk tiap sumbu yang diturunkan (aksen/palet, kanvas, tipografi, hero,
momen, grid, ritme) dihasilkan 2–3 KANDIDAT, masing-masing dengan
provenance + skor, lalu pemenang dipilih lewat skor. Kandidat + skor
tercatat di `derivation` tiap sumbu (`candidates[]` + `choice: {winner,
tieBreak, weights}`) sehingga operator melihat KENAPA pemenang menang.

### Bobot skor

`CHOICE_WEIGHTS = { briefFit: 3, refSupport: 2, corpusSupport: 1,
gateMargin: 1 }` — total = briefFit×3 + refSupport×2 + corpusSupport×1 +
gateMargin×1. Tiap komponen 0–2.

Alasan bobot:

- **briefFit ×3 (paling berat).** Inilah perbaikan intinya: brief
  adalah satu-satunya sumber "apa yang dimau klien" — konsensus global
  tidak tahu brief. Bobot tertinggi memastikan preferensi brief yang
  lolos gate keras bisa mengalahkan konsensus (bukti: hijau Kopi menang
  atas oxblood airbnb — lihat tabel aksen di bawah).
- **refSupport ×2.** Bukti dari referensi TERPILIH lebih kuat dari
  korpus: 2 = dibawa brand terpilih PERTAMA, 1 = brand terpilih lain,
  0 = korpus saja. Ini generalisasi aturan lama "primary kromatik
  pertama menang".
- **corpusSupport ×1.** Dukungan korpus (band: 0 brand→0, 1–4→1,
  ≥5→2) — sinyal lemah, hanya pemutus seri tingkat akhir.
- **gateMargin ×1.** Margin di atas lantai gate (kontras: ≥7→2,
  ≥5,5→1; jarak benchmark min: ≥150→2, ≥70→1). Kecil karena gate
  SUDAH memfilter yang gagal — margin hanya preferensi, bukan syarat.

**Tie-break:** total → briefFit → refSupport → urutan kandidat
(candidate-order = urutan file pool / urutan daftar substitute /
urutan bundel; deterministik, tercatat di `choice.tieBreak`).

### Aturan keras (gate tetap keras)

Kandidat yang gagal gate DIKELUARKAN (`scores: null, total: null,
excluded: <alasan>`), bukan di-skor:

- kontras putih-di-atas < 4,5 (aksen — setelah PL-CAL, lihat bawah);
- jarak benchmark < 20 (aksen) / < 20 (kanvas);
- binary: Inter (`overused-font`), kanvas krem (`cream-palette`,
  tint R-B > 4);
- R59: gap section < 120px (ritme 96/80);
- hero/momen: signature benchmark (hero monument-wordmark Senja /
  evidence-strip v16; momen scroll-progress v13 /
  scrollytelling-process Arunika), HR-1 untuk text-led (foto adalah
  bukti kerja), butuh foto hero tapi brief tanpa foto, dan
  demo-led/interaction-led tanpa deklarasi — keputusan eksklusi per
  bentuk + alasannya di `docs/qa/hero-moment-forms.md` (Fase 28:
  editorial-asymmetric + horizontal-gallery BOLEH jadi kandidat,
  komposisi generik; id karangan 'hero-split' /
  'hero-asymmetric-40-60' dihapus);
- veto brief: marquee bila `mustNotDo` menyebut marquee (bukan gate
  keras — dicatat sebagai veto brief).

**Determinisme:** tanpa random; brief + korpus sama → pemenang sama.
Seed tercatat (`deal.seed: 0` untuk jalur turunan referensi).

**Guard pasca-pilihan (backstop, bukan skor):** Fase 27 memaksa
pemenang hero `full-bleed-photo` / momen `lightbox-gallery` karena
kandidat alternatifnya memakai id karangan yang tidak dirender
compiler. Fase 28 (Pekerja A) menggantinya: kandidat WAJIB memakai id
framing/form compiler yang nyata, bentuk yang gagal gate DIKELUARKAN
(`scores: null`), dan guard hanya memeriksa pemenang ada di cermin
dukungan compiler (`COMPILER_HERO_FRAMINGS` /
`COMPILER_MOMENT_GALLERY_FORMS` di `reference-deal.mjs`, ditegakkan
sama dengan compiler oleh `test/hero-moment-forms.test.mjs`). Bila
pemenang di luar cermin, derivasi THROW. Guard versi lama pernah
menangkap dua bug nyata selama Fase 27 (lihat "Koreksi").

## Leksikon warna brief (umum, bukan hardcode "hijau untuk Kopi")

`parseBriefColors(brief)` membaca `colorNotes` (+ `feeling` /
`aestheticRisk` untuk kata spesifik seperti "oxblood"):

- hijau/daun/matcha/lumut → hue 80–170; coklat/cokelat/kayu/kulit →
  15–45; krem/cream → 30–50; merah/marun/oxblood → 330–20;
  biru → 200–260; kuning/emas → 40–70; ungu → 260–320;
  oranye → 20–45; hangat/warm → 330–60 (generik, briefFit 1 saja).
- `briefFitForHue`: 2 = cocok dengan keluarga warna yang DISEBUT
  spesifik; 1 = hanya cocok "hangat" generik; 0 = tidak cocok, atau
  cocok dengan keluarga yang DIHINDARI (dihindari skor 0, TIDAK
  dieksklusi — eksklusi hanya untuk gate keras).
- Dihindari diparse dari bagian `hindari|jangan` di colorNotes:
  "hijau terang" = keluarga hijau + brightOnly (lightness > 55);
  "neon" = saturasi > 70 atau lightness > 65; "hitam" = lightness < 15.

`briefPhotoCue(brief)`: 2 = "foto sebagai bukti (kerja)" (kata benda
subjek boleh menyela — "foto seduhan sebagai bukti kerja" sama dengan
"foto sebagai bukti kerja", jendela 30 karakter; koreksi 13 Des 2026 —
regex awal menuntut berdampingan dan gagal pada rumusan Kopi padahal
maksudnya sama); 1 = menyebut foto/galeri/visual; 0 = tidak menyebut.

`briefCopyCue(brief)` (Fase 28): 2 = cerita adalah pembawa (section
`cerita`/`tentang`/`kisah` di `features.sections`, atau kata
cerita/narasi/kisah/story di feeling/aestheticRisk/loadBearingIdea/
thesis); 0 = tidak ada cue cerita. Hanya sisi "suka" — `stanceAgainst`
("tanpa cerita" yang dilawan) tidak dihitung. Dipakai briefFit
editorial-asymmetric: Kopi (section `cerita`) 2, Kalimas 0.

## PL-CAL — sintesis aksen

`sintetisAccentHex(hue)`: mulai S55/L38; turunkan lightness 2 poin
sampai kontras putih-di-atas ≥ 4,5 (lantai L=20); null bila tetap gagal
(kandidat dieksklusi). Berlaku untuk SEMUA hue, bukan khusus hijau:

- hijau 145 → L34 `#27864F`, kontras 4,56 (digelapkan);
- hijau 126 → L34 `#278631`, 4,62; hijau 162 → L32 `#257E64`, 4,94;
- oxblood 349 → L38 `#962C3F`, 7,70 (tidak digelapkan);
- biru 210 → L38 `#2C6196`, 6,45.

## Tabel hasil (angka HASIL RUN dengan referenceIndex — lihat "Catatan pengukuran")

### Aksen

| kandidat | Kalimas (skor) | Kopi (skor) |
|---|---|---|
| accent-red (airbnb 349) | **13** (2,2,2,1) `#962C3F` | 6 (1,0,2,1) |
| accent-green (korpus 145) | 2 (0,0,2,0) `#27864F` | **8** (2,0,2,0) `#27864F` |
| accent-blue (apple 210) | 5 (0,1,2,1) `#2C6196` | 5 (0,1,2,1) |

Format skor: (briefFit, refSupport, corpusSupport, gateMargin).
**Hijau menang untuk Kopi karena briefFit 2** ("hijau daun" di
colorNotes) mengalahkan oxblood yang hanya briefFit 1 (hangat generik).
Tidak ada hardcode "hijau untuk Kopi": mekanismenya umum — bila brief
lain menyebut "biru", biru mendapat briefFit 2 yang sama.

### Kanvas / tipe / hero / momen

| sumbu | Kalimas pemenang (total) | Kopi pemenang (total) |
|---|---|---|
| kanvas | off-white **9** (1,2,2,0); putih 6; krem DIKELUARKAN (cream-palette) | off-white **7** (1,1,2,0); putih 4; krem DIKELUARKAN |
| tipe | Manrope **3** vs Nunito 3 (seri → urutan kandidat); Inter DIKELUARKAN (overused-font) | Manrope **5** vs Nunito 5 (seri → urutan kandidat) |
| hero | full-bleed **11** (2,2,1,0); immersive 11 seri (kalah urutan kandidat); editorial 4; text-led/monument/evidence/demo/interaction DIKELUARKAN (gate) | editorial **12** (2,2,2,0); full-bleed 9 (2,1,1,0); immersive 9; sisanya DIKELUARKAN (gate) |
| momen | lightbox **11** (2,2,1,0); horizontal 7; feature 7; scroll-progress + scrollytelling DIKELUARKAN | lightbox **9** (2,1,1,0); horizontal 7; feature 7; scroll-progress + scrollytelling DIKELUARKAN |

Hero Kopi berubah di Fase 28: editorial-asymmetric (12) MENANG atas
full-bleed (9) karena brief Kopi mendedikasikan section `cerita`
(copyCue 2) dan starbucks — terpilih pertama — membawa pola asymmetric
40/60-nya sendiri (refSupport 2), dengan dukungan korpus 8 brand
split/asymmetric (corpusSupport 2). Di Fase 27 kandidat yang sama
memakai id karangan `hero-asymmetric-40-60` (total 8) dan guard
memaksa full-bleed; kini kandidatnya framing compiler nyata dan menang
jujur. Hero Kalimas tidak berubah (full-bleed 11; immersive seri 11
kalah urutan kandidat; editorial 4 karena tanpa cue cerita). Momen
keduanya tetap lightbox — horizontal + feature di-skor 7 dan terbukti
bisa menang bila referensi terpilih membawanya (nike → horizontal 11;
dji/meta → feature 11), tapi untuk seleksi Kalimas/Kopi lightbox
masih menang. Detail + keputusan eksklusi: `docs/qa/hero-moment-forms.md`.

### Grid / ritme

- Grid: bundel A = hasil aturan lama (lebar homepage satu brand +
  kolom homepage + gutter 24 konsensus); bundel B/C = lebar alternatif
  yang berpasangan dengan kolom di statement yang SAMA (bmw 1440 +
  12-col; cursor 1200 + 12-col — lihat "Keterbatasan"). Kalimas:
  1280/6/24 total 5 vs 1440/12/24 total 1. Kopi: 1280/**2**/24 total 1
  vs 1440/12/24 total 1 (seri → urutan kandidat → bundel A). Kolom 2
  Kopi adalah jawaban ATURAN LAMA di bawah seleksi baru (apple
  "2-column side-by-side tiles" satu-satunya kandidat kolom terpilih;
  bukan regresi Fase 27 — bundel A memakai kolom lama apa adanya).
- Ritme: LY-S3 total 6 (0,2,2,0 — refSupport 2 adalah STANDING RULE:
  tiap anak tangga disepakati ≥2 brand di tingkat section); 96 dan 80
  DIKELUARKAN (R59). Tegangan jujur: 96px adalah nilai section paling
  umum di korpus (36 brand) tapi gagal lantai R59 — lantai adalah gate,
  bukan selera; bila lantai berubah, 96px kembali masuk arena dan belum
  tentu LY-S3 menang.

## Koreksi yang ditemukan guard/test selama Fase 27

1. **`briefPhotoCue` terlalu literal.** Regex awal "foto sebagai bukti"
   gagal pada "foto seduhan sebagai bukti kerja" (Kopi) → photoCue 1
   → asymmetric menang → guard hero melempar. Diperbaiki: jendela 30
   karakter antara "foto" dan "sebagai bukti".
2. **`gallery-grid` sebagai kandidat momen = category error.**
   `img-gallery-grid` (pool) adalah pola LAYOUT galeri, bukan momen
   orkestrasi; ia sempat menang atas lightbox untuk PILOT_BRIEF
   (framer/webflow/arc) sehingga guard momen melempar dan test
   PILOT_BRIEF gagal. Dihapus dari kandidat momen; alternatif momen
   yang benar adalah horizontal-gallery + scroll-progress (keduanya
   momen benchmark → dieksklusi gate benchmark). Susunan grid galeri
   hidup di komposisi/layout, bukan sumbu momen.
3. **Eksklusi kolisi katalog di `buildAccentCandidates` menutupi
   sinyal.** Eksklusi itu membuat derivasi diam-diam beralih aksen
   bila palet turunan sama dengan katalog, sehingga verifikasi palet
   (Fase 24 A1) tak lagi match dan test katalog-rename gagal.
   Dihapus: kolisi katalog TETAP harus THROW di verifikasi palet —
   itu sinyal derivasi tidak distinct, operator harus tahu. (Eksklusi
   jarak benchmark tetap ada — itu perilaku lama pencarian hue.)
4. **Angka tanpa `referenceIndex` under-count.** Probe awal tanpa
   `referenceIndex` mematikan tier korpus (corpusSupport 0) sehingga
   angka kanvas/hero/momen Kalimas salah ukur (7/10/10). Angka benar
   dengan index: 9/11/11. Pelajaran: skor kandidat HANYA bermakna
   dengan tier korpus hidup.

## Keterbatasan yang dicatat (bukan disembunyikan)

- **Lebar 1200 tidak terlihat pemindaian grid.** Regex lebar
  `/max content ~?(\d+)px/i` tidak cocok dengan frasa "Max content
  width ~1200px" (kata "width" menyela) — cursor 1200 + 12-col tidak
  pernah jadi bundel alternatif. Aturan lebar lama punya blind spot
  yang sama; bundel A (pemenang lama) tidak terpengaruh.
- **Regex foto-memimpin (HR-1) sempit.** `/photography carry visual
  weight|product speaks/i` hanya menghitung airbnb + apple di korpus;
  keluarga photo-first yang lebih luas (ferrari "photography does the
  visual heavy lifting", dji "Photography can be the layout", tesla,
  ysl, bmw-m, cohere, deloitte, meta) adalah 9 brand. Tidak diubah di
  Fase 27 — HR-1 adalah aturan derivasi warisan (Fase 22); mengubah
  regex-nya berarti mengubah aturan derivasi, bukan lapisan pilihan.
  Dicatat sebagai pekerjaan lanjutan.
- **Guard hero/momen adalah backstop cermin, bukan pemaksaan bentuk
  (Fase 28).** Pemenang boleh framing/form compiler apa pun yang lolos
  gate; guard hanya THROW bila pemenang di luar cermin dukungan
  compiler (yang ditegakkan test sama dengan compiler). Yang masih
  fail-closed: brief tanpa foto DAN tanpa cue cerita — text-led
  briefFit 0 tapi tetap satu-satunya yang di-skor (menang dengan
  total 0); brief tanpa galeri tetap THROW di momen.
- **Slot baru (anatomi/motion/densitas) belum diikat compiler.**
  `apply-direction.mjs` hanya membaca palet/tipe/hero/momen/layout —
  slot baru tercatat di deal + derivation, belum dipakai build. Lihat
  `docs/qa/deal-shape-v2.md`.
