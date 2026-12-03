# Owner pairwise verdicts

**Purpose:** the taste data the system learns from. Each pair is two builds the owner has seen. The owner picks a winner and writes one sentence for why. These verdicts train the future judge (Fase 2 of the roadmap) and settle "which direction is better" with evidence instead of argument.

**How to fill it in:** open both builds, pick the one you would show to a paying client, write the winner and one sentence. One sentence is enough — "warmer", "the prices are easier to find", "the hero feels like a real shop" is a complete verdict.

**Status:** 19 of 19 recorded — complete 2026-12-03.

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

## Pair 12 — The system test, round 2: Pangkas Senja v2.3 rematch vs Arunika Barbershop
- A: Pangkas Senja v2.3 rematch — same brief and photos as pair 11, rebuilt under v2.3 (workspace `goals/ades-muse-10-10-system-build/files/barbershop-rematch-v23/`, web artifact slug `pangkas-senja-v2-3`)
- B: Arunika Barbershop — single-file build, charcoal + amber, Archivo, built by the owner with 18 reference repos (`~/workspace/user/files/Arunika_Barbershop.html`)
- Winner: **B (Arunika)** — recorded 2026-12-02 22:04 WIB
- Score: **Pangkas Senja v2.3 rematch 5/10, Arunika 8/10. Same score as the v2.2 Senja. v2.3 FAILED the test. Pangkas Senja FAILS the ≥7 release gate. System rubric capped at verdict + 1 = 6.**
- Why (owner's words, verbatim): "kalo Arunika 8, berarti ini 5 bro, layoutnya jelek terutama di bagian booking, visual hierarchy hancur, typography basic, micro-interaction cenderung monoton, tidak variatif, secara keseluruhan website terasa tidak punya karakter, color composition juga ga masuk kombinasinya"
- His six criticisms: **Layout** — bad overall, worst in the booking section. **Visual hierarchy** — destroyed. **Typography** — basic. **Micro-interaction** — monotonous, not varied. **Character** — the site has none. **Color composition** — the combination doesn't work.
- The system got more correct, not better: contract 369/369, commercial 23/23, every measured gate green — and the owner score did not move. Two versions, same brief, same photos, same comparator — 260/260 then 369/369 — same 5/10. The gates measure presence of features, not their force.
- Critique vs verdict (the critique layer was wrong again, on two points): the fresh-context critique (qa/CRITIQUE.md) scored Arunika 7, Senja 1 and was right on the direction ("v2.3 fixed the v2.2 failure modes, not the cause") — but it called the option-grid booking the best interaction on the page, and the owner calls the booking layout the worst part of the site; and it said the colour scheme was the one thing you'd remember tomorrow, and the owner says the color composition doesn't work. The critique is not a reliable proxy for the owner verdict. The owner verdict is the only binding measure — confirmed again.
- Two system findings for a possible v2.4 (from the critique, still untested against a verdict at the time): the empty-field gate measures vertical span, not column balance; maxElements counts wrap children (2), not perceived elements (~10). Two new findings from this verdict (untested): booking layout / visual hierarchy is not measured by any gate; color composition (whether a palette's combination works) is not measured by any gate.

---

## Pair 13 — The system test, round 3: Pangkas Senja v2.3 round 2 vs Arunika Barbershop
- A: Pangkas Senja v2.3 round 2 — all 14 fixes from the rematch teardown applied (workspace `goals/ades-muse-10-10-system-build/files/barbershop-rematch-v23-r2/`, web artifact slug `pangkas-senja-v2-3-r2`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **B (Arunika)** — recorded 2026-12-02 22:31 WIB
- Score: **no numeric score given. Owner judgment: still very lacking, character still absent, not much different from the rematch or even worse; elements too crowded and messy. R2 ≤ 5/10 (the rematch was 5/10). FAILS the ≥7 release gate.**
- Why (owner's words, verbatim): "jujur masih kurang banget bro secara karakter masih gaada, mungkin karena Arunika kemarin dia ngegunain seluruh resource yang ada deh, dia nyari referensi, ngegunain semua dari repo library semaksimal mungkin, dll. ini jatuhnya ga beda jauh sama sebelumnya, atau bahkan lebih jelek bisa dibilang, penataan elemennya masih terlalu ramai dan terasa berantakan, coba lu liat lagi arunika deh, pasti beda jauh, apalagi dari hero sectionnya terutama."
- His diagnosis: Arunika used all available resources — searched references, used everything from the repo library maximally. Confirmed by re-looking at Arunika: its CSS documents the mined patterns by name (daisyUI component tokens, shadcn-style patterns, motiondivision spring easing, Magic UI marquee) and the page carries a "Dibangun Dengan" wall listing its sources. The ADES reference step reads page text only (no renders) and ADES has no component/pattern library — the builder invents each section from the model's prior while Arunika's builder assembled named, proven patterns. The hypothesis holds.
- Hero comparison (Arunika vs Senja R2, from the 1440px renders): **Photo** — Arunika is a human moment (barber + client, faces, warm skin, shallow focus), you feel the service; Senja is an empty, cluttered, filtered interior (chairs, checkered floor, mirrors, shelves), you see a room — no person, no character. **H1** — Arunika is 3 promises, each one visual line ("POTONG RAPI. / TANPA ANTRE. / HARGA JELAS."); Senja is 3 slogans wrapping to 6 visual lines in the 45% panel, and "JAMMU" reads as a typo of *jamu*. **Focal point** — Arunika has one loud thing (the H1) and everything else quiet (pill → H1 → sub → CTAs → meta, separated by a border-top); Senja has many loud things (terracotta kicker + 6-line H1 + evidence run-on + green CTAs + badge chip + caption + half-cut sun band at the fold) — crowded is not the count, it is that nothing is quiet. **Photo + copy** — Arunika's photo fades into the background with a gradient, one continuous surface; Senja's photo is a rounded frame with a terracotta top border next to a panel, two boxes side by side. **Badge** — Arunika's badge is proof on the photo ("Kursi selalu siap di jam booking"); Senja's badge is a price tag in the panel (PAKET SENJA Rp95.000) that repeats the price instead of adding proof. **Stats** — Arunika names + explains each one (Rp35rb / 45 mnt / Andi, Bimo, Reza, each with a big number and a one-line explanation); Senja runs the facts together with dots ("Sejak 2019 · 4 kursi · 3 barber · ..."), no labels, no numbers emphasized. **Green** — Arunika uses green twice (WhatsApp CTA + live dot), it means "WhatsApp/live", amber is the brand; Senja uses green as the primary action colour on ~10 buttons, a fourth voice fighting navy + terracotta + bone. **Disclaimer** — Arunika has none in the hero; Senja's caption under the photo confesses it is a licensed illustration, not the shop — honest, but it punctures the hero.
- What this decides: patch rounds do not move the score (5 → 5 → ≤5). The fix round also introduced new MAJOR defects (critique D1–D5, mostly booking-summary layout) — fixing measured defects without taste adds complexity, not quality. The gap is the method, not the execution: the system needs a pattern library mined from real sites (with renders) and a reference step that looks, not just reads — or the Senja experiment stops here.

---

## Pair 14 — The v2.4 test: Pangkas Senja v2.4 vs Arunika Barbershop
- A: Pangkas Senja v2.4 — "Senja yang bisa dilihat kerjanya" (workspace `goals/ades-muse-10-10-system-build/files/barbershop-v24-test/`, web artifact slug `pangkas-senja-v2-4`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **B (Arunika)** — recorded 2026-12-03 00:54 WIB
- Score: **A 7.5/10 vs B 8/10 (Arunika not re-scored this sitting; 8/10 stands from pairs 11–13). PASSES the ≥7 release gate — the first Senja build to do so. v2.4 WORKS: the owner score moved 5 → 7.5.**
- Why (owner's words, verbatim): "jujur Pangkas Senja v2.4 ini bisa gw nilai sekitar di 7.5, struktur keseluruhannya mulai bagus dan rapih dari layout dan rythme sectionnya, tapi hero masih lemah terutama secara visual, website masih kekurangan karakter bisnis, dan terakhir, overall ga kerasa 'hidup' aja websitenya. kayak suatu website yang bagus/udah ok tapi ada yang kurang gitu. kalo web-web diluar negeri itu mereka udah ngadopsi parallax + 3d gitu bro jadi terasa sangat hidup."
- What moved it: the structure — layout and section rhythm are now good and neat (the v2.4 pattern library + render-based reference step). What is still missing: (1) the hero is still weak, especially visually; (2) the site still lacks business character; (3) overall it doesn't feel alive. His pointer: foreign sites have adopted parallax + 3D and feel very alive; he named Remotion and Higgsfield as the tools he has heard of and asked Muse to research both on GitHub and in the browser.
- What this decides: v2.4 works — the first system change that moved the owner score (5 → 5 → ≤5 → 7.5). The pattern-library hypothesis is confirmed for structure/rhythm. The remaining gap is no longer structure but life: hero visual force, business character, and motion (parallax + 3D). The critique scoreboard (Arunika 7, Senja 2, ties 1) again underrates the build against the owner verdict (7.5 vs 8) — the critique is directionally right but compresses the gap; the owner verdict stays the only binding measure.

---

## Pair 15 — The v2.5 test: Pangkas Senja v2.5 vs Arunika Barbershop
- A: Pangkas Senja v2.5 — v2.4 structure + motion layer (workspace `goals/ades-muse-10-10-system-build/files/barbershop-v25-test/`, web artifact slug `pangkas-senja-v2-5`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **B (Arunika)** — recorded 2026-12-03 02:24 WIB
- Score: **A 7.8/10 vs B 8/10 (Arunika not re-scored this sitting; 8/10 stands from pairs 11–13). PASSES the ≥7 release gate. v2.5 moved the score +0.3 (7.5 → 7.8) — the smallest move yet from a system version (v2.4 moved +2.5).**
- Why (owner's words, verbatim): "naik jadi 7.8 karena micro interactionnya gw suka, tapi section hero lagi-lagi jadi penghambat sih bro, masih terlalu biasa aja gitu, harusnya visualnya yang lebih kuat, dan website masih belum punya karakter yang beneran niche, artinya masing-masing komponen website dari foto, ilustrasi, typography, color composition, layout, dll masih belum cukup harmonis sehingga leave a lasting impression, selebihnya udah ok sih"
- What moved it: the micro-interactions (owner likes them). What is still missing: (1) the hero is AGAIN the bottleneck — still too ordinary, its visuals should be stronger; (2) the site still lacks a truly niche character — photos, illustrations, typography, color composition, layout, etc. are still not harmonious enough to leave a lasting impression. The rest is OK.
- What this decides: v2.5 works, but weakly (+0.3). Motion fixed the "alive" gap as designed (micro-interactions are what the owner names), but the hero is now the wall across three straight verdicts (#13/#14/#15 all name it) and character/harmony is the remaining gap — a taste/direction problem, not a gates problem. The version-to-version moves are diminishing (v2.3: 0, v2.4: +2.5, v2.5: +0.3): each new gate layer buys less. The critique scoreboard (Arunika 7, Senja 4, ties 2) again underrates the build against the owner verdict (7.8 vs 8) — directionally right, compresses the gap. The next frontier is the hero itself (visual force) + niche character/harmony — a creative-direction experiment, not another correctness gate. (The v2.6 pin-continuity gate from the round-5 finding is a small system fix that can ride along.)

---

## Pair 16 — The hero-first test: Pangkas Senja hero-test vs Arunika Barbershop
- A: Pangkas Senja hero-first / character test — hero-first direction, NOT a new system version (system stays v2.5; workspace `goals/ades-muse-10-10-system-build/files/barbershop-hero-test/`, web artifact slug `pangkas-senja-hero`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **A (Pangkas Senja)** — FIRST SENJA WIN — recorded 2026-12-03 03:57 WIB
- Score: **A 8.25/10 vs B 8/10 (Arunika not re-scored this sitting; 8/10 stands from pairs 11–13). PASSES the ≥7 release gate. Hero force + character moved the score +0.45 (7.8 → 8.25).**
- Why (owner's words, verbatim): "ini 8,25 pantas sih, jujur itu perkembangan yang nyata, cuma gw bingung itu fungsi lingkaran kuning yang bisa gerak di hero apaan? nambah karakter nggak, nambah norak iya. secara keseluruhan gw suka website ini dibanding Arunika sih, karena Arunika masih banyak layout yang berulang seperti layout 3 kotak di satu section misalnya, sedangkan ini nggak ada. tapi ruang untuk perkembangan masih sangat lebar, dari segi UI/UX dan design, kita masih bisa banyak berkembang."
- What moved it: the hero-first direction + the "literal golden hour" character + layout variety — he likes this site overall more than Arunika, because Arunika repeats layouts (e.g. 3 boxes in one section) while this build has none. The welcome lands (face + smile + fear-answering H1).
- What failed: the sun disc — the signature element itself. The owner doesn't understand what the moving yellow circle in the hero is FOR; it adds tacky (norak), NOT character. The signature failed even as the build won.
- What is still missing: lots of room to grow in UI/UX and design (his words) — the next frontier is UI/UX + design depth, not more gates. Character is now diagnosed as a photography problem, not a system problem (blue uniform vs gold; gallery from three continents; legible foreign brand text "Kazitu"/"TWSUN" in photos).
- What this decides: hero-first direction works (+0.45) and Senja beats Arunika for the first time. The critique scoreboard (Arunika 5, Senja 8, ties 2) AGREED with the owner this time — the first alignment — though the critic itself doubted its own board (three of Senja's wins are aspects the build designed to win; photo/colour/character/trust stay Arunika's, narrowly). The lesson that survives: a signature element must EARN its place — motion for its own sake reads as tacky to the owner, however well it is engineered. The next iteration should remove or radically rethink the sun disc, and attack the photography problem + UI/UX depth.

---

## Pair 17 — The hero-arc test: Pangkas Senja v23 vs Arunika Barbershop
- A: Pangkas Senja v23 — the hero-test build after the sun-disc rethink arc: unslop redline, grounded annotation anchors, simplified hero, flat gold, marquee removed, gallery end fixed, fitted wordmark with pin-free rise (workspace `workspace/migration/senja-v17/`, web artifact slug `pangkas-senja-hero-v23`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **A (Pangkas Senja)** — SECOND SENJA WIN — recorded 2026-12-03 ~06:22 WIB
- Score: **A 8.5/10 vs B 8/10 (Arunika not re-scored this sitting; 8/10 stands from pairs 11–13). PASSES the ≥7 release gate. The hero arc moved the score +0.25 (8.25 → 8.5) — the highest Senja score yet.**
- Why (owner's words, verbatim): "mantap sempurna bro, gw rate website ini 8,5 secara keseluruhan, hero bisa lebih kuat, dan terlalu banyak pengulangan micro-interaction, serta layout/ritme section keseluruhan yang terasa 'template'."
- What moved it: the hero arc itself — sun disc removed outright; annotation anchors grounded to real visible points (an annotation whose target is not visible in the photo deleted, not faked); hero simplified to one statement + one subline + two buttons + one proof strip; gold underlines and divider lines removed (flat gold kept); the unreadable moving marquee deleted; the gallery end fixed so the last figure is fully visible; the wordmark fitted whole with a pin-free rise. The owner calls the result "sempurna" (perfect) apart from the three open points below.
- What is still missing: (1) the hero can still be stronger; (2) too much micro-interaction repetition; (3) section layout/rhythm still feels like a template.
- What this decides: the hero arc works — seven iterations on one hero, each answering a named owner complaint, moved the score where a new system version could not. Every lesson is now a written rule (`docs/hero-patterns.md`): annotations grounded or deleted, flat gold, no unreadable marquee, horizontal-scroll ends measured against the pin, no pin that can trap an element. The three open debts are the next frontier, and none of them is a correctness gate: hero force, motion discipline (one idea, used once, or not at all), and section-rhythm variety. No fresh-context critique was run on this arc — the owner verdict stands alone, as it should for a hero judgement.

---

## Pair 18 — The monument test: Pangkas Senja v27 vs Arunika Barbershop
- A: Pangkas Senja v27 — the monument hero: name-as-monument wordmark at ~90vw over a fully darkened photo, pin-shrink on scroll; chosen after three directions (photo-as-surface liked, statement-first rejected, monument favourite) (workspace `workspace/migration/senja-v17/`, web artifact slug `pangkas-senja-hero-v27`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **A (Pangkas Senja)** — THIRD SENJA WIN — recorded 2026-12-03 ~11:13 WIB
- Score: **A 8.75/10 vs B 8/10 (Arunika not re-scored this sitting; 8/10 stands from pairs 11–13). PASSES the ≥7 release gate. The monument hero moved the score +0.25 (8.5 → 8.75) — the highest Senja score yet.**
- Why (owner's words, verbatim): "jujur gw bisa kasih 8,75 sih bro, hero nya sangat kuat, tapi sangking kuatnya konten websitenya sekarang jadi keliatan kontras, hampir seperti 'jelek' kalau dibandingkan heronya, atau mungkin cuma butuh penyesuaian ulang agar konten website karakternya sesuai dengan hero, tapi gw ngerasa konten websitenya emang agak sloppy sih, kayak masih keliatan banget ai yang buat karena in a way, 'terlalu rapi' gitu."
- What moved it: the monument hero — the wordmark as a monument over a fully darkened photo, pinned while shrinking on scroll. The owner calls it "MANTAP BRO ITU BAGUSSSSSS" and his favourite hero — as good as or better than the split hero, more varied and fresh. Two real desktop bugs on the way (monument invisible; photo dark only at the top) were fixed by removing the monument from a double GSAP tween (one element, one tween) and resetting a leftover overlay height.
- What is still missing: the body now contrasts with the hero — it reads as almost 'ugly' next to it and sloppy, still visibly AI-made because in a way it is 'too neat'. The body's character needs readjustment to match the hero. (The pair-17 debts — micro-interaction repetition, template section rhythm — carry over, now as body debts.)
- What this decides: a hero can now outrun the body — a strong hero exposes a weak body instead of saving it. The next frontier is a body/content character pass, not another hero round: the body must stop reading as 'too neat' AI output and earn the hero's character. The HERO FORCE gate's F1 revision (one thing remembered: sentence OR name) survives its first owner test — the name-monument passes the owner's eye. No fresh-context critique was run on this arc — the owner verdict stands alone, as it should for a hero judgement.

---

## Pair 19 — The nine: Pangkas Senja v40 vs Arunika Barbershop
- A: Pangkas Senja v40 — the first G1–G8 proof run on the v39 build, plus the §8.8 test plan (direct-manipulation audit, motion-vocabulary rename, minimal-code ladder, writing-rules audit, slop-score run, security-audit phases 1–4) (workspace `workspace/migration/senja-v17/`, web artifact slug `pangkas-senja-hero-v40`)
- B: Arunika Barbershop — (see pair 11)
- Winner: **A (Pangkas Senja)** — FOURTH SENJA WIN, FIRST 9 — recorded 2026-12-03
- Score: **A 9/10 vs B 8/10 (Arunika not re-scored this sitting; 8/10 stands from pairs 11–13). PASSES the ≥7 release gate. The highest Senja score yet, +0.25 (8.75 → 9).**
- Why (owner's words, verbatim): "jujur ini 9 sih bro, gw bahkan udah bingung mana lagi yang harus dikoreksi wkwk"
- What moved it: the first proof run of the candidate gates on a finished build, and the small fixes it produced — the looping live dot deleted, user input escaped before it enters the page, the writing rules applied to the finished copy, the motion renamed from the vocabulary, the ladder rungs recorded, the slop score 0/100. The build is now the first to be measured against the newest workflow, and it passes everything except the one gate that turns out to be miscounted (G1). The owner calls it a 9 and says he is confused what else there is to correct.
- What is still missing: two small things he named right after the 9 — the hero wordmark's contrast is slightly low (almost invisible) and the best-seller badge on the pricing card needs more pop. Both became the next revision (v41, in progress). The 5-second test is still owed (stranger test), and G2/G3 plus pin entry/exit continuity still need render evidence.
- What this decides: the candidate gates can be run on a finished build, and the run found a real flaw in a gate — G1 counts the signature per section, so a hero-first build whose signature lives in the hero can never pass. A proof run is for finding exactly that: the gate is the thing that needs fixing, not the page. The frontier is no longer the hero or the body character; it is the workflow itself (v2.6) and the last two small corrections. No fresh-context critique was run on this arc — the owner verdict stands alone.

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

12. **Pair 12 (2026-12-02): Arunika beats Pangkas Senja v2.3 rematch 8–5.** Same score as v2.2: contract 369/369, commercial 23/23, every measured gate green — the owner score did not move. v2.3 FAILED the test: more correct, not better. The critique was wrong again, on booking (called it the best interaction; the owner calls it the worst part) and on colour (called it the memorable part; the owner says the combination doesn't work).

13. **Pair 13 (2026-12-02): Arunika beats Pangkas Senja v2.3 round 2 (≤5).** No numeric score: still very lacking, character still absent, same or worse than the rematch, elements too crowded and messy. Patch rounds don't move the score (5 → 5 → ≤5). The owner's diagnosis — Arunika mined named patterns from ~18 repos and used everything from the repo library maximally, while ADES invents each section from the model's prior — is what v2.4 is built on.

14. **Pair 14 (2026-12-03): Arunika beats Pangkas Senja v2.4, 8–7.5 — but Senja PASSES the ≥7 release gate.** First Senja build to pass; v2.4 WORKS (5 → 7.5). Structure/layout/section rhythm now good and neat; still missing: hero visually weak, business character absent, site doesn't feel alive (owner points to foreign sites' parallax + 3D, names Remotion and Higgsfield for research).

15. **Pair 15 (2026-12-03): Arunika beats Pangkas Senja v2.5, 8–7.8 — but Senja PASSES the ≥7 gate.** v2.5 moved it +0.3 (micro-interactions); hero again the bottleneck (too ordinary, visuals must be stronger); site still lacks a truly niche character — components not yet harmonious enough to leave a lasting impression. Diminishing returns on gate versions (v2.3: 0, v2.4: +2.5, v2.5: +0.3).

16. **Pair 16 (2026-12-03): Pangkas Senja hero-test beats Arunika, 8.25–8 — FIRST SENJA WIN.** Hero-first + "literal golden hour" character moved it +0.45; he likes this site more than Arunika overall (Arunika repeats layouts, e.g. 3 boxes per section; this one doesn't). BUT the sun disc (the signature) adds tacky, not character — its function is unclear to him. Lots of room to grow in UI/UX and design.

17. **Pair 17 (2026-12-03): Pangkas Senja v23 beats Arunika, 8.5–8 — SECOND SENJA WIN.** The sun-disc rethink arc works (+0.25): grounded annotations, simplified hero, flat gold, no marquee, gallery end fixed, fitted wordmark with pin-free rise. Still open: the hero can be stronger, micro-interactions repeat too much, section rhythm still reads as template.

18. **Pair 18 (2026-12-03): Pangkas Senja v27 beats Arunika, 8.75–8 — THIRD SENJA WIN.** The monument hero works (+0.25): name-as-monument over a fully darkened photo, pin-shrink on scroll. New problem: the hero is now so strong the body looks contrasting, almost 'ugly' next to it — sloppy, still visibly AI-made because in a way it is 'too neat'; the body's character must be readjusted to match the hero.
19. **Pair 19 (2026-12-03): Pangkas Senja v40 beats Arunika, 9–8 — FOURTH SENJA WIN, FIRST 9.** The first G1–G8 proof run on a finished build (+0.25): looping dot deleted, user input escaped, writing rules applied, motion renamed, slop score 0/100. G1 fails — and the failure is in the gate (the signature must be counted at build level, not per section), not the page. The owner: "jujur ini 9 sih bro, gw bahkan udah bingung mana lagi yang harus dikoreksi wkwk". Two small corrections follow (wordmark contrast, best-seller badge pop).

## What the 19 verdicts teach (synthesis, 2026-12-03)

Win/loss record: Laundry build 1: 4/4. Advanced benchmark: 2/2. Core: 1/2. Simplified: 1/1. Sela R3: 1/2. Kedai Roti demo: 1/4. Sela R2: 0/2. Nota Ceria, OS build, lever-proof build: 0/1 each. Pangkas Senja: 4/9. Arunika Barbershop: 5/9.

**What verdict 11 adds (2026-12-02):** v2.2 did invert the priority — commercial gates first, form gates second — and a build still passed everything and scored 5/10. The problem was deeper than priority: the gates measured absence of defects, and a defect-free build can still be slop. Verdict 11 is the proof, and v2.3 is the answer: hero benefit lines with a highlight and a live status, an action colour distinct from the accent, a handoff below the hero, kickers on every section, a three-gear type system, honest proof without invention, a micro-interaction budget counted from the CSS, and a jolt in the middle of the page — all declared in the contract and all measured in the render. The teardown numbers are the new floor: a build with 3 `:hover` rules and no kicker anywhere must fail before the owner ever sees it. And the verdict also convicts the critique layer: the fresh-context critique claimed Senja wins three aspects and the owner says none, so the critique gets a new lens too (the "would you remember this tomorrow?" test, forced per-aspect comparison, render on a real network — see `gpt/CRITIQUE-GPT.md`).

**What verdicts 12–13 add (2026-12-02):** patch rounds don't move the score (5 → 5 → ≤5). Verdict 12 proves it for a full rebuild: v2.3 fixed the v2.2 failure modes — kickers, three type gears, honest proof, a micro-interaction budget, a jolt — and the owner score stayed 5/10, with booking and colour now named as the worst parts. Verdict 13 proves it for a fix round: 14 fixes applied, the score stayed ≤5, and the round introduced new MAJOR defects of its own (booking-summary layout) — fixing measured defects without taste adds complexity, not quality. The lesson is sharper than verdict 11's: the v2.3 gates measure *presence of features*, not their *force* — a section can have a kicker, a handoff, a stateful widget, and still be laid out badly, in a palette whose combination doesn't work, with no character. The critique layer was fooled again on the same two points (booking, colour), so it is not a reliable proxy either. The owner's diagnosis in verdict 13 is the method fix: Arunika was built by mining named patterns from ~18 repos and using everything from the repo library maximally, while ADES invents each section from the model's prior and its reference step only reads page text. v2.4 is the response: a pattern library mined from renders (`docs/pattern-library.md`, `data/patterns/`), a reference step that renders every reference (`--render`, with `patternObservations`), and v2.4 contract fields + render gates that measure what the owner measures — named patterns with sources, colour roles + a signal-colour cap of 6, H1 promises that fit one visual line each, exactly one loud element (the H1), a hero photo type with a photo-dominance rule, and column balance instead of vertical-span empty-field. Two of the v2.4 findings came from verdict 12 itself: the empty-field gate measured vertical span, not column balance, and maxElements counted wrap children (2), not perceived elements (~10). Verdict #14 decided it: v2.4 works (5 → 7.5, passes the ≥7 gate). The pattern library + render-based references moved the score where v2.3's correctness gates could not. What remains is life: hero visual force, business character, and parallax + 3D motion — the v2.5 direction, starting from Aman's pointer to Remotion and Higgsfield (research in progress 2026-12-03).

**What verdict 14 adds (2026-12-03):** v2.4 works — the first system change that moved the owner score (5 → 5 → ≤5 → 7.5), and the first Senja build to pass the ≥7 release gate. The pattern library + render-based references fixed structure and rhythm, which is what the owner says moved: layout and section rhythm are now good and neat. What remains is not structure but life: the hero is still weak, especially visually; the site still lacks business character; overall it doesn't feel alive. The owner's pointer is foreign sites' parallax + 3D, naming Remotion and Higgsfield (research in progress). The critique scoreboard (Arunika 7, Senja 2, ties 1) again underrates the build against the owner verdict (7.5 vs 8) — directionally right, but it compresses the gap; the owner verdict stays the only binding measure. The next frontier is motion as a first-class system capability (a v2.5 motion layer), not another correctness gate.

**What verdict 15 adds (2026-12-03):** v2.5 works, but weakly — +0.3 (7.5 → 7.8), the smallest move from a system version. Motion did what it was designed to do (the owner names the micro-interactions as what moved it), but the hero is the wall now: three straight verdicts (#13, #14, #15) name the hero as the bottleneck, and the remaining gap is niche character + harmony across every component (photo, illustration, typography, color, layout) — the thing that leaves a lasting impression. The version-to-version moves are diminishing (v2.3: 0, v2.4: +2.5, v2.5: +0.3), which says the system is approaching the limit of what correctness gates can buy; the next move is a creative-direction experiment (hero-first, character-first), not v2.6 as another gate layer (the pin-continuity gate is a small fix that can ride along). The critique again compresses the gap (7/4/2 vs the owner's 7.8/8) — directionally right, never the verdict.

**What verdict 16 adds (2026-12-03):** Senja beats Arunika for the first time (8.25 vs 8) — the hero-first direction works (+0.45), and layout variety is now a named Senja advantage (Arunika repeats layouts; this build doesn't). But the win comes with the sharpest single-element verdict yet: the sun disc — the build's signature, engineered with a real pointer response, ripple and pulse — reads as TACKY to the owner, not character; he doesn't understand what it's for. A signature must earn its place; motion for its own sake is norak however well built. The critique finally aligned with the owner (5/8/2) — the first alignment — but it doubted its own board on the aspects the owner names (photo/colour/character/trust still Arunika's, narrowly), so the alignment is on the score, not yet on the reasons. The next frontier is the one the owner named: UI/UX + design depth ("ruang untuk perkembangan masih sangat lebar"), plus the photography problem and the sun-disc rethink.

**What verdict 17 adds (2026-12-03):** the hero arc works — a second Senja win and the highest Senja score yet (8.5 vs 8). Seven iterations on one hero moved the score +0.25, and every lesson is now a written rule (`docs/hero-patterns.md`): annotations must be grounded to visible features or deleted, not faked; gold underlines and divider lines read as AI-generated while flat gold reads as editorial; an unreadable moving marquee is deleted, not restyled; a horizontal-scroll end must be measured against the pin's visible window, not the viewport; a pinned hero plus a downward tween can trap a wordmark at the bottom edge on short viewports. The three open debts the owner names are the next frontier, and none of them is a correctness gate: the hero can still be stronger, micro-interactions repeat too much (motion discipline: one idea, used once, or not at all), and section layout/rhythm still reads as a template (rhythm variety is now a named debt, not a vibe). No fresh-context critique was run on this arc — the owner verdict stands alone, as it should for a hero judgement.

**What verdict 18 adds (2026-12-03):** the hero can now outrun the body. In pair 11 a defect-free build scored 5 because the hero was weak; now the hero is strong (8.75, the highest Senja score yet) and the score is capped by the body instead — the body reads as contrasting, almost 'ugly' next to the hero, sloppy, still visibly AI-made because in a way it is 'too neat'. The frontier flips from hero to body character: 'too neat' is not a defect a gate can remove, it is a character the body has to earn — the next pass is a body/content character readjustment to match the monument hero, not another hero round. The HERO FORCE gate's F1 revision (one thing remembered: sentence OR name) survives its first owner test — the name-monument passes the owner's eye, and the gate's three-direction record (A liked, B failed, C favourite) is now evidence, not theory. No fresh-context critique was run on this arc — the owner verdict stands alone, as it should for a hero judgement.

**What verdict 19 adds (2026-12-03):** the first 9 — and the proof run works as a method. The score progression is now 5 → 5 → ≤5 → 7.5 → 7.8 → 8.25 → 8.5 → 8.75 → 9, and the last +0.25 did not come from a new direction or a new hero: it came from running the newest workflow against a finished build and fixing what the run found (a looping dot, an unescaped input, the writing rules, the motion names, a slop score of 0/100 with a control). The run's most important finding is not a fix but a flaw in a gate: G1 counts the signature per section, so a hero-first build whose signature lives in the hero can never pass — the playbook's own moon-rising direction would fail its own gate. That is exactly what a first proof run is for, and it is recorded as a v2.6 proposal, not as a page fix and not as a schema change. The frontier flips a second time: pair 11 the hero was weak, pair 18 the body was weak, pair 19 the workflow is the thing being tested. What remains is small and named: two corrections the owner gave right after the 9 (wordmark contrast, best-seller badge pop), the 5-second stranger test, and render evidence for G2/G3 and pin entry/exit continuity. No fresh-context critique was run on this arc — the owner verdict stands alone.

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
