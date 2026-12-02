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
