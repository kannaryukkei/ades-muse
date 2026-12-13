# Deal Shape v2 — slot anatomi/motion/densitas + re-freeze Kalimas (Fase 27 Bagian 4)

Tanggal: 13 Des 2026. Kode: `scripts/reference-deal.mjs`
(`deriveDealSlots`), `scripts/direction.mjs` (pemetaan sumbu +
`dealValueForAxis` + penyebaran slot ke `direction.deal`).
Test: `test/direction-choice.test.mjs` ('slot baru', 're-freeze',
'gate'), `test/direction-wiring.test.mjs` (rescue + coverage).
Lihat juga: `docs/qa/direction-choice.md` (mesin pilihan),
`docs/qa/direction-wiring.md` (pool tier Fase 26).

## Bentuk deal v2

`REFERENCE_DEAL_VERSION` 1 → 2. Deal mendapat tiga kunci baru —
HANYA bila pool tambang (`directionAxes`) dimuat. Tanpa pool, kunci
TIDAK ADA (bukan null, bukan default) — bentuk deal v1 dipertahankan
persis dan sumbu-sumbu itu tetap gap di `axisCoverage` (perilaku lama).
Jalur katalog opt-in tidak membawa slot (`deriveLayout` tidak
menurunkan slot).

```js
deal.anatomy = {
  button: { radiusPx: 9999, radius: 'pill', padding: '12px 24px' },
  card: { radiusPx: 12 },
  input: { radiusPx: 8 },
  shadow: 'one-tier',
  divider: 'hairline',
  source: 'reference-deal.mjs (pool direction-axes.json, sumbu anatomi — Fase 27)',
};
deal.motion = {
  hover: 'color-only',
  scrollPacing: 'bands',
  marquee: 'none',
  durationMs: null,   // GAP — dideklarasikan, bukan dikarang
  source: 'reference-deal.mjs (pool direction-axes.json, sumbu motion — Fase 27)',
};
deal.density = {
  accent: 'one-accent-scarce',
  rhythm: 'tight-inside-generous-between',
  cardGapPx: '8-16',
  signalBudget: null, // GAP — dideklarasikan, bukan dikarang
  source: 'reference-deal.mjs (pool direction-axes.json, sumbu densitas — Fase 27)',
};
```

Nilai di atas SAMA untuk Kalimas dan Kopi Kertajaya — sameness di sini
diterima; pembedanya adalah aksen (oxblood vs hijau — lihat
`docs/qa/direction-choice.md`). Slot dipilih lewat skor kandidat yang
SAMA dengan sumbu lama (briefFit 0 semua — tidak ada brief yang
menyebut bentuk komponen/motion/densitas; gateMargin 0 — tidak ada gate
kontras/jarak untuk sub-sumbu ini; pemenang diputus refSupport +
corpusSupport + urutan kandidat).

## Provenance per slot (nilai pool `sourced` saja)

| slot | nilai pool (id) | brand yang dikutip |
|---|---|---|
| button radius pill 9999px | `ana-btn-primary-pill` | 4 dikutip (refSupport Kalimas 2 — airbnb terpilih) |
| button padding 12px 24px | `ana-btn-primary-pad` (dipisah per padding dari statement brand: 12x24 anthropic/binance vs 8x16 ghost/sanity) | 2 per varian |
| card radius 12px | `ana-card-r12` (runner-up 16px, 0) | 3 dikutip |
| input radius 8px | `ana-input-r8` (runner-up 0) | 2 dikutip |
| shadow one-tier | `ana-shadow-one-tier` (tunggal) | airbnb + apple |
| divider hairline | `ana-hairline-not-shadow` (tunggal) | — |
| hover color-only | `mot-hover-color-only` (tunggal) | lamborghini + cal + tesla |
| scroll pacing bands | `mot-scroll-pacing-bands` (tunggal) | docker + oura |
| marquee none | `mot-marquee-trust-only` DIVETO brief (`mustNotDo: jangan marquee`) | — |
| accent one-accent-scarce | `den-one-accent-scarce` (tunggal) | airbnb + apple + binance |
| rhythm tight-inside-generous-between | `den-tight-inside-generous-between` (tunggal) | openai + gitlab + nerdwallet + vercel |
| card gap 8-16px | `den-card-gap-8-16` (tunggal) | aljazeera + pinterest + mydealz + airbnb |

corpusSupport dihitung dari brand yang DILIST di nilai pool (bukti yang
dikutip), bukan dari angka total di rule tambang. Nilai
fallback-corpus / default-flagged TIDAK dipakai sebagai nilai slot.

## Gap yang dideklarasikan (jangan mengarang)

- **Motion — durasi/easing.** Satu-satunya angka durasi (tesla 0.33s,
  `mot-transition-033`) hanya 1 brand (fallback-corpus) — tidak dipakai
  sebagai nilai sourced. Kanon ADES 550ms (`mot-kanon-550`) adalah
  default-flagged internal, BUKAN turunan referensi — tidak dimasukkan
  ke deal. `durationMs: null`.
