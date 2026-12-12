# Spec: Token D2 & Cara Compiler Memakainya

**Tahap:** D2 Pola & token UX (ui-ux-pro-max-skill).
**Sumber:** `~/workspace/ades-phase15/duels/D2-pola-token.md`,
`~/workspace/ades-phase15/audit/ui-ux-pro-max-skill.md`.
**Status:** wiring Fase 15 Bagian C, pekerja 1 (work-w1). Bagian yang
jalan ditandai ✅, hutang ditandai ⏳.

## Arsitektur token (3 lapis + DTCG)

Dari `design_system.py` pro-max (MIT, v2.15.0, komit 24355cfc):

```
primitive  — setiap token kontrak, verbatim (nama + hex). Satu-satunya
             tempat hex ditulis dua kali tidak boleh terjadi.
semantic   — satu token per peran, berupa REFERENSI DTCG
             ({color.primitive.ink}), bukan salinan hex:
             brand, signal, background, surface, text, muted,
             on-signal, on-dark, field, wa (bila ada).
component  — pemetaan tetap ADES (bukan pro-max — pro-max tidak punya
             inventaris komponen ADES): button-primary-bg/text,
             button-secondary-bg/text, link, heading, body-text,
             caption, header, hero, card, input, focus-ring.
             Semua menunjuk ke semantic, bukan ke primitive.
light      — tema terang: PRIMITIF YANG SAMA, peran di-remap
             (background = token paling terang, text = token paling
             gelap). Ini derivasi ADES — BUKAN _derive_light_palette
             pro-max, yang algoritma persisnya tidak diekstrak audit.
             Kontras tema terang dihitung ulang terpisah, tidak pernah
             diasumsikan dari tema gelap (aturan pro-max).
```

Tambahan dari kontrak: `font` (families, basePx, skala h1/h2,
bodyMinPx, labelMinPx, labelLetterSpacingEm) dan `spacing`
(unit 4pt + skala 4/8/16/24/32/48/64 + gutter kontrak).

**Tidak ada skala radius** — tidak ada kontrak yang mendeklarasikan
radius, dan generator tidak mengarangnya. Tambah radius ke kontrak
dulu bila ingin token radius.

## Cara memakai token (operator)

```bash
# 1. Bangun token dari kontrak (menulis tokens.json + tokens.css)
node scripts/tokens.mjs <contract.json> [--out <dir>]

# 2. Cek drift — token harus cocok dengan kontrak (exit 1 bila drift)
node scripts/tokens.mjs <contract.json> --out <dir> --check

# 3. Build dengan token sebagai sumber kebenaran
node bin/ades.mjs build <contract.json> --content <content.json> \
  --tokens <tokens.json> -o <site-dir>
```

`tokens.mjs` gagal (exit 1, tidak menulis apa-apa) bila:
- pasangan kontras yang diklaim kontrak tidak cocok dengan hitungan
  ulang (selisih > 0.05) atau gagal ambang ukurannya, atau
- pasangan semantik/terang yang diturunkan gagal ambang (text/background
  4.5:1, on-signal/signal 4.5:1, on-dark/brand 4.5:1).

## Yang sudah di-wiring (✅ jalan)

### ✅ `compileContract(contract, content, { tokens })`

`src/compiler/compile.mjs`: `cssFor(contract, options)` — bila
`options.tokens` diberikan, variabel `:root` palet diambil dari
lapisan primitive token file, dan build **THROW** pada mismatch apa
pun (token kontrak hilang di file, hex berbeda, primitif berlebih).
Tanpa `options.tokens`, output **byte-identical** dengan sebelumnya
(terverifikasi: build v9 default vs `--tokens data/ux-tokens.json`
menghasilkan `index.html` identik).

### ✅ `bin/ades.mjs build --tokens <tokens.json>`

Flag baru di arg parser; diteruskan ke `compileContract`. Mismatch
→ `ades build: token mismatch: …`, exit 1, tidak ada output yang
ditulis (build gagal sebelum tulis).

### ✅ `data/ux-tokens.json` (+ `data/ux-tokens.css`)

