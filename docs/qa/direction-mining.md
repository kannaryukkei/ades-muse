# Direction Mining — Pass Tambang 8 Sumbu (Fase 25, Pekerja B)

- Tanggal: 13 Des 2026. TIDAK ADA PUSH di run ini (file siap-push saja).
- Input: `~/workspace/ades-phase24/axis-map.md` (123 item, 83 terbukti + 40 kekosongan),
  korpus `~/workspace/ades-phase22/awesome-design-md` (134 `DESIGN.md`),
  `data/reference-learnings/{index,brands,principles,contradictions}.json` (Fase 22),
  aturan derivasi `scripts/reference-deal.mjs` (LY-S3/LY-G/LY-C1/LY-FALLBACK),
  deal Kalimas beku `test/fixtures/kalimas-deal-baseline.json` (NOL `ly-fallback`).
- Output: `data/direction-axes.json` + `test/direction-axes.test.mjs` + dokumen ini.
- Sifat: **aset data** untuk kerja direction berikutnya (keluarga kedua).
  TIDAK di-wiring ke `deriveDeal`/`direction.mjs` di run ini (langkah berikut).

## Metode

Bukan baca manual 134 file. Sensus script atas `brands.json` (134 brand,
954 spesifikasi komponen, 944 doRules, 892 dontRules) + `principles.json`
(14 tema) + `contradictions.json` (6 kandidat) + `index.json`:

1. `sectionSpacingByValue` dipakai ulang dari `scripts/reference-deal.mjs`
   (bukan ditemukan ulang) untuk memverifikasi LY-S3.
2. Agregasi per sumbu dari field terstruktur: `layoutPatterns`,
   `spacingRhythm`, `typography`, `components[]`, `doRules`/`dontRules`,
   `abstractPrinciples`, `palette.roles`.
3. Setiap pernyataan nilai ditarik **verbatim** dari record brand
   (generator melempar bila pola tidak ditemukan — tidak ada statement
   karangan). Komponen ditulis `<nama> — <spec>`.
4. Spot-check: 12 nilai diverifikasi terhadap `DESIGN.md` sumbernya
   (substring verbatim, dicek ulang oleh test).
5. Klaim 0-hit (smooth/webgl/shader/lerp/lightbox/preselect/bodyMin)
   dicek ulang oleh test dari `brands.json` — bila korpus berubah,
   klaim gap kedaluwarsa dan test gagal.

Status nilai (sama dengan skema Pekerja A):
`sourced` = bukti dari referensi terpilih / aturan berdiri ≥2 brand;
`fallback-corpus` = bukti hanya dari korpus luas (umumnya 1 brand);
`default-flagged` = default ADES eksplisit (BUKAN dari referensi);
`gap` = tidak ada bukti (fail-closed, hasil sah).

## Hitungan tambang per sumbu

| Sumbu | sourced | fallback | default | gap | Total nilai |
|---|---|---|---|---|---|
| komposisi | 5 | 1 | 0 | 4 | 6 |
| grid | 7 | 1 | 0 | 2 | 8 |
| ritme | 7 | 2 | 0 | 2 | 9 |
| tipografi | 7 | 0 | 0 | 1 | 7 |
| anatomi | 12 | 1 | 0 | 9 | 13 |
| imagery | 4 | 3 | 0 | 2 | 7 |
| motion | 3 | 2 | 2 | 7 | 7 |
| densitas | 3 | 1 | 0 | 2 | 4 |
| **Total** | **48** | **11** | **2** | **29** | **61** |

## Contoh nilai + provenance per sumbu

### Komposisi (5 sourced / 1 fallback / 4 gap)

- `kom-alternating-bands` (sourced, LY-C1): apple —
  "Full-bleed product tiles alternating light/dark, ~one viewport each";
  cal — "Pacing alternates white → light-gray → white → product-mockup-card
  → white → dark-footer". Spot-check DESIGN.md apple (verbatim):
  "creates rhythm without borders or shadows — the color change itself is
  the divider."
- `kom-color-block-rhythm` (sourced): starbucks — "Color-block page rhythm:
  cream hero → white content → dark-green #1e3932 feature band → cream
  utility zone → dark-green footer with gold/white text"; arc, figma,
  palantir seirama.
