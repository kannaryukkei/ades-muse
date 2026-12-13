# Wiring Pool Tambang ke Derivasi Deal — Fase 26 Bagian 1

**Status:** Fase 26 Bagian 1. Pool `data/direction-axes.json` (Fase 25: 61 nilai
berprovenance, 8 sumbu) di-wiring ke derivasi deal sebagai **tier bukti
ketiga**, setelah (1) referensi terpilih dan (2) korpus LY-FALLBACK.
Implementasi: `scripts/reference-deal.mjs` (helper `pool*` + tier pool di
`deriveDeal`/`deriveLayout`), threading `opts.directionAxes` di
`scripts/direction.mjs` (CLI memuat `data/direction-axes.json`).
Test: `test/direction-wiring.test.mjs`.

## Aturan prioritas (mengikat)

> Di mana jalur lama sudah punya nilai sourced, nilai lama MENANG. Pool
> dipakai sebagai sumber tambahan/fallback HANYA di mana jalur lama punya
> gap — yaitu tepat di titik jalur lama akan THROW. Tanpa pool (argumen
> `directionAxes` null/undefined/kosong) perilaku lama dipertahankan
> persis: sumbu tanpa bukti tetap THROW (fail-closed).
>
> Tiap nilai yang dipakai pool tercatat di derivation dengan id nilai pool
> + brand + sumber DESIGN.md-nya, dan di entri gabungan `ly-fallback`
> dengan notes berawalan `POOL direction-axes.json: `. Pool tidak pernah
> menimpa nilai lama, tidak pernah melonggarkan ambang (one-accent tetap
> >= 2 brand, gutter tetap >= 2 brand, tangga LY-S3 tetap kelipatan 8
> >= 120px disepakati >= 2 brand), dan tidak pernah mengarang angka.

## Titik wiring (tiap titik: terpilih -> korpus -> pool -> THROW)

| Sumbu derivasi | Nilai lama menang bila | Pool mengisi bila | Nilai pool yang dipakai |
|---|---|---|---|
| `canvas` | prinsip canvas ada di terpilih/korpus | ketiganya kosong | `kom-alternating-bands` (ritme, LY-C1) + `kom-color-block-rhythm` (kehangatan "cream hero") |
| `palette` (one-accent) | prinsip one-accent >= 2 di terpilih/korpus | < 2 | `den-one-accent-scarce` (sumbu densitas — accent-discipline; apple + binance) |
| `type` (Inter) | Inter >= 2 di terpilih/korpus | < 2 | `tip-substitute-inter` (airbnb + apple) |
| `type` (Manrope) | Manrope >= 1 di terpilih/korpus | 0 | `tip-substitute-manrope` (starbucks + cal) |
| `type` (bobot+warna) | prinsip hierarki ada di terpilih/korpus | kosong | `tip-h1-modest` (statement starbucks = prinsip yang sama) |
| `hero` | prinsip foto-memimpin ada di terpilih/korpus | kosong | `img-photo-carries-weight` (HR-1) |
| `moment` | prinsip kedalaman-dari-foto ada di terpilih/korpus | kosong | `img-depth-from-photo` |
| `layout-composition` (ritme) | pattern/prinsip ritme ada di terpilih/korpus | kosong | `kom-alternating-bands` (LY-C1) |
| `layout-grid` (lebar) | pola homepage ada di terpilih/korpus | kosong | `grd-max-1280` (homepage/marketing, LY-G) |
| `layout-grid` (kolom) | pola grid ada di terpilih/korpus | kosong | `grd-6-col` (LY-G) |
| `layout-grid` (gutter) | padding kartu disepakati >= 2 di terpilih/korpus | tidak | `grd-gutter-24` (cal + vercel + hp) |
| `layout-spacing` (tangga) | tangga LY-S3 lolos dari korpus | kosong | `rit-s3-120` + `rit-s3-128` + `rit-s3-160` |

## Angka dari pool tidak dihafal

Angka (1280, 6, 24, 120/128/160) di-parse dari field `value` nilai pool
(`poolNumericValue`) lalu DIVERIFIKASI muncul di >= 1 statement brand
nilai itu (dipindai semua kemunculan angka di statement, bukan hanya yang
pertama). Parse gagal atau verifikasi gagal -> `null` -> THROW di titik
itu. Nilai pool berstatus `fallback-corpus` (mis. `rit-s3-144`, 1 brand)
tidak pernah dipakai — hanya `sourced`. File pool tidak diubah oleh
wiring ini: wiring membaca, bukan menulis ulang aset Fase 25.

## Yang TIDAK di-wiring di run ini (dicatat jujur)

