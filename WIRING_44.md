# Wiring 44 Repo LAYAK MASUK — Fase 15 Bagian C (Pekerja 3)

- **Tanggal:** 12 Des 2026
- **Head clone:** `6d9b6fb7` (terverifikasi `git log` + `git status` bersih
  sebelum kerja; angka head dari output clone sebelumnya dikonfirmasi
  dengan cara aman — hanya perintah git read-only lokal, tanpa eksekusi
  kode repo yang dikloning).
- **Izin user:** 12 Des ~17:19 "boleh, GAS!" — bekerja di dalam clone
  `~/workspace/ades-phase15c/work-w3` (membuka, mengedit, menjalankan,
  mengetes). Tidak ada push ke GitHub — hanya wiring lokal + patch.
- **Status:** 44 repo LAYAK MASUK dari tabel ekstraksi master Fase 15 §C.
  Yang ANTRE (16) dan DITOLAK (13) **TIDAK** di-wire.
- **Pengecualian tertulis user (12 Des ~16:45):** contoh fiktif ber-label
  "Contoh — ilustrasi, bukan klien nyata" DIIZINKAN; bukti karangan tanpa
  label tetap FAIL (ditegakkan T09/F06 di W2, bukan di sini).

## Prinsip pemisahan kerja (jangan duplikasi)

| Kelompok | Status di sini |
|---|---|
| **D3–D6** (taste-skill, hallmark, unslop, web-design-guidelines, emilkowalski-skills) | Sudah di-wire Pekerja 2 — patch `../patches/w2-d3-d6.patch` (5.387 baris, `qa-taste-pregate`, `qa-hallmark`, `qa-unslop`, `qa-wdg`, `qa-motion`, `qa-review`, `data/motion-policy.json`). **Tidak diulang.** Impeccable (metodologi D3) sudah jadi `docs/qa/review-procedure.md` di W2. |
| **D1/D2** (taste-skill, ui-ux-pro-max-skill, frontend-design) | Pekerja 1. **Tidak diulang.** Catatan: saat laporan ini ditulis, clone `work-w1` masih identik dengan head bersih (`git status` kosong, tanpa file baru) — patch W1 belum ada di workspace; parent perlu memeriksa status W1 sebelum menggabungkan. |
| **36 repo sisanya** | Di-wire di patch ini (skrip/cek/data/dokumen di bawah). |

Untuk 8 repo desain di atas, baris tabel tetap dicantumkan dengan artefak
W1/W2 sebagai buktinya — "di-wiring" di sini berarti **dikonfirmasi
sudah di-wire oleh pekerja yang berwenang**, bukan di-wire ulang.

## Cara memanggil

```sh
node scripts/qa-w3.mjs <site-dir>            # agregasi 4 tahap W3 → qa/w3.json
node scripts/qa-copy-seo.mjs <site-dir>      # → qa/copy-seo.json
node scripts/qa-components.mjs <site-dir>    # → qa/components.json
node scripts/qa-security.mjs <site-dir>      # → qa/security.json
node scripts/qa-runtime.mjs <site-dir>       # → qa/runtime.json
node scripts/code-review-gate.mjs [--ref R] [--staged]  # gate pra-merge → qa/code-review.json
node scripts/run-lighthouse.mjs <url>        # → qa/lighthouse.json (exit 2 = NOT_VERIFIED bila binary tak ada)
```

Skrip QA W3 statik saja (tanpa Playwright). Cek yang butuh render dicatat
`manual`/`na` beralasan — tidak pernah diklaim lolos diam-diam. Cek bentuk
(urutan section, struktur hero) adalah **WARNING**, bukan FAIL (Fase 14).

## Tabel wiring 44 repo

Legenda: **M** = dieksekusi mesin (skrip/cek/data machine-readable),
**P** = prosedural (dokumen prosedur yang jelas). Tiap repo punya artefak
nyata; "sudah masuk" = sudah dieksekusi di repo sebelum Fase 15C dan
di sini dikonfirmasi + diikat cek/dokumen.

