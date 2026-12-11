# Fase 3A — Rendered QA + keputusan H1 clamp

Repo: `kannaryukkei/ades-muse` · Head `main` **`5217b037`** (terverifikasi via `list_commits`,
commit "Phase 2: document compiler in README", 2026-12-11T05:51:17Z) · Tanggal kerja: 11 Des 2026

## Ringkas (headline jujur)

- **Situs hasil generate render-identik dengan golden pada SEMUA check yang dijalankan.**
  Setiap angka di bawah ini sama persis antara generated dan golden, termasuk kegagalannya.
- **`npm run qa:roda-pagi` secara keseluruhan: FAIL — untuk generated MAUPUN golden.**
  Penyebabnya bukan compiler: golden itu sendiri tidak lolos gate saat ini
  (3 check v2.3 component-kind + 3 check commercial). Gate TIDAK dilonggarkan;
  perbaikannya adalah keputusan Fase 3 (ubah build atau ubah gate — bukan di sini).
- **Keputusan H1 clamp: PERTAHANKAN kontrak `clamp(40px, 7vw, 84px)`.**
  Render membuktikan tidak ada cacat pada 84px (tanpa overflow, tanpa wrap,
  semua gate lolos pada kedua ukuran). Tidak ada patch kontrak/compiler —
  direktori `patches/` sengaja dibiarkan kosong, lihat §6.

## 1. Mirror repo (read-only, via GitHub connector)

Perintah: `python3 fetch-tree.py ~/workspace/ades-phase3/mirror ""`
(dari `~/workspace/ades-phase2/fetch-tree.py`, tool `get_file_contents` + `list_commits`).

- **289 file teks ter-fetch. 86 dilewati (SKIP binary). 1 FAILED.**
- Skip binary = keterbatasan connector (teks UTF-8 saja), BUKAN bukti kegagalan QA:
  4 foto Roda Pagi (`examples/roda-pagi/assets/{workshop,tools,atelier,oils}.jpg`),
  56 render PNG pola di `data/patterns/renders/`, 9 JPG fixture/test,
  8 WebP (6 contoh Nara + 2 fixture), dan 9 file teks yang ekstensinya tidak
  ada di daftar fetch (`.gitattributes`, 2× `.gitignore`, `LICENSE`,
  4× `.tsx`, 1× `.ts` — teks asli, hanya tidak ikut ter-fetch).
- FAILED: `test/fixtures/v25-motion-demo/vendor/three.core.js` ("no text") —
  satu file, tidak memengaruhi QA Roda Pagi.
- **Integritas mirror terverifikasi:** sha256 semua file Fase 2 di mirror =
  file lokal `~/workspace/ades-phase2/` (bin/ades.mjs, 5 file `src/compiler/`,
  schemas, examples, test, `staging/package.json` = `package.json` mirror).
- Log lengkap: `qa/mirror-fetch.log`. Mirror: `~/workspace/ades-phase3/mirror/`.

## 2. Regenerasi — compiler di head ini menghasilkan artifact yang di-QA

Perintah (cwd mirror):

```sh
node bin/ades.mjs build examples/roda-pagi/visual-contract.json \
  --content examples/roda-pagi/content.json -o /tmp/regen-check-3a
```

- Exit 0. **`index.html` hasil build byte-identical dengan artifact Fase 2**
  (`~/workspace/ades-phase2/generated/roda-pagi/index.html`) — jadi semua QA
  di bawah ini menguji persis output compiler di head `5217b037`.
- Laporan build: structural 134/140 (6 FAIL yang sudah diketahui: 4 gambar
  hilang di mirror + `promisesAttested=false` + extra key
  `colorRoles.signalElements` — sama seperti laporan Fase 2).
- `node --test test/compiler.test.mjs`: **9/9 pass**.

## 3. `npm run qa:roda-pagi` — perintah & angka yang benar-benar dijalankan

