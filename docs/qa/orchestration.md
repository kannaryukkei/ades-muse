# Orkestrasi ADES — Peta Fase Kekuatan + Lini Perakitan

- **Fase:** 18 (Pekerja A — Peta Fase Kekuatan + Dokumen Orkestrasi;
  Pekerja C — Implementasi Orkestrator Wajib, 12 Desember 2026)
- **Status wiring (Fase 18, Pekerja C):** dokumen ini SEKARANG
  DI-INSTAL sebagai orkestrator yang berjalan — bukan lagi peta di
  atas kertas. `scripts/orchestrate.mjs` adalah satu-satunya entry
  point QA yang wajib; `scripts/qa-review.mjs` menjalankan 8 tahap
  (taste-pregate → hallmark → impeccable → unslop → ux-rules →
  anti-default → wdg → motion); `npm run qa` memanggil qa-review;
  `scripts/iterate-loop.mjs` (runQa) memanggil orchestrate tiap
  iterasi. Tahap yang tidak jalan = NOT_VERIFIED = run FAIL.
  Traceability: tiap keputusan desain di `qa/design-decisions.json`
  wajib mencantumkan repo + aturan spesifik. Eskalasi: buntu →
  berhenti + daftar eskalasi untuk operator (orchestration.md §3.6
  di dokumen ini), jangan diam-diam dipilih Muse.
- **Kapasitas sesudah Fase 18** (diukur ulang atas Pilot 1 v13, 12 Des
  2026, dari `qa/*.json` run orkestrator ronde 4 — definisi
  `capacity-measurement.md`: vonis mesin atas konten / total aturan
  repo): hallmark 25% → **26%** (23/88; Floor 5/F05x — dulu F17, diganti
  Fase 19 karena bertabrakan dengan Finish F17 — + Finish intake
  terstruktur 26/26 dijawab — intake dicatat, bukan vonis mesin);
  taste-skill 27% → **55%** (24/44; T15–T24 + T03/T07 kini lolos
  mesin — H1 baru menyebut kategori); ui-ux-pro-max **14%** (33/240;
  penyebut 240 menyesatkan — 74 na aplikasi/mobile; tidak berubah,
  tapi kini TERWIRING ke qa-review); unslop 67% → **100%** pass
  (9/9 punya sub-cek mesin) / 56% → **74%** sub-cek (20/27; U2-light
  + U7 bermesin, U8/U9 sign-off tercatat; mode kembali `light` di v13);
  wdg 59% → **60%** (62/104; +1 dari A11Y-07 yang kini lolos);
  emilkowalski 47% → **53%** (8/15; M16 bermesin; M17/M18 na — tidak
  ada hold/spring di build); impeccable 0% → **16%** (10/62 rule
  statis); veto frontend-design **100%** + kini dievaluasi penuh saat
  deal (direction.mjs tidak lagi membuang parameter `veto`);
  cc-polymath **0%** (detektor Indonesia tetap ANTRE — tidak dikerjakan
  Fase 18).

## Prinsip yang disetujui user (Fase 18)

1. Tiap repo menangani **SATU ALUR KESELURUHAN sebagai satu paket
   sendiri-sendiri**, bukan satu elemen. Repo tidak dipecah-pecah jadi
   potongan aturan yang tersebar.
2. Repo dipetakan ke **FASE KEKUATAN**-nya — fase di mana ia terkuat —
   dan berjalan **berurutan seperti lini perakitan** (builder → judge →
   gate), bukan bebarengan berebut.
3. **Impeccable paling efektif sebagai JUDGE** (menilai desain yang sudah
   ada). **Taste-skill paling kuat sebagai BUILDER** (membangun dari awal).
4. **JANGAN menginstal seluruh isi repo ke ADES.** Yang di-vendor hanya
   aturan/checker yang dibutuhkan. Hormati lisensi — AGPL/firecrawl:
   metode/API saja, JANGAN salin kode.

## Sumber yang dipakai (dan hanya itu)

- Laporan Fase 15: `~/workspace/ades-phase15/PHASE15_REPORT.md` (audit 10
  repo desain, duel D1–D6, tabel ekstraksi master §C, 73 record),
  `audit/` (10 file), `duels/D1..D6`, `extraction/batch-E1..E6`.
- File wiring di clone (read-only):
  `~/workspace/ades-phase15c/work-merge/repo` — `docs/qa/*.md`,
  `scripts/qa-*.mjs`, `scripts/direction.mjs`,
  `scripts/apply-direction.mjs`, `scripts/tokens.mjs`,
  `scripts/code-review-gate.mjs`, `scripts/qa-review.mjs`,
  `data/direction-catalogs.json`, `data/ux-rules.json`,
  `data/motion-policy.json`, `data/anti-default-veto.json`,
  `data/ux-tokens.json`, `data/repo-library.json`, `data/patterns/` (91 file).
- Keputusan user: 12 Des ~16:45 (6 pemenang D1–D6, pengecualian contoh
  fiktif, veto anti-default ikut di-wiring), 12 Des (Fase 17, brand stance
  "Bukti dulu, janji belakangan").

Segala klaim kapasitas di dokumen ini bersandar pada sumber di atas.
Yang tidak bisa diverifikasi dari sumber itu ditulis
**TIDAK TERVERIFIKASI** — bukan diisi tebakan.

## Konvensi penamaan

- **BUILDER** — membangun dari awal (arah, token, pola, runtime, copy).
- **JUDGE** — menilai desain yang sudah ada (review rasa, anti-slop,
  kritik metodologis). Verdict-nya bergradasi / beralasan, bukan sekadar
  lolos-gagal.
- **GATE/CHECKER** — lolos/tidak lolos (cek deterministik, ambang angka,
  exit 1 bila FAIL).
- **SUPPORT** — penopang lintas-fase (riset, intake, keamanan-build,
  performa-ukur, handover, meta). Tidak membangun halaman, tidak
  menilai rasa, tidak memutus lolos-gagal.
- **Fase sekunder** dicatat bila repo punya kekuatan nyata di fase kedua,
  dengan alasan dari isi repo yang diaudit — bukan tebakan.
- ADES memakai penomoran cek sendiri (F01–F16, T01–T14, U1–U9, X01–X31,
  M01–M15, CP01–CP07, SE01–SE10, SC01–SC07, CM01–CM08, CR01–CR06,
  V1–V8). Penomoran itu ADES, bukan penomoran repo asal. Jangan
  mencampuradukkan: mis. "F01–F16" di `qa-hallmark.mjs` adalah 16 Floor
  hallmark versi ADES, sedangkan "F1–F26" di repo hallmark adalah Finish
  checks (bukan Floor, bukan blocking).

---

# §1 — Peta Fase Kekuatan (44 repo LAYAK MASUK)

Hitung per fase primer: **BUILDER 23 · JUDGE 3 · GATE/CHECKER 9 ·
SUPPORT 9 = 44.** (Sesuai hitung Fase 15 §C: LAYAK MASUK 44 dari 73
record; 16 ANTRE + 13 DITOLAK dicatat di Lampiran A/B, bukan di lini.)

Repo kunci tiap fase:

- **BUILDER:** taste-skill (D1, deal arah), ui-ux-pro-max-skill (D2,
  token + 141/240 aturan), copywriting (protokol copy).
- **JUDGE:** hallmark (D3, gate rasa 88 entri), impeccable (metodologi
  dual-agent + 62 rule detektor), unslop (D4, 9 pass anti-slop).
- **GATE/CHECKER:** web-design-guidelines (D5, ~104 aturan),
  emilkowalski-skills (D6, M01–M15), cloudflare-security-audit-skill
  (kontrak temuan + verdict tiga-keadaan).
- **SUPPORT:** playwright (driver tunggal semua gate render),
  web-vitals (pengukur performa nyata), firecrawl + screenshot-to-code
  (riset Step 2).

## §1.1 — BUILDER (23)

