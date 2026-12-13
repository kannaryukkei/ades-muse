# Derivation Variation — variasi ritme + kanvas + tipografi (Fase 28, Pekerja B)

Tanggal: 14 Des 2026. Kode: `scripts/reference-deal.mjs` (ritme di
`deriveLayout`, kanvas + tipografi di `deriveDeal`), test
`test/derivation-variation.test.mjs` (12 test), fixture
`test/fixtures/kalimas-deal-baseline.json` (re-freeze, lihat § Re-freeze).
TIDAK ADA PUSH di run ini.

## Masalah

Fase 27 membuat derivasi benar-benar memilih, tapi Kopi eskalasi di check
jarak (2/15 vs ambang 4). Tiga dari lima penghambat adalah tugas run ini:

- (2) ritme satu tangga global LY-S3;
- (3) kanvas satu nilai feasible #E9E9E7;
- (4) tipografi lengket (Manrope menang seri terus).

Hasil jujur di depan: **ketiganya memberi alternatif nyata** — dengan satu
koreksi penting: klaim "kanvas hanya #E9E9E7" ternyata SALAH (probe lama
terlalu sempit), dan untuk tipografi tidak ada sinyal brief yang sahih
(diperbaiki lewat refSupport/corpusSupport, bukan hardcode). Yang terbukti
constraint keras: **96px sebagai ritme** (gagal R59) dan **gate
kehangatan** (brief sejuk tanpa kata "hangat" tetap THROW).

## Metode probe (sebelum merancang apa pun)

Tiga probe atas data nyata (`/tmp/probe28*.mjs`, tidak di-commit):

1. `sectionSpacingByValue(brands)` atas 134 record — semua nilai
   section-level + hitungan brand.