Tiga komponen dijalankan dari mirror (`node_modules` di-symlink dari mirror Fase 2,
Playwright 1.65.1 + axe-core 4.14.1, Chromium `chromium_headless_shell-1255` —
**Chromium live, render BENAR-BENAR terjadi**, `rendered: true` di semua `qa.json`).
Situs yang diuji adalah salinan di `qa/generated-site/` (tanpa aset) dan
`qa/generated-site-assets/` (dengan placeholder, lihat §3.1); golden diuji dengan
cara yang sama di `qa/golden-site/` dan `qa/golden-site-assets/`.

### 3.1 Placeholder gambar — metode & batasnya

Karena 4 JPG asli tidak bisa di-fetch via connector, dibuat placeholder
solid-color 1280×853 (PIL) di `*-assets/assets/` — lebar natural 1280 sama
dengan foto asli menurut `qa.json` golden yang ter-commit (2026-12-01).
Placeholder HANYA menguji geometri layout (apakah overflow/wrap hilang kalau
gambar ada); placeholder BUKAN foto asli dan tidak membuktikan kontras
teks-di-atas-foto atau feel visual. Lihat §7 untuk yang belum terverifikasi.

### 3.2 Validator kontrak — `qa-creative-contract-v2.7.mjs`

```sh
node scripts/qa-creative-contract-v2.7.mjs examples/roda-pagi/visual-contract.json
node scripts/qa-creative-contract-v2.7.mjs ../qa/generated-site/visual-contract.json
```

| Run | Hasil |
|---|---|
| Golden contract | **386/392 PASS**, exit 1 |
| Generated-site contract | **386/392 PASS**, exit 1, **check-by-check identik** (diff kosong) |

6 FAIL: 5× file gambar hilang (`hero.visualAssetPath` + `imagery[0..3]` —
artefak mirror; dengan aset ada nilainya 391/392, sesuai klaim Fase 2) dan
1× `promisesAttested=false` (**disengaja**, keputusan Fase 1: H1 adalah mood
line, bukan janji — bukan untuk di-attestasi palsu). Log: `qa/contract-validator-generated.log`,
`qa/contract-validator-gen-site.log`.

### 3.3 Rendered QA — `qa-site.mjs <site-dir> --closed-day minggu`

| Kondisi | Generated | Golden | Keterangan |
|---|---|---|---|
| Tanpa aset (mirror apa adanya) | **1 CRITICAL, 90 MAJOR, 0 MINOR** — FAIL | **identik, 1 CRITICAL, 90 MAJOR, 0 MINOR** — FAIL | Himpunan finding sama persis (diff kosong) |
| Dengan placeholder 1280×853 | **0 CRITICAL, 6 MAJOR, 0 MINOR** — FAIL | **identik, 0 CRITICAL, 6 MAJOR, 0 MINOR** — FAIL | Himpunan finding sama persis |

Rincian run tanpa aset (84 dari 90 MAJOR + 1 CRITICAL adalah artefak gambar
hilang): 4 failed-request × 10 lebar viewport (40) + 4 console-error × 10
lebar (40) + 4 image-not-loaded. CRITICAL = overflow horizontal di 320px
(offender `img`/`figure` kanan 350–352px) — **hilang sepenuhnya begitu
placeholder ada**, jadi terbukti artefak gambar hilang, bukan cacat CSS.

Rincian run dengan placeholder (angka yang bermakna):

- **Overflow: 0 di semua 10 lebar** (320, 360, 390, 640, 768, 900, 1024, 1280,
  1440, 1920). 0 failed request, 0 console error.
- **Gambar 4/4 loaded** (naturalWidth 1280). **Kontras 0 fail. Axe 0 violation.**
  Gutter ≥16px terpenuhi (brand/kicker/H1 di 20px pada 390px). Touch target 0
  gagal. Line-length 0 pelanggaran.
- **Form live 5/5 pass**: empty submit → "Belum lengkap"; invalid input;
  closed-day Minggu 2026-12-13 → ditolak "Kami tutup hari Minggu";
  open-day control Sabtu 2026-12-12 → terkonfirmasi
  "Tune-up dasar — Rp150.000, Sabtu, 12 Desember 2026"; multi-item totals pass.
