# DRAF — Glossary ADES-Muse (BUKAN KANON)

> **⚠️ DRAF — BUKAN KANON. File ini bahan koreksi owner, bukan keputusan.**
> Tidak ada definisi di file ini yang boleh dikutip sebagai aturan ADES sampai owner
> menyetujui tiap entri. Entri yang berlabel **AMBIGU — BUTUH KATA OWNER** secara
> sengaja dibiarkan terbuka: draf ini mendokumentasikan tabrakan pemakaian yang
> terbukti di repo, bukan menyelesaikannya dengan mengarang.
>
> **Dasar:** main `a9667663` (PR #21 schema-v26 merged 2026-12-03T10:39:40Z).
> Semua kutipan `file:baris` dibaca langsung dari main `a9667663` lewat GitHub
> connector pada 2026-12-03; nomor baris berlaku untuk SHA itu. Bila file berubah,
> nomor baris harus dicek ulang. Kutipan playbook + file yang disentuh PR #21
> di-rebase dari base `29b1a4a6` dan diverifikasi ulang lawan main baru; file lain
> byte-identik antara kedua SHA.
>
> **Metode:** definisi HANYA dari cara istilah itu dipakai di repo. Bila satu istilah
> dipakai dengan 2+ arti berbeda, semua arti yang terbukti ditulis + diberi label
> mana yang bertabrakan. Tidak ada definisi yang dikarang dari luar repo.
>
> **Status per entri:** `TERDEFINISI` = pemakaian di repo cukup konsisten untuk
> dirumuskan, dengan kutipan; `AMBIGU` = terbukti dipakai dengan arti berbeda
> yang bertabrakan, dan butuh kata owner sebelum dipakai sebagai aturan.
>
> **Catatan kemurnian (purity):** file ini ditulis sebagai file murni — tidak ada
> sebutan proyek/demo/nama orang di badan file. Nama-nama yang muncul hanyalah
> identifier pustaka pihak ketiga yang menjadi subjek entri (mis. `heydamir/unslop`,
> `cursor/plugins`, Ponytail) dan path file repo; nama pemegang lisensi, nama
> proyek bukti, dan nama owner TIDAK ditulis di sini — semuanya ada di sumber
> yang dikutip. Satu pengecualian sadar: § "pure" mengutip klaim playbook yang
> menyebut "one demo" — itu kata dari sumber, bukan penamaan demo tertentu.

## Cara membaca entri

Setiap entri berisi: **Arti yang terbukti** (satu per pemakaian, masing-masing
dengan kutipan), **Tabrakan**, **Status**, dan bila perlu **Pertanyaan untuk owner**.
Kutipan ditulis sebagai `path:baris` (repo-relative, main `a9667663`).

---

## 1. Unslop

### Arti yang terbukti

**A — Metode desain (redline 9-pass).** `heydamir/unslop`, slot "Anti-slop redline
method" di `data/repo-library.json:245-252` (status Core, lisensi CC BY 4.0):
"Audit first, direction in 5 lines, then 9 passes in order (spacing, color, icons,
copy, type, layout, details, visuals, motion)". Dijalankan pada render, bukan pada
teks mentah — `docs/hero-patterns.md:386-421` (§5 "The unslop redline"): audit →
direction lima baris → sembilan pass berurutan → checklist + template check, dengan
adaptasi ADES yang mengikat (tanpa paid image generation, tanpa Higgsfield; visuals
pass memakai foto berlisensi atau preview berbasis kode). Playbook menyebutnya
"the unslop 9-pass redline during build"
(`docs/ades-playbook.md:20`, `:142`).

**B — Sumber aturan penulisan (writing-rules source).** "Unslop (Cursor)",
`cursor/plugins`, 33 aturan bernomor, status Supporting, slot "Direction + Verify —
numbered writing rules" (`docs/ades-playbook.md:182`, baris 5 tabel §8).
Dipakai sebagai SATU-SATUNYA sumber aturan penulisan per proyek, tidak bersama
sumber lain (`docs/ades-playbook.md:211`: "Pick Cursor unslop (33
stably-numbered rules, so QA findings can cite rule numbers) OR Humanizer/blader
(26 patterns …), never both"), dan dicatat sebagai sumber yang dipakai pada proof
run (`docs/ades-playbook.md:328`: "applied as the one writing-rules source").

**C — Nama generik pustaka.** Kata "unslop" lowercase dipakai begitu saja untuk
entri pustaka (`docs/ades-playbook.md:80`: "unslop and Ponytail verified
2026-12-03"; `:341`: "stars verified 2026-12-02 (unslop and Ponytail 2026-12-03)").

### Tabrakan

A dan B adalah dua artefak berbeda (repo desain vs plugin Cursor) dengan fungsi
berbeda (redline visual vs aturan penulisan) — tetapi keduanya disebut "unslop"
tanpa kualifikasi di banyak tempat. Pemisahnya eksplisit hanya di satu kalimat:
"`heydamir/unslop` stays the design method, not the writing rules"
(`docs/ades-playbook.md:211`). Kebingungan ketiga: Anti-Slop
(`cc-polymath`, `detect_slop.py`, skor 0–100) adalah alat KE-TIGA yang berbeda
lagi (`docs/ades-playbook.md:211`, `:327`) — namanya mirip, fungsinya
deteksi otomatis, bukan redline dan bukan aturan penulisan.

### Status

**TERDEFINISI — dengan kualifikasi wajib.** Arti A dan B masing-masing terbukti
kuat; yang belum diputuskan adalah penamaan: kata telanjang "unslop" tidak boleh
dipakai tanpa kualifikasi.

### Pertanyaan untuk owner

1. Setuju bahwa setiap pemakaian wajib ditulis lengkap — "unslop (metode desain,
   `heydamir/unslop`)" atau "Unslop (Cursor, aturan penulisan)" — dan kata
   telanjang "unslop" dilarang di dokumen baru?

---

## 2. gate / check / rule

Tiga kata ini dipakai bergantian untuk hal yang berbeda. Draf ini memisahkan
pemakaiannya yang terbukti; pemisahan ini BELUM diputuskan owner.

### Arti yang terbukti

