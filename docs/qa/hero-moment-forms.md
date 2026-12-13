# Bentuk hero/momen alternatif — Fase 28 Pekerja A (13 Des 2026)

Konteks: Fase 27 membuat derivasi benar-benar memilih, tapi Kopi
Kertajaya eskalasi di check jarak (2/15 vs ambang 4) karena hero/momen
dijaga paksa ke `full-bleed-photo` + `lightbox-gallery` — kandidat
alternatifnya memakai id karangan (`hero-split`,
`hero-asymmetric-40-60`) yang bukan framing compiler, jadi guard
pasca-pilihan selalu melempar bila mereka menang. Tugas Pekerja A:
beri compiler + derivasi bentuk alternatif NYATA sehingga pilihan
hero/momen benar-benar bisa beda antar-brief.

Hasil singkat (angka HASIL RUN, brief + korpus nyata):

- **Hero Kopi berubah**: `editorial-asymmetric` MENANG 12 vs
  `full-bleed-photo` 9. Sumbu hero Kopi kini beda dari Kalimas.
- **Hero Kalimas tidak berubah**: `full-bleed-photo` 11 menang
  (`immersive-image` seri 11, kalah urutan kandidat).
- **Momen keduanya tetap** `lightbox-gallery` (Kalimas 11, Kopi 9);
  `horizontal-gallery` + `feature-gallery` kini DI-SKOR 7 (bukan
  dieksklusi) dan terbukti bisa menang bila referensi terpilih
  membawanya (nike → horizontal 11; dji/meta → feature 11).
- **Build Kalimas byte-identik**: rebuild hash
  `0b287fedcebec6634add22868f48326603892c730e21882a93ceb8e707b67089`
  sama persis dengan hash Fase 24 yang tercatat di
  `test/compiler.test.mjs` (86.311 byte string HTML).
- Deal Kalimas tidak berubah sama sekali (deepEqual baseline sebelum
  re-freeze); yang dibekukan ulang hanya entri derivasi hero + moment.

## Aturan baru (pengganti guard paksa)

1. Kandidat WAJIB memakai id framing/form compiler yang nyata
   (`HERO_FRAMINGS` / `MOMENT_GALLERY_FORMS` di
   `src/compiler/compile.mjs`). Id karangan dilarang.
2. Bentuk yang gagal gate DIKELUARKAN (`scores: null, total: null,
   excluded: <alasan>`), sama seperti kandidat derivasi lain
   (Inter, kanvas krem, ritme R59).
3. Guard pasca-pilihan hanya backstop: pemenang harus ada di cermin
   dukungan compiler (`COMPILER_HERO_FRAMINGS` /
   `COMPILER_MOMENT_GALLERY_FORMS` di `scripts/reference-deal.mjs`).
   `reference-deal.mjs` murni (tidak mengimpor compiler —
   `compile.mjs` menarik `compile-legacy.mjs` yang besar), jadi
   cermin ditegakkan SAMA dengan compiler oleh
   `test/hero-moment-forms.test.mjs`. Cermin meleset = test gagal,
   bukan derivasi diam-diam memakai bentuk yang tidak dirender.

## Peta bentuk hero (8 framing compiler)

| framing | status derivasi | briefFit dari | provenance |
|---|---|---|---|
| `full-bleed-photo` | di-skor (petahana) | `briefPhotoCue` (foto sebagai bukti) | HR-1: airbnb "photography carries weight", apple "UI recedes so the product speaks" |
| `editorial-asymmetric` | **di-skor, menang untuk Kopi** | `briefCopyCue` (cerita pembawa) | split 7/5–6/6: cal, claude, clay, clickhouse; asymmetric: starbucks (40/60), openai (2/3+1/3), pinterest, mastercard — `layoutPatterns` korpus, 8 brand |
| `immersive-image` | di-skor (seri dengan petahana) | `briefPhotoCue` | HR-1 + pattern `hero-photo-human-moment`: "pilih split atau immersive menurut kekuatan copy + aset" |
| `text-led` | di-skor, gate HR-1 | `briefCopyCue` | scaffold narrative compiler (`compile.mjs`: text-led hero, foto jadi band di bawah copy) |
| `monument-wordmark` | DIKELUARKAN | — | signature Senja + melanggar H1 modest |
| `evidence-strip` | DIKELUARKAN | — | hero v16 + pola Roda Pagi, loud-heavy terukur |
| `demo-led` | DIKELUARKAN | — | butuh deklarasi `hero.demo` (tidak ada di brief) |
| `interaction-led` | DIKELUARKAN | — | butuh deklarasi `hero.interaction` (tidak ada di brief) |

