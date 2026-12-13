# Skema Direction v1 — Kontrak DNA Desain

**Skema:** `schemas/direction-v1.schema.json` (JSON Schema draft 2020-12).
**Test:** `test/direction-schema.test.mjs`.
**Contoh golden:** `test/fixtures/direction-kalimas-axis-coverage.json`
(direction Kalimas — 5 sourced / 3 gap / 0 fallback-corpus / 0 default-flagged).
**Status:** Fase 25 Pekerja A. Emisi `axisCoverage` di `scripts/direction.mjs`
masih dikerjakan Pekerja C; gate ambang diimplementasikan Pekerja C.
Skema ini mendefinisikan bentuknya — bukan emisinya, bukan gate-nya.

## Masalah yang dijawab

Audit de-Roda-Pagi (Fase 24, `~/workspace/ades-phase24/axis-map.md`,
123 item) membuktikan satu mode kegagalan: compiler jatuh ke default
(tulang Roda Pagi) pada sumbu yang **tidak diturunkan dari referensi dan
tidak dinyatakan kosong**. Sumbu yang diam-diam kosong diisi default.
Skema ini menutup lubang itu di tingkat record: setiap direction wajib
menyatakan kedudukan kedelapan sumbu — sourced, fallback-corpus,
default-flagged, atau gap — beserta provenance-nya. **Yang dilarang
adalah DIAM, bukan gap.** Gap adalah hasil sah (fail-closed), asal
dinyatakan dengan alasan.

## Kedelapan sumbu

| Sumbu | Kode | Inti? | Arti |
|---|---|---|---|
| komposisi | KOM | inti | Urutan + ritme band section, kanvas, palet |
| grid | GRD | inti | Lebar konten, kolom, gutter |
| ritme | RIT | inti | Spacing antar-section + skala spacing |
| tipografi | TIP | inti | Keluarga type, skala, bobot |
| anatomi | ANA | non-inti | Bentuk komponen (harga, form, kartu, radius) |
| imagery | IMG | inti | Hero visual + momen (foto sebagai ground) |
| motion | MOT | non-inti | Koreografi gerak (bukan runtime lib) |
| densitas | DEN | non-inti | Anggaran aksen / kepadatan elemen |

Sumbu inti = yang menentukan bentuk **TAMPAK** situs. Sumbu non-inti
menyempurnakan, bukan menentukan — Kalimas membuktikan situs bisa
judge PASS dengan ketiganya gap.

## Empat status

| Status | Arti | Syarat skema |
|---|---|---|
| `sourced` | Bukti dari referensi TERPILIH, **atau** aturan berdiri tercatat dengan kesepakatan ≥2 brand (tangga LY-S3 spacing) | `value` + `rule` string non-kosong; `sources` non-empty |
| `fallback-corpus` | Bukti hanya dari entri derivasi `ly-fallback` (referensi terpilih kosong, korpus mengisi) | sama seperti sourced |
| `default-flagged` | Nilai dari default ADES eksplisit atau katalog | `value` + `rule` string non-kosong; `sources` non-empty, tiap `source` = `default:ades:<nama>` atau `catalog:<id>` |
| `gap` | Sumbu tidak terisi | `value: null`, `rule: null`, `sources: []`, `notes` wajib memuat satu entri `reason: <alasan kekosongan>` |

Bentuk satu entri (kedelapan sumbu wajib ada; sumbu yang tidak
dideklarasikan = FAIL gate):

```json
{"komposisi": {"status": "sourced", "value": "<ringkasan nilai>", "rule": "<aturan derivasi>", "sources": [{"brand": "...", "source": "design-md/.../DESIGN.md", "principle": "..."}], "notes": ["..."]}}
```

- `source` normalnya `design-md/<brand>/DESIGN.md`. Pada
  `default-flagged`, `source` adalah `default:ades:<nama>` atau
  `catalog:<id>` dan `brand` adalah `ades` (atau nama/id entri katalog);
  `principle`-nya menuliskan default itu sendiri
  (mis. `"Default ADES: gutter 20px (nilai generik, bukan dari referensi)"`).
- `rule: null` hanya untuk `gap` — sumbu yang tidak terisi tidak punya
  aturan derivasi. Keputusan ini dicatat eksplisit (bukan deviasi dari
  interface: interface hanya menetapkan `value: null` untuk gap).
- `notes` pada `gap` wajib memuat alasan dengan awalan `reason: ` —
  itu cara skema menegakkan "gap tanpa reason → gagal" secara
  machine-checkable.

## Pemetaan derivasi → sumbu

