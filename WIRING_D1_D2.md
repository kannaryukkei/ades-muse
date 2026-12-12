# Wiring D1 + D2 — Fase 15 Bagian C, Pekerja 1

**Clone:** `~/workspace/ades-phase15c/work-w1`, head `6d9b6fb7`
(Pilot 1 v9 live). **Tidak ada push ke GitHub** — wiring lokal + patch.
**Patch:** `~/workspace/ades-phase15c/patches/w1-d1-d2.patch`
**Tanggal:** 12 Desember 2026. **Status:** selesai; suite penuh tanpa regresi.

## Ringkasan

| Tahap | Pemenang (putusan user 12 Des ~16:45) | Yang di-wiring | Hasil di v9 |
|---|---|---|---|
| D1 arah desain | taste-skill (+ veto anti-default frontend-design) | deal palet/hero/momen + histori + apply ke kontrak + veto V1–V8 | Deal: momen `lightbox-gallery` (palet/hero/tipe dipatok brief). Veto **FAIL 4** (V4, V5, V6, V8) |
| D2 pola & token UX | ui-ux-pro-max-skill | token DTCG 3 lapis + kontras dihitung + cek X01–X31 + wiring compiler minimal | Token OK (6 primitif). UX-rules **23 pass / 2 fail (X16, X21) / 4 warn / 2 na** |

## 1. D1 — Arah desain

### Cara memanggil

```bash
# Deal arah dari brief atau kontrak (tulis <dir>/<slug>-direction.json)
node scripts/direction.mjs <brief.json|visual-contract.json> \
  [--seed <n>] [--pin-palette|--pin-hero|--pin-type|--pin-moment <id>] [--out <dir>]

# Terapkan arah ke kontrak (tulis kontrak baru; gagal = tidak menulis)
node scripts/apply-direction.mjs <contract.json> <direction.json> \
  [--out <contract-baru.json>] [--sections-order "a,b,c"]

# Veto anti-default atas situs hasil build (tulis <site>/qa/anti-default.json)
node scripts/qa-anti-default.mjs <site-dir>
```

### Yang di-wiring (dan buktinya)

- **Mekanisme penghasil perbedaan** (bukan selera): deal acak dari
  `data/direction-catalogs.json` (5 palet, 4 pasangan tipografi, 8 hero,
  6 momen — benih ADES sendiri dari kontrak/pola repo, **bukan** salinan
  palet taste-skill) + histori `data/direction-history.json`
  (tuple `palet|hero|momen`; deal yang menabrak di-deal ulang, maks
  50 percobaan) + `uniquenessReview` (vonis V1/V2 atas palet yang di-deal).
- **Arah menjadi input kontrak, bukan laporan:** `apply-direction.mjs`
  mengubah token palet, `type.families`, `hero.framing`, dan menambah
  kunci top-level `moments`; `palette.contrast` **dihitung ulang** —
  pasangan di bawah ambang tidak dideklarasikan, dicatat di
  `directionApplied.droppedContrastPairs`. Kontrak hasil merge divalidasi
  (`validateContract`); gagal = tidak ada file ditulis.
- **Sumbu yang dipatok brief/kontrak TIDAK di-deal ulang** (keputusan
  ADES, duel D1 §2.2.7). V1/V2 pada palet yang dipatok brief adalah
  `warn` (diagnosis), tidak pernah fail — "the brief's own words
  always win".
- **Veto anti-default** (`data/anti-default-veto.json`): V1–V8.
  V4/V5/V6/V8 fail (keputusan build); V1/V2/V7 warn; V3 warn bila ≥2
  sinyal, fail bila 3. Detektor kartu identik hanya menghitung
  elemen card-like (`<article>`/`<blockquote>`/class card|case|quote|
  testimonial|plan|pricing|tile|panel) — baris ledger bukan kartu
  (ditemukan live 12 Des: versi pertama menandai 13× baris ledger).
- **Hasil di v9:** deal kind=service, palet/hero/tipe dipatok,
  momen `lightbox-gallery` (seed 42, attempts=1; tanpa seed, deal
  pertama `live-demo-iframe` menabrak histori → deal ulang, attempts=2).
  Apply atas kontrak v9: **102/102 validator checks pass**,
  15 pasangan kontras lolos, 10 di bawah 3:1 dicatat, momen direkam.
  Veto: **FAIL 4** — 3 kartu testimoni identik + 3 kartu studi kasus
  identik (V4), 22 selector eyebrow all-caps + meta "A · B · C" + label
  "WORD —" (V5), numeral kepala section 01/02/03 yang bukan urutan
  (V6), 34 reveal tersebar (V8). Warn V1/V2/V7, pass V3.

