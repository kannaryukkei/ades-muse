# ADES resource registry — `data/resources/` (Fase 6A + Fase 7A)

**Built:** 2026-12-11 · **Updated (Fase 10):** 2026-12-12 · **Status:** 73 records — 64 `verified`, 8 `pending`, 1 `rejected`.

**Fase 9–10:** tiap record kini membawa `lever` + `role` (`player` / `reserve` / `advisor`) + `leverEvidence` + `roleReason` (Fase 9) dan `subLever` + `subLeverReason` (Fase 10, 48 sub-tuas). 16 pemain, 30 cadangan, 27 penasihat. Detail lokal (tidak di-push): `~/workspace/ades-phase10/SUBLEVER_TABLE.md`, `~/workspace/ades-phase10/OPEN_REGISTRY_MECHANISM.md`.

## Fase 8 audit + champions (2026-12-11)

Audit ulang menyeluruh 11 Des 2026 (8 batch, tiap record diverifikasi dari
sumber: GitHub API /repos, /commits, /releases, /license + file LICENSE
mentah). Scope: 40 record registry lama + 36 nama tambahan dari user = 76
baris audit. **0 NOT FOUND** dari 36 nama tambahan (playwright-cli TERBUKTI
repo mandiri, bukan varian playwright). **8 duplikat** dengan registry lama
(browser-use, ui-ux-pro-max, impeccable, humanizer, security-audit →
cloudflare-security-audit-skill, differential-review → trailofbits-skills,
grill-me, systematic-debugging → superpowers) — tidak dibuatkan record baru.
Total unik: **68 record — 59 `verified`, 8 `pending`, 1 `rejected`**.

Pending (8): caveman, humanizer (lama) + remotion-best-practices,
youtube-thumbnail, design-md, security-best-practices, skill-scanner,
vercel-react-best-practices (baru). Rejected (1): uiverse-galaxy — dorman
sejak 2024-09-02 (>2 tahun tanpa komit/rilis); stat pill yang pernah diambil
darinya sudah ter-vendor sebagai kode di compiler, jadi penolakan ini tidak
merusak build. Tiap record membawa objek `audit` (verdict, skor kredibilitas,
komit/rilis terakhir, bintang, bukti lisensi, alasan verdict) + `category` +
`champion`/`championReason` atau `backupFor`.

### Peta kategori → juara → cadangan (37 kategori + 1 kosong)

| # | Kategori | Juara | Cadangan | Alasan pemilihan |
|---|---|---|---|---|
| 1 | Animasi runtime | `gsap` | `motion` | gsap satu-satunya runtime animasi yang benar-benar di-vendor; motion hanya pola React |
| 2 | Animasi scroll pin/scrub | `scrolltrigger` | `scroll-craft` | satu-satunya runtime pin/scrub situs statis (43.380 B); scroll-craft hanya pola |
| 3 | Smooth scroll | `lenis` | — | skor 5, MIT, 13 KB, nol dependensi; satu-satunya di kategori |
| 4 | Ikon | `lucide` | `tabler-icons` | skor 5, ISC terverifikasi dari file LICENSE, rilis 1.90.0 11 Des; Tabler cadangan (MIT, 6.500+ ikon, sama aktif) — satu set ikon per proyek |
| 5 | Font | `google-fonts` | — | skor 5, OFL-1.1 per keluarga; satu-satunya sumber font |
| 6 | Sistem komponen (pola) | `shadcn-ui` | `radix-primitives, daisyui, react-bits` | paling matang/aktif (130.498 bintang, rilis 4.24.1 4 Des); dibangun di atas Radix — Radix cadangan sebagai lapisan primitif; daisyui cadangan token; react-bits skor 3 + Commons Clause (jangan salin verbatim) |
| 7 | Efek komponen | `magic-ui` | — | pola marquee/border-beam sudah dirender compiler sebagai CSS murni; satu-satunya di kategori |
| 8 | Prinsip gerak | `emilkowalski-skills` | — | skor 5, MIT, prinsip micro-interaction tanpa dependensi runtime; satu-satunya di kategori |
| 9 | 3D/WebGL | `threejs` | `ogl` | aktif (r187 30 Okt 2026), 120.892 bintang, MIT; OGL cadangan tapi nyaris mati suri (komit terakhir Apr 2025, skor 3) — renderer threejs SUDAH ADA di head c410b859 (renderWebglSection + webglScript, terbukti di registry-proof); renderer OGL masih BELUM ADA |
| 10 | Arah desain (art direction) | `taste-skill` | `frontend-design, web-design-guidelines` | satu-satunya yang benar-benar dipakai sebagai input art-direction ADES; frontend-design (Anthropic) + web-design-guidelines (Vercel) cadangan resmi |
| 11 | Pola & token UX | `ui-ux-pro-max-skill` | — | satu-satunya sumber pola/token UX (meter kelengkapan, target sentuh 44px); sudah dipakai di Arunika |
| 12 | Sistem desain brand (referensi) | `awesome-design-md` | — | 130+ DESIGN.md brand, MIT, aktif; satu-satunya di kategori |
| 13 | Copywriting | `copywriting` | — | skill coreyhaines31/marketingskills, MIT, aktif; satu-satunya skill copywriting bernama persis |
| 14 | Strategi konten | `content-strategy` | — | satu-satunya di kategori; repo sama dengan copywriting |
| 15 | SEO | `seo-audit` | `ai-seo` | seo-audit = audit (pas dengan QA ADES); ai-seo cadangan (generasi, bukan audit) — satu juara, bukan dua |
| 16 | Hook media sosial | `hook-generator` | — | satu-satunya di kategori; skor 3 (repo kecil 4.919 bintang) — juara terlemah, pantau |
| 17 | Infografik | `baoyu-infographic` | — | satu-satunya di kategori; staticSiteFit false (output raster) — dipakai sebagai proses aset, bukan runtime |
| 18 | Audit rasa/desain | `impeccable` | `hallmark, unslop` | skor 5, paling aktif (komit+rilis 11 Des), 125.342 bintang; hallmark = pass 2, unslop = redline pasca-render — keduanya cadangan, bukan juara kedua |
| 19 | Anti-slop copy | `cc-polymath` | `humanizer (pending)` | satu-satunya verified di kategori; skor 3, sunyi sejak Feb 2026 — juara dengan catatan, humanizer tetap pending (provenance video tak terbukti) |
| 20 | Wawancara kritik | `grill-me` | — | satu-satunya di kategori; planned/belum pernah jalan di ADES — juara yang belum dieksekusi |
| 21 | Aksesibilitas | `axe-core` | — | skor 5, MPL-2.0, standar a11y; satu-satunya di kategori |
| 22 | Standar performa | `lighthouse` | — | skor 5, repo Google, Apache-2.0; satu-satunya di kategori — BELUM pernah dieksekusi di repo, gap ADES |
| 23 | Keamanan | `cloudflare-security-audit-skill` | `trailofbits-skills, security-and-hardening` | skor 5, repo resmi Cloudflare; trailofbits (CC BY-SA, atribusi) + security-and-hardening (pandu tulis aman) cadangan dengan peran berbeda |
| 24 | Review browser E2E | `playwright` | `playwright-cli, agent-browser, webapp-testing, browser-act` | skor 5, Microsoft, SUDAH dieksekusi nyata di ADES; playwright-cli (CLI agen, repo mandiri) + agent-browser + webapp-testing + browser-act cadangan — satu juara driver, bukan empat |
| 25 | Riset web | `firecrawl` | `browser-use` | satu-satunya scraper; AGPL-3.0 — pemakaian metode/API saja, JANGAN salin kode; browser-use cadangan (planned-only) |
| 26 | Metodologi build | `superpowers` | `ponytail` | skor 5, 336.338 bintang, v7.0.2; ponytail cadangan (disiplin minimal-code, skor 3, repo 6 bulan) |
| 27 | Tool desain / handoff | `penpot` | — | skor 5, MPL-2.0, matang sejak 2015, rilis 2.20.0 9 Des; satu-satunya tool desain |
| 28 | Desain → kode | `screenshot-to-code` | `onlook` | screenshot→kode via LLM (butuh API key); onlook cadangan (editor visual) |
| 29 | Pembuatan skill | `skill-creator` | — | skill resmi Anthropic, Apache-2.0, 207.033 bintang; satu-satunya di kategori |
| 30 | Penemuan skill | `find-skills` | — | skill resmi Vercel, MIT, aktif; satu-satunya di kategori |
| 31 | Pemrosesan dokumen | `pdf` | — | skill resmi Anthropic (document-skills); satu-satunya di kategori — peran pendukung |
| 32 | Format catatan | `obsidian-markdown` | — | skill resmi Obsidian, MIT; satu-satunya di kategori — peran pendukung |
| 33 | Video dari HTML | `hyperframes` | — | skor 5, Apache-2.0, 98.660 bintang, aktif; satu-satunya di kategori — toolchain berat (Puppeteer+FFmpeg), bukan runtime halaman |
| 34 | Katalog komponen | `storybook` | — | skor 5, MIT, 91.964 bintang; satu-satunya di kategori — pattern-only, JANGAN jadi dependensi runtime |
| 35 | Review kode | `code-review-and-quality` | — | skor 5, MIT, 124.163 bintang, rilis 0.6.19 3 Des; gate review pra-merge — satu-satunya di kategori |
| 36 | Pipeline ship | `gstack` | — | MIT, 143.564 bintang, aktif; review + browser-QA + ship — satu-satunya di kategori |
| 37 | Dokumen kanvas | `canvas-design` | — | skill resmi Anthropic, Apache-2.0; satu-satunya di kategori — peran pendukung |