### Desain (8) — D1–D6, dikonfirmasi dari W1/W2 (tidak diulang)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak (bukti) |
|---|---|---|---|---|
| taste-skill | Arah (deal) + QA loop (gate beronde) | Deal palet/hero/momen + 44 cek bernama + gate 3 ronde + waiver maks 5 | M (W2) | `scripts/qa-taste-pregate.mjs` (T01–T14) — patch W2 |
| impeccable | Review (metodologi) | Dual-agent anti-anchoring, 5 persona + red flag, cognitive-load 8 item, "The brief wins"; skor Nielsen /40 **TIDAK** diadopsi | P (W2) | `docs/qa/review-procedure.md` — patch W2 |
| hallmark | Review rasa (gate) + arah (tema/macrostructure) | 88 gate tier Floor/Reflex/Finish/Ledger; Floor = hard gate; fingerprint 6 sumbu | M (W2) | `scripts/qa-hallmark.mjs` (F01–F16 + Reflex) — patch W2 |
| ui-ux-pro-max-skill | Pola/token + arah (sistem) | 141 aturan UX berkode; generator design system (kontras + DTCG/CSS); BM25 | M (W1) | Patch W1 (belum ada di workspace saat laporan ini ditulis — lihat § Prinsip) |
| frontend-design | Arah (anti-default) | Daftar veto 5 klaster default AI + proses dua-pass + "spend boldness in one place" | P (W1) | Patch W1 (belum ada di workspace — lihat § Prinsip) |
| web-design-guidelines | QA kepatuhan render | 104 aturan, 16 kategori, format output `file:line` | M (W2) | `scripts/qa-wdg.mjs` — patch W2 |
| unslop | Anti-slop | 9 pass bernilai eksak; tes template; snapshot tooling | M (W2) | `scripts/qa-unslop.mjs` (U1–U9) — patch W2 |
| emilkowalski-skills | Gerak (otoritas aturan) | Gate frekuensi, easing, anggaran durasi ≤300ms, transform/opacity, koreografi | M (W2) | `scripts/qa-motion.mjs` (M01–M15) + `data/motion-policy.json` — patch W2 |

### E1 — SEO + copy (2)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak |
|---|---|---|---|---|
| copywriting | Step 3 (protokol copy) + Step 6 QA + Step 1 (aturan klaim) | AI-tells blacklist, CTA generik terlarang, eyebrow maks 2, klaim absolut harus didukung, ration-the-punch; prosedural: diagnose A/B/C, decompose-and-lock, three-question gate, formula headline/CTA | M+P | `scripts/qa-copy-seo.mjs` (CP01–CP07), `data/patterns/copywriting-headline-formulas.json`, `docs/qa/copy-seo-procedure.md` |
| seo-audit | Step 6 QA | Ambang on-page (title 50–60, meta 150–160, tepat 1 H1, keyword 100 kata pertama, alt semua gambar, anchor utuh, hierarki heading); peringatan schema-harus-dari-DOM-render | M | `scripts/qa-copy-seo.mjs` (SE01–SE10), `data/patterns/seo-audit-thresholds.json` |

