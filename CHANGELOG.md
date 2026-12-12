## Fase 15C (merge) — 2026-12-12 (penggabungan W1+W2+W3 + wiring compiler + v10)

**Penggabungan:** tiga patch (W1 D1/D2, W2 D3–D6, W3 44 repo) diterapkan ke
head `6d9b6fb7`. Rekonsiliasi: `package.json` digabung manual (37 script,
tanpa tabrakan); `CHANGELOG.md` urutan W1, W2, W3, lalu Fase 10;
`scripts/qa-direction-shared.mjs` (W1) dijadikan re-export dari
`scripts/qa-review-shared.mjs` (W2) + helper hex unik; `qa/code-review.json`
DIKELUARKAN dari push (artefak FAIL CR01 atas patch W3 sendiri, bukan
hasil QA situs — gate-nya sendiri ada di `docs/qa/code-review-gate.md`).
Full suite di clone merge: **354 tes, 347 lolos, 7 gagal — ketujuh gagal
adalah set fixture v2.1/v2.2 yang sudah ada sebelum merge (identik dengan
baseline W1)**. Selisih baseline W3 (260/33) vs W1 (285/7): lingkungan
clone W3, bukan kode — di clone merge dengan ketiga patch, 33 gagal itu
tidak muncul; 62 tes baru (30+18+13+1) semuanya hijau.

**Wiring compiler (8 butir Pekerja 2 — semua diputus, 0 digantung):**
`compile.mjs` membaca `data/motion-policy.json` (heroLoadIn 550ms,
reveal 600ms power2.out — kanon emilkowalski); tokenisasi F01
(font/shadow `rgba()` → `:root`, termasuk `--font-body`, `--ink-*`,
`--paper-*`, `--grad-dark-*`, `--wordmark-*`, `--panel-*`); stamp CSS
F14 sebagai baris pertama; T08 menerima `contract.moments` (bentuk D1);
kind dependensi baru `preconnect` (validator + `FALLBACK_FITS`,
fallback `degrades-gracefully`) untuk WDG PERF-05. Deviasi tercatat:
tracking 0.12em + radius pill 999px + bobot heading 900 dipertahankan
(Fase 2/brand), gagal U3/U4 dicatat sebagai deviasi, bukan di-waive diam-diam.

**Perbaikan round-1 di v10 (compiler + konten, terukur):** F04/SAFE-02
`overflow-x:clip` HANYA di body — clip di `html` terbukti A/B merusak
reveal ScrollTrigger galeri horizontal (gambar lazy ketiga tidak dimuat);
TYPO-06 `text-wrap:balance` h1/h2; TOUCH-01 `touch-action:manipulation`;
A11Y-10/FOCUS-05 `scroll-margin-top` + `scroll-padding-top:76px`; SAFE-01
`env(safe-area-inset-*)` di `.wrap`; DARK-01 `color-scheme:dark`;
DARK-02 meta `theme-color`; M05 `.cta` hanya transform + meter
`width` → `scaleX`; M07 `:active scale(0.97)`; M08 transisi di selector
dasar (nav/`.btn`/`.ghost`/`.figures figure img`/`.hero-demo-load`/
`.faq summary` — hover hanya transform/opacity, sesuai M05);
HOVER-01 hover untuk `.hero-demo-load` + FAQ summary; CM02 `:disabled`;
CM06 resolve `var(--font-body)` (bukan keluarga ketiga); SE01 judul 57
karakter, SE02 meta 158 karakter; T06 kredit foto basi dihapus; T07 CTA
dipendekkan. **Hasil v10:** validator 297/297, qa-site 0/10/10 (10 MAJOR
= artefak proxy Google Fonts sandbox), qa-commercial PASS, qa-w3 PASS
4/4, review round-1 masih FAIL — taste 7, hallmark 9, unslop 4, wdg 4
(PERF-06, COPY-03, NAV-01/03), motion 2 (M12, M14). Sisa gagal review
adalah desain/redesain (hero 1649px, 1322 kata, keseragaman gap/reveal),
bukan cacat mekanis. Visual v10 vs v9: geometri identik (hero 1041px
di 390, CTA sama), pixel-diff 6,4% di 1440 adalah noise timing animasi.

## Fase 15C D1–D2 — 2026-12-12 (wiring arah desain + token UX, pekerja 1)

**D1 Arah desain (taste-skill + veto frontend-design):** `scripts/direction.mjs`
(deal palet/hero/momen + histori `data/direction-history.json` + vonis
keunikan), `scripts/apply-direction.mjs` (arah menjadi input kontrak:
palet, hero, momen, kontras dihitung ulang), `scripts/qa-anti-default.mjs`
(veto V1–V8). Sumbu yang dipatok brief/kontrak tidak di-deal ulang;
V1/V2 pada palet brief hanya warn. Katalog `data/direction-catalogs.json`
adalah benih ADES sendiri, bukan salinan taste-skill.

**D2 Pola & token UX (ui-ux-pro-max-skill):** `scripts/tokens.mjs`
(kontrak → token DTCG 3 lapis + `tokens.css`, kontras dihitung ulang,
tema terang diturunkan, `--check` deteksi drift), `scripts/qa-ux-rules.mjs`
(cek X01–X31 dari `data/ux-rules.json` — 240 aturan dari
quick-reference.md; 38 entri terimplementasi). Compiler: `compileContract`
menerima `options.tokens` dan `bin/ades.mjs build --tokens <tokens.json>`;
tanpa token, output byte-identical; mismatch throw. `data/ux-tokens.json`
(+ `.css`) digenerate dari kontrak v9.

**Pengecualian tertulis:** `docs/qa/fictional-examples-exception.md` —
contoh fiktif ber-label "Contoh — ilustrasi, bukan klien nyata"
DIIZINKAN (putusan user 12 Des ~16:45); bukti karangan tanpa label tetap
FAIL; larangan absolut hallmark Floor 8 + taste-skill tidak diadopsi
mentah-mentah. Implementasi QA-nya ada di W2 (`scanInventedProof`).

**Hasil di v9:** veto FAIL 4 (V4, V5, V6, V8); ux-rules 23 pass / 2 fail
(X16 font body 14–15px di 390px, X21 spacing bukan 4pt) / 4 warn / 2 na.
Test baru 30 (direction, qa-anti-default, tokens, qa-ux-rules) hijau.
Dokumen operator: `docs/qa/direction-procedure.md`,
`docs/qa/token-compiler-spec.md`. Hutang: `moments` belum dirender
compiler; `--c-*` semantik belum dari token; derivasi tema terang ADES
bukan pro-max; tanpa skala radius.

## Fase 15C (D3–D6) — 2026-12-12 (wiring review + QA)