Kategori kosong: **Minimalisme** — caveman HELD (klaim token-saving tak
terukur); kategori KOSONG, jangan paksakan juara.

Juara terlemah: hook-generator (skor 3), cc-polymath (skor 3, sunyi 9,5
bulan), grill-me (belum pernah dieksekusi). Gap integrasi yang masih terbuka (diperbarui Fase 9, head `c410b859`):
renderer OGL BELUM ADA (renderer threejs SUDAH ADA — renderWebglSection +
webglScript, terbukti di registry-proof); Lucide SUDAH di-emit compiler
(iconSvg, terbukti di registry-proof — tapi BELUM dipakai Pilot 1);
Lighthouse belum pernah dieksekusi di repo; Lenis di-vendor v1.1.18 sementara
head repo v1.3.30 (drift versi); galeri horizontal + SplitText masih tanpa
renderer; border-beam / dot-pattern magic-ui + spotlight react-bits TIDAK
terbukti di compiler (grep 0 hit) — jangan diklaim ter-render. Detail penuh: `~/workspace/ades-phase8/AUDIT_REPORT.md`
(lokal; tidak di-push) + `champions.json`.

## Fase 9 — Filter per tuas output (12 Des 2026 — field `lever`/`role` ikut push Fase 10)

Satu tuas = satu hal yang BERUBAH di hasil render halaman. Satu tuas punya
tepat SATU pemain; yang berebut tuas yang sama jadi cadangan; yang tidak
memegang tuas apa pun di output jadi penasihat (tetap di registry, tidak
ikut build). 37 juara Fase 8 disaring ke 8 pemain + 29 penasihat; 22
non-juara jadi cadangan tuas; 9 record lain (pending/rejected/tanpa
kategori) penasihat tanpa tuas.

### Tuas yang ada — pemainnya

| Tuas | Pemain | Cadangan | Bukti render pemain |
|---|---|---|---|
| `motion` | `gsap` | `motion` | `motionScript()` compile.mjs:959; vendor/gsap.min.js di 4 contoh |
| `scroll-motion` | `scrolltrigger` | `scroll-craft` | vendor/ScrollTrigger.min.js; heroScript pin branch compile.mjs:1025 |
| `smooth-scroll` | `lenis` | — | `lenisScript()` compile.mjs:1079; vendor/lenis.min.js dimuat Pilot 1 |
| `ikon` | `lucide` | `tabler-icons` | `iconSvg()` compile.mjs:1686, dipanggil :1704; SVG data-lucide di registry-proof |
| `tipografi` | `google-fonts` | — | `<link>` fonts.googleapis di Pilot 1; compiler mengimplikasikan google-fonts compile.mjs:2077 |
| `komponen` | `shadcn-ui` | `radix-primitives`, `daisyui`, `react-bits` | `renderCardGrid()` compile.mjs:1448 + `renderForm()` :1817 |
| `efek` | `magic-ui` | — | `renderMarquee()` compile.mjs:1370 + CSS marquee :338-343; class="marquee" di Pilot 1 |
| `3d` | `threejs` | `ogl` | `renderWebglSection()` compile.mjs:1169 + `webglScript()`; three-canvas di registry-proof |

### Tuas yang hanya dipegang penasihat (tanpa pemain)

| Tuas | Penasihat utama | Keterangan |
|---|---|---|
| `copy` | `copywriting` (+ `cc-polymath` menilai, `hook-generator` hook) | Kata-kata halaman dari content/kontrak; skill hanya memandu/menilai |
| `arah-desain` | `taste-skill` (+ `awesome-design-md` referensi) | Arah visual lewat direction spec, bukan kode render |
| `struktur` | `content-strategy`, `screenshot-to-code` | Menasihati pilihan section/layout; struktur milik compiler |

### Tuas yang KOSONG (tidak ada juaranya)

- **`struktur` (layout/komposisi section) — tanpa pemain.** Compiler + kontrak
  yang menentukan section apa yang ada dan urutannya. Inilah penyebab
  struktural output selalu mirip Roda Pagi: satu scaffold, tidak ada repo
  yang memegang diversifikasi layout. Bagian B Fase 9 (fidelity Senja +
  Arunika) harus mengisi ini — bukan dengan menambah juara, tapi dengan
  renderer/pola layout baru.
- **`trust` (bukti/kepercayaan: testimoni, bukti sosial) — tanpa pemain.**
  Renderer `renderTestimonials()` ada di compiler (compile.mjs:1609) tapi
  kontennya dari brief; tidak ada juara yang memegang bukti.

### Penasihat tanpa tuas (41 record, `lever: null`)

QA + proses + meta + pendukung: `playwright`, `axe-core`, `lighthouse`,
`impeccable`, `hallmark`, `unslop`, `seo-audit`, `ai-seo`,
`cloudflare-security-audit-skill`, `trailofbits-skills`,
`security-and-hardening`, `code-review-and-quality`, `gstack`,
`playwright-cli`, `agent-browser`, `webapp-testing`, `browser-act`,
`browser-use`, `firecrawl`, `superpowers`, `ponytail`, `onlook`,
`screenshot-to-code` (punya tuas `struktur` sebagai penasihat — lihat atas),
`penpot`, `grill-me`, `baoyu-infographic`, `skill-creator`, `find-skills`,
`pdf`, `obsidian-markdown`, `canvas-design`, `hyperframes`, `storybook`,
`tailwindcss` (punya tuas `komponen` sebagai penasihat token), + 8 pending
(`caveman`, `design-md`, `remotion-best-practices`,
`security-best-practices`, `skill-scanner`, `vercel-react-best-practices`,
`youtube-thumbnail`, `humanizer`) + 1 rejected (`uiverse-galaxy`).
QA tidak mengubah render — ia mengukur dan menggagalkan build. Itu peran
yang sah, tapi bukan tuas.

### Koreksi atas dokumen ini yang ditemukan saat filter

1. **Kolom `Cadangan` di tabel kategori di atas RUSAK di live head
   `c410b859`:** 13 baris menampilkan `onlook` sebagai cadangan padahal
   cadangan sebenarnya dari `champions.json` Fase 8 berbeda (mis. Animasi
   runtime → `motion`, Ikon → `tabler-icons`, 3D → `ogl`). Hanya baris
   Desain → kode yang benar (`onlook`). Draf ini memperbaikinya; perbaikan
   ini WAJIB ikut push Fase 9 (bukan sekadar kosmetik — cadangan yang salah
   menyesatkan build).
2. **Renderer threejs SUDAH ADA** (bukan 'BELUM ADA' seperti kata audit
   Fase 8) — ditambahkan pasca-audit di head `c410b859`.
3. **Lucide SUDAH di-emit compiler** (`iconSvg`, Fase 8) — klaim Fase 7A
   'compiler emits no Lucide icon' sudah kedaluwarsa; buktinya di
   registry-proof (Pilot 1 sendiri belum memakai ikon).
4. **Tidak terbukti ter-render — jangan diklaim:** border-beam /
   dot-pattern magic-ui dan spotlight react-bits (grep 0 hit di
   `compile.mjs`); hanya marquee magic-ui yang ter-render.

## Fase 10 — Sub-tuas + registry terbuka (12 Des 2026)

**Hitungan:** 48 sub-tuas (2 baru: `other.infographic-asset`, `qa.seo-audit`).
29 ber-pemain, 19 kosong; 2 tanpa pemegang sama sekali (`trust.guarantee`,
`other.design-to-code`). 16 pemain distinct, 30 cadangan, 27 penasihat.
5 record baru — `hyperui`, `flowbite`, `photoswipe`, `open-props`,
`web-vitals` — semuanya `verified`, semuanya pemain. Perubahan `role` vs
Fase 9 (11 record): advisor → pemain: `axe-core`,
`cloudflare-security-audit-skill`, `playwright`; advisor → cadangan:
`awesome-design-md`, `canvas-design`, `code-review-and-quality`,
`content-strategy`, `gstack`, `lighthouse`, `screenshot-to-code`,
`tailwindcss`. Detail lengkap (lokal, tidak di-push):
`~/workspace/ades-phase10/SUBLEVER_TABLE.md`.