### E2 — QA + review + testing (6)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak |
|---|---|---|---|---|
| axe-core | Step 6 QA (lantai a11y) | **Sudah masuk, dipertahankan + dikonfirmasi:** a11y FLOOR bukan verdict; inject `qa-site.mjs:2153`; MPL-2.0 QA-only, jangan bundle ke halaman tamu | M (sudah ada) | `scripts/qa-site.mjs` (sudah ada, diverifikasi grep) — tanpa file baru |
| lighthouse | Step 6 QA (performa/SEO) | **Eksekusi nyata (gap ditutup):** run `lighthouse --only-categories=performance,accessibility,best-practices,seo` + ambang LCP ≤2,5 dtk / CLS ≤0,1 / INP ≤200 ms. Bila binary tidak terpasang → exit 2 NOT_VERIFIED (tidak memalsukan hasil); npx TIDAK dipakai otomatis | M | `scripts/run-lighthouse.mjs` |
| playwright | Step 6 review browser (driver tunggal) | **Sudah masuk, juara bertahan + dikonfirmasi:** `chromium.launch()` per viewport, console-error gate, screenshot; driver menguji render, tidak mengubahnya | M (sudah ada) | `scripts/qa-site.mjs`, `qa-commercial.mjs` (sudah ada) — tanpa file baru |
| webapp-testing | Step 6 (prosedur baku) | Reconnaissance-then-action; wajib `networkidle` sebelum inspect DOM; jalur cepat HTML statis; helper black box; `browser.close()`; console-log capture | P | `docs/pipeline/wiring-44-procedures.md` § Step 6 |
| grill-me | Step 1 Brief (wawancara pra-brief, BUKAN QA) | Ronde = frontier; "I don't know" jawaban sah; deteksi ungrillable → prototipe sekali pakai; mode gagal pasif; diskrepansi "maks 3 ronde" vs dokumen dicatat | P | `docs/pipeline/wiring-44-procedures.md` § Step 1 |
| code-review-and-quality | Gate pra-merge Step 5→6 (baru) | Ukuran change 100/300/1000 (CR01); secret grep di diff — hanya nama pola, bukan nilai (CR02); test pendamping wajib per skrip (CR03, TDD Iron Law); disiplin dependensi + lockfile (CR04); OWASP spot-check (CR05); ref HEAD tercatat (CR06). Label severitas + review 5 sumbu prosedural | M+P | `scripts/code-review-gate.mjs` (CR01–CR06), `docs/qa/code-review-gate.md` |

### E3 — Keamanan + metodologi + proses (7)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak |
|---|---|---|---|---|
| cloudflare-security-audit-skill | Step 6 QA keamanan | Kontrak temuan (6 syarat) + verdict tiga-keadaan + diff-review mode + second check + dependency check OSV (butuh persetujuan) — diformalkan ke format laporan `qa/security.json` | M+P | `scripts/qa-security.mjs` (SC06/SC07 manual + format laporan), `data/patterns/security-finding-contract.json`, `docs/qa/security-procedure.md` |
| security-and-hardening | Step 5 Build (panduan tulis aman) | Subset situs statis: output encoding (SC04: larangan innerHTML/document.write/eval), header keamanan deploy (SC05), audit dependensi (SC01). STRIDE penuh DITOLAK sebagai cek wajib halaman statis | M+P | `scripts/qa-security.mjs` (SC02/SC04/SC05), `docs/qa/security-procedure.md` §7 |
| trailofbits-skills | Step 6 QA keamanan selektif (supply-chain) | Inventaris dependensi CDN/npm yang dimuat halaman + versi ter-pin (SC01). **CC BY-SA 4.0: atribusi wajib, jangan salin verbatim** — atribusi tercatat di `docs/qa/security-procedure.md` §8 | M+P | `scripts/qa-security.mjs` (SC01), `docs/qa/security-procedure.md` §8 |
| superpowers | Step 5 metodologi build (+ gate Step 6/7) | TDD Iron Law (cek baru harus gagal dulu — ditegakkan CR03); verification-before-completion (klaim tanpa bukti segar = pelanggaran proses); writing-plans; systematic-debugging (larangan fix tanpa root cause) | P | `docs/pipeline/wiring-44-procedures.md` § Step 5 |
| ponytail | Step 5 disiplin minimal-code | Ladder 7 rung sebelum kode/komponen/pola baru, berhenti di rung pertama yang memikul beban; rung dicatat di project notes. Klaim benchmark "-53% code" TIDAK dipakai (klaim vendor belum terverifikasi) | P | `docs/pipeline/wiring-44-procedures.md` § Step 5 |
| skill-creator | Supporting — meta pengembangan ADES | Progressive disclosure 3 level (<500 baris SKILL.md); eval loop with-skill vs baseline + asersi objektif + analyst pass; description optimization (20 query trigger); jangan overfit contoh uji | P | `docs/pipeline/wiring-44-procedures.md` § Supporting |
| find-skills | Supporting — operator support | Prosedur intake registry: cek leaderboard `skills.sh` → `npx skills find/add` → verifikasi kualitas sebelum merekomendasikan | P | `docs/pipeline/wiring-44-procedures.md` § Supporting |