| # | Repo (asal, lisensi, komit audit) | Input | Output | Aturan lengkap yang dipakai | Sekunder | File wiring di clone |
|---|---|---|---|---|---|---|
| B1 | **taste-skill** — `Leonxlnx/taste-skill`, MIT, v2.5.1, `952435f6` — **pemenang D1** | brief / visual-contract | `*-direction.json`: 1 palet + 1 pasangan tipografi + 1 hero + 1 momen yang di-deal, `uniquenessReview` (V1/V2), `contractOverrides`; histori tuple `palet\|hero\|momen` di `data/direction-history.json` (deal ulang maks 50× bila menabrak) | Deal acak dari katalog + histori JSON ("pages differ"); 44 cek bernama repo (checker `consistency.mjs` 11.485 baris, headless Chrome 1440/390/320); `copy-lint.mjs` deterministik (~30 id); gate 3 ronde, waiver maks 5 + alasan wajib, anti-gaming. Katalog yang dipakai ADES adalah **benih ADES sendiri** (`data/direction-catalogs.json`: 5 palet, 4 pasangan, 8 hero, 6 momen, 6 kind) — bukan salinan palet taste-skill | GATE — pre-gate deterministik D3: 14 cek T01–T14 di `qa-taste-pregate.mjs` (dari 44 cek repo), verdict satu baris `GATE: PASS \| FAIL n (round k of max 3)` | `scripts/direction.mjs`, `scripts/apply-direction.mjs`, `scripts/qa-taste-pregate.mjs`, `scripts/qa-direction-shared.mjs`, `data/direction-catalogs.json`, `data/direction-history.json`, `docs/qa/direction-procedure.md` |
| B2 | **frontend-design** — Anthropic (`anthropics/skills`), Apache-2.0, HEAD `c82f95bc` — **veto D1 (putusan user 12 Des ~16:45)** | site hasil build (+ brief, untuk V1/V2) | `qa/anti-default.json`; rencana dua-pass operator (Pass 1 token, Pass 2 keunikan) | 5 klaster "default AI" → **8 veto V1–V8** (`data/anti-default-veto.json`): V1 cream-serif-terracotta (warn), V2 near-black + satu aksen asam (warn), V3 broadsheet (warn bila ≥2 sinyal, fail bila 3), V4 saas-card-kit (**fail**), V5 template-chrome (**fail**), V6 numeral kepala section bukan urutan (**fail**), V7 boldness di mana-mana (warn), V8 scattered-motion (**fail**). Proses dua-pass wajib + "spend boldness in one place" | GATE — V1–V8 adalah veto pasca-build dengan vonis fail/warn; V1/V2 atas palet yang dipatok brief = warn, bukan fail (brief menang) | `scripts/qa-anti-default.mjs`, `data/anti-default-veto.json`, `docs/qa/direction-procedure.md` §4 |
| B3 | **ui-ux-pro-max-skill** — `nextlevelbuilder/ui-ux-pro-max-skill`, MIT, v2.15.0, `24355cfc`, 792 file — **pemenang D2** | visual-contract | `tokens.json` + `tokens.css` (arsitektur 3 lapis + DTCG: primitive → semantic → component + tema terang derivasi ADES); build THROW bila token mismatch | **141 aturan UX berkode** (dihitung audit dari `ux-guidelines.csv`); `quick-reference.md` repo menggabungkan tambahan `app-interface.csv` sehingga katalog ADES berisi **240 aturan** (`data/ux-rules.json`: 38 implemented, 88 manual, 74 na, 40 conditional — selisih 141 vs 240 dicatat sebagai open item di header `qa-ux-rules.mjs`). Generator design system deterministik (hitung kontras sungguhan, ekspor token DTCG/CSS); mesin pencari BM25 atas 14+23 CSV; aturan kondisional JSON `if→pattern`; disiplin anti-fabrikasi + provenans. ADES memakai 38 entri sebagai cek **X01–X31** | GATE — `qa-ux-rules.mjs` (X01–X31); X08/X14/X16 diukur render di Playwright 390×844, bila browser tidak jalan ketiganya `not_verified` (tidak pernah lolos diam-diam) | `scripts/tokens.mjs`, `scripts/qa-ux-rules.mjs`, `data/ux-rules.json`, `data/ux-tokens.json`, `data/ux-tokens.css`, `docs/qa/token-compiler-spec.md` |
| B4 | **copywriting** — `coreyhaines31/marketingskills`, MIT, SKILL.md v2.4.1 — **Step 3 + Step 6** | brief / konten mentah | copy per unit bernama (headline, subhead, CTA, tiap section) yang terkunci; klaim yang ditolak menyebut unlock-nya | Protokol: diagnose A/B/C; decompose-and-lock (2–3 kandidat per unit); **three-question gate per baris** (bisa dibayangkan? falsifiable? swap test — 2 dari 3 = pertajam, ≤1 = tulis ulang / tandai `[NEED: …]`); klaim harus didukung + **4 jalan penyelundupan klaim**; blacklist AI-tells; formula headline **5 keluarga** (`data/patterns/copywriting-headline-formulas.json`); formula CTA + daftar CTA generik terlarang; eyebrow hanya 2 tempat | GATE — cek **CP01–CP07** di `qa-copy-seo.mjs`; CP06 (three-question gate) MANUAL / stranger test, tidak diputuskan statik | `scripts/qa-copy-seo.mjs`, `data/patterns/copywriting-headline-formulas.json`, `docs/qa/copy-seo-procedure.md` |
| B5 | **penpot** — pola proses handoff | draft direction/token | checklist handoff token (gerbang Step 3→5): token warna/spacing/layout disepakati dulu sebelum build | Pola proses (bukan daftar cek bernomor). Jumlah aturan pasti **TIDAK TERVERIFIKASI** dari sumber Fase 15 (master table §C6 hanya mencatat "token disepakati dulu sebelum build") | — | TIDAK TERVERIFIKASI file wiring spesifik di clone (tidak ada `scripts/qa-penpot*` / pola penpot bernama di `data/patterns/` yang terverifikasi dari sumber yang dibaca) |
| B6 | **hyperui** — pola section + pricing | brief / jenis situs | urutan section + pola pricing/testimoni/logo-cloud/contact-form → CSS vanilla | Urutan kanonis SaaS `header → hero → stats → features → pricing → footer`; pola pricing (switch bulanan/tahunan + 3 plan + comparison table + quote + FAQ penagihan + trial CTA); varian testimoni/logo-cloud/contact-form + fallback teks-nama-klien; `llms.txt` + MCP server. Jumlah total pola **TIDAK TERVERIFIKASI** (hanya yang disebut ini yang terverifikasi) | BUILDER pola compiler (aturan urutan section di scaffold) | `data/patterns/hyperui-pricing-page.json` (terverifikasi ada); pola lain TIDAK TERVERIFIKASI keberadaannya di clone dari sumber yang dibaca |
| B7 | **open-props** — token default compiler | kontrak | token CSS default di `cssFor` (tanpa build step) | Skala tipografi fluid terverifikasi byte-per-byte (**H1 = fluid-3, H2 = fluid-2**); skala size fluid 10 langkah; easing + shadow 1–6; token CSS murni | SUPPORT — default token bila kontrak tidak mendeklarasikan token sendiri | `data/ux-tokens.css` (terkait), `docs/qa/token-compiler-spec.md` |
| B8 | **flowbite** — pattern library (hanya bagian gratis/MIT) | kontrak / brief | pola hero jumbotron + proof-screenshots + nav cadangan | Pola hero jumbotron (eyebrow + H1 + sub + 2 CTA + visual bukti); **7 device mockup** untuk proof-screenshots; nav sebagai cadangan. **Blocks Pro (EULA) TIDAK dipakai.** Jumlah total pola **TIDAK TERVERIFIKASI** | — | `data/patterns/flowbite-jumbotron-hero.json` (terverifikasi ada) |
| B9 | **shadcn-ui** — `shadcn-ui/ui`, MIT — **champion komponen** | kebutuhan komponen | pola komponen (bukan runtime dependency — copy-paste, owned) | **62 komponen new-york-v4 dibaca** di Fase 15; sistem varian `cva` (variant × size + defaultVariants); token semantik (tanpa hex mentah); `data-slot`/`data-variant`; focus-visible ring 3px; `asChild`+Slot; anatomi Card 7 bagian; Form = react-hook-form + Accordion di atas Radix | GATE — cek **CM01–CM08** di `qa-components.mjs` (satu sistem komponen per proyek; focus-visible + disabled wajib) | `scripts/qa-components.mjs` |
| B10 | **radix-primitives** — MIT — **cadangan shadcn** | kebutuhan perilaku komponen | primitif unstyled (perilaku vs tampilan terpisah) | Primitif unstyled; `data-state` untuk styling state; FAQ→Accordion, Radio Group→option-grid native. Jumlah primitif/aturan pasti **TIDAK TERVERIFIKASI** dari sumber Fase 15 | GATE — lapisan a11y di bawah shadcn via `qa-components.mjs` | `scripts/qa-components.mjs` |
| B11 | **daisyui** — MIT — **cadangan token** | kontrak | set token alternatif | Token konkret (radius tombol 10px, badge pill, tombol 3rem); aturan keras **satu sistem komponen per proyek** (jangan campur shadcn) | GATE — cek pencampuran sistem di `qa-components.mjs` | `scripts/qa-components.mjs`, `data/patterns/daisyui-token-set.json` |
| B12 | **lucide** — ISC — **satu-satunya set ikon** | kebutuhan ikon | SVG ikon inline | **2.184 SVG + metadata dibaca** (header `qa-components.mjs`); SVG baku 24×24, stroke currentColor width 2, round caps; ikon 16px di Button / 12px di Badge; **tanpa emoji** | GATE — larangan emoji + satu set ikon per proyek (`qa-components.mjs`) | `scripts/qa-components.mjs` |
| B13 | **google-fonts** — OFL per keluarga — **vendor font, champion** | kontrak type | font files + pairing display+body | Skema METADATA.pb; variable font norma (Space Grotesk wght 300–700, Archivo wdth); **maks 2 keluarga per situs; tiap keluarga wajib OFL-1.1; utamakan variable font** | GATE — cek font di `qa-components.mjs` | `scripts/qa-components.mjs`, `data/patterns/google-fonts-variable.json` |
| B14 | **gsap** — GreenSock Standard License — **satu-satunya runtime animasi yang dieksekusi** | kontrak motion | animasi runtime di halaman | Easing kanonis: load-in **0.55s power3.out**; reveal **y:24, 0.6s power2.out, start 'top 88%', once**; weighted ease `power2.inOut(0.8)`; `gsap.matchMedia()` untuk gerak responsif/a11y (bukan `if (width)` ad-hoc). **Batas lisensi: gratis dipakai, jangan dijual sebagai produk sendiri** | SUPPORT — runtime executor; **BUKAN penilai** (yang menilai gerak adalah emilkowalski, G9) | `scripts/qa-runtime.mjs`, `scripts/qa-motion.mjs` (cek, bukan runtime), `data/motion-policy.json`, `data/patterns/gsap-motion-tokens.json` |
| B15 | **scrolltrigger** — GreenSock (paket gsap) — **vendor pin/scrub** | kontrak motion | pin + scrub runtime | Pin + scrub **harus berpasangan**; nilai pin kanonis (scale 1,0→0,3, end '+=60%', desktop ≥1021px); parallax pre-scale oversize + gerak simetris ±p/2 | GATE — pin gate Step 6 (`qa-runtime.mjs`) | `scripts/qa-runtime.mjs` |
| B16 | **lenis** — vendor smooth-scroll | kontrak | smooth-scroll runtime | Default kanonis (**duration 1.2s, lerp 0.1, easing eksponensial**); `respectReducedMotion: true` adalah default Lenis; `syncTouch` tetap `false`. Upgrade 1.1.18 → 1.3.30 **ANTRE** (bukan bagian wiring ini) | — | `scripts/probe-lenis.mjs` (probe, bukan gate) |
| B17 | **threejs** — vendor ESM + renderer signature | kontrak 3D | satu slot WebGL per build | **Satu slot WebGL per build**; rotasi signature **HARUS pelan (≤0,4 rad/detik)**; probe WebGL → lazy-init → pause offscreen → fallback `<img>`; `three.module.js` + `three.core.js` wajib di-vendor bersama. Hardcode TorusKnot dihapus per Fase 14; renderer dipertahankan | GATE — cek `__ades3d` Step 6 | `scripts/verify-3d-lazy.mjs`, `scripts/qa-runtime.mjs` |
| B18 | **magic-ui** — pola CSS murni + cek marquee | kebutuhan efek | marquee CSS (bukan runtime JS) | Marquee hanya CSS (track ganda, pause on hover, mati di reduced-motion). **Batas klaim: border-beam / dot-pattern TIDAK terbukti di compiler** — hanya marquee yang dipakai; marquee tetap di pattern library tapi dihapus dari scaffold default v9 (caveat Fase 14) | GATE — cek marquee Step 6 | `scripts/qa-runtime.mjs` (cek marquee) |
| B19 | **photoswipe** — vendor runtime lightbox | galeri | lightbox (core 54 KB + lightbox 14 KB + CSS 7 KB, impor dinamis ESM) | Fitur swipe/zoom/keyboard/aria — menjadi cek QA interaksi galeri Step 6 | GATE — cek interaksi galeri Step 6 | `scripts/qa-runtime.mjs` |
| B20 | **tabler-icons** — MIT — **cadangan Lucide** | kebutuhan ikon | SVG ikon alternatif | 6.500+ ikon SVG zero-dependency ~1 KB/ikon; MIT; **satu set ikon per proyek** | SUPPORT — cadangan; tidak aktif bila Lucide dipakai | `scripts/qa-components.mjs` (cek satu-set-ikon) |
| B21 | **security-and-hardening** — MIT, verified — **panduan tulis aman (subset)** | kode compiler / template | checklist build aman | Peta trust boundary + STRIDE per boundary; kontrol tiga tier. **Subset situs statis saja:** output encoding + header keamanan + audit dependensi. **STRIDE penuh DITOLAK sebagai cek wajib halaman statis** (hanya bila proyek punya form/backend) | GATE — via `qa-security.mjs` (SC) | `scripts/qa-security.mjs`, `docs/qa/security-procedure.md` §7 |
| B22 | **superpowers** — metodologi build | tugas build / cek QA baru | rencana + eksekusi TDD | **TDD Iron Law** (cek QA baru harus gagal dulu di output lama); verification-before-completion (klaim tanpa bukti segar = pelanggaran proses); writing-plans untuk executor buta-konteks; systematic-debugging (larangan fix tanpa root cause) | GATE — gate verifikasi Step 6/7 (klaim tanpa bukti = pelanggaran proses) | Prosedur (bukan skrip tunggal); dipakai `scripts/code-review-gate.mjs` (uji mutasi CR03) |
| B23 | **ponytail** — disiplin minimal-code | kebutuhan kode/komponen/pola baru | keputusan rung ladder (berhenti di rung pertama yang memikul beban) | **Ladder 7 rung** sebelum kode/komponen/pola baru. Penawar pola mati compiler (23/67 pola mati, Fase 14). Klaim benchmark "-53% code" **TIDAK dipakai** | GATE — gate ladder proses (Step 5) | Prosedur (bukan skrip tunggal) |

## §1.2 — JUDGE (3)

