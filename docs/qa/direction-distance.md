# Check jarak direction (Fase 27, Pekerja 2)

> "Beda dari deal sebelumnya" menjadi check yang di-enforce — bukan lagi
> perasaan operator di gate, melainkan angka yang dihitung dari NILAI deal.

## 1. Masalah yang ditutup

13 Des 2026, Kopi Kertajaya menurunkan deal **identik** dengan Kalimas di
semua sumbu bernilai — palet `#211812/#33271F/#E9E9E7/#962C3F/#6E6153/
#FFFFFF`, Manrope, `full-bleed-photo`, `lightbox-gallery`, grid
1280/6/24, ritme LY-S3 — dan tidak ada yang menangkapnya:

- `historyTuple` (`scripts/direction.mjs`) hanya berisi slug
  (`palette|hero|moment` sebagai id): beda slug → lolos, walau hex-nya
  sama persis.
- Gate kelengkapan Fase 25 hanya mengecek sumbu **terisi**, bukan
  **berbeda**.

Board Kopi **ditolak** di gate ronde 1 karena itu. Check ini
(`scripts/qa-direction-distance.mjs`) menutup lubang tersebut: direction
baru wajib berjarak cukup jauh dari deal-deal sebelumnya, diukur dari
nilai deal sebenarnya.

## 2. Sumbu yang dibandingkan

Satu "sumbu bernilai" = satu nilai yang bisa dibandingkan antar deal;
jarak = jumlah sumbu yang **berbeda**. Untuk deal berbentuk Kalimas v2 ada
15 sumbu yang bisa dibandingkan (12 inti + 3 opsional):

| # | Sumbu | Cara banding |
|---|-------|--------------|
| 1–6 | `palette.ground/band/canvas/primary/muted/field` | Hex per **posisi** dalam urutan 6 peran kanonik deal (bukan nama token — lihat §4) |
| 7–8 | `type.display`, `type.text` | Nama family, dua sumbu terpisah |
| 9 | `hero` | id hero |
| 10 | `moment` | id moment |
| 11 | `layout.grid` | Tanda tangan `max/cols/gutter` |
| 12 | `layout.spacing` | `sectionPaddingPx` + **siklus** gap (lihat §4) |
| 13–15 | `anatomi`, `motion`, `densitas` | JSON kanonik — **hanya bila ada di kedua deal**. Kunci slot di deal memakai nama Inggris (`anatomy`, `motion`, `density`) — checker memetakan nama sumbu ke kunci itu secara eksplisit (Fase 27 integrasi: membaca `deal['anatomi']`/`deal['densitas']` selalu null pada deal nyata). |

Aturan sumbu opsional (anatomi/motion/densitas):

- Ada di kedua deal → dibandingkan (sama/beda, dihitung).
- Ada di **satu sisi saja** → `not_comparable`: bukan sama, bukan beda,
  dikeluarkan dari penyebut. Checker tidak menghukum deal yang membawa
  slot baru, dan tidak menghadiahi deal yang mengosongkannya.
- Tidak ada di kedua sisi → sumbu tidak dicatat sama sekali.
- Bentuk slot boleh berubah (checker tahan terhadap perubahan bentuk —
  pekerja 1 membekukan ulang bentuk deal di Fase 27; checker
  membandingkan gabungan sumbu yang ada di kedua deal).

## 3. Ambang: minimal 4 sumbu berbeda

**Aturan: direction baru lolos hanya bila berbeda dari SETIAP pendahulu
pada ≥ 4 dari sumbu bernilai yang bisa dibandingkan**
(`MIN_DIFFERENT_AXES = 4` di `scripts/qa-direction-distance.mjs`).
Jarak dihitung terhadap tiap pendahulu; yang menentukan adalah jarak
**minimum** (lolos vs satu pendahulu tapi gagal vs pendahulu lain =
FAIL).

### Mengapa 4, bukan 3 atau 5

- **Bukan 1–3.** Mengubah hanya aksen (1), aksen + hero (2), atau
  aksen + hero + satu typeface (3) masih meninggalkan grid, ritme,
  kanvas, momen, dan 5 hex palet lainnya tak tersentuh — kerangka yang
  sama dengan lapisan cat baru. Itulah tepatnya mode kegagalan Kopi:
  "sama, kostum baru". Ambang 3 akan meloloskan klon yang hanya
  mengganti aksen + hero + display.
- **Bukan 5.** Konstruksi kanonis "genuinely beda" — ubah aksen + hero
  + display + text — berjarak tepat 4 dan harus lolos. Ambang 5 akan
  menggagalkan direction yang sudah menggerakkan dua dimensi identitas
  (aksen, hero, tipe) sekaligus, dan memaksa perubahan struktural
  (grid/ritme) pada setiap direction baru, padahal grid yang sama
  adalah pilihan yang sah bila dibedakan oleh sumbu lain.
- **4 = sepertiga dari 12 sumbu inti Kalimas.** Ia menuntut sedikitnya dua
  dimensi identitas bergerak (mis. aksen + hero + kedua typeface) atau
  satu dimensi identitas plus dimensi struktural (mis. aksen + grid +
  spacing + momen). Kalibrasi ini diikat oleh test: Kopi-vs-Kalimas
  (jarak 0) FAIL; konstruksi aksen + hero + display + text (jarak 4)
  PASS; hanya-aksen (jarak 1) FAIL.