File token kanonik, digenerate dari kontrak v9
(`examples/ades-landing-page/visual-contract.json`): 6 primitif,
9 semantik, 13 komponen, tema terang. Regenerate dengan
`node scripts/tokens.mjs examples/ades-landing-page/visual-contract.json --out data`
lalu ganti nama output menjadi `ux-tokens.json`/`ux-tokens.css`
(nama file output generator adalah `tokens.json`/`tokens.css`).

### ✅ Cek aturan UX X01–X31

`scripts/qa-ux-rules.mjs <site-dir> [--tokens <tokens.json>] [--no-render]`
menulis `<site-dir>/qa/ux-rules.json`, exit 1 bila ada fail.
38 entri dari `data/ux-rules.json` terimplementasi (240 aturan total
di katalog; sisanya manual/na/kondisional — lihat katalog).
X08/X14/X16 diukur render di Playwright 390×844; bila browser tidak
jalan, ketiganya `not_verified` — tidak pernah lolos diam-diam.
X27 memakai tokens.json (`--tokens` atau `<site>/tokens.json`).

## Hutang (⏳ belum dikerjakan, dicatat jujur)

1. **Semantic `--c-*` belum dari token.** `themeFor()` di
   `compile.mjs` masih menurunkan `--c-bg/--c-text/--c-signal/…`
   dari kontrak langsung, bukan dari `tokens.semantic`. Yang
   di-wiring baru variabel palet mentah (`--ink`, `--orange`, …).
   Pekerjaan: `cssFor` memakai `options.tokens.color.semantic`
   untuk `--c-*` (dengan fallback ke `themeFor` bila tidak ada
   token), dan test byte-identical default path.
2. **`cssFor` tidak membaca `tokens.json` secara default.**
   Operator harus menyebut `--tokens` eksplisit. Pekerjaan:
   `bin/ades.mjs build` mencari `data/ux-tokens.json` (atau
   `<contract-dir>/tokens.json`) bila flag tidak diberikan — atau
   putuskan eksplisit lebih baik, dan catat putusannya di sini.
3. **`contract.moments` belum dirender.** D1 mencatat momen di
   kontrak (`apply-direction.mjs`), tetapi tidak ada renderer
   compiler yang membacanya. Lihat
   `docs/qa/direction-procedure.md` §3.
4. **Derivasi tema terang ADES, bukan pro-max.** Bila seseorang
   memverifikasi `_derive_light_palette` pro-max dari
   `design_system.py`, ganti derivasi di `scripts/tokens.mjs`
   (dan catat tanggal + komit di sini).
5. **Radius.** Tidak ada token radius sampai kontrak
   mendeklarasikannya.

## Hasil di v9 (12 Des 2026)

- `tokens.mjs` atas 5 kontrak contoh: semua OK (v9 6 primitif;
  pangkas-senja 7; arunika 8 — `on-signal` arunika memakai token
  khusus `amber-ink`, 8.41:1).
- `qa-ux-rules.mjs` atas v9: **23 pass, 2 fail, 4 warn, 2 na.**
  Fail: X16 (font body 14–15px di 17 elemen pada 390px — di bawah
  batas 16px) dan X21 (28 nilai spacing bukan kelipatan 4pt:
  10/14/18/22px). Warn: X17 (PNG tanpa WebP/AVIF/srcset),
  X20 (2 aturan komponen pakai hex mentah: `.error-panel`,
  `.confirm-panel`), X28 (breakpoint hanya 640/860),
  X30 (3 durasi: 250/300/500ms). Na: X23/X24 (tidak ada form).
  X27 pass (tema terang dari `data/ux-tokens.json`).

## File terkait

- `scripts/tokens.mjs`, `scripts/qa-ux-rules.mjs`
- `data/ux-tokens.json`, `data/ux-tokens.css`, `data/ux-rules.json`
- `src/compiler/compile.mjs` (`cssFor`, `compileContract`),
  `bin/ades.mjs` (flag `--tokens`)
- `test/tokens.test.mjs`, `test/qa-ux-rules.test.mjs`