| # | Repo (asal, lisensi, komit audit) | Input | Output | Aturan lengkap yang dipakai | Sekunder | File wiring di clone |
|---|---|---|---|---|---|---|
| J1 | **hallmark** — `Nutlope/hallmark`, MIT, v2.0.0, `04977e15` — **pemenang D3 (review rasa)** | render + kontrak + histori build (fingerprint) | verdict tier + kata pertama finish (`recapture` / `rebuild` / `fix` / `ship`) + fingerprint 6 sumbu + laporan review (baris pertama `ship`/`fix` + maks 5 finding teratas, severity P0–P3) | **88 entri gate bernomor** (`gates.md`: 2a–85 + F1–F26) dengan tier + class: **Floor 16 aturan — tak satu pun bisa di-waive** (semua warna/font lewat token `:root`; tak pernah `transition: all` / animasi width/height/top/left; tak pernah satu kata italic di heading roman; `overflow-x: clip`; grid gambar `minmax(0, 1fr)`; `:focus-visible` instan tiap elemen interaktif; fallback `prefers-reduced-motion`; **Floor 8: tak pernah metrik/testimoni/logo-wall/case-study karangan**; tak pernah eyebrow / label tracked-caps; tak pernah meta string gabung middle-dot; tak pernah gradien ungu→biru / card-dalam-card / emoji sebagai ikon; headline + satu kalimat + aksi utama hero terlihat di 1280×800 tanpa scroll; ~80 kata per layar; container capped & centred; baris pertama CSS stamp Hallmark; jalankan `sloplint --render`); **Reflex** (bisa di-waive dengan alasan + bukti guard yang bisa diturunkan ulang — waiver yang menyebut Floor DITOLAK; gate yang sama di-waive 3 build berurutan = house style, bukan pengecualian); **Finish F1–F26** (dijawab, tak pernah blocking); **Ledger 32** (NOTE saja). Class M (statik) / M-R / R (render) / R-J / J (judged) — **~⅓ gate ber-class J tidak bisa dieksekusi mesin**, bergantung penilai. **51 tema ber-token + 21 macrostructure + fingerprint 6 sumbu** (Heading placement / Body composition / Divider language / Button voice / Image treatment / Reveal pattern — maks 3 dari 6 sumbu sama dengan 3 build terakhir); anatomi 11 job; pre-emit critique 6 sumbu; eval harness (8 brief × arm × pack + juri visi 1–10). ADES mengimplementasi **F01–F16 = 16 Floor** di `qa-hallmark.mjs` (+ fingerprint) | BUILDER — arah: 51 tema + 21 macrostructure dipakai sebagai `data/patterns` (tema/macrostructure) di Step 3/4 | `scripts/qa-hallmark.mjs`, `scripts/qa-review.mjs` (runner), `scripts/qa-review-shared.mjs` (`scanInventedProof` — pengecualian contoh fiktif) |
| J2 | **impeccable** — `pbakaus/impeccable`, Apache-2.0, `66b41918` — **metodologi review D3** | screenshot + interaksi live (render) | kritik dual-agent + skor Nielsen + 5 persona red flags + snapshot/tren antar-run | **Detektor Rust 62 rule antipattern bernama** (mis. `ai-color-palette`, `cream-palette`, `dark-glow`, `kicker-above-heading`, `nested-cards`, `icon-tile-stack`, `gradient-text`, `em-dash-overuse`, `numbered-section-labels`, `broken-image`, `text-occlusion`, `design-system-color/font/font-size/radius`); **skor Nielsen 10 heuristik 0–4, total /40 + band** (36–40 Excellent, 28–35 Good, 20–27 Acceptable, 12–19 Poor, 0–11 Critical; heuristik <4 → sebut finding penaik skor); **cognitive-load checklist 8 item + memori kerja ≤4**; **5 persona + red flag** (Alex, Jordan, Sam, Riley, Casey — definisi persona di `docs/qa/review-procedure.md` BERBEDA redaksinya dari audit; lihat §5 butir 5); direction contract 6 blok; "The brief wins"; comp-diff mekanis (SSIM/histogram); snapshot + tren antar-run. **Yang diadopsi ADES: metodologi saja** (dual-agent anti-anchoring, 5 persona, cognitive load, "The brief wins") — lihat kolom "Yang TIDAK diadopsi" di bawah | GATE — port rule detektor sebagai cek QA (direncanakan di Fase 15 §C1; **TIDAK TERVERIFIKASI** apakah port sudah mendarat sebagai skrip — tidak ada `scripts/qa-impeccable.mjs` di clone head `947a3a10`) | `docs/qa/review-procedure.md`, `data/resources/impeccable.json` |
| J3 | **unslop** — `heydamir/unslop`, CC BY 4.0, `896748a3` (catatan: header `qa-unslop.mjs` menulis `codybarr/unslop`, komit `4f0e8f8` — **asal repo TIDAK TERVERIFIKASI konsisten**; lihat §5 butir 6) — **pemenang D4** | render + CSS + copy | laporan **9 pass** berurutan (`PASS n/n · FAIL n · MANUAL n` per pass) + mode HEAVY (≥3 grup pass kena) / LIGHT (1–2) / NO SLOP (0) | **9 pass bernilai eksak (U1–U9):** grid 4px; ramp netral + hex; 1 aksen ≥4.5:1; bobot 400–500; radius bersarang; satu easing; "satu elemen terang per layar"; tes template ("ganti nama produk — layar tetap cocok" = GAGAL); katalog tanda slop + perbaikan; tooling `snapshot.mjs` + `story.mjs` + 3 contoh HTML before/after. **Repo asal TANPA detektor/skor otomatis** — semua aturan harus dioperasionalkan manual; ADES menjalankannya sebagai **checklist runner, bukan linter** (sub-cek deterministik diukur statik + render, judgement call jadi MANUAL untuk agen) | GATE — cek U1–U9 di `qa-unslop.mjs` (tapi primer tetap JUDGE karena tanpa detektor otomatis: tahap berjalan lewat agen/juri ber-checklist) | `scripts/qa-unslop.mjs`, `scripts/qa-review.mjs` (runner) |

### Yang TIDAK diadopsi dari J2 (impeccable) — dan kenapa (tercatat di `docs/qa/review-procedure.md`)

- **Skor Nielsen /40 sebagai verdict.** 23/40 "Acceptable" atas v8 membantah
  verdict user "sampah". Skor usability bukan verdict rasa.
- **Daftar font default terlarang.** Selera satu penulis, overfit.
- **Checklist heuristik Nielsen sebagai gate.** Dipakai sebagai bahan
  persona, bukan sebagai cek lolos/gagal.

## §1.3 — GATE/CHECKER (9)

| # | Repo (asal, lisensi) | Input | Output | Aturan lengkap yang dipakai | Sekunder | File wiring di clone |
|---|---|---|---|---|---|---|
| G1 | **web-design-guidelines** — Vercel (`vercel-labs/agent-skills`), HEAD `18e8440f`, v1.1.0, klaim MIT tanpa file LICENSE — **pemenang D5** | kode + render | laporan `file:line` (siap diparse sebagai laporan QA) | **~104 aturan dalam 16 kategori + anti-pattern** (`references/command.md` 191 baris; SKILL.md 51 baris orkestrator). Snapshot ter-pin ke upstream komit `434b7f91`, SHA-256 terverifikasi cocok. **Tidak menilai desain sama sekali** — halaman lolos 104/104 bisa tetap jelek dan generik; tanpa bobot/prioritas; tanpa aturan kontras warna; hanya memeriksa kode (bukan render visual); sebagian aturan terikat sintaks React/Tailwind | — | `scripts/qa-wdg.mjs`, `scripts/qa-review.mjs` (runner) |
| G2 | **emilkowalski-skills** — `emilkowalski/skills`, MIT, `8191efe1`, 21 skill, ~6.355 baris — **pemenang D6 (otoritas aturan, bukan runner)** | kontrak motion + build + render | laporan **M01–M15** + token kanonis `data/motion-policy.json` (dibaca compiler di module load; file hilang/rusak = build gagal keras, bukan fallback diam-diam) | **M01–M15:** gate frekuensi (≥100×/hari = tanpa animasi); tujuan bernama per animasi; easing (ease-out masuk, ease-in = temuan otomatis, ease-in-out bergerak, linear hanya yang konstan); anggaran durasi (UI ≤300ms; press 100–160, tooltip 125–200, dropdown 150–250, modal/drawer 200–500; entrance hero/marketing 0.5–0.6 dtk); properti hanya transform/opacity (+ clip-path, height untuk accordion); scale (jangan pernah `scale(0)`; masuk dari `scale(0.9–0.97)` + opacity 0; press `scale(0.97)` @ ~160ms); koreografi (satu entrance per container; stagger 30–80ms, hero/marketing 100–150ms; exit serentak, lebih pendek dari entrance); interupsi; gesture dua fase (track 1:1 tanpa easing, release spring ber-velocity; dismiss 40–50% atau velocity >~0.11; rubber-band); mobile (hero `100svh`, shell `100dvh`, font input ≥16px, `touch-action: manipulation`, hover di-gate `@media (hover: hover) and (pointer: fine)`); reduced-motion (varian lebih lembut, bukan nol — ADES menyimpang, lihat §3.4); layout shift (`<img>` berdimensi, fallback font `size-adjust` + preload, skeleton). **Nol tooling/test di repo asal** — yang masuk pipeline adalah aturan + checklist review, bukan runner otomatis. **gsap tetap runtime executor, bukan penilai** | BUILDER — token kanonis dipakai compiler (`heroLoadInMs`, reveal y/durationMs/ease/start/once, easings) | `scripts/qa-motion.mjs`, `data/motion-policy.json`, `docs/qa/motion-policy.md` |
| G3 | **cloudflare-security-audit-skill** — MIT — **juara keamanan, sudah di-run di ADES** | kode / build / diff | `qa/security.json` (temuan berkontrak: tiap finding membawa `verdict` + `evidence`) | **SC01–SC07** (`qa-security.mjs`): **kontrak temuan 6 syarat** (tanpa principal ber-trust-rendah + input/aksi + kontrol yang dimaksud + boundary yang dilanggar + principal/sumber daya terdampak + hasil konkret teramati = BUKAN temuan); **verdict tiga-keadaan** `confirmed` / `needs_validation` / `rejected` (severity HANYA untuk confirmed; `needs_validation` bukan temuan low-confidence dan TIDAK PUNYA severity, tidak menggagalkan run tapi dicatat sebagai hutang verifikasi); diff-review mode (cacat di baseline TIDAK dilaporkan ulang); second check verifier segar (1 agen per 10 temuan); varian search tiap temuan medium+; **SC07 dependency check OSV — butuh persetujuan dulu** (satu-satunya langkah yang mengirim data keluar: nama+versi paket publik; jalankan hanya bila ada perubahan dependensi); universal execution safety (sandbox OS-enforced, tanpa network eksternal, target read-only). Identitas repo sebagai "repo video" **TIDAK TERVERIFIKASI** — jangan dikutip sebagai repo video | — | `scripts/qa-security.mjs`, `data/patterns/security-finding-contract.json`, `docs/qa/security-procedure.md` |
| G4 | **trailofbits-skills** — CC BY-SA 4.0 — **QA keamanan selektif (supply-chain)** | halaman (CDN/npm yang dimuat) | inventaris dependensi + risiko (sub-cek SC01) | Inventaris + risiko dependensi CDN/npm; pola static-analysis sebagai referensi. **CC BY-SA 4.0: atribusi wajib, jangan salin verbatim.** Atribusi tercatat: "Supply-chain inventory pattern adapted from Trail of Bits Skills (CC BY-SA 4.0)" | SUPPORT — dokumen referensi (pola static-analysis) | `scripts/qa-security.mjs` (SC01), `docs/qa/security-procedure.md` §4 + §8 |
| G5 | **seo-audit** — `coreyhaines31/marketingskills`, MIT, SKILL.md v2.3.1 — **juara SEO** | render / DOM | `qa/seo` (**SE01–SE10**) | Ambang on-page berangka: **title 50–60, meta 150–160, tepat 1 H1, keyword 100 kata pertama, alt semua gambar**; CWV **LCP <2,5 / INP <200 / CLS <0,1**; sampling sitemap; **peringatan schema (SE09): cek schema harus dari DOM render, bukan HTML mentah** (fetch statis/curl TIDAK bisa mendeteksi JSON-LD yang di-inject JS; "No schema found" dari HTML mentah adalah temuan palsu). Urutan prioritas audit: crawlability & indexation → fondasi teknis → on-page → kualitas konten → otoritas/link. Penantang tercatat: `mykpono/ultimate-seo-geo` (71 rilis, MIT) boleh menggantikan juara lewat tanding per sub-tuas bila `qa.seo-*` butuh skor otomatis | — | `scripts/qa-copy-seo.mjs`, `data/patterns/seo-audit-thresholds.json`, `docs/qa/copy-seo-procedure.md` |
| G6 | **axe-core** — MPL-2.0 — **lantai a11y, sudah masuk** | render (DOM) | pelanggaran a11y (0 pelanggaran atas v9 — lantai, bukan penilai) | Aturan kontras / nama aksesibel / heading / label form jadi cek hasil-render. **MPL-2.0 QA-only, jangan bundle ke halaman tamu.** Jumlah rule pasti **TIDAK TERVERIFIKASI** dari sumber Fase 15 (hanya keluarga aturan yang disebut). A11y sebagai FLOOR bukan verdict: 0 pelanggaran + verdict user "sampah" membuktikan a11y ≠ desain bagus | — | Terverifikasi sebagai "sudah masuk, pertahankan" (Fase 15 §C3); file skrip spesifik **TIDAK TERVERIFIKASI** dari sumber yang dibaca (tidak ada `scripts/qa-axe*.mjs` di daftar clone — kemungkinan dijalankan lewat `qa-site.mjs`/Playwright; jangan diasumsikan) |
| G7 | **lighthouse** — **eksekusi performa/SEO (bukan standar)** | URL / build | skor + ambang | Ambang **LCP ≤2,5 / CLS ≤0,1 / INP ≤200** + meta description & struktur heading sebagai target angka. **Belum pernah dieksekusi atas build ADES mana pun saat audit D5** (temuannya prediksi beralasan: unused CSS ~19,3 KB, PNG hero 740 KB — belum layak menang sebelum di-wire sebagai run nyata). Jumlah audit pasti **TIDAK TERVERIFIKASI** dari sumber Fase 15 | SUPPORT — alat ukur; standar/target tetap dipegang ambang di atas, bukan skor Lighthouse itu sendiri | `scripts/run-lighthouse.mjs` (terverifikasi ada di clone); apakah run nyata sudah pernah terjadi setelah wiring **TIDAK TERVERIFIKASI** dari sumber yang dibaca |
| G8 | **webapp-testing** — metode review browser | site | prosedur baku Step 6 | Reconnaissance-then-action; **wajib tunggu `networkidle` sebelum inspect DOM**; jalur cepat HTML statis; helper server sebagai black box. Prosedur, bukan tool — driver yang dieksekusi adalah Playwright | SUPPORT — prosedur yang dijalankan di atas driver Playwright | Prosedur Step 6 (bukan skrip tunggal bernama) |
| G9 | **code-review-and-quality** — `addyosmani/agent-skills`, MIT, skor 5 — **gate pra-merge Step 5→6** | **diff kode ADES** (compiler, skrip QA, generator) — BUKAN halaman tamu | `qa/code-review.json` + review 5 sumbu berlabel severitas | **CR01–CR06:** ukuran change (~100 baris bagus, ~300 masih oke bila satu perubahan logis, ~1000 pecah; sinyal ukuran file ~1000 baris); grep secret di staged diff (nama file saja, bukan nilai); **uji mutasi** (balik satu kondisi, jalankan suite, kembalikan — mutasi yang tetap hijau = test case hilang yang disebutkan namanya); disiplin dependensi (satu dependensi per change; review diff lockfile; jangan `npm audit fix --force` otomatis; install-script gate); verifikasi verifikasi (checkout bersih + `git rev-parse HEAD` cocok dengan ref yang di-review, sebutkan ref itu); checklist **OWASP Top 10:2025** (header keamanan CSP/HSTS/nosniff/X-Frame-Options; validasi input allowlist; output ter-encode; destructive path ops; error production generik). Label severitas wajib: **Critical** (blokir merge) / Required (tanpa prefix) / Nit / Optional / Consider / FYI. **Nol temuan adalah hasil valid; jangan mengarang temuan.** Objeknya beda tegas dari QA rasa/desain (Step 6 menilai render) | — | `scripts/code-review-gate.mjs`, `docs/qa/code-review-gate.md` |