- **Blocked-external run bersih** di 390px dan 1440px: hero visible, form
  present, tanpa overflow, 0 console/page error; 7 request lokal
  (index.html, 4 foto, 2 vendor GSAP).
- **Sisa 6 MAJOR — identik di golden dan generated:**
  - **3× "overlapping text" (FAQ) — FALSE POSITIVE, terbukti.** Pasangan yang
    dilaporkan adalah `<p>` jawaban di dalam `<details>` TERTUTUP vs
    `<summary>` berikutnya. Probe Playwright (`qa/probe-overlap.mjs`,
    `qa/probe-details.mjs`, `qa/probe-painted.mjs`): semua 5 `<details>`
    `open: false`; kotak `<details>` 74px hanya memuat summary; `<p>` jawaban
    menyimpan phantom `getBoundingClientRect` yang menjorok 25px ke bawah
    (tumpang tindih 8575px²); tapi `elementFromPoint` di titik tumpang tindih
    mengembalikan `<summary>`, `<p>` tidak ter-paint, dan screenshot
    `qa/faq-390.png` menunjukkan FAQ bersih tanpa tumpang tindih visual.
    Detektor qa-site hanya memfilter `display:none`/`visibility:hidden`,
    sehingga kotak phantom ini lolos. Cacatnya ada di detektor, bukan di situs
    (dan sama di golden).
  - **3× v2.3 component-kind < 5 — NYATA menurut gate saat ini, ada di golden
    juga.** Hero 4 kinds (image, gallery-figure, kicker, stat), section
    "Harga jelas sebelum sepeda disentuh." 3 kinds, section "Datang jam berapa
    saja — kecuali Minggu." 3 kinds; minimum gate 5. Ini berarti **golden
    sendiri gagal `qa-site` di head ini**. Bukan regresi compiler (compiler
    mereproduksi golden dengan setia). Perbaikan (tambah component kind ke
    section tersebut di compiler/golden, atau revisi gate) adalah keputusan
    Fase 3 — TIDAK dilakukan di sini, gate TIDAK dilonggarkan.

Log: `qa/qa-site-generated.log`, `qa/qa-site-golden.log`,
`qa/qa-site-generated-assets.log`, `qa/qa-site-golden-assets.log`;
`qa.json` masing-masing di `qa/<site>/qa/`.

### 3.4 Commercial QA — `qa-commercial.mjs <site-dir>`

| Run | Hasil |
|---|---|
| Generated + placeholder | **22/25 PASS**, 3 FAIL, exit 1 |
| Golden + placeholder | **22/25 PASS**, 3 FAIL, exit 1, **check gagal identik** |

3 FAIL (sama di keduanya):

1. Section "order" **163 kata > cap 160** (kelebihan 3 kata).
2. v2.3 (12) proof in the render: `no section matches processSection
   "Cara Booking"` — ketidakcocokan nama section antara kontrak dan checker,
   sementara gallery 4/4, FAQ 5/5, dan namedPeople memang dikecualikan oleh
   brief (dilarang mengarang nama mekanik).
3. v2.4 (16) photo dominance: **photo area terukur 0,74 dari hero** (cap < 0,5),
   sementara kontrak mendeklarasikan 0,48. Deklarasi vs pengukuran tidak cocok
   — ada di golden juga.

Yang lolos dan relevan dengan H1: v2.4 (13) "each H1 line fits one visual line
at the hero panel width" — **PASS di kedua situs**; v2.4 (14) tepat 1 loud
element = H1; v2.4 (15) signal colour 6/6 cap; v2.3 (7–11) semua PASS;
`.reveal` 21 == 21; hero asset `workshop.jpg` ter-render.
Log: `qa/qa-commercial-generated.log`, `qa/qa-commercial-golden.log`;
`qa/commercial.json` di `qa/<site>/qa/`.

## 4. Diff terstruktur generated vs golden

`qa/diff-generated-vs-golden.txt` (golden 607 baris, generated 610 baris;
SequenceMatcher: **567 baris cocok, rasio 0,932** — konsisten dengan klaim
Fase 2, 568/610, 93,1%).

