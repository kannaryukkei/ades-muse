# Wiring D3–D6 — Fase 15 Bagian C (Pekerja 2)

Tahap review + QA ADES. Pemenang duel Fase 15 §B: D3 hallmark
(+ taste-skill pre-gate; impeccable menyumbang metodologi, BUKAN
skor /40), D4 unslop, D5 web-design-guidelines, D6 emilkowalski-skills
(gsap tetap runtime executor). User menyetujui 12 Des 2026 ~16:45.

## File yang berubah

| File | Isi |
|---|---|
| `scripts/qa-review-shared.mjs` | Modul bersama: `loadSite`, parser CSS sadar `@media`, `scanInventedProof`, `validateWaiver`/`loadWaivers`, `check`/`countByStatus`/`writeReport` |
| `scripts/qa-taste-pregate.mjs` | D3 pre-gate (T01–T14) |
| `scripts/qa-hallmark.mjs` | D3 review gate (Floor F01–F16, Reflex, fingerprint, waiver, critique) |
| `scripts/qa-unslop.mjs` | D4 anti-slop (9 pass U1–U9) |
| `scripts/qa-wdg.mjs` | D5 QA kepatuhan (104 aturan, 16 kategori) |
| `scripts/qa-motion.mjs` | D6 QA gerak (M01–M15) |
| `scripts/qa-review.mjs` | Runner urutan tahap D3–D6 |
| `data/motion-policy.json` | Token gerak machine-readable ("aturan compiler motion") |
| `docs/qa/motion-policy.md` | Aturan gerak + keputusan ADES + konflik terbuka |
| `docs/qa/review-procedure.md` | Prosedur review impeccable |
| `test/qa-taste-pregate.test.mjs`, `test/qa-hallmark.test.mjs`, `test/qa-unslop.test.mjs`, `test/qa-wdg.test.mjs`, `test/qa-motion.test.mjs` | 18 test (semua hijau) |
| `test/fixtures/d3d6/clean.html`, `sloppy.html`, `stage.mjs` | Fixture bersih/sloppy + helper staging |
| `package.json` | Script `qa:taste`, `qa:hallmark`, `qa:unslop`, `qa:wdg`, `qa:motion`, `qa:review` (script `qa` lama tidak diubah) |
| `CHANGELOG.md` | Entri Fase 15C (D3–D6) di atas |

Tidak disentuh: `src/compiler/compile.mjs`, `src/compiler/brief-to-contract.mjs`,
`examples/` (uji render memakai salinan di `/tmp/d3d6-v9`).

## Cara memanggil + urutan tahap

```sh
node scripts/qa-review.mjs <site-dir> [--round k]   # semua tahap, qa/review.json
node scripts/qa-taste-pregate.mjs <site-dir> [--round k]  # qa/taste-pregate.json
node scripts/qa-hallmark.mjs <site-dir> [--record] [--critique f.json]  # qa/hallmark.json
node scripts/qa-unslop.mjs <site-dir>    # qa/unslop.json
node scripts/qa-wdg.mjs <site-dir>       # qa/wdg.json
node scripts/qa-motion.mjs <site-dir>    # qa/motion.json
# atau: npm run qa:review -- <site-dir>
```

Urutan (disengaja): **taste-pregate → hallmark → unslop → wdg → motion**.
Pre-gate deterministik jalan dulu — halaman yang gagal cek
deterministik tidak layak direview gaya manusia. Tiap tahap menulis
`qa/*.json` sendiri dan exit 1 bila gagal; runner hanya mengagregasi
dan exit 1 bila ada tahap gagal. Tahap yang tidak bisa jalan dicatat
`NOT_VERIFIED` dan menggagalkan run — cek yang hilang tidak pernah
dianggap lolos diam-diam.

## Tiap tahap

### D3 pre-gate — taste-skill (`qa-taste-pregate.mjs`, T01–T14)

Sumber: Leonxlnx/taste-skill v2.5.1 (MIT, commit `952435f6`).
Verdict satu baris: `GATE: PASS | FAIL n (round k of max 3)`.
Gate beronde maks 3; waiver `qa/taste-waivers.json` maks 5, alasan
≥12 karakter. Cek: T01 hero di fold ±1px (1440 + 390), T02 tinggi
section (FAIL >1320px, WARN 708–1320), T03 H1 menyebut kategori
2–8 kata, T04 fakta keras di layar pertama, T05 maks 2 heading
dua-fragmen, T06 copy basi (kredit aset yang tak direferensikan),
T07 tombol = kata kerja + objek 1–5 kata, T08 hero-enter + dealt
moment, T09 bukti karangan, T10 aksi utama ≤2× per layar, T11 satu
section per layar, T12 budget kata ~900, T13 budget virtue 5
(ADES-ADAPT: "tanpa X", footer dikecualikan), T14 budget contrast
frame 5 (ADES-ADAPT: hanya di copy positioning — heading +
ledger-name; "bukan" klarifikasi di body bukan frame).