## §1.4 — SUPPORT (9)

| # | Repo (asal, lisensi) | Input | Output | Aturan / pembelajaran yang dipakai | Sekunder | File wiring di clone |
|---|---|---|---|---|---|---|
| S1 | **playwright** — driver tunggal review browser — **juara bertahan** | site-dir | render per viewport, console-error gate, screenshot | Rendered QA per viewport, console-error gate, screenshot; **satu driver untuk semua kebutuhan render; driver menguji render, tidak mengubahnya** | GATE — alat eksekusi semua gate render (bukan gate itu sendiri) | `scripts/qa-site.mjs`, `scripts/critique-render.mjs`, `scripts/qa-review-shared.mjs` (dipakai semua `qa-*.mjs` render) |
| S2 | **web-vitals** — alat QA-time (bukan runtime halaman) | site (via Playwright) | metrik LCP/CLS/INP field data + pencatatan metrik | Satu-satunya pengukur performa nyata (LCP/CLS/INP field data via Playwright + iife 5.3.0); **tidak ada script yang di-emit ke halaman**; lighthouse tetap cadangan standar/target | GATE — metriknya dibandingkan dengan ambang G7 | `scripts/measure-web-vitals.mjs`, `scripts/vendor/web-vitals.iife.js` |
| S3 | **firecrawl** — Step 2 riset — **AGPL-3.0: metode/API saja** | URL referensi | referensi sebagai markdown bersih → Benchmark pack (sebelum arah dipilih) | Metode riset: referensi dibaca sebagai markdown bersih sebelum arah dipilih. **AGPL-3.0 → metode/API saja, jangan salin kode** | BUILDER — Benchmark pack memberi makan Step 3 (arah) | Tahap pipeline Step 2 (metode → Benchmark pack); bukan skrip |
| S4 | **screenshot-to-code** — Step 2 bedah referensi | screenshot referensi | struktur layout / hierarki / komponen (sebelum coding) | Bedah screenshot → struktur layout/hierarki/komponen sebelum coding; **jangan salin identitas referensi** (aturan QA anti-plagiarisme identitas) | BUILDER — struktur masuk arah (Step 3) | Tahap pipeline Step 2 (+ aturan QA anti-plagiarisme identitas) |
| S5 | **grill-me** — Step 1 wawancara pra-brief (BUKAN QA) | (belum ada brief) | brief yang teruji | Ronde = frontier (tanya hanya yang prasyaratnya terjawab); deteksi ungrillable → prototipe sekali pakai; "I don't know" jawaban sah; mode gagal: pasif | BUILDER — brief adalah input BUILDER | Tahap pipeline Step 1 (prosedur wawancara) |
| S6 | **pdf** — intake brief | brief klien PDF | teks/tabel terekstrak (+ OCR, gabung/pisah) | Utilitas pendukung pra-Step 1; satu-satunya relevansi ADES: baca brief klien PDF | — | Utilitas pendukung (bukan skrip pipeline bernama) |
| S7 | **storybook** — Step 7 handover (pola dokumentasi) | komponen build | katalog komponen per nama+fungsi+STATE sebagai handover packet | Katalog komponen per nama+fungsi+STATE (Button 5 state, Meter 80/100%). **Pattern-only, jangan jadi dependensi runtime** | — | Tahap pipeline Step 7 (katalog komponen internal) |
| S8 | **skill-creator** — meta pengembangan ADES | cek QA / pola baru | eval loop + SKILL.md baru yang ringkas | Progressive disclosure 3 level (SKILL.md <500 baris); eval loop with-skill vs baseline + asersi objektif + benchmark + analyst pass; description optimization (20 query trigger) | — | Tahap pipeline META (eval loop untuk cek QA/pola baru) |
| S9 | **find-skills** — operator support | kebutuhan kemampuan baru | prosedur intake registry | Cek leaderboard `skills.sh` → `npx skills find/add` → verifikasi kualitas sebelum merekomendasikan | — | Dokumen saja (prosedur operator intake registry) |

---

# §2 — Lini Perakitan (urutan fase)

## §2.1 — Diagram alur

```
INTAKE            RISET              ARAH (BUILDER)        KONTRAK & TOKEN (BUILDER)
  pdf               firecrawl          taste-skill (deal)    ui-ux-pro-max (token generator)
  grill-me  ──►    screenshot-to-code  frontend-design        open-props (default token)
  find-skills      ──► Benchmark pack ──► two-pass + veto ──► hyperui (urutan) + flowbite (hero)
  (meta)                              copywriting (protokol)  penpot (handoff checklist)
                                      penpot ──► direction.json + rencana dua-pass + copy terkunci
                                                      │
                                                      ▼
BUILD (Step 5) ──► JUDGE (Step 6 review) ──► GATE (Step 6 QA) ──► SHIP (Step 7)
  compiler +        taste-pregate           wdg (~104)           storybook (katalog handover)
  gsap/scrolltrigger  hallmark (Floor)      ux-rules X01–X31     ship hanya dengan bukti
  lenis/threejs     unslop (9 pass)         axe-core (lantai)    (pola gstack — ANTRE, §5)
  lucide/fonts      impeccable (dual-agent) lighthouse (run)     hyperframes — ANTRE
  shadcn/radix/     critique-render         web-vitals (ukur)
  daisyui           whole-site sweep A/B    copy-seo CP/SE
  photoswipe        blind-benchmark (trial) security SC01–SC07
  magic-ui (marquee)                        components CM01–CM08
  superpowers (TDD)                         motion M01–M15
  ponytail (ladder)                         commercial (render)
  security-and-hardening                    code-review CR01–CR06
  (checklist build)                         (pra-merge, objek: diff kode)
```

**Aturan alur yang mengikat:**

1. **Satu arah, tanpa lompat.** Tiap fase menerima output fase sebelumnya
   sebagai input. Tidak ada fase yang membaca brief mentah sambil
   mengabaikan direction yang sudah di-deal — kecuali "The brief wins"
   (§3.3), yang justru menegaskan: brief yang di-pin mengalahkan pola,
   bukan mengabaikan arah.
2. **Sumbu yang dipatok brief/kontrak TIDAK di-deal ulang** (D1 §2.2.7).
   Bila brief mematok palet/hero/tipografi, sumbu itu dipertahankan dan
   hanya sumbu bebas yang di-deal.
3. **Histori adalah memori lini.** `data/direction-history.json` mencatat
   tuple `palet|hero|momen` tiap halaman; deal yang menabrak tuple lama
   di-deal ulang (maks 50 percobaan). Fingerprint hallmark (6 sumbu, maks
   3 dari 6 sama dengan 3 build terakhir) adalah memori yang sama di sisi
   JUDGE — halaman yang "berkembang sangat sedikit" tertangkap di sini,
   bukan di perasaan.
4. **JUDGE berjalan sesudah BUILD selesai, bukan selama build.**
   `qa-review.mjs` menjalankan tahap review + QA **berurutan** dan
   mengumpulkan verdict tiap tahap; tiap tahap skripnya sendiri, exit
   code-nya sendiri, laporan `qa/*.json`-nya sendiri. Runner hanya
   mengagregasi — ia bukan penilai.
5. **Urutan di dalam JUDGE + GATE (sesuai `qa-review.mjs`):**
   1. `taste-pregate` (D3 pre-gate deterministik — harus lolos dulu;
      halaman yang gagal di sini tidak layak dinilai rasanya),
   2. `hallmark` (D3 review gate: Floor hard gate + fingerprint),
   3. `unslop` (D4 checklist anti-slop),
   4. `wdg` (D5 kepatuhan render, ~104 aturan),
   5. `motion` (D6 aturan gerak + konformansi token gsap).
   
   Di luar runner: prosedur dual-agent impeccable
   (`review-procedure.md` — Agen A assessment terisolasi dari Agen B
   detektor+browser; A selesai dulu baru digabung; inline tanpa isolasi
   WAJIB dibenderai baris pertama `⚠️ DEGRADED: single-context`),
   `critique-render.mjs` (pengukuran render, bukan selera — "hero 1.240px,
   CTA 312px di bawah fold 390px"; feel/mewah butuh mata manusia atau
   vision model di luar repo), whole-site sweep dua lensa (A outcome
   pengunjung, B art direction — lensa harus beda; checklist yang sama
   dijalankan dua kali = satu sweep, bukan dua), blind-benchmark trial
   (opsional, Step 6 evaluation mode).
6. **GATE pra-merge (CR01–CR06) objeknya diff kode, bukan halaman.**
   Ia berjalan di Step 5→6, terpisah tegas dari QA render. Jangan
   mencampur verdict-nya dengan verdict halaman.
7. **SHIP (Step 7) hanya dengan bukti terlampir.** Katalog komponen
   storybook sebagai handover packet. Release boundary eksplisit
   (pola whole-site sweep: 5 flag NOT_AUTHORIZED — deployment, public
   release, DNS, third-party contact, spending) dicatat di kontrak,
   bukan diasumsikan.

## §2.2 — Apa yang mengalir antar-fase

