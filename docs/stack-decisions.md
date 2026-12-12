# Tabel Keputusan Stack Resolution — ADES Fase 21

Sumber: audit registry Fase 20 (`~/workspace/ades-phase20/REGISTRY_AUDIT.md`):
73 record, 41 PAKAI / 4 TERBATAS / 28 TIDAK, 14 kategori eksklusif.
Tabel ini hanya memakai 41 PAKAI + 4 TERBATAS; 28 TIDAK tercatat sebagai
`excluded` dan tidak pernah masuk manifest sebagai modul.

Mesin: `scripts/stack-resolve.mjs` + tabel `data/stack-decisions.json`.
`node scripts/stack-resolve.mjs <brief.json> [--out stack.json]`

## Prinsip

1. **Inti tetap kecil, selalu nyala.** Arah desain, juri rasa, QA gate,
   keamanan, performa, token/UX, copy, SEO, ikon, font, komponen,
   metodologi, wawancara pra-brief — 25 modul tanpa kondisi.
2. **Satu juara per fungsi per build** (redundansi R1–R18 audit). Cadangan
   (status TERBATAS) hanya nyala bila kondisinya terpenuhi.
3. **Field brief yang tidak ada = kondisi tidak terpenuhi (modul mati),
   bukan ditebak.** Brief kosong → inti 25 nyala, 20 modul kondisional mati.
4. **Deterministik.** Brief yang sama + tabel yang sama = manifest yang sama
   (fingerprint FNV-1a atas brief kanonis; tanpa tanggal/waktu).

## Inti tetap (25 — selalu nyala, tanpa kondisi)

| Modul | Peran |
|---|---|
| taste-skill, frontend-design | Arah desain: deal + histori anti-generik; veto "default AI" |
| hallmark, impeccable, unslop | Juri rasa: penilai 88 gate; detektor binary + metodologi kritik; nilai eksak anti-slop |
| ui-ux-pro-max-skill, open-props | Token + aturan UX utama; token CSS default compiler |
| shadcn-ui | Champion komponen (satu sistem komponen per proyek) |
| lucide, google-fonts | Champion ikon (SVG, tanpa emoji); champion font (maks 2 keluarga, OFL-1.1) |
| copywriting | Protokol + cek copy (klaim harus didukung, swap test) |
| grill-me | Wawancara pra-brief (langkah 1 pipeline) |
| seo-audit | Juara SEO (memanggil ulang hasil ukur web-vitals, bukan menduplikasi) |
| playwright, web-design-guidelines, web-vitals, lighthouse, axe-core, webapp-testing | QA gate: driver browser; kepatuhan render 104 aturan; ukur CWV nyata; run audit; lantai a11y; prosedur verifikasi |
| cloudflare-security-audit-skill, security-and-hardening, code-review-and-quality, trailofbits-skills | Keamanan: juara audit umum; checklist build; gate pra-merge; spesialis rantai pasok |
| superpowers, ponytail | Metodologi: TDD Iron Law + verification-before-completion; gate ladder 7 rung |

## Modul kondisional (20 — nyala hanya bila kondisi brief terpenuhi)

| Modul | Kondisi (field brief) | Alasan singkat |
|---|---|---|
| radix-primitives | `hasFaq` ATAU `hasForm` | Lapisan a11y di bawah shadcn-ui; hanya pola perilaku, jangan emit komponen Radix |
| hyperui | `hasPricing` | Urutan section kanonis + pola pricing |
| flowbite | `hasProofImagery` | Pola hero + device mockup proof-screenshots (hanya gratis/MIT; Blocks Pro TIDAK dipakai) |
| magic-ui ⚠ TERBATAS | `hasMarquee` | Hanya marquee CSS yang terbukti ter-render; border-beam/dot-pattern TIDAK dipakai |
| photoswipe | `hasGallery` | Satu-satunya runtime galeri matang yang sudah di-vendor; bukan lightbox buatan sendiri |
| emilkowalski-skills | `has3d` ATAU `hasMotion` ATAU `isLongPage` | Otoritas ATURAN gerak (bukan runtime) |
| gsap | `has3d` ATAU `hasMotion` | Satu-satunya runtime animasi yang dieksekusi di compiler |
| scrolltrigger | `wantsPin` DAN BUKAN `pinVetoed` | Satu-satunya runtime pin/scrub; MATI bila brief mem-veto pin |
| lenis | `isLongPage` | Smooth-scroll hanya untuk halaman panjang |
| threejs | `has3d` | Satu slot WebGL per build; geometri dari kontrak, bukan hardcode |
| awesome-design-md ⚠ TERBATAS | `hasBrandReferences` | Bank referensi arah; JANGAN jadikan satu DESIGN.md sebagai template (trade dress) |
| onlook ⚠ TERBATAS | `hasInteractive` | Hanya checklist review visual pra-rilis (hover/spacing/state), tanpa instalasi tool |
| gstack ⚠ TERBATAS | `hasPricing` | Hanya polanya (review adversarial + ship berbukti) untuk build komersial; tooling ditunda |
| penpot | `hasPalette` | Handoff token: token disepakati dulu sebelum build (gerbang Step 3 → Step 5) |
| firecrawl | `hasReferences` | Metode riset Step 2 (markdown bersih); BATAS AGPL-3.0 — dipakai metodenya, jangan salin kode core |
| screenshot-to-code | `hasReferences` | Bedah referensi jadi struktur SEBELUM coding + aturan anti-plagiarisme identitas |
| skill-creator | `isMetaBuild` | Tahap META pengembangan ADES; hanya untuk build dogfood ADES |
| find-skills | `isMetaBuild` | Prosedur operator intake registry; hanya untuk build dogfood ADES |
| storybook | `hasServices` | Pattern-only: katalog komponen internal sebagai handover packet |
| pdf | `sourceIsPdf` | Utilitas pra-Step 1: baca brief klien PDF; hanya bila sumber intake memang PDF |