### E4 — Motion + runtime + 3D + efek (5)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak |
|---|---|---|---|---|
| gsap | Step 5 vendor runtime + Step 4 slot `motion` | Easing kanonis (load-in 0.55s power3.out; reveal y:24, 0.6s power2.out, start 'top 88%', once); weighted ease power2.inOut(0.8); gsap.matchMedia(). **Lisensi GreenSock Standard: gratis dipakai, JANGAN dijual sebagai produk sendiri** | M | `scripts/qa-runtime.mjs` (RT01), `data/patterns/gsap-motion-tokens.json` (vendor sudah ada: `vendor/gsap.min.js`) |
| scrolltrigger | Step 5 vendor pin/scrub + Step 6 pin gate | Pin + scrub harus berpasangan (RT02 FAIL bila pin tanpa scrub); nilai pin kanonis (RT02b warn) | M | `scripts/qa-runtime.mjs` (RT02/RT02b), `data/patterns/gsap-motion-tokens.json` |
| lenis | Step 5 vendor smooth-scroll + Step 4 kontrak | Default kanonis duration 1.2s, lerp 0.1, easing eksponensial; syncTouch tetap false (RT03 FAIL bila true) | M | `scripts/qa-runtime.mjs` (RT03), `data/patterns/gsap-motion-tokens.json` |
| threejs | Step 5 vendor ESM + Step 6 cek `__ades3d` | Satu slot WebGL per build; rotasi signature ≤0,4 rad/detik (RT04); TorusKnot hardcode FAIL (Fase 14); probe → lazy-init → pause offscreen → fallback `<img>` | M | `scripts/qa-runtime.mjs` (RT04), `data/patterns/threejs-webgl-contract.json` |
| magic-ui | Step 5 pola CSS murni + Step 6 cek marquee | Marquee hanya CSS (RT05 FAIL bila digerakkan JS); border-beam/dot-pattern TIDAK terbukti — jangan diklaim; marquee tetap di pattern library, dihapus dari scaffold default v9 | M | `scripts/qa-runtime.mjs` (RT05), `data/patterns/magic-ui-marquee-css.json` |

### E5 — Komponen + ikon + font + riset + media/dokumen (11)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak |
|---|---|---|---|---|
| shadcn-ui | Step 5 Build (pola komponen) | Sistem varian cva + token semantik (tanpa hex mentah, CM08 warn) + data-slot + focus-visible ring 3px + disabled terlihat (CM02) + aturan varian CTA (utama `default`, sekunder `outline`/`secondary`, bahaya `destructive`) | M | `scripts/qa-components.mjs` (CM01/CM02/CM08), `data/patterns/shadcn-component-variants.json` |
| radix-primitives | Step 5 Build (lapisan a11y di bawah shadcn) | data-state open/closed; FAQ = Accordion; Radio Group = option-grid native; trigger wajib aria-expanded/data-state (CM07) | M | `scripts/qa-components.mjs` (CM07), `data/patterns/radix-accordion-a11y.json` |
| daisyui | Step 5 Build (token alternatif) | Token konkret (radius tombol 10px, badge pill, tombol 3rem); SATU sistem komponen per proyek — campur shadcn+daisyUI = FAIL (CM01) | M | `scripts/qa-components.mjs` (CM01), `data/patterns/daisyui-token-set.json` |
| lucide | Step 5 Build (satu-satunya set ikon) | SVG 24×24, stroke currentColor width 2 (CM04); tanpa emoji (CM03); 16px di Button / 12px di Badge | M | `scripts/qa-components.mjs` (CM03/CM04), `data/patterns/lucide-icon-conventions.json` (sudah ter-emit: `LUCIDE_ICONS` + `iconSvg()` di `compile.mjs`) |
| tabler-icons | Step 5 Build (set ikon alternatif) | Cadangan Lucide (6.500+ ikon, MIT); satu set ikon per proyek — campur Lucide+Tabler = FAIL (CM05) | M | `scripts/qa-components.mjs` (CM05) |
| google-fonts | Step 5 Build (vendor runtime font) | Maks 2 keluarga per situs (CM06 FAIL bila >2); tiap keluarga wajib OFL-1.1; utamakan variable font (CM06b warn) | M | `scripts/qa-components.mjs` (CM06/CM06b), `data/patterns/google-fonts-variable.json` |
| storybook | Step 7 Handover (pola dokumentasi) | Katalog komponen per nama + fungsi + STATE (Button 5 state, Meter 80/100%); pattern-only, jangan jadi dependensi runtime | P | `docs/pipeline/wiring-44-procedures.md` § Step 7 |
| firecrawl | Step 2 Look (pola riset) | Referensi dibaca sebagai markdown bersih sebelum arah dipilih; AGPL-3.0 → metode/API saja, jangan salin kode core | P | `docs/pipeline/wiring-44-procedures.md` § Step 2 |
| penpot | Step 3 (pola proses handoff) | Token warna/spacing/layout disepakati dulu sebelum build (gerbang Step 3→5) | P | `docs/pipeline/wiring-44-procedures.md` § Step 3 |
| screenshot-to-code | Step 2 (pola bedah referensi) | Bedah screenshot → struktur layout/hierarki/komponen sebelum coding; jangan salin identitas referensi (aturan QA anti-plagiarisme identitas) | P | `docs/pipeline/wiring-44-procedures.md` § Step 2 |
| pdf | Supporting — intake brief | Baca brief klien PDF → teks/tabel untuk Step 2 (ekstrak teks/tabel, OCR) | P | `docs/pipeline/wiring-44-procedures.md` § Step 1 |