Klasifikasi diff (selain format/spasi):

- **Satu-satunya diff CSS visual: baris H1 clamp** (lihat §5).
- Kicker UPPERCASE di generated vs sentence-case di golden — render identik
  via CSS `text-transform: uppercase`.
- `.facts-row` + variabel `--line` (dead code golden) dihapus; `.todo` ditambah.
- JS generik + null-guard (`nowLocal()` bukan `nowJakarta()`, guard sebelum
  listener) — perilaku sama, form 5/5 pass di kedua situs.
- Tidak ada konten/nama/harga/testimoni yang dikarang: semua kata berasal dari
  kontrak atau content pack (sesuai laporan Fase 2, terverifikasi ulang lewat
  diff ini).

## 5. Keputusan H1 clamp — PERTAHANKAN KONTRAK `clamp(40px, 7vw, 84px)`

### 5.1 Bukti render (Playwright Chromium live, `qa/measure-h1.mjs`)

Diukur pada salinan dengan placeholder (foto memengaruhi layout hero).
Setiap baris `.line` H1 = **tepat 1 visual line** (1 textRect) di semua lebar,
di kedua situs. `overflowPx = 0` di semua lebar.

| Viewport | Generated (kontrak 40px/7vw/84px) | Golden (36px/6,5vw/72px) |
|---|---|---|
| 390px | **35,1px — IDENTIK** | 35,1px |
| 640px | **52px — IDENTIK** | 52px |
| 768px | 53,76px | 49,92px |
| 1024px | 71,68px | 66,56px |
| 1280px | **84px (cap)**, H1 787,6×176,4px | **72px (cap)**, H1 675,1×151,2px |
| 1440px | **84px (cap)**, H1 787,6×176,4px | **72px (cap)**, H1 675,1×151,2px |

Catatan penting: pada ≤640px kedua clamp **tidak berlaku sama sekali** —
media query `@media (max-width:640px)` di kedua file memakai
`.hero h1{font-size:clamp(34px,9vw,52px)}` yang identik. Perbedaan hanya
berlaku di viewport ≥641px.

Pada 1280px, H1 generated (x=100, lebar 787,6) menjorok **222px ke zona foto**
(foto mulai x≈665,6) vs golden 110px. Keduanya "breaks across the seam"
seperti yang dideskripsikan `desktopComposition` kontrak; versi 84px justru
memenuhinya lebih kuat. Screenshot 1440px keduanya dilihat langsung
(`qa/generated-site-assets/qa/1440.png`, `qa/golden-site-assets/qa/1440.png`):
keduanya bersih, terbaca, tanpa overlap H1 dengan elemen lain. (CTA yang
tampak redup di screenshot adalah animasi GSAP reveal di tengah jalan saat
screenshot diambil, bukan cacat — sama di kedua file.)

### 5.2 Riwayat divergensi

- Kontrak sudah menulis `clamp(40px, 7vw, 84px)` **sejak fixture beku v1.2**
  (`test/fixtures/roda-pagi-v12.json`, v21, v2.3–v2.6); HTML golden selalu
  memakai 72px. Divergensi ini sudah tua, dan tidak ada dokumen di repo yang
  membenarkan angka 72 di atas 84 atau sebaliknya.
- `docs/compiler.md` sudah menetapkan aturannya: *"H1 scale follows the
  contract, not the golden HTML. … If the render proves the contract value
  wrong, fix the contract."*

### 5.3 Alasan keputusan

1. **Render tidak membuktikan nilai kontrak salah**: tanpa overflow, tanpa
   wrap, gate v2.4(13) lolos di kedua ukuran, screenshot 1440px bersih.
2. Mengubah kontrak menjadi 72px berarti mengubah spesifikasi agar cocok
   dengan deviasi hand-build yang tidak berdokumen — kebalikan dari arah
   contract-first Fase 2 — tanpa bukti render bahwa 84px cacat.