### D3 review gate — hallmark (`qa-hallmark.mjs`, F01–F16 + Reflex)

Sumber: hallmark (audit Fase 15). 16 Floor gate = hard gate (tidak
ship bila Floor FAIL, termasuk roll-up F16 "0 Floor FAIL"); 7 Reflex
gate (R23, R59, R69, R77, R78, R83, R32); fingerprint 6 sumbu
anti-repetisi (`qa/fingerprint-log.json` + `--record`); waiver hanya
untuk Reflex (alasan ≥24 karakter, tanpa boilerplate, guard wajib,
maks 3 build beruntun lalu jadi house style; waiver Floor ditolak);
intake pre-emit critique 6 sumbu P/H/E/S/R/V via `--critique`
(sumbu <3 = blokir); audit render via Playwright; verdict SHIP/FIX.
Verdict `PASS` di sini bukan berarti halaman bagus — berarti tidak
ada pelanggaran lantai yang terukur.

### D3 prosedur — impeccable (`docs/qa/review-procedure.md`)

Dual-agent anti-anchoring (Agen A assessment terisolasi dari Agen B
detektor+browser; bila inline, baris pertama laporan WAJIB
`⚠️ DEGRADED: single-context`); 5 persona (Alex/Jordan/Sam/Riley/
Casey) + red flag; cognitive-load checklist 8 item; "The brief wins"
(brief yang di-pin mengalahkan peringatan pola); format hero review
(`ship`/`fix` + maks 5 finding) dan finish review (kata pertama
`recapture`/`rebuild`/`fix`/`ship`); severity P0–P3; snapshot + tren.
**Tidak diadopsi:** skor Nielsen /40 (23/40 "Acceptable" atas v8
membantah verdict user "sampah" — Nielsen mengukur usability, bukan
rasa); daftar font default terlarang (selera satu penulis, overfit).

### D4 anti-slop — unslop (`qa-unslop.mjs`, U1–U9)

Sumber: codybarr/unslop (MIT, commit `4f0e8f8`). **Tanpa detektor
dan tanpa skor otomatis** — ini checklist runner, bukan linter.
Tiap pass melaporkan `PASS n/n · FAIL n · MANUAL n`; sub-cek
deterministik diukur, judgement diserahkan ke agen sebagai item
MANUAL (MANUAL tidak pernah menggagalkan gate). Pass: U1 grid 4px
+ skala token 4/8/16/32/48/64; U2 satu aksen ≥4.5:1, tanpa gradien
pada teks; U3 bobot heading 400–500, tracking 0 / −0.02em / −0.03em,
hero 56–72 desktop / 36–44 mobile; U4 radius bersarang (kontrol
8–10, kartu 12–16, panel 14–20), shadow satu lapis; U5 satu easing
`cubic-bezier(0.22, 1, 0.36, 1)`, hover 120–180ms, entrance 300–500ms,
stagger 40–60ms maks 6, maks 1 entrance saat load; U6 maks 1 primer +
1 sekunder di hero, maks 1 gambar berjudul, teks asli; U7 maks 3
lapisan kedalaman; U8 tes template ("ganti nama produk — layar tetap
cocok" = direction gagal) + direction 5 baris; U9 proses (2+ arah,
user memilih, refine, polish). Mode: heavy (≥3 grup gagal), light
(1–2), no slop (0).

### D5 QA kepatuhan — web-design-guidelines (`qa-wdg.mjs`, 104 aturan)

Sumber: vercel-labs/agent-skills, `skills/web-design-guidelines/
references/command.md` (upstream commit `434b7f91`; SHA-256 snapshot
audit terverifikasi cocok persis:
`d246b026f4f29b5823a9cc857f9edf3d2507002e055e32040cadeaf3b38e0234`).
104 aturan, 16 kategori (Accessibility 12, Focus 5, Forms 11,
Animation 8, Typography 6, Content Handling 4, Images 3, Performance
8, Navigation & State 4, Touch 7, Safe Areas 3, Dark Mode 3, Locale 4,
Hydration 3, Hover 2, Content & Copy 7, Anti-patterns 14).
**Koreksi hitungan audit:** Performance 8 (bukan 9), Touch 7 (bukan
8), Anti-patterns 14 (bukan 15); total tetap 104. Tiap aturan satu
record `{id, category, gate hard|minor, status, file, line, detail}`;
output teks format `file:line` + JSON `qa/wdg.json`; exit 1 bila ada
hard fail. Aturan React/Tailwind dicatat `na` beralasan; aturan butuh
juri dicatat `manual`. Aturan diparafrase (bukan disalin verbatim)
karena upstream hanya klaim MIT satu baris README tanpa file LICENSE.