- **Hue aksen palet.** Pool tidak membawa nilai hue; hue tetap dari role
  palet kromatik `brandsData` (terpilih, lalu korpus). Bila tidak ada,
  derivasi tetap THROW — pool tidak menutup lubang ini.
- **Anatomi, motion, densitas sebagai sumbu deal.** Pool punya nilai
  sourced untuk ketiganya (anatomi 13, motion 3 sourced + 2
  default-flagged, densitas 3), dan ketiganya adalah gap di axisCoverage
  Kalimas (skor 5/8). Tetapi deal tidak punya slot untuk ketiganya, dan
  baseline Kalimas beku (`test/fixtures/kalimas-deal-baseline.json`)
  melarang penambahan field/entri apa pun pada deal + derivation Kalimas.
  Menurunkan ketiganya berarti mengubah bentuk deal — itu keputusan
  terpisah (perluas bentuk deal + bekukan ulang baseline dengan
  persetujuan operator), bukan wiring. Satu-satunya pemakaian densitas di
  run ini adalah `den-one-accent-scarce` untuk sumbu palet (prinsip
  one-accent yang sama isinya) — pemakaian lintas-sumbu itu dicatat di
  derivation, bukan disembunyikan.
- **Nilai pool `default-flagged`** (kanon motion 550ms, CSS scroll-driven)
  tidak pernah dipakai sebagai bukti derivasi — itu default ADES
  eksplisit, bukan bukti referensi.

## Kapan pool benar-benar mengubah derivasi (kejujuran)

Dengan data korpus lengkap (134 brand + `index.json`), jalur lama tidak
punya gap pada sumbu yang diturunkannya — korpus LY-FALLBACK selalu
menemukan bukti — jadi pool TIDAK PERNAH memicu di produksi hari ini.
Pool memicu bila korpus mentah tidak tersedia atau tipis: `brandsData`
null/tipis, `referenceIndex` tidak ada, atau referensi terpilih tanpa
bukti dan korpus tidak bisa dicari. Contoh konkret (test
`direction-wiring.test.mjs`): seleksi hanya todoist + `brandsData`
minimal (satu brand `x` dengan primary `#ff385c`) + tanpa
`referenceIndex` + pool -> derivasi LENGKAP (canvas, one-accent,
tipografi, hero, momen, grid 1280/6/24, tangga 120/128/160) di mana
tanpa pool derivasi yang sama THROW di canvas. Nilai-nilainya
kebetulan sama dengan Kalimas (palet `#962C3F`, grid 1280/6/24) karena
sintesisnya deterministik dari bukti yang sama isinya — yang berbeda
adalah PROVENANCE-nya (pool, tercatat di derivation).

## Klasifikasi axisCoverage untuk sumbu yang diisi pool

Entri derivasi yang diisi pool mengutip prinsip dari brand yang BUKAN
referensi terpilih, jadi `computeAxisCoverage` (`scripts/direction.mjs`)
mengklasifikasikannya `fallback-corpus` — kecuali ritme, yang tetap
`sourced` lewat aturan berdiri LY-S3 (tiap anak tangga disepakati >= 2
brand, sesuai definisi `sourced` di `docs/qa/direction-schema.md`).
Gate kelengkapan tetap lolos untuk direction yang diselamatkan pool
(skor 5/8: 5 sumbu inti terisi, 3 non-inti gap) — pool mengisi bukti,
bukan melonggarkan gate.

## Menjalankan test

```bash
node --test test/direction-wiring.test.mjs
```

Yang diuji: helper pool (parse + verifikasi + penolakan nilai
fallback-corpus / id tak ada / pool kosong); `deriveLayout` tipis
diselamatkan pool (grid + tangga + ritme dari pool, provenance
tercatat); `deriveDeal` tipis diselamatkan pool end-to-end; Kalimas
byte-identik (deal + derivation) DENGAN pool dimuat; tanpa pool /
pool kosong fixture tipis tetap THROW (fail-closed lama).

## Lanjutan Fase 27 (13 Des 2026)

Pool yang di-wiring di sini kini juga mengisi **slot deal baru**
(anatomi/motion/densitas) dan **pilihan kandidat** tiap sumbu —
lihat `docs/qa/deal-shape-v2.md` (bentuk deal v2 + re-freeze Kalimas)
dan `docs/qa/direction-choice.md` (bobot skor + tabel kandidat).
Dampak pada klaim di atas: skor gate Kalimas naik 5 → 8 dan rescue
tipis naik 5 → 8 (aturan gate tidak berubah; bukti baru dari pool) —
test di `test/direction-wiring.test.mjs` diperbarui sesuai (sumbu lama
tetap tanpa POOL; slot baru mencatat provenance pool).