### Pemain per sub-tuas (29)

| Sub-tuas | Pemain | Cadangan |
|---|---|---|
| motion.scroll-motion | gsap | — |
| motion.pin-scrub | scrolltrigger | gsap, scroll-craft |
| motion.parallax | scrolltrigger | gsap |
| motion.reveal-entrance | gsap | motion, scrolltrigger |
| motion.smooth-scroll | lenis | — |
| motion.scene-3d | threejs | ogl |
| struktur.section-composition | hyperui | awesome-design-md, screenshot-to-code |
| struktur.section-order-rhythm | hyperui | content-strategy |
| struktur.grid-spacing | open-props | tailwindcss, awesome-design-md |
| struktur.hero-layout | flowbite | canvas-design |
| struktur.nav-header | hyperui | flowbite |
| trust.testimonials | hyperui | — |
| trust.proof-screenshots | flowbite | — |
| trust.credibility-affiliation | hyperui | — |
| trust.contactable | hyperui | — |
| tipografi.display-font | google-fonts | — |
| tipografi.body-font | google-fonts | — |
| tipografi.type-scale | open-props | awesome-design-md |
| ikon.icon-set | lucide | tabler-icons |
| ikon.icon-style | lucide | — |
| komponen.cards | shadcn-ui | daisyui |
| komponen.forms | shadcn-ui | radix-primitives |
| komponen.cta | shadcn-ui | daisyui |
| komponen.marquee | magic-ui | — |
| komponen.gallery | photoswipe | — |
| qa.a11y | axe-core | web-design-guidelines |
| qa.performance | web-vitals | lighthouse |
| qa.security | cloudflare-security-audit-skill | trailofbits-skills, security-and-hardening, code-review-and-quality |
| qa.browser-review | playwright | playwright-cli, agent-browser, browser-act, browser-use, webapp-testing, onlook, gstack |

**Tetap kosong (19, tanpa pemain):** motion.micro-interaction,
struktur.hierarchy, trust.guarantee, copy.headline, copy.sub-copy,
copy.cta-copy, copy.faq-objections, copy.seo-copy, qa.taste-design,
qa.seo-audit, other.video, other.docs, other.skill-creation,
other.workflow-method, other.design-handoff, other.design-to-code,
other.research, other.component-catalog, other.infographic-asset. Dari
19 ini, 17 punya penasihat/cadangan; kekosongan copy, taste, dan other
adalah sifat tuasnya (kata, selera, proses dipegang agen + skill, bukan
runtime), bukan kegagalan pencarian — kecuali `trust.guarantee` dan
`other.design-to-code` yang memang belum punya sumber terverifikasi.

### Registry terbuka: 73 record adalah titik awal, bukan batas

Repo baru **boleh masuk kapan saja** bila memenuhi semua kriteria di bawah,
diverifikasi lewat GitHub API + isi repo (bukan klaim pihak ketiga); repo
yang sudah ada **boleh ditantang dan diganti** — tapi hanya lewat
pertandingan per sub-tuas, bukan dengan menumpuk. Prinsip yang tidak
berubah sejak Fase 8/9: satu sub-tuas, satu pemain; jangan longgarkan gate
demi lolos; jangan mengarang/meng-attestasi fakta yang tidak ada; status
`verified` / `pending` / `rejected` tidak diubah tanpa verifikasi ulang.

1. **Repo terverifikasi.** Repo GitHub publik yang bisa dibuka dan dibaca
   (bukan 404, bukan fork/klon tanpa repo asli).
2. **Lisensi terverifikasi.** File `LICENSE` di root repo atau
   `license.spdx_id` dari GitHub API yang menyatakan lisensi permissive
   yang jelas (MIT, Apache-2.0, ISC, MPL-2.0, OFL, GreenSock Standard
   untuk GSAP). `NOASSERTION` atau tanpa file `LICENSE` = pending, tidak
   boleh masuk — berapa pun bintangnya.
3. **Aktivitas.** Push/komit/rilis dalam 2 tahun terakhir. Dorman >2 tahun
   ditolak sebagai juara (bar yang sama dengan penolakan `uiverse-galaxy`
   di Fase 8).
4. **Cocok dengan output statis satu halaman.** Runtime harus bisa
   di-vendor sebagai file (seperti GSAP/Lenis) atau polanya bisa
   diterjemahkan ke CSS vanilla compiler tanpa build step. React/Vue-only
   dan framework penuh ditolak sebagai runtime/pemilik tuas. Pola dari
   library Tailwind (HyperUI, Flowbite) diterima **sebagai pola yang
   diterjemahkan**, bukan class Tailwind mentah.
5. **Mengisi atau memenangkan satu sub-tuas.** Repo harus mengisi sub-tuas
   kosong, atau jelas lebih kompeten dari juara/cadangan saat ini **pada
   sub-tuas itu** (bukan "secara umum bagus").

**Cara menantang juara:** tantangan diajukan per sub-tuas, bukan per repo,
dengan bukti file-per-file (file/dokumen di repo, atau fungsi render di
compiler — bukan deskripsi repo atau klaim bintang). Bila menang, juara
lama **turun jadi cadangan** (tidak dihapus — kecuali statusnya
`rejected`/`pending` karena lisensi/dormansi). Bila kalah, dicatat sebagai
cadangan, referensi pola, atau ditolak — **agar tidak dicari ulang** — dan
tidak ditambahkan sebagai pemain kedua. **Keputusan dicatat dengan
konfliknya:** bila keputusan final bertentangan dengan rekomendasi audit,
konflik itu ditulis di sini, bukan disembunyikan.

### Tiga konflik Fase 10 + resolusi

1. **HyperUI pemain 6 sub-tuas vs batchA3 "cadangan saja"** (pola Tailwind
   v4 harus diterjemahkan; jalur terjemahan belum terbukti). DITERIMA
   sebagai pemain setelah verifikasi template repo `markmead/hyperui`
   head `01d8d6d95` (`saas-landing-page.mdx`, `pricing-page.mdx`,
   `testimonials.mdx`, `logo-clouds.mdx`, `headers.mdx`, `faqs.mdx`,
   `contact-forms.mdx`) dan jalur terjemahan dibuktikan di Pilot 1 v5:
   urutan template → urutan section kontrak; logo-clouds/faqs → CSS
   vanilla compiler; tanpa class Tailwind mentah.
2. **Flowbite pemain vs batchA3 "verified — TAPI tidak direkomendasikan"**
   (Flowbite Blocks Pro berbayar/EULA terpisah). DITERIMA sebagai pemain:
   `jumbotron.md` (SHA `45a17840`, 6 contoh gratis; satu-satunya sebutan
   'Blocks' adalah pranala "More examples", bukan paywall) dan
   `device-mockups.md` (SHA `669ed755`, 7 contoh gratis, 0 sebutan
   Blocks/Pro) — pola yang dipakai seluruhnya dari bagian gratis/MIT.
3. **web-vitals pemain tanpa syarat vs outside-search** (pemain bila
   mengukur build nyata). DITERIMA sebagai pemain dengan syarat dipenuhi:
   `scripts/measure-web-vitals.mjs` mengukur build nyata; Pilot 1 v5:
   LCP 256 ms (good), CLS 0 (good), INP 48 ms (good).

### Implementasi di Pilot 1 v5 (bukti render)

- **struktur.section-composition + section-order-rhythm (HyperUI):**
  urutan 11 section baru — hero → Dibangun Dengan → Kenapa ADES → Cara
  Kerja → Layanan & Harga → Adegan 3D → Contoh Nyata → FAQ → Jam &
  Lokasi → Siap Pesan? → footer. Slot testimoni DILEWATI (Pilot 1 tidak
  punya testimoni; mengarang testimoni dilarang). Slot social proof diisi
  dinding "Dibangun Dengan" (14 pemain nyata).
- **komponen.gallery + trust.proof-screenshots (PhotoSwipe + Flowbite):**
  3 figure ber-caption (4 bersama hero figure, ≥ galleryMin 4); mockup
  laptop ×2 + phone ×1; lightbox berfungsi (klik → `.pswp--open`, Esc
  menutup); lazy-init saat galeri masuk viewport.
- **tipografi.type-scale (Open Props):** H1 fluid-3 (84→56 px @1440,
  40→35,1 px @390), H2 fluid-2 (40→40 px @1440, 28→24 px @390), body
  17 px tetap.
- **QA v5:** build 223/223 + validator 467/467; qa-commercial 28/29
  (satu fail yang sama dengan v4: signal cap 7 vs 6 — baris H1 hijau
  disengaja, diterima, gate tidak dilonggarkan); qa-site 0 CRIT /
  24 MAJOR (20 font CDN sandbox + 3 lazy-image artifact + 1 WebGL
  fallback pre-existing).

### Penantang yang dinilai (tidak ganti juara)