Gate hero per kandidat:

- **Butuh foto**: `full-bleed-photo` / `editorial-asymmetric` /
  `immersive-image` dieksklusi bila brief menyatakan tidak ada foto
  (`assets.photosAvailable: false`) — compiler merender TODO foto
  hero untuk ketiganya (`heroPhotoFigure` tanpa foto).
- **HR-1 untuk text-led**: bila foto adalah bukti kerja
  (`photoCue` 2), hero yang menaruh foto di bawah CTA dieksklusi —
  foto tidak memimpin. Bila tidak ada foto, text-led justru
  satu-satunya yang bisa dirender jujur (tanpa TODO).
- **Signature benchmark**: monument-wordmark, evidence-strip (di bawah).
- **Tanpa deklarasi**: demo-led, interaction-led — compiler merender
  kotak TODO di hero bila dipaksakan; brief tempat/ritel tidak pernah
  mendeklarasikan `hero.demo` / `hero.interaction`.

`briefCopyCue(brief)` (baru, Fase 28): 2 bila brief mendedikasikan
section cerita (`cerita`/`tentang`/`kisah` di `features.sections`)
atau kata cerita/narasi/kisah/story di
feeling/aestheticRisk/loadBearingIdea/thesis; 0 selain itu. Hanya
sisi "suka" — `stanceAgainst` ("tanpa cerita" yang dilawan) tidak
dihitung. Kopi 2 (section `cerita`), Kalimas 0.

## Peta bentuk momen (3 momen terikat + 2 dieksklusi)

| momen | bentuk galeri | status | briefFit dari | provenance |
|---|---|---|---|---|
| `lightbox-gallery` | `lightbox-grid` | di-skor (petahana) | `briefPhotoCue` | MO-1: airbnb depth from photography, apple one shadow for product imagery |
| `horizontal-gallery` | `horizontal-scroll` | **di-skor** (Fase 27 dieksklusi) | jumlah foto ≥ 4 → 2; cue foto → 1 | pattern `horizontal-scroll-gallery` (render + ukur terverifikasi) + rail horizontal-scroll nike di korpus |
| `feature-gallery` | `feature-grid` (BARU) | **di-skor** | `briefPhotoCue` | dji "large photo gallery left" + meta "hero gallery ~58%" (`layoutPatterns` korpus) |
| `scroll-progress` | — (tanpa binding) | DIKELUARKAN | — | momen v13 + chrome, bukan MO-1 |
| `scrollytelling-process` | — (bukan galeri) | DIKELUARKAN | — | momen proses Arunika; mengikatnya ke galleryForm = category error |

`feature-gallery` adalah bentuk momen baru Fase 28: renderer
`renderGalleryFeatureGrid` di `compile.mjs` (satu foto utama
merentang penuh `grid-column:1/-1` inline + grid pendukung, semua
`<a class="pswp-link">` lightbox) + entri `MOMENT_GALLERY_FORMS`
`'feature-gallery': 'feature-grid'`. Tanpa CSS baru (span inline di
renderer, area CSS/scaffold tidak disentuh; bila suatu saat ada class
`.figures-feature`, ganti inline style dengan class itu). Mengikat
binding C-18 + script lightbox yang sama dengan `lightbox-grid`.

`gallery-grid` (pool `img-gallery-grid`) TETAP BUKAN kandidat momen —
koreksi Fase 27 dipertahankan: itu pola LAYOUT galeri, bukan momen
orkestrasi; menaikkannya jadi kandidat adalah category error.
`mockup-grid` juga tidak jadi momen: bentuk galeri untuk screenshot
(mockup device), tidak jujur untuk foto (`whenNotToUse` pattern
`photoswipe-lightbox-gallery`).

## Keputusan eksklusi benchmark (beralasan)

Fase 27 mengeksklusi berdasarkan **kesamaan id dengan benchmark**.
Aturan itu terbukti terlalu luas: ia akan melarang `full-bleed-photo`
juga (framing Roda Pagi di `data/direction-catalogs.json`) — padahal
itu petahana yang dibangun sistem di atasnya. Aturan yang benar
adalah **kekuatan identitas**: apakah bentuknya MEMBAWA identitas
benchmark, atau komposisi generik yang kebetulan pernah dipakai
benchmark? Hero adalah identitas layar pertama, jadi eksklusi hero
lebih ketat daripada momen galeri mid-page.