- `kom-hero-split` (sourced): cal — "Hero 7/5 split (h1 left, app mockup
  card right)"; clay, clickhouse (7/5), claude (6/6).
- `kom-sticky-rail-split` (sourced): airbnb — "Listing detail: 2-column,
  photo/amenity left ~64%, sticky reservation card right ~32%"; dji, meta
  (~58/42).
- `kom-hero-asymmetric-40-60` (fallback-corpus): starbucks saja
  ("Hero asymmetric split 40% image / 60% content").

### Grid (7 sourced / 1 fallback / 2 gap)

- `grd-max-1280` (sourced, LY-G): 13 brand dalam konteks "max content"
  (airbnb, airtable, binance, bugatti, clay, ...). Spot-check DESIGN.md
  airbnb: "Max content width:** ~1280px centered on the homepage".
- `grd-max-1200` (sourced): 9 brand (claude, coinbase, ...).
- `grd-max-1440` (sourced): 6 brand (apple, bmw, bmw-m, ...).
- `grd-12-col` (sourced): 7 brand (bmw "single 12-column grid", theverge,
  cursor, ...).
- `grd-3-up` (sourced): 13 brand menyebut 3-column.
- `grd-6-col` (sourced, LY-G): airbnb — "6-column city-link grid".
- `grd-gutter-24` (sourced, LY-G): cal — "Gutters 24px between cards in
  3-up grids"; vercel, hp.
- `grd-max-narrow-text` (fallback-corpus): pola "cap menyempit per konteks"
  — apple 980px (teks), airbnb 1080px (listing detail); angkanya berbeda,
  jadi bukan satu angka.

### Ritme (7 sourced / 2 fallback / 2 gap)

- LY-S3 diverifikasi ulang dengan `sectionSpacingByValue` atas 134 record:
  **120px = 5 brand** (bugatti, gitbook, replit, retool, suno),
  **128px = 3** (perplexity, prisma, ramp),
  **160px = 3** (deepseek, palantir, tailwindcss),
  144px = 1 (v0 → fallback-corpus, bukan anggota tangga).
  Spot-check DESIGN.md bugatti: "(120px) between major bands, longer than
  most marketing sites because Bugatti's pages are mostly photography with
  minimal text density".
- `rit-section-96` (sourced): nilai section PALING SERING di korpus (30+
  brand: snowflake, opencode.ai, playstation, ...). Ketegangan jujur: LY-S3
  mengambil tier ≥120px untuk deal Kalimas; 96px adalah alternatif sah
  per-deal, bukan pelanggaran — jangan dirata-rata.
- `rit-section-80` (sourced): binance, bmw, posthog. Apple DIKECUALIKAN:
  80px apple adalah padding DI DALAM tile (DESIGN.md L378), bukan
  antar-section — category error yang sudah didokumentasikan Fase 23.
- `rit-mobile-collapse` (sourced) — **temuan baru, lihat § Koreksi**:
  mobile 32–64px, ~setengah desktop (9 brand).
- `rit-base-8` (sourced): unit dasar 8px; varian 4px ada (airbnb, renault).

### Tipografi (7 sourced / 0 fallback / 1 gap)