- `juliangarnier/anime` (MIT, 75.656 bintang) — reserve; tidak ganti gsap
  (tanpa pin/scrub; dua runtime animasi = bloat).
- `fontsource/fontsource` (MIT) — reserve; self-host font tanpa CDN, tapi
  butuh file font biner (woff2) yang tidak bisa di-push via connector.
- `twbs/bootstrap` (MIT, 175.187 bintang) — referensi pola saja (grid
  12-kolom + navbar); framework penuh bentrok dengan CSS vanilla.

### Yang ditolak (19 repo — alasan: lisensi, dormansi, React-only, duplikat, NOT FOUND)

`BlackrockDigital/startbootstrap`, `remotion-dev/remotion`,
`GoogleChrome/web.dev`, `5t3ph/smolcss`, `una/1linelayouts`,
`cruip/open-react-template`, `IanLunn/Hover`, `cwsdigital/tailwind-utopia`,
`cferdinandi/smooth-scroll`, `tailwindlabs/headlessui`, `picocss/pico`,
`jgthms/bulma`, `michalsnik/aos`, `bristweb/cred`, `html5up`,
`rachelandrew/gridbyexample`, `trys/utopia`, `every-layout.dev`,
`trys/utopia-core`. Detail per repo di
`~/workspace/ades-phase10/OPEN_REGISTRY_MECHANISM.md` (lokal).

## Why this registry exists

Arunika Barbershop — the 8.5/10 benchmark — was built by mining named
patterns from ~18 public repos, and its page carries a "Dibangun Dengan" wall
listing its sources: name, repo, what each one does on the page, and its
state (used directly, pattern only, deliberately not used, planned). The
ADES compiler was closed: the only vendored library was GSAP copied from
Roda Pagi, with no mechanism for a contract to declare a resource, no
license check, and no credits in the output.

Fase 6A built the mechanism (declare → license-check → credit). **Fase 7A
turns the registry from a catalogue into the design engine: every record
now names the workflow stage it serves, the contribution it makes at that
stage, the concrete output it produces there, and HOW it is integrated —
runtime code in the built page, code that runs during build/QA, a pattern
re-implemented as local CSS/JS, a process the agent applies by following
the playbook, a referenced standard, or planned/pending.** A record that is
only listed but never used in the workflow says so in its own `workflow`
field — "planned" or "pending" — instead of pretending to be integrated.
The map below is the registry's front page; the alphabetical table is
kept only as an index.

## The workflow map — stage → repo → contribution

The seven ADES steps are `docs/ades-playbook.md` §7 (Step 1 Brief → Step 2
Look at real websites → Step 3 One direction → Step 4 Visual Contract →
Step 5 Build → Step 6 Render and verify → Step 7 Handover). Step 4 has no
external repo: the registry itself + the schema + the validators ARE the
mechanism there. Each repo has exactly one primary role; a secondary role
is recorded in the record's `workflow.evidence` when it genuinely has one.

Integration values (`workflow.integration`):

| Value | Meaning | Examples |
|---|---|---|
| `runtime` | Code runs in the built page. | gsap, scrolltrigger, lenis, google-fonts |
| `build-time` | Code runs during build/QA, never in the page. | playwright, axe-core |
| `pattern` | The pattern is re-implemented as local CSS/JS; no upstream code runs. | tailwindcss, shadcn-ui, magic-ui, scroll-craft, storybook |
| `process` | The agent applies it by following the playbook; no code execution. | taste-skill, impeccable, ponytail, unslop |
| `standard` | A referenced bar, not executed. | lighthouse |
| `planned` | License verified, but not yet executed/applied. | browser-use, threejs, ogl |
| `pending` | License/identity not verified, or Held — MUST NOT be used. | humanizer, caveman |

### Step 1 — Brief

| Repo | Integration | Contribution at this step | Output |
|---|---|---|---|
| `grill-me` | process | Interview that clarifies a vague idea before the brief is written (round by round, one question at a time, max 3 rounds). | Filled brief template (§1) or marked placeholders. Planned — not run (§8.8). |
| `superpowers` | process (secondary) | Brainstorming: explores directions, records the rejected ones. | 2–3 alternatives + one-line reason each in the project notes. Primary role is Step 5. |

### Step 2 — Look at real websites

| Repo | Integration | Contribution at this step | Output |
|---|---|---|---|
| `firecrawl` | process | Reference content extracted to clean markdown for analysis (never to copy). | Benchmark pack. Optional aid — NOT executed in the repo; the executed tool is `scripts/reference-inspector.mjs` (Playwright). AGPL-3.0: never copy core code. |
| `screenshot-to-code` | process | A reference screenshot broken down into layout structure, hierarchy, components. | Reference analysis (Step 2). Optional aid — NOT executed in the repo. Binding copyright warning: never copy the reference's identity. |
| `playwright` | build-time (secondary) | Drives the reference inspector in a real browser (1440px + 390px renders). | Captured renders + measurements in the benchmark pack. Executed: `scripts/reference-inspector.mjs:342`. Primary role is Step 6. |

### Step 3 — Write one direction

| Repo | Integration | Contribution at this step | Output |
|---|---|---|---|
| `taste-skill` | process | Art direction anti-template, from the reference images. | Direction spec + art-direction contract (8 slots). |
| `ui-ux-pro-max-skill` | process | UX input: tokens + patterns (booking meter, visible step status, ≥44px touch targets). | Meter + step status in the booking form design; touch-target rule for QA. |
| `impeccable` | process (secondary) | Design vocabulary for the direction (anti-generic words for what to keep/cut). | Direction vocabulary. Primary role is Step 6 (audit pass 1). |
| `hallmark` | process (secondary) | Second anti-slop lens, known at direction time. | Direction check against template-ness. Primary role is Step 6 (audit pass 2). |
| `penpot` | process | Design handoff: colour tokens, spacing, layout agreed before build. | Token agreement before build. NOT executed in the repo — process pattern only. |

### Step 4 — Visual Contract

No external repo. The mechanism is the registry itself: the schema
(`schemas/visual-contract-v2.7.schema.json`), the structural validator
(`src/compiler/validate-contract.mjs` — declared AND pattern-required
resources must resolve to `verified` records), and the repo validator.
Output: `visual-contract.json`, validated. A contract that needs a
resource no verified record covers FAILS here — add the record first, or
drop what needs it.

### Step 5 — Build

