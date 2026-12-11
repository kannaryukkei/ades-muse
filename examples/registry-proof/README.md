# ADES — Bukti Registry Fase 8

Situs pembuktian internal: **37 juara registry Fase 8 dalam satu halaman**.
Bukan situs klien. Tidak ada klien, testimoni, harga, atau angka yang dikarang —
semua angka berasal dari `champions.json` + `data/resources/` (audit 11 Des 2026).

## Yang dibuktikan

- **Runtime (jalan di halaman):** GSAP 3.12.5 + ScrollTrigger, Lenis 1.1.18,
  Lucide (37 ikon inline SVG), Google Fonts, Three.js 0.187.0 (adegan 3D live
  dengan fallback statis), Magic UI (CSS), pola shadcn-ui / emilkowalski.
- **Proses (artefak di `~/workspace/ades-phase8/proof/`):** arah taste-skill,
  token ui-ux-pro-max + penpot, copywriting + content-strategy + hook-generator,
  redline impeccable / hallmark / unslop / cc-polymath (`redlines.md`),
  grill-me (`grill-me.md`), axe-core + lighthouse + playwright (`logs/`),
  code review (`code-review.md`), security audit (`security-audit.md`),
  SEO audit (`seo-audit.md`), video Hyperframes (`hyperframes-proof.mp4`).
- **Yang gagal, dicatat gagal** — lihat `PROOF_REPORT.md` (di
  `~/workspace/ades-phase8/`): 2 check qa-commercial gagal (focal-point
  proxy vs H1 tersembunyi; pin vs sampler 400px), qa-site 53 MAJOR yang
  semuanya artefak lingkungan/protokol, dan 1 kategori kosong (Minimalisme —
  caveman HELD, tidak dipaksakan juaranya).

## Build

```sh
node bin/ades.mjs build examples/registry-proof/visual-contract.json \
  --content examples/registry-proof/content.json \
  -o examples/registry-proof --validate
# structural 263/263 + repo validator 482/482 · .reveal 60/60 · resources 37/37
```

Generator kontrak (di luar repo): `~/workspace/ades-phase8/gen_registry_proof.py`
— membaca `champions.json` + `data/resources/*.json`, menulis `brief.json`,
`visual-contract.json`, `content.json`.

## Menjalankan lokal

```sh
cd examples/registry-proof && python3 -m http.server 8125
# buka http://127.0.0.1:8125/index.html
```

Harus lewat HTTP, bukan `file://`: modul ESM Three.js diblokir CORS di
`file://` (fallback statis tetap tampil, tapi console mencatat error).
Google Fonts butuh internet — tanpa itu halaman memakai fallback font.

## Struktur

- `brief.json` — brief situs pembuktian (bukan klien).
- `visual-contract.json` — kontrak v2.7 (37 resources, 1 pin hero, 1 slot WebGL).
- `content.json` — konten netral (penjelasan tiap kategori + juara, kredit).
- `index.html` — output build (78.897 B).
- `vendor/` — gsap, ScrollTrigger, lenis, three.module.js, three.core.js
  (ESM Three.js 0.187.0, md5 cocok dengan fixture v2.5).
- `assets/` — hero.jpg (Unsplash, ilustrasi) + 4 screenshot bukti render
  (`proof-*.png`, diambil Playwright/Chromium 12 Des 2026).
- `qa/` — hasil qa-site + qa-commercial terakhir.