| Dari → Ke | Artefak yang mengalir | Format / lokasi |
|---|---|---|
| INTAKE → RISET | brief teruji | brief (dokumen; bila PDF, hasil ekstraksi pdf) |
| RISET → ARAH | Benchmark pack (referensi markdown bersih + bedah struktur) | dokumen Step 2 |
| ARAH → KONTRAK | direction JSON + rencana dua-pass + copy terkunci | `<slug>-direction.json` (`direction.mjs`); `contractOverrides` |
| ARAH → KONTRAK | kontrak hasil merge (token palet dinormalisasi, `palette.contrast` dihitung ulang; pasangan gagal ambang DICATAT di `directionApplied.droppedContrastPairs`, bukan disembunyikan) | `apply-direction.mjs` → kontrak baru; gagal validasi = exit 1, tidak ada file ditulis |
| KONTRAK → BUILD | visual contract + `tokens.json`/`tokens.css` | `tokens.mjs`; build `--tokens` (mismatch = throw, tidak ada output ditulis) |
| BUILD → JUDGE | site hasil build (`index.html` + aset) | direktori site |
| JUDGE → GATE | verdict review (`ship`/`fix` + finding P0–P3; kata pertama finish `recapture`/`rebuild`/`fix`/`ship`) + snapshot (`qa/review.json`, fingerprint) | `qa/review.json` |
| GATE → SHIP | semua `qa/*.json` hijau + readiness satu baris (`overallDisposition` + batasan yang dinamai, bukan disembunyikan) | `qa/*.json`; kontrak `renderedReview` |
| Semua fase → operator | laporan dengan deviasi/penyimpangan yang DICATAT (bukan di-waive diam-diam) | laporan review + §3.4 |

## §2.3 — Tahap ADES-internal (bukan repo, tapi bagian lini)

Ini bukan repo Fase 15 — dicatat supaya lini lengkap dan tidak ada yang
mengira mereka "pemenang" dari repo tertentu:

- `scripts/qa-site.mjs` — rendered QA v1 (render + ukur; tidak menilai
  rasa). `docs/qa/rendered-audit.md` — rendered-audit gates opt-in
  (ACFIX) + `docs/qa/readability.md` (readability diukur di render).
- `scripts/qa-commercial.mjs` — rendered commercial QA (v1.2, v2.1,
  v2.2): verdict komersial owner atas RENDER, bukan teks kontrak
  (cek 1–10; cek 6: jumlah scroll-reveal render harus cocok dengan
  `motion.revealCount` kontrak — gerak yang tidak dideklarasikan kontrak
  adalah gerak yang tidak disetujui operator).
- `scripts/critique-render.mjs` — pengukuran render Fase 12 (geometri
  section, tinggi hero, CTA vs fold, overflow, keseimbangan kolom, gap,
  repetisi, kontras terhitung).
- `docs/qa/creative-contract/whole-site-sweep.md` — pola sweep (sumber:
  `ades-zacks-test` @ `c149faad`, 2026-11-30; 6 hardGates + release
  boundary 5 flag; screenshot sumber TIDAK ter-commit — bukti
  screenshot-nya UNVERIFIED dari repo sumber; ADES mem-commit
  screenshot-nya dengan record QA).
- `docs/qa/blind-benchmark-trial.md` — blind-benchmark trial opsional
  (sumber: experiment-05 starpoint-garage; PARTIAL-BLINDNESS qualifier).
- `docs/qa/brand-stance.md` — sikap Fase 17 (putusan user 12 Des 2026):
  "Bukti dulu, janji belakangan." Bukan aturan repo — sikap yang diputus
  sekali dan dijalankan di semua keputusan desain (urutan bukti-dulu,
  3 situs showcase dengan Senja paling ditekankan, tanpa gambar bila
  tidak ada gambar, angka tabular, palet tidak berubah, kejujuran
  ditulis di halaman).

---

# §3 — Aturan Penyelesaian Konflik

## §3.1 — Otoritas dalam satu fase (intra-fase)

Bila dua repo bertabrakan **dalam satu fase**, pemegang fase yang
berwenang — yaitu pemenang duel / juara yang diputuskan user — yang
memutuskan. Yang kalah tidak dihapus catatannya (tetap tercatat sebagai
penantang/cadangan), tapi tidak memutus.

| Fase | Pemegang wewenang (putusan user 12 Des ~16:45) | Yang tunduk / catatan |
|---|---|---|
| D1 Arah desain | **taste-skill** (mekanisme deal) + **frontend-design** (daftar veto anti-default, ikut di-wiring — putusan eksplisit user atas konflik D1-b) | ui-ux-pro-max-skill kalah di D1 (bukan pemenang arah; wewenangnya di D2). Diagnosis "bau template" frontend-design adalah yang terkuat di duel, tapi wewenang putus arah tetap taste-skill + veto |
| D2 Pola & token UX | **ui-ux-pro-max-skill** | awesome-design-md kalah (kontradiktif atas elemen v9 yang sama — pill vs jangan-pill — tanpa panduan memilih brand; token "as is" tanpa verifikasi). Sumbangannya yang dicatat: spesifikasi komponen bernilai eksak + praktik "Known Gaps" |
| D3 Review rasa | **hallmark** (gate rasa; Floor = hard gate) + **taste-skill sebagai pre-gate deterministik** + **impeccable sebagai metodologi** (bukan skor) | Skor Nielsen /40 impeccable TIDAK diadopsi sebagai verdict (23/40 "Acceptable" membantah verdict user "sampah"). Taste-pregate berjalan DULU (harus lolos dulu); hallmark sesudahnya |
| D4 Anti-slop | **unslop** (9 pass) | cc-polymath kalah sebagai detektor (skor 0/100 false negative total atas copy Indonesia v9 — semua pola Inggris); nilainya hanya arsitektur skor berbobot + ambang untuk detektor Indonesia bila dibangun sendiri (ANTRE) |
| D5 QA kepatuhan render | **web-design-guidelines** (~104 aturan) | axe-core dipertahankan sebagai LANTAI a11y (0 pelanggaran atas v9 — bukan penilai). lighthouse belum pernah dieksekusi atas build ADES mana pun saat audit — temuannya prediksi, belum layak menang sebelum di-wire sebagai run nyata |
| D6 Gerak | **emilkowalski-skills** (otoritas aturan) + **gsap tetap runtime executor** | gsap/scrolltrigger adalah penulis gerak yang sedang dinilai — tidak mungkin menemukan 34 reveal itu berlebihan. gsap bukan penilai |
| SEO | **seo-audit** (juara; SE01–SE10) | ai-seo ANTRE (cadangan — cek GEO `qa.geo-*` hanya setelah `qa.seo-*` mendarat). Penantang: `mykpono/ultimate-seo-geo` |
| Keamanan | **cloudflare-security-audit-skill** (kontrak temuan) | security-and-hardening = panduan build (subset statis); trailofbits = inventaris supply-chain selektif (reference-only) |
| Komponen | **shadcn-ui** (champion) | radix-primitives = lapisan a11y di bawah shadcn; daisyui = token alternatif; satu sistem komponen per proyek |
| Ikon | **lucide** (satu-satunya set) | tabler-icons = cadangan |
| Driver QA | **playwright** (juara bertahan) | playwright-cli, agent-browser, browser-use = cadangan/ANTRE |

## §3.2 — Otoritas antar-fase (inter-fase)

1. **Fase berikutnya berwenang atas fase sebelumnya.** Judge bisa
   menolak hasil Builder; Gate bisa memblokir hasil yang sudah lolos
   Judge. Builder TIDAK bisa meng-override verdict Judge/Gate dengan
   me-deal ulang atau mengganti pola — ia harus memperbaiki dan masuk
   lagi dari fase yang gagal.
2. **Urutan otoritas (lemah → kuat):** SUPPORT memberi makan BUILDER →
   BUILDER menghasilkan → JUDGE menilai → GATE memutus lolos/gagal →
   SHIP hanya bila semua hijau + bukti terlampir.
3. **Floor hallmark adalah hard gate absolut** (16 aturan, tak bisa
   di-waive). Waiver yang menyebut Floor DITOLAK oleh `sloplint` dan
   oleh `qa-hallmark.mjs`.
4. **Pre-gate taste berjalan dulu** — halaman yang FAIL pre-gate tidak
   layak dinilai rasanya oleh hallmark. Ini urutan, bukan hierarki
   selera: pre-gate menangkap cacat deterministik (copy basi footer,
   budget kata 1.322 vs 900, hero ±2,1 layar) supaya waktu Judge tidak
   habis untuk hal yang bisa dihitung mesin.

## §3.3 — "The brief wins" (brief yang di-pin mengalahkan pola)

Bila sebuah pola (impeccable, hallmark, taste, atau unslop) menyarankan X
tetapi **brief yang disetujui user** bilang Y, **Y yang menang** — dan
keputusan itu **dicatat di laporan dengan alasannya**. Contoh yang sudah
diputuskan di ADES (`docs/qa/review-procedure.md`):

- H1 mood line ("Jangan percaya kami. Percaya angkanya.") — brief
  mem-pin mood line; taste T03 menuntut kategori di H1. Resolusi: mood
  line lolos **hanya bila** sub-headline menyebut kategori DAN layar
  pertama memuat fakta keras (T04). v9 gagal di kedua syarat, jadi T03
  tetap FAIL.
- Contoh fiktif ber-label diizinkan (putusan user 12 Des 2026); bukti
  karangan tanpa label tetap FAIL (hallmark F06, taste T09).

Batasnya: "brief wins" hanya berlaku untuk hal yang **benar-benar
di-pin brief**. Palet yang dipatok brief membuat V1/V2 jadi warn (bukan
fail) — tapi V4/V5/V6/V8 tetap fail karena itu keputusan build, bukan
brief. Jangan memakai "brief wins" sebagai karpet untuk menutupi cacat
build.

## §3.4 — Penyimpangan yang disengaja (bukan waiver diam-diam)

Penyimpangan dari aturan repo yang DIPUTUSKAN dan DIDOKUMENTASIKAN
(dengan alasan) adalah sah. Yang dilarang adalah waiver diam-diam.
Daftar putusan yang sudah tercatat (jangan diputus ulang tanpa mencatat
putusan baru):