2. Grid kandidat kanvas (netral tint 0, jejak hangat tint 2/4, krem,
   abu hangat) diuji terhadap SEMUA gate: tint R-B <= 4, jarak canvas
   benchmark >= 20, kontras ground/muted >= 4,5 (ground #211812,
   muted #6E6153, kertas benchmark Senja #FFF6E8 / Arunika #141311 /
   roda-pagi #F7F3EC / v16 #F5F5F5).
3. Hitungan substitute tipografi per keluarga di
   `brands.json` (field display/body family + rules) + skor kandidat
   aktual Kalimas/Kopi/Pembayaran via `deriveDeal`.

## (i) Ritme — tangga compact [120, 128]px

### Temuan probe: tidak ada tangga dari nilai lain

Nilai section-level yang lolos aturan LY-S3 (bulat, kelipatan 8,
>= 120px, disepakati >= 2 brand) HANYA:

| nilai | brand |
|---|---|
| 120px | bugatti, gitbook, replit, retool, suno (5) |
| 128px | perplexity, prisma, ramp (3) |
| 160px | deepseek, palantir, tailwindcss (3) |

144px hanya v0 (1 brand) — dikecualikan aturan >= 2. Nilai lain >= 120px
(150 arc, 182,86 basecamp) bukan kelipatan 8. **96px (36 brand, nilai
section paling umum) TETAP ilegal**: R59 (`scripts/qa-hallmark.mjs`
L571: gap < 120px FAIL; semua gap sama FAIL) — dibuktikan test dengan
gate R59 ASLI pada situs sintetis berbentuk emisi compiler: tier 96px
FAIL, compact [120/128] PASS, LY-S3 PASS.

### Alternatif: subset, bukan tangga baru

Satu-satunya tangga legal kedua adalah SUBSET tangga yang sama —
**LY-S3 compact [120, 128]px** (tanpa anak puncak 160px), provenance
`rit-s3-120` + `rit-s3-128` (keduanya sourced di
`data/direction-axes.json`). Tiap anak >= 120px, bervariasi (lolos R59),
berprovenance sama dengan LY-S3 penuh.

### Aturan pilih: sinyal densitas brief

`densityCue` (lokal di `deriveLayout`, membaca field karakter yang sama
dengan `briefPhotoCue` — feeling/aestheticRisk/loadBearingIdea):

- `dense` (padat/rapat/ringkas/efisien/compact/dense/tight) ->
  compact briefFit 2;
- `generous` (lapang/lega/bernapas/bernafas/longgar/airy/spacious/
  generous) -> LY-S3 penuh briefFit 2;
- keduanya / tidak ada -> 0 (standing rule menang).

refSupport compact = referensi terpilih yang membawa nilai section
120/128 (Kalimas/Kopi: tidak ada -> 0); corpusSupport = brand distinct
di anak tangganya (8 -> band 2). Tanpa sinyal densitas compact TIDAK
PERNAH menang (total maks 4 < 6 LY-S3) — by design: varian hanya hidup
bila brief memintanya. (Sinyal jumlah section sengaja TIDAK dipakai:
Kalimas 8 section non-footer vs Kopi 6 — aturan "lebih banyak section
-> lebih rapat" akan membalik Kalimas dan merusak baseline beku; itu
gerrymandering, bukan derivasi.)

### Bukti menang (hasil run)

| brief | LY-S3 | compact | pemenang |
|---|---|---|---|
| Kopi padat (klon Kopi + "padat dan ringkas ... efisien") | 6 (0,2,2,0) | **8 (2,0,2,0)** | compact — gaps [120/128/120/128/120/128], peak 128 |
| Kopi lapang (klon Kopi + "lapang dan lega ... bernapas") | **12 (2,2,2,0)** | 2 (0,0,2,0) | LY-S3 penuh |
| Kopi / Kalimas (netral) | **6** | 2 | LY-S3 penuh |

Format skor: (briefFit, refSupport, corpusSupport, gateMargin).
Gaps compact lolos R59 ASLI (test `r59For`, bentuk CSS persis
`layoutSpacingCss`: `section#id{padding:Xpx 0}` di
`@media (min-width:641px)`).

## (ii) Kanvas — pita gate-clean itu lebar, bukan satu hex

### Temuan probe: klaim lama salah

Probe Fase 22/23 hanya menguji hex di dekat krem (#F2E9D9, #F0EEE9,
#EFEEEB) sehingga menyimpulkan "hanya #E9E9E7". Probe ulang menguji
grid off-white terhadap SEMUA gate:

| hex | tint | min delta benchmark | kontras muted | hasil |
|---|---|---|---|---|
| #E9E9E9 (netral, baru) | 0 | 27 | 4,95 | PASS |
| #E9E9E7 (jejak hangat) | 2 | 29 | 4,94 | PASS |
| #DFDFDF | 0 | 57 | 4,51 | PASS (mepet) |
| #E1E1E1 – #E7E7E7 | 0 | 51–33 | 4,59–4,86 | PASS |
| #EBEBEB | 0 | 21 | 5,04 | PASS — lebih terang dari #E9E9E7 |
| #E1DFDF, #E3E1E1, #E5E3E3, #E7E5E5, #EDE9E9 | 2–4 | 55–23 | 4,52–4,98 | PASS |
| #F2E9D9 (krem) | 25 | 34 | 4,98 | FAIL tint |
| #EFEEEB | 4 | 14 | 5,17 | FAIL jarak |
| #EDEBEB | 2 | 19 | 5,06 | FAIL jarak |
| #DCDCD8 | 10 | 79 | 4,26 | FAIL tint + kontras |

Yang benar-benar keras adalah PITANYA (tint <= 4, delta >= 20,
kontras >= 4,5), bukan satu hex. Kalimat "canvas paling terang yang
lolos KEDUA batas" di komentar PL-G1 dikoreksi di kode (Fase 28):
#EBEBEB lebih terang dari #E9E9E7 dan tetap lolos.

### Alternatif: #E9E9E9 (pendaratan netral)

Dipilih SATU pendaratan netral dari pita itu: **#E9E9E9** — lightness
SAMA dengan #E9E9E7 (R=G=0xE9), hanya tint hangatnya dihapus (R-B
2 -> 0). Bukan hex brand mana pun (tidak ada role canvas korpus
#E9E9E9) — sama seperti #E9E9E7, ia sintesis pergeseran PL-G1, bukan
salinan. Gate keras yang sama diterapkan pada kandidat ini di kode
(tint / jarak / kontras -> `excluded`, bukan di-skor).

### Aturan pilih: suhu brief

`coolLiked` (lokal di `deriveDeal`): kata dingin/sejuk/netral/abu/
monokrom/cool/neutral/gray di sisi SUKA colorNotes + feeling — cermin
`briefLikesWarm`, sisi berlawanan. **aestheticRisk sengaja TIDAK
dibaca**: kata suhu di sana mendeskripsikan KLISE yang dihindari
("klise biru-korporat yang dingin"), bukan preferensi — membacanya
memberi false positive (brief pembayaran yang menyebut "dingin" sebagai
klise salah dikira menyukai sejuk; tertangkap saat verifikasi).
briefFit netral 2 bila sejuk, 0 bila hangat/diam (default tetap jejak
hangat). Bukti korpus: 17 brand dengan role canvas terang-netral
(semua channel >= 0xF0, tint -4..4, bukan #FFFFFF, bukan kertas
benchmark) — dihitung dari `brandsData`, bukan dihafal. refSupport =
carriers "kanvas terang" yang sama dengan off-white.

### Bukti menang (hasil run)

| brief | off-white | netral | pemenang |
|---|---|---|---|
| Kopi sejuk (klon Kopi: suka netral/sejuk, hindari hangat) | 4 (0,1,2,0) | **10 (2,1,2,0)** | netral — token canvas #E9E9E9, palette-gate `#F2E9D9 -> #E9E9E9 (tint R-B=0)` |
| Kopi (hangat) | **7 (1,1,2,0)** | 4 (0,1,2,0) | off-white |
| Kalimas (hangat) | **9 (1,2,2,0)** | 6 (0,2,2,0) | off-white |

### Batas yang TIDAK berubah: gate kehangatan

Brief sejuk yang menghapus kata "hangat" sepenuhnya (dan referensi
tanpa prinsip warm cream) TETAP THROW (`kehangatan palet tidak
didukung brief maupun prinsip`) — gate tidak dilonggarkan. Demo sejuk
memakai colorNotes "…; hindari hangat yang kekuningan …" sehingga gate
terpenuhi sebagaimana tertulis (regex `warmAsked` membaca seluruh
colorNotes, termasuk klausul hindari — perilaku lama, dicatat di sini,
bukan diubah). Yang membedakan pilihan adalah sisi SUKA yang dibaca
scoring. Bila gate ini suatu saat diperketat (hanya sisi suka yang
dihitung), demo sejuk perlu referensi pembawa warm cream — dicatat
sebagai hutang, bukan dikerjakan diam-diam di run ini.

### Mekanisme clamp mengikuti pemenang

Guard kanvas diperluas ke `canvas-neutral-off-white`; PL-G1 kini
menghasilkan #E9E9E7 ATAU #E9E9E9 mengikuti pemenang (roleText +
entri palette-gate bercabang; jalur warm Kalimas byte-identik).
Pure-white tetap belum didukung clamp — guard tetap fail-closed
untuknya. Verifikasi palet di bawah (benchmark + kontras + katalog +
trade-dress) tetap berjalan atas token hasil clamp, jadi token netral
yang menang sudah lolos semua gate keras end-to-end, bukan hanya di
skor kandidat.

## (iii) Tipografi — Geist (bukan sinyal brief, melainkan dukungan berbeda)

### Temuan probe: seri itu struktural

Manrope vs Nunito Sans seri di kedua brief nyata karena KEDUANYA hanya
dibawa starbucks (refSupport sama: 1 Kalimas / 2 Kopi) dan korpusnya
sama besar (4 brand -> band 1) — pemenang diputus urutan kandidat,
bukan bukti.

| keluarga | korpus (substitute) | bukti substitute |
|---|---|---|
| Inter | 63 | konsensus — DIEKSKLUSI binary overused-font |
| Manrope | 4 (1win, pinterest, renault, starbucks) | starbucks "substitutes Inter, Manrope, or Nunito Sans" |
| Nunito Sans | 4 (mydealz, ollama, starbucks, storybook) | starbucks (sama); storybook keluarga utama |
| **Geist** | **11** (1win, mintlify, monday, opencode.ai, replicate, resend, retool, squareup, supabase, v0, vercel) | 1win "Substitute: Manrope or Geist if Inter unavailable"; vercel/v0 keluarga utama; monday/replicate/resend/retool/squareup/supabase substitute |

(Catatan: hitungan `substituteBrands` — display/body family + rules —
untuk Manrope adalah 4, bukan 8 seperti klaim pool
`tip-substitute-manrope` (yang menghitung juga penyebutan di luar
field itu, mis. cal/gitbook/hp/wise). Angka 4 dipakai di sini karena
itulah yang dihitung kode; selisih ini dicatat, bukan disembunyikan.)

### Tidak ada sinyal brief yang sahih — dicatat jujur

Feeling/colorNotes kedua brief nyata tidak menyebut karakter huruf.
Leksikon "tegas -> font X / ramah -> font Y" untuk tipografi adalah
karangan — TIDAK dipakai. briefFit tetap 0 untuk semua kandidat.
Perbaikan lewat **refSupport/corpusSupport yang berbeda per brief**:
Geist corpusSupport 2 (11 brand) vs 1 Manrope/Nunito (4 brand), dan
refSupport-nya hidup dari seleksi (bukan dari starbucks).

### Bukti menang (hasil run)

| brief | Manrope | Nunito | Geist | pemenang |
|---|---|---|---|---|
| Pembayaran (squareup pertama) | 1 (0,0,1,0) | 1 (0,0,1,0) | **6 (0,2,2,0)** | Geist — typePairing Geist/Geist |
| Kalimas | **3 (0,1,1,0)** | 3 (0,1,1,0) | 2 (0,0,2,0) | Manrope (seri vs Nunito, urutan kandidat) |
| Kopi | **5 (0,2,1,0)** | 5 (0,2,1,0) | 2 (0,0,2,0) | Manrope |

Geist menang bila Manrope/Nunito kehilangan keunggulan refSupport-nya
— yaitu bila referensi terpilih TIDAK membawa starbucks. Brief
pembayaran (jasa pembayaran -> konteks payments/fintech -> squareup
15, mastercard 11, paypal 11) adalah kendaraan demo itu; kanvasnya
tetap jejak hangat dan ritmenya tetap LY-S3 penuh (isolasi: hanya
tipografi yang berubah).

## Verifikasi Kalimas byte-identik

Terhadap `test/fixtures/kalimas-deal-baseline-v1.json` (permukaan beku
Fase 27 — deal + value/rule/principles sumbu lama), via
`dealDirection` jalur produksi:

- deal: semua kunci v1 identik (kunci baru hanya
  anatomy/motion/density); token
  `#211812/#33271F/#E9E9E7/#962C3F/#6E6153/#FFFFFF`; typePairing
  Manrope; grid 1280/6/24; gaps LY-S3 `[120/128/160/120/128/160/120/128]`.
- derivation sumbu lama: value identik per sumbu; rule + principles
  identik untuk sumbu Pekerja B (canvas/palette-gate/type/
  layout-spacing). (Teks rule hero berubah selama run oleh Pekerja A
  di wilayahnya — test tidak mengunci teks rule pekerja lain.)

## Re-freeze (fixture v2)

`test/fixtures/kalimas-deal-baseline.json` diregenerasi dari live
`dealDirection` Kalimas (skrip `/tmp/refreeze28.mjs`, tidak di-commit).
Diff vs v2 sebelum run: **0 baris dihapus, 85 baris ditambah** —
hanya: kandidat `canvas-neutral-off-white` (+1), kandidat
`type-geist` + 1 baris notes Geist (+1), kandidat
`ritme-ly-s3-compact` (+1). Deal, choice, value, rule, principles
tidak berubah. Test `dealDirection: Kalimas … byte-identik dengan
baseline v2` di file test baru menjaga re-freeze ini.

## Jarak (kontribusi tiap variasi vs baseline Kalimas)

Dihitung `compareDirectionDeals` (bukan klaim):

- Klon padat: `layout.spacing` different (puncak 128 + siklus 120/128).
- Klon sejuk: `palette.canvas` different (#E9E9E9 vs #E9E9E7).
- Brief pembayaran: `type.display` + `type.text` different (Geist vs
  Manrope — 2 poin jarak).

Ketiganya bersama = 4 poin jarak potensial (tepat ambang 4) — TAPI
jujur dicatat: **Kopi Kertajaya sendiri tidak bergerak di ketiga sumbu
ini** (brief hangat -> off-white; tanpa kata densitas -> LY-S3 penuh;
starbucks pertama -> Manrope). Jarak Kopi tetap 2/15 (aksen hijau +
grid 2 kolom, dari Fase 27). Variasi ini memberi MESIN kemampuan
berbeda untuk brief yang memang berbeda — bukan jalan pintas untuk
Kopi. Sisa jarak Kopi harus datang dari sumbu Pekerja A (hero/momen +
compiler) atau brief yang benar-benar berbeda.

## Penilaian jujur: alternatif nyata vs constraint keras

| sumbu | status |
|---|---|
| Ritme | ALTERNATIF NYATA — compact [120/128] legal R59, menang via sinyal densitas brief. Keterbatasan: hanya subset LY-S3 (tidak ada nilai section >= 120 lain di korpus); tanpa sinyal brief tidak pernah menang. |
| Kanvas | ALTERNATIF NYATA + KOREKSI — pita gate-clean lebar; #E9E9E9 menang via sinyal suhu brief. Klaim lama "hanya #E9E9E7" terbukti salah (probe terlalu sempit). Keterbatasan: gate kehangatan masih menuntut kata "hangat" didukung di suatu tempat — brief sejuk murni tanpa kata itu tetap THROW. |
| Tipografi | ALTERNATIF NYATA — Geist menang via refSupport+corpusSupport saat seleksi tidak membawa starbucks. Keterbatasan: tidak ada sinyal brief yang sahih untuk tipografi; Manrope/Nunito masih seri dan diputus urutan kandidat bila starbucks terpilih. |

## Yang TIDAK diubah

- Gate apa pun (R59, kontras 4,5, jarak benchmark 20, binary
  cream-palette / overused-font, gate kehangatan) — kandidat gagal
  DIKELUARKAN, bukan di-skor; ambang tidak disentuh.
- Determinisme: tanpa random; brief + korpus sama -> pemenang sama
  (diuji derive dua kali untuk ketiga brief demo).
- Blok hero/momen (`~l.1972-2080` lama, Pekerja A) dan `deriveDealSlots`
  (Pekerja C) tidak disentuh. Kandidat kanvas netral dibangun DI DALAM
  `deriveDeal` (bukan di `buildCanvasCandidates`) agar edit tetap di
  region milik Pekerja B.
- File biner: tidak ada. `.github/workflows/`: tidak disentuh. Tidak ada
  push di run ini.

## Test

`node --test test/derivation-variation.test.mjs` — **12/12 PASS**:
R59 asli (96 FAIL / compact + LY-S3 PASS); compact menang 8-6 pada
brief padat; LY-S3 menang 12-2 pada brief lapang dan 6-2 pada brief
netral; probe pita kanvas; netral menang 10-4 pada brief sejuk;
off-white menang pada brief hangat + gate kehangatan tetap THROW;
Geist menang 6-1 pada brief pembayaran; Manrope tetap pada
Kalimas/Kopi; Kalimas byte-identik vs v1; jarak per sumbu;
determinisme; re-freeze v2.

Targeted (6 file: derivation-variation, reference-deal,
direction-choice, direction-wiring, qa-direction-distance,
direction-axes): **87/87 PASS** — sebelum edit baseline targeted
(reference-deal + direction-choice) 36/36 PASS.

Full suite sesudah perubahan: 671 test, 658 pass, **6 fail**, 7
skipped — TAPI repo yang sama sedang diedit pekerja paralel (A/C)
selama suite berjalan (~6 menit), jadi angka itu bukan perbandingan
bersih: 2 fail adalah test file ini (mengunci teks rule hero Pekerja
A + fixture v2 yang sesaat basi; cakupan test diperbaiki dan targeted
kembali 87/87), 4 fail lain di wilayah pekerja lain
(direction-choice hard-gate + Kopi hero, direction-wiring Kalimas
pool, run-pipeline gate-round) yang pada targeted run sesudahnya
lolos. Baseline koordinator 647/640/0/7; selisih test +24 termasuk
12 test baru file ini + test pekerja lain. Suite penuh bersih perlu
dijalankan koordinator setelah ketiga pekerja selesai dan fixture
v2 di-regenerate sekali di rekonsiliasi.