- **Densitas — anggaran signal/kata.** Accent-discipline menopang
  ADANYA anggaran, bukan angkanya (pool gap DEN, C-11/D3). Anggaran
  kata per section (F11w 80 kata) — 0 hit di korpus (pool gap DEN,
  F11w). `signalBudget: null`.
- **Anatomi — bentuk harga + taksonomi cardKind.** Tidak ada prinsip
  yang membedakan price-board vs ledger (pool gap ANA, C-08);
  taksonomi cardKind bukan keputusan desain referensi (pool gap ANA,
  U-05).
- **Motion — pin sebagai pola umum.** `mot-pin-scroll-media` (1 brand
  retool, fallback-corpus) — bukan slot deal.

## Re-freeze baseline Kalimas (prosedur + hasil)

Prosedur (13 Des 2026, dijalankan lewat skrip `/tmp/regen-baseline.mjs`
— ephemeral, bukan deliverable):

1. Salin `test/fixtures/kalimas-deal-baseline.json` →
   `test/fixtures/kalimas-deal-baseline-v1.json` (byte-identik, `cmp`
   terverifikasi) — bentuk pra-Fase-27 disimpan agar klaim byte-identik
   tetap bisa diverifikasi.
2. Regenerasi `kalimas-deal-baseline.json` dengan MENJALANKAN
   `dealDirection` (pool dimuat) atas `runs/proof-input/brief-confirmed.json`
   — input yang sama dengan test wiring — dan menulis
   `{deal, derivation}`.
3. Verifikasi: tiap kunci deal lama + `value`/`rule`/`principles` tiap
   entri derivasi lama dibandingkan dengan v1.

Hasil — **semua nilai sumbu lama identik vs v1**:

- deal: `seed`, `attempts`, `palettePoolNote`, `palette`, `typePairing`,
  `hero`, `moment`, `layout` — byte-identik (JSON.stringify sama).
- derivation sumbu lama (10): `value`, `rule`, `principles` identik.
- Yang berubah (diharapkan — yang beku adalah NILAI sumbu lama, bukan
  format derivation): tiap entri sumbu yang punya pilihan mendapat
  `candidates` + `choice`; 2 baris notes ditambahkan (tipe: catatan
  briefFit 0; spacing: catatan tegangan 96px — 36 brand); 3 entri baru
  (`anatomy`, `motion`, `density`) disisipkan setelah `moment`;
  deal mendapat 3 kunci baru (`anatomy`, `motion`, `density`).
- Test yang mengikat ini: `test/direction-choice.test.mjs` ('re-freeze')
  + `test/reference-deal.test.mjs` (byte-identik v2) +
  `test/direction-wiring.test.mjs` (byte-identik DENGAN pool, sumbu lama
  tanpa POOL).

## Keputusan axisCoverage 5 → 8 (dicatat eksplisit — bukan diam-diam)

Slot baru adalah sumbu NON-INTI, tapi nilainya BERNILAI (sourced dari
pool) sehingga `computeAxisCoverage` — dengan ATURAN YANG TIDAK BERUBAH
(entri berprinsip yang mengutip ≥1 brand terpilih → sourced; berprinsip
tapi bukan terpilih → fallback-corpus) — mengklasifikasikan:

| sumbu | Kalimas (dengan pool) | rescue tipis (terpilih=todoist) |
|---|---|---|
| anatomi | **sourced** (prinsip pool pill/one-tier/hairline mengutip airbnb terpilih) | fallback-corpus |
| motion | **fallback-corpus** (hover/scroll dari lamborghini/cal/tesla/docker/oura — bukan terpilih) | fallback-corpus |
| densitas | **sourced** (prinsip pool one-accent/card-gap mengutip airbnb terpilih) | fallback-corpus |

Skor gate Kalimas naik **5 → 8** (5 inti sourced + anatomi sourced +
densitas sourced + motion fallback-corpus; 0 gap). Skor rescue tipis
naik 5 → 8 juga (5 inti + 3 non-inti fallback-corpus). Aturan gate
TIDAK berubah dan TIDAK dilonggarkan — yang berubah adalah BUKTINYA
(pool kini di-wiring ke deal, Fase 26 hanya meletakkannya sebagai tier
jatuh-bersama). Perubahan skor ini dicatat di sini, di docstring
`evaluateDirectionCompleteness` ("Kalimas: 8 sejak Fase 27 — dulu 5"),
dan di test ('gate' + coverage rescue). Yang dilarang — mengubah skor
tanpa catatan — tidak terjadi.

## Yang belum dikerjakan (hutang)

- **Binding compiler.** `apply-direction.mjs` hanya membaca
  palet/tipe/hero/momen/layout — slot anatomi/motion/densitas belum
  dipakai build. Compiler perlu renderer/aturan yang membaca slot ini
  (radius tombol/kartu/input, shadow, divider, hover, pacing, densitas)
  sebelum slot memengaruhi situs yang dibangun.
- **Keluarga kedua sebagai bukti beda.** Slot sama untuk Kalimas dan
  Kopi (wajar — nilainya dari pool yang sama); bukti dua-keluarga tetap
  menunggu derivasi Kopi yang board-nya disetujui + skor user.