- `tip-single-family` (sourced): 73/134 brand memakai nama keluarga yang
  sama persis untuk display dan body (airbnb: "One variable font family for
  everything (Airbnb Cereal VF)").
- `tip-substitute-inter` (sourced): Inter disebut di tipografi 98/134 brand.
  CATATAN: Inter FAIL binary `overused-font` ADES — konsensus korpus ≠
  pilihan deal.
- `tip-substitute-manrope` (sourced): 8 brand, termasuk referensi terpilih
  starbucks ("substitutes Inter, Manrope, or Nunito Sans") — dasar Manrope
  di deal Kalimas.
- `tip-h1-modest` (sourced, TY berdiri): airbnb — "Homepage h1 only 28px/700
  — small by SaaS standards; photography carries visual weight"; starbucks
  — "H1 and H2 share 24px and differ only in weight and color."
  Spot-check DESIGN.md (verbatim): airbnb "The hero h1 (\"Inspiration for
  future getaways\") on the homepage is just 28px / 700"; starbucks "H1 and
  H2 share the same 24px/36px size; only weight (600 vs 400) and color
  (Starbucks-Green vs Text Black) separate them."
- `tip-body-16` (sourced): 30 brand body 16px/400 (selaras X16).
- `tip-body-17-variation` (sourced): apple + anthropic 17px (apple:
  "extra pixel gives 'reading, not scanning' pace").
- `tip-negative-tracking` (sourced): 99 penyebutan tracking; apple -0.28px
  ("Apple tight"), arc -4.33px, claude -1.5px.

### Anatomi komponen (12 sourced / 1 fallback / 9 gap)

Taksonomi dari 954 spesifikasi komponen: card 221 spec / 115 brand,
button-primary 136 / 123 brand, button-other 163 / 100, badge-pill 59 / 49,
hero-banner 48 / 43, input-field 47 / 44, button-secondary 46 / 43,
panel 14 / 14, tile 20 / 17, price 17 / 16, nav 24 / 21. Sisanya nama
per-brand (tidak ada taksonomi bersama — lihat gap).

- `ana-btn-primary-pill` (sourced): radius 9999px, 26 brand. Spot-check
  DESIGN.md apple: "rounded `{rounded.pill}` (full pill — capsule-shaped),
  padding 11px × 22px. The full-pill radius IS the brand action signal."
- `ana-btn-primary-r8` (sourced): radius 8px, 20 brand (airbnb
  button-primary 8px, padding 14px 24px).
- `ana-btn-primary-pad` (sourced): 12px 24px (12 brand) dan 8px 16px
  (11 brand).
- `ana-card-r12` (sourced): 30 brand; `ana-card-r16` (sourced): 19 brand;
  `ana-card-r0` (sourced): 11 brand (bmw, bugatti, ibm, ...).
- `ana-badge-pill` (sourced): radius 9999px, 25 brand — konsensus terkuat
  di sumbu ini.
- `ana-input-r8` (sourced): 7 brand; `ana-input-r0` (sourced): 6 brand.
- `ana-shadow-one-tier` (sourced): prinsip shadow-discipline support 55;
  airbnb "One shadow tier maximum"; apple "Exactly one shadow, reserved
  for product imagery".
- `ana-hairline-not-shadow` (sourced): 82 penyebutan "hairline" di spec
  komponen; 224 penyebutan "border".
- `ana-tile-r0` (sourced): apple, dji, renault.
- `ana-bimodal-radius` (fallback-corpus): aljazeera saja — "Bimodal radius:
  editorial imagery near-square, every control a capsule".

### Imagery (4 sourced / 3 fallback / 2 gap)

- `img-photo-carries-weight` (sourced, HR-1): 108 aturan menyebut foto/
  imagery sebagai pembawa bobot visual. airbnb — "Let photography carry
  visual weight so typography can stay modest." Spot-check DESIGN.md airbnb
  (verbatim): "the layout leans on photography (city collage, property
  cards) for visual weight".
- `img-full-bleed-hero-photo` (sourced): bmw-m/bugatti — "Anchor every page
  with full-bleed automotive photography."; coinbase.
- `img-gallery-grid` (sourced): dji — "large photo gallery left"; meta —
  "hero gallery ~58%"; framer — "home gallery 2-up".
- `img-depth-from-photo` (sourced): airbnb/apple/bmw — kedalaman dari foto
  + kontras color-block, bukan shadow chrome.
- `img-scrim-as-identity` (fallback-corpus) — **temuan baru, lihat
  § Koreksi**: deloitte. Spot-check DESIGN.md deloitte (verbatim): "Use
  `{components.hero-photographic}` (full-bleed photo + charcoal scrim) for
  every page entry; the dark scrim is what keeps `{colors.scrim-text}`
  legible."
- `img-no-scrim-grade-photo` (fallback-corpus): spacex — "no scrims, no
  gradients, no overlays. Grade the photo, not the canvas."
- `img-hero-padding-per-brand` (fallback-corpus): playstation 96px
  vertikal / 48px horizontal; mongodb 120px. Per-brand, bukan universal.

### Motion (3 sourced / 2 fallback / 2 default / 7 gap)