**gate — (a) pengukuran lolos/gagal pada render.** "All gates below are **render
gates** (run on the render, like §5.2), not code checks"
(`docs/ades-playbook.md:285`, §8.6). Contoh: commercial gates
(`ADES.md:123`: hero evidence, hero element count, word cap, CTA, hero visual —
"gagal = tidak lanjut ke form QA"); v2.3/v2.4/v2.5 gates (`ADES.md:125-136`);
hero gate (`docs/hero-patterns.md:206-217`, §3: "Fail one item = the hero has not
passed; the QA run fails, it is not a note"); HERO FORCE gate
(`docs/hero-patterns.md:219-222`: lima yes/no, "Pass = F1 mandatory YES + total
≥ 4/5").

**gate — (b) approval gate (keputusan manusia, bukan pengukuran).** "The operator
approves the contract. This is the direction approval, and it is the single
pre-build gate" (`ADES.md:102`). Juga §1.3 playbook: "Brief approval, contract
approval, and release approval (scored 7+) are required on every project"
(`docs/ades-playbook.md:55-57`). Ini bukan render gate — tidak ada
yang diukur dari render.

**check — (a) satu butir bernomor di dalam script QA.** `qa-commercial.mjs`
memiliki checks (17)–(19) untuk v2.5 (`ADES.md:135`); `qa-site.mjs` memiliki
(a)–(c) untuk v2.5 (`ADES.md:136`); validator menjalankan "versioned checks"
(`gpt/ADES-MUSE-GPT.md:39`). Satu check yang gagal dicatat di "check detail"
(`ADES.md:139`).

**check — (b) satu butir yes/no di HERO FORCE.** "The HERO FORCE gate — five
yes/no checks" (`docs/hero-patterns.md:219`); tabelnya berkolom "Check"
(`docs/hero-patterns.md:226-233`, F1–F5). Jadi "check" adalah butir di dalam
sebuah gate DI SINI — tetapi di tempat lain "check" adalah butir di dalam
script QA, dan "gate" sendiri kadang adalah kumpulan checks, kadang satu
pemeriksaan.

**rule — resep tertulis, belum tentu diukur mesin.** "Hard rule: content must be
visible by default" (`docs/ades-playbook.md:130`); "Licence rule
(binding)" (`docs/ades-playbook.md:93-100`); "Hard rule: one
writing-rules source per project" (`docs/ades-playbook.md:211`).
Aturan-aturan pola memakai kode huruf sendiri: H1–H10 (hero),
B1–B13 / E1–E7 / F1–F7 / P1–P5 (body), DM-1–DM-6, G1–G8
(`docs/body-patterns.md:32-191`, `:410-581`, `:623-671`;
`docs/ades-playbook.md:223-230`, `:287-296`). Sebuah rule yang
bukti-nya NOT VERIFIED "is a rule with a debt attached, not a rule to skip"
(`docs/body-patterns.md:8-11`) — jadi rule tetap berlaku meski belum terbukti.

### Tabrakan

- "Gate" = (a) pengukuran render DAN (b) persetujuan manusia. Keduanya
  disebut "gate" tanpa pembeda.
- "Check" = butir script QA DAN butir HERO FORCE — dua sistem penomoran
  yang berbeda (angka (17)–(19) / huruf (a)–(c) vs F1–F5).
- "Rule" kadang ditegakkan validator (mis. field kontrak), kadang hanya
  dibaca manusia (mis. licence rule) — repo tidak pernah menyatakan mana
  yang mana.
- Kode huruf (H/B/E/F/P/DM/G) tidak punya legenda bersama di satu tempat;
  F1 berarti dua hal berbeda sekaligus (HERO FORCE F1 = "one thing remembered",
  body F1 = "never use `from()` + `immediateRender: false`").

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Setuju pemakaian tetap: **gate** = satu pengukuran lolos/gagal pada render
   (atau satu keputusan approval — tetapi bila approval, harus ditulis
   "approval gate"); **check** = satu butir bernomor di dalam sebuah gate/script;
   **rule** = resep tertulis yang tidak diukur mesin?
2. Setuju F1 HERO FORCE diganti namanya (mis. HF1) supaya tidak bertabrakan
   dengan body F1 — atau sebaliknya?

---

## 3. reveal

### Arti yang terbukti

**A — Mekanisme animasi masuk saat scroll (scroll-reveal entrance).**
"staggered scroll reveal per section (transform-only — never a `from()`
entrance with `immediateRender: false` behind a scroll trigger)"
(`docs/ades-playbook.md:125`, Layer 2). Aturan kerasnya di
`docs/ades-playbook.md:130` dan `docs/hero-patterns.md:373-381`:
"a scroll-reveal entrance must start hidden — from CSS or from init — never
from a `from()` tween with `immediateRender: false` behind a scroll trigger…
Content is visible by default; a reveal animates on scroll, it never hides
content waiting for scroll." Detail teknis di `docs/body-patterns.md:498-527`
(§5, F1–F2).

**B — Kelas CSS yang dihitung QA (`class="reveal"`).** "REVEALS — how many
scroll-reveal elements the page has (elements with class `reveal`)"
(`gpt/ADES-MUSE-GPT.md:125-126`); "`revealCount`: number of scroll-reveal
elements (class `reveal`). Checked against the render by `qa-commercial.mjs`
(new check 6)" (`CHANGELOG.md:158`). Di sini "reveal" adalah sesuatu yang
dihitung, bukan sesuatu yang dirasakan.

**C — Nama komponen portofolio.** "**dot matrix reveal** (a dot grid that
sharpens into the real image…)" (`docs/ades-playbook.md:232`) — satu
dari empat komponen kandidat masuk pattern library, "none built or verified
yet". Di sini "reveal" adalah nama produk, bukan mekanisme generik.

**D — Teknik hero spesifik.** "clip-reveal H1"
(`docs/hero-patterns.md:45`, `:174`: "one clip/blur reveal for the H1").

**E — "Reveal gate" (kiasan).** "Content trapped invisible by a reveal gate"
(`docs/ades-playbook.md:150`, §5.3) — "reveal" dipakai sebagai
pintu yang menyembunyikan konten, yaitu kegagalan, bukan fitur.

### Tabrakan

A (mekanisme) vs B (kelas yang dihitung): sebuah elemen bisa punya kelas
`reveal` tanpa berperilaku seperti A, dan sebaliknya — tetapi QA menyamakan
keduanya lewat `revealCount`. C dan D memakai kata yang sama untuk hal
spesifik, sehingga "tambah satu reveal" bisa berarti empat hal. E memakai
kata itu untuk menyebut kegagalannya sendiri.

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Apakah "reveal" generik (A) tetap dipakai, atau harus selalu disebut
   "scroll-reveal entrance" dan "dot matrix reveal" / "clip-reveal" ditulis
   lengkap sebagai nama diri?
2. Apakah `revealCount` (B) tetap menjadi definisi operasional QA, sekalipun
   ada reveal yang tidak memakai kelas itu?

---

## 4. signature

### Arti yang terbukti

**A — Elemen signature arah kreatif (direction).** "Name **one justified
aesthetic risk** and **one signature element**. One of each. The risk is a
choice that could fail and is worth trying; the signature is the one thing a
visitor will remember. Both go into the contract by name" (`ADES.md:48`).
Juga playbook §4: "Name **one justified aesthetic risk** and **one signature
element** — one of each, both in the contract"
(`docs/ades-playbook.md:116`). Di sini signature adalah soal
ingatan pengunjung, bukan soal teknologi.

**B — Elemen signature gerak (DM-3).** "One signature element per build, and
it must earn its place. It is written in the contract with a one-sentence
`justification`: what does this motion explain that a static layout cannot?
Without justification it is not built" (`docs/ades-playbook.md:227`,
DM-3). Skemanya di `docs/ades-playbook.md:267-271` (v2.6 candidate:
`signature: {effect, justification}`, `webgl` boolean). Satu-satunya
pengecualian looping ada di DM-6: "No self-running (looping) motion except
an approved signature" (`docs/ades-playbook.md:230`).

**C — WebGL signature (satu kanvas WebGL per build).** "the one WebGL
signature per build — OGL first…, Three.js only when a real 3D scene is
needed" (`ADES.md:86`, `motion.webgl`); skema v2.5:
"then one WebGL signature per build (OGL first, Three.js only for a real
3D scene)" (`schemas/visual-contract-v2.5.schema.json:5`). Rekaman
pattern-library: `ogl-shader-signature`, `threejs-signature-scene`
(`docs/pattern-library.md:138-139`).

**D — "Spring signature" (karakter easing).** "SPRING + DENSITY (v2.3) —
your easing must carry a spring signature" (`gpt/ADES-MUSE-GPT.md:142`) —
bukan elemen, melainkan rasa gerak.

**E — Signature dalam direction lima baris unslop.** "Signature (one small
detail only this product would have)" (`docs/hero-patterns.md:399-402`) —
skala kecil, satu detail, tumpang tindih dengan A tetapi bukan A.

### Tabrakan