### E6 — Pola UI + utilitas web + CSS (5)

| Repo | Tahap | Apa yang di-wire | M/P | Artefak |
|---|---|---|---|---|
| hyperui | Step 3/4 (inventaris & urutan section) + Step 5 (pola → CSS vanilla) | Urutan kanonis SaaS (RT06 warn); pola pricing (comparison table + billing FAQ + trial CTA), testimoni wajib nama (+peran), logo-cloud fallback teks-nama-klien, contact-form | M | `scripts/qa-runtime.mjs` (RT06), `data/patterns/hyperui-pricing-page.json` (pola `saas-section-order` sudah ada) |
| open-props | Step 4 Visual Contract + Step 5 (default token compiler) | H1 = fluid-3 clamp(2rem,9vw,3.5rem), H2 = fluid-2 (RT07 warn); size fluid 10 langkah; ease-out-3/4; shadow 1–6 | M | `scripts/qa-runtime.mjs` (RT07), `data/patterns/open-props-size-easing-shadow.json` (pola `open-props-fluid-type` sudah ada) |
| photoswipe | Step 5 vendor runtime + Step 6 cek interaksi galeri | Lightbox ESM impor dinamis (RT08); swipe/zoom/keyboard/aria jadi cek QA | M | `scripts/qa-runtime.mjs` (RT08) (vendor sudah ada; pola `photoswipe-lightbox-gallery` sudah ada) |
| flowbite | Step 5 Build (pattern library) | Hero jumbotron = eyebrow + H1 + sub + 2 CTA + visual bukti (RT09 warn); 7 device mockup untuk proof-screenshots; hanya bagian gratis/MIT — Blocks Pro (EULA) TIDAK dipakai | M | `scripts/qa-runtime.mjs` (RT09), `data/patterns/flowbite-jumbotron-hero.json` |
| web-vitals | Step 6 Render and verify (alat QA-time, bukan runtime halaman) | **Sudah masuk + dikonfirmasi:** `scripts/measure-web-vitals.mjs` (Playwright + `web-vitals.iife.js` 5.3.0); angka LCP/CLS/INP dicatat di laporan; cek RT10 memverifikasi laporan terakhir tercatat (manual bila belum ada). TIDAK di-emit ke halaman | M (sudah ada) | `scripts/measure-web-vitals.mjs` (sudah ada) + RT10 di `scripts/qa-runtime.mjs` |

## File yang berubah / dibuat (patch ini)