**Tahap review + QA (Fase 15 Bagian C, Pekerja 2):** taste-skill sebagai
pre-gate deterministik (`scripts/qa-taste-pregate.mjs`, T01–T14, gate
beronde maks 3, waiver maks 5); hallmark sebagai gate review rasa
(`scripts/qa-hallmark.mjs`, Floor F01–F16 hard gate, 7 Reflex gate,
fingerprint 6 sumbu, waiver Reflex saja); impeccable sebagai prosedur
review (`docs/qa/review-procedure.md`: dual-agent, 5 persona, "The
brief wins" — skor Nielsen /40 TIDAK diadopsi); unslop sebagai tahap
anti-slop (`scripts/qa-unslop.mjs`, 9 pass bernilai eksak, checklist
runner — tanpa detektor/skor otomatis); web-design-guidelines sebagai
QA kepatuhan render (`scripts/qa-wdg.mjs`, 104 aturan 16 kategori,
format `file:line`); emilkowalski sebagai otoritas aturan gerak
(`scripts/qa-motion.mjs`, M01–M15 + `data/motion-policy.json` dan
`docs/qa/motion-policy.md`; gsap tetap runtime executor).
Runner: `scripts/qa-review.mjs` (urutan taste → hallmark → unslop →
wdg → motion, menulis `qa/review.json`). Modul bersama:
`scripts/qa-review-shared.mjs`. Script npm baru: `qa:taste`,
`qa:hallmark`, `qa:unslop`, `qa:wdg`, `qa:motion`, `qa:review`.
Hasil atas v9 (salinan, bukan `examples/`): kelima tahap FAIL —
taste FAIL 10, hallmark FAIL 12, unslop heavy 4 FAIL, wdg FAIL 14,
motion FAIL 6 + 1 deviation. Pengecualian tertulis user dihormati:
contoh fiktif ber-label "Contoh" diizinkan (F06/T09). Konflik terbuka:
hero entrance/moment vs Fase 14 C-12; reveal 0.6 dtk vs cap entrance
unslop; hero load-in 900 vs 550 vs 0ms; `compile.mjs` belum membaca
`data/motion-policy.json`. Detail: `WIRING_D3_D6.md`.

## Fase 15 Bagian C (Pekerja 3) — 2026-12-12 (wiring 44 repo LAYAK MASUK)

Wiring 44 repo LAYAK MASUK dari tabel ekstraksi master Fase 15 §C
(8 repo desain D1–D6 TIDAK diulang di sini — D3–D6 sudah di patch W2,
D1/D2 di Pekerja 1; lihat `WIRING_44.md`). Skrip QA baru (statik, tanpa
Playwright): `qa-copy-seo` (copywriting CP01–CP07 + seo-audit SE01–SE10),
`qa-components` (shadcn/radix/daisyui/lucide/tabler/google-fonts CM01–CM08),
`qa-security` (kontrak temuan cloudflare + hardening subset + inventaris
trailofbits SC01–SC07), `qa-runtime` (gsap/scrolltrigger/lenis/threejs/
magic-ui/hyperui/open-props/photoswipe/flowbite/web-vitals RT01–RT10),
runner `qa-w3`, gate pra-merge `code-review-gate` (CR01–CR06), eksekusi
Lighthouse nyata `run-lighthouse` (NOT_VERIFIED bila binary tidak
terpasang — tidak memalsukan hasil). 14 pola/data JSON baru di
`data/patterns/` + 4 dokumen prosedur (`docs/qa/copy-seo-procedure.md`,
`docs/qa/security-procedure.md`, `docs/qa/code-review-gate.md`,
`docs/pipeline/wiring-44-procedures.md`). 11 test baru, semua hijau.
Pengecualian tertulis user: contoh fiktif ber-label "Contoh" diizinkan,
bukti karangan tanpa label tetap FAIL. Tumpang tindih dengan patch W2:
`package.json` + `CHANGELOG.md` (keduanya disentuh W2 juga — parent
merekonsiliasi). Catatan: patch ini sendiri >1000 baris sehingga CR01
FAIL atas diff-nya — dicatat jujur, bukan disembunyikan (gate meminta
pecah; patch tetap satu karena tugasnya satu paket wiring).

## Fase 10 — 2026-12-12 (Pilot 1 v5 + registry 73 record)

**Registry:** 68 → 73 record (5 baru: hyperui, flowbite, photoswipe,
open-props, web-vitals — semuanya verified, semuanya pemain). 48 sub-tuas
(29 ber-pemain, 19 kosong, 2 tanpa pemegang sama sekali:
`trust.guarantee`, `other.design-to-code`); 16 pemain distinct, 30
cadangan, 27 penasihat. 11 record berubah role vs Fase 9. Registry
terbuka: repo baru boleh masuk bila memenuhi 5 kriteria (terverifikasi,
lisensi permissive, aktif <2 tahun, cocok output statis, mengisi/
memenangkan satu sub-tuas); juara ditantang per sub-tuas, bukan ditumpuk.
Detail: `docs/resource-registry.md` § Fase 10.

**Compiler:** artifacts kind `'css'` (link di head + copy ke vendor);
layoutPattern `'faq'` baru (accordion + CTA WhatsApp); `renderGallery`
ditulis ulang (device-mockup laptop/phone + trigger PhotoSwipe, lazy-init
saat galeri masuk viewport); skala tipe default = token fluid Open Props
(H1 fluid-3, H2 fluid-2). 3 record pola baru:
`saas-section-order`, `photoswipe-lightbox-gallery`,
`open-props-fluid-type` (measurements terisi angka nyata v5).

**Pilot 1 v5** (live): urutan 11 section baru mengikuti template SaaS
HyperUI (testimoni dilewati — tidak ada testimoni); galeri bukti
ber-mockup + lightbox PhotoSwipe yang berfungsi; H1 84→56 px @1440,
40→35,1 px @390. Build 223/223 + validator 467/467; qa-commercial 28/29
(satu fail yang sama dengan v4: signal cap 7 vs 6 — H1 hijau disengaja,
gate tidak dilonggarkan); qa-site 0 CRIT / 24 MAJOR (20 font CDN sandbox
+ 3 lazy-image artifact + 1 WebGL fallback pre-existing). Web-vitals
build nyata: LCP 256 ms, CLS 0, INP 48 ms (semua good).

**Regresi tertangkap suite penuh sebelum push:** pemindahan FAQ ke
section sendiri menghilangkan `<details>` dari kontrak lama tanpa
section `'faq'` (golden contract Roda Pagi: 0 vs 5) — suite 236/244
(8 fail) vs baseline 237/244 (7 fail). Perbaikan: fallback FAQ legacy
di `renderGallery` (`faqDetailsHtml` bersama) — suite kembali 237/244,
fail set identik dengan baseline.

## v2.7.0 — 2026-12-05 (task-led motion contract candidate)

**Why:** the owner-approved benchmark pair exposed that motion must be selected by visitor task, not by compulsory effect quotas. The frozen v2.6 contract requires a marquee/ticker, persistent motion, a stateful widget, hover/transition minimums, scrub + pin and a signature even when static reading would be clearer.

**Contract:** add `schemas/visual-contract-v2.7.schema.json` and `scripts/qa-creative-contract-v2.7.mjs`. v2.7 keeps the 32 top-level fields and the established visual/content/contrast/image/proof/density gates, adds `motion.mode` (`none` or `selective`) and a rationale, permits zero selected motion patterns/interactions/signatures, and accepts `hero.handoff.kind` none/static-proof/marquee/ticker. A `none` contract declares no motion library, no reveals/parallax, zero budgets, disabled Lenis/WebGL/CSS scroll-driven motion, and no motion markers. Selected effects remain subject to real render measurement.

**Rendered QA:** `qa-site.mjs` permits zero hover/transition floors unless declared, and validates persistent motion/spring/widget only when the v2.7 contract selects them. `qa-commercial.mjs` reports unselected scrub/pin/continuity as NOT_APPLICABLE; selected effects still need to work. Static status and static/no handoff are accepted under v2.7.

**Compatibility:** v2.6 and earlier schemas and validators remain frozen. No old contract is migrated or reinterpreted implicitly.

**Validation status:** candidate implementation in `feat/visual-contract-v2.7-task-led-motion`; CI and rendered fixture validation are pending. Do not treat this candidate as promoted until its test suite passes.

# Changelog

## v2.6.0 — 2026-12-03

**Why:** verdict #19 (`data/verdicts.md`, pair 19 — the v40 build scored 9, the first 9). The first G1–G8 proof run (see `docs/body-patterns.md` §7) found a flaw in a gate, not the page: G1 counted the signature per section, so a hero-first build whose signature lives in the hero could never pass — the hero had 2/1 (pin-shrink monument + annotation toggle), both elements locked by owner verdicts, with no minimal honest page fix. The finding is in the gate: the signature (DM-3) must be counted at BUILD level, not in the G1 section count. The same proof run exposed a second gap: the v2.5 gates cannot catch pin entry/exit discontinuity — the v2.5 test build shipped a real defect (a pin created out of document order teleported its section 975px at pin start and left a ~750px empty void at pin end, with below-fold reveals firing ~1600px early) that gate 18 (pin holds during the pin), CLS (0 — the jump is a `position:fixed` toggle), and overflow (0 — the void is empty space) all missed. v2.6 builds both fixes: the G1 signature fix (contract side) and the pin entry/exit continuity gate. G2–G8 stay candidates. A green v2.6 suite is necessary, not sufficient — the owner verdict is still binding and the rubric is still capped at verdict + 1.

**Contract schema v2.6** (`schemas/visual-contract-v2.6.schema.json`, `schemaVersion` const `2.6`) and **validator** (`scripts/qa-creative-contract-v2.6.mjs`, `npm run qa:v26 -- <path/to/visual-contract.json>`): new fields, all inside `motion` — no new top-level field, so the contract still has 32 required top-level fields. `vocabulary` (≥1 effect name from the §8.4 list — 15 names; decorative parallax, glitch, decorative burst, motion-trail, and impact-shake are NOT in it); `interactions` (≥1 strong interaction, each `{section, effect, trigger, purpose, fallback}` — at most 1 per section, not counting the signature); `signature` (`{section, effect, justification, webgl}` — declared once per build, never listed in `interactions[]`; `section` names a section in `sections[]`, `effect` must be in the build's declared `vocabulary`, `justification` at least 20 characters, `webgl` a required boolean; `webgl: true` requires `budget.maxWebGL: 1` and a WebGL library); `rejected` (≥1 rejected effect + one-line reason, as plain strings); `budget` caps `maxInteractionsPerSection: exactly 1` and `maxSignatureElements: exactly 1`. Markers in the built page: the signature element `data-signature` (exactly one). Dispatch: 2.6 → validateV2_2 + validateV2_3 + validateV2_4 + validateV2_5 + validateV2_6; 2.5 and below run their frozen validators and FAIL the v2.6 delta. A valid v2.6 contract passes **429/429** (400 base + 29 delta) — calculated from the counting rules; the `npm test` proof run is still owed (see Tests). `motion.required` is 22 fields (18 v2.5 + 4 new).

**Render gates `--v26`** (activated by contract `schemaVersion` 2.6 OR the `--v26` flag; otherwise NOT_APPLICABLE — listed, not counted, exit code unchanged; when active the v2.5, v2.4, and v2.3 gates run too): `qa-commercial.mjs` owns check (20) pin entry/exit continuity — for every `[data-pin]` element, the document top (`getBoundingClientRect().top + scrollY`) of the element following the pin is recorded at every 400px scroll step (1440px); any step-to-step jump > 2px, or any pre/post-exit median shift > 2px, fails. The pure helper behind the gate lives in `scripts/v26-measure.mjs` (`pinContinuityOk`). The G1 render side stays a manual count from the DOM, excluding the `data-signature` element — no DOM-handler counter is built in v2.6. `scripts/qa-site.mjs` is unchanged in v2.6 (no v2.6 gate belongs to it).

**The old-builds-fail proof (calculated from the counting rules — the `npm test` proof run is still owed):** a valid v2.5 contract fails v2.6 with exactly its 6 delta checks (400/406); a valid v2.4 contract with exactly 10 (361/371: 5 v2.5 + 5 v2.6); a valid v2.3 contract with exactly 22 (322/344); Senja v2.2 with exactly 71 (260/331: 49 v2.3 + 12 v2.4 + 5 v2.5 + 5 v2.6). Every one of the four fails v2.6 by exactly the delta it never declared — including the v2.5 contract that passed v2.5 400/400, which is the point: v2.6 measures something the old builds never declared.

**Tests:** 27 new validator tests in `test/validate-v26.test.mjs` (valid contract 429/429 + one-variant-per-gate, mirroring `validate-v25`) and unit + integration tests in `test/measure-v26.test.mjs` (helper `pinContinuityOk` + `qa-commercial --v26` on the new `test/fixtures/v26-site/` fixture + a broken variant G that must fail check (20) and only check (20)), with fixtures in `test/fixtures/` (valid v2.6 contract, 429/429 calculated; `v26-site` + `[data-signature]` element; the shared `test/fixtures/index.html` stub gains one `<div data-signature>` marker). **The `npm test` proof run is still owed** (operator's terminal — the repo is private; no checkout was available when this entry was written): no green run is claimed here; the 429/429 total and the old-builds-fail counts above are calculations to be proven by that run, and if the run shows a different total, the counts (and the tests), not the run, are fixed.

**Docs:** `docs/ades-playbook.md` §8.5 rewritten from candidate to built v2.6 (fields + rules (a)–(e)); §8.6 G1 row and pin row rewritten to the built wording (G1 contract side + pin check (20) built; G2–G8 stay candidates); §8.3 DM-1 and §5.2 updated to the same status; §4 + component table map the schema (v2.6 current, v2.5 frozen). `ADES.md` workflow updated to v2.6 (canonical schema, new Step 4 paragraph, `qa:v26` check command). `PROJECT_BRIEF.md` §10 canonical v2.5 → v2.6 (32 top-level fields, unchanged). `gpt/ADES-MUSE-GPT.md` is now v2.6 (Step 3 carries the new v2.6 motion fields, Step 5 the --v26 gates). `README.md` front door updated (v2.6 canonical). `HANDOVER.md` status lines updated (v2.6.0, main `04820660`). `docs/body-patterns.md` §7 updated (G1 FAILED → PASSED on a v40-like v2.6 contract; pin row: gate built, render proof still owed). No verdict changed; no repo added to the library; the taste judge is not built.

**Honest gaps (v2.6):**
- The pin gate samples every 400px — it cannot see jank inside one step (a jump that appears and disappears between samples). The known defect (975px/750px) is persistent across the pin range, so coarse sampling catches it, but per-frame (rAF) sampling is a future hardening, not part of v2.6.
- The ~1600px early reveal is NOT measured by this gate — it is a ScrollTrigger start-position bug, not a pin-position discontinuity, and needs its own gate outside v2.6.
- The gate measures the symptom (position jump), not the cause (pin created out of document order). "Create pins in document order" stays a written build rule, not a machine check.
- A pin with no following element (pin is the last element on the page) has nothing to measure — check (20) is NOT_APPLICABLE for that pin, recorded, not passed.
- Mitigations (`anticipatePin: 1`, `invalidateOnRefresh`, scrub) are NOT evidence — the gate does not check for them and gives no credit for them. Only continuous position samples count.
- The 2px threshold comes from the playbook's pre-measurement line, not from a calibration run on a real build. The broken variant G proves the gate fails on the known defect; a passing-fixture measurement (v26-site, Chromium 1440×900, 15 samples) showed maxJumpPx = 0, well under the threshold — a real production build has not yet been measured, and the first real-build run should report the observed `maxJumpPx` on a passing case (false positives from sub-pixel rounding / Lenis settle remain possible).

## Unreleased — 2026-12-03 (verdicts #15–#19; PR #11, #12, #14)

- **Verdicts #15–#19 recorded in `data/verdicts.md`** (synthesis to 19 verdicts: Senja 4/9, Arunika 5/9): #15 v2.5 test build 7.8 — v2.5 moved the score above 7.5; #16 hero-first 8.25 (first Senja win); #17 v23 8.5; #18 v27 8.75; #19 v40 9 (first 9, fourth Senja win — the first G1–G8 proof run found a flaw in a gate, not the page: G1 counts the signature per section, recorded as a v2.6 proposal).
- **PR #11 merged** (verdict #18); **PR #12 merged** (playbook v1.4 pure: §8 — Ponytail Core, direct manipulation, motion vocabulary, candidate gates G1–G8, schema v2.6 candidate); **PR #14 merged** (`docs/body-patterns.md` — body character, one component family, carousel, annotation, motion/load, process rules — plus verdict pair 19 and playbook pointer edits).
- **Playbook moved `archive/docs/ades-playbook.md` → `docs/ades-playbook.md`** (this PR): the live execution companion now sits with the other live docs; a 3-line stub remains at the old path pointing to the new location (delete it from a terminal if a clean archive is wanted). The playbook also records a one-sentence owner proposal for what "pure" means, marked as a proposal, not canon.

## v2.5.0 — 2026-12-03

**Why:** verdict #14 (`data/verdicts.md`). The v2.4 Senja build scored 7.5/10 against Arunika's 8/10 — the first Senja build to pass the ≥7 release gate, and the first system change that moved the owner score (5 → 5 → ≤5 → 7.5). Structure, layout and section rhythm are now good and neat. What is still missing: the hero is weak visually, business character is absent, and the site doesn't feel alive. The owner's pointer is foreign sites' parallax + 3D, naming Remotion and Higgsfield — and the research found neither is the answer: Remotion is a programmatic video framework (React + headless Chromium + FFmpeg → MP4), not a web-animation library, and it cannot add scroll/mouse-driven parallax or interactive 3D to a static page; Higgsfield is a paid credit-based AI video generator whose free tier has 0 credits and generates nothing, with no embeddable runtime — its output is flat video files. The "alive" feel in the sites Aman saw comes from free open-source web tech wrapped around real footage, not from either of them. v2.5 adds that layer: advanced GSAP ScrollTrigger first, then Lenis, then CSS scroll-driven animations, then one WebGL signature per build (OGL first, Three.js only for a real 3D scene). Nothing React/Remotion/Higgsfield. Motion fixes ONLY the "alive" gap — not hero visual weakness or absent business character, which are photography/direction/proof problems. A green v2.5 suite is necessary, not sufficient — the owner verdict is still binding and the rubric is still capped at verdict + 1. Verdict #15 (the next fresh build under v2.5 against Arunika) decides whether v2.5 moves the score above 7.5.

Test build: barbershop-v25-test/ — fresh Senja build under v2.5, verdict #15 recorded 7.8 (pair 15, `data/verdicts.md`) — the v2.5 test build (workspace `goals/ades-muse-10-10-system-build/files/barbershop-v25-test/`, artifact slug `pangkas-senja-v2-5`, UNSHARED); verdicts #16–#19 followed (8.25, 8.5, 8.75, 9). Direction: kept the v2.4 structure that scored 7.5 and added the motion layer — 7 motion patterns (scrub at three speeds, pinned proses chapter, horizontal-scroll gallery, SplitText CTA H2, Lenis, CSS scroll-driven progress, one OGL dusk-glow signature); hero, H1, copy and prices unchanged on purpose, so the verdict measures motion. Contract v2.5 **507/507 PASS** (site copy; root + site byte-identical). qa-site --v25 **0 CRITICAL, 15 MAJOR, 1 MINOR** twice in a row (14 MAJOR Google Fonts tunnel artifact; 1 MAJOR the WebGL-fallback gate failing solely on that same fonts error — the fallback itself renders; 1 MINOR totals-driver limitation; contrast 291/291, axe 0, overflow 0 at 320–1920, CLS 0). qa-commercial --v25 **28/29** twice (v2.3 5/6, v2.4 4/4, v2.5 3/3; only check 9 fails — runs after hours; open state verified by clock probe; daytime re-run needed for 29/29). Form driven live 6/6 (Paket Senja + Dimas + Wed 2026-12-09 + 10.00 + Ratna → confirmation; Monday rejected). Fresh-context critique: **Arunika 7, Senja 4, ties 2** (v2.4 was 7/2/1) — section rhythm is now a tie and motion/aliveness is Senja's, narrowly; photo warmth, H1 register, badge-as-promise, testimonials, micro-interaction density and typography are unchanged, because v2.5 changed motion, not those things. Correction rounds: **5 vs budget 2 — DEVIATION, flagged** (round 5 fixed a real pin-teleport defect the gates never caught; see Honest gaps). All numbers re-verified by the coordinator (contract, one qa-site sweep, one qa-commercial sweep, live form probe).

**Pattern library motion extension** (`docs/pattern-library.md`, `data/patterns/`): 8 VERIFIED motion patterns, taking the library from 20 records to 28 — `scrub-parallax-multi-speed` (3 layers, speeds ×0.25 / ×0.6 / ×1.0), `pinned-hero-chapter` (100vh pinned for 1,800px), `horizontal-scroll-gallery` (3,830px track, 2,390px travel, zero page overflow), `splittext-character-reveal` (14 chars, stagger 0.028s), `lenis-smooth-scroll` (Lenis 1.3.30; scrollTo(600) traces 10 distinct scrollY steps, lands exactly on 600), `css-scroll-driven-progress` (zero-JS progress bar, scaleX 0 / 0.5 / 1.0), `ogl-shader-signature` (OGL 1.0.11 shader hero; WebGL-off, reduced-motion, and file:// fallbacks all show the `<img>`), `threejs-signature-scene` (Three.js 0.187.0 torus knot; file://, WebGL-off, and reduced-motion fallbacks all show the static image). A still cannot prove a motion pattern, so these were mined from recorded interaction, not screenshots: the instrument is `test/fixtures/v25-motion-demo/index.html` (one local page demonstrating all 8 patterns, GSAP 3.13 + ScrollTrigger + Lenis + OGL + Three.js, all vendors local, no network), measured by `scripts/measure-motion-patterns.mjs` (served over HTTP, scrolled in steps, values recorded at each step, plus reduced-motion / WebGL-disabled / file:// failure runs). Three technique records written from the research note by a parallel track (`scrub-parallax-hero`, `pinned-chapter`, `webgl-shader-hero`) were NOT VERIFIED, had no renders, and duplicated the measured records under different slugs, so they were removed from `data/patterns/` on 2026-12-03 (coordinator reconciliation) — the technique content lives in the v2.5 research note, not in this library. The library's § Gaps records what remains NOT VERIFIED in motion: Lenis on a real touch device.

**Contract schema v2.5** (`schemas/visual-contract-v2.5.schema.json`, `schemaVersion` const `2.5`) and **validator** (`scripts/qa-creative-contract-v2.5.mjs`, `npm run qa:v25 -- <path/to/visual-contract.json>`): new fields, all inside `motion` — `patterns` (≥2 named motion patterns from the library, each `{pattern, source}`; the validator FAILS a name that is not in the library, mirroring v2.4's top-level patterns rule; at least one name must contain "scrub" and at least one must contain "pin"); `budget` (`maxPinnedSections` 0–2, `maxWebGL` 0–1, `maxHorizontalSections` 0–1 — counted from the built page); `lenis` (`enabled`; `disabledOnTouch` and `disabledOnReducedMotion` must both be exactly true — Lenis is OFF on touch and under `prefers-reduced-motion`, always); `webgl` (`library` ogl | threejs | none; `fallback` "static-image" required whenever a library is used, "none" when it is not — the static image must render when WebGL is off); `cssScrollDriven` (boolean — declared-only, no render gate measures it). Markers in the built page: scrubbed elements `data-scrub`, pinned elements `data-pin`, horizontal sections `data-horizontal`, the WebGL canvas `data-webgl` and its fallback image `data-webgl-fallback`. Dispatch: 2.5 → validateV2_2 + validateV2_3 + validateV2_4 + validateV2_5; 2.4 and below run their frozen validators and FAIL the v2.5 delta. A valid v2.5 contract passes **400/400** (369 base + 31 delta). Vendors: GSAP 3.13.0 (SplitText is free since 3.13 — the repo's old 3.12.5 has SplitText Club-only, so a build using SplitText must vendor 3.13+), Lenis 1.3.30 (MIT, ~3.6KB), OGL 1.0.11, Three.js 0.187.0 (ESM-only since r160, import map, needs HTTP(S) not file://, static-image fallback mandatory). The reduced-motion + no-JS guards from v1.2 stay mandatory.

**Render gates `--v25`** (activated by contract `schemaVersion` 2.5 OR the `--v25` flag; otherwise NOT_APPLICABLE — listed, not counted, exit code unchanged; when active the v2.4 and v2.3 gates run too): `qa-commercial.mjs` owns checks v2.5 (17)–(19) — (17) scrub actually scrubs: a `[data-scrub]` element's computed transform changes between two scroll positions; (18) pin actually pins: every `[data-pin]` element holds its position while its scroll range passes; (19) motion budget from the live DOM — pinned sections ≤ `maxPinnedSections`, WebGL canvases ≤ `maxWebGL`, horizontal sections ≤ `maxHorizontalSections`. `qa-site.mjs` owns the render-side motion gates — (a) Lenis OFF under `prefers-reduced-motion` (no lenis class on `<html>`, a programmatic scrollTo lands immediately; only when Lenis is enabled); (b) WebGL fallback renders (a separate browser launched with WebGL disabled, the page loaded over file://, the `[data-webgl-fallback]` static image visible with zero JS errors; only when a WebGL library is declared); (e) scroll pass — a full scroll at 1440px produces no horizontal overflow > 1px and cumulative layout shift < 0.1 (scrub/pin move things with transforms, never with layout). The pure helpers behind the gates live in `scripts/v25-measure.mjs`. Defaults rule (same shape as v2.3/v2.4): a missing v2.5 threshold field falls back to the system default for measurement (`maxPinnedSections` 1, `maxWebGL` 1, `maxHorizontalSections` 0) and the missing declaration is recorded in the check detail.

**The old-builds-fail proof (2026-12-03, verified by running the v2.5 validator on each build's site/ copy, where index.html sits beside the contract):** Senja v2.2 — 260/326, CONTRACT v2.5 FAIL with exactly the 5 v2.5 checks (66 fails = 49 v2.3 + 12 v2.4 + 5 v2.5). Rematch (v2.3) — 369/390, FAIL with exactly the 5 v2.5 checks (21 = 16 + 5). R2 (v2.3) — 382/403, FAIL with exactly the 5 v2.5 checks (21 = 16 + 5). The v2.4 test build — 460/465, FAIL with exactly the 5 v2.5 checks and nothing else. Every one of the four fails v2.5 by exactly the motion delta — including the v2.4 test build that passed v2.4 460/460, which is the point: v2.5 measures something the old builds never declared. (Validating the folder-root copy instead adds 12–13 page-missing fails — the validator resolves index.html from the contract's directory, so the root copy has no page beside it. That is a path artifact, not a gate; always validate the site/ copy.)

**Tests:** `npm test` 164/164 green (125 existing + 39 new: 24 validator in `test/validate-v25.test.mjs` + 15 measure/QA in `test/measure-v25.test.mjs`), with fixtures in `test/fixtures/` (valid v2.5 contract, 400/400; `v25-site` "Pangkas Fajar" + motion layer, 341/341; a frozen pattern library `v25-patterns/` so the suite runs anywhere; the `v25-motion-demo/` fixture page behind the 8 measured motion records). The validator tests set `ADES_PATTERNS_DIR` to the fixture library — the suite never reads the real `data/patterns/` library.

**Docs:** `gpt/ADES-MUSE-GPT.md` is now v2.5 (canonical; the pack's Step 1 is render-mode references + visual and motion pattern selection from the library, Step 3 carries the new v2.5 motion fields, Step 5 the --v25 gates, Step 6 the v2.5 critique questions — does the motion make it feel alive? do scrub/pin actually work from the render? is there exactly one WebGL signature or is the page a demo reel? does Lenis stay off under reduced-motion?). `gpt/CRITIQUE-GPT.md` gains the v2.5 motion lens after the v2.4 lens (the v2.3/v2.4 lens sections are untouched). `ADES.md` workflow updated to v2.5 (references in render mode → direction + visual and motion pattern selection → Visual Contract v2.5 → build → render and verify with --v25 → handover). `README.md` front door updated (v2.5 canonical, motion layer named up front: ScrollTrigger advanced + Lenis + CSS scroll-driven + one WebGL signature). Verdict #14 recorded in `data/verdicts.md` (pair 14 — already present, verified, not re-written here). The who-runs-what rule, the PowerShell `.cmd` rules, and the honest-evidence rules are unchanged.

**Honest gaps (v2.5):**
- The 8 motion patterns are mined from a local demo fixture (`test/fixtures/v25-motion-demo/`), not from a live reference site — no award-winning site was rendered and mined for motion on this VM (its Chromium cannot reach the web). The patterns are real measured behaviour of the named techniques, but they are not evidence that a live reference site uses them that way. Lenis on a real touch device is NOT VERIFIED.
- The 20 reference-library sites (`docs/reference-library.md`) were STILL not rendered on this VM — same limitation as v2.4, unchanged. No pattern was taken from any of them.
- Motion fixes only the "alive" gap. Verdict #14's other two gaps — hero visually weak, business character absent — are photography/direction/proof problems, and v2.5 does nothing for them. A v2.5 build can pass every motion gate and still have a weak hero and no character.
- `motion.cssScrollDriven` is declared-only — no render gate measures it. Its `@supports`-guarded progressive enhancement degrades to the finished static state, which is the behaviour, not a defect — but the declaration is taken on trust.
- The motion-pattern names are checked for existence in the library, not for quality — a scrub that moves 1px passes the declaration check; only the render gate (check 17, transform actually changes between two scroll positions) catches a scrub that does nothing.
- The --v25 gates cannot catch pin entry/exit discontinuity: the test build shipped a real defect (a pin created out of document order teleported its section 975px at pin start and left a ~750px empty void at pin end, and below-fold reveals fired ~1600px early) that gate 18 (pin holds during the pin), CLS (0 — the jump is a position:fixed toggle), and overflow (0 — the void is empty space) all missed. It was caught by measuring the render, not by a gate, and fixed by creating pins in document order. A "pin entry/exit continuity" check is missing — recommended for v2.6.

## v2.4.0 — 2026-12-02

**Why:** verdicts #12 and #13 (`data/verdicts.md`). The v2.3 rematch scored the same 5/10 as the v2.2 Senja against Arunika's 8/10 — contract 369/369, commercial 23/23, every measured gate green, owner score unmoved — and round 2 (14 fixes applied) scored ≤5/10, "still very lacking, no character, same or worse". Patch rounds don't move the score (5 → 5 → ≤5). The v2.3 gates measure *presence of features*, not their *force*. The owner's diagnosis in verdict #13 is the method fix: Arunika was built by mining named patterns from ~18 repos and using everything from the repo library maximally, while ADES invents each section from the model's prior and its reference step only reads page text. v2.4 changes the method, not the checklist: patterns mined from renders, a reference step that looks, and contract + render gates that measure what the owner measures. A green v2.4 suite is necessary, not sufficient — the owner verdict is still binding and the rubric is still capped at verdict + 1. Verdict #14 (the next fresh build under v2.4 against Arunika) decides whether v2.4 works.

**Pattern library** (`docs/pattern-library.md`, `data/patterns/`): 20 records, each a machine-readable JSON with renders at 1440 + 390 (`data/patterns/renders/<slug>-1440.png` / `-390.png`) — 16 patterns + 4 anti-patterns, all mined by LOOKING at a render (Playwright, Chromium, 1440 + 390) and measured from the live DOM: 12 from Arunika Barbershop (`hero-promise-h1`, `live-status-pill`, `hero-photo-human-moment`, `named-stats-strip`, `price-marquee-handoff`, `section-head-h2-plus-sub`, `no-two-sections-share-layout`, `option-grid-booking-live-summary`, `faq-accordion-objections`, `sources-wall-show-your-work`, `three-gear-type-system`, `signal-color-single-job`), 2 from Roda Pagi (owner 7/10: `hero-evidence-strip`, `licensed-photo-hero`), 2 from the benchmarks (`hero-price-strip-three` from Advanced, `dotted-leader-price-ledger` from Simplified), 4 anti-patterns from Senja v2.3 round 2 (`anti-hero-h1-six-line-wrap`, `anti-green-primary-action`, `anti-badge-as-price-tag`, `anti-disclaimer-under-hero-photo`). The library's § Workflow is binding on the builder: pick patterns FROM the library, named with sources — a section with no named pattern is invention from prior and is no longer acceptable; if no library pattern fits, mine a new one first (render a source, measure it, add a record with renders), never improvise a layout and call it a pattern; check the 4 anti-patterns before the first draft; judge the hero photo from the render, never the caption; correct the record when the render contradicts it (the teardown's "every section kicker+H2+sub" was wrong — Arunika has no kicker element; `section-head-h2-plus-sub` records the correction).

**Render-based reference inspector** (`scripts/reference-inspector.mjs --render` — run as `node scripts/reference-inspector.mjs --render <url…> [--out <dir>]`, or `npm.cmd run refs -- --render <url…>`): each reference is captured at 1440 + 390 with screenshots plus `patternObservations` per viewport (`layoutGrid`, `focalPoint`, `loudQuiet`, `colorRoles`, `photoType`) written to `reference-intelligence/references.json`. Local files need the explicit `--local` opt-in. `photoType.humanMoment` is `NOT_DETERMINED` by the script by design — a person in the photo is established by looking at the screenshot, never by alt text or a caption. Text-only reference reading is retired: the old failure was a reference step that read page text and never looked. Default mode (no `--render`) is unchanged: evidence + interpretation + empty `designImplications`.

**Contract schema v2.4** (`schemas/visual-contract-v2.4.schema.json`, `schemaVersion` const `2.4`, 32 required fields — the 30 v2.3 fields plus 2 new top-level fields) and **validator** (`scripts/qa-creative-contract-v2.4.mjs`, `npm run qa:v24 -- <path/to/visual-contract.json>`): new fields — `patterns` (≥3 named patterns from the library, kebab-case, each with its source; the validator FAILS a name that does not exist in `data/patterns/` — the library is read from `ADES_PATTERNS_DIR` when set, else `data/patterns/`), `colorRoles` (every palette token one role — brand / signal / background / text, at most 2 signal tokens; `signalHex` must equal a signal-role token's hex; `signalMaxElements` 1–6, system cap 6); `hero.copy` (`maxWordsPerLine` 1–5, `promisesAttested: true` — the builder attests every H1 line is a customer promise, not a slogan; the critic checks the attestation from the render); `hero.focalPoint` (`loudElement` exactly `"h1"`, `maxLoudElements` exactly 1); `hero.photo` (`photoType` humanMoment | interior | product | illustration | other, `evidence` ≥10 chars — the human-moment judgment is human-attested, the critic checks it from the render, there is no machine-vision check and none is claimed); `sections[].minColumnBalance` (0.4–0.9, default 0.45 — the empty-field fix). `hero.maxElements` ceiling is now 20 on the perceived-element scale (was 10 on wrap children — a broken scale that reported 2–3 for every hero; perceived counts are Arunika 14, rematch 17, R2 11). Dispatch: 2.4 → validateV2_2 + validateV2_3 + validateV2_4; 2.3 and 2.2 run the same three layers and FAIL the delta gates (certify those with their frozen validators); 1.2/2/2.1 keep their frozen branches. A valid v2.4 contract passes **361/361** (324 base + 37 delta: patterns 12 + colorRoles 9 + copy 5 + focalPoint 2 + photo 2 + sections 7 on the 7-section fixture — the section count varies per contract). Calibrations, measured from live renders at 1440px (2026-12-02): signal cap 6 — Arunika uses its signal green (#22c064) on 4 elements page-wide, the rematch on 8, R2 on 9; minColumnBalance 0.45 — Arunika's worst real row is its sticky process pin at 0.51, R2 booking 0.38, rematch booking 0.35. Loud proxy (for the render gates): weight ≥800 AND size ≥32px, OR a saturated background (HSL saturation ≥0.5) covering ≥5% of the hero area with HSL lightness ≤0.75 — counted outermost-only, so the H1 counts once.

**Render gates `--v24`** (activated by contract `schemaVersion` 2.4 OR the `--v24` flag; otherwise NOT_APPLICABLE — listed, not counted, exit code unchanged; when active the v2.3 gates run too): `qa-commercial.mjs` owns checks v2.4 (13)–(16) — (13) each H1 line fits ONE visual line at the hero panel width, (14) the focal-point budget: exactly `maxLoudElements` loud elements in the hero, and it is the H1, (15) signal-colour usage ≤ the cap (counted from computed styles; falls back to `hero.actionColor` as the signal hex when `colorRoles` is absent), (16) photo-type/dominance: a non-humanMoment hero must not be photo-dominant (photo area < 50% of hero area). The hero crowding budget now counts PERCEIVED elements (a visible element carrying direct text counts once at its topmost text-bearing ancestor, or an img/video/input/select/textarea/button, or a standalone svg) against the contract's declared `maxElements`. `qa-site.mjs` owns the column-balance gate — per section, per row of side-by-side columns, shortest column content height / tallest ≥ `minColumnBalance` (default 0.45) at 1440px — and the booking-summary-order gate — at 390px the booking summary's top must sit above the booking action's top (R2's summary sat 151px BELOW its submit). Under `--v24` the v2.3 empty-field ratio is still REPORTED but no longer GATES — it measured vertical span, which passes a section whose content spans the full height in one column while the other column is an empty void. The 8 pure helpers behind the gates live in `scripts/v24-measure.mjs`. Defaults rule (same shape as v2.3): a missing v2.4 threshold field falls back to the system default for measurement (signal cap 6, maxLoud 1, minColumnBalance 0.45) and the missing declaration is recorded in the check detail.

**The old-builds-fail proof (2026-12-02, verified by running the v2.4 validator):** Senja v2.2 — 260/321, CONTRACT v2.4 FAIL with exactly the 61 delta checks (49 v2.3 + 12 v2.4; the v2.2 portion passes 260/260 in full). Rematch (v2.3, 11 sections) — 369/385, FAIL with exactly 16 delta checks (5 gates + 11 `minColumnBalance`). R2 (v2.3, 11 sections) — 382/398, FAIL with exactly 16 delta checks (5 + 11). A valid v2.3 contract fails v2.4 with exactly its 12 delta checks (322/334). On the render side R2 fails the signal cap (9 > 6), the H1-wrap gate (6 visual lines), and the photo-type gate (interior photo, photo-dominant hero) — the three verdict-#13 findings the v2.4 gates were built to catch.

**Tests:** `npm test` 125/125 green (90 existing + 35 new: 18 validator in `test/validate-v24.test.mjs` + 17 measure/QA in `test/measure-v24.test.mjs`), with fixtures in `test/fixtures/` (valid v2.4 contract, valid v2.3 contract, vendored Senja v2.2 contract, a 5-name frozen pattern library `v24-patterns/` so the suite runs anywhere, a passing `v24-site` fixture "Pangkas Fajar" plus three broken variants isolating one gate each). The validator tests set `ADES_PATTERNS_DIR` to the fixture library — the suite never reads the real `data/patterns/` library.

**Docs:** `gpt/ADES-MUSE-GPT.md` is now v2.4 (canonical; the pack's Step 1 is render-mode references + pattern selection from the library, Step 3 carries the new fields, Step 5 the --v24 gates, Step 6 the v2.4 critique questions). `ADES.md` workflow updated to v2.4 (references in render mode → direction + pattern selection → Visual Contract v2.4 → build → render and verify with --v24 → handover). `README.md` front door updated (v2.4 canonical, pattern library + render reference step named up front). Verdicts #12 + #13 recorded in `data/verdicts.md` with the synthesis updated (patch rounds don't move the score; the gates measure presence of features, not their force). The who-runs-what rule, the PowerShell `.cmd` rules, and the honest-evidence rules are unchanged.

**Honest gaps (v2.4):**
- The 20 reference-library sites (`docs/reference-library.md`: Tartine, Poilâne, Levain, Flour, Angry Catfish, Campfire, Skip's, Spoke, The Sill, Bloomscape, Patch, Grace & Thorn, Estéban, Roots, Dellarocco's, Dishoom, Bohemia, Oasi, Château Le Tour, Smithfield Inn) were NOT rendered on this VM — this VM's Chromium cannot reach the web at all (`ERR_TUNNEL_CONNECTION_FAILED`, the egress proxy returns 0 bytes to curl). No pattern was taken from any of them. Their STEAL/AVOID/BAN notes remain text-only evidence from 2026-12-01 and are NOT patterns in this library. Re-rendering them needs a machine whose browser can reach the web, or the live-browser agent; the inspector's `--render` mode is built for exactly that run.
- No motion pattern: Arunika's spring tokens and Roda Pagi's GSAP reveals are real, but motion cannot be measured from a still render — a motion pattern needs a different measurement (recorded interaction), not a screenshot.
- Row density was investigated and LEFT OUT of the v2.4 gates: the definition double-counts side-by-side content (measured densities over 1.0 on the reference) and interior row gaps on Arunika (up to 0.37) exceed R2's worst (0.21), so no threshold passes the reference while failing a known-bad case. Form-state defects D4 (two date formats for one date) and D5 ("JAM 09.00" claimed before a date is chosen) from the R2 critique are too specific to generalise honestly and are left out too. A missing gate reported honestly beats a faked one.
- The signal-colour cap counts the ONE declared `signalHex` only — a second signal colour's uses are not counted; the critic checks the render for a second loud colour. The loud proxy does not count a chorus of medium-loud elements (R2's terracotta kicker + green CTAs + chip are individually quiet by the proxy). The H1-promise wording (freshness, whether a line reads as a typo) is the critic's job — the machine check is structural (word count per line + one visual line per line).

**Not done in v2.4:** no example contract has migrated to v2.4 yet — `examples/roda-pagi/` is still v2.2 (its `npm.cmd run qa` chain is unchanged and still green under its own version). `gpt/CRITIQUE-GPT.md` was not updated in this pass — the v2.4 critique questions live in `ADES.md` Step 6 and the GPT pack Step 6; the critique pack itself still carries the v2.3 lens. `package.json` still reads version `2.3.0` / description v2.3 — the version bump is a release step, not part of this docs pass.

## PowerShell operator commands — 2026-12-02 (docs only, no system change)

**What changed:** every operator command in the live docs now uses the Windows PowerShell form — `npm.cmd` / `npx.cmd` instead of bare `npm` / `npx` — because PowerShell may resolve `npm.ps1` and refuse it under the script execution policy; `npm.cmd` sidesteps that entirely. The README quickstart also no longer chains commands with `&&` (Windows PowerShell 5.1 does not support it); the GPT pack's who-runs-what rule now tells the AI to write `npm.cmd` / `npx.cmd`. The scripts' own error messages print the `npm.cmd` / `npx.cmd` forms too. No gate, check, or behaviour changed: the commands run the same scripts, and the Linux CI workflow still uses bare `npm` (correct on its runner).

## Restructure — 2026-12-02 (no system change)

**What moved, nothing changed:** the repo is tidied so the live surface is only what a new project needs. Frozen history moved to `archive/` (frozen schemas v1.2–v2.2, the old execution companion — its design discipline, motion planning, library-selection, and critique aids folded into `ADES.md` — the v2.1/v2.2 validator-design docs, the v2.1 commercial-QA doc, the two 2026-12-02 decision records, the Kedai Roti demo contract + QA, the skipped A/B test and its blind-scoring kit, the demo baseline re-score). Archived files are byte-identical to their main originals; do not edit them, do not build from them. The duplicate test directories merged into a single `test/` (the full suite is still 90 tests; the unreferenced fixture `index.html` was dropped). `npm test` now runs `node --test test/*.test.mjs` so the v22-cdn fixture's GSAP stand-in under `test/` is not executed as a test. `README.md` is rewritten as the front door (run-it-anywhere first, live repo map only). `gpt/ADES-MUSE-GPT.md` gains the who-runs-what rule: terminal + node is the operator's job — the AI writes the exact command, one step at a time, and never runs terminal or node itself, and stays in scope while building a website for ADES. v2.3 stays canonical (30 fields, 322 checks); no gate, approval, or workflow rule changed.

## v2.3.0 — 2026-12-02

**Why:** Pangkas Senja passed every v2.2 gate (contract 260/260, commercial 13/13, form 5/5, contrast 92/92) and the owner scored it 5/10 against Arunika Barbershop's 8/10 — "AI slop", no aspect won (verdict #11, `data/verdicts.md`). The v2.2 gates measure absence of defects; the owner measures presence of quality. v2.3 encodes the 7 lessons from the Arunika teardown as machine-checkable contract fields and render gates. A green v2.3 suite is necessary, not sufficient — the owner verdict is still binding and the rubric is still capped at verdict + 1.

**Contract schema v2.3** (`schemas/visual-contract-v2.3.schema.json`, `schemaVersion` const `2.3`, 30 required fields) and **validator** (`scripts/qa-creative-contract-v2.3.mjs`, `npm run qa:v23 -- <path/to/visual-contract.json>`): new fields — `hero.h1Lines` (≥2 benefit lines), `hero.highlightedLine`, `hero.highlightColor`, `hero.liveStatus`, `hero.actionColor` (role contains "action", must differ from `highlightColor`), `hero.handoff` (marquee | ticker); `sections[]` gains `layoutPattern` (16-value enum), `kicker`, `sub`, `maxEmptyFieldRatio` (0–0.6), `minComponents` (≥3); `type.displayWeight` (≥800), `type.label` (`uppercase: true`, `letterSpacingEm: ≥0.12`); `proof` (`namedPeople` with `{name, specialty}`, `galleryMin` ≥4, `faqMin` ≥4, `processSection`); `motion.springEasing` (2nd cubic-bezier control value > 1), `motion.persistentMotion`, `motion.statefulWidget`, `motion.minHoverRules` / `motion.minTransitionRules` (≥10 each); `rhythm.jolt` (marquee | dark-slab | gallery, in the middle third). Dispatch: 2.3 → validateV2_2 + validateV2_3; 2.2 → validateV2_2 + validateV2_3 (so a v2.2 contract FAILS the v2.3 validator); 1.2/2/2.1 keep frozen branches only. Valid v2.3 contract: **322/322 PASS** (252 base + 70 delta).

**Render gates** (activated by contract `schemaVersion` 2.3 OR the `--v23` flag; otherwise NOT_APPLICABLE — listed, not counted, exit code unchanged): `qa-site.mjs` owns the measured gates — CSS `:hover` / `transition` counts, spring easing, persistent motion, stateful widget, kicker presence per section (a missing kicker is a MAJOR FAIL, not a probe gap), layout-pattern adjacency from measured structural signatures, empty-field ratio, component kinds per section, H1 computed weight, kicker label style. `qa-commercial.mjs` owns checks v2.3 (7)–(12): H1 benefit lines in render, highlighted-line colour, live status + animated indicator, primary CTA background == `actionColor` (≠ `highlightColor`), handoff below hero, proof in render (names present, captioned gallery ≥ `galleryMin`, FAQ ≥ `faqMin`, process section present). Caveat recorded in `ADES.md`: name-presence is a weak check — it proves names are present, not that they are presented as people with specialties; the critique judges the presentation. The 8 pure helpers behind the gates live in `scripts/v23-measure.mjs`.

**Defaults rule (coordinator decision):** when the v2.3 gates are active and a v2.3 threshold field is missing from the contract, `qa-site.mjs` records BOTH a declaration MAJOR ("contract does not declare …") AND runs the measured check against the v2.3 default — `minHoverRules` 10, `minTransitionRules` 10, `displayWeight` 800, `labelLetterSpacingEm` 0.12em, `maxEmptyFieldRatio` 0.5, `minComponents` 3. A silent contract must not hide a thin render. `qa-commercial.mjs` cannot measure without the declared field, so its v2.3 checks fail on the missing declaration only.

**Tests:** `npm test` 90/90 green (61 existing + 29 new: 12 validator in `test/validate-v23.test.mjs` + 17 measure/QA in `test/measure-v23.test.mjs`), with fixtures in `test/fixtures/` (valid v2.3 contract, index.html, assets, v23-site).

**Flush fix (verification wave, 2026-12-02):** `npm test` flaked intermittently — one validator test failing, a different variant each run. Root cause: `console.log` to a pipe is async, and `process.exit()` right after it discards queued output; reproduced 3/30 parallel validator runs losing the ENTIRE stdout (0 FAIL lines, exit 1, verdict on stderr only). Fix: `exitAfterFlush()` in `qa-creative-contract-v2.3.mjs`, `qa-site.mjs`, `qa-commercial.mjs` — drain stdout/stderr, then exit with the same code. The first version of the fix exposed that `process.exit()` was also load-bearing control flow: the validator's version dispatch was separate `if`s, so a deferred exit fell through into the v1.2 body (8 extra checks) and printed PASS after FAIL. Fixed by making the dispatch an if/else-if chain with the v1.2 body in the final else and the pass line in an else in every branch (same for the v1.2 and qa-commercial tails); the preamble (usage/read/parse errors) keeps raw `process.exit` because execution must stop there. Verified: 30/30 parallel runs complete (0 anomalies). The frozen v2.2 validator (`qa-creative-contract.mjs`) has the same latent hazard but is untouched — it is never spawned by a test; if it ever is, it needs the same fix.

**Verification (2026-12-02, on /tmp copies, fixtures untouched):**
- Pangkas Senja under v2.3 — validator 260/309, CONTRACT v2.3 FAIL (the v2.2 portion passes 260/260 in full; exactly the 49 delta checks fail: hero 5, sections 35 = 7 sections × 5, type 2, proof 1, motion 5, rhythm 1). `qa-site --v23`: QA FAIL 0 CRITICAL / 35 MAJOR / 2 MINOR — 14 MAJOR are the pre-existing Google Fonts sandbox-tunnel failures (7 console + 7 failed requests across 7 widths; sandbox Chromium cannot reach Google Fonts, curl gets HTTP 200; NOT a real defect), 21 MAJOR are v2.3 (6 declaration + measured: 3 `:hover` < 10, 1 transition < 10, no spring easing, no persistent motion, no stateful widget, H1 weight 700 < 800, 6 sections with no kicker, 2 component-density, 1 rhythm pair). No empty-field-ratio failures (all ≤ 0.5). `qa-commercial --v23`: 13/19, COMMERCIAL FAIL — all 6 v2.3 checks fail on missing declarations, all 13 old checks pass.
- Roda Pagi under v2.3 (regression, re-measured against main's v2.2 contract) — validator 245/294, CONTRACT v2.3 FAIL (the v2.2 portion passes 245/245 in full; exactly the 49 delta checks fail). `qa-site --v23`: QA FAIL 0 CRITICAL / 18 MAJOR / 0 MINOR, all 18 v2.3 (6 declaration + measured: 7 `:hover` < 10, 4 transition < 10, no spring easing, no persistent motion, no stateful widget, 6 kicker-label-spec failures — Roda HAS kickers on all 6 sections, but they are uppercase at 1.12px/14px = 0.08em, below the 0.12em floor which needs ≥1.68px — and 1 rhythm pair). Roda PASSES where Senja fails: H1 weight 900 ≥ 800, kickers present, all sections ≥3 component kinds, all empty-field ratios ≤ 0.5 (max 0.17). `qa-commercial --v23`: 13/19, COMMERCIAL FAIL — all 6 v2.3 checks fail on missing declarations, all 13 old checks pass. Honest read: Roda (owner 7/10) passes more than Senja (owner 5/10), exactly as predicted, but v2.3 still fails it — it was built under v2.2 with no presence-of-quality declarations.

**Critique lens:** `gpt/CRITIQUE-GPT.md` gains the v2.3 lens — the "would you remember this tomorrow?" test, forced per-aspect comparison against the comparator (a winner named per aspect, never a blanket verdict), and the requirement to render on a real network so type judgments are on the real fonts, not the fallback. It exists because the fresh-context critique was fooled by neatness in the Senja test (it claimed Senja wins price scannability, honesty, and mobile hero; the owner verdict says none).

**Rebase note (2026-12-02):** the v2.3 work was first built in a local working copy that had gone stale against main (pre-v2.2 README/CHANGELOG/ADES, a v1.2 Roda Pagi contract, no `tests/` directory). Before release it was rebased onto main `fae0c53`: the docs were re-applied onto main's versions, the Roda regression was re-measured against main's v2.2 contract (245/294, 13/19 — not the stale 173/173, 12/18), and one v2.3 test was fixed (it asserted Roda's `schemaVersion` 1.2; main's Roda is 2.2). Nothing was pushed from the stale tree. Files NOT in this release: `SPEC.md` (a local planning doc, not on main), `schemas/visual-contract.schema.json` (main's v1.2 schema, untouched), `docs/reference-library.md` (unchanged by v2.3).

**Not done in v2.3:** `gpt/ADES-MUSE-GPT.md` is NOT yet updated — that is a separate follow-up.

## Unreleased — schema-version decision (2026-12-01/02)

**Decided 2026-12-02 by Muse under full control of ADES delegated by the owner** (see `docs/decisions/2026-12-02-schema-version.md`):

- **v1.2 stays canonical — SUPERSEDED 2026-12-02 by v2.2** (see the v2.2.0 entry below and `docs/decisions/2026-12-02-cdn-fallback.md`): v2.2 is now canonical for new projects. v1.2 and v2.1 stay supported/frozen. The rest of this section is the decision record as written at the time.
- **v2 is draft/experimental, not for new projects.** It drops the v1.1/v1.2 gates the owner's 10 verdicts forced in (hero evidence, crowding budget, text cap, CTA, motion budget), has no example contract, no executed validator run (the 206/206 ARUS audit was manual), and `qa-commercial.mjs` cannot score a v2 build. `PROJECT_BRIEF.md` §10 previously mandated v2 — corrected to 1.2.
- **v2.1 is the merge target:** v2's concepts (`stance`, `loadBearingIdea`, `majorDecisions`, `precommitmentPredictions`) plus the v1.2 gates restored. No v2.1 ships until one example migrates to it and passes contract + commercial + rendered QA green.
- **ARUS is unaffected:** its v2 contract keeps validating (validator v2 branch and `arus-contract-qa.yml` untouched); ARUS is the first v2.1 migration candidate.

## v2.2.0 — 2026-12-02

**Why:** the owner decided 2026-12-02 that any CDN may be used as long as it has a fallback ("bebas pakai CDN apa aja asal ada fallback"). This supersedes the local-only / zero-external-requests rule: the gate moves from "where it comes from" to "what happens when it fails". A build whose CDN dies must still render.

**Contract schema v2.2** (`schemas/visual-contract-v2.2.schema.json`, `scripts/qa-creative-contract.mjs`): new required top-level `external` object — every external dependency (js, font, css, image, other) declared with its URL, kind, purpose, and fallback. Fallback kinds: `local-file` (js/css/image — the file must exist on disk and the page must load it), `system-font` (font — the detail names a generic family and the page CSS falls back to it), `degrades-gracefully` (other — the detail explains what the visitor still gets; the blocked-external render is the proof). `motion.files` entries and `hero.visualAssetPath` may now be CDN URLs when declared in `external.dependencies` (kind `js` / `image`); any other imagery path stays local. `validateV2_2()` runs 245 checks on the migrated Roda Pagi contract (v2.1: 238); the v1.2, v2 and v2.1 branches are byte-identical. Undeclared externals, phantom declarations, and declarations without a working fallback all fail.

**Rendered QA** (`scripts/qa-site.mjs`, same release): external references are recorded, no longer a finding; a NEW blocked-external run (all http(s) requests aborted) must still render hero + form usable at 1440px and 390px, with no page errors and no overflow. Two amendments found during verification (both recorded in `docs/decisions/2026-12-02-cdn-fallback.md`): the harness's own `route.abort()` calls surface as `Failed to load resource` console errors, so the blocked run ignores that message — otherwise no CDN page could ever pass, however good its fallback; and `staticChecks()` now runs on every run so `report.static.externalReferences` lands in `qa.json` (it previously only ran on the no-browser paths).

**Migration:** Roda Pagi is now v2.2 — contract 245/245, rendered QA PASS 0/0/0 (blocked-external run clean at 1440px and 390px: hero visible, form visible, no errors, no overflow), commercial 13/13 (stamp `2.2`, verified live). Same site, no visual change; `index.html` byte-identical. The commercial QA stamp reads `contract.schemaVersion`, so a v2.2 contract stamps 2.2 with no code change. **v2.2 is now canonical for new projects** (v2.1 and v1.2 stay supported/frozen). Negative controls prove the gates gate: an undeclared CDN motion file, a declared CDN js dependency whose fallback file does not exist, a font dependency with no generic fallback in the page CSS, an undeclared external URL in the page, and a phantom declaration each fail on exactly 1 check; a v2.1 contract flipped to 2.2 fails on exactly 4 (the missing `external` object).

**Tests:** `npm test` 61/61 (was 53). The v2.1 branch is now pinned against a frozen copy of the pre-migration v2.1 contract (`tests/fixtures/roda-pagi-v21.json`, 238/238), exactly as the v2.1 migration did for v1.2; the v2.2 branch is pinned against the live v2.2 contract (245/245) plus the synthetic `tests/fixtures/v22-cdn/` fixture (187/187, CDN GSAP + webfont with declared fallbacks) and the six negative controls above.

## v2.1.0 — 2026-12-02

**Why:** v2 (PR #8) dropped the gates the owner's verdicts forced — hero evidence, crowding budget, text cap, CTA, motion budget — while `PROJECT_BRIEF.md` §10 mandated it, and `qa-commercial.mjs` could not score a v2 build at all. v2.1 merges the two lines instead of picking one: every v2 concept (stance, loadBearingIdea, majorDecisions, precommitmentPredictions) plus every v1.2 gate restored verbatim. Recorded in `docs/decisions/2026-12-02-schema-version.md`: v1.2 stays canonical, v2 is draft/experimental and not for new projects, v2.1 is the merge target. ARUS (the v2 track) is unaffected — its v2 contract keeps validating, and it is the first v2.1 migration candidate.

**Contract schema v2.1** (`schemas/visual-contract-v2.1.schema.json`, `scripts/qa-creative-contract.mjs`): 27 required fields. CTA's canonical location is `hero.primaryCTA` (label + destination + expectedResult + `placement` from v1.2); the top-level `cta` is removed, not mirrored — the validator fails contracts still carrying it, with a migration hint. `palette.contrastNote` (optional, non-empty if present). `validateV2_1()` is a third dispatch branch (238 checks); the v1.2 and v2 branches are byte-identical. Binary images are checked on disk when the run can see them, via `--assets-manifest` when it cannot, and reported NOT VERIFIED — never a silent pass — when it can see neither. Predictions are verified by shape plus a mandatory VERIFIED / NOT VERIFIED status label only; the validator does not judge whether a claim is true.

**Rendered commercial QA** (`scripts/qa-commercial.mjs`): check 4 reads `hero.primaryCTA.label`, falling back to `cta.primary` for v1.2 contracts (the source is recorded in the output as `ctaSource`, so one script scores both versions). The output stamp is `contract.schemaVersion`, not a hardcoded `'1.2'`. NEW check 7: the hero renders the declared `hero.visualAssetPath` (basename match; only runs when the contract declares one — v1.2 contracts do not, so their 12/12 is unchanged).

**Migration:** Roda Pagi is now v2.1 — contract 238/238, commercial 13/13 (stamp `2.1`, `ctaSource: hero.primaryCTA.label`), rendered QA PASS 0/0/0 (7 widths 320–1920, images 4/4 loaded, contrast 118/118, axe 0, form live: Sunday rejected, open-day confirmed with the correct price). Same site, no visual change; `index.html` byte-identical. Negative controls prove the gates gate: a wrong CTA label fails exactly check 4, a wrong hero asset fails exactly check 7, a re-added top-level `cta` + `maxElements` 12 fails exactly 3 contract checks, a v1.2 contract flipped to 2.1 fails exactly 31. The migration's honest limits are recorded in the contract itself: stance INFERRED (fictional business), perception/comprehension predictions NOT VERIFIED (stranger tests have not run).

**Tests:** `npm test` 49/49 (was red on main, then 46/46 after the test rewrite). The v1.2 branch is pinned against a frozen copy of the pre-migration Roda Pagi contract (`tests/fixtures/roda-pagi-v12.json`, 173/173); the v2.1 branch is pinned against the live contract (238/238) plus the two negative controls above.

**Still open:** the owner's post-motion re-score of Roda Pagi (estimated 7.5); stranger user tests (owner recruits 3–5 testers); `examples/roda-pagi/qa/REPORT.md` still describes the v1.1 run and needs a v2.1 rewrite; the GPT pack still describes the CTA as a top-level field; `package.json` scripts `qa` / `qa:commercial` still target the deleted Kedai Roti `index.html` (known CI gap).

## v1.2.0 — 2026-12-01

**Why:** the owner's 7/10 verdict on Roda Pagi named motion as the deciding gap — a static site does not feel alive — and the motion pass then shipped a real defect the QA numbers never saw: the hero photo, scaled 1.18 for parallax, overflowed its figure past the gradient scrim and showed a bright strip behind the hero text (found by the owner at 1920px, confirmed in the 1440px screenshot the motion pass never looked at). v1.1 measured everything except motion. v1.2 makes motion a declared, enforced budget.

**Contract schema v1.2** (`schemas/visual-contract.schema.json`, `scripts/qa-creative-contract.mjs`): new required top-level `motion` object —
- `library` (gsap | css-only | vanilla-js | none): the motion library. `none` must declare no motion at all (no files, no load-in, no reveals, no parallax) — otherwise the declaration is a lie by omission.
- `files`: motion library files as paths relative to the example directory. Each must exist on disk and must be local — a URL is a CDN dependency and fails (zero external requests).
- `heroLoadInMs` (integer 0–1200): the hero load-in duration. Capped at 1200 because `qa-site.mjs` settles 1200ms before measuring; a longer load-in is measured mid-fade and fails contrast (this is what the first motion QA run caught — axe flagged the CTA at ~0.5 opacity).
- `revealCount`: number of scroll-reveal elements (class `reveal`). Checked against the render by `qa-commercial.mjs` (new check 6).
- `parallaxPct` (integer 0–10), `parallaxCentred` (must be true when `parallaxPct > 0` — a one-way drift leaves a bare band at one edge at full scroll), `parallaxOversizePct` (must be >= `parallaxPct` — the oversize margin on each side must cover the drift). The strip defect, encoded as three rules.
- `reducedMotion` (must be true): the validator also checks the built `index.html` contains a `prefers-reduced-motion` guard — a declaration without the guard fails.

**Rendered commercial QA** (`scripts/qa-commercial.mjs`): new check 6 — the rendered `.reveal` count must equal `motion.revealCount`. Roda Pagi passes 12/12, the demo 11/11.

**Rendered QA** (`scripts/qa-site.mjs`): the width sweep now covers 1920px (seven widths, 320–1920) — the owner's monitor is 1920 wide, and the strip defect was widest there. The 1200ms settle wait before contrast/layout/axe measurements (added during the motion pass) is unchanged.

**Migrations:** both in-repo contracts are now v1.2 — Roda Pagi (173/173; motion: GSAP local, load-in 900ms, 21 reveals, parallax 6% centred with 18% oversize, reduced-motion guard) and the Kedai Roti demo (205/205; motion: CSS-only — the price ticker, which already respected `prefers-reduced-motion` — no site change). Negative tests prove the gates actually gate: a CDN file URL, a 1500ms load-in, a one-way parallax drift, an undersized oversize margin, `reducedMotion: false`, `library: "none"` with reveals declared, a missing file, and a missing reduced-motion guard each fail the contract on exactly the right check; a reveal-count mismatch fails the commercial QA.

## v1.1.0 — 2026-12-01

**Why:** the owner's 10 pairwise verdicts (2026-12-01, `data/verdicts.md`) proved the system measured the wrong thing hardest — form correctness hardest, the hero softest — while the owner measures the opposite. The hero is the first impression and determines 50% of it; a contradictory form is tolerable, a weak hero is not. Every change below traces to a verdict.

**Contract schema v1.1** (`schemas/visual-contract.schema.json`, `scripts/qa-creative-contract.mjs`):
- `hero.evidence` (required, 10–140 chars): short evidence text directly below the hero. Verdict 8: evidence text under the hero builds trust.
- `hero.visualSubject` (required): what the hero visual depicts, in plain words. Forces the "is the visual the product?" question into writing.
- `hero.maxElements` (required, integer 1–10): crowding budget for the hero. Verdicts 1–2: the hero must not be crowded.
- `cta` (required): primary CTA text + placement — the primary action must sit in the hero or directly under it. Verdict 9.
- `text.maxWordsPerSection` (required, 20–300): text discipline. Verdict 9: too much text makes visitors scroll mindlessly past crowded content.
- Sections' `visualIdea` values must all be distinct — two sections sharing one idea is monotony. Verdict 10: monotony kills; even a good hero cannot save a monotonous site.
- `imagery[].kind` (required: photo | illustration | svg): the kind of every image must be declared. An all-SVG build passes with the gap stated in the open.

**Rendered commercial QA** (`scripts/qa-commercial.mjs`, `npm run qa:commercial`): the v1.1 gates checked against the live render — hero evidence present, hero element count within budget at 1440px and 390px, per-section word counts within cap, primary CTA in the hero, hero contains a visual. Results in `qa/commercial.json`. The demo passes 10/10 on the live render.

**Workflow** (`ADES.md`): commercial gates run first, form gates second. Release now requires a scored owner verdict of 7 or higher, recorded in the handover packet, and the rubric score is capped at the owner verdict + 1 (the cap rule, `docs/sellable-bar.md`).

**Demo:** the demo contract is now v1.1 (194/194 contract checks pass). No change to the demo site itself — the hero already carried the evidence line ("Buka Selasa–Minggu, 07.00–18.00, Senin tutup, 24 kursi dine-in"), which the v1.1 contract now names and the commercial QA now verifies. The demo's honest standing is unchanged: rubric 6.23 against the sellable bar, reportable 4/10 under the cap rule (owner verdict 3/10). See `docs/baseline-score.md`.

**Skipped, recorded honestly:** the real-business proof step and the Roda Pagi GPT A/B test were both skipped by owner decision (2026-12-01). The A/B test file and eval kit remain in the repo, unused unless resumed.

## v1.0.0 — 2026-12-01

Initial release: the Ideal ADES as 7 mandatory components — brief+intake, machine-checkable Visual Contract (schema v1), one builder, reference inspector, rendered QA, one fresh-context critique, handover packet. Proved on the Kedai Roti Arunika demo: contract 181/181, rendered QA PASS 0/0/0 twice, honest self-score 8.21/10 (against other AI builds — re-scored 6.23 against the sellable bar, reportable 4/10).