### File D1

`scripts/direction.mjs`, `scripts/apply-direction.mjs`,
`scripts/qa-anti-default.mjs`, `scripts/qa-direction-shared.mjs`,
`data/direction-catalogs.json`, `data/direction-history.json`,
`data/anti-default-veto.json`, `docs/qa/direction-procedure.md`,
`test/direction.test.mjs`, `test/qa-anti-default.test.mjs`,
`test/fixtures/d1d2/` (stage helper + fixture bersih/ceroboh).

## 2. D2 — Pola & token UX

### Cara memanggil

```bash
# Bangun token dari kontrak (tulis tokens.json + tokens.css)
node scripts/tokens.mjs <contract.json> [--out <dir>]

# Cek drift token terhadap kontrak (exit 1 bila drift)
node scripts/tokens.mjs <contract.json> [--out <dir>] --check

# Build dengan token sebagai sumber kebenaran
node bin/ades.mjs build <contract.json> --content <content.json> \
  --tokens <tokens.json> -o <site-dir>

# Cek aturan UX (tulis <site>/qa/ux-rules.json)
node scripts/qa-ux-rules.mjs <site-dir> [--tokens <tokens.json>] [--no-render]
```

### Token (3 lapis + DTCG)

- **primitive:** setiap token kontrak, verbatim. **semantic:** satu
  token per peran sebagai referensi DTCG (`{color.primitive.ink}`),
  bukan salinan hex — text/muted dipilih BERDASARKAN KONTRAS, bukan
  nama peran (teks utama v9 adalah ink, token brand-role, 16.23:1 di
  atas paper; muted adalah steel, 5.70:1 — memilih dari token
  text-role saja membuat muted = white, 1.12:1, dan build gagal;
  ditemukan live 12 Des). **component:** pemetaan tetap ADES
  (button-primary, link, heading, body-text, caption, header, hero,
  card, input, focus-ring). **light:** primitif yang sama, peran
  di-remap (background = token paling terang, text = paling gelap).
- **Kontras dihitung, bukan diklaim:** tiap pasangan yang diklaim
  kontrak diverifikasi ulang (selisih > 0.05 atau di bawah ambang =
  gagal, tidak menulis). Pasangan semantik + tema terang diverifikasi
  terpisah — tema terang tidak pernah diasumsikan dari tema gelap.
- **Derivasi tema terang adalah ADES, bukan pro-max** (algoritma
  persis `_derive_light_palette` tidak diekstrak audit — tercatat di
  file token dan di `docs/qa/token-compiler-spec.md`).
- **Tidak ada skala radius** — tidak ada kontrak yang mendeklarasikan
  radius; generator tidak mengarangnya.
- **Katalog aturan:** `data/ux-rules.json` — **240 aturan**, bukan 141.
  Audit menghitung 141 dari `ux-guidelines.csv` saja; `quick-reference.md`
  (komit `24355cfc`, diverifikasi lewat skilld.dev) juga menggabungkan
  `app-interface.csv` (aturan map-*, chip-*, WCAG 2.2). Per kategori:
  25/17/19/13/18/17/25/41/26/39. Discrepancy ini item terbuka — jangan
  klaim "141" sampai dibandingkan baris-per-baris. Dari 240, 38 entri
  terimplementasi sebagai X01–X31; sisanya manual/na/kondisional di
  katalog.
- **Hasil token di 5 kontrak contoh:** semua OK (v9 6 primitif;
  pangkas-senja 7; arunika 8 — `on-signal` arunika memakai token
  khusus `amber-ink`, 8.41:1). File kanonik `data/ux-tokens.json`
  (+ `data/ux-tokens.css`) digenerate dari kontrak v9.

### Compiler wiring (minimal, jalan)

- `compileContract(contract, content, { tokens })`:
  `cssFor(contract, options)` memakai lapisan primitive token file
  untuk variabel `:root` palet dan **THROW** pada mismatch apa pun
  (token hilang, hex berbeda, primitif berlebih). Tanpa
  `options.tokens`, output **byte-identical** (terverifikasi: build v9
  default vs `--tokens data/ux-tokens.json` menghasilkan `index.html`
  identik; token yang diubah `#000000` → build gagal exit 1).
- `bin/ades.mjs build --tokens <tokens.json>`: flag baru.
- Hutang (lihat `docs/qa/token-compiler-spec.md`): `--c-*` semantik
  masih dari `themeFor()`, bukan dari `tokens.semantic`; tidak ada
  pembacaan `tokens.json` default; `contract.moments` belum dirender;
  derivasi tema terang ADES; tanpa radius.