### TETAP dieksklusi

- **`monument-wordmark` (Senja)** — wordmark raksasa ADALAH identitas
  Senja (26vw), dan melanggar aturan H1 modest (HR-1/TY). Dua alasan
  independen; tidak ada versi generiknya.
- **`evidence-strip` (v16 + Roda Pagi)** — hero v16 persis, polanya
  dari Roda Pagi (keluarga yang dinilai user ~5–6), dan file
  pattern-nya sendiri (`data/patterns/hero-evidence-strip.json`)
  mengukur hero loud-heavy: 13 elemen keras di atas lipatan, "7/10
  (passes) rather than 8/10". Ragu → fail-closed, sesuai instruksi.
  Fakta-faktanya sendiri tidak hilang: baris `heroFacts` tetap
  dirender framing lain; yang dieksklusi hanya BENTUK strip-nya.
- **`scroll-progress` (v13)** — progress bar adalah chrome, melawan
  MO-1 (kedalaman dari foto, bukan chrome), dan tidak punya binding
  galeri. Tiga alasan.
- **`scrollytelling-process` (Arunika)** — momen proses sticky,
  bukan momen galeri. Mengikatnya ke `galleryForm` adalah category
  error yang sama dengan `gallery-grid`.

### BOLEH jadi kandidat (komposisi generik, identitas tidak disalin)

- **`editorial-asymmetric`** — komposisi split/asymmetric dipakai 8
  brand korpus (cal/claude/clay/clickhouse 7/5–6/6;
  starbucks/openai/pinterest/mastercard asymmetric), jauh melampaui
  Arunika. Identitas Arunika menurut pattern
  `hero-photo-human-moment` adalah charcoal copy field + foto
  full-height ber-gradien + proof badge + palet/tipe/copy spesifik —
  renderer compiler tidak mereproduksi gradien/badge itu, dan
  palet/tipe/copy/foto datang dari deal (Kopi: hijau daun, Manrope,
  copy + foto Kopi). Catatan jujur: renderer-nya memang renderer yang
  sama dengan yang merender hero Arunika — itu sifat compiler (semua
  framing berbagi renderer); yang membedakan adalah isi deal-nya.
- **`immersive-image`** — komposisi foto-led generik (foto 70vh, copy
  rendah menempel). Signature Senja v41 menurut pattern yang sama
  adalah wordmark yang terjalin dengan foto, bukan foto
  immersive-nya; renderer immersive tidak punya elemen wordmark.
- **`horizontal-gallery`** — bentuk scroll-snap generik (tanpa JS,
  caption bernomor); pattern-nya terverifikasi dari demo lokal +
  pelajaran implementasi Senja v41, dan nike membawa rail
  horizontal-scroll di korpus. Yang dipakai v16 adalah BENTUKNYA
  (galeri screenshot Roda Pagi sebagai bukti produk), bukan
  identitasnya — palet/tipe/copy/foto deal berbeda. Implementasi
  benchmark yang khas (GSAP pinned scrub, panel bernama Senja)
  TIDAK dirender compiler; komentar renderer sendiri menyebut pinned
  scrub sebagai "alternatif yang lebih berat, bukan default".

## Skor kandidat (hasil run)

Format (briefFit, refSupport, corpusSupport, gateMargin), total =
3·briefFit + 2·refSupport + corpusSupport + gateMargin.

### Hero

| kandidat | Kalimas | Kopi |
|---|---|---|
| full-bleed-photo | **11** (2,2,1,0) | 9 (2,1,1,0) |
| editorial-asymmetric | 4 (0,1,2,0) | **12** (2,2,2,0) |
| immersive-image | 11 (2,2,1,0) seri, kalah urutan | 9 (2,1,1,0) seri |
| text-led | DIKELUARKAN (HR-1) | DIKELUARKAN (HR-1) |
| monument/evidence/demo/interaction | DIKELUARKAN (gate) | DIKELUARKAN (gate) |

### Momen

| kandidat | Kalimas | Kopi |
|---|---|---|
| lightbox-gallery | **11** (2,2,1,0) | **9** (2,1,1,0) |
| horizontal-gallery | 7 (2,0,1,0) | 7 (2,0,1,0) |
| feature-gallery | 7 (2,0,1,0) | 7 (2,0,1,0) |
| scroll-progress / scrollytelling | DIKELUARKAN | DIKELUARKAN |

### Bukti winnable (bukan pajangan)

