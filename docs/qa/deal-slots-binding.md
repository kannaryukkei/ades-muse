# Binding Slot Deal ke Compiler — anatomi/motion/densitas (Fase 28, Pekerja C)

Tanggal: 14 Des 2026. Kode: `src/compiler/compile.mjs`
(`validateDealSlots`, `dealSlots`, `dealSlotsCss`), `scripts/apply-direction.mjs`
(merge slot + `directionApplied.deal`).
Test: `test/deal-slots-binding.test.mjs` (12 test).
Lihat juga: `docs/qa/deal-shape-v2.md` (bentuk deal v2 + provenance slot),
`docs/qa/direction-choice.md` (mesin pilihan).

## Penempatan field kontrak

Slot hidup di **`directionApplied.deal.{anatomy,motion,density}`** — satu rumah
dengan `layout`. Ini mengikuti preseden yang sudah ada, bukan penempatan baru:

- `layout` deal sudah tinggal di `directionApplied.deal.layout` dan dibaca
  compiler lewat `layoutDeal()` sebagai satu enforcement point.
- Slot dibaca dengan cara yang sama lewat `dealSlots()` — tidak ada field
  top-level baru, tidak ada bentrokan dengan `contract.motion` yang sudah
  ada (mode/lenis/parallax — bentuk yang sama sekali berbeda).
- `apply-direction.mjs` menulis slot yang **sudah divalidasi**
  (`validateDealSlots`, aturan yang sama dengan compiler) dan mencatat tiap
  perubahan di `changes[]` beserta nilai sebelumnya. Tanpa slot di direction
  (deal v1), tidak ada kunci slot yang ditulis dan tidak ada yang berubah di
  jalur ini.

## Peta slot → field kontrak → CSS

| Slot deal | Field kontrak | CSS yang di-emit (`dealSlotsCss`, setelah `layoutCss` + `hoverGateCss`) |
|---|---|---|
| `anatomy.button.radiusPx` / `radius` | `directionApplied.deal.anatomy.button` | `--slot-btn-radius` → `.btn,.cta,.ghost,button.submit{border-radius:var(--slot-btn-radius)}` |
| `anatomy.button.padding` | sama | `--slot-btn-padding` → padding tombol yang sama |
| `anatomy.card.radiusPx` | `...anatomy.card` | `--slot-card-radius` → `.card,.ref-card,.showcase-card{border-radius:var(--slot-card-radius)}` |
| `anatomy.input.radiusPx` | `...anatomy.input` | `--slot-input-radius` → `.field select,.field input{border-radius:var(--slot-input-radius)}` |
| `anatomy.shadow` = `one-tier` | `...anatomy.shadow` | `--slot-shadow:0 12px 32px var(--ink-28)` → `.card .card-photo{box-shadow:var(--slot-shadow)}`; kartu/chrome `box-shadow:none` (`.card,.ref-card,.showcase-card,.eye-toggle`) |
| `anatomy.divider` = `hairline` | `...anatomy.divider` | `border-bottom-width:1px` (`.svc,.step,.pstep,.faq details,.timetable .row,.ledger-row,.ledger-item,.summary .sum-row`) + `border-top-width:1px` (`hr.divider` + varian `.services`/`.hours`) |
| `motion.hover` = `color-only` | `...motion.hover` | transisi tombol → `background-color/color/border-color/filter`; di `@media (hover:hover)` semua hover transform dihapus (`.btn/.cta/.ghost/button.submit` lift, `.svc` geser, figure `scale`), umpan balik warna `filter:brightness(.92)` |
| `density.cardGapPx` = `'8-16'` | `...density.cardGapPx` | `--slot-card-gap:12px` (titik tengah rentang) → `.cards{gap:var(--slot-card-gap)}` |
| `motion.scrollPacing` = `bands` | `...motion.scrollPacing` | **tidak ada CSS baru** — sudah dirender binding band layout (LY-C1) + spacing LY-S3 |
| `density.rhythm` = `tight-inside-generous-between` | `...density.rhythm` | **tidak ada CSS baru** — sudah dirender spacing LY-S3 (longgar antar-section) + gap dalam 8px |
| `density.accent` = `one-accent-scarce` | `...density.accent` | **tidak ada CSS baru** — sudah ditegakkan anggaran signal C-11 (`signalPlacements`/`signalMaxElements`) |
| `motion.marquee` = `none` | `...motion.marquee` | **tidak ada CSS baru** — tidak ada marquee yang di-emit dari slot |
| `motion.durationMs` = `null`, `density.signalBudget` = `null` | gap yang dideklarasikan | **tidak ada yang di-emit** — jangan mengarang angka |

Nilai dirender lewat var `--slot-*` di `:root` + `var()` di aturan, bukan
literal. Alasannya teknis dan terverifikasi: grid sweep U1/X21
(`roundSpacingToGrid`) menulis ulang nilai spacing literal ke kelipatan 8
(bukti: `.btn` base `padding:12px 22px` ter-render `16px 24px`), tapi
**melewati nilai `var()` dan custom property** — jadi padding deal `12px 24px`
dan gap `12px` tiba verbatim, sementara radius/shadow/border-width memang
bukan properti spacing dan tidak pernah disapu.