### Cek X01–X31

38 entri terimplementasi; severity mengikuti prioritas katalog
(CRITICAL/HIGH → fail, MEDIUM/LOW → warn). Dua kalibrasi
terdokumentasi: X25 lolos bila viewport `width=device-width` ada
(browser modern sudah menghapus delay 300ms); X28 warn (bukan fail)
bila ada ≥2 breakpoint sistematis tapi tidak mencakup 375/1440 —
set kanonik adalah contoh ("mis."), bukan mandat. X08/X14/X16 diukur
render di Playwright 390×844; bila browser tidak jalan, ketiganya
`not_verified` — tidak pernah lolos diam-diam.

**Hasil di v9 (salinan `/tmp`, `tokens.json` dari `data/ux-tokens.json`):**
23 pass, 2 fail, 4 warn, 2 na — exit 1.

| Fail | Bukti |
|---|---|
| X16 readable-font-size | font body 14–15px di 17 elemen pada 390px (ledger-desc 15px, example-note 14px, footer 15px) — di bawah batas 16px |
| X21 spacing-scale | 28 nilai bukan kelipatan 4pt (10/14/18/22px: `.btn`/`.cta` padding 12px 22px, `.hero-facts` gap 10px, `.hero-cta` gap 14px, …) |

Warn: X17 (PNG tanpa WebP/AVIF/srcset, lazy OK), X20 (2 aturan
komponen pakai hex mentah: `.error-panel` `#FDECE4`,
`.confirm-panel` `#EAF3E8`), X28 (breakpoint hanya 640/860),
X30 (3 durasi: 250/300/500ms). Na: X23/X24 (tidak ada `<form>` —
aturan `.field`/`.opt-grid` di CSS adalah scaffold mati).

### File D2

`scripts/tokens.mjs`, `scripts/qa-ux-rules.mjs`,
`data/ux-rules.json`, `data/ux-tokens.json`, `data/ux-tokens.css`,
`src/compiler/compile.mjs` (`cssFor`, `compileContract`),
`bin/ades.mjs` (flag `--tokens`), `docs/qa/token-compiler-spec.md`,
`test/tokens.test.mjs`, `test/qa-ux-rules.test.mjs`.

## 3. Dokumen pengecualian tertulis

**`docs/qa/fictional-examples-exception.md`** — diputuskan user
12 Des ~16:45: contoh fiktif ber-label
**"Contoh — ilustrasi, bukan klien nyata"** DIIZINKAN; bukti karangan
tanpa label tetap FAIL; larangan absolut hallmark Floor 8 +
taste-skill "No invented proof" TIDAK diadopsi mentah-mentah —
pengecualian ini yang berlaku. Implementasi QA-nya sudah ada di W2
(`scanInventedProof` di `scripts/qa-review-shared.mjs`); dokumen ini
merujuknya, bukan menentangnya. Contoh live v8 (3 testimoni + 3 studi
kasus fiktif) memakai label ini.

## 4. Pengujian

### Test baru: 30/30 hijau

`node --test test/direction.test.mjs test/qa-anti-default.test.mjs test/tokens.test.mjs test/qa-ux-rules.test.mjs`
— 30 pass, 0 fail. Mencakup: deal deterministik + pin + histori
menabrak, `uniquenessReview` V2 pada palet vermilion, `recomputeContrast`,
`applyDirection`, veto fixture bersih/ceroboh/v9 nyata, token build +
drift + CLI, compiler byte-identical + mismatch throw, X-check
fixture bersih/ceroboh (15 fail yang diharapkan), X12/X27 negatif,
CLI `--no-render` + rendered (X08/X14/X16 pass di 390px).
Fixture di `test/fixtures/d1d2/` (`clean`/`sloppy` + kontrak
`clean`/`sloppy` + stage helper mengikuti pola W2 `d3d6/stage.mjs`).

### Suite penuh: 315 pass / 7 fail — tanpa regresi

- Baseline (sebelum wiring, dengan node_modules): **285 pass / 7 fail**
  (`/tmp/w1-baseline2-test.log`).