## Fitur turunan (cara `stack-resolve.mjs` membaca brief)

| Fitur | Cara diturunkan |
|---|---|
| `hasGallery` | `imagery.length >= 2` ATAU `content.galleryIntro` ada |
| `has3d` | `features.wants3d` (dari parser) ATAU kata 3d/three.js/webgl di `direction.*` |
| `hasForm` | `features.booking` ATAU kata pesan/booking/reservasi/daftar/hubungi di CTA |
| `hasPricing` | ada `services[].priceIdr` (angka) |
| `hasFaq` / `hasSteps` | `content.faq` / `content.steps` non-kosong |
| `hasProofImagery` | ada `imagery[].role = "proof"` |
| `hasMarquee` | `brief.marquee` non-kosong |
| `hasMotion` | `has3d` ATAU kata animasi/reveal/gerak di `direction.*` |
| `wantsPin` / `pinVetoed` | kata pin/scrub/srollytelling di `direction.*` / frasa "tanpa pin" / "tidak boleh ditahan pin" / "jangan pin" |
| `isLongPage` | jumlah kunci `content.headlines` + jumlah `services` >= 5 |
| `hasReferences` / `hasBrandReferences` | `brief.references` non-kosong / berisi entri `kind: "brand"` |
| `hasPalette` | `palette.tokens.length >= 2` |
| `isMetaBuild` | `business.name === "ADES"` |
| `sourceIsPdf` | `_meta.sourceFormat === "pdf"` ATAU `intake.sourceFormat === "pdf"` |
| `hasInteractive` | `hasFaq` ATAU `hasForm` ATAU `hasGallery` |
| `hasServices` | `services` non-kosong |

## Contoh: manifest brief Pilot 1

`node scripts/stack-resolve.mjs examples/ades-landing-page/brief.json`

- Inti: 25 nyala. Kondisional nyala (15): radix-primitives, hyperui,
  flowbite, magic-ui, photoswipe, emilkowalski-skills, gsap, lenis,
  threejs, onlook, gstack, penpot, skill-creator, find-skills, storybook.
- Kondisional mati (5): scrolltrigger (pin di-veto: "scroll tidak boleh
  ditahan pin"), awesome-design-md (tanpa referensi brand),
  firecrawl + screenshot-to-code (tanpa referensi), pdf (sumber bukan PDF).
- Total nyala: 40. 28 repo audit TIDAK dipakai tercatat di `off` dengan alasan.

## Yang TIDAK dipakai (28 — tercatat di `data/stack-decisions.json:excluded`)

canvas-design, design-md, cc-polymath, humanizer, tailwindcss, daisyui
(cadangan token shadcn-ui), react-bits, uiverse-galaxy, tabler-icons
(cadangan Lucide), ogl, motion, scroll-craft, content-strategy,
hook-generator, ai-seo (cadangan seo-audit — sub-cek GEO hanya bila brief
meminta visibilitas AI-search; kondisi itu belum ada di tabel ini),
playwright-cli, agent-browser, browser-use, vercel-react-best-practices,
security-best-practices, skill-scanner, hyperframes, remotion-best-practices,
baoyu-infographic, youtube-thumbnail, obsidian-markdown, browser-act, caveman.
Alasan per repo ada di file JSON (audit Fase 20 §2).

## Keterbatasan yang dicatat (bukan disembunyikan)

- `ai-seo` belum punya kondisi nyala: belum ada field brief yang menyatakan
  "brief meminta visibilitas AI-search". Bila field itu ditambahkan ke
  brief/parser, tambahkan baris kondisional di tabel — jangan ditebak.
- `magic-ui` nyala untuk Pilot 1 karena `brief.marquee` masih ada, padahal
  scaffold v9 (Fase 14) menghapus marquee dari halaman. Keputusan stack
  (marquee tersedia sebagai pola) dan keputusan scaffold (tidak dipakai di
  build ini) adalah dua lapis berbeda; bila marquee harus mati total,
  hapus `marquee` dari brief, bukan dari tabel.
- Tabel ini TIDAK mengisi gap workflow menjual G1–G7 (CRM, penawaran,
  portofolio, komunikasi klien, closing, revisi, analitik konversi) — tidak
  ada repo untuk itu di registry (audit Fase 20 §5).