## Aturan validasi (satu enforcement point)

`validateDealSlots(deal)` di `src/compiler/compile.mjs` — dipakai compiler
(`dealSlots`, saat build, sebelum file ditulis) DAN `apply-direction.mjs`
(saat merge, sebelum ada yang ditulis). Satu peta, bukan dua:

- Bentuk: tiap slot yang hadir harus object lengkap; kunci tak dikenal
  (mis. salah ketik) gagal; slot setengah-setengah gagal.
- `button.radiusPx`: bilangan bulat 0..64 **atau tepat 9999** (pill);
  `radius` harus konsisten (`9999` ↔ `'pill'`, selain itu `'<n>px'`).
  `card`/`input.radiusPx`: bilangan bulat 0..64 — **9999 di luar tombol
  gagal** (pill bukan nilai derivasi kartu/input; pool hanya r0/r8/r12/r16).
- `button.padding`: `"<n>px <m>px"`, tiap nilai 0..64.
- Enum tertutup dari derivasi Fase 27: `shadow: one-tier`,
  `divider: hairline`, `hover: color-only`, `scrollPacing: bands`,
  `marquee: none|trust-only`, `accent: one-accent-scarce`,
  `rhythm: tight-inside-generous-between`. Nilai di luar daftar gagal.
- `cardGapPx`: rentang `"<lo>-<hi>"`, `0 <= lo < hi <= 64`.
- `durationMs` / `signalBudget`: `null` (gap) atau bilangan bulat yang
  masuk akal (`durationMs` 0..2000, `signalBudget` > 0).
- `source`: bila ada, harus string (opsional — bukan gate).
- Tanpa slot sama sekali → `null`: jalur legacy tidak berubah, jalur deal
  tidak meng-emit CSS slot apa pun.

## Validator / schema: TIDAK diubah (terverifikasi, bukan asumsi)

- `src/compiler/validate-contract.mjs`: field tak dikenal = **warning**,
  bukan failure (Fase 14). `directionApplied` sudah membawa warning itu
  sebelum slot ada — slot di dalamnya tidak menambah gate baru.
  Kontrak berslot lolos `validateContract` (`ok: true`, test).
- `schemas/visual-contract-v2.7.schema.json`: file ini **tidak dieksekusi
  kode mana pun** — tidak ada `ajv` di dependensi, validator hand-rolled,
  dan tidak ada kode yang membaca file schema v2.7 (grep). Schema tidak
  mengenal `directionApplied` tapi kontrak berslot tetap lolos — jadi
  tidak ada schema yang perlu diperluas; mengubahnya sia-sia.
- Validasi NILAI slot tetap milik compiler (`dealSlots`), bukan validator
  struktural — cermin `layout`: kontrak dengan slot cacat lolos
  `validateContract` tapi gagal DI BUILD (test membuktikan keduanya).

## Bukti

### Render (slot Kalimas baseline v2)

Build Kalimas + slot baseline (`test/fixtures/kalimas-deal-baseline.json`):
hash `e097d1737e0a1411dcf0825ba4b396ca090ac17e0f4a668cf737cbb41077cb5d`,
87.598 byte (tanpa slot 86.311 — blok slot +1.287 byte). CSS memuat
`--slot-btn-radius:9999px`, `--slot-btn-padding:12px 24px`,
`--slot-card-radius:12px`, `--slot-input-radius:8px`,
`--slot-shadow:0 12px 32px var(--ink-28)`, `--slot-card-gap:12px`, dan
aturan-aturan di tabel di atas. Ring seleksi `.card.featured`
(`box-shadow:0 0 0 2px`) bertahan — itu outline, bukan tier elevasi
(spesifisitasnya lebih tinggi dari aturan `.card` di blok slot).

### Byte-identik legacy (tanpa slot)

| Build | Hash pra-perubahan | Hasil pasca-perubahan |
|---|---|---|
| v16 (Pilot 1, jalur legacy) | `0ed4a1d3…` / 70.112 byte | sama persis |
| Kalimas (jalur deal, layout saja) | `0b287fed…` / 86.311 byte | sama persis |

Hash dicatat di `test/deal-slots-binding.test.mjs` dan di
`test/compiler.test.mjs` (yang sudah ada). Tanpa slot, CSS tidak memuat
`--slot-*` sama sekali.

### Fail-closed

- `validateDealSlots`: 29 mutasi tidak valid gagal — radius string,
  9999 di kartu/input, radius tidak konsisten, padding salah format,
  tiap enum tak dikenal, rentang gap terbalik, `durationMs`/`signalBudget`
  di luar domain, slot setengah-setengah, kunci tak dikenal.
- `compileContract` dengan slot cacat throw sebelum file ditulis.
- `apply-direction` (fungsi + CLI): slot cacat → exit 1, file `--out`
  **tidak dibuat**, kontrak input tidak termutasi.