### D6 gerak — emilkowalski (`qa-motion.mjs`, M01–M15)

Sumber: emilkowalski-skills, skill `motion`. gsap tetap runtime
executor — script ini memeriksa aturan, bukan mengganti runtime.
M01 gate frekuensi (≥100×/hari = tanpa animasi); M02 tujuan bernama;
M03 tidak pernah ease-in pada UI; M04 anggaran durasi UI ≤300ms
(press 100–160, tooltip 125–200, dropdown 150–250, modal/drawer
200–500; entrance hero/marketing 0.5–0.6 dtk); M05 hanya
transform/opacity (+ clip-path, height accordion); M06 tidak pernah
`scale(0)`; M07 press feedback `scale(0.97)` @ ~160ms; M08 hover
transition di selector dasar; M09 satu entrance per container +
stagger 30–80ms (reveal scroll-triggered = MANUAL, simultanitas
hanya bisa diputuskan di render); M10 interupsi (MANUAL, butuh
interaksi live); M11 gesture dua fase (na bila tak ada gesture);
M12 mobile (hero `100svh`, shell `100dvh`, font input ≥16px,
`touch-action: manipulation`, hover di-gate
`@media (hover: hover) and (pointer: fine)`); M13 reduced-motion =
varian lebih lembut, bukan nol (dicatat `deviation`, bukan FAIL);
M14 layout shift (img berdimensi, fallback font `size-adjust` +
preload, skeleton); M15 konformansi token gsap (hero load-in 0.55
dtk `power3.out`; reveal y:24, 0.6 dtk, `power2.out`, start
`top 88%`, once; Lenis `lagSmoothing(0)`).
Token kanonis di `data/motion-policy.json`.

## Hasil atas v9 (salinan `/tmp/d3d6-v9`, 12 Des 2026)

| Tahap | Hasil |
|---|---|
| taste-pregate | GATE FAIL 10 (T03, T05, T06, T07, T12, T08, T01-1440, T02, T04-1440, T01-390) |
| hallmark | FIX — Floor 9 FAIL (F01, F04, F07, F08, F10, F11, F12, F14, F16), Reflex terbuka 2 (R59, R69), rendered F11w FAIL (132 kata/900px) |
| unslop | mode heavy — 4 FAIL (U1-grid, U3-weight, U3-tracking, U4-radius) |
| wdg | FAIL — 43 pass, 33 na, 14 fail (12 hard + 2 minor), 11 manual, 3 warn |
| motion | FAIL 6 (M05, M07, M08, M12, M14, M15) + WARN M04 + DEVIATION M13 |
| **qa-review** | **REVIEW FAIL (round 1)** — kelima tahap gagal |

## Delta vs duel (dicatat, bukan disembunyikan)

- **D3, F06 berbalik PASS** (duel: FAIL): pengecualian tertulis user —
  contoh ber-label "Contoh" diizinkan, jadi F06/T09 tidak
  mem-FAIL-kan contoh berlabel. Bukti karangan tanpa label tetap FAIL.
- **D3, F01 lebih ketat dari duel** (duel: PASS): implementasi FAIL
  karena `font-family` literal di `body` + `rgba()` di shadow
  `.cta:hover`/`.ghost:hover`. Perbaikan saat implementasi: `var(--…)`
  murni dihitung token (bukan literal); `@font-face` dikecualikan
  (mendefinisikan family, bukan memakai).
- **D3, F14 baru** (bukan di duel): baris pertama CSS bukan stamp —
  v9 mulai `:root{`.
- **D3, T13/T14 lolos di v9** (4 dari budget 5): duel menghitung
  "Tanpa pin" ×2 di footer — itu catatan teknis build, bukan copy
  jualan, jadi footer dikecualikan dari T13. T14 hanya menghitung
  frame kontras di copy positioning (heading + ledger-name).