Sensus jujur atas seluruh teks `brands.json`: "smooth" 0, "webgl" 0,
"shader" 0, "lerp" 0, "glid" 0, "three.js" 0, "duration" 0, "600ms"/"550ms"/
"900ms" 0, "easing" 1 (soal shadow, bukan timing), "parallax" 2 (keduanya
knownGaps "out of scope"), "transition" 22, "animation" 29, "hover" 69.

- `mot-transition-033` (fallback-corpus): SATU-SATUNYA angka durasi di
  korpus — tesla "Keep all transitions at 0.33s". Spot-check DESIGN.md
  tesla (verbatim): "0.33s cubic-bezier transitions as the universal timing
  for all interactive state changes".
- `mot-hover-color-only` (sourced): lamborghini — "Don't add hover
  animations with scale or translate"; cal/claude — "Don't add hover state
  styling beyond what the system already encodes"; tesla (dontRule motion)
  searah ("interactions are color-only").
- `mot-marquee-trust-only` (sourced): marquee 12 hit, HANYA trust/logo/
  slogan — docker trust-marquee (RUN ON TRUST, 204px), figma marquee-strip
  (logo pelanggan, 36px), nerdwallet marquee-ribbon (slogan), jobright
  job-ticker (judul pekerjaan). Bukan pita harga.
- `mot-pin-scroll-media` (fallback-corpus): retool saja — "Pin copy at the
  left while scroll-media passes at the right, dimmed until it is reached."
  (spot-check DESIGN.md retool, verbatim).
- `mot-scroll-pacing-bands` (sourced): docker — scroll seperti "stacked
  sheets"; oura — "pace the scroll like chapters". Arah, bukan angka.
- `mot-kanon-550` (default-flagged): kanon ADES
  (`data/motion-policy.json`: heroMarketingEntrance [500, 600]ms, uiMax
  300ms) — BUKAN dari referensi, dicatat eksplisit sebagai default ADES.
- `mot-css-scroll-driven` (default-flagged): arah CSS native
  (`data/patterns/css-scroll-driven-progress.json`) — BUKAN bukti referensi.

### Densitas (3 sourced / 1 fallback / 2 gap)

- `den-one-accent-scarce` (sourced): accent-discipline support 36, 137
  doRules. Spot-check DESIGN.md airbnb (verbatim): "Used scarcely — most
  pages are 90% white + ink with one or two Rausch moments". Apple:
  "One accent, non-negotiable, with a dark-surface variant".
- `den-tight-inside-generous-between` (sourced): openai — "Density inside
  a section is fine — density between sections is not."; gitlab,
  nerdwallet, vercel ("large gaps + tight interior, never the other way").