| File | Isi |
|---|---|
| `scripts/qa-w3-shared.mjs` | Modul bersama: `loadSite` (HTML + CSS/JS inline & tertaut; **kode vendor dikecualikan dari JS**; `markup` tanpa `<style>`/`<script>` agar regex tag tidak tertipu komentar CSS), `check`/`countByStatus`/`writeReport` |
| `scripts/qa-copy-seo.mjs` | CP01–CP07 + SE01–SE10 → `qa/copy-seo.json` |
| `scripts/qa-components.mjs` | CM01–CM08 → `qa/components.json` |
| `scripts/qa-security.mjs` | SC01–SC07 → `qa/security.json` (format laporan mengikuti kontrak temuan cloudflare) |
| `scripts/qa-runtime.mjs` | RT01–RT10 → `qa/runtime.json` |
| `scripts/qa-w3.mjs` | Runner agregasi 4 tahap → `qa/w3.json` |
| `scripts/code-review-gate.mjs` | Gate pra-merge CR01–CR06 → `qa/code-review.json` |
| `scripts/run-lighthouse.mjs` | Eksekusi Lighthouse nyata → `qa/lighthouse.json` (exit 2 = NOT_VERIFIED) |
| `data/patterns/*.json` (14 baru) | flowbite-jumbotron-hero, hyperui-pricing-page, shadcn-component-variants, radix-accordion-a11y, daisyui-token-set, lucide-icon-conventions, google-fonts-variable, gsap-motion-tokens, threejs-webgl-contract, magic-ui-marquee-css, open-props-size-easing-shadow, copywriting-headline-formulas, seo-audit-thresholds, security-finding-contract |
| `docs/qa/copy-seo-procedure.md` | Protokol copy Step 3 + prosedur audit SEO |
| `docs/qa/security-procedure.md` | Kontrak temuan + verdict + diff-review + atribusi Trail of Bits (CC BY-SA 4.0) |
| `docs/qa/code-review-gate.md` | Prosedur review 5 sumbu + label severitas + uji mutasi + OWASP |
| `docs/pipeline/wiring-44-procedures.md` | Prosedur grill-me, webapp-testing, superpowers/ponytail, skill-creator, find-skills, pdf, penpot, firecrawl/screenshot-to-code, storybook, konfirmasi axe/playwright/web-vitals |
| `test/qa-copy-seo.test.mjs`, `test/qa-components.test.mjs`, `test/qa-w3.test.mjs`, `test/qa-w3-gates.test.mjs`, `test/qa-w3-shared.test.mjs`, `test/w3-fixtures.mjs` | 13 test (fixture clean/sloppy) |
| `package.json` | Script `qa:copy-seo`, `qa:components`, `qa:security`, `qa:runtime`, `qa:w3`, `code-review`, `lighthouse` |
| `CHANGELOG.md` | Entri Fase 15C (Pekerja 3) di atas |
| `WIRING_44.md` (file ini) | Laporan wiring |

Tidak disentuh: `src/compiler/compile.mjs`, `examples/` (uji render memakai
salinan di `/tmp/w3-v9` dan `/tmp/w3-roda`), `data/patterns/` yang sudah
ada (kecuali 14 file baru).

## Hasil uji lokal

### Test baru: 13/13 hijau

`node --test test/qa-copy-seo.test.mjs test/qa-components.test.mjs
test/qa-w3.test.mjs test/qa-w3-gates.test.mjs test/qa-w3-shared.test.mjs`
— 13/13 lolos (clean fixture lolos semua hard gate; sloppy fixture gagal
di cek yang ditargetkan; code-review-gate menulis `qa/code-review.json`
dengan HEAD yang benar; run-lighthouse exit 2 NOT_VERIFIED tanpa binary).

### Full suite: 273 lolos / 33 gagal — IDENTIK dengan baseline

- Baseline sebelum kerja (head `6d9b6fb7` bersih): **260 lolos, 33 gagal**
  (gagal pre-existing, kebanyakan efek penghapusan gate Fase 14 / QA_MAP).
- Setelah kerja: **273 lolos (+13 test baru), 33 gagal — set gagalnya
  SAMA PERSIS dengan baseline** (diff daftar gagal kosong). **Nol regresi.**