A, B, dan C sama-sama "satu per build" tetapi benda yang berbeda: sebuah build
bisa memiliki signature arah (A), signature gerak DM-3 (B), dan signature
WebGL (C) sebagai tiga elemen berbeda — atau ketiganya adalah elemen yang
sama. Repo tidak pernah menyatakan apakah ketiganya harus berimpit.
Bukti tabrakan nyata: "the signature (DM-3, §8.3) must be counted at BUILD
level, not in the G1 section count — otherwise a hero-first build whose
signature lives in the hero can never pass G1"
(`docs/body-patterns.md:717-718`; juga `data/verdicts.md:177`) — temuan ini
hanya masuk akal untuk arti B, tetapi kata "signature" di kalimat itu bisa
dibaca sebagai A atau C. D adalah pemakaian keempat yang tidak berhubungan
dengan ketiganya.

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Apakah A, B, dan C harus berimpit menjadi SATU elemen per build, atau
   boleh tiga elemen berbeda? Bila boleh berbeda, nama mana yang diganti
   (mis. B menjadi "motion signature", C menjadi "WebGL slot")?
2. Apakah D ("spring signature") tetap dipakai, atau diganti "spring easing"?

---

## 5. motion budget

### Arti yang terbukti

**A — Budget deklaratif v1.2 (lima komponen).** "**Motion budget (Visual
Contract v1.2; retained as a binding discipline for v2 builds):** declare
the library (`gsap` local, `css-only`, `vanilla-js`, or `none`), the local
files it loads, hero load-in in milliseconds (at most 1200), the number of
scroll reveals, parallax drift in percent (at most 10, centred, with an
oversize margin covering it), and a reduced-motion guard that must exist in
the built page" (`docs/ades-playbook.md:132`). Diulang di
`ADES.md:64` ("Motion (v1.2): a declared budget — the library…, the hero
load-in…, the reveal count…, the parallax drift…").

**B — Caps skema v2.5 (`motion.budget`).** "`motion.budget`
(`{maxPinnedSections: 0–2, maxWebGL: 0–1, maxHorizontalSections: 0–1}`):
the per-build motion caps, counted from the built page. Small on purpose:
one pinned section, one WebGL canvas, one horizontal section at most"
(`ADES.md:84`). Didefinisikan di skema
(`schemas/visual-contract-v2.5.schema.json:5`: "budget (per-build motion
budget caps: maxPinnedSections 0-2, maxWebGL 0-1, maxHorizontalSections
0-1 — counted from the built page, validator + QA)"; field di `:970-996`)
dan diukur QA sebagai check (19) "motion budget from live DOM"
(`HANDOVER.md:47`).

**C — Budget kerja body (hitungan hover/reveal).** "### B5. Motion budget —
count the hovers, count the reveals (VERIFIED). … A body with 36 hover rules
and 26 identical reveals has one idea used 62 times. … The working budget
is ~11 [hover rules], each one explaining a status or an action"
(`docs/body-patterns.md:92-103`). Di §8: "the contract declares the motion
budget (number of hover rules)" (`docs/body-patterns.md:748`).

**D — "Budget" generik = batas angka apa pun.** `hero.maxElements` "is now
a budget of 1–20 on the **perceived**-element scale" (`ADES.md:81`);
"the column-balance budget per section" (`ADES.md:80`); "the focal-point
budget — exactly `maxLoudElements` loud elements in the hero"
(`ADES.md:130`). Di sini "budget" bukan soal gerak sama sekali.

### Tabrakan

A, B, dan C adalah tiga isi berbeda di bawah satu nama: A berisi library +
load-in + reveal + parallax + guard; B berisi tiga caps (pin/WebGL/
horizontal); C berisi jumlah hover rules (~11). Sebuah kontrak bisa
memenuhi B tetapi melanggar C, atau sebaliknya — dan keduanya sama-sama
disebut "the motion budget". D memperluas kata "budget" ke semua batas
angka, sehingga "budget" tanpa kualifikasi tidak lagi menunjuk ke gerak.

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Mana yang menjadi arti kanon "motion budget": A (v1.2), B (v2.5 caps),
   atau C (hitungan hover)? Apakah dua lainnya diganti nama (mis. A menjadi
   "motion declaration", C menjadi "hover budget")?
2. Apakah pemakaian D ("budget" untuk batas non-gerak) tetap dibolehkan?

---

## 6. component system vs family

### Arti yang terbukti

**Component system — pustaka komponen pihak ketiga, maksimal satu per
proyek.** "### 2.2 One component system per project. **When a component
system is justified, pick at most ONE** — shadcn/ui **or** daisyUI, never
mix them in one site. A lean static HTML/CSS/JS site may use neither"
(`docs/ades-playbook.md:74-76`); diulang
(`docs/ades-playbook.md:89`; `data/repo-library.json:164-165`:
"HARD RULE: one component system per project — shadcn OR daisyUI, never
mixed in one site"). Ini soal APA yang diinstal.

**Component family — keseragaman visual antar-section, diukur dari render.**
"| **G7 — One component family** | Compare tokens across rendered
sections (radius, border weight, hover style, type scale, image treatment),
screenshots side by side. | All sections use the same tokens (§2, one
component system, one icon set); deviations are recorded with a reason"
(`docs/ades-playbook.md:302`). Dijabarkan sebagai harmonisasi di
`docs/body-patterns.md:215` (§2 "One component family — harmonisation").
Ini soal APAKAH tampilannya menyatu — diukur, bukan diinstal.

**Aturan "satu X" ketiga yang sering dikelompokkan:** "Icons: SVG only, one
set per project" (`docs/ades-playbook.md:67`;
`data/repo-library.json:49`: "One icon set per project"). Gate G7 sendiri
menyebut ketiganya sekaligus ("one component system, one icon set" di dalam
gate family — `docs/ades-playbook.md:302`).

### Tabrakan

Keduanya memakai pola kalimat yang sama ("one … per project/build") tetapi
mengatur hal berlawanan arah: system = pilihan instalasi, family = hasil
pengukuran. Sebuah build bisa memakai satu system dan tetap GAGAL family,
atau memakai tidak ada system (situs statis ramping, playbook `:76`) dan
tetap LULUS family. Kebingungan diperkuat G7 yang memeriksa "one component
system" DI DALAM gate "one component family" — satu kalimat, dua arti.

### Status

**TERDEFINISI.** Perbedaan system vs family tertulis eksplisit dan konsisten;
yang tersisa hanya risiko salah baca karena frasa "one …" yang sama.

### Pertanyaan untuk owner

1. Setuju kedua istilah dipertahankan dengan kualifikasi wajib ("component
   system" hanya untuk pustaka yang diinstal; "component family" hanya
   untuk hasil harmonisasi G7)?
2. Apakah "one icon set" termasuk di dalam family, atau aturan keempat yang
   berdiri sendiri?

---

## 7. pattern

### Arti yang terbukti

**A — Rekaman pattern library (arti ketat).** "A pattern is in this library
only if its source was actually rendered"
(`docs/pattern-library.md:20-21`); tiap rekaman adalah record
machine-readable di `data/patterns/<slug>.json` dengan field tetap
(`name`, `sourceSite`, `sourceUrl`, `renders`, `what`, `measurements`,
`whenToUse`, `whenNotToUse`, `prevents`) + renders 1440/390
(`docs/pattern-library.md:24-31`). Jumlah: "28 records in v2.5: 16 visual
patterns + 4 anti-patterns… plus 8 motion patterns mined from recorded
interaction" (`ADES.md:50`). Label kejujuran tiap record:
"VERIFIED — rendered locally in Chromium 2026-12-02" (20 visual) /
"VERIFIED — rendered + driven locally in Chromium 2026-12-03" (8 motion)
(`docs/pattern-library.md:33-36`).

**B — "Pattern" sebagai sesuatu yang diambil dari repo.** Licence rule:
"Record the source: repo name, link, version or fetch date, and what was
taken (pattern, component, or base)" (`docs/ades-playbook.md:97`);
"Take the pattern, write your own identity"
(`docs/ades-playbook.md:98`). Di sini pattern = potongan yang
dipakai ulang, tanpa syarat render.

**C — Motion pattern bernama di kontrak.** Kontrak mensyaratkan "at least
2 named motion patterns, at least one with 'scrub' in the name and at
least one with 'pin'" (`ADES.md:50`); skema: "patterns (≥ 2 named motion
patterns, each name must exist in data/patterns/ — the validator FAILS a
name that is not in the library…)"
(`schemas/visual-contract-v2.5.schema.json:5`). Di sini pattern = nama
yang harus ada di library (arti A), tetapi dipakai sebagai field kontrak.

**D — Anti-pattern.** Empat dari 28 rekaman adalah anti-pattern
(`ADES.md:50`: "Read the 4 anti-pattern records before the first draft and
confirm none of them is in the plan") — "pattern" yang justru dilarang.

**E — Pola dokumentasi.** "Component documentation follows the Storybook
pattern" (`docs/ades-playbook.md:157`) — "pattern" sebagai cara
mendokumentasikan, bukan isi desain.

**F — Batas arti A yang pernah dilanggar.** "Three technique records…
were written from the v2.5 research note…; they were `NOT VERIFIED`, had
no renders, and duplicated the measured records under different slugs, so
they were removed from `data/patterns/` on 2026-12-03"
(`docs/pattern-library.md:36-40`). Artinya: "pattern" pernah dipakai untuk
konten tanpa render — dan repo mengeluarkannya sebagai koreksi.

### Tabrakan

A menuntut render + record + pengukuran; B tidak menuntut apa-apa selain
pencatatan sumber; E bukan soal desain sama sekali. Kalimat "pick the
build's patterns from the pattern library" (`ADES.md:50`) memakai arti A,
tetapi "take the pattern" (playbook `:96`) memakai arti B — pembaca yang
mengikuti B bisa mengira sudah memenuhi A. F menunjukkan repo sendiri
pernah mencampur keduanya.

### Status

**AMBIGU (sedang) — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Setuju arti A menjadi satu-satunya arti "pattern" di ADES, dan pemakaian
   B diganti "pattern reference" atau "technique", E diganti "documentation
   format"?
2. Atau B tetap dibolehkan dengan syarat selalu ditulis "pattern (reference
   only, not library-verified)"?

---

## 8. candidate

### Arti yang terbukti

**A — Status entri pustaka: identitas belum terverifikasi.** "Humanizer |
Identity of the video's repo **NOT VERIFIED** — strongest candidate
`blader/humanizer`, see §8.7 | … | Supporting (candidate)"
(`docs/ades-playbook.md:179`, baris 2 tabel §8). Penjelasan:
"The repo was never captured from the source videos; no URL was legible.
Strongest candidate found by GitHub search… **Release condition: the
owner supplies the exact link.** Until then, cite no repo as the video's
Humanizer repo" (`docs/ades-playbook.md:313`). Di §8.8:
"Humanizer stays a candidate" (`docs/ades-playbook.md:329`).

**B — Versi skema yang diusulkan, belum dibangun/disahkan.** "### 8.5
Schema v2.6 candidate — do NOT change v2.5. Schema v2.5 is **frozen**.
What is proposed is a **v2.6 candidate** (not built, not approved…)"
(`docs/ades-playbook.md:244-246`). Juga "The existing v2.6
candidate, the **pin entry/exit continuity** gate, stays in the same v2.6
package" (`docs/ades-playbook.md:298`; `HANDOVER.md:102`:
"v2.6 candidate (small, not built, not approved as a version)").