3. H1 adalah satu-satunya loud element (gate v2.4(14) lolos di keduanya);
   ukuran 84px yang lebih dominan selaras dengan peran itu dan dengan
   komposisi "H1 breaks across the seam" di kontrak.
4. Keputusan ini TIDAK mengubah apa pun yang sudah diverifikasi owner:
   golden HTML tidak disentuh (mengubah golden menjadi 84px adalah perubahan
   pada proof build yang sudah dinilai owner — perlu persetujuan owner,
   bukan diputuskan sepihak di sini).

## 6. Patch

**Tidak ada patch.** Karena keputusan §5 mempertahankan nilai kontrak yang
sudah dipakai compiler (`src/compiler/compile.mjs` membaca `type.scale.h1`
dari kontrak; default-nya pun sudah `clamp(40px, 7vw, 84px)`), tidak ada
perubahan kontrak maupun compiler yang diperlukan. `qa/patches/` dibiarkan
kosong dengan sengaja. Divergensi golden-vs-kontrak tetap terdokumentasi di
`docs/compiler.md` (sudah ada sejak Fase 2).

## 7. Yang belum terverifikasi (jujur)

1. **Kontras H1 di atas foto ASLI di zona seam (1280/1440px).** Placeholder
   yang dipakai solid cokelat gelap — menguntungkan teks putih. Foto asli
   `workshop.jpg` tidak ada di mirror, dan qa-site mengukur kontras H1
   terhadap panel ink, bukan terhadap foto. Di 84px, teks putih/oranye
   menutupi foto 222px lebih jauh daripada 110px di golden. Perlu cek visual
   owner/stranger dengan aset asli; bila baris putih tidak terbaca di atas
   foto asli, opsi saat itu: turunkan cap, tambah scrim, atau persempit
   `max-width` — diputuskan dengan bukti itu, bukan sekarang.
2. **QA dengan aset asli (bukan placeholder).** Semua angka "dengan aset" di
   §3 memakai placeholder 1280×853. Foto asli (naturalWidth 1280, terkonfirmasi
   dari `qa.json` golden 2026-12-01 yang ter-commit) bisa mengubah sedikit
   geometri (crop/rasio tiap foto: atelier 1280×920 di markup vs 1280×853
   placeholder) — tetapi tidak mengubah kesimpulan kesetaraan generated vs
   golden, karena keduanya diuji dalam kondisi yang sama.
3. **`promisesAttested`** — tetap FAIL yang disengaja (Fase 1). Bukan tugas
   3A untuk mengubah H1 menjadi janji atau mengubah gate.
4. **Stranger test** — masih NOT VERIFIED (gate Fase 3).
5. **3 check commercial + 3 check v2.3** yang gagal identik di golden dan
   generated (§3.3–3.4) — belum diperbaiki; memperbaikinya berarti mengubah
   build/gate, di luar lingkup 3A.
6. **Feel visual di HP asli** — semua render di atas adalah Chromium headless
   di VM, bukan perangkat nyata.

## Lampiran — file bukti di `~/workspace/ades-phase3/qa/`

- `RENDERED_QA_REPORT.md` (file ini)
- `mirror-fetch.log`, `contract-validator-generated.log`,
  `contract-validator-gen-site.log`, `regen-check.log`
- `qa-site-generated.log`, `qa-site-golden.log`,
  `qa-site-generated-assets.log`, `qa-site-golden-assets.log`
- `qa-commercial-generated.log`, `qa-commercial-golden.log`
- `measure-h1-generated.log`, `measure-h1-golden.log`
- `diff-generated-vs-golden.txt`
- `measure-h1.mjs`, `probe-overlap.mjs`, `probe-details.mjs`,
  `probe-painted.mjs`, `faq-390.png`
- `generated-site/`, `golden-site/`, `generated-site-assets/`,
  `golden-site-assets/` (salinan uji; masing-masing berisi `qa/qa.json`,
  `qa/commercial.json`, screenshot 390/1440 + aria snapshot)
- `patches/` — kosong (lihat §6)
- Mirror repo: `~/workspace/ades-phase3/mirror/` (head `5217b037`)