- `node --check` semua file JS baru/ubah: lolos.

### Uji wiring terhadap v9 (salinan `/tmp/w3-v9` = `examples/ades-landing-page`)

| Tahap | Hasil |
|---|---|
| qa-copy-seo | FAIL — CP01 (em dash di CTA "Roda Pagi — live, bisa di-scroll"), SE01 (title 42 karakter, ambang 50–60), SE02 (meta 235 karakter, ambang 150–160) |
| qa-components | FAIL — CM02 (`:disabled` HILANG; `:focus-visible` ada) |
| qa-security | PASS — 4 pass, 1 warn (SC05 header deploy), 2 manual |
| qa-runtime | PASS — 3 warn (RT07 H1 `clamp(2.5rem,8vw,5rem)` bukan fluid-3 kanonis; RT08 galeri tanpa PhotoSwipe; RT09 hero tanpa eyebrow) |
| **qa-w3** | **FAIL — 2/4 tahap lolos** |

### Uji terhadap `examples/roda-pagi` (salinan `/tmp/w3-roda` — contoh toko sepeda, BUKAN Pilot 1 v9)

qa-copy-seo FAIL (CP03 eyebrow 6×; SE01 title 35; SE02 meta 148);
qa-components FAIL (CM02 `:disabled` hilang); qa-security FAIL (SC04
`innerHTML` di JS halaman — `errorList.innerHTML = ""` baris 936);
qa-runtime PASS (warn RT07/RT08). **qa-w3 FAIL — 1/4 tahap lolos.**

### run-lighthouse

Binary `lighthouse` tidak terpasang di mesin ini → exit 2 NOT_VERIFIED
dengan instruksi instalasi + arahan ke `measure-web-vitals.mjs`.
Tidak ada hasil Lighthouse yang dipalsukan.

### code-review-gate atas patch ini sendiri (jujur)

`node scripts/code-review-gate.mjs` atas diff kerja ini: **FAIL —
CR01: 2.255 baris berubah (36 file) > ambang ~1000**; CR04 lolos
(package.json berubah tapi dependensi tidak — lockfile tidak dibutuhkan);
CR06 warn (working tree kotor — review atas tree kotor). Gate meminta
patch dipecah; patch tetap satu karena tugasnya satu paket wiring.
Dicatat di CHANGELOG, bukan disembunyikan.

## Bug yang diperbaiki saat implementasi (agar tidak terulang)

1. **`loadSite` membaca kode vendor sebagai kode ADES** — `gsap.min.js`
   mengandung ease `expo`/`power4` sehingga RT01 false positive.
   Perbaikan: skrip di bawah `vendor/` dikecualikan dari JS yang dipindai.
2. **Regex tag tertipu isi `<style>`** — komentar CSS mengandung
   `"<a inside a CLOSED"` sehingga CP01/CP02 membaca blok CSS sebagai
   CTA raksasa (false positive em dash). Perbaikan: `markup` = HTML
   tanpa `<style>`/`<script>` untuk semua pemindaian tag.
3. **Regex `<a` menangkap `<aside>`** — `aria-label="Ringkasan booking"`
   terbaca sebagai CTA (false positive CP01 di roda-pagi). Perbaikan:
   `\b` setelah nama tag (`<(a|button)\b`).
4. **Panah `→` dikira emoji** — rentang `\u2190–\u21FF` di EMOJI_RE
   mem-FAIL-kan CM03 atas v9 (21× `→` tipografis). Perbaikan: panah
   dikeluarkan dari pola emoji; hanya pictograph + misc symbols.
5. **Google Fonts API dikira dependensi tak ter-pin** — URL
   `css2?family=…` tidak punya versi berdasarkan desain. Perbaikan:
   SC01 mengecualikan `fonts.googleapis.com`/`gstatic.com` (di-pin lewat
   nama+sumbu di kontrak), dengan catatan eksplisit.
6. **Footer teknis dipindai sebagai copy jualan** — catatan build
   "Tanpa pin, tanpa scrub…" memicu CP01 (daftar negasi). Perbaikan:
   CP01/CP04 memakai teks tanpa footer (pelajaran yang sama dicatat W2
   untuk T13).