| Repo | Integration | Contribution at this step | Output |
|---|---|---|---|
| `ponytail` | process | Minimal-code ladder (7 rungs) before writing code, adding a dependency, a component, or a section. | Rung used recorded in the project notes; audit of existing components. Run 2026-12-03 (audit). |
| `superpowers` | process | Contract-first + TDD + hypothesis-driven debug: the contract + QA targets are the initial specification. | Implementation plan; correction rounds as hypothesis → render evidence → result. Planned — not run. |
| `tailwindcss` | pattern | Design tokens (utility-first): colour, spacing, radius consistent across components. | Tokens in the compiler CSS (`cssFor`), not Tailwind runtime. |
| `shadcn-ui` | pattern | Button / card / form component patterns. | Service cards + booking summary panel (`renderCardGrid`, `renderForm`). One component system per project — never mix with daisyUI. |
| `daisyui` | pattern | Component tokens, ALTERNATIVE to shadcn-ui (button radius 10px, pill badge, 3rem button height). | Component tokens in the compiler CSS. Never mixed with shadcn-ui in one site. |
| `radix-primitives` | pattern | Accessibility basis for interactive components (accordion FAQ, radio-group choices). | FAQ `<details>` + option-grid radios in the booking form. |
| `lucide` | pattern | The project's ONLY icon set (SVG, no emoji). | Inline SVG icons in the original Arunika HTML. **GAP: the compiler emits no Lucide icon** — its only inline SVG is the hand-drawn eye icon. No icon component exists yet; Pilot 1 v3 is the place to add one. |
| `tabler-icons` | pattern | Icon set ALTERNATIVE — documented reserve, deliberately NOT used when Lucide is chosen. | No page output (one icon set per project). |
| `gsap` | runtime | Motion runtime: hero load-in, scroll reveals, parallax, pin/scrub. | `vendor/gsap.min.js` + inline motion layer (`motionScript`). Auto-vendored from this record's `artifacts`. |
| `scrolltrigger` | runtime | Scroll runtime: pin + scrub for all scroll-based motion. | `vendor/ScrollTrigger.min.js` + `gsap.registerPlugin(ScrollTrigger)`. Auto-vendored from this record's `artifacts`. |
| `lenis` | runtime | Smooth-scroll runtime (only when `motion.lenis.enabled`). | `vendor/lenis.min.js` + `lenisScript` (off on touch + reduced motion). Auto-vendored from this record's `artifacts`. |
| `google-fonts` | runtime | Font families (Archivo, Archivo Narrow, Fraunces, Inter — OFL-1.1 per family). | `<link>` fonts.googleapis in `<head>`, from the contract's `external.dependencies`. |
| `threejs` | planned | WebGL signature scene (the build's single WebGL slot). | **NOTHING YET — no renderer in the compiler.** Pattern exists; auto-vendor + renderer are owed. |
| `ogl` | planned | WebGL shader signature (the build's single WebGL slot). | **NOTHING YET — no renderer in the compiler.** Direction picks ONE of threejs/ogl; the loser is not built. |
| `magic-ui` | pattern | Animated-component patterns (marquee, border beam, dot pattern), rewritten as pure CSS. | Marquee band (`renderMarquee`) + dot texture CSS. |
| `scroll-craft` | pattern | Scrollytelling: scroll as a timeline. | Sticky process (`renderProcess` + `processScript`, vanilla IntersectionObserver — no GSAP dependency). |
| `motion` | pattern | Spring reveal & stagger easing (feel reference, not runtime). | Easing/durations in `motionScript`. What runs is GSAP/CSS, not the Motion library. |
| `react-bits` | pattern | Spotlight card / press feedback — PATTERN ONLY (a React library, never imported into a static page). | Spotlight/press effects as CSS/vanilla on service cards. Commons Clause: never copy verbatim into a product for sale. |
| `emilkowalski-skills` | pattern | Micro-interaction principles (transform & opacity only, <300ms, ease-out/spring, 80ms stagger). | Motion rules in CSS + `motionScript`. |
| `uiverse-galaxy` | pattern | Exactly ONE curated micro-component: live-availability stat pill. | Pill "Slot hari ini terbuka" in the booking summary. Not a generic element gallery. **Fase 8: REJECTED (dorman) — pill sudah ter-vendor sebagai kode di compiler; jangan deklarasikan record ini lagi.** |

### Step 6 — Render and verify

| Repo | Integration | Contribution at this step | Output |
|---|---|---|---|
| `playwright` | build-time | Rendered QA driver: Chromium — overflow, console errors, rendered contrast, screenshots, live interactions, axe injection. | Results of `scripts/qa-site.mjs` + `scripts/qa-commercial.mjs` + `scripts/reference-inspector.mjs` + `scripts/measure-motion-patterns.mjs`. **EXECUTED** — this corrects the Fase 6A card that called it "planned". |
| `axe-core` | build-time | Accessibility floor in rendered QA (never a verdict). | axe findings in the qa-site report (MINOR when the run fails — a11y NOT fully verified). |
| `lighthouse` | standard | Quality target: performance, accessibility, best practice, SEO. | Targets in the handover — NOT a run result. **NOT executed in the repo** (no Lighthouse run in `scripts/`). Never claim a Lighthouse score. |
| `browser-use` | planned | Tool-assisted QA: clicks the primary flow end-to-end on the project's own preview. | **NOTHING YET — the tool is not installed/run in this environment.** Playwright is the executed driver. A check the tool cannot run is marked NOT VERIFIED, never claimed as a pass. |
| `unslop` | process | Fresh-context critique: 9-pass redline on the render + the one writing-rules source (33 numbered rules). | Redline checklist + template check; findings cite rule numbers. Run 2026-12-03. |
| `cc-polymath` | process | Anti-slop executable, third layer: `detect_slop.py` scores the final copy 0–100 + specific findings. | Slop score + findings (read-only run). Run 2026-12-03: 0/100 on the build, 100/100 control. |
| `impeccable` | process | Anti-slop audit pass 1 on the render, against the ban list. | Audit findings + corrections (max 2 rounds), then convergence. |
| `hallmark` | process | Anti-slop audit pass 2 (after Impeccable). | Audit findings + corrections (Arunika's "Kenapa Arunika" grid went asymmetric). |
| `trailofbits-skills` | process | Selective security audit: supply-chain-risk-auditor over loaded CDN/npm dependencies + static-analysis patterns. | Supply-chain findings (lightweight form, only when the project has a surface worth auditing). Planned — not run. CC BY-SA 4.0: attribute + share-alike on adaptation. |
| `cloudflare-security-audit-skill` | process | Security audit, 6 phases, lightweight form (phases 1–4 over dependencies + forms + external links). | `findings.json` + verdicts `confirmed` / `needs_validation` / `rejected`. Run 2026-12-03 (worked example: `esc()` fix; 7 candidates checked and rejected). Repo verified; its identity as the video's repo is NOT VERIFIED. |
| `humanizer` | pending | CANDIDATE writing-rules source (26 patterns) — NOT chosen (Unslop is the one source). | Nothing. **PENDING: identity as the video's repo NOT VERIFIED** (candidate `blader/humanizer`); do not cite it as the video's repo until the owner supplies the exact link. |
| `onlook` | process | Visual edit review: check hover, spacing, and state directly on the element before release. | Pre-release visual review. NOT executed in the repo — process pattern only. |
| `storybook` | pattern (secondary) | Component documentation pattern (name, function, states). | Component catalogue (see Step 7, its primary role). |

### Step 7 — Handover

| Repo | Integration | Contribution at this step | Output |
|---|---|---|---|
| `storybook` | pattern | Component documentation: every core component with all its states. | Internal component-catalogue page (the lightweight Storybook form for static sites) in the handover packet. |
| `caveman` | pending | HELD — not used. | Nothing. **PENDING/HELD** (playbook §8.2): no CLI to wrap; "say less" clashes with the QA evidence §5 demands. |

## Record format

One JSON file per resource at `data/resources/<slug>.json`, following the
pattern-library convention (`data/patterns/<slug>.json` — one record per
file, kebab-case slug). Every record has these fields (Fase 6A's 13, plus
Fase 7A's `workflow`, plus `artifacts` on runtime libraries):

| Field | Meaning |
|---|---|
| `name` | Registry slug (kebab-case, unique, = filename). |
| `displayName` | Human name as the source site writes it. |
| `repo` | Canonical `owner/repo` (after a move, the NEW location). |
| `url` | `https://github.com/<repo>`. |
| `license` | SPDX id when one exists; otherwise the exact license name as the repo states it. |
| `licenseUrl` | Where the license text lives (repo LICENSE file, or the vendor's license page when the repo carries none). |
| `licenseVerified` | Date the license was verified (`YYYY-MM-DD`). |
| `licenseVerifiedVia` | HOW it was verified — the exact source, so a later check can repeat it. |
| `kind` | `pattern` / `library` / `icon-set` / `font` / `tool` / `audit-pattern` / `audit-standard` / `process-pattern`. `pattern` means only the pattern was used (rewritten as local CSS/JS); `library` means code is loaded. |
| `use` | What the resource does on the site that declares it — copied from that site's own "Dibangun Dengan" card where one exists, never invented. |
| `arunikaState` | The state string from Arunika's card (`pola dipakai`, `dipakai langsung`, `acuan saja`, `alternatif, tidak dipakai`, `pola QA (direncanakan)`, …). Empty of meaning for non-Arunika resources. Historical: it records the card's wording, not the current status — corrections go in `notes` + `workflow`, never by rewriting it. |
| `usedBy` | ADES example sites verified to use it (`roda-pagi`, `pangkas-senja`, `arunika`, `ades-landing-page`). Empty means: in the registry, license verified, but no ADES site verified to use it yet (deliberate non-use and planned-only both land here — read `arunikaState` + `notes`). |
| `status` | `verified` or `pending`. |
| `notes` | Corrections, moves, and restrictions that change how the resource may be used. |
| `workflow` (Fase 7A) | `{ step, role, contribution, output, integration, evidence }` — the primary workflow slot (exactly one), what it contributes there, the concrete output, how it is integrated (`runtime` / `build-time` / `pattern` / `process` / `standard` / `planned` / `pending`), and where the integration can be seen (file:line or doc section). A secondary role, when real, is recorded in `evidence`. |
| `artifacts` (Fase 7A, runtime libraries only) | `[{ kind: "js", file, version, cdn, repoPath }]` — how the compiler auto-vendors it: the declared CDN URL when the contract declares it in `external.dependencies`, otherwise the local vendor copy at `repoPath` (the canonical copy already in the repo — binary files cannot be pushed via the connector, so the store is the existing `examples/*/vendor/` dir). |
| `audit` (Fase 8) | `{ auditedAt, verdict, credibilityScore, lastCommit, lastRelease, stars, licenseVerified, licenseEvidenceUrl, verdictReason }` — hasil audit ulang 2026-12-11 dari sumber (GitHub API + file LICENSE mentah). `verdict` adalah `verified` / `pending` / `rejected` dan SELALU sama dengan `status`. |
| `category` (Fase 8) | Kategori juara/cadangan dari peta Fase 8 (`null` bila tidak masuk kategori mana pun: `tailwindcss`, `uiverse-galaxy`; `caveman` = `Minimalisme`, kategorinya yang kosong). |
| `lever` (Fase 9) | Tuas output yang dipegang record ini di hasil render (`motion`, `scroll-motion`, `smooth-scroll`, `ikon`, `tipografi`, `komponen`, `efek`, `3d`, `copy`, `arah-desain`, `struktur`, atau `null` bila tidak memegang tuas render apa pun). |
| `role` (Fase 9) | `player` (memegang tuas — satu per tuas), `reserve` (cadangan tuas yang sama), atau `advisor` (menasihati, tidak me-render). |
| `leverEvidence` (Fase 9) | Bukti konkret tuas di render (file:baris compiler / output build) atau 'tidak terbukti'. |
| `roleReason` (Fase 9) | Alasan peran dari hasil audit Fase 8 (skor, aktivitas, lisensi, kematangan) + hasil filter. |
| `champion` / `championReason` / `backupFor` (Fase 8) | `champion: true` + alasan bila record ini juara kategorinya; `backupFor: "<kategori>"` bila cadangan. Satu juara per kategori; cadangan boleh lebih dari satu. |

## The license rule (never loosened)

- A record is `verified` only when the license text was actually read — from
  the GitHub API `/license` endpoint, from the repo's LICENSE file, or from a
  vendor license page the repo itself points to. `licenseVerifiedVia` names
  the source. No license is ever guessed from the repo's fame or from
  `data/repo-library.json` (whose license column predates verification).
- A record whose license cannot be verified is `pending`, and the compiler
  MUST NOT use it: the structural validator fails any contract that
  declares a `pending` resource, and `compileContract` skips it with a
  visible TODO instead of a credit — and since Fase 7A, THROWS when a
  pattern or motion setting requires it. There are 8 `pending` records
  (Fase 8): `humanizer` (identity as the video's repo not verified) and
  `caveman` (Held by playbook decision, not by license — its Apache-2.0
  license IS verified), plus `design-md` (license MIT verified, but repo
  silent since creation + content belongs to upstream),
  `remotion-best-practices`, `youtube-thumbnail`,
  `security-best-practices`, `skill-scanner`, and
  `vercel-react-best-practices` (license unverified for all five). One
  record is `rejected`: `uiverse-galaxy` (dormant since 2024-09-02) —
  never declare it again; its vendored stat pill survives as copied code.
- A non-OSI license is still a verified license when its text was read, but
  its restrictions travel with the record in `notes` and the compiler never
  hides them: GSAP (custom GreenSock Standard License, no LICENSE file in
  the repo), Firecrawl (AGPL-3.0 — method only, never copy core code),
  react-bits (MIT + Commons Clause — never copy verbatim into a product
  for sale), OGL (Unlicense — public-domain dedication, declared in
  `package.json`; no LICENSE file in the repo).

## Pattern → resource bindings (`requiresResources`)

Every record in `data/patterns/` carries `requiresResources`: the registry
slugs that pattern NEEDS at runtime in compiler output. The compiler
collects the union over every pattern the contract uses (plus the
motion-implied libs and the explicit declarations), validates each slug
against the registry, and auto-vendors the runtime files. Only 8 of 50
patterns need anything; the rest render as pure HTML/CSS/vanilla JS.

| Pattern | `requiresResources` | Why |
|---|---|---|
| `pinned-hero-chapter` | `gsap`, `scrolltrigger` | Pin + scrub are ScrollTrigger (`heroScript` pin branch). |
| `scrub-parallax-multi-speed` | `gsap`, `scrolltrigger` | Parallax block calls `gsap` + `scrollTrigger`. |
| `lenis-smooth-scroll` | `lenis` | `lenisScript` needs the Lenis file; its GSAP-ticker wiring comes from `motion.library: gsap`, not from this pattern. |
| `horizontal-scroll-gallery` | `gsap`, `scrolltrigger` | As documented it needs pin + horizontal scrub. **Gap: the compiler has NO horizontal renderer** (`renderGallery` renders a static grid) — the binding states the requirement; the renderer is owed. |
| `splittext-character-reveal` | `gsap` | SplitText. **Version gap: the pattern needs GSAP ≥ 3.13 (SplitText free since 3.13); the vendored GSAP is 3.12.5.** No renderer either. |
| `threejs-signature-scene` | `threejs` | Three.js 0.187.0. **Gap: no renderer in the compiler.** |
| `ogl-shader-signature` | `ogl` | OGL shader plane. **Gap: no renderer in the compiler.** |
| `three-gear-type-system` | `google-fonts` | Archivo / Archivo Narrow must load for the type system to read as designed. If the contract declares no font dependency, the build warns (fallback fonts) instead of failing. |
| all other 42 patterns (incl. all 5 anti-patterns) | `[]` | Pure HTML/CSS/vanilla JS as rendered. |

Two deliberate non-bindings, recorded so they are not "fixed" by mistake:

- **`sticky-scrollytelling-process` → `[]`.** The task brief's example
  suggested gsap + scrolltrigger + lenis, but the compiler's
  `processScript` is vanilla (`IntersectionObserver` + CSS rail — the code
  comment says "No GSAP dependency"). Its LINEAGE is scroll-craft, but its
  runtime need is nothing. Binding the lineage would force-vendor three
  libraries the page never loads. The binding follows the runtime, not the
  lineage.
- **No pattern binds `lucide`.** The compiler emits no Lucide icon
  anywhere (its only inline SVG is the hand-drawn eye icon on the
  annotated hero photo). Lucide is declared by contracts that use icons
  and its style guides the inline SVGs, but until the compiler has an
  icon component, no pattern can honestly require it.

## Brief → resource (intent map)

`src/compiler/brief-to-contract.mjs` reads intents from the brief's
DIRECTION text only (thesis, feeling, sourceTruth, stance, aestheticRisk,
signature element, load-bearing idea) — never from the address or other
fact fields, so "pin lokasi" cannot trigger the pin effect. Each hit adds
the pattern (and the resource it needs, resolved at build time from the
pattern binding — the map never names a CDN URL or a version).

| Brief intent (keyword) | Pattern added | Resource added | Notes |
|---|---|---|---|
| scrollytelling / cerita scroll | `sticky-scrollytelling-process` | — (vanilla runtime) | No GSAP/Lenis forced; pin/scrub only when the brief also asks for them. |
| smooth scroll / scroll halus / lenis | `lenis-smooth-scroll` (motion) | `lenis` (+ `motion.lenis.enabled = true`) | gsap + scrolltrigger arrive via `motion.library`, already gsap in the draft. |
| pinned / pin hero|chapter|section|babak / babak / chapter | `pinned-hero-chapter` (motion) | — (gsap + scrolltrigger via the pattern binding) | |
| parallax | `scrub-parallax-multi-speed` (motion) | — (gsap + scrolltrigger via the pattern binding) | |
| marquee / ticker / teks berjalan / harga berjalan | `price-marquee-handoff` | — | Also sets `hero.handoff.kind = "marquee"` + `motion.persistentMotion = { kind: "marquee" }` + marquee items derived from the brief's own services (name + price — facts, not invention). No services → marquee skipped. |
| ikon / icon / lucide | — | `lucide` (declared) | Compiler does not emit Lucide icons yet (gap above). |

## How the compiler auto-vendors (Fase 7A)

`compileContract(contract, content, { patternsDir, resourcesDir })`
collects the required set (patterns + motion settings + explicit
declarations + font dependencies), throws on any required slug that is
unknown in the registry or not `verified`, and emits `<script src>` tags
for the required runtime resources from their `artifacts`: the declared
CDN URL when the contract declares it in `external.dependencies` (kind
js, with the declared local fallback), otherwise `vendor/<file>` — but
only when that file exists in the repo. A required vendor file that is
not staged is warned about and NOT emitted, so the page never references
a missing file. `ades build` copies the resolved vendor files into
`<output>/vendor/` before `--validate` runs, so the repo validator finds
`motion.files` beside the generated contract. The footer "Dibangun Dengan"
credit stays explicit-only: pattern-derived resources are validated +
vendored + reported (`report.resourcesRequired`,
`report.resourcesAutoVendored`, `report.vendorFiles`), not silently
credited — the contract author adds them to `resources` when the credit
is wanted. Full mechanics: `docs/compiler.md` (Fase 7A section).

## What is in the registry (2026-12-11, Fase 7A)

68 records: 40 Fase 6A/7A (24 repos from Arunika's "Dibangun Dengan"
wall + Google Fonts, + 15 Fase 7A records — ScrollTrigger + Lenis, the two
WebGL libs the patterns need, axe-core, the eight §8 process/skill repos,
Browser-Use, and the two pending records) + 28 Fase 8 records (14 juara
kategori baru, 8 cadangan, 6 tanpa kategori — semuanya `planned`/`pending`,
belum pernah dieksekusi di ADES). NOT in the registry, deliberately:

- **Dimensional Drawing** — a showcase pattern in Arunika's wall, not a
  repo. It belongs in `data/patterns/`, not here.
- **scroll-world & canvas-ui** — rejected by Arunika with reasons (heavy
  3D/WebGL on a phone-first price-and-booking page). The rejection is
  already recorded in the Arunika contract's `banList`; no registry record.
- **kits/react-vite** — a local scaffold, not a public repo; it
  lives in `kits/`, not in the registry.

| # | Slug | Repo | License | Kind | Step | Integration |
|---|---|---|---|---|---|---|
| 1 | `tailwindcss` | tailwindlabs/tailwindcss | MIT | pattern | 5 | pattern |
| 2 | `shadcn-ui` | shadcn-ui/ui | MIT | pattern | 5 | pattern |
| 3 | `radix-primitives` | radix-ui/primitives | MIT | pattern | 5 | pattern |
| 4 | `lucide` | lucide-icons/lucide | ISC | icon-set | 5 | pattern |
| 5 | `gsap` | greensock/GSAP | GreenSock Standard (no-charge) | library | 5 | runtime |
| 6 | `scrolltrigger` | greensock/GSAP | GreenSock Standard (no-charge) | library | 5 | runtime |
| 7 | `lenis` | darkroomengineering/lenis | MIT | library | 5 | runtime |
| 8 | `threejs` | mrdoob/three.js | MIT | library | 5 | planned |
| 9 | `ogl` | oframe/ogl | Unlicense | library | 5 | planned |
| 10 | `google-fonts` | google/fonts | OFL-1.1 (per family) | font | 5 | runtime |
| 11 | `lighthouse` | GoogleChrome/lighthouse | Apache-2.0 | audit-standard | 6 | standard |
| 12 | `magic-ui` | magicuidesign/magicui | MIT | pattern | 5 | pattern |
| 13 | `scroll-craft` | nateherkai/scroll-craft | MIT | pattern | 5 | pattern |
| 14 | `impeccable` | pbakaus/impeccable | Apache-2.0 | audit-pattern | 6 | process |
| 15 | `hallmark` | Nutlope/hallmark | MIT | audit-pattern | 6 | process |
| 16 | `taste-skill` | Leonxlnx/taste-skill | MIT | pattern | 3 | process |
| 17 | `ui-ux-pro-max-skill` | nextlevelbuilder/ui-ux-pro-max-skill | MIT | pattern | 3 | process |
| 18 | `firecrawl` | firecrawl/firecrawl | AGPL-3.0 | process-pattern | 2 | process |
| 19 | `penpot` | penpot/penpot | MPL-2.0 | process-pattern | 3 | process |
| 20 | `daisyui` | saadeghi/daisyui | MIT | pattern | 5 | pattern |
| 21 | `tabler-icons` | tabler/tabler-icons | MIT | icon-set | 5 | pattern |
| 22 | `uiverse-galaxy` | uiverse-io/galaxy | MIT | pattern | 5 | pattern |
| 23 | `motion` | motiondivision/motion | MIT | pattern | 5 | pattern |
| 24 | `onlook` | onlook-dev/onlook | Apache-2.0 | process-pattern | 6 | process |
| 25 | `screenshot-to-code` | abi/screenshot-to-code | MIT | process-pattern | 2 | process |
| 26 | `storybook` | storybookjs/storybook | MIT | pattern | 7 | pattern |
| 27 | `react-bits` | DavidHDev/react-bits | MIT + Commons Clause v1.0 | pattern | 5 | pattern |
| 28 | `emilkowalski-skills` | emilkowalski/skills | MIT | pattern | 5 | pattern |
| 29 | `playwright` | microsoft/playwright | Apache-2.0 | tool | 6 | build-time |
| 30 | `axe-core` | dequelabs/axe-core | MPL-2.0 | tool | 6 | build-time |
| 31 | `ponytail` | DietrichGebert/ponytail | MIT | process-pattern | 5 | process |
| 32 | `unslop` | heydamir/unslop | CC BY 4.0 | process-pattern | 6 | process |
| 33 | `cc-polymath` | rand/cc-polymath | MIT | tool | 6 | process |
| 34 | `grill-me` | mattpocock/skills | MIT | process-pattern | 1 | process |
| 35 | `superpowers` | obra/superpowers | MIT | process-pattern | 5 | process |
| 36 | `trailofbits-skills` | trailofbits/skills | CC BY-SA 4.0 | process-pattern | 6 | process |
| 37 | `cloudflare-security-audit-skill` | cloudflare/security-audit-skill | MIT | process-pattern | 6 | process |
| 38 | `browser-use` | browser-use/browser-use | MIT | tool | 6 | planned |
| 39 | `humanizer` | blader/humanizer | MIT | process-pattern | 6 | pending |
| 40 | `caveman` | JuliusBrussee/caveman | Apache-2.0 | process-pattern | Held | pending |
| 41 | `agent-browser` | vercel-labs/agent-browser | Apache-2.0 | tool | 6 | planned |
| 42 | `ai-seo` | coreyhaines31/marketingskills | MIT | process-pattern | 6 | planned |
| 43 | `awesome-design-md` | VoltAgent/awesome-design-md | MIT | process-pattern | 3 | planned |
| 44 | `baoyu-infographic` | JimLiu/baoyu-skills | MIT | process-pattern | 5 | planned |
| 45 | `browser-act` | browser-act/skills | MIT | tool | 6 | planned |
| 46 | `canvas-design` | anthropics/skills | Apache-2.0 | process-pattern | 3 | planned |
| 47 | `code-review-and-quality` | addyosmani/agent-skills | MIT | process-pattern | 6 | planned |
| 48 | `content-strategy` | coreyhaines31/marketingskills | MIT | process-pattern | 3 | planned |
| 49 | `copywriting` | coreyhaines31/marketingskills | MIT | process-pattern | 3 | planned |
| 50 | `design-md` | arumwu/design-md-skill | MIT | process-pattern | 3 | pending |
| 51 | `find-skills` | vercel-labs/skills | MIT | process-pattern | Supporting | planned |
| 52 | `frontend-design` | anthropics/skills | Apache-2.0 | process-pattern | 3 | planned |
| 53 | `gstack` | garrytan/gstack | MIT | process-pattern | 6 | planned |
| 54 | `hook-generator` | charlie947/social-media-skills | MIT | process-pattern | 3 | planned |
| 55 | `hyperframes` | heygen-com/hyperframes | Apache-2.0 | tool | 7 | planned |
| 56 | `obsidian-markdown` | obsidianmd/obsidian-skills | MIT | process-pattern | Supporting | planned |
| 57 | `pdf` | anthropics/skills | Apache-2.0 | process-pattern | Supporting | planned |
| 58 | `playwright-cli` | microsoft/playwright-cli | Apache-2.0 | tool | 6 | planned |
| 59 | `remotion-best-practices` | remotion-dev/skills | unverified — no LICENSE file at repo root | process-pattern | Supporting | pending |
| 60 | `security-and-hardening` | addyosmani/agent-skills | MIT | process-pattern | 5 | planned |
| 61 | `security-best-practices` | QiuShuiqaq/security-best-practices | unverified — LICENSE.txt exists but SPDX text not read | process-pattern | 6 | pending |
| 62 | `seo-audit` | coreyhaines31/marketingskills | MIT | process-pattern | 6 | planned |
| 63 | `skill-creator` | anthropics/skills | Apache-2.0 | process-pattern | Supporting | planned |
| 64 | `skill-scanner` | cisco-ai-defense/skill-scanner | NOASSERTION (GitHub API; third-party index claims Apache-2.0) | tool | 6 | pending |
| 65 | `vercel-react-best-practices` | vercel-labs/agent-skills | MIT (claimed in skill frontmatter only; GitHub API reports no repo-level license) | process-pattern | 5 | pending |
| 66 | `web-design-guidelines` | vercel-labs/agent-skills | MIT | process-pattern | 6 | planned |
| 67 | `webapp-testing` | anthropics/skills | Apache-2.0 | process-pattern | 6 | planned |
| 68 | `youtube-thumbnail` | christianmcld/youtube-thumbnail | unverified — no license found | process-pattern | Supporting | pending |

License mix (68 records, Fase 8): MIT 39, Apache-2.0 13, MPL-2.0 2, GreenSock Standard License (no-charge, proprietary) 2, AGPL-3.0 1, OFL-1.1 (per font family) 1, ISC 1, Unlicense 1, MIT + Commons Clause v1.0 1, unverified — no LICENSE file at repo root 1, unverified — LICENSE.txt exists but SPDX text not read 1, NOASSERTION (GitHub API; third-party index claims Apache-2.0) 1, CC BY-SA 4.0 1, CC BY 4.0 1, MIT (claimed in skill frontmatter only; GitHub API reports no repo-level license) 1, unverified — no license found 1.

## Corrections found while verifying (2026-12-11)

Fase 6A corrections (kept — the registry is the corrected source):

1. **Firecrawl moved.** `mendableai/firecrawl` now returns 301 Moved
   Permanently. Canonical repo is `firecrawl/firecrawl`; license AGPL-3.0
   verified at the new location. The old URL must not be used.
2. **react-bits license IS verifiable.** Arunika's card ("lisensi repo belum
   terverifikasi") and `data/repo-library.json` ("NOT VERIFIED") predate the
   check. `LICENSE.md` reads "MIT + Commons Clause License Condition v1.0"
   (GitHub API `/license` returns NOASSERTION for it, which is why the
   check was skipped). Verified — with the Commons Clause restriction in
   `notes`.
3. **Lucide is ISC, not MIT.** GitHub API `/license` returns NOASSERTION;
   the LICENSE file itself reads "ISC License". `data/repo-library.json`
   already said ISC — confirmed, not assumed.
4. **GSAP has no LICENSE file in the repo.** GitHub API `/license` returns
   404. The license is declared in `package.json` ("Standard 'no charge'
   license: https://gsap.com/standard-license", v3.15.1) and README
   §License. Verified as a custom license, with the vendor URL as
   `licenseUrl`.
5. **Google Fonts has no single repo license.** GitHub API `/license`
   returns 404 for `google/fonts`. Verified per family instead: `OFL.txt`
   exists and reads "SIL Open Font License, Version 1.1" for Archivo,
   Fraunces, and Inter.
6. **Senja does NOT load Google Fonts.** Its contract declares Fraunces +
   Inter in `type.families`, but `Pangkas_Senja_Hero_v41.html` contains zero
   `fonts.googleapis` references — so `google-fonts.usedBy` lists only
   `arunika` (verified CDN use, declared in its `external.dependencies`).
   Senja's font naming is declared intent, not a verified loaded
   dependency. Pre-existing gap in the reconstructed Senja contract, not
   fixed here.

Fase 7A corrections (all re-verified from source 2026-12-11, via the
GitHub connector's `get_file_contents` on LICENSE/`package.json`, or the
GitHub API `/license` endpoint):

7. **Playwright IS executed — the "planned" card was stale.** The Fase 6A
   record said "pola QA (direncanakan)" / "Direncanakan, bukan dijalankan".
   Four scripts launch Chromium through it: `scripts/qa-site.mjs:1184`,
   `scripts/qa-commercial.mjs:378`, `scripts/reference-inspector.mjs:342`,
   `scripts/measure-motion-patterns.mjs:13`. The record's `use`/`notes`
   are corrected; `arunikaState` is left as the card's wording (history,
   not current status). License re-verified: Apache-2.0 (LICENSE file).
8. **User-named repos re-verified, all confirmed:** `ui-ux-pro-max-skill`
   MIT (API `/license`), `taste-skill` MIT (API `/license`),
   `impeccable` Apache-2.0 (LICENSE file), `shadcn-ui` MIT (LICENSE.md),
   `lucide` ISC (LICENSE file), `playwright` Apache-2.0 (LICENSE file),
   `gsap` GreenSock Standard (`package.json` license field, v3.15.1).
   No license field changed for any of them.
9. **ScrollTrigger is GSAP's own plugin, same license.** It lives in the
   `greensock/GSAP` repo/package (`dist/ScrollTrigger.min.js`); its license
   is the GSAP Standard license, not a separate one. New record
   `scrolltrigger` (verified).
10. **Lenis is MIT; the vendored version lags the repo.** LICENSE file:
    MIT (darkroom.engineering, 2024). Vendored ADES copy is 1.1.18; repo
    HEAD is 1.3.30; the `lenis-smooth-scroll` pattern text names 1.3.30.
    The gap is recorded in the `lenis` record — a version bump needs a
    vendor re-upload (binary, via GitHub web) + re-measurement.
11. **OGL has no LICENSE file — its license is Unlicense via
    `package.json`.** `oframe/ogl` `package.json` license field reads
    "Unlicense". Recorded as Unlicense with the `package.json` as
    `licenseUrl`.
12. **axe-core is MPL-2.0, not Apache-2.0.** LICENSE file head: "Mozilla
    Public License, version 2.0". It is a `devDependency` (4.14.1) and is
    injected by `qa-site.mjs` — a build-time tool, not a page library.
13. **Unslop's canonical repo HAS a CC BY 4.0 LICENSE file.** The playbook
    §8.7 note ("MIT by README statement only, no LICENSE file") is about
    `cursor/plugins`, not about the canonical repo `heydamir/unslop`,
    whose LICENSE file reads "Attribution 4.0 International". Recorded as
    CC BY 4.0 with the file as the source. Credit Damir Sokolovsky
    (@heydamir) + link back in any adaptation.
14. **Browser-Use added, reversing a Fase 6A exclusion.** Fase 6A
    deliberately left it out (it was only mentioned inside Firecrawl's
    card text). Fase 7A adds it because the Step 6 workflow map needs the
    end-to-end QA slot — with integration `planned` (tool not installed/run
    here) and the honest note that Playwright is the executed driver.
15. **Two pending records, both honest stops:** `humanizer` (license of
    the candidate `blader/humanizer` IS MIT, but its identity as the
    video's repo is NOT VERIFIED — release condition: the owner supplies
    the exact link) and `caveman` (Apache-2.0 verified, but Held by
    playbook §8.2 — no CLI to wrap; "say less" clashes with QA evidence).
    Both are `status: pending` and MUST NOT be used in any build.

## How a contract declares resources

```json
"resources": [
  { "resource": "tailwindcss", "use": "Design tokens: warna, spacing, dan radius konsisten di semua komponen." },
  { "resource": "lucide", "use": "Satu-satunya set ikon — seluruh ikon SVG halaman ini." }
]
```

- `resources` is an OPTIONAL top-level contract field (schema v2.7 —
  `schemas/visual-contract-v2.7.schema.json`; not in `required`, so the 32
  existing required keys are untouched and contracts without `resources`
  validate exactly as before).
- Each entry: `resource` is a registry slug (must exist in
  `data/resources/`), `use` is ≥ 10 chars stating what the resource does
  on THIS site. The compiler renders the contract's `use`, not the
  registry's — a site that lists Tabler Icons as "cadangan" must say so.
- The structural validator (`src/compiler/validate-contract.mjs`) checks:
  shape, slug exists in `data/resources/` (when the dir is found, same
  `findUp` mechanism as `data/patterns/`), and `status === "verified"`.
  A `pending` or unknown resource FAILS validation — `ades build
  --validate` generates nothing. Since Fase 7A it also checks the
  resources the contract NEEDS without declaring them (pattern
  `requiresResources`, motion-implied libs, font dependencies) — same
  fail rule.
- The repo validator (`scripts/qa-creative-contract-v2.7.mjs`) tolerates
  the new top-level field (same convention as v2.3 `proof`/`rhythm` and
  v2.4 `patterns`/`colorRoles`) and checks entry shape in `validateV2_7`.
- The compiler (`src/compiler/compile.mjs`, `compileContract(contract,
  content, { resourcesDir, patternsDir })`) resolves declared slugs against
  the registry and appends a plain-text "Dibangun Dengan" block to the footer
  credits: `Dibangun dengan: <DisplayName> (<license>) — <use>; …`.
  Plain text on purpose: a hyperlink to github.com would be an external
  URL in the built page, which the repo validator requires to be declared
  in `external.dependencies` — these are credits, not loaded dependencies,
  so they carry no link. A resource the registry cannot resolve (or whose
  status is not `verified`) is NEVER credited: the compiler emits a
  visible TODO and lists it in the build report instead.
- Declared resources add footer words, which count toward
  `text.maxWordsPerSection` for the Footer section (visible-words rule,
  same as the photo credits). Keep declarations short, or the compiler
  warns and qa-commercial fails the section — that is the gate working,
  not a bug.
- Resources that ship code (`kind: library`) go through the auto-vendor
  machinery (Fase 7A): the compiler emits their `<script src>` tags from
  the registry `artifacts`, and `ades build` copies the vendor files into
  the output dir. They are validated + vendored + reported whether or not
  the contract declares them for credit — declaration only controls the
  footer credit, never the loading.

## Adding a resource (operator checklist)

1. Read the license text yourself (API `/license`, LICENSE file, or the
   vendor page the repo points to). Record the exact source in
   `licenseVerifiedVia`. If it cannot be read, `status: "pending"` and the
   resource MUST NOT be declared by any contract.
2. Copy `use` from the site that uses it, or write what it verifiably does
   on the declaring site. Never invent a use.
3. One file: `data/resources/<slug>.json`, `status` explicit — plus the
   Fase 7A `workflow` object (exactly one primary step, contribution,
   output, integration value, evidence) and, for runtime libraries, the
   `artifacts` that let the compiler auto-vendor it. A record without a
   workflow slot is a catalogue entry, not an integration — do not add one.
4. If a pattern needs the resource, add its slug to that pattern's
   `requiresResources` (or record the gap in this doc when the pattern has
   no renderer yet).
5. Re-run `ades validate` on a contract that declares it (structural +
   repo validator) before claiming the registry works.