- **D5, HOVER-01 lolos di v9** — pelanggaran bernama W5 ("7 elemen
  tanpa `:hover`") ternyata bukan soal `:hover` yang hilang, melainkan
  hover tanpa transition — itu ditangkap M08 (D6), bukan HOVER-01.
- **D6, M09 jadi MANUAL di v9** (bukan FAIL): reveal dipicu scroll
  (`start 'top 88%'`, once) — simultanitas hanya bisa diputuskan di
  render, bukan dari statik.
- **D6, M13 = deviation** (bukan FAIL): v9 mematikan total motion
  saat reduced-motion; emilkowalski minta varian opacity-only.

## Bug yang diperbaiki saat implementasi (agar tidak terulang)

- `qa-taste-pregate`: T06 memeriksa referensi aset di luar footer
  (footer yang menyebut filename adalah kreditnya sendiri, bukan
  pemakaian); T13 mengecualikan footer; T14 dipersempit ke copy
  positioning; pola "dulu … belakangan/baru" mengizinkan kata di
  antaranya ("Bukti dulu, janji belakangan").
- `qa-unslop`: `allCssRules(site)` — bukan `allCssRules(site.css)`
  (shared module tidak punya properti `.css`); `heroSizes` membaca
  `rule.media` (bukan `rule.inMedia` yang tidak ada); `easings`
  hanya dari deklarasi transition/animation (bukan `linear-gradient`);
  U1 mengecualikan utilitas a11y (`.visually-hidden`, `.skip-link`)
  dan posisi off-canvas; U6 menghitung aksi hanya di dalam hero.
- `qa-motion`: M05 memecah `transition` dengan sadar kurung
  (`cubic-bezier(0.22, 1, 0.36, 1)` bukan tiga properti); M05
  mengabaikan `transition: none` dan `transition: all` dihitung
  pelanggaran; M08 memeriksa transition di selector dasar (bukan di
  aturan `:hover` itu sendiri — transition tidak pernah tinggal di
  `:hover`); M13 memindai SEMUA blok reduced-motion + guard JS
  (bukan hanya blok pertama yang cocok regex).
- `qa-hallmark` F01: `var(--…)` murni = token (lolos);
  `@font-face` dikecualikan.

## Item terbuka / butuh keputusan

1. **Konflik D3 #3 (hero entrance/moment):** taste T08 FAIL apa adanya
   sampai diputuskan user/operator — Fase 14 C-12 sengaja menghapus
   hero intro. Jangan di-waive diam-diam.
2. **F01 + F14 butuh perubahan compiler** (`compile.mjs`, di luar
   cakupan W2): tokenisasi font-family + warna shadow `rgba()` ke
   `:root`, dan emit stamp `/* ADES · … */` sebagai baris pertama CSS.
3. **Reveal 0.6 dtk vs cap entrance unslop 300–500ms:** lolos
   allowance marketing emilkowalski (0.5–0.6 dtk) tapi melebihi cap
   unslop — pemilik compiler yang memutuskan (M04 WARN).
4. **Satu easing (unslop) vs keluarga easing (emilkowalski):**
   resolusi ADES = satu easing per peran (lihat
   `docs/qa/motion-policy.md`) — keputusan ADES beralasan, bukan
   klaim repo.
5. **Hero load-in 900 vs 550 vs 0ms:** kontrak 900ms, kanon 550ms,
   build 0ms (heroIntro null) — ketiganya harus disamakan (M15 FAIL).
6. **`compile.mjs` belum membaca `data/motion-policy.json`:**
   wiring compiler ke file itu di luar cakupan W2 — file ini sumber
   kebenaran yang didokumentasikan, bukan yang dieksekusi compiler.
7. **Tracking 0.12em (keputusan ADES Fase 2) vs unslop U3:**
   tracking 0 di bawah 16px — v9 gagal U3-tracking karena label
   0.12em @ 13–14px. Perlu keputusan: ubah token atau adaptasi aturan.
8. **Radius pill 999px vs unslop U4** (kontrol harus 8–10):
   `.btn` 999px gagal U4-radius — pilihan desain yang disengaja,
   perlu keputusan (waiver atau adaptasi aturan).
9. **Tanding D5 yang dicatat:** wdg, axe-core (0 pelanggaran atas
   v9), dan lighthouse (belum pernah jalan) bisa hijau sementara
   halaman tetap dinilai jelek — D5 menjaga lantai, bukan kualitas
   desain.
10. **Kemungkinan tumpang tindih patch dengan Pekerja 1 (D1/D2):**
    `package.json` dan `CHANGELOG.md` mungkin juga disentuh W1 —
    parent perlu merekonsiliasi.

## Uji lokal

- `node --check` semua file JS baru/ubah: lolos.
- 18 test baru (`test/qa-*.test.mjs`, fixture `clean`/`sloppy`):
  **18/18 hijau**.
- `npm test` (seluruh suite): lihat laporan akhir — bila ada fail di
  luar file baru, dicatat apa adanya.
- Uji render: Playwright Chromium headless (sudah terverifikasi bisa
  launch di clone ini).