- `den-card-gap-8-16` (sourced): aljazeera 8–16px, pinterest 8px,
  mydealz 8–12px ("whitespace is rationed"), airbnb 16px ("open hero,
  dense marketplace below").
- `den-whitespace-is-brand` (fallback-corpus): bugatti saja — "The
  whitespace is part of the brand."

## Konflik yang ditemukan (dicatat per brand + konteks, bukan dirata-rata)

Dari `contradictions.json` (6 kandidat, 0 terkonfirmasi — status tetap
candidate sampai manusia membaca contoh aturan):

| ID | Dimensi | Sisi A | Sisi B | Sumbu |
|---|---|---|---|---|
| CX-001 | cta-radius | pill (76 brand) | square (50) | anatomi |
| CX-002 | cta-radius | pill (76) | small-radius (29) | anatomi |
| CX-003 | gradient-use | pro-gradient (2) | anti-gradient (47) | komposisi |
| CX-004 | display-weight | light (6) | heavy (7) | tipografi |
| CX-005 | depth-shadow | no-shadow (74) | heavy-shadow (1, spotify) | anatomi |
| CX-006 | canvas-black | true-black-ok (4) | near-black-only (14) | komposisi |

Konflik tambahan dari tambang (bukan di contradictions.json):

- `kom-footer-tone`: footer putih tanpa kontras (airbnb) vs footer
  hijau-gelap (starbucks) vs footer near-black (anthropic).
- `grd-wrap-universal`: 1280 (13) vs 1200 (9) vs 1440 (6) — tidak ada satu
  angka wrap universal; wrap diturunkan per-deal (LY-G).
- `rit-section-magnitude`: section rapat 64–80px vs lapang 120–160px —
  pilihan densitas per-brand.
- `tip-body-16-17`: body 16px (30 brand) vs 17px (apple, anthropic).
- `tip-display-size-spread`: display modest 28–40px (airbnb, tesla,
  character, ollama, posthog) vs monumental 56–180px (apple, starbucks,
  anthropic, bmw-m, netlify, palantir, replicate, oura).
- `img-scrim-vs-grade`: scrim adalah identitas (deloitte) vs tanpa scrim,
  grade fotonya (spacex).

## Daftar kekosongan lengkap (29 — fail-closed, hasil sah)

### Komposisi (4)

1. Nama bentuk-halaman (monument/proof-first/narrative) — D10.
2. Kosakata token lengkap: nama field gelap sekunder + field form — A1/C4
   (nama ground/band/field adalah sintesis ADES).
3. Angka minimum galeri/FAQ — D2.
4. Marquee sebagai pita harga/janji — F-04/B-09.

### Grid (2)

5. Pemetaan grid per jenis section (showcase/refs/cases) — C-15.
6. Provenance gutter default 20px + maxLineLengthChars 68 — A7/U-02
   ("68ch"/"max-line"/"maxLine": 0 hit di korpus).

### Ritme (2)

7. Satu angka padding section mobile universal — C-04 (diperbarui: rentang
   32–64px + rasio ~setengah desktop TERBUKTI, angka tunggal tetap gap).
8. Provenance minSideGutterPx 20 + maxLineLengthChars 68 — U-02 (sama
   dengan #6, dicatat di kedua sumbu karena axis-map memetakannya ke
   RIT+GRD).

### Tipografi (1)

9. Angka bodyMinPx/labelMinPx/basePx/letterSpacingEm (17/12/0.12) +
   lantai validator bodyMin 15/labelMin 11 — A4/A6/D7b ("bodyMin" 0 hit,
   "labelMin" 0 hit, "minimum body" 0 hit). Tracking SEBAGAI fenomena
   terbukti (tip-negative-tracking); angka validator spesifik tidak.

### Anatomi (9)

10. Bentuk harga price-board vs ledger — C-08 (3 hit "ledger" semuanya
    metafora suara brand ramp, bukan bentuk komponen).
11. Sistem radius per-deal — U-03 (derivasi di `reference-deal.mjs` belum
    dikerjakan; DATA-nya kini ada di file ini — derivasi langkah berikut).
12. Preselect form + opsi "any" — U-04 ("preselect": 0 hit).
13. Taksonomi jenis kartu / cardKind — U-05 (954 komponen, nama per-brand,
    tanpa taksonomi bersama).
14. Peta id section → judul tampil (HEADLINE_KEY) — C5.
15. Kosakata bentuk section (card-grid dkk.) — D4.
16. Pengganti "signature element" — B2/D1 (dukungan tipis: posthog +
    airtable, masing-masing 1 brand).
17. three.js/magic-ui/lenis sebagai modul stack wajib — F-09.
18. Jam buka + copy pembayaran — C-06/C-16 (BY DESIGN: fakta bisnis dari
    brief, bukan keputusan desain; fail-closed = wajib dideklarasikan).

### Imagery (2)

19. Angka padding hero + besaran scrim UNIVERSAL — C-09 (diperbarui: angka
    per-brand ada — hero padding 96/120px; scrim deloitte 30–50%,
    pinterest modal 50% — angka universal tetap gap).
20. Runtime lightbox sebagai pola referensi — B-03/F-22/F-27/F-28
    ("lightbox": 0 hit; yang ada hanya galeri grid).

### Motion (7)

21. Angka durasi/easing motion secara umum — D6b ("duration" 0 hit).
22. Parallax sebagai pola — 2 hit, keduanya knownGaps "out of scope"
    (bukti ketiadaan).
23. Pengganti Lenis/OGL/three.js/shader — F-06/F-07/F-08/F-23 (0 hit
    untuk smooth/webgl/shader/lerp).
24. Marquee sebagai pita harga/janji — B-09/F-04.
25. Pin sebagai pola umum ADES — U-02 (provenance Senja R2; korpus hanya
    1 brand retool).
26. Lenis aktif di Senja — U-03 (putusan user; menghapus mengubah
    perilaku benchmark 9/10).
27. Cap heroLoadInMs 1200 / parallaxPct 10 — D6b (tanpa provenance).

### Densitas (2)

28. Angka anggaran elemen signal — 6 atau angka apa pun — C-11/D3
    (accent-discipline menopang ADANYA anggaran, bukan angkanya; 6 adalah
    kalibrasi tiga situs, bukan referensi).
29. Anggaran kata per section / words-per-window (F11w) — "words per" 0
    hit, "word count" 0 hit; cap 80 adalah kalibrasi in-repo, bukan
    referensi.

## Koreksi terhadap peta sumbu Fase 24 (temuan tambang ini)

Dua kekosongan di axis-map §2 ternyata PARSIAL, bukan total — bukti
ditemukan di `brands.json` (lalu dikonfirmasi ke `DESIGN.md`):

1. **C-04 — padding section mobile.** Axis-map: "tidak ada prinsip yang
   memberi nilai padding section mobile". Tambang ini menemukan **9 brand**
   dengan nilai eksplisit desktop → mobile: sentry 96→32–48, mastercard
   ~96–128→~48–64, ollama 88→64→48, opencode.ai 96→64→48, pinterest
   64→48→32, playstation 96→64→48, posthog 80→64→48, raycast 96→64→48,
   renault 80→40. Yang terbukti: rentang 32–64px + rasio ~setengah desktop
   (`rit-mobile-collapse`, sourced). Yang TETAP gap: satu angka universal.
2. **C-09 — scrim.** Axis-map: "tidak ada prinsip yang memberi besaran
   scrim". Tambang ini menemukan deloitte memakai scrim sebagai identitas
   hero (`img-scrim-as-identity`, fallback-corpus) + besaran per-brand:
   deloitte "full-bleed images carry a 30 – 50 % charcoal overlay",
   pinterest modal "50%-opacity scrim". Yang TETAP gap: besaran universal
   + angka padding hero universal.

Tidak ada koreksi lain: semua kekosongan lain di axis-map terkonfirmasi
masih kosong setelah pencarian (termasuk "ledger" 3 hit yang ternyata
metafora, dan "easing" 1 hit yang ternyata soal shadow).

## Catatan interface (untuk rekonsiliasi dengan Pekerja A + C)

- Bentuk file ini mengikuti **spesifikasi tugas Pekerja B**:
  `axes.<sumbu> = {values: [{value, rule, status, brands: [{brand,
  source, statement}]}], conflicts, gaps}` + `counts` per sumbu.
  Kosakata status sama dengan skema Pekerja A (`schemas/direction-v1.schema.json`):
  sourced / fallback-corpus / default-flagged / gap.
- Perbedaan bentuk (bukan konflik isi): skema Pekerja A mengatur
  **direction record** (`axisCoverage`: SATU status + SATU value per sumbu,
  `sources: [{brand, source, principle}]`). File ini adalah **aset tambang**
  (BANYAK nilai per sumbu, `brands[].statement` verbatim). Pemetaan saat
  emisi axisCoverage (Pekerja C): satu nilai per sumbu dipilih dari aset
  ini; `statement` verbatim dipakai sebagai `principle`; entri
  default-flagged diterjemahkan `source: "data/motion-policy.json"` →
  `"default:ades:motion-kanon-550"` (dan pola yang sama untuk
  css-scroll-driven) dengan `brand: "ades"`.
- Hitungan file ini (48 sourced / 11 fallback / 2 default / 29 gap) TIDAK
  bertentangan dengan direction record Kalimas Pekerja A (5 sourced / 3 gap):
  record Kalimas menilai **deal Kalimas** (anatomi/motion/densitas = gap
  karena deal itu tidak membawa nilai turunan untuk ketiga sumbu itu),
  sedangkan file ini menilai **pool bukti korpus** (ketiga sumbu itu punya
  nilai sourced di korpus — mis. `den-one-accent-scarce`,
  `mot-hover-color-only`, `ana-btn-primary-pill` — yang tersedia untuk
  direction BERIKUTNYA / keluarga kedua, bukan untuk deal Kalimas yang
  sudah beku).

## Hasil test area

`node --test test/direction-axes.test.mjs` — **10/10 PASS** (~0,25 dtk):

1. struktur: versi 1, sumber korpus, kedelapan sumbu ada
2. nilai: id unik, status sah, provenance lengkap
3. counts: konsisten dengan isi file (dihitung ulang)
4. provenance: setiap statement ditemukan di brands.json / principles.json
   / DESIGN.md
5. spot-check: 12 nilai (≥1 per sumbu) terverifikasi terhadap DESIGN.md
6. LY-S3: tangga [120,128,160] terverifikasi ulang dari korpus
7. deal Kalimas beku konsisten dengan sumbu yang ditambang (grid 1280/6/24,
   section gaps LY-S3, base 8, rhythm alternating-bands, Manrope,
   full-bleed-photo)
8. konflik: CX-* merujuk contradictions.json dengan posisi yang sama
9. gap: setiap gap punya apa + alasan; motion ≥7, anatomi ≥9, densitas ≥2
10. kejujuran korpus motion: klaim 0-hit dicek ulang dari brands.json

Full suite TIDAK dijalankan di run ini (koordinator yang menjalankan di
rekonsiliasi). Hanya test area di atas yang dijalankan.

## Penilaian jujur: sumbu mana yang masih paling kosong

1. **Motion — paling kosong secara bukti.** Korpus hampir bisu: 0 hit untuk
   smooth/webgl/shader/lerp/duration; satu-satunya angka durasi adalah
   tesla 0.33s (1 brand). Yang "terbukti" baru: hover color-only, marquee
   trust-only, scroll pacing via band — semuanya arah, bukan angka. Kanon
   550ms ADES tetap default internal, bukan turunan referensi. 7 gap.
2. **Anatomi — paling banyak gap absolut (9).** Data komponen MELIMPAH
   (954 spec) tapi itu data per-brand, bukan sistem: radius/padding/shadow
   per jenis komponen kini terpetakan (12 nilai sourced), tetapi bentuk
   harga, taksonomi kartu, preselect form, peta judul, dan kosakata bentuk
   section tetap tanpa bukti. Derivasi sistem radius per-deal adalah
   langkah berikut yang paling siap (datanya sudah ada di file ini).
3. **Densitas — paling tipis secara angka.** Arahnya kuat
   (accent-discipline support 36; tight-inside/generous-between), tetapi
   KEDUA angkanya (anggaran signal, anggaran kata) tanpa bukti referensi
   sama sekali. Sumbu ini tidak bisa di-drive oleh angka — hanya oleh
   deklarasi wajib per-deal (fail-closed).
4. **Grid — tipis di pemetaan, kuat di angka.** Angka-angka grid kuat
   (1280/1200/1440, 12 kolom, gutter 24), tetapi pemetaan grid per jenis
   section + provenance gutter 20/max-line 68 tetap kosong. Satu angka
   wrap universal terbukti TIDAK ADA (konflik, bukan gap yang bisa diisi).
5. **Komposisi / ritme / tipografi / imagery — bisa di-drive.** Keempatnya
   punya nilai sourced yang cukup untuk satu direction record, dengan
   catatan: komposisi masih kekurangan nama bentuk-halaman + kosakata
   token lengkap; tipografi kekurangan semua angka body/label; imagery
   kekurangan runtime lightbox + angka hero universal.

## Sisa / langkah berikut (bukan run ini)

- Wiring aset ini ke `deriveDeal`/`direction.mjs` (Pekerja C / langkah
  berikut) — termasuk emisi `axisCoverage` dari nilai-nilai di sini.
- Derivasi sistem radius per-deal di `reference-deal.mjs` (gap U-03 —
  datanya sudah ada di `ana-*`).
- Keluarga kedua dari brief beda, memakai pool ini sebagai bukti — baru
  di situlah kriteria sukses dua-keluarga bisa dinilai.
- Bila korpus `awesome-design-md` diperbarui, jalankan ulang
  `test/direction-axes.test.mjs`: klaim 0-hit dan hitungan LY-S3 akan
  gagal bila bukti baru muncul — itu fitur, bukan bug.