### Mengapa ambang absolut, bukan proporsi

Penyebut (jumlah sumbu yang bisa dibandingkan) tumbuh bila slot
anatomi/motion/densitas hadir di kedua deal (12 → 15). Ambang tetap 4
absolut: slot baru hanya menambah **cara** untuk berbeda, tidak pernah
mengencerkan syarat. Direction yang sudah cukup beda pada 12 sumbu inti
tidak boleh gagal hanya karena penyebutnya membesar.

### Yang TIDAK dihitung sebagai jarak

- Perbedaan **nama/slug saja** (id palet, slug direction, nama token)
  bernilai 0 — check membandingkan nilai, bukan label. Inilah yang
  membuat `historyTuple` tidak cukup (lihat §5).
- Perbedaan **jumlah section** (panjang array `sectionGapsPx`) — jumlah
  section berasal dari brief, bukan keputusan desain (lihat §4).

## 4. Detail perbandingan yang perlu dicatat

**Palet per posisi, bukan per nama.** Token palet deal selalu berurutan
dalam 6 peran kanonik (dark brand field, dark band, light canvas,
signal, secondary text, light field — `direction.mjs` membangunnya
dalam urutan itu). Nama token boleh berbeda antar deal (katalog memakai
`ink/slate/paper/orange/steel/white`, deal turunan memakai
`ground/band/canvas/primary/muted/field`); yang dibandingkan adalah hex
pada posisi peran yang sama. Tabel laporan menampilkan nama token kedua
sisi (`palette.ground (baru: ink; dulu: ground)`) agar perbedaan nama
tidak disembunyikan. Hex dibandingkan persis (case-insensitive) — tweak
1-step pada satu hex dihitung "berbeda", tapi satu hex saja tidak cukup
untuk lolos ambang 4, jadi trik kosmetik tidak membantu.

**Spacing per siklus, bukan array mentah.** Yang dibandingkan adalah
`sectionPaddingPx` + siklus minimal `sectionGapsPx` (mis. LY-S3
`[120,128,160]`). `[120,128,160,120,128,160]` (6 section) dan
`[120,128,160,120,128,160,120,128]` (8 section) adalah ritme yang
**sama** — panjang array mengikuti jumlah section dari brief. Dengan
aturan ini Kopi-vs-Kalimas berjarak tepat 0, sesuai fakta yang
ditolak operator.

**Grid sebagai satu tanda tangan.** `contentMaxWidthPx/columns/gutterPx`
dibandingkan sebagai satu nilai gabungan: mengubah satu komponen grid
saja sudah membuat sumbu ini "berbeda" (1 poin), karena ketiganya
membentuk satu keputusan layout.

## 5. Keputusan: historyTuple TIDAK diubah

Checker **tidak memakai `historyTuple` dan tidak membutuhkannya diubah**
— dan itu keputusan yang disengaja, bukan jalan pintas:

- `historyTuple` dibangun di `scripts/direction.mjs:533`
  (`tupleOf`, dipakai `:594–596`, `:639–640`, `:724–725`, `:744`)
  sebagai string 3 slot slug: `paletteId|hero.id|moment.id`. Fungsinya
  adalah mencegah **re-deal tuple yang sama persis** di dalam satu
  jalur deal — bukan mengukur jarak antar deal.
- Memperluasnya menjadi pembawa nilai deal akan menuntut perubahan di
  `scripts/direction.mjs` (file pekerja 1, Fase 27) **dan** skema
  `data/direction-history.json` (entrinya hanya menyimpan slug palet/
  hero/momen/tipe — tanpa hex, tanpa grid, tanpa spacing). Biaya itu
  tidak dibayar oleh manfaat apa pun: file direction sudah membawa
  nilai deal lengkap, dan checker membaca deal langsung dari file
  direction (baseline Kalimas + file ronde sebelumnya).
- Yang dicatat di sini untuk pekerjaan mendatang: bila suatu hari jarak
  perlu dihitung terhadap **seluruh** `data/direction-history.json`
  (bukan hanya baseline + ronde sebelumnya), entri histori itu tidak
  punya nilai untuk dibandingkan — perluasan skema histori menjadi
  prasyarat, bukan perbaikan kecil. Di luar lingkup Fase 27 bagian 2.

## 6. Wiring ke pipeline (tahap 4c)

Check berjalan di `scripts/run-pipeline.mjs` **setelah gate kelengkapan
(4b) lolos, sebelum design-preview (tahap 5)**. Urutan ini disengaja:

1. **Kelengkapan dulu.** Direction tipis gagal di gate kelengkapan apa
   pun jaraknya — kegagalan bukti dilaporkan dulu, dan jarak atas nilai
   yang tidak ada (slot kosong) tidak bermakna. Perilaku gate
   kelengkapan tidak berubah (test Fase 25 tetap lolos apa adanya).