- `editorial-asymmetric` **menang untuk Kopi** (12 vs 9) — brief
  cerita + referensi pertama membawa buktinya.
- `horizontal-gallery` **menang 11 vs 7** bila referensi terpilih
  membawanya (seleksi nike).
- `feature-gallery` **menang 11 vs 7** bila referensi terpilih
  membawanya (seleksi dji / meta).
- `text-led` **menang** sebagai satu-satunya yang bisa dirender bila
  brief tanpa foto (bentuk foto dieksklusi gate).
- `immersive-image` **seri persis** dengan petahana (11/11, 9/9) dan
  kalah tie-break urutan kandidat. Ini satu-satunya alternatif yang
  belum bisa menang telak: ia berbagi keluarga bukti HR-1 yang sama
  dengan `full-bleed-photo` (briefFit/carriers/korpus identik) dan
  brief saat ini tidak membawa sinyal yang membedakannya (kekuatan
  satu foto hero / asset strength menurut pattern-nya). Bukan
  pajangan (skornya sama dengan pemenang), tapi butuh dimensi bukti
  baru untuk menang — dicatat sebagai gap, bukan dipalsukan dengan
  urutan kandidat atau gateMargin karangan.

## Bukti render + gate

`test/hero-moment-forms.test.mjs` (11 test, semua lolos):

- Cermin `reference-deal` sama dengan compiler
  (`HERO_FRAMING_IDS`, `MOMENT_GALLERY_FORMS`, tiap momen punya
  renderer di `GALLERY_FORMS`).
- Tiap framing hero yang di-skor dirender compiler dari kontrak
  Kalimas (penanda `hero-framing-<id>`, tanpa TODO di hero).
- Tiap bentuk momen dirender lewat binding C-18 (momen di-deal,
  `galleryForm` section dihapus): penanda bentuk + caption + tanpa
  TODO; `feature-grid` tepat satu figure `grid-column:1/-1`.
- Momen bertentangan dengan `galleryForm` section → build gagal;
  momen tak dikenal → build gagal (fail-closed C-18 tetap).
- Gate mengeksklusi bentuk yang gagal (scores null + alasan) untuk
  Kalimas, Kopi, dan brief tanpa foto.
- Skor Kalimas/Kopi persis seperti tabel di atas; winnable
  horizontal/feature/text-led dibuktikan dengan derivasi nyata.

## Kalimas tidak berubah (bukti)

- Deal Kalimas deepEqual baseline sebelum re-freeze (hero
  `full-bleed-photo`, momen `lightbox-gallery`, palet/grid/spacing
  sama). Re-freeze fixture hanya mengubah entri derivasi hero +
  moment; 11 sumbu lain sama persis.
- Rebuild CLI kontrak Kalimas: sha256
  `0b287fedcebec6634add22868f48326603892c730e21882a93ceb8e707b67089`
  — sama dengan hash sebelum perubahan dan hash Fase 24 yang
  tercatat di `test/compiler.test.mjs`.

## Penilaian jujur: alternatif nyata atau teater?

**Nyata untuk hero, nyata-tapi-belum-menang untuk momen Kopi.**

Hero: Kopi benar-benar berganti bentuk karena brief-nya (cerita
pembawa) dan referensi pertamanya (starbucks asymmetric) — bukan
karena ambang diturunkan atau skor dikarang. Mekanismenya umum:
brief foto-bukti tanpa cerita (Kalimas) tetap full-bleed; brief
cerita (Kopi) jadi editorial; brief tanpa foto jadi text-led.

Momen: horizontal + feature adalah kandidat sungguhan yang di-skor
dengan provenance dan terbukti bisa menang, tapi untuk seleksi
Kalimas/Kopi lightbox masih menang jujur (referensi terpilih tidak
membawa bukti horizontal/feature). Konsekuensinya jarak Kopi naik
dari 2 menjadi 3 sumbu (aksen + grid + hero), **masih di bawah
ambang 4** — momen yang berbalik untuk Kopi butuh seleksi referensi
yang membawa bukti galeri alternatif, atau dimensi briefFit momen
baru; memaksanya sekarang berarti mengarang skor. Itu keputusan
koordinator/pekerja lain, bukan dilonggarkan di sini.

Sisa teater yang diakui: `immersive-image` seri selamanya dengan
petahana pada bukti saat ini (butuh sinyal asset-strength di brief),
dan `demo-led`/`interaction-led` selalu dieksklusi sampai ada field
brief untuk deklarasinya. Keduanya tercatat di derivation dengan
alasan, bukan disembunyikan.