**C — Gate yang ditulis tetapi belum punya validator.** "### 8.6 Candidate
gates G1–G8 — first proof run done… All gates below are **render gates**…
**The gates are still candidates — no validator exists, and the schema
(§8.5) is untouched until the owner decides**"
(`docs/ades-playbook.md:283-285`). Berbeda dengan A: gates ini
SUDAH pernah dijalankan sekali — "The candidate gates (§8.6) had never
been run on any build. The first proof run was on a finished build"
(`docs/body-patterns.md:696-698`), hasil: G1 FAILED, G4–G7 passed on code,
G8 passed on contrast (`docs/body-patterns.md:703-712`).

**D — Komponen kandidat masuk pattern library.** "Four are candidates to
enter the pattern library (none built or verified yet…)"
(`docs/ades-playbook.md:232`).

**E — Temuan keamanan yang belum dikonfirmasi.** Metodologi audit memakai
"verdicts `confirmed` / `needs_validation` / `rejected`"
(`docs/ades-playbook.md:213`); proof run mencatat "7 candidates
checked and rejected" (`docs/ades-playbook.md:331`). Di sini
"candidate" = temuan yang menunggu verifikasi, bukan status pustaka.

**F — Pemakaian generik.** "consult `data/repo-library.json` for candidate
bases and components" (`ADES.md:106`) — "candidate" = calon pilihan biasa.

### Tabrakan

Satu kata untuk lima tingkat kepastian yang berbeda: A = identitas repo
belum terbukti SAMA SEKALI (tidak ada URL dari sumber); C = gate sudah
dijalankan sekali dan sebagian lulus; B = proposal tertulis yang belum
disentuh; D = komponen yang belum dibangun; E = temuan yang menunggu
verifikasi. Kata "candidate" membuat A dan C terdengar sama-sama "belum
terbukti", padahal C punya proof run dan A tidak punya apa-apa. Yang
paling berbahaya: "Supporting (candidate)" (A) bisa dibaca sebagai
"hampir disetujui", padahal artinya "identitasnya belum diketahui".

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Setuju "candidate" dipecah — mis. A menjadi "identity-unverified",
   B tetap "candidate (schema)", C menjadi "proposed gates (proof run done)",
   D tetap "candidate (library)", E menjadi "unconfirmed finding"?
2. Bila tidak dipecah, setuju setiap pemakaian "candidate" wajib diikuti
   alasan spesifiknya (identitas / validator / bukti render)?

---

## 9. pure

### Arti yang terbukti

**A — Klaim portabilitas playbook.** "Nothing in here is tied to one
business, one demo, or one agent"
(`docs/ades-playbook.md:5`). Penutup file: "*Portable Playbook —
pure version: only variables that directly change output quality*"
(`docs/ades-playbook.md:341`). Hero-patterns memakai rumusan yang
sama: "**Status:** pure version, 2026-12-03. Only variables that directly
change the quality of the hero. No business data, no project examples, no
prices, names, addresses, hours, or photos in here — every rule is stated
so it applies to the next project, not the last one"
(`docs/hero-patterns.md:8-10`). Versi pustaka: `"version": "1.3-pure"`
(`data/repo-library.json:287`); changelog: "playbook v1.4 pure: §8…"
(`CHANGELOG.md:28`).

**B — "Pure" sebagai kode tanpa efek samping / tanpa pustaka.** "scripts/
v23-measure.mjs — 8 pure measurement helpers behind the v2.3 render gates"
(`README.md:85`; sama di `README.md:86-87` untuk v2.4/v2.5). "Move the hero
entrance to pure CSS" (`docs/body-patterns.md:545`; juga
`docs/hero-patterns.md:359`, `docs/body-patterns.md:575`: "a pure CSS
entrance"). Di sini "pure" = polos/murni CSS atau helper mandiri — bukan
soal portabilitas.

### Ketegangan (dicatat apa adanya, bukan diselesaikan)