| # | Konflik | Putusan | Sumber |
|---|---|---|---|
| 1 | Hallmark Floor 8 + taste "No invented proof" (larangan absolut bukti karangan) vs izin user atas contoh fiktif | **Pengecualian tertulis:** contoh fiktif ber-label persis **"Contoh — ilustrasi, bukan klien nyata"** DIIZINKAN; bukti karangan tanpa label tetap FAIL. Label yang disamarkan (kecil tak terbaca, nyaris transparan, hanya di footnote tak terlihat) = tanpa label. Hanya user yang bisa mengubah aturan ini | Putusan user 12 Des ~16:45; `docs/qa/fictional-examples-exception.md`; `scanInventedProof` di `qa-review-shared.mjs` |
| 2 | D1: diagnosis "bau template" frontend-design terkuat, tapi pemenang taste-skill | **Keduanya di-wiring:** taste-skill sebagai mesin arah + daftar veto anti-default frontend-design sebagai veto D1 (V1–V8) | Putusan user 12 Des ~16:45; `docs/qa/direction-procedure.md` §4 |
| 3 | Satu easing global (unslop) vs keluarga easing per peran (emilkowalski) | **Satu easing per peran, bukan satu easing global** — ease-out entrance, ease-in-out gerakan, ease-drawer drawer, easing unslop hover/mikro. Alasan: tiap peran punya fisika berbeda | `docs/qa/motion-policy.md` |
| 4 | Reveal 0.6 dtk (emilkowalski) vs cap entrance unslop 300–500ms | **Allowance marketing emilkowalski (0.5–0.6 dtk) menang** untuk entrance hero/marketing dan scroll reveal konten marketing; cap unslop berlaku untuk entrance UI (tooltip, dropdown, modal, press feedback). M04 tetap WARN bila entrance UI melewati cap | Diputus merge Fase 15C; `docs/qa/motion-policy.md` |
| 5 | Hero load-in: kontrak 900ms / kanon 550ms / build 0ms | **Disamakan ke 550ms** — kontrak mendeklarasikan `heroLoadInMs: 550` + `motion.heroIntro` (0.55, `power3.out`); compiler memakai kanon dari `data/motion-policy.json` | Diputus merge Fase 15C |
| 6 | Reduced-motion nol (ADES) vs varian lebih lembut opacity-only (emilkowalski) | **ADES mempertahankan nol gerak** saat `prefers-reduced-motion` — dicatat `deviation` oleh M13, bukan FAIL. Alasan: paling aman untuk gangguan vestibular | Diputus merge Fase 15C |
| 7 | Tracking 0.12em (Fase 2, brand) vs unslop U3 (tracking 0 di bawah 16px) | **ADES mempertahankan 0.12em** untuk label/eyebrow uppercase; U3-tracking akan FAIL pada label kecil — dicatat sebagai penyimpangan yang disengaja di laporan review, bukan di-waive diam-diam | Diputus merge Fase 15C |
| 8 | Radius pill 999px (house style) vs unslop U4 (kontrol 8–10px) | **ADES mempertahankan pill 999px** untuk tombol; U4-radius akan FAIL pada tombol — dicatat sebagai penyimpangan yang disengaja | Diputus merge Fase 15C |
| 9 | T08 (hero entrance + dealt moment) vs Fase 14 C-12 (hero intro hilang) | **Ditutup:** v10 mendeklarasikan `motion.heroIntro` + dealt moment D1; T08 menerima bentuk `contract.moments` (array top-level dari apply-direction) selain `motion.moment`. Tanpa waiver | Diputus merge Fase 15C |
| 10 | F01 + F14 (tokenisasi) butuh perubahan compiler | **Dikerjakan:** `compile.mjs` menokenisasi font-family + semua warna literal ke `:root` dan meng-emit stamp `/* ADES · … · schema v2.7 */` sebagai baris pertama CSS | Merge Fase 15C |
| 11 | Skor Nielsen /40 (impeccable) vs verdict user "sampah" atas v8 (23/40 "Acceptable") | **Skor TIDAK diadopsi sebagai verdict.** Yang diadopsi: dual-agent, 5 persona, cognitive load, "The brief wins" | Duel D3; `docs/qa/review-procedure.md` |
| 12 | `highlightColor` #FF7A2F vs `actionColor` oranye (gagal 2 gate) | **Dibatalkan** — H1 two-tone: baris 1 putih murni sebagai highlight, baris 2 oranye | Keputusan implementasi Fase 2/3 (MEMORY.md) |
| 13 | Hero ≤50% / numeral 08.00 / oranye ≤6 signal / `promisesAttested` / galeri / tracking label / qa-ades rewrite | **Diputus Muse** di bawah wewenang user 11 Des ~07:05 (Muse memutuskan semua blocker ADES selama baik bagi ADES dan mendekatkan ke produksi komersial; jangan longgarkan gate demi lolos; jangan mengarang fakta) | MEMORY.md (8 blocker migrasi) |
| 14 | Hallmark Floor 5 harfiah (`minmax(0, 1fr)` di track) vs auto-fit card grid ADES | **Bentuk track TIDAK dipakai; guard setara dipakai:** item grid `min-width: 0` + track minimum 240/280px tetap mengatur jumlah kolom. Alasan terukur: min 0 membuat auto-fit memuat satu track per ITEM — 3 kartu terjepit jadi 3 kolom sempit di 390px. Guard item-level diverifikasi cek F05x (`qa-hallmark.mjs`; dulu F17 — lihat baris 23) | Diputus Pekerja C Fase 18; `src/compiler/compile.mjs` (blok Fase 18) |
| 15 | Impeccable `em-dash-overuse` ambang Inggris vs copy Indonesia | **Ambang ADES-ADAPT: warn 11–40, fail > 40.** Alasan: di copy Indonesia em-dash adalah pemisah klausa baku, bukan AI tell seperti di copy marketing Inggris. Hitungan tetap diukur + dilaporkan | Diputus Pekerja C Fase 18; `scripts/qa-impeccable.mjs` IMP-10 |
| 16 | Unslop U2-light ("satu elemen terang per layar") tanpa render | **Di-wire ke nilai render R23r sejak Fase 19:** `qa-unslop.mjs` membaca `accentPct` dari `qa/hallmark.json` (stage hallmark jalan sebelum unslop) dengan cap yang sama dengan R23r (<=5% pass, 5–8% warn, >8% fail). Bila hallmark.json belum ada (checker dijalankan sendiri), fallback ke proxy statis layar pertama (elemen berlatar aksen di hero, maks 1) dan dicatat sebagai proxy di detail | Diputus Pekerja C Fase 18 (proxy); di-wire Fase 19 (resume lapis Test); `scripts/qa-unslop.mjs` |
| 17 | Unslop U7 (kedalaman maks 3 lapis) — z-index mentah vs lapisan yang dirasakan | **Lapisan = konten dasar + jenis overlay yang ada** (header fixed/sticky, dialog/lightbox/modal, dropdown/menu overlay). Angka z-index mentah tidak dihitung (skip-link z-100 bukan lapisan) | Diputus Pekerja C Fase 18; `scripts/qa-unslop.mjs` |
| 18 | `compile.mjs` membaca `data/motion-policy.json` (enforcement saat compile) | **Dibaca + diperingatkan, bukan digagalkan:** kontrak dengan `heroLoadInMs` ≠ kanon 550ms mendapat peringatan build + catatan di laporan build. Alasan: fixture test memakai 900/700/0ms — hard-fail akan memecahkan build lama yang sah. Hard gate tetap di qa-motion M15 | Diputus Pekerja C Fase 18; `src/compiler/compile.mjs` |
| 19 | Brand stance §6 "palet tidak berubah" (Fase 17) vs tugas Fase 18 (layar pertama v13 harus berubah) | **Fase 18 menang untuk Pilot 1 v13:** palet registry-proof (hijau-daun, dipatok brief.json) + Fraunces + hero editorial-asymmetric diputus deal D1 seed 7. Brand stance tetap berlaku untuk sikap proof-first (urutan bukti, kejujuran) — yang diganti hanya wajahnya | Tugas Fase 18; deal D1 `direction/ades-landing-page-direction-v13.json` |
| 20 | Anti-default V1 (`>=2 sinyal ? fail`) vs dokumennya sendiri (header + pinnedPaletteNote: V1/V2 hanya diagnosis/warn bila palet dipin brief) + verdict deal-time direction.mjs (warn + kompensasi) + V2 yang sudah cap warn di kode | **V1 di-cap warn bila palet dipin brief; sinyal tetap tercatat.** Tanpa cap ini, kode bertentangan dengan aturan yang didokumentasikan dan mustahil ada deal D1 yang lolos veto padahal paletnya dipin brief. Deviasi tercatat: 2/3 sinyal cream-serif hadir di v13 (field #F6F4EE delta 9 dari krem + serif display); kompensasi: sinyal hijau-bukan-terakota + framing editorial. Bila palet TIDAK dipin brief, fail >=2 sinyal tetap berlaku | Diputus Pekerja C Fase 18; `scripts/qa-anti-default.mjs` (blok Fase 18) |
| 21 | Impeccable IMP-08 (hero-eyebrow-chip) vs pill status live `[role="status"]` di hero | **Elemen live `[role="status"]` dikecualikan dari IMP-08.** Aturan repo menargetkan chip hias di atas heading; pill status buka/tutup adalah konten fungsional (berubah menurut jam), bukan dekorasi. Chip/pill/badge lain di hero tetap FAIL | Diputus Pekerja C Fase 18; `scripts/qa-impeccable.mjs` IMP-08 |
| 22 | qa-site overlap check vs figcaption yang ter-clip penuh (figure `.hero-photo` tinggi fix + overflow:hidden) | **Detector melewati elemen yang sepenuhnya ter-clip oleh ancestor overflow:hidden/clip** (kecuali `<html>` — rect-nya = viewport). Alasan: detector mengukur teks TERLIHAT; kotak yang ter-clip penuh tidak pernah terlihat (false positive), sementara overlap nyata (header fixed menutupi H1 di 390, ronde 3) tetap terdeteksi karena H1 tidak ter-clip | Diputus Pekerja C Fase 18; `scripts/qa-site.mjs` MEASURE_OVERLAP |
| 23 | Tabrakan id F17 — Floor 5 ADES vs Finish F17 hallmark (text sliver at 1440) | **Floor 5 ADES diganti id jadi F05x; Finish F17 tidak berubah.** Pemetaan: F05x = Floor 5 ADES (dulu F17); F17 = Finish hallmark. Diperbarui di `scripts/qa-hallmark.mjs` + `data/skill-rules/hallmark.json` (SK-HALL-05 mapsTo F05x) | Diputus resume Fase 19 (lapis Test) |
| 24 | Selisih penyebut taste 44 vs 47 | **SELESAI — 44 benar.** Diverifikasi dari `consistency.mjs` upstream @952435f6 (diunduh 13 Des 2026): 47 literal `id:` unik, 3 di antaranya sintetis/internal (`T0` = fallback tanpa section, `error` = tangkapan error checker, `T-height-change` = sub-test SR-2) — sisanya 44 cek bernama, persis klaim audit. Angka 47 berasal dari hitungan literal naif | Resume Fase 19 (lapis Test) |
| 25 | Selisih penyebut ux 141 vs 240 | **SELESAI — keduanya benar untuk sumbernya.** Diverifikasi dari file upstream @24355cfc (diunduh 13 Des 2026): `ux-guidelines.csv` = 142 baris = 1 header + **141 baris data** (angka audit); `quick-reference.md` yang dipakai ADES menggabungkan beberapa CSV (141 + `app-interface.csv` 32 + 67 dari CSV lain) = **240 entri** di `data/ux-rules.json`. Penyebut kapasitas = 240 | Resume Fase 19 (lapis Test) |
| 26 | Temuan impeccable-binary atas v13/v14 vs arah yang sudah di-deal / keputusan brand | **Diperbaiki yang bisa diperbaiki; sisanya dicatat sebagai penyimpangan yang disengaja, bukan di-waive diam-diam.** Diperbaiki di v14 (compiler): cramped-padding ×4 (padding bawah 8px pada `.ledger-item .ledger-row`); SK-UNSL-12 (BUKAN diperbaiki di kode — pengecualian checker: `.visually-hidden` margin:-1px adalah pola clip a11y baku; mengubahnya jadi 0 TERBUKTI menimbulkan 2 MAJOR overlap baru di qa-site). **Tidak diperbaiki — dicoba lalu di-revert:** side-tab (radius:0 pada `.showcase-card.featured` memang menghapus 1 temuan binary, TAPI memicu 1 warn V3 baru DAN memecahkan test `qa-anti-default` yang mem-pin V3=pass pada contoh nyata — trade-off tidak layak; aksen kiri 6px + radius 16px pada kartu featured adalah desain yang disengaja, heuristik side-tab tidak menghitung aksen asimetris yang disengaja). Sisa 14 temuan binary dicatat: side-tab ×1, wide-tracking ×9 (tracking 0.08/0.10em pada label/badge — keluarga keputusan brand baris 7), overused-font (Fraunces — arah D1 seed 7), flat-type-hierarchy (h2 17px vs body 16px; hierarki dibawa bobot 900 + uppercase + layout), cream-palette (field #F6F4EE — keputusan brand baris 20/V1), em-dash-overuse 28× (dalam rentang warn ADES-ADAPT baris 15). Review tetap FAIL selama penyimpangan ini berdiri — itu disengaja, bukan kegagalan pipeline | Resume Fase 19 (lapis Test + bukti build-rusak); `scripts/qa-impeccable-binary.mjs`, `src/compiler/compile.mjs` |

## §3.5 — Aturan waiver (bukan jalan pintas)

- **Hallmark Reflex:** bisa di-waive **dengan alasan + bukti guard yang
  bisa diturunkan ulang** (format `/* Hallmark · waive 47b · … */`;
  sloplint menurunkan ulang guard; build yang tidak bisa menyatakan
  guard-nya biasanya tidak memenuhi guard itu).
- **Hallmark Floor:** TIDAK BISA di-waive. Waiver yang menyebut Floor
  DITOLAK.
- **Gate yang sama di-waive 3 build berurutan = house style**, bukan
  pengecualian — harus diputuskan sebagai house style (dan dicatat
  seperti §3.4), bukan diteruskan diam-diam.
- **Taste-skill:** waiver maks 5 + alasan wajib + anti-gaming; gate 3
  ronde. Di ADES, pre-gate T01–T14 berjalan maks 3 ronde (`GATE: FAIL n
  (round k of max 3)`).
- **Unslop:** tanpa detektor otomatis — MANUAL items diputuskan agen/juri
  ber-checklist, dicatat sebagai MANUAL di laporan (bukan PASS diam-diam).
- **Keamanan:** `needs_validation` TIDAK menggagalkan run, tapi dicatat
  sebagai hutang verifikasi. Severity hanya untuk `confirmed`.

## §3.6 — Eskalasi (bila tetap buntu)

1. **Jangan diam-diam dipilih Muse.** Bila dua repo bertabrakan dan
   §3.1–§3.5 tidak menyelesaikannya (tidak ada pemenang yang jelas,
   tidak ada preseden §3.4, dan "brief wins" tidak berlaku karena brief
   tidak mem-pin hal itu), **pekerjaan berhenti di titik itu** dan
   konflik dibawa ke operator/user dengan:
   - nama kedua repo + aturan yang bertabrakan (kutip nomor aturannya),
   - apa yang dipertaruhkan tiap sisi (bukti dari duel/audit, bukan opini),
   - rekomendasi bila ada — diberi label rekomendasi, bukan putusan.
2. **Yang sudah diputuskan user tidak dibuka lagi oleh Muse.** Daftar
   §3.4 dan putusan 12 Des ~16:45 (6 pemenang, pengecualian contoh
   fiktif, veto ikut di-wiring) hanya bisa diubah oleh user, dengan
   tanggal + alasan baru yang dicatat di dokumen ini dan di dokumen
   sumbernya (jangan cabut dokumen tanpa cabut kode, dan sebaliknya —
   lihat `fictional-examples-exception.md`).
3. **Konflik baru dicatat di sini.** Bila konflik baru muncul dan
   diputuskan, tambahkan baris ke tabel §3.4 dengan putusan tertulis —
   jangan di-waive diam-diam. (Preseden: `docs/qa/motion-policy.md`
   §"Konflik terbuka" — saat merge Fase 15C tertulis "Tidak ada",
   dengan instruksi yang sama.)

---

# §4 — Yang TIDAK Diinstal dari Tiap Repo (dan kenapa)

Prinsip: vendor hanya aturan/checker yang dibutuhkan. Yang tidak
diinstal bukan karena tidak bagus — tapi karena lisensi, bloating,
atau konflik dengan lini.

## §4.1 — Repo pemenang duel (D1–D6)

| Repo | Yang TIDAK diinstal | Kenapa |
|---|---|---|
| taste-skill | `consistency.mjs` (11.485 baris) + `gate.mjs` utuh; katalog palet/hero/momen taste-skill; house style sempit (bar figma.com/x.ai, larangan violet); verdict biner PASS/FAIL sebagai satu-satunya verdict rasa | Katalog ADES adalah benih ADES sendiri (dari kontrak dan pola di repo), bukan salinan selera penulis katalog. Mekanisme deal + 14 cek pre-gate + copy-lint yang di-wiring; lolos gate ≠ bagus (tanpa penilaian kualitas gradasi — itu tugas hallmark/impeccable) |
| hallmark | `sloplint.mjs` (4.426 baris, parser CSS/HTML/JSX sendiri) utuh; 51 tema + 21 macrostructure sebagai file vendor; eval harness + juri visi | Gate diimplementasi ulang sebagai `qa-hallmark.mjs` (F01–F16 + fingerprint). Tema/macrostructure dipakai sebagai referensi arah — **sejauh yang terverifikasi dari clone, tidak ada file tema/macrostructure hallmark yang di-vendor** (tidak ada kecocokan nama di `data/patterns/`); bila kelak di-vendor, catat di sini. ~⅓ gate class J tetap butuh penilai manusia — tidak bisa diinstal sebagai mesin |
| impeccable | Binary Rust + seluruh detektor sebagai binary; `SKILL.src.md` 70 baris sebagai dokumen selera | Tanpa binary sebagian besar kapabilitas tidak jalan; substansi tersebar di 40 file referensi + binary. Yang diadopsi metodologi (dual-agent, persona, cognitive load, "The brief wins") + daftar 62 rule sebagai referensi port cek QA. Skor /40 tidak diadopsi (§3.4 butir 11) |
| ui-ux-pro-max-skill | Bundle 792 file utuh; mesin pencari BM25 utuh; generator `design_system.py` utuh | Hanya logika token (3 lapis + DTCG + hitung kontras) yang ditulis ulang sebagai `tokens.mjs` + 38 cek X01–X31 + katalog JSON 240 aturan (88 manual, 74 na, 40 kondisional). Data statis menua (snapshot 13 Agu 2026) — jangan jadikan satu-satunya sumber kebenaran token |
| frontend-design | Tidak ada yang bisa diinstal sebagai kode (SKILL.md 71 baris = SELURUH skill, tanpa contoh/script/template) | Yang di-wiring: daftar veto V1–V8 (diparafrase jadi sinyal machine-checkable di `data/anti-default-veto.json`) + proses dua-pass. Daftar anti-default adalah snapshot selera 2026 yang akan basi — tinjau berkala, jangan dibekukan selamanya |
| web-design-guidelines | Aturan TIDAK ditempel mentah-mentah (header `qa-wdg.mjs` baris 16: "ADES does not paste the rules wholesale") | Aturan diimplementasi sebagai cek `qa-wdg.mjs` dengan penyesuaian ADES (aturan React/Tailwind-spesifik diadaptasi/ditolak sebagian). Tanpa bobot/prioritas di repo asal — prioritas ADES mengikuti severity P0–P3 review |
| unslop | `snapshot.mjs` + `story.mjs` + 3 contoh HTML before/after TIDAK di-vendor (tidak ada file itu di clone head `947a3a10`) | Tooling repo asal adalah snapshot/story di atas Playwright — ADES menulis ulang sebagai checklist runner `qa-unslop.mjs`. Copy & kata hype hanya Inggris/Arab/CJK di repo asal — tidak dipakai untuk copy Indonesia tanpa adaptasi |
| emilkowalski-skills | Tidak ada tooling untuk diinstal (nol tooling/test di repo asal) | Yang masuk pipeline: aturan + checklist review (M01–M15) + `data/motion-policy.json`. Cakupan sempit gerak UI produk — tanpa jawaban tampilan statis dan tanpa animasi sinematik; bias React/Motion/Base UI dicatat, bukan diwarisi mentah |

## §4.2 — Repo pendukung (pilihan)

| Repo / kelompok | Yang TIDAK diinstal | Kenapa |
|---|---|---|
| firecrawl | **Kode apa pun. Metode/API saja** | **AGPL-3.0.** Menyalin kode berarti kewajiban share-alike atas ADES. Rute aman: baca referensi sebagai markdown bersih, pakai pola risetnya |
| trailofbits-skills | Teks skill verbatim | **CC BY-SA 4.0: atribusi wajib + share-alike.** Rute aman: pola/referensi dengan atribusi tercatat (`docs/qa/security-procedure.md` §8), jangan salin verbatim tanpa catatan share-alike |
| gsap / scrolltrigger | Kode dijual/diklaim sebagai produk sendiri; rebrand | **GreenSock Standard License: gratis dipakai, jangan dijual sebagai produk sendiri.** gsap adalah runtime executor — bukan penilai gerak |
| threejs | Hardcode TorusKnot (dihapus Fase 14); renderer kedua | Satu slot WebGL per build; TorusKnot hardcode adalah pola mati compiler |
| magic-ui | border-beam / dot-pattern | TIDAK terbukti di compiler (hanya marquee yang terbukti). Marquee tetap di pattern library tapi dihapus dari scaffold default v9 |
| motion (Motion library) | Kode Motion apa pun | **ANTRE (tetap cadangan pola).** Tidak ada kode Motion yang diimpor — `motion.library` kontrak hanya boleh `'gsap'` |
| scroll-craft | Runtime / vendor | **ANTRE.** Pola saja (`renderProcess`); repo muda, maintainer tunggal — jangan vendor |
| react-bits | Kode verbatim; klaim spotlight | **ANTRE.** Commons Clause: jangan salin verbatim; klaim spotlight TIDAK terbukti ter-render; hanya bila ada bukti render di pilot |
| shadcn-ui / radix / daisyui | Runtime dependency (shadcn) / pencampuran dua sistem | shadcn = pola copy-paste yang dimiliki ADES, bukan dependensi runtime. **Satu sistem komponen per proyek** (daisyui vs shadcn jangan campur) |
| lucide / tabler-icons | Dua set ikon sekaligus; emoji sebagai ikon | **Satu set ikon per proyek.** Emoji dilarang sebagai ikon (CM) |
| google-fonts | Keluarga font tanpa OFL; >2 keluarga | Tiap keluarga wajib OFL-1.1; maks 2 keluarga; utamakan variable font |
| tailwindcss | Runtime Tailwind | **ANTRE.** Penasihat token saja (konvensi penamaan utility-first di `cssFor`); runtime TIDAK pernah diimpor; risiko cara berpikir class-name bocor ke CSS vanilla |
| awesome-design-md | Token brand mentah; Do/Don't antar-brand | **ANTRE.** DESIGN.md = dokumentasi token brand, BUKAN aturan universal (Stripe wajib pill, Linear jangan pill — bertentangan). Risiko trade dress bila dipakai mentah. README janji `preview.html` per brand tapi 0 file preview ada |
| cc-polymath (anti-slop) | Detektor `detect_slop.py` + `clean_slop.py` mentah | **ANTRE.** Detektor hanya Inggris (skor 0/100 false negative total atas copy Indonesia v9); pembersih kasar (koma yatim). Yang dicatat: arsitektur skor berbobot + ambang 20/30/50 |
| playwright-cli / agent-browser / browser-use | Tooling-nya | **ANTRE.** Cadangan Playwright; browser-use planned-only + redundan dengan Playwright; agent-browser hanya polanya (verifikasi via accessibility tree) |
| hyperframes | Toolchain (Puppeteer+FFmpeg) | **ANTRE.** Vendor runtime OPSIONAL handover (video MP4 dari halaman); belum pernah dijalankan; perlu pilot |
| onlook | Aplikasi Electron | **ANTRE.** Hanya pola checklist Visual Edit Review di `qa.browser-review` |
| gstack | Tooling (Git+Bun+build browser) | **ANTRE.** Setup berat; klaim efikasi 78,9% self-reported. Yang dicatat: pola review adversarial + ship berbukti |
| ai-seo / content-strategy | Cek GEO / dokumen strategi | **ANTRE.** ai-seo cadangan seo-audit (cek `qa.geo-*` hanya setelah `qa.seo-*`); content-strategy tanpa aturan eksekusi terverifikasi — butuh audit mendalam dulu |
| canvas-design / design-md | Metode / indeks | **ANTRE.** canvas-design naik ke pipeline hanya bila satu pilot membuktikan arah visualnya dipakai di hero nyata; design-md antre sampai upstream (voltagen/awesome-design-md) terverifikasi |
| lighthouse (sebagai standar) | Skor Lighthouse sebagai verdict | Lighthouse adalah **eksekusi** (run nyata), bukan standar — ambang yang mengikat adalah LCP/CLS/INP + meta/heading. Skor Lighthouse sendiri bukan verdict desain |
| security-best-practices | Seluruh repo | **DITOLAK (sementara — pending).** LICENSE.txt belum dibaca, provenance ambigu vs `openai/skills`; perannya duplikat Cloudflare + security-and-hardening |

## §4.3 — Yang DITOLAK mentah (13) — tidak masuk lini sama sekali

Lihat Lampiran B. Alasan tiap penolakan tercatat di sana — penolakan
bukan penghapusan: repo tetap tercatat dengan alasan, supaya tidak
diusulkan ulang tanpa syarat masuknya terpenuhi.

---

# §5 — Yang Masih Belum Terpetakan / TIDAK TERVERIFIKASI

1. **Port 62 rule detektor impeccable sebagai cek QA.** Fase 15 §C1
   mencatatnya LAYAK MASUK ("port sebagai cek QA ADES"). Di clone head
   `947a3a10` **tidak ada** `scripts/qa-impeccable.mjs` — hanya
   `data/resources/impeccable.json` (resource, bukan checker). Status
   port: **TIDAK TERVERIFIKASI** — belum diketahui apakah rule sudah
   di-port ke cek QA lain, masih antre, atau belum dikerjakan.
2. **Run nyata Lighthouse.** `scripts/run-lighthouse.mjs` ada di clone,
   tapi apakah run nyata sudah pernah terjadi atas build ADES setelah
   wiring: **TIDAK TERVERIFIKASI** dari sumber yang dibaca.
3. **Axe-core: file skrip spesifik.** Status "sudah masuk, pertahankan"
   (Fase 15 §C3) terverifikasi dari laporan; file skripnya
   **TIDAK TERVERIFIKASI** dari sumber yang dibaca (tidak ada
   `scripts/qa-axe*.mjs` di clone — kemungkinan lewat `qa-site.mjs` /
   Playwright; jangan diasumsikan).
4. **Selisih 141 vs 240 aturan ui-ux-pro-max.** Audit menghitung 141
   dari `ux-guidelines.csv`; `quick-reference.md` menggabungkan
   `app-interface.csv` sehingga katalog ADES berisi 240. Open item ini
   tercatat di header `qa-ux-rules.mjs` — belum diputuskan mana angka
   kanonisnya.
5. **Definisi 5 persona impeccable berbeda redaksi.** Audit Fase 15:
   Alex (impatient power user), Jordan (confused first-timer), Sam
   (accessibility-dependent), Riley (deliberate stress tester), Casey
   (distracted mobile user). `docs/qa/review-procedure.md`: Alex
   (skeptis), Jordan (pragmatis), Sam (estetika), Riley (aksesibilitas),
   Casey (konteks). **Diskrepansi belum diputuskan** — jangan anggap
   keduanya sama; putuskan mana yang berlaku dan catat tanggalnya.
6. **Asal repo unslop tidak konsisten.** Laporan Fase 15 menulis
   `heydamir/unslop` (CC BY 4.0, komit `896748a3`); header
   `qa-unslop.mjs` menulis `codybarr/unslop` (MIT, komit `4f0e8f8`).
   Lisensi dan asal kanonis: **TIDAK TERVERIFIKASI** — verifikasi
   sebelum mengutip lisensi unslop ke pihak luar.
7. **Tema hallmark (51) + macrostructure (21) sebagai data/patterns.**
   Sejauh yang terverifikasi dari clone, tidak ada file tema /
   macrostructure hallmark yang di-vendor di `data/patterns/`
   (pencarian nama tidak menemukan kecocokan). Cakupan pemakaian tema
   sebagai data arah: **TIDAK TERVERIFIKASI**.
8. **Penpot, hyperui (di luar pricing), flowbite (di luar jumbotron),
   grill-me, webapp-testing, pdf, find-skills, skill-creator,
   screenshot-to-code, firecrawl:** penempatan proseduralnya
   terverifikasi dari tabel master Fase 15 §C, tapi file wiring
   spesifik di clone untuk sebagian di antaranya **TIDAK TERVERIFIKASI**
   dari sumber yang dibaca (prosedur/dokumen, bukan skrip bernama).
   Jangan klaim ada skrip yang tidak terlihat di clone.
9. **Stranger test belum pernah jalan** (Fase 15 §Penilaian jujur).
   CP06 (three-question gate) dan sebagian cek JUDGE bergantung pada
   stranger test / juri manusia — lini ini belum membuktikan ujung
   manusianya berjalan.
10. **Verdict HP user atas v12** (head `947a3a10`) belum tercatat di
    sumber yang dibaca — peta ini tidak menilai apakah lini ini sudah
    menghasilkan halaman yang "pantas dijual" (verdict v11: 6,15 —
    "sama saja, belum pantas dijual").

---

# Lampiran A — ANTRE (16): cadangan / butuh syarat dulu

Bukan bagian lini. Boleh masuk lewat **tanding per sub-tuas** (arahan
user 11 Des ~21:04) — bukan menumpuk. Yang tak terverifikasi tetap
pending.

| Repo | Syarat masuk | Fase yang akan dipegang bila masuk |
|---|---|---|
| awesome-design-md | Referensi saja; risiko trade dress; Do/Don't antar-brand bertentangan | SUPPORT (referensi arah visual) |
| cc-polymath (anti-slop) | Detektor Indonesia dibangun sendiri (arsitektur skor + ambang 20/30/50) | GATE (detektor slop Indonesia) |
| ai-seo | Setelah `qa.seo-*` mendarat (cek `qa.geo-*`) | GATE (cadangan seo-audit) |
| content-strategy | Audit mendalam dulu (aturan eksekusi terverifikasi) | SUPPORT (penasihat Step 1/3) |
| playwright-cli | Bila driver hemat token dibutuhkan | SUPPORT (cadangan Playwright) |
| agent-browser | Pola a11y-tree saja (tanpa adopsi tool) | GATE (pola cek a11y-tree) |
| gstack | Setup berat dibuktikan; klaim 78,9% diverifikasi independen | JUDGE (review adversarial) + SHIP (ship berbukti) |
| motion (Motion library) | Tetap cadangan pola; `motion.library` kontrak hanya `'gsap'` | BUILDER (pola feel: Spring Reveal & Stagger, stagger 80ms) |
| scroll-craft | Pola saja; jangan vendor (repo muda, maintainer tunggal) | BUILDER (pola `renderProcess`) |
| react-bits | Bukti render di pilot; Commons Clause (jangan salin verbatim) | BUILDER (pola efek, tulis-ulang CSS murni) |
| browser-use | Planned-only; redundan dengan Playwright | GATE (`qa.browser-review` via Playwright) |
| onlook | Pola checklist saja (Electron berat, tidak dieksekusi) | GATE (checklist pra-rilis) |
| hyperframes | Pilot (MP4 dari halaman) | SUPPORT (handover video opsional) |
| canvas-design | Satu pilot membuktikan arah visualnya dipakai di hero nyata | BUILDER (metode arah visual) |
| design-md | Upstream terverifikasi | SUPPORT (pustaka referensi palet, 74 sistem desain) |
| tailwindcss | Tetap cadangan (sub-tuas dipegang open-props) | BUILDER (penasihat token) |

# Lampiran B — DITOLAK (13): tercatat dengan alasan, bukan dihilangkan

| Repo | Alasan penolakan | Syarat masuk kembali (bila ada) |
|---|---|---|
| hook-generator | Duplikatif copywriting; clickbait LinkedIn; skor terlemah (3) | — (tidak ada; duplikat) |
| baoyu-infographic | Raster di luar scope situs satu halaman; tanpa satu pun aset infografik di build mana pun | — |
| browser-act | Skor 3; fitur anti-bot tak relevan + berisiko ToS; vendor <1 thn, 0 rilis | — |
| skill-scanner | Lisensi NOASSERTION + best-effort saja (scan bersih ≠ aman) | Status lisensi berubah |
| security-best-practices | LICENSE.txt belum dibaca, provenance ambigu vs `openai/skills`; duplikat Cloudflare + security-and-hardening | Baca LICENSE.txt sampai SPDX jelas + tentukan sumber kanonis |
| humanizer | Provenance sebagai "repo video" tidak terverifikasi (Fase 8) | Verifikasi provenance |
| caveman | HELD, klaim hemat token tidak terukur (Fase 8); kategori Minimalisme tetap kosong | Klaim terukur |
| uiverse-galaxy | Dorman sejak 2024-09-02 (>2 tahun tanpa komit/rilis, Fase 8) | — (satu-satunya rejected di registry) |
| vercel-react-best-practices | MIT hanya di frontmatter skill, tanpa file LICENSE di repo (Fase 8) | Lisensi terverifikasi |
| obsidian-markdown | Format catatan vault; tanpa kaitan dengan desain/QA situs | — |
| remotion-best-practices | Lisensi tak terverifikasi + framework komersial; idiom motion bertentangan dengan animasi web | Lisensi terverifikasi; bila video dibutuhkan, pakai hyperframes |
| youtube-thumbnail | Lisensi tidak ada + repo mati sejak Apr 2026 (1★, 0 fork) + butuh Gemini API berbayar | — |
| ogl (sebagai runtime baru) | Nyaris dorman (komit terakhir Apr 2025), tanpa renderer, slot WebGL sudah terisi Three.js | — (pola shader-plane-behind-hero tercatat di `data/patterns/ogl-shader-signature.json`) |

---

# Lampiran C — Indeks file wiring (verifikasi cepat)

| Skrip / data | Peran di lini | Repo sumber |
|---|---|---|
| `scripts/direction.mjs` + `apply-direction.mjs` | D1 deal + terapkan ke kontrak | taste-skill |
| `scripts/qa-anti-default.mjs` + `data/anti-default-veto.json` | D1 veto V1–V8 | frontend-design |
| `scripts/tokens.mjs` + `data/ux-tokens.json/.css` | D2 token generator + drift check | ui-ux-pro-max-skill |
| `scripts/qa-ux-rules.mjs` + `data/ux-rules.json` | D2 cek X01–X31 (38 dari 240) | ui-ux-pro-max-skill |
| `scripts/qa-taste-pregate.mjs` | D3 pre-gate T01–T14 | taste-skill |
| `scripts/qa-hallmark.mjs` | D3 Floor F01–F16 + fingerprint | hallmark |
| `scripts/qa-unslop.mjs` | D4 checklist U1–U9 | unslop |
| `scripts/qa-wdg.mjs` | D5 ~104 aturan | web-design-guidelines |
| `scripts/qa-motion.mjs` + `data/motion-policy.json` | D6 M01–M15 + token kanonis | emilkowalski-skills (+ gsap sebagai executor) |
| `scripts/qa-copy-seo.mjs` | CP01–CP07 + SE01–SE10 | copywriting + seo-audit |
| `scripts/qa-security.mjs` | SC01–SC07 | cloudflare-security-audit-skill + security-and-hardening + trailofbits-skills |
| `scripts/qa-components.mjs` | CM01–CM08 | shadcn-ui + radix-primitives + daisyui + lucide + google-fonts |
| `scripts/code-review-gate.mjs` | CR01–CR06 (pra-merge, objek diff kode) | code-review-and-quality |
| `scripts/qa-review.mjs` | Runner D3–D6 (taste-pregate → hallmark → unslop → wdg → motion) | — (ADES-internal) |
| `scripts/qa-site.mjs` / `critique-render.mjs` / `qa-commercial.mjs` / `qa-runtime.mjs` | Rendered QA / pengukuran render / commercial QA / runtime + pola UI | — (ADES-internal; pola dari gsap/scrolltrigger/threejs/magic-ui/photoswipe) |
| `scripts/measure-web-vitals.mjs` + `scripts/vendor/web-vitals.iife.js` | Ukur LCP/CLS/INP | web-vitals |
| `scripts/run-lighthouse.mjs` | Run Lighthouse (nyata — status run TIDAK TERVERIFIKASI, §5 butir 2) | lighthouse |
| `docs/qa/brand-stance.md` | Sikap Fase 17 (putusan user) | — (bukan repo) |
| `docs/qa/review-procedure.md` | Prosedur dual-agent + persona + "The brief wins" | impeccable |
| `docs/qa/fictional-examples-exception.md` | Pengecualian contoh fiktif ber-label | hallmark Floor 8 + taste "No invented proof" (yang TIDAK diadopsi mentah) |
| `docs/qa/motion-policy.md` | Token kanonis gerak + 8 konflik diputus + konflik terbuka | emilkowalski-skills (+ unslop) |
| `docs/qa/direction-procedure.md` | Prosedur D1 (deal → two-pass → terapkan → veto) | taste-skill + frontend-design |
| `docs/qa/token-compiler-spec.md` | Spec token D2 + hutang (5 butir) | ui-ux-pro-max-skill |
| `docs/qa/copy-seo-procedure.md` | Protokol copy + audit SEO | copywriting + seo-audit |
| `docs/qa/security-procedure.md` | Kontrak temuan + verdict + subset statis + atribusi CC BY-SA | cloudflare-security-audit-skill + security-and-hardening + trailofbits-skills |
| `docs/qa/code-review-gate.md` | Prosedur review 5 sumbu + OWASP Top 10:2025 | code-review-and-quality |
| `docs/qa/creative-contract/whole-site-sweep.md` | Pola sweep A/B + readiness + release boundary | `ades-zacks-test` (pola, bukan repo Fase 15) |

---

*Dokumen ini read-only terhadap clone repo. Perubahan apa pun pada
peta/aturan di atas dicatat di sini dengan tanggal + sumber putusan —
jangan ubah diam-diam.*