### Variasi per brief

Dua kontrak yang hanya berbeda `card.radiusPx` (12 vs 16) → hash berbeda,
CSS memuat `--slot-card-radius:16px` tanpa sisa 12px. Tombol pill
(9999px / `12px 24px`) vs 8px (`8px 16px`, nilai runner-up pool) → hash
berbeda, nilai runner-up ter-render verbatim. Compiler me-render nilai
yang dipilih derivasi — bukan memilih lagi.

## Penilaian jujur: apakah slot kini mengubah output visual?

**Ya — tapi tidak semua slot, dan tidak semuanya lewat CSS baru.**

Yang benar-benar mengubah visual (terbukti di CSS hasil build):

- **Tombol jadi pill + padding deal** — radius 10px → 9999px (perubahan
  paling terlihat di halaman: semua `.btn/.cta/.ghost/button.submit`
  membulat penuh); padding 16px 24px (hasil grid sweep atas 12px 22px)
  → 12px 24px verbatim deal (tombol 4px lebih pendek).
- **Kartu 16px → 12px**, **input 8px** (tetap 8px seperti base — di sini
  slot mengunci nilai yang sudah ada, bukan mengubahnya).
- **Divider 2px → 1px** di semua pembatas baris + `hr` (halaman terasa
  lebih ringan; `.services hr.divider` 3px → 1px adalah perubahan
  terbesar di sumbu ini).
- **Hover tanpa lift** — tombol/figure tidak lagi terangkat/digeser/
  membesar saat hover; umpan baliknya pergeseran warna (`brightness(.92)`).
- **Grid kartu 24px → 12px** (`.cards` saja; grid lain tetap 24px).
- **Satu tier shadow** — foto kartu kini membawa `0 12px 32px`, dan
  elevation chrome (`.eye-toggle`) dihapus.

Yang **hanya tercatat, bukan mengubah visual**:

- `scrollPacing`, `rhythm`, `accent` — maknanya sudah dirender binding
  lain (band/spacing/signal); slot tidak menambah satu byte CSS untuk
  ketiganya. Ini bukan kegagalan binding — ini pengakuan bahwa nilai
  mereka sudah hidup di tempat lain — tapi artinya "tiga slot motion/
  densitas" tidak bisa dibuktikan dari diff CSS.
- `durationMs` / `signalBudget` — gap yang dideklarasikan; tidak ada
  yang bisa di-render tanpa mengarang angka.

Keputusan rendering yang **bukan derivasi pool** (dicatat eksplisit agar
tidak dibaca sebagai bukti referensi):

- `--slot-shadow:0 12px 32px` — pool menyatakan JUMLAH tier (satu),
  bukan angka px. Nilai px dipakai ulang dari satu-satunya elevation
  shadow compiler yang sudah ada (`.mockup-phone`).
- `--slot-card-gap:12px` — pool memberi rentang `8-16`, bukan satu px.
  Compiler memakai titik tengah (deterministik).
- `filter:brightness(.92)` untuk hover — pool menyatakan hover
  color-only tanpa warna hover spesifik. Ini pergeseran warna generik
  compiler, bukan warna dari brand mana pun.
- `.cards` menang atas gutter layout 24px — dua nilai deal (grid gutter
  vs card gap) bertabrakan di `.cards`; preseden yang dipakai: aturan
  khusus kartu menang atas aturan umum grid, hanya di `.cards`.

## Celah yang masih terbuka (bukan dikerjakan di sini)

- **Marquee `none` vs handoff marquee.** Bila kontrak mendeklarasikan
  `hero.handoff.kind === 'marquee'` sementara deal berkata `none`,
  compiler tetap me-render marquee (handoff-driven) — kontradiksi ini
  BELUM di-fail-closed. Kalimas (`handoff: none`) tidak terkena; celah
  ini menunggu putusan (cermin C-18 momen/galeri) bila ada brief yang
  menyentuhnya.
- **Marquee `trust-only`.** Tidak ada renderer marquee yang digerakkan
  slot ini — slot tidak menciptakan marquee; bila deal berkata
  `trust-only` dan kontrak tidak mendeklarasikan handoff, tidak ada yang
  ter-render.
- **Katalog murni (`deal:{}`) menull-kan layout tercatat.** Perilaku
  `apply-direction` yang sudah ada sebelum Fase 28 (`directionApplied`
  ditulis ulang utuh dari direction; sudah dipin test
  `compiler.test.mjs`) — bukan akibat slot, tidak diubah di sini.
  Deal v1 yang benar (membawa layout, tanpa slot) tidak terkena.
- **`directionMatchesContract` belum membandingkan slot.** Penambahan
  slot ke `directionApplied.deal` tidak merusak perbandingan yang ada
  (hanya palet/tipe/hero/momen/layout yang dibandingkan), tapi slot yang
  berbeda antara direction dan kontrak juga belum terdeteksi sebagai
  mismatch — itu pekerjaan sumbu perbandingan, bukan binding ini.
