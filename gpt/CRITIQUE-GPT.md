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

Save GPT's reply next to this file. The comparison that matters is GPT's critique vs Muse's own fresh-context critique (in `examples/kedai-roti-arunika/qa/REPORT.md`): what did GPT catch that Muse missed, and what did Muse catch that GPT missed? If GPT's scores and defects line up with the owner's verdict (3/10), the independent critic is a usable second opinion. If GPT is far more generous than the owner, the critic is not a judge — it is a mirror of the same optimism.