7. **`expo` (scrub smoothing kanonis) ditolak RT01** — regex hanya
   mengizinkan `expo.out`. Perbaikan: `expo` telanjang diizinkan.
8. **CR01/CR03 buta terhadap file untracked** — `git diff` tidak memuat
   file baru, sehingga gate lolos diam-diam atas patch besar.
   Perbaikan: hitung baris file untracked + cakupan test via korpus test
   (test agregat seperti `qa-w3.test.mjs` diakui, bukan hanya 1:1).
9. **CR04 over-strict** — `package.json` berubah (hanya scripts) tanpa
   lockfile di-FAIL-kan. Perbaikan: FAIL hanya bila
   dependencies/devDependencies berubah.

## Tumpang tindih dengan patch W2/W1 (untuk penggabungan)

- **`package.json` + `CHANGELOG.md`**: disentuh W2 juga (patch
  `w2-d3-d6.patch` menambah script `qa:taste`, `qa:hallmark`,
  `qa:unslop`, `qa:wdg`, `qa:motion`, `qa:review` + entri CHANGELOG
  Fase 15C D3–D6) dan kemungkinan W1. Saat menggabungkan: gabungkan
  blok `scripts` (kedua set script dipertahankan) dan satukan entri
  CHANGELOG (D3–D6 di atas / W3 di bawah, atau sebaliknya — jangan
  timpa salah satu).
- **Tidak ada tumpang tindih file lain**: W2 menyentuh
  `scripts/qa-{review-shared,taste-pregate,hallmark,unslop,wdg,motion,review}.mjs`,
  `data/motion-policy.json`, `docs/qa/{motion-policy,review-procedure}.md`,
  `test/qa-{taste-pregate,hallmark,unslop,wdg,motion}.test.mjs`,
  `test/fixtures/d3d6/*`. Patch ini menyentuh file yang semuanya berbeda
  nama. Tidak ada konflik isi yang diharapkan di luar dua file di atas.
- **W1**: patch belum ada di workspace saat laporan ini ditulis
  (`work-w1` identik head bersih) — parent perlu memeriksa status W1;
  bila W1 juga menyentuh `package.json`/`CHANGELOG.md`, rekonsiliasi
  tiga arah diperlukan.

## Item terbuka / hutang

1. **D1/D2 (taste deal, ui-ux-pro-max 141 aturan, frontend-design veto)**
   belum terverifikasi di workspace ini — patch W1 belum ada. Bila W1
   tidak jadi, wiring D1/D2 perlu dikerjakan terpisah (bukan bagian
   patch ini).
2. **Lighthouse belum pernah jalan** — binary tidak terpasang; run nyata
   pertama (`npm install -g lighthouse` lalu `npm run lighthouse --
   <url>`) masih hutang. Ambang performa sementara hanya diukur
   web-vitals (sudah ada).
3. **Temuan v9/roda-pagi di atas bukan diperbaiki di patch ini** —
   wiring hanya menambahkan pemeriksa; perbaikan konten (title, meta,
   `:disabled`, em dash CTA, `innerHTML`) adalah pekerjaan build
   berikutnya (v10), bukan wiring.
4. **CR01 FAIL atas patch ini sendiri** (2.255 baris) — bila parent
   menginginkan pemecahan, patch bisa dipecah per batch (E1+E2 / E3 /
   E4+E5+E6) tanpa mengubah isi.
5. **ai-seo tetap ANTRE** (cadangan seo-audit, cek `qa.geo-*` hanya
   setelah `qa.seo-*`); **motion/scroll-craft tetap ANTRE** (cadangan
   pola); **upgrade lenis 1.1.18 → 1.3.30 ANTRE** (butuh vendor ulang +
   ukur ulang). Tidak ada yang dinaikkan diam-diam.
6. **SE09/CP06/SC06/SC07/RT10 manual** — butuh run Playwright / stranger
   test / persetujuan OSV / ukur web-vitals per build nyata; skrip
   mencatatnya sebagai manual, bukan lolos.