Satu entri derivasi (`scripts/reference-deal.mjs`: `{axis, value, rule,
principles: [{principle, brand, source}], notes}`) dipetakan ke sumbu
utama berikut. Pemetaan ini mengikat untuk emisi Pekerja C:

| Sumbu derivasi | → Sumbu direction |
|---|---|
| `canvas` | komposisi |
| `palette` | komposisi |
| `palette-gate` | komposisi |
| `palette-verification` | komposisi |
| `type` | tipografi |
| `hero` | imagery |
| `moment` | imagery |
| `layout-composition` | komposisi |
| `layout-grid` | grid |
| `layout-spacing` | ritme |
| `ly-fallback` | sumbu yang disebut di notes-nya, status `fallback-corpus` |

Keputusan Fase 25: **`moment` dicatat di imagery saja.**
Moment juga menyentuh motion, tetapi untuk Fase 25 motion tetap `gap`
kecuali ada bukti koreografi (durasi, easing, trigger, koreografi
scroll) dari referensi. Lightbox-gallery adalah momen imagery —
kedalaman dari foto — bukan koreografi motion.

Catatan emisi untuk Pekerja C:

- **LY-S3 ritme adalah `sourced`, bukan `fallback-corpus`.**
  Spacing LY-S3 selalu lintas-korpus by design (bukti referensi
  terpilih tidak cukup: airbnb 64px, apple 80px DI DALAM tile,
  starbucks tanpa nilai section) — tetapi tiap anak tangga disepakati
  ≥2 brand, jadi memenuhi definisi `sourced` ("aturan berdiri tercatat
  dengan kesepakatan ≥2 brand"). `reference-deal.mjs` menegaskan hal
  yang sama ("Spacing LY-S3 selalu lintas-korpus... jadi bukan
  fallback"). Catat lintas-korpus itu di `notes` ritme.
- **`ly-fallback` membawa `principles: []`.** Entri derivasi
  `ly-fallback` tidak membawa prinsip — sumber fallback-corpus harus
  dipulihkan dari lookup korpus yang menghasilkan nilai fallback itu
  (brand-brand yang disebut di notes LY-FALLBACK), bukan dari
  `principles` entri tersebut. `sources` kosong pada fallback-corpus
  adalah FAIL skema — array `principles` yang kosong bukan alasan.
- **Satu sumbu bisa menampung beberapa entri derivasi.**
  Komposisi Kalimas menampung `canvas` + `palette` + `palette-gate` +
  `palette-verification` + `layout-composition`; `value`/`rule`-nya
  adalah ringkasan gabungan, `sources`-nya gabungan prinsip-prinsipnya.

## Klasifikasi Kalimas (acuan)

Direction `runs/de-roda-pagi-proof-3/direction/de-roda-pagi-proof-3-direction.json`
+ `test/fixtures/direction-kalimas-axis-coverage.json`:

| Sumbu | Status | Bukti |
|---|---|---|
| komposisi | sourced | canvas + palet + LY-C1 (apple/airbnb/starbucks) |
| grid | sourced | LY-G: 1280px / 6 kolom / gutter 24px (airbnb + apple) |
| ritme | sourced | LY-S3 [120, 128, 160] — lintas-korpus by design, ≥2 brand per anak tangga |
| tipografi | sourced | TY-1/2/3: Manrope, H1 = H2, bobot + warna (starbucks/airbnb) |
| anatomi | gap | 11 kekosongan axis-map §2 ANA (bentuk harga, radius, preselect form) |
| imagery | sourced | HR-1 + MO-1: full-bleed-photo + lightbox-gallery (airbnb/apple) |
| motion | gap | Tidak ada bukti koreografi; moment dicatat di imagery saja |
| densitas | gap | accent-discipline adalah arah, bukan angka (2 kekosongan §2 DEN) |

**5 sourced / 3 gap / 0 fallback-corpus / 0 default-flagged.**
Baseline deal Kalimas beku di
`test/fixtures/kalimas-deal-baseline.json` — NOL entri `ly-fallback`,
konsisten dengan 0 fallback-corpus di sini.

## Aturan ambang gate (definisi — implementasi: Pekerja C)

Gate membaca `axisCoverage` + `referenceDerivedDeal.catalogOptIn`:

1. **Sumbu inti** (komposisi, grid, ritme, tipografi, imagery) masing-masing
   WAJIB `sourced` atau `fallback-corpus`. `gap` atau `default-flagged`
   pada sumbu inti = **FAIL**.
2. **Sumbu non-inti** (anatomi, motion, densitas) boleh berstatus apa pun
   ASAL dideklarasikan dengan alasan (`gap` wajib `reason: ...`).
3. **Katalog opt-in** (`referenceDerivedDeal.catalogOptIn === true`):
   gate melaporkan status tapi TIDAK menggagalkan sumbu inti
   `default-flagged` yang bersumber `catalog:<id>` — pilihan eksplisit
   operator; design gate tahap 6 tetap menilai hasilnya.
4. **Sumbu yang tidak dideklarasikan = FAIL.** Skema menegakkannya
   lewat `required` + `additionalProperties: false` pada `axisCoverage`.

Rasional inti vs non-inti: 5 sumbu inti menentukan bentuk TAMPAK situs;
tanpanya compiler jatuh ke default (tulang Roda Pagi) — mode kegagalan
yang diaudit Fase 24. Anatomi/motion/densitas menyempurnakan, bukan
menentukan; Kalimas membuktikan situs bisa judge PASS dengan ketiganya
gap.

## Konflik antar-brand: dicatat, bukan dirata-rata

Nilai referensi yang bertentangan per brand+konteks **diizinkan** —
dengan syarat keduanya tercatat dengan provenance:

- Konflik lengkapnya hidup di `referenceLearnings.conflicts`
  (kedua sisi + brand + contoh aturan + resolusi
  "per-brand + per konteks").
- Sisi yang dipakai dicatat di `notes` axisCoverage yang bersangkutan
  (sisi mana + dari brand apa + kenapa sisi itu yang dipakai di konteks
  ini).
- Jangan pernah menggabung dua sisi jadi satu aturan universal.

Contoh (Kalimas, CX-006 canvas-black): apple membolehkan true black
(hanya untuk nav), airtable dkk. near-black-only. Kalimas memakai
near-black (`ground #211812`, bukan `#000000`) mengikuti
apple/starbucks "never pure black" — sisi apple yang tidak dipakai
tetap tercatat di `referenceLearnings.conflicts`, bukan dihapus.

## Yang TIDAK dicek skema ini

- **Kebenaran provenance.** Skema memeriksa struktur + keberadaan
  provenance (`sources` non-empty, `source`/`brand`/`principle`
  non-kosong), bukan apakah prinsip itu benar-benar ada di file
  DESIGN.md yang dikutip. Kebenaran provenance adalah kerja
  design gate / operator — skema tidak bisa membedakan kutipan asli
  dari karangan yang berformat benar. Jangan mengklaim lebih.
- **Aturan ambang gate** (§ di atas) — didefinisikan di sini,
  diimplementasikan Pekerja C.
- **Isi field lama** (`deal`/`plan`/`contractOverrides`): hanya
  keberadaan `deal.layout` (+ komposisi/grid/spacing di dalamnya)
  yang ditegakkan — itu invariant Fase 24 C-14 yang sudah live, bukan
  pengetatan baru. Nilai palet/tipe/hero/momen tidak dinilai skema.
- **Top-level record tidak ditutup** (`additionalProperties` tidak
  `false` di root): `direction.mjs` boleh menambah field record di
  masa depan tanpa memecahkan skema. Yang ditutup hanya `axisCoverage`
  dan tiap entri sumbu — karena keduanya didefinisikan baru di sini.

## Menjalankan test

```bash
node --test test/direction-schema.test.mjs
```

Test memakai validator JSON Schema subset hand-rolled (nol dependensi,
mengikuti konvensi repo — `scripts/qa-creative-contract-v2.7.mjs`):
hanya keyword yang dipakai skema ini yang didukung
(`$ref` lokal `#/$defs/...`, `type`, `const`, `enum`, `required`,
`properties`, `additionalProperties`, `minLength`, `minItems`,
`maxItems`, `minimum`, `pattern`, `items`, `contains`, `allOf`,
`if`/`then`/`else`). Test menegaskan skema hanya memakai keyword
tersebut, supaya validator dan skema tidak diam-diam berpisah.

Yang diuji: direction Kalimas + axisCoverage contoh lolos; axisCoverage
hilang → gagal; satu sumbu hilang → gagal; `sourced` tanpa sources →
gagal; `fallback-corpus` tanpa sources → gagal; `gap` tanpa reason →
gagal; `gap` dengan value non-null → gagal; `default-flagged` dengan
source bukan `default:ades:`/`catalog:` → gagal; sumbu ke-9 (tidak
dikenal) → gagal; `version` ≠ 1 → gagal; `deal` tanpa `layout` →
gagal; dua nilai bertentangan per brand+konteks lolos bila keduanya
tercatat dengan provenance.