- Sesudah wiring: **322 test, 315 pass / 7 fail** (`/tmp/w1-final-test.log`).
- Ke-7 fail **identik** dengan baseline (semua di
  `qa-creative-contract` version-gate v2.1/v2.2 + satu regresi WCAG
  4.497:1, pre-existing): integrasi `--v23` NOT_APPLICABLE, terima
  kontrak v2.1, tolak v2.1 + cta, regresi 4.497:1, terima kontrak
  v2.2 (245 checks), tolak v2.2 schemaVersion flip, tolak v2.2 CDN
  tak dideklarasi. **+30 test baru, semuanya hijau, 0 regresi baru.**

### node --check

Semua file baru/ubah lolos `node --check` (12 file: 6 script,
`compile.mjs`, `bin/ades.mjs`, 4 test, stage helper).

## 5. Tumpang tindih dengan patch W2 (penggabungan)

| Area | W1 (patch ini) | W2 | Catatan gabung |
|---|---|---|---|
| `package.json` | script `direction`, `direction:apply`, `tokens`, `qa:anti-default`, `qa:ux-rules`, `qa:direction` | script D3–D6 | **Keduanya menyentuh file ini** — gabungkan blok script, jangan timpa satu dengan yang lain |
| `CHANGELOG.md` | entri "Fase 15C D1–D2" di atas "Fase 10" | entri D3–D6 | Gabungkan kedua entri; urutan kronologis |
| Shared helpers | `scripts/qa-direction-shared.mjs` (D1/D2) | `scripts/qa-review-shared.mjs` (D3–D6) | **Unifikasi saat merge** menjadi satu modul; script D1/D2 di-point ulang. Sampai saat itu keduanya self-contained |
| X20 vs F01 | X20: CSS hasil build tidak pakai hex mentah di luar `:root` | F01: kontrak mendeklarasikan token | Hal berbeda — keduanya tetap jalan |
| X30 vs M09 | X30: satu durasi untuk semua (warn) | M09: kebijakan motion | D6 yang berwenang atas motion; X30 hanya memeriksa keseragaman |
| V8 vs M09 | V8: veto reveal tersebar (fail) | M09: audit motion | Tahap/purpose berbeda (veto arah vs cek motion) |
| Exception doc | `docs/qa/fictional-examples-exception.md` (dokumen) | `scanInventedProof` (implementasi) | Dokumen merujuk implementasi W2; jangan duplikasi logika |

## 6. Hutang / yang masih kurang

1. `contract.moments` dicatat di kontrak tetapi belum ada renderer
   compiler yang membacanya (D1) — momen memengaruhi arah, bukan
   output build, sampai renderer ditulis.
2. `--c-*` semantik (`--c-bg`, `--c-text`, …) masih dari `themeFor()`,
   bukan dari `tokens.semantic` (D2).
3. `bin/ades.mjs build` tidak membaca `tokens.json` secara default —
   operator harus menyebut `--tokens` eksplisit (atau putuskan
   sebaliknya dan catat).
4. Derivasi tema terang adalah ADES, bukan `_derive_light_palette`
   pro-max (algoritma persisnya belum diverifikasi).
5. Tanpa skala radius — butuh deklarasi radius di kontrak dulu.
6. Discrepancy hitungan aturan: audit 141 vs katalog 240 — belum
   dibandingkan baris-per-baris (`ux-guidelines.csv` vs
   `quick-reference.md`).
7. Section order tidak di-deal D1 (sengaja — operator-supplied saja).
8. `data/direction-history.json` masih benih 2 entri; entri baru
   ditambah dengan `--record` saat halaman baru dibuat.
9. Veto V7 hanya warn (skill tidak berkata elemen mana yang
   dipertahankan — penilaian operator).

## 7. Daftar file (patch)

Diubah: `CHANGELOG.md`, `bin/ades.mjs`, `package.json`,
`src/compiler/compile.mjs`.
Baru: `data/anti-default-veto.json`, `data/direction-catalogs.json`,
`data/direction-history.json`, `data/ux-rules.json`,
`data/ux-tokens.json`, `data/ux-tokens.css`,
`docs/qa/direction-procedure.md`,
`docs/qa/fictional-examples-exception.md`,
`docs/qa/token-compiler-spec.md`, `scripts/apply-direction.mjs`,
`scripts/direction.mjs`, `scripts/qa-anti-default.mjs`,
`scripts/qa-direction-shared.mjs`, `scripts/qa-ux-rules.mjs`,
`scripts/tokens.mjs`, `test/direction.test.mjs`,
`test/qa-anti-default.test.mjs`, `test/qa-ux-rules.test.mjs`,
`test/tokens.test.mjs`, `test/fixtures/d1d2/` (stage.mjs,
clean/sloppy contract + HTML), laporan ini.
`examples/` tidak disentuh (semua uji v9 di salinan `/tmp`).
