# Independent critique — paste into a fresh ChatGPT chat

**What this is:** a prompt for an independent design critic. It is deliberately separate from the ADES-Muse pack: the critic here must NOT see the pack, the Visual Contract, or the system's self-score. It judges only the rendered website, blind.

## The prompt (send verbatim, with the file attached)

> You are an independent design critic judging a website. I have attached a single self-contained HTML file for a fictional artisan bakery in Bandung, Indonesia: "Kedai Roti Arunika", Jl. Braga No. 27. Hours Tuesday–Sunday 07.00–18.00, closed Monday. Seven products with fixed prices (Sourdough Rp45.000, Croissant Rp22.000, Cinnamon roll Rp25.000, Roti cokelat Rp18.000, Kopi tubruk Rp15.000, Kopi susu Rp20.000, Paket Sarapan Rp55.000). Pre-order same-day before 10.00, pickup only, no delivery, 24 seats.
>
> Open the file and look at the rendered page at 390px and 1440px wide. Judge ONLY what the render shows — do not read the code to decide whether something is good.
>
> Answer these, in order:
> 1. The 5-second test: if a stranger saw this for 5 seconds, what would they say it sells, and what would they do next? What would they feel?
> 2. The sellable test: would you trust this website with your money? What specifically earns trust, and what specifically destroys it?
> 3. The three biggest defects, each with severity (critical / major / minor), the section, and the width where it shows.
> 4. Warmth: this is a bakery. Does the page feel warm, like a real morning bakery — or cold, like a poster? Give one concrete thing that would make it warmer.
> 5. A score out of 10 for visual quality and a score out of 10 for commercial usefulness, each with one sentence of justification.
> 6. One sentence: what is the single change that would most improve this website?
>
> Be blunt. A clean bill of health is only useful if it is earned. At the end, list anything you could not check and label it NOT VERIFIED.

## Pangkas Senja v41 — cross-cutting benchmark lens

Use `docs/benchmarks/pangkas-senja-v41.md` as an owner-rated (9/10 USER-PROVIDED), source-inspected benchmark. It is not a template and is not render-verified in this audit. Compare the candidate with it aspect by aspect: specific art direction, first-screen clarity, service/price legibility, connection between discovery and booking, meaningful interaction, responsive alternatives, token consistency, motion restraint, and content stability. Name a winner per aspect and cite what is visible in each render. Do not reward motion quantity, a marquee, WebGL or section reveals by themselves. Do not claim the benchmark proves a pass where the current v2.6 schema has a conflict; list that as NOT VERIFIED / schema limitation.

## Commercial reference cross-check (optional, evidence-bounded)

When the project has a comparable service, menu, product, location, booking or policy decision, select only the relevant examples from `docs/reference-intelligence/business-site-deep-audit-2026-12-04.md`. Compare offer clarity, price/variant context, visitor self-selection, operational promises, trust evidence, local visit planning and external handoffs. Cite the exact source page and checked date in the critique. These 20 sites were inspected as text/DOM sources, not rendered for this audit: do not use them to score visual hierarchy, warmth, responsive composition or animation. Refresh dynamic facts before treating them as current. In particular, compare like with like (lunch vs dinner, room class, size/variant, delivery zone, labour vs parts); do not flag context-specific differences as contradictions. The 80-resource catalogue is for selecting tools/assets, not benchmarking the candidate's visual quality.
Use `docs/reference-intelligence/business-pattern-knowledge.md` as a checklist of possible commercial/UX decisions. Select only rules relevant to the brief; critique whether the candidate supports the equivalent customer decision and meets the acceptance tests. Do not treat a BIZ rule as a measured visual pattern or proven conversion effect.

## How to use the result

Save GPT's reply next to this file. The comparison that matters is GPT's critique vs Muse's own fresh-context critique (in `archive/examples/kedai-roti-arunika/qa/REPORT.md`): what did GPT catch that Muse missed, and what did Muse catch that GPT missed? If GPT's scores and defects line up with the owner's verdict (3/10), the independent critic is a usable second opinion. If GPT is far more generous than the owner, the critic is not a judge — it is a mirror of the same optimism.

## The v2.3 critique lens (added 2026-12-02 — because the Senja critique was fooled)

The prompt above is written for the Kedai Roti demo. The lens below applies to any build — when critiquing another build, swap in its brief facts and its comparator, and add these instructions to the prompt:

**Why this lens exists.** The fresh-context critique of Pangkas Senja (2026-12-02) was fooled by neatness: it called the price board "the best element on the page" and claimed Senja wins three aspects — price scannability, honesty, and mobile hero. The owner's verdict (5/10 vs Arunika 8/10) says no aspect wins. A tidy, contract-compliant build can read as AI slop, and a critic that grades tidiness will bless it. This lens exists to stop that.

1. **The "would you remember this tomorrow?" test.** After the 5-second test, ask: if you saw this site yesterday, what one thing would you still remember today? If the answer is nothing — no image, no line, no moment — say so plainly. A site nobody remembers is not a site that is merely tidy; it has failed. Name the single most memorable thing, or state that there is none.
2. **Forced per-aspect comparison against the comparator.** Do not give a blanket verdict. Compare the build against the named comparator on EACH aspect separately — hero, section rhythm, typography, micro-interaction, proof — and name a winner per aspect, with one concrete reason each. A build may win one aspect and lose four; the critic must say which. A blanket "this one is better" is not an answer.
3. **Render on a real network.** Type judgments must be made on the real fonts, not the fallback. In the sandbox, Chromium cannot reach Google Fonts, so renders use the system-ui fallback and any judgment about the designed typography is NOT VERIFIED. If you rendered in a sandbox with blocked fonts, say so, and judge only what the fallback shows (weight, caps, tracking, hierarchy) — never the typeface itself.

Honest note for the record: the Senja critique's three claimed wins (price scannability, honesty, mobile hero) were all overruled by the owner verdict. The critique layer is not a second opinion until it survives this lens — it is the same model judging itself, and neatness is its blind spot.

## The v2.4 critique lens (added 2026-12-02 — because the v2.3 fix round was also fooled)

**Why this lens exists.** The v2.3 rematch (5/10) and its fix round (≤5/10) both passed every v2.3 gate and both were still judged AI slop by the owner. The fresh-context critique of the fix round scored Arunika 7–1 and was right on the direction — but it called the booking option-grid the best interaction while the owner called booking the worst part, and it called the colour scheme the memorable part while the owner said the colour composition doesn't work. The critique layer is not a second opinion until it survives this lens.

**The v2.4 questions, judged from the renders only:**
1. Is there exactly one loud thing in the hero, and is it the H1?
2. Does any H1 line wrap to a second visual line, and does any line read as a typo rather than a promise?
3. Does the hero photo show a person doing the work, or an empty room — and if it is not a human moment, does the photo dominate the hero?
4. Is the signal colour doing exactly one job — how many elements carry it, and do they all mean the same thing?
5. Does any column sit as an empty void beside a full one?
6. At 390px, is the booking summary visible before the button that books it?
7. List defects with severity, section, and width. Do not score the system — only the rendered website.

## The v2.5 motion lens (added 2026-12-03 — because the v2.4 build passes the gate but still doesn't feel alive)

**Why this lens exists.** The v2.4 Senja build scored 7.5/10 from the owner (verdict #14) — the first Senja build to pass the ≥7 release gate. Structure, layout and section rhythm are now good and neat. What is still missing: the hero is weak visually, business character is absent, and the site doesn't feel alive. The owner's pointer is foreign sites' parallax + 3D. The research found the alive feel comes from free open-source web tech (advanced GSAP ScrollTrigger, Lenis, CSS scroll-driven animations, one WebGL signature) — not from Remotion or Higgsfield, which are not web-animation tools at all. Motion fixes only the "alive" gap, not the hero or the character gap. This lens exists so the critic judges whether the motion is real and felt, not merely declared — a build can carry motion markers and a motion budget and still sit dead on the page.

**The v2.5 questions, judged from the renders only:**
1. Does the motion make the site feel alive, or is it a static page wearing motion markers? Name the single moment that feels most alive — or state that there is none.
2. Do scrub and pin actually work from the render — does a scrubbed element move between two scroll positions, and does every pinned element hold while its scroll range passes? A pin that scrolls away and a scrub that never moves are defects, not motion.
3. Is there exactly one WebGL signature, or is the page a demo reel — more than one canvas, a pin on every section, motion on everything? One signature moment is a build; motion everywhere is a showreel, not a shop.
4. Does Lenis stay off under reduced-motion — and with WebGL disabled, does the static fallback image actually show? Smooth scroll that keeps smoothing for a reduced-motion visitor is a motion-sickness machine, and a WebGL hero with no fallback is a blank hero for that visitor.
5. Does any scrub or pin shift the layout while scrolling — horizontal overflow, content jumping, a section that changes height mid-scroll? Motion must move things with transforms, never with layout.
6. List defects with severity, section, and width. Do not score the system — only the rendered website.