Klaim A ("nothing tied to one demo") bertabrakan dengan bukti yang
ditunjuk playbook itu sendiri:

- §8.8 mencatat proof run pertama pada satu build yang sudah jadi
  ("First proof run done 2026-12-03 — see `docs/body-patterns.md` §7 and
  `data/verdicts.md` pair 19", `docs/ades-playbook.md:320`) dan
  tujuh baris tabelnya merujuk ke `docs/body-patterns.md` §6/§7
  (`docs/ades-playbook.md:324-333`).
- `docs/body-patterns.md` sendiri menyatakan statusnya: "covers the
  iteration arc from the body-character pass through the first proof run
  of the candidate gates (§8.6)" (`docs/body-patterns.md:4-5`) — yaitu
  dokumen yang seluruh isinya berasal dari satu build.
- Audit repo 2026-12-03 mencatat ketegangan yang sama sebagai rekomendasi
  4 yang belum diputuskan: klaim "nothing tied to one demo" vs bukti
  §8.8, body-patterns, dan verdicts yang semuanya dari satu build
  (lihat `workspace/migration/ades-repo-audit/AUDIT-REPORT.md`,
  rekomendasi 4 — berkas audit, bukan file repo).

Dua pembacaan yang sama-sama konsisten dengan teks, dan draf ini TIDAK
memilih di antaranya: (i) "pure" berarti teks portabel tidak menyebut nama
demo — buktinya boleh hidup di dokumen pendamping; atau (ii) "pure"
berarti sistemnya tidak bergantung pada satu demo — maka struktur bukti
saat ini melanggar klaimnya. Ini keputusan cakupan (scope), bukan
koreksi kata.

Rujukan silang yang belum terverifikasi: Fase 3 (paralel, worker lain)
sedang mengusulkan satu kalimat definisi untuk "pure". Draf ini TIDAK
mengutip kalimat itu — draf ini belum melihatnya dan tidak mengklaim
mengetahuinya. Lihat usulan Fase 3 sebagai rujukan silang yang belum
terverifikasi; keputusan tetap di tangan owner.

### Status

**AMBIGU — BUTUH KATA OWNER.** Jangan jadikan definisi final.

### Pertanyaan untuk owner

1. Pembacaan mana yang benar: (i) "pure = tanpa nama demo di teks portabel,
   bukti boleh di dokumen pendamping" atau (ii) "pure = tidak bergantung
   pada satu demo"?
2. Bila (i): apakah kalimat playbook `:5` perlu dipersempit secara eksplisit
   ("no demo names in the portable text; evidence lives in the companion
   docs")? Bila (ii): apakah struktur bukti harus diubah?

---

## 10. verified / VERIFIED

### Arti yang terbukti

**A — Label bukti playbook.** "Evidence vocabulary, used everywhere:
**VERIFIED** (checked in a render, a live browser, or a tool run, with
evidence cited) / **USER-PROVIDED** (supplied by the operator or client,
taken as given) / **INFERRED** (reasoned judgement, labelled as such) /
**NOT VERIFIED** (not checked, or checked and inconclusive — stated, never
hidden)" (`docs/ades-playbook.md:25`).

**B — Label bukti body-patterns (RUMUSAN BERBEDA).** "**Evidence labels:**
VERIFIED = measured on a real build and confirmed by the owner on a real
device, or measured from the rendered page. NOT VERIFIED = not yet
measured, or measured on code only and still owed on a render"
(`docs/body-patterns.md:8-11`). Perbedaan dengan A: B menuntut konfirmasi
owner di perangkat nyata ATAU pengukuran dari halaman render — "tool run"
saja (yang cukup di A) TIDAK cukup di B; sebaliknya, B menerima
"measured from the rendered page" tanpa menyebut kutipan bukti eksplisit
yang dituntut A.

**C — "Verified" untuk repo/pustaka.** "stars verified 2026-12-02; unslop
and Ponytail verified 2026-12-03" (`docs/ades-playbook.md:80`);
"Ten skills were verified one by one via GitHub on that date (canonical
repo, stars, licence)" (`docs/ades-playbook.md:174`); "Trail of
Bits is CC BY-SA 4.0 — … verified from the `LICENSE` file"
(`docs/ades-playbook.md:311`). Di sini "verified" = repo kanonik +
bintang + lisensi sudah diperiksa di GitHub — bukan render.

**D — "Verified" untuk rekaman pola.** "The 20 v2.4 records are `VERIFIED —
rendered locally in Chromium 2026-12-02`, and the 8 v2.5 motion records
are `VERIFIED — rendered + driven locally in Chromium 2026-12-03`"
(`docs/pattern-library.md:33-36`). Di sini "verified" = dirender (dan
digerakkan) secara lokal — mendekati A, tetapi tanpa konfirmasi owner
yang dituntut B.

**E — Pasangan NOT VERIFIED.** Dipakai untuk: lisensi yang belum diperiksa
("react-bits has a **NOT VERIFIED** licence",
`docs/ades-playbook.md:102`); referensi yang tidak dirender
("A reference that was not rendered… say so as NOT VERIFIED",
`docs/ades-playbook.md:112`); identitas repo video
("Identity of the video's repo **NOT VERIFIED**",
`docs/ades-playbook.md:179`); klaim yang bukan fakta
("never quote it in any handover until this system measures it itself",
`docs/ades-playbook.md:315`).

### Tabrakan

- A vs B: dua definisi label yang sama, di dua dokumen kanonik, dengan
  syarat berbeda. Sebuah temuan yang lulus A ("tool run") bisa gagal B
  ("measured on code only and still owed on a render"). Repo tidak
  menyatakan mana yang menang bila keduanya dipakai bersamaan — padahal
  body-patterns memakai label (VERIFIED) di hampir setiap judul bagiannya
  (`docs/body-patterns.md:32-191`, dst.) sementara playbook memakai
  definisi A.
- C vs A/D: "verified" untuk repo (cek GitHub) vs "verified" untuk bukti
  (cek render) adalah dua palang yang berbeda; sebuah repo "verified"
  (C) belum tentu "VERIFIED" (A) dalam arti apa pun yang berhubungan
  dengan build.
- "Verified" juga dipakai sebagai kata kerja biasa ("verified by recorded
  interaction", `ADES.md:50`) tanpa label — sehingga "verified" telanjang
  tidak selalu berarti label bukti.

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Mana definisi label yang menang: A (playbook — tool run cukup) atau B
   (body-patterns — perlu owner di perangkat nyata atau render)? Atau
   keduanya digabung (tool run + bukti dikutip + render bila menyangkut
   tampilan)?
2. Setuju "verified" untuk repo (C) selalu ditulis lengkap — "repo-verified
   (GitHub: canonical + stars + licence, tanggal)" — supaya tidak tertukar
   dengan label bukti?

---

## 11. "Rejected"

### Arti yang terbukti

**A — Efek "Rejected as defaults (5)".** "**Rejected as defaults (5):**
glitch (always…); motion-trail (dead on touch…); decorative parallax
(only a hero photo, at most ±8% shift, off on touch and reduced motion);
decorative burst (only success micro-feedback, once, small, off under
reduced motion); impact-shake (only failed form validation, where it
already exists)" (`docs/ades-playbook.md:240`). Kata "as defaults"
adalah hasil audit (sebelumnya hanya "Rejected (5)" — audit mengubahnya
karena kelimanya punya kondisi pemakaian yang tertulis). Penegasan enum:
"Decorative parallax, glitch, decorative burst, motion-trail, and
impact-shake are NOT in the enum — using them outside the §8.4 conditions
fails validation" (`docs/ades-playbook.md:256`).

**B — Field skema `rejected` (v2.6 candidate).** "`rejected`: {…}
Effects considered then rejected + a one-line reason. Required (at least
1 entry) — it forces the builder to record what was NOT used and why"
(`docs/ades-playbook.md:272-273`); aturan validator: "`rejected`
must be non-empty" (`docs/ades-playbook.md:281`).

**C — Referensi "looked-at-and-rejected".** "A reference that changes no
line of the contract is recorded as looked-at-and-rejected, not as
research performed" (`docs/ades-playbook.md:112`;
`ADES.md:38` sama).

**D — Verdict audit keamanan.** Metodologi audit memakai verdicts
"`confirmed` / `needs_validation` / `rejected`"
(`docs/ades-playbook.md:213`); proof run: "7 candidates checked
and rejected" (`docs/ades-playbook.md:331`).

**E — Ditolak owner.** "statement-first rejected" (arah yang ditolak —
`data/verdicts.md:158`); "the owner rejected it as too [template]"
(`docs/hero-patterns.md:244`). Juga "Human rejection signal (only when it
happens: polished choice rejected by the operator and the reason…)"
(`PROJECT_BRIEF.md:141`).

**F — Alternatif yang dicatat lalu ditolak.** Brainstorming "records the
rejected ones (2–3 alternatives + a one-line reason each) in the project
notes — the same discipline as recording rejected effects (§8.5)"
(`docs/ades-playbook.md:207`); brief: "Alternatives considered
(at most two) and why they were rejected"
(`PROJECT_BRIEF.md:126`).

### Tabrakan

A berbunyi mutlak ("Rejected") tetapi isinya kondisional — kelima efek
BOLEH dipakai dalam kondisi tertulis. B adalah field pencatatan untuk efek
yang TIDAK dipakai — tetapi efek A yang dipakai dalam kondisinya: apakah
masuk array `rejected` (karena "dipertimbangkan lalu ditolak sebagai
default") atau tidak (karena dipakai)? Repo tidak menjawab. F secara
eksplisit menyamakan disiplinnya dengan "recording rejected effects (§8.5)"
— tetapi §8.5 adalah enum skema, bukan daftar efek; rujukan yang benar
adalah §8.4 (audit sudah memperbaiki satu rujukan serupa di
`docs/body-patterns.md:738`, "No rejected effect (§8.4)"). D memakai kata
yang sama untuk skala verdict keamanan yang tidak ada hubungannya dengan
efek gerak.

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Apakah efek A yang dipakai dalam kondisinya tetap ditulis di array
   `rejected` (B) dengan catatan kondisinya, atau array `rejected` hanya
   untuk efek yang tidak dipakai sama sekali?
2. Setuju label A diganti "Conditional (5) — rejected as defaults" supaya
   kata "Rejected" tidak dibaca mutlak?

---

## 12. effect #N

### Arti yang terbukti

**#N = nomor urut dalam kosakata 20 nama efek gerak.** "The brief and the
contract name effects exactly, never 'cool animation' or 'wow effect'.
Each section of the brief names **one main interaction** in a fixed format:
`Section | Effect (exact name from this section) | Trigger…`"
(`docs/ades-playbook.md:236`). Kosakatanya di
`docs/ades-playbook.md:238-240`: Adopted (6): zoom-through,
pop-in, count-up, mask-transition, shape-transition, line-draw; Conditional
(8): liquid-transition, particles, kinetic-typography, shape-morph,
typewriter, flip, liquid-motion, light-sweep; Rejected as defaults (5):
glitch, motion-trail, decorative parallax, decorative burst, impact-shake.
"Overshoot is adopted as **easing vocabulary**, not an effect"
(`docs/ades-playbook.md:238`).

**Satu-satunya pemakaian bernomor di repo** ada di proof run:
"**Motion vocabulary (§8.4) on the same build:** line-draw #17 = the
annotation leaders; pop-in #2 = the dot and the slot pop;
kinetic-typography #7 = the pin-shrink + the closing-band stagger;
overshoot-easing #18 = the hover spring"
(`docs/body-patterns.md:734-737`). Dan satu rujukan silang: "Line draw
(#17) is the annotation effect" (`docs/ades-playbook.md:242`).

**"Effect" tanpa nomor** dipakai untuk: field skema
`interactions[].effect` (`docs/ades-playbook.md:259-262`) dan
`signature.effect` (`:267-271`); "one strong interaction per section"
vs "never stack two 'wow' effects in one section"
(`docs/ades-playbook.md:225`, DM-1); "No rejected effect (§8.4)
is in the build" (`docs/body-patterns.md:738`).

### Tabrakan

- **Daftar bernomor 1–20 tidak pernah dicetak di repo.** Hanya #2, #7,
  #17, #18 yang muncul di mana pun (hasil grep atas seluruh repo di main
  `2bc26ac9`). Pembaca tidak bisa mengartikan #N lain tanpa sumber di
  luar repo — nomornya tidak dapat diverifikasi dari repo sendiri.
- **Hitungannya tidak stabil.** 6 adopted + 8 conditional + 5 rejected =
  19; overshoot (#18) dihitung sebagai nomor ke-18 tetapi dinyatakan
  "bukan effect" (`docs/ades-playbook.md:238`). Bila overshoot
  bukan effect, daftar effect hanya 19 — tetapi #17 (line-draw) dan #18
  (overshoot) dipakai berdampingan seolah satu daftar 20.
- **"Effect" vs "interaction".** DM-1 membatasi "one strong interaction
  per section", §8.4 membatasi "one main interaction" bernama effect —
  keduanya mengukur hal yang sama dengan kata berbeda, dan "interaction"
  juga dipakai untuk hal fungsional (tombol, accordion) yang BUKAN effect
  (G1: "every element with a 'wow' interaction handler (not functional
  controls like buttons/accordions)",
  `docs/ades-playbook.md:289`).

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Apakah daftar bernomor 1–20 diterbitkan sebagai tabel kanon di playbook
   §8.4 (dengan overshoot dijelaskan sebagai #18-easing atau dikeluarkan
   dari penomoran)?
2. Atau penomoran #N dihapus dan semua efek hanya disebut dengan nama
   (line-draw, pop-in, …) — dengan #2/#7/#17/#18 yang sudah tertulis
   diperbaiki menjadi nama saja?

---

## 13. (Tambahan) frozen

*Istilah overload ke-13, ditemukan saat membaca: "frozen" dipakai untuk tiga
hal yang berbeda, dan satu di antaranya sudah terbukti menyesatkan.*

### Arti yang terbukti

**A — Skema frozen (jangan diubah, tetap didukung).** "`schemas/
visual-contract-v2.5.schema.json` (v2.5, current, frozen); v2.4/v2.3 in
`schemas/`, v1.2–v2.2 in `archive/schemas/`"
(`docs/ades-playbook.md:16`); "Schema v2.5 is **frozen**"
(`docs/ades-playbook.md:246`); "v2.4 (supported/frozen; do not
write a new v2.4 contract)" (`README.md:78-79`).

**B — Arsip frozen (jangan diedit, jangan dibangun darinya).** "Frozen
history lives in `archive/` — do not edit it, do not build from it — with
one exception: `archive/docs/ades-playbook.md` is the live execution
companion" (`README.md:99`). Pengecualian yang sama di
`archive/README.md` (audit fix #45). Artinya: "frozen" di `archive/`
berarti larangan edit — KECUALI satu file yang justru hidup di dalamnya.

> **HISTORIS — berlaku sampai PR #16 (2026-12-03).** Playbook sudah pindah
> ke `docs/ades-playbook.md`; kalimat pengecualian dihapus dari
> `README.md:99`, `ADES.md:5`, dan `archive/README.md`. Makna B di atas
> mendokumentasikan keadaan sebelum PR #16 — tabrakan di bawah ini sudah
> terselesaikan oleh pemindahan itu, bukan keadaan sekarang.

**C — Validator frozen.** "the validators (`qa-creative-contract-
v2.2/2.3/2.4/2.5.mjs`, frozen except the current one)"
(`HANDOVER.md:86`); "v2.2 stays supported/frozen" (`HANDOVER.md:49`).

### Tabrakan

A ("jangan ubah versinya") vs B ("jangan edit filenya") adalah dua
larangan berbeda dengan kata yang sama — dan B sudah terbukti menyesatkan
sampai audit harus menambahkan pengecualian di tiga file (README,
`archive/README.md`, ADES) karena playbook yang hidup berada di dalam
folder "frozen". Pembaca baru yang hanya membaca "Frozen history lives in
`archive/`" akan menyimpulkan playbook itu sejarah beku.

### Status

**TERDEFINISI (per arti) — dengan peringatan.** Tiap arti konsisten di
konteksnya; yang dibutuhkan adalah kualifikasi setiap kali kata itu
dipakai ("schema-frozen" vs "archive-frozen"); pengecualian playbook —
selama masih ada — dinyatakan di tempat yang sama dengan larangannya
(pengecualian itu sudah tidak ada sejak PR #16, lihat catatan di makna B).

---

## 14. (Tambahan) verdict

*Istilah overload ke-14: "verdict" dipakai untuk empat hal — tiga di
antaranya satu keluarga, satu tidak.*

### Arti yang terbukti

**A — Owner pairwise verdict (taste data).** "The owner's pairwise
verdicts (`data/verdicts.md`) are taste data, not a jury: nineteen
recorded comparisons, each with a winner and one sentence of reason, that
teach the system what the owner prefers" (`ADES.md:168`). Mengikat:
"the owner verdict is binding; self-scores don't count"
(`docs/body-patterns.md:665-671`, P4); "When a gate and the owner disagree,
the gate is revised, not the score inflated"
(`docs/hero-patterns.md:239-243`, revisi F1).

**B — "Verdict #N" sebagai rekaman bernomor.** Pasangan 1–19 di
`data/verdicts.md`; "every gate traces to a verdict" (`ADES.md:168`);
"Verdict #14 decided v2.4 works" (`ADES.md:172`); "Verdict #15 recorded
7.8" (`ADES.md:174`). Di sini "verdict" = rekaman perbandingan + skor.

**C — Skor rilis.** "Release needs the operator's scored verdict of **7
or higher**" (`docs/ades-playbook.md:23`); "the ≥7 release gate"
(`ADES.md:172`).

**D — Verdict audit keamanan (KELUARGA BERBEDA).** "a 6-phase audit —
… verdicts `confirmed` / `needs_validation` / `rejected`"
(`docs/ades-playbook.md:213`). Ini verdict tiga tingkat atas
temuan keamanan — bukan skor, bukan perbandingan, dan tidak mengikat
seperti A.

### Tabrakan

A/B/C adalah satu keluarga (perbandingan → rekaman → skor ambang) dan
cukup konsisten. D memakai kata yang sama untuk skala yang tidak ada
hubungannya — sebuah "verdict: rejected" audit keamanan bisa dibaca
sebagai "owner menolak build", padahal artinya "temuan tidak terbukti".

### Status

**TERDEFINISI (A/B/C) — AMBIGU untuk D.** Rekomendasi draf: D selalu
ditulis "audit verdict" / "security verdict", tidak pernah "verdict"
telanjang.

### Pertanyaan untuk owner

1. Setuju D wajib dikualifikasi ("audit verdict") di semua dokumen?

---

## 15. (Tambahan) Core / Supporting / Held

*Istilah overload ke-15: tangga status pustaka yang hanya ada di satu
tempat, sementara file machine-readable-nya tidak mengenal dua anak
tangganya.*

### Arti yang terbukti

**Tangga §8 (prosa, playbook).** "Result: **1 new Core, 1 already Core,
7 Supporting (6 verified + 1 candidate), 1 Held**"
(`docs/ades-playbook.md:174`). Contoh: Unslop (Cursor) =
Supporting (`docs/ades-playbook.md:182`); Caveman = Held
(`docs/ades-playbook.md:184`); Security Audit = "Promoted from
candidate to Supporting by owner decision 2026-12-03"
(`docs/ades-playbook.md:213`). "Held — Caveman… Release condition:
this system runs on a wrappable CLI, or its own measurement proves 'say
less' value without harming QA evidence"
(`docs/ades-playbook.md:215`).

**File machine-readable tidak mengenal tangga itu.** `data/repo-library.json`
memberi SEMUA 23 entri `"status": "Core"` (`data/repo-library.json:12-276`)
— termasuk `heydamir/unslop` (`:245-252`, status Core, slot "Anti-slop
redline method"). "Supporting" dan "Held" tidak muncul satu kali pun di
file itu. Sebaliknya, "Core" di §8 hanya mencakup 2 dari 10 skill yang
dibahas, sementara "Core" di `repo-library.json` mencakup 23 entri —
dua populasi berbeda dengan label yang sama. "Already Core" vs "new Core"
(`docs/ades-playbook.md:174`) hanya ada di prosa, tidak di data.

### Tabrakan

- "Core" = 23 entri (file data) vs 2 skill (tabel §8). Pembaca tidak bisa
  tahu populasi mana yang dimaksud tanpa konteks.
- "Supporting" dan "Held" tidak punya representasi data — sebuah tool
  yang membaca `repo-library.json` akan menyimpulkan Caveman adalah Core
  (karena tidak ada field yang mengatakan Held) atau tidak menemukannya
  sama sekali.
- "Promoted … by owner decision" (`:213`) menunjukkan tangga ini berubah
  lewat keputusan owner — tetapi perubahannya hanya tercatat di prosa,
  bukan di data.

### Status

**AMBIGU — BUTUH KATA OWNER.**

### Pertanyaan untuk owner

1. Apakah Supporting/Held harus masuk ke `data/repo-library.json`
   sebagai field `status` (sehingga file data dan tabel §8 selalu sama),
   atau tetap prosa-only dengan catatan eksplisit bahwa file data hanya
   mengenal Core?
2. Apakah "Core" di §8 dan "Core" di `repo-library.json` harus dibedakan
   namanya (mis. §8 memakai "Core (§8)" vs "Core (library)")?

---

## Ringkasan: yang terdefinisi vs yang masih ambigu

| # | Istilah | Status | Bukti terkuat |
|---|---|---|---|
| 1 | Unslop | TERDEFINISI (kualifikasi wajib) | playbook `:211` memisahkan metode desain vs aturan penulisan |
| 2 | gate / check / rule | **AMBIGU** | 2 arti gate, 2 arti check, rule tanpa penanda enforcement |
| 3 | reveal | **AMBIGU** | 5 pemakaian (mekanisme, kelas CSS, nama komponen, teknik hero, kiasan) |
| 4 | signature | **AMBIGU** | A/B/C sama-sama "satu per build", belum diputuskan apakah berimpit |
| 5 | motion budget | **AMBIGU** | A (v1.2) vs B (v2.5 caps) vs C (hitungan hover ~11) |
| 6 | component system vs family | TERDEFINISI | system = instalasi, family = hasil ukur G7 |
| 7 | pattern | **AMBIGU (sedang)** | arti ketat A (render+record) vs arti longgar B (ambil dari repo) |
| 8 | candidate | **AMBIGU** | 5 tingkat kepastian berbeda di bawah satu kata |
| 9 | pure | **AMBIGU — BUTUH KATA OWNER** | klaim `:5` vs bukti §8.8/body-patterns/verdicts dari satu build |
| 10 | verified / VERIFIED | **AMBIGU** | definisi playbook `:25` vs body-patterns `:10-13` berbeda syarat |
| 11 | "Rejected" | **AMBIGU** | A kondisional tetapi berbunyi mutlak; hubungan dengan field `rejected` (B) tak terjawab |
| 12 | effect #N | **AMBIGU** | daftar 1–20 tak pernah dicetak; hanya #2/#7/#17/#18 muncul; hitungan 19 vs 20 |
| 13 | frozen | TERDEFINISI (per arti) | A/B/C konsisten di konteksnya; makna B historis sejak PR #16 |
| 14 | verdict | TERDEFINISI (A/B/C); D ambigu | D ("audit verdict") wajib dikualifikasi |
| 15 | Core / Supporting / Held | **AMBIGU** | Supporting/Held hanya di prosa §8; file data hanya mengenal Core |

**Hitungan: 4 terdefinisi (No. 1, 6, 13, 14 — No. 1 dan 14 dengan catatan),
11 masih ambigu dan butuh kata owner (No. 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 15).**

## Daftar istilah ambigu yang butuh kata owner

1. **gate / check / rule** — tetapkan arti tetap ketiganya + ganti nama F1 yang bertabrakan.
2. **reveal** — tetapkan apakah kata generik tetap dipakai atau harus selalu lengkap.
3. **signature** — putuskan apakah A/B/C harus berimpit menjadi satu elemen.
4. **motion budget** — pilih arti kanon (A v1.2 / B v2.5 caps / C hitungan hover) dan ganti nama dua lainnya.
5. **pattern** — putuskan apakah arti ketat A menjadi satu-satunya arti.
6. **candidate** — putuskan apakah kata ini dipecah per tingkat kepastian.
7. **pure** — putuskan pembacaan (i) vs (ii) di §9; lihat juga usulan Fase 3 (belum terverifikasi, tidak dikutip di sini).
8. **verified / VERIFIED** — rekonsiliasi definisi playbook `:25` vs body-patterns `:10-13`.
9. **"Rejected"** — putuskan hubungan efek "Rejected as defaults" dengan field skema `rejected`.
10. **effect #N** — putuskan apakah tabel 1–20 diterbitkan atau penomoran dihapus.
11. **Core / Supporting / Held** — putuskan apakah Supporting/Held masuk ke `data/repo-library.json`.

## Yang TIDAK dilakukan draf ini

- Tidak mengubah skor/isi verdict apa pun; tidak menambah repo ke library.
- Tidak memutuskan arti mana pun yang berlabel AMBIGU — semua dibiarkan terbuka untuk owner.
- Tidak mengutip kalimat definisi "pure" dari Fase 3 — draf ini belum melihat usulan itu.
- Tidak memakai GitHub Actions, API berbayar, atau taste judge independen (Fase 2, tidak disetujui) — tidak relevan di sini, dicatat hanya sebagai kepatuhan pada aturan standing.
- Satu angka yang dikutip di entri 2 (validator "400 checks") dicatat sebagai
  BUTUH KONFIRMASI: `gpt/ADES-MUSE-GPT.md:39` menyebut "the machine validator
  runs the versioned checks", sementara `HANDOVER.md:45` menyebut "400/400 on
  the valid fixture" dan audit PR #15 mencatat total v2.5 "asserted by no test
  — confirm with `npm test`". Draf ini tidak memutuskan angka itu.

## Verifikasi draf (dilakukan sebelum laporan)

- [x] Base diverifikasi live: main `2bc26ac9`, merge PR #15 2026-12-03T08:48:03Z
  (via `list_commits`).
- [x] 14 file dibaca langsung dari main `2bc26ac9` via `get_file_contents`:
  `archive/docs/ades-playbook.md` (332 baris), `docs/hero-patterns.md` (446),
  `docs/body-patterns.md` (779), `ADES.md` (168), `docs/pattern-library.md`
  (266), `docs/reference-library.md` (377), `data/repo-library.json` (289),
  `data/verdicts.md` (245), `gpt/ADES-MUSE-GPT.md` (340), `PROJECT_BRIEF.md`
  (155), `README.md` (108), `HANDOVER.md` (146), `CHANGELOG.md` (168),
  `schemas/visual-contract-v2.5.schema.json` (1697). Jumlah baris cocok
  dengan hasil audit PR #15 (bukan konten basi).
- [x] Rebase 2026-12-03: main `29b1a4a6`, merge PR #16 2026-12-03T09:24:31Z
  (playbook pindah `archive/docs/` → `docs/`, blok usulan "pure" +2 baris).
  Semua kutipan playbook di-rebase (path baru, baris > 6 geser +2) dan
  diverifikasi ulang lawan main baru; `CHANGELOG.md:135` → `:136`. File lain
  byte-identik antara `2bc26ac9` dan `29b1a4a6`, kutipannya tidak berubah.
  Daftar file di atas adalah keadaan saat draf ditulis (base `2bc26ac9`):
  playbook kini `docs/ades-playbook.md` (334 baris), CHANGELOG kini 169 baris.
  Satu pengecualian saat rebase: kutipan `README.md:96` di entri "frozen" — isi barisnya
  berubah karena PR #16 menghapus pengecualian playbook. Diselesaikan di PR ini
  (keputusan parent): makna B ditandai HISTORIS sampai PR #16, bukan dihapus —
  owner boleh menghapusnya bila lebih suka begitu.
- [x] Rebase 2026-12-03: main `a9667663`, merge PR #21 2026-12-03T10:39:40Z
  (schema v2.6: G1 signature di level build + pin entry/exit continuity
  gate check (20)). Semua kutipan yang nomornya bergeser di-rebase dan
  diverifikasi ulang lawan main baru (playbook, ADES, README, body-patterns,
  CHANGELOG, HANDOVER); file lain byte-identik antara `29b1a4a6` dan
  `a9667663`, kutipannya tidak berubah. Daftar file di atas adalah keadaan
  saat draf ditulis (base `2bc26ac9`): playbook kini `docs/ades-playbook.md`
  (341 baris), CHANGELOG kini 191 baris. Pengecualian yang masih terbuka
  (butuh kata owner, dirinci di REBASE-NOTES): fragmen yang isinya berubah
  oleh PR #21 atau basi sejak rebase lalu — antara lain klaim "G1 FAILED"
  (kini PASSED pada kontrak v2.6), "v2.6 candidate, not built" (kini BUILT),
  angka GPT baris 39 (334/366 dikoreksi), dan catatan BUTUH KONFIRMASI yang
  premisnya kini terjawab oleh run `npm test`.
- [x] Setiap definisi punya kutipan file + baris dari pembacaan langsung itu
  (bukan dari ingatan atau dari laporan audit saja).
- [x] Label DRAF ada di atas file.
- [x] Grep purity: badan file ini tidak menyebut nama proyek/demo/nama orang
  (dicek dengan grep atas daftar nama yang dilarang — hasilnya nihil).
  Pengecualian sadar yang dicatat: string `heydamir` hanya muncul sebagai
  bagian dari slug repo `heydamir/unslop` (identifier pustaka, bukan nama
  orang); nama pemegang lisensi tidak ditulis. Identifier pustaka pihak
  ketiga lain yang muncul sebagai subjek entri: `cursor/plugins`,
  `blader/humanizer`, Ponytail, Humanizer, Caveman, Trail of Bits — semuanya
  nama skill/repo di playbook §8, bukan proyek/demo/nama orang.
- [x] Tidak ada file repo di luar folder staging yang disentuh; tidak ada push.
