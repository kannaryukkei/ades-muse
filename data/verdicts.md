# Owner pairwise verdicts

**Purpose:** the taste data the system learns from. Each pair is two builds the owner has seen. The owner picks a winner and writes one sentence for why. These verdicts train the future judge (Fase 2 of the roadmap) and settle "which direction is better" with evidence instead of argument.

**How to fill it in:** open both builds, pick the one you would show to a paying client, write the winner and one sentence. One sentence is enough — "warmer", "the prices are easier to find", "the hero feels like a real shop" is a complete verdict.

**Status:** 11 of 11 recorded — complete 2026-12-02.

## Pair 1 — Laundry Ceria: build 1 vs build 2 (OS build)
- A: build 1 — aqua-sunshine, illustration-led hero (web artifact, slug `laundry-ceria`)
- B: build 2 — the OS build (web artifact, slug `laundry-ceria-web-studio`)
- Winner: **A (build 1)** — recorded 2026-12-01 ~19:38 WIB
- Why (owner's words): jauh lebih banyak animasi, responsivitas dan interaktivitasnya menang jauh; hero section-nya nggak terlalu crowded; color composition-nya juga lebih masuk daripada yang satunya.

## Pair 2 — Laundry Ceria: build 1 vs build 3 (price-as-hero)
- A: build 1 — aqua-sunshine, illustration-led hero (web artifact, slug `laundry-ceria`)
- B: build 3 — lever-proof build, price as hero (web artifact, slug `laundry-ceria-bukti-lever`)
- Winner: **A (build 1)** — recorded 2026-12-01 ~19:41 WIB
- Why (owner's words): hero B masih terlalu crowded, lebih tidak responsif dan interaktif; plus B: fitur kalkulator dan layout keseluruhan yang tidak monoton; tapi overall A masih menang, dan tidak ada gambar juga jadinya minus (untuk B).

## Pair 3 — Laundry Ceria: build 1 vs Nota Ceria
- A: build 1 — aqua-sunshine, illustration-led hero (web artifact, slug `laundry-ceria`)
- B: Nota Ceria — receipt/ledger direction, 752-line single HTML (file `laundry-ceria-muse.html`)
- Winner: **A (build 1)** — recorded 2026-12-01 ~19:43 WIB
- Why (owner's words): karakter lebih kuat, banyak gambar, responsif dan interaktif, banyak animasi dan efek.

## Pair 4 — Kedai Roti Arunika: ADES-Muse demo vs Core benchmark
- A: ADES-Muse demo — dark pine + amber, giant 07.00, price ticker (`examples/kedai-roti-arunika/index.html` in this repo)
- B: Core benchmark build — cream/brown/rust, price ledger (`~/workspace/ades-three-repo-audit/benchmark/core/index.html`)
- Winner: **B (Core benchmark)** — recorded 2026-12-01 ~19:54 WIB
- Why (owner's words): visual hierarchy lebih kuat, ada ilustrasi walau kecil-kecilan, penataan/layout lebih tertata sehingga alur baca lebih jelas.

## Pair 5 — Kedai Roti Arunika: ADES-Muse demo vs Advanced benchmark
- A: ADES-Muse demo (`examples/kedai-roti-arunika/index.html`)
- B: Advanced benchmark build — strongest hero, sunrise shopfront SVG (`~/workspace/ades-three-repo-audit/benchmark/advanced/index.html`)
- Winner: **B (Advanced benchmark)** — recorded 2026-12-01 ~19:57 WIB
- Why (owner's words): dari hero, layout, color palette/composition, ilustrasi, dan pengalaman keseluruhan, menang jauh.

## Pair 6 — Kedai Roti Arunika: ADES-Muse demo vs Simplified benchmark
- A: ADES-Muse demo (`examples/kedai-roti-arunika/index.html`)
- B: Simplified benchmark build — best section rhythm, dotted-leader ledger (`~/workspace/ades-three-repo-audit/benchmark/simplified/index.html`)
- Winner: **B (Simplified benchmark)** — recorded 2026-12-01 ~20:00 WIB
- Why (owner's words): copywriting terutama di header tiap section, serta layouting dan ritme sectionnya menang jauh sehingga memberikan pengalaman keseluruhan website lebih natural.

## Pair 7 — Sela Botanika: R2 vs R3
- A: R2 "Ruang Hening" — warm cream/clay/bark/sage, photo hero, planner (local verification copy `~/workspace/sela-botanika-r2-local/index.html`)
- B: R3 "Ruang Hening, Final" — lean-test build (web artifact, slug `sela-botanika`)
- Winner: **B (R3)** — recorded 2026-12-01 ~20:03 WIB
- Why (owner's words): color composition, hero section, ritme section secara keseluruhan lebih natural secara pengelompokannya, tetapi terlalu banyak teks.

## Pair 8 — Warmth test: Sela R2 vs Laundry Ceria build 1
- A: Sela R2 — warm palette, photo-led (see pair 7)
- B: Laundry Ceria build 1 — aqua-sunshine, illustration-led (slug `laundry-ceria`)
- Question: which one feels warmer and more like a real business you would trust?
- Winner: **B (Laundry Ceria build 1)** — recorded 2026-12-01 ~20:08 WIB
- Why (owner's words): lagi-lagi hero section penentunya, serta ada semacam evidence text singkat-singkat tepat di bawah hero sehingga terasa terpercaya; sejatinya A tidak kalah di situ, tetapi karena terlalu banyak teks orang cenderung bahkan tidak sempat untuk mengenal webnya, tapi langsung di-scroll mindlessly sedangkan isinya terlalu crowded, itu yang ditakutkan.

## Pair 9 — Kedai Roti Arunika: Core benchmark vs Advanced benchmark
- A: Core benchmark build (best form, Monday rejected)
- B: Advanced benchmark build (strongest hero, Monday self-contradiction)
- Question: which failure matters less to you — a plain hero or a form that contradicts itself?
- Winner: **B (Advanced benchmark)** — recorded 2026-12-01 ~20:12 WIB
- Why (owner's words): ini bahkan bukan pertanyaan — jelas lebih pilih form yang kontradiksi; hero adalah first impression pengunjung web, itu menentukan 50% impression web terhadap web kita, jadi sangat krusial; sedangkan form itu sekadar teknis, bisa diperbaiki kapan saja; asal hero menggugah, form bisa ditolerir.

## Pair 10 — The system test: Kedai Roti demo vs Sela R3
- A: Kedai Roti demo — the system's boldest direction (dark pine + amber)
- B: Sela R3 — the system's warmest direction (cream/clay/sage, photo-led)
- Question: which direction would you rather the system produce more of?
- Winner: **A (Kedai Roti demo)** — recorded 2026-12-01 ~20:16 WIB
- Why (owner's words): B terlalu monoton; sejatinya A juga kurang banget karena web kurang menggambarkan karakter bisnis, tetapi daripada arah yang terlalu monoton ini sedikit lebih baik; hero yang bagus akan menyelamatkan keseluruhan web ini, tetapi untuk B tidak begitu, karena walau heronya bagus, kalau monoton seperti itu pengunjung tidak akan betah.

---

## Pair 11 — The system test: Pangkas Senja vs Arunika Barbershop
- A: Pangkas Senja — fictional barbershop, Yogyakarta, navy + terracotta, Space Grotesk + Inter, ADES v2.2 build (workspace `goals/ades-muse-10-10-system-build/files/barbershop-test/`, web artifact slug `pangkas-senja`)
- B: Arunika Barbershop — single-file build, charcoal + amber, Archivo, built by the owner with 18 reference repos (`~/workspace/user/files/Arunika_Barbershop.html`)
- Winner: **B (Arunika)** — recorded 2026-12-02 07:08 WIB
- Score: **Pangkas Senja 5/10, Arunika 8/10. Pangkas Senja FAILS the ≥7 release gate. System rubric capped at verdict + 1 = 6.**
- Why (owner's words, verbatim): "secara skor sih gitu, tapi sejatinya jaraknya bak langit dan bumi, gaada satupun aspen Arunika yang kalah dari Pangkas Senja, rasanya lu slacking off pas ngebuat Pangkas Senja ini. dari hero, section rythme, typography, micro interaction, semua diborong Arunika, sedangkan Pangkas Senja terasa seperti AI Slop lainnya."
- Teardown (measured from code + live renders, `qa/TEARDOWN.md`): **Hero** — Arunika H1 68.8px/900/ALL-CAPS, 3 benefit lines + live-status pill + green WhatsApp CTA + 3 named stats + warm photo + floating badge + amber marquee; Senja H1 is BIGGER (84px) but weight 700, sentence-case mood line, and its biggest element is a time (09.00), not a benefit. **Rhythm** — Arunika 11 blocks, no two sharing a layout, every section kicker+H2+sub; Senja 7 sections, 3 bone in a row, no kickers anywhere. **Typography** — Arunika 3 gears (Archivo 500–900 + Narrow labels, tracking −.02 to .3em); Senja 2 weights, no labels. **Micro-interaction (counted from CSS)** — Arunika 31 `:hover` / 34 transitions / 32 buttons + booking option grids + FAQ accordion + marquee; Senja 3 `:hover` / 1 transition / 3 buttons, one motion idea repeated 25×. **Proof vacuum** — the honesty rule left Senja with no testimonials, names, gallery, or FAQ; the fix is honest proof (named barbers with specialties, captioned gallery, FAQ answering real objections, a process section), not invented proof. **Decision density** — Arunika 1,798 lines / ~20 named patterns vs Senja ~600 lines, one idea per section. And the verdict overrides the fresh-context critique on every aspect: the critique had claimed Senja wins price scannability, honesty, and mobile hero — the owner says none. The critique layer was fooled by neatness too.
- The hard finding: every ADES gate was green (contract 260/260, commercial 13/13, form 5/5, contrast 92/92, axe 0, 0 overflow, blocked-external clean) and the build still reads as AI slop. The gates measure what is easy to measure — absence of defects — not what the owner measures. This verdict is what v2.3 is built on.

---

## Recorded verdicts (fill in as pairs are judged)

1. **Pair 1 (2026-12-01): build 1 beats the OS build.** Animation, responsiveness and interactivity far better; hero less crowded; color composition better. Confirms the owner's 2026-11-20 verdict.
2. **Pair 2 (2026-12-01): build 1 beats the lever-proof build.** B's hero too crowded, less responsive/interactive; B's pluses: calculator feature, non-monotonous layout; B's minus: no images. A wins overall.
3. **Pair 3 (2026-12-01): build 1 beats Nota Ceria.** Stronger character, many images, responsive and interactive, lots of animation and effects.
4. **Pair 4 (2026-12-01): Core benchmark beats the ADES-Muse demo.** Stronger visual hierarchy, has illustrations even if small, more organized layout so the reading flow is clearer. First loss for the demo — bold distinctiveness lost to hierarchy and readability.
5. **Pair 5 (2026-12-01): Advanced benchmark beats the ADES-Muse demo.** Hero, layout, color palette/composition, illustrations, overall experience — wins by far. Second loss for the demo.
6. **Pair 6 (2026-12-01): Simplified benchmark beats the ADES-Muse demo.** Copywriting, especially section headers, plus layout and section rhythm win by far — the overall experience feels more natural. Third loss for the demo: 0/3 against the benchmark builds.
7. **Pair 7 (2026-12-01): Sela R3 beats Sela R2.** Color composition, hero section, overall section rhythm more natural in its grouping — but too much text.
8. **Pair 8 (2026-12-01): Laundry build 1 beats Sela R2 (warmth test).** The hero decides again, plus short evidence text right below the hero makes it feel trustworthy. A is not actually worse there — but too much text means people never get to know the site, they just scroll mindlessly while the content is too crowded. That is the fear.
9. **Pair 9 (2026-12-01): Advanced beats Core.** Not even a question: a contradictory form is tolerable, a weak hero is not. The hero is the first impression and determines 50% of the impression; the form is just technical and can be fixed anytime — as long as the hero is compelling, the form can be tolerated.
10. **Pair 10 (2026-12-01): Kedai Roti demo beats Sela R3.** B is too monotonous; A is also very lacking because the site barely captures the business's character — but it is slightly better than an overly monotonous direction. A good hero saves the whole site; for B it does not, because even with a good hero, monotony means visitors will not stay.

---

11. **Pair 11 (2026-12-02): Arunika beats Pangkas Senja 8–5.** Every ADES v2.2 gate was green and the build still reads as AI slop: hero, section rhythm, typography, micro-interaction — Arunika sweeps them all. The verdict overrides the fresh-context critique on every aspect. Pangkas Senja FAILS the ≥7 release gate; rubric capped at 6. This verdict is what v2.3 is built on.

## What the 11 verdicts teach (synthesis, 2026-12-02)

Win/loss record: Laundry build 1: 4/4. Advanced benchmark: 2/2. Core: 1/2. Simplified: 1/1. Sela R3: 1/2. Kedai Roti demo: 1/4. Sela R2: 0/2. Nota Ceria, OS build, lever-proof build: 0/1 each. Pangkas Senja: 0/1. Arunika Barbershop: 1/1.

**What verdict 11 adds (2026-12-02):** v2.2 did invert the priority — commercial gates first, form gates second — and a build still passed everything and scored 5/10. The problem was deeper than priority: the gates measured absence of defects, and a defect-free build can still be slop. Verdict 11 is the proof, and v2.3 is the answer: hero benefit lines with a highlight and a live status, an action colour distinct from the accent, a handoff below the hero, kickers on every section, a three-gear type system, honest proof without invention, a micro-interaction budget counted from the CSS, and a jolt in the middle of the page — all declared in the contract and all measured in the render. The teardown numbers are the new floor: a build with 3 `:hover` rules and no kicker anywhere must fail before the owner ever sees it. And the verdict also convicts the critique layer: the fresh-context critique claimed Senja wins three aspects and the owner says none, so the critique gets a new lens too (the "would you remember this tomorrow?" test, forced per-aspect comparison, render on a real network — see `gpt/CRITIQUE-GPT.md`).

The owner's taste rules, in his own terms:

1. **The hero decides.** First impression is 50% of the impression. A good hero saves the whole site; a weak hero cannot be saved by anything else.
2. **The hero must not be crowded.** An uncrowded hero wins; a crowded hero loses.
3. **Short evidence text right below the hero builds trust.** It makes the business feel real.
4. **Imagery is mandatory.** Sites with images/illustrations beat imageless ones; no images is a minus.
5. **Alive beats static.** Animation, responsiveness, and interactivity — the feeling that the site responds — win.
6. **Character over template.** The site must capture the business's character. The demo failed at this too — it only failed less than monotony.
7. **Monotony is the killer.** Even a good hero cannot save a monotonous site; visitors will not stay.
8. **Copywriting + rhythm = natural.** Section headers and section rhythm are what make a site feel natural, not polished.
9. **Too much text kills.** People scroll mindlessly past crowded content without ever getting to know the site.
10. **Form correctness is technical and tolerable; the hero is not negotiable.** A contradictory form can be fixed anytime. A weak hero cannot be tolerated.

What this means for the system: the QA that the system runs today measures form correctness hardest and the hero softest. The owner measures the opposite. Contract v1.1 and QA v2 (Fase 3) must invert that: hero quality, imagery presence, text discipline, and monotony checks become the hard gates; form edge states stay, but as a lower gate.