2. **Jarak sesudahnya.** Jarak adalah soal kebaruan terhadap pendahulu,
   bukan soal kecukupan bukti — dua pertanyaan berbeda, dua gate
   berbeda, masing-masing dengan pesan eskalasinya sendiri.

Bila check gagal → step-4 `FAIL`, pipeline `ESCALATED` (exit 1),
sebelum design-preview. Tabel perbandingan tercatat di
`step-4-direction.json` (field `distanceGate`: `pass/status/threshold/
minDistance/comparableAxes/predecessors[]/failures/newIdentity`) dan
langkah operator di `OPERATOR_SUMMARY.md`. Bila lolos → hasil check
(jarak + tabel) tercatat di field yang sama; step-4 lanjut normal.

**Pendahulu yang dibandingkan:**

- **Baseline Kalimas** (`test/fixtures/kalimas-deal-baseline.json`) —
  selalu. Kecuali direction ini **adalah** Kalimas: dikenali dari
  identitas deal (sufiks `ref-derived:<nama>` pada `palette.id`, lalu
  slug, lalu `palette.id`) — bila identitas sama dengan baseline,
  pendahulu itu dilewati dan check tercatat `NOT_APPLICABLE` (lolos
  dengan alasan, bukan FAIL). Deal pertama tidak punya pembanding.
- **File direction ronde sebelumnya** — bila `--gate-round > 1`:
  dicari di direktori runs yang sama (`findPreviousRoundDirections` —
  cocok bila slug sama, identitas deal sama, atau nama bisnis di
  `brief.json` run itu sama) ditambah file eksplisit `--prev-direction
  <file>` (boleh diulang). File ronde sebelumnya **tidak pernah**
  dilewati atas dasar identitas: ronde baru yang mengulang deal yang
  ditolak operator harus gagal.
- Bila `--gate-round > 1` tapi **tidak ada** file ronde sebelumnya yang
  ditemukan → BUKAN fail-closed (putusan integrasi Fase 27, membatalkan
  aturan fail-closed pekerja 2): hanya baseline Kalimas yang
  dibandingkan, dan ketidakadaan file dicatat transparan di `note`
  distanceGate. Alasan: tidak ada invarian bahwa ronde sebelumnya
  tinggal di `--out` yang sama (operator bebas pilih `--out`; test
  memakai dir sementara) — ketidakadaan file bukan bukti kesamaan, dan
  fail-closed di sini membuat batas ronde gate (Fase 23: ronde > 3
  eskalasi di tahap 6) tidak pernah tercapai. Baseline (fixture
  ter-commit, selalu ada) tetap menjadi backstop yang andal; bila file
  ronde sebelumnya ADA, ia selalu dibandingkan (Kopi ronde 2 gagal
  justru karena file itu ada dan jaraknya 2 < 4).

## 7. Penggunaan CLI

```sh
node scripts/qa-direction-distance.mjs <direction-baru.json>
  [--baseline <file>] [--no-baseline] [--previous <file> ...]
  [--threshold <n>] [--out <report.json>]
```

- Baseline default: `test/fixtures/kalimas-deal-baseline.json`.
- `--previous`: file direction ronde sebelumnya (boleh diulang; selalu
  dibandingkan, tidak pernah dilewati sebagai "diri sendiri").
- Exit 0 PASS (termasuk `NOT_APPLICABLE`) · 1 FAIL · 2 usage error.
- Laporan JSON: `{tool, pass, status, threshold, minDistance,
  comparableAxes, predecessors, failures, newIdentity, generatedAt}`.

Contoh (dari repo):

```sh
# Kopi yang ditolak — FAIL jarak 0/12
node scripts/qa-direction-distance.mjs \
  runs/proof-coffee-gate/direction/proof-coffee-gate-direction.json
# Kalimas sendiri tanpa pendahulu — NOT_APPLICABLE, exit 0
node scripts/qa-direction-distance.mjs \
  test/fixtures/kalimas-deal-baseline.json --no-baseline
```

## 8. Test

- `test/qa-direction-distance.test.mjs` (20 test): Kalimas-vs-Kalimas
  FAIL jarak 0; Kopi nyata vs baseline FAIL jarak 0; Kalimas sendiri
  NOT_APPLICABLE; tanpa pendahulu NOT_APPLICABLE; konstruksi beda
  (aksen + hero + display + text) PASS jarak 4; hanya-aksen FAIL;
  hanya-slug FAIL; lolos vs satu pendahulu tapi gagal vs pendahulu lain
  → FAIL; slot opsional satu sisi → `not_comparable`; slot opsional
  kedua sisi (beda/sama); identitas; palet posisi vs nama token; CLI
  (exit 0/1/2, baseline hilang fail-closed, `--threshold 0`).
- `test/run-pipeline.test.mjs` § Fase 27 (6 test): direction terlalu
  dekat → step-4 FAIL + eskalasi (tanpa design-preview); Pilot lolos
  dan lanjut; Kalimas NOT_APPLICABLE; gate-round 2 membandingkan file
  ronde sebelumnya; gate-round 2 tanpa file → BUKAN fail-closed, hanya
  baseline dibandingkan + note (putusan integrasi Fase 27);
  unit `findPreviousRoundDirections`.
