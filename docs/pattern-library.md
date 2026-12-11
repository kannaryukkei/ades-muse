# ADES-Muse Pattern Library (v2.4 + v2.5 motion)

**Built:** 2026-12-02 · **Motion extension:** 2026-12-03 · **Status:** v2.4 library, mined from renders — not from text descriptions — plus 8 motion patterns (v2.5), mined from recorded interaction, not from stills.

## Why this library exists

Three owner verdicts on the same barbershop brief vs the same comparator
(Arunika, 8/10): Senja v2.2 5/10, Senja v2.3 rematch 5/10, Senja v2.3
round 2 ≤5/10 ("still very lacking, no character, same or worse, too
crowded and messy"). Patch rounds do not move the score. The owner's
diagnosis, confirmed by re-looking at Arunika: Arunika was built by mining
named patterns from ~18 repos — its CSS documents daisyUI component tokens,
shadcn-style patterns, motiondivision spring easing, a Magic UI marquee, and
the page carries a "Dibangun Dengan" wall listing its sources — while ADES
builds invented each section from the model's prior. The ADES reference step
read page text only (never rendered), and ADES had no pattern library.

This library fixes the method. Every pattern here was mined by LOOKING at a
render (Playwright, Chromium, 1440 + 390) and measured from the live DOM.
A pattern is in this library only if its source was actually rendered.

## How to read a record

Each pattern is a machine-readable record at `data/patterns/<slug>.json`
with exactly these fields: `name` (kebab-case, unique), `sourceSite`,
`sourceUrl`, `renders` (`{"1440": ..., "390": ...}`),
`what` (one paragraph), `measurements` (grid, sizes, counts — measured from
the render), `whenToUse`, `whenNotToUse`, `prevents` (which verdict # /
failure it prevents). Renders live at
`data/patterns/renders/<slug>-1440.png` and `<slug>-390.png`.

Honesty labels: every record's `measurements.status` says how it was
verified. The 20 v2.4 records are `VERIFIED — rendered locally
in Chromium 2026-12-02`, and the 8 v2.5 motion records are `VERIFIED —
rendered + driven locally in Chromium 2026-12-03` (see § Motion
measurement below). Anything the DOM cannot establish (e.g. whether a
photo shows a human moment) is marked as judged from the render, and
anything not established is left out — see § Gaps. Three technique records (`scrub-parallax-hero`, `pinned-chapter`, `webgl-shader-hero`) were written from the v2.5 research note by a parallel track while the measured motion records were being built; they were `NOT VERIFIED`, had no renders, and duplicated the measured records under different slugs, so they were removed from `data/patterns/` on 2026-12-03 (coordinator reconciliation). The technique content lives in the v2.5 research note, not in this library.

## § Motion measurement — recorded interaction, not stills

A still cannot prove a motion pattern. A screenshot of a parallax
section proves the section exists; it does not prove the layers move at
different speeds, the pin holds, or the scroll is smooth. Every motion
record in this library is therefore measured by *driving* the page and
recording the numbers, and the stills are only the index.

The instrument is `test/fixtures/v25-motion-demo/index.html` — one local
page demonstrating all 8 motion patterns (GSAP 3.13 + ScrollTrigger +
SplitText, Lenis 1.3.30, CSS scroll-driven animations, OGL 1.0.11,
Three.js 0.187.0, all vendored locally; see the fixture's `README.md`
for the vendor inventory with md5s) — plus
`scripts/measure-motion-patterns.mjs`, which serves the fixture over
http://127.0.0.1, drives scroll in Playwright Chromium at 1440 + 390,
and records:

- **Scrub:** each layer's `translateY` from the computed transform at
  three scroll positions (enter / mid / exit) — the speed ratio must
  match the declared speeds.
- **Pin:** the pinned element's `getBoundingClientRect().top` across the
  pin range (must stay 0) and each chapter's opacity at pin start / mid
  / end (exactly one chapter visible at a time).
- **Horizontal scroll:** the track's `translateX` at pin start / mid /
  end against the target (track width − viewport), plus
  `document.scrollWidth − innerWidth == 0` at every sampled position.
- **SplitText:** per-character opacity + `translateY` sampled mid-stagger
  (a real gradient across the characters, not a block fade) and after
  settle (all opacity 1).
- **Lenis:** `window.scrollY` sampled every 50–100ms during an animated
  `lenis.scrollTo` — a monotonic ramp with ≥5 distinct steps landing
  exactly on target; a jump (start, end) means Lenis is not running.
- **CSS scroll-driven:** the progress bar's computed `scaleX` at scroll
  0 / 50% / max (0 / ~0.5 / 1.0), plus `CSS.supports(
  'animation-timeline: scroll()')`.
- **WebGL (OGL / Three.js):** context type + drawing-buffer size,
  rotation angle advancing over 600ms (Three.js), and — the part that
  matters — the fallback passes: WebGL disabled (`--disable-webgl`
  `--disable-webgl2`), opened from `file://` (ES modules cannot load),
  and `prefers-reduced-motion: reduce`. In every failure run the canvas
  must hide and the real `<img>` underneath must show, with zero JS
  errors.
- **Reduced motion (whole page):** Lenis off, SplitText at final state,
  parallax layers at identity transform, chapters all opacity 1,
  progress bar hidden, both WebGL fallbacks shown.

A motion record is VERIFIED only if its numbers were recorded this way.
A record whose `measurements.status` is NOT VERIFIED is a technique
note, not a pattern — it may guide a build, but no build may claim the
pattern from it.

## Index — 16 patterns, 4 anti-patterns, 8 motion patterns

### Hero

| Pattern | Source | What it is, in one line |
|---|---|---|
| `hero-promise-h1` | Arunika Barbershop | H1 = 3 promises, 1 line each, 68.8px/900/uppercase, 3rd line amber + underline. |
| `live-status-pill` | Arunika Barbershop | Pulsing green dot + "BUKA HARI INI · 10.00–21.00 WIB" directly above the H1. |
| `hero-photo-human-moment` | Arunika Barbershop | Human working moment in a full-height split hero; a gradient integrates photo and copy, with a proof badge over the image. |
| `named-stats-strip` | Arunika Barbershop | 3 named stats below the CTAs, each a big value + one explanation line (Rp35rb / 45 mnt / 3 barber: Andi, Bimo, Reza). |
| `price-marquee-handoff` | Arunika Barbershop | 43px amber marquee below the hero, prices + promises, pauses on hover. |
| `hero-evidence-strip` | Roda Pagi (7/10) | 4 checkable facts below the hero sub + a live open/closed pill; the time supports the promise, it does not replace it. |
| `licensed-photo-hero` | Roda Pagi (7/10) | Licensed real photo of the actual work as the hero; credited in the footer, never presented as the business itself. |
| `hero-price-strip-three` | Advanced benchmark (verdicts #5, #9) | 3 named prices under the H1, ruled off above and below, + live pill; honest SVG caption. |

### Sections, rhythm, type, motion

| Pattern | Source | What it is, in one line |
|---|---|---|
| `section-head-h2-plus-sub` | Arunika Barbershop | 9/9 sections open with H2 + one specific sub-paragraph. (Correction: the v2.2 teardown called these "kickers" — there is no kicker element in the file; the head is H2 + sub.) |
| `no-two-sections-share-layout` | Arunika Barbershop | Distinct section roles within one visual grammar; vary by visitor task, not a rigid no-reuse quota. |
| `option-grid-booking-live-summary` | Arunika + Pangkas Senja v41 | Linked booking choices + live derived summary, cross-section preselection and bounded sticky behavior. |
| `faq-accordion-objections` | Arunika + Pangkas Senja v41 | FAQ count follows real objections; grid-row height/opacity transition rather than abrupt display swapping. |
| `sources-wall-show-your-work` | Arunika Barbershop | "Dibangun Dengan" wall: 26 cards naming repo + pattern + state, plus one reasoned rejection. |
| `three-gear-type-system` | Arunika Barbershop | Archivo 500–900 + Archivo Narrow labels: display / label / body, type used as decoration. |
| `signal-color-single-job` | Arunika Barbershop | Green (rgb 34,192,100) on exactly 4 elements, all meaning WhatsApp/live. Amber is the brand; green is the signal. |
| `dotted-leader-price-ledger` | Simplified benchmark (verdict #6) | 12 dotted-leader price rows in 2 columns; hero prices identical to ledger prices. |

### Anti-patterns (named so the builder and QA can recognise them)

| Anti-pattern | Source | What it is, in one line |
|---|---|---|
| `anti-hero-h1-six-line-wrap` | Senja v2.3 round 2 (≤5/10) | H1 68px/900 wrapping to 6 visual lines in a 45% panel; "JAMMU" reads as a typo. |
| `anti-green-primary-action` | Senja v2.3 round 2 (≤5/10) | Green on 9 elements — primary action colour on ~10 buttons, a fourth voice fighting navy + terracotta + bone. |
| `anti-badge-as-price-tag` | Senja v2.3 round 2 (≤5/10) | Hero badge chip repeats the Rp95.000 price instead of adding proof. |
| `anti-disclaimer-under-hero-photo` | Senja v2.3 round 2 (≤5/10) | Licensing disclaimer under the hero photo punctures the hero; the photo is an empty room with no person. |

### Motion (v2.5 — measured by recorded interaction, see § Motion measurement)

| Pattern | Source | What it is, in one line |
|---|---|---|
| `scrub-parallax-multi-speed` | v2.5 motion demo | 3 layers, speeds ×0.25 / ×0.6 / ×1.0 — translateY −17.9/−43/−71.7px at entry, ratio matches the speeds. |
| `pinned-hero-chapter` | v2.5 motion demo | 100vh pinned for 1,800px; pin top stays 0, exactly one of 3 chapters visible (mid-pin: ch.2 at 0.94). |
| `horizontal-scroll-gallery` | v2.5 motion demo | 3,830px track, 2,390px travel; translateX 0 → −1,192 → −2,379, zero page overflow. |
| `splittext-character-reveal` | v2.5 motion demo | 14 chars, stagger 0.028s, y 44px; at 350ms chars 0–4 done, char 13 at opacity 0.81 / 8.3px. |
| `lenis-smooth-scroll` | v2.5 motion demo | Lenis 1.3.30; scrollTo(600) traces 10 distinct scrollY steps, monotonic, lands exactly on 600. |
| `css-scroll-driven-progress` | v2.5 motion demo | Zero-JS progress bar; scaleX 0 / 0.5 / 1.0 at scroll 0 / 50% / max. |
| `ogl-shader-signature` | v2.5 motion demo | OGL 1.0.11 shader hero, webgl2 1440×900; WebGL-off, reduced-motion, and file:// fallbacks all show the `<img>`. |
| `threejs-signature-scene` | v2.5 motion demo | Three.js 0.187.0 torus knot, angle +0.2765 rad / 600ms; file://, WebGL-off, and reduced-motion fallbacks all show the static image. |

### Phase 4 source-level additions (rank 5 — NOT canonical records)

| Pattern | Source | What it is, in one line |
|---|---|---|
| `room-first-hero-italic-resolution` | NARA Objects / Sela Botanika / ADES Marketing Web | H1 = plain statement + italic `<em>` resolution ("Ruangmu punya cerita. *Furnitur mengikuti.*"); room-first variant states a room truth first. Full entry: `docs/hero-patterns.md` §7. |
| `room-fit-discovery-by-need` | Sela Botanika | 3-input room reader (light / care time / room scale) returning a starting direction, not a product grid. Full entry: `docs/body-patterns.md` §9. |

## Phase 4 — source-level patterns (rank 5)

**Added:** 2026-12-05 (ADES consolidation Phase 4, rank 5, ledger B5 / B7 /
B10). **Status: SOURCE-LEVEL, not canonical records.** The sources below
were read via GitHub MCP at the named SHAs and quoted verbatim; none was
rendered in a browser for these entries, and no `data/patterns/*.json`
record was created for either pattern. That is deliberate, not an
oversight: this library's rule is that a pattern is in the canonical
library only if its source was actually rendered, and `ADES.md` Step 3
forbids promoting a new pattern into the canonical library until the
source or build has been rendered/driven at 1440 and 390 with evidence
recorded. Promotion of both patterns — renders at 1440 + 390, a
machine-readable record, and a Phase 4 generation using them — is owed in
the Phase 4 after-run. Until then these entries are documented patterns a
Direction may draw on, not verified records a build may claim.

**Provenance (both patterns):**

- `room-first-hero-italic-resolution` — `NARA-OBJECTS-WEBSITE` @
  `1d780131` (`index.html`: H1 "Ruangmu punya cerita. *Furnitur
  mengikuti.*" + H2s in the same shape);
  `sela-botanika-website` @ `93a80f2a` (`index.html`: H1 "Mulai dari ruang.
  *Bukan dari nama.*" + H2s); `ades-marketing-web` @ `cdff0286856b`
  (`site/index.html`: H1 "Buat *sinyal* bisnis Anda *berarti.*" + H2s).
  Full entry: `docs/hero-patterns.md` §7.
- `room-fit-discovery-by-need` — `sela-botanika-website` @ `93a80f2a`
  (`index.html` `#baca-ruang` / `#roomForm` / `#roomResult` +
  `assets/js/main.js` room reader + `assets/css/styles.css` `:root`
  tokens). Full entry: `docs/body-patterns.md` §9, including the B10
  token set and the "one purposeful GSAP behaviour + reduced-motion
  fallback" motion note. Provenance notes only (no site copies):
  `reference/nara-objects/PROVENANCE.md`,
  `reference/sela-botanika/PROVENANCE.md`.

**What was taken:** the patterns, not the sites. No site files were
copied. Do not copy the NARA CSS cascade (stale FAQ selector families).
The Sela source is source-level only, GSAP runtime NOT_VERIFIED, legacy
criteria post-ADES 2.0.

**When to use / when not to use:** see the full entries
(`docs/hero-patterns.md` §7, `docs/body-patterns.md` §9). The short form:
use the headline device when the brief has a statable value and the
direction has already passed the premise-first (B1) test; use room-fit
discovery when the visitor's situation varies more than the catalogue
does and the wrong choice is a real cost. Do not use either to dress a
direction that has no premise, and never let the room reader diagnose.

**Note on Sela Botanika R2:** the "no pattern taken" line in § Sources
rendered below refers to the Sela Botanika R2 benchmark build, which lost
both its verdicts (0/2). The room-fit pattern above comes from the
`sela-botanika-website` prototype (`@93a80f2a`), a different artefact that
was never verdict-scored. The R2 verdict does not transfer to it — and
neither does any verdict win: the prototype has no render or verdict
evidence, which is why this entry stays source-level.

### Rule — gallery figure legibility (NEW)

**Exact wording:** "Every gallery figure must be identifiable without its
caption, at desktop and at mobile widths. If a visitor cannot name what a
figure shows without reading its caption, the figure fails — redraw it,
replace it, or cut it. Check on the render, not the code."

**Why this rule exists:** in the Phase 3 after-run the gallery was again
the weakest area, and the brake-caliper figure (Piring 03) was the
failure — at desktop it read as a small triangle above a large arc, at
mobile as abstract marks; a visitor could not identify it without its
caption (see `AFTER_RUN.md` / `INTEGRATION.md`, Phase 3 visual verdict).
The baseline's weakest gallery area had the same failure class. A caption
is not a rescue for an unreadable drawing.

**Status of this rule:** NEW — recorded 2026-12-05. It has NOT been
tested on a new generation. It is a check to be exercised in the Phase 4
after-run, not a claim about any existing build. It also enters the
workflow below as item 8: a gallery figure that needs its caption to be
identified fails the render QA.

## Sources rendered (all local — see § Gaps for why)

- Arunika Barbershop — `~/workspace/user/files/Arunika_Barbershop.html`
  (comparator, 1,798 lines, 12 patterns mined).
- Roda Pagi — `examples/roda-pagi/index.html` (owner 7/10, 2 patterns).
- Simplified benchmark — `~/workspace/ades-three-repo-audit/benchmark/simplified/index.html`
  (won verdict #6 on headers + rhythm, 1 pattern).
- Advanced benchmark — `~/workspace/ades-three-repo-audit/benchmark/advanced/index.html`
  (won verdicts #5 and #9 on the hero, 1 pattern).
- Pangkas Senja v2.3 round 2 — `~/workspace/goals/ades-muse-10-10-system-build/files/barbershop-rematch-v23-r2/site/index.html`
  (owner verdict #13, ≤5/10, 4 anti-patterns).
- ADES-Muse v2.5 motion demo — `test/fixtures/v25-motion-demo/index.html`
  (local fixture built 2026-12-03; 8 motion patterns, each measured by
  recorded interaction — see § Motion measurement; renders at
  `data/patterns/renders/<motion-slug>-1440.png` / `-390.png`).
- Also rendered and measured for comparison (no pattern taken): Senja v2.2
  (H1 84px/700, 3 `:hover`, 1 transition, 0 green elements, 0 FAQ),
  Senja v2.3 rematch (H1 56px/900, 3 lines, 8 green elements, 6 FAQ),
  Sela Botanika R2 (lost both its verdicts, 0/2 — no pattern taken from a
  losing build), Core benchmark (won verdict #4 on hierarchy, but its
  pattern is already covered by `section-head-h2-plus-sub` + `hero-price-strip-three`).

## Owner benchmark pair — how to learn without copying

Pangkas Senja v41 and Arunika Barbershop are complementary operator-provided products. Pangkas teaches photo-led art direction, expert second-reading annotations, responsive crop and selective narrative motion; Arunika teaches commercial option selection, live summaries, cross-section state handoff and bounded sticky booking context.

They are **not two templates to average**. Select principles by visitor task and available assets. Neither source file nor its embedded photos, fonts, code or vendor bundle grants reuse rights. Source fingerprints and evidence boundaries live in the two benchmark notes.

The Arunika source/tool credit wall is provenance material, not a required visitor-facing section. Layout variety is not a quota: sections need distinct jobs but should share a grid, type system, image language and recurring cues (see `docs/body-patterns.md` B14).

## § Workflow — what the builder must do differently (v2.4)

This is the binding part. Read it as instructions, not advice.

1. **Name the decision and its evidence.** Each section maps to a visitor job and, where useful, names the closest verified pattern/source. A pattern is a reference, not a command to copy a source layout unchanged.
2. **Do not force-fit a library pattern.** When no record fits, describe the project-specific composition, its purpose, grid and relationships to adjacent sections. It is not a canonical pattern until rendered, measured and reviewed. Do not borrow an unrelated pattern just to fill a checklist.
3. **The contract records the renders inspected.** For each pattern used,
   the contract records the pattern name, its source, and the render paths
   (`data/patterns/renders/<slug>-1440.png` / `-390.png`) the builder
   looked at. A pattern claimed without a render inspected is an
   unverified claim.
4. **Run the reference step in render mode.** Before building, run the
   inspector with `--render` on every reference (see "Running the
   inspector" below) and read the `patternObservations` — layout grid,
   focal point, loud/quiet, color roles, photo type — plus the
   screenshots. Text-only reference reading is retired: the old failure
   was a reference step that read page text and never looked.
5. **Check the anti-patterns first.** Before the first draft, the builder
   reads the 4 anti-pattern records and confirms none of them is present
   in the plan (H1 ≤3 visual lines at 1440; signal colour ≤~4 uses, one
   job; badge adds proof, never repeats a price; no disclaimer inside the
   hero; hero photo shows a person doing the work).
6. **Judge the photo from the render, not the caption.** `photoType.humanMoment`
   is `NOT_DETERMINED` by the inspector by design — a person in the photo
   is established by looking at the screenshot, never by alt text or a
   caption. The builder records the judgment ("human moment" / "empty
   room" / "object only") in the contract with the render path.
7. **Correct the record when the render contradicts it.** The teardown's
   "every section kicker+H2+sub" was wrong — Arunika has no kicker
   element. When a render contradicts a written claim, the render wins
   and the record is corrected (as `section-head-h2-plus-sub` does).
8. **Gallery figure legibility (NEW, Phase 4 rank 5).** Every gallery
   figure must be identifiable without its caption, at desktop and at
   mobile widths. If a visitor cannot name what a figure shows without
   reading its caption, the figure fails — redraw it, replace it, or cut
   it. Check on the render, not the code. Status: NEW rule, not yet
   exercised on a generation; to be exercised in the Phase 4 after-run
   (see § Phase 4 — source-level patterns, rank 5).

## Running the inspector (render mode)

```sh
# Render mode: screenshots (1440 + 390) + pattern observations per reference.
node scripts/reference-inspector.mjs --render <url1> [url2 ...] [--out <dir>]

# Local files (comparator / builds) need the explicit --local opt-in:
node scripts/reference-inspector.mjs --render --local file:///home/hatch/workspace/user/files/Arunika_Barbershop.html --out reference-intelligence
```

Output is `reference-intelligence/references.json`. Each captured viewport
carries `patternObservations`:

- `layoutGrid` — section count, per-section heading/height/background,
  hero height + viewport share + grid columns, page height, overflow.
- `focalPoint` — the largest-type element above the fold (tag, text, size,
  weight, color, position).
- `loudQuiet` — loud elements above the fold (weight ≥800 or size ≥40px),
  quiet paragraphs above the fold, and a hint: ≤3 loud elements means the
  focal point likely holds; many loud elements means nothing is quiet
  (the Senja R2 shape, verdict #13).
- `colorRoles` — body/section backgrounds, CTA button backgrounds above
  the fold, distinct CTA background count, and a signal-color hint.
- `photoType` — hero image kind (`photo` / `illustration-svg` /
  `css-background` / `none`), alt, natural size, loaded state, and
  `humanMoment: "NOT_DETERMINED — judge from the screenshot"`.

Default mode (no `--render`) is unchanged: evidence + interpretation
(`NOT_PERFORMED` by the script) + empty `designImplications`.

## Fase 4B — desktop-1920 verification (11 Des 2026)

14 records were promoted with status `VERIFIED — rendered desktop 1920px, 11 Des 2026; mobile 390 pending`:
`heritage-story-plus-live-stock-row`, `location-menu-ledger`, `photo-first-quote-form`,
`three-tier-service-cards-plus-ala-carte`, `press-quote-wall-six-angles`, `gift-finder-by-recipient`,
`named-product-personas-plus-expert-consult`, `delivery-promise-trio-plus-size-ladder`,
`named-suite-rate-table`, `story-first-location-page-with-faq`, `room-chooser-by-traveller-type`,
`welcome-line-plus-location-count-row`, `quote-statement-plus-category-tiles`,
`multi-location-row-plus-origin-story`.

Their sources were rendered live in a browser at desktop 1920x959 on 11 Des 2026 (browser-task
`e096f905`; screenshots in the task snapshots). Counts were verified against the live DOM where the
run recorded them (Dishoom FAQ 11, Oasi FAQ 13, Patch grower counts in both sections, Smithfield
$165 vs $169) and otherwise re-verified by text fetch (Fase 4A) plus render confirmation. This is a
deliberate, labelled PARTIAL verification: the 1440 + 390 renders required by the rule above are
still owed — `renders.1440` points to an owed `-1920.png` path and `renders.390` is NOT CAPTURED;
the run's screenshots are binary and pending upload to `data/patterns/renders/`. Mobile 390 and
1440 renders remain owed before these records count as fully verified.

NOT promoted in this run: Campfire Cycling (Wordfence 503), Angry Catfish (timeout), Estéban
(Cloudflare hard block), Château Le Tour (DNS not found) — 4 failed, no substitutes. The
Dellarocco's and Bohemia snapshots captured the WRONG domains (a landscape-design company in
Middleboro, MA, and a bar in Kassel, Germany) and are NOT evidence for the intended sites —
no records were created from them.

## Fase 4B (bagian 3) — 1440 + 390 renders (11 Des 2026)

Playwright/Chromium run at 1440 + 390 (`workspace/ades-phase4b3/logs/render-run.json`, 15:05 WIB): 9 of 14 sources rendered at both widths (Poilâne, Skip's, Spoke, Bloomscape, Patch, Dishoom, Oasi, Flour, Roots); Levain, The Sill, Grace & Thorn and Smithfield timed out at 60s on both widths (slow via the egress proxy, not proof the sites are down — all four rendered in the cloud-browser run); Tartine returned HTTP 403 on both widths (bot protection vs this egress IP). Rerun6 (`logs/rerun6.json`, 15:50 WIB) rendered 8 of 12: Campfire (200 both widths — the 12-vs-11 dispute is settled: 11 groups), Château Le Tour, Dellarocco's (`dellaroccospizza.com`) and Bohemia (`bohemiacr.com`) at both widths; Angry Catfish still unreachable (`ERR_EMPTY_RESPONSE`), Estéban still Cloudflare 403.

Fully verified at 1440 + 390 in this run: `photo-first-quote-form`, `gift-finder-by-recipient`, `named-product-personas-plus-expert-consult`, `story-first-location-page-with-faq`. Held at desktop-1920 status with open discrepancies noted in the records: `heritage-story-plus-live-stock-row` (35 `<img>` tags counted vs record images 16), `three-tier-service-cards-plus-ala-carte` (20 `<tr>` vs 16 a-la-carte rows — header rows likely, unproven), `room-chooser-by-traveller-type` (horizontal overflow 1168px at 1440 / 2218px at 390 — anomaly, re-check owed; FAQ evaluator caught only 2 accordion headings, a method failure, not evidence against FAQ 13), `quote-statement-plus-category-tiles` (25 `<img>` vs record 18; 'Order now' absent at 390 — mobile nav hides it), `multi-location-row-plus-origin-story` (5 location names counted in text vs 6 named including Rumson coming soon).

New records from rerun6: `service-price-ledger-by-system` (Campfire, 11 groups), `five-spacious-rooms-plus-starting-rate` (Château Le Tour), `brooklyn-neapolitan-pizza-hero` (Dellarocco's), `named-rooms-plus-glamping-stay` (Bohemia). Not claimed: Château table d'hôte €28 and 7 bedrooms (not found in live DOM); Dellarocco's 390 overflow 590px is an anomaly to re-check, not a broken-site claim; Campfire 43–46 console errors per width are noted, not proof of breakage; Bohemia 10–12 of 60 images loaded at measure time (likely lazy-load). Screenshots (`renders/` + `renders6/`) are PNG binaries pending upload to `data/patterns/renders/` by the owner via GitHub web.


## Gaps — what is NOT in this library (honest list)

Closed 2026-12-03: the motion-pattern gap — the 8 v2.5 motion patterns now exist, each measured by recorded interaction (see § Motion measurement). What remains NOT VERIFIED in motion: Lenis on a real touch device (this VM has no touch input — the disable path is code-only), and any motion pattern mined from a live reference site (the demo is a fixture, not a reference site).

1. **The 20 reference-library sites were NOT rendered.** All 20 sites in
   `docs/reference-library.md` (Tartine, Poilâne, Levain, Flour, Angry
   Catfish, Campfire, Skip's, Spoke, The Sill, Bloomscape, Patch, Grace &
   Thorn, Estéban, Roots, Dellarocco's, Dishoom, Bohemia, Oasi, Château Le
   Tour, Smithfield Inn) are live and reachable by the text-fetch tool
   (Poilâne's homepage was re-fetched 2026-12-02 and is up), but this VM's
   Chromium cannot reach the web at all: direct navigation fails with
   `ERR_TUNNEL_CONNECTION_FAILED`, the egress proxy returns 0 bytes to
   curl, and Chromium with the proxy configured fails the same way. No
   pattern was taken from any of them — per the rule, a pattern is only in
   the library if its source was actually rendered. Their STEAL/AVOID/BAN
   notes in `docs/reference-library.md` remain text-only evidence from
   2026-12-01 and are NOT patterns in this library. Re-rendering them
   needs a machine whose browser can reach the web, or the live-browser
   agent; the inspector's `--render` mode is built for exactly that run.
2. **No pattern from Sela Botanika R2 or Core benchmark.** Both were
   rendered and measured; Sela R2 lost both its verdicts (0/2) and Core's
   hierarchy win is already covered by existing patterns. Deliberately
   omitted, not missed.
3. **Photo-type human-moment judgment is manual.** The inspector records
   `NOT_DETERMINED` for it by design. Every `humanMoment` claim in this
   library was judged by looking at the render, and the renders are on
   disk for anyone to re-check.
4. **Renders are local-file renders.** Arunika and the benchmarks were
   rendered from local files, not from their live URLs (Arunika has no
   live URL — it is a file the owner showed). Google Fonts were blocked in
   the sandbox for some builds, so typography measurements are on fallback
   fonts where noted in the teardown; weight/caps/tracking — the things the
   patterns actually specify — survive the fallback.
5. **Phase 4 rank-5 patterns are source-level only.** `room-first-hero-italic-resolution`
   and `room-fit-discovery-by-need` (§ Phase 4) were read via GitHub MCP
   at named SHAs, not rendered; they have no `data/patterns/*.json`
   records and no renders. Promotion to canonical records — renders at
   1440 + 390 plus a Phase 4 generation using them — is owed in the
   Phase 4 after-run.


## Cross-cutting quality benchmark

See `docs/benchmarks/pangkas-senja-v41.md`. Pangkas Senja v41 is an owner-rated, source-inspected benchmark, not a render-verified pattern. Use as a critical lens, not a template.

## Commercial and resource reference companions

- `docs/reference-intelligence/business-site-deep-audit-2026-12-04.md` contains the refreshed 20-site offer/content/IA research. These pages were inspected as text/DOM sources, not rendered in this audit; they are not measured visual patterns.
- `docs/reference-intelligence/resource-catalogue.md` classifies the 80 original resource names. It is a supporting catalogue, not a dependency checklist or pattern source.
- Only add a pattern to `data/patterns/` after rendering/driving the actual source at the required viewports and recording evidence in the canonical record shape. Commercial text, screenshots in a gallery, and a tool's marketing page do not qualify.

## Fase 5 — Pangkas Senja v41 + Arunika as canonical examples (11 Des 2026)

**Correction to the record.** The owner benchmark pair (Senja v41 + Arunika)
was already mined for patterns in v2.4 (12 Arunika patterns, 4 Senja v2.3
anti-patterns) and Senja v41 already had a benchmark note
(`docs/benchmarks/pangkas-senja-v41.md`) — but neither site existed as a
machine-usable example: `examples/` held only Roda Pagi, with no
brief/contract/content pack for either site, so the compiler could not
regenerate them and no new build could reuse them. Fase 5 closes that gap:
`examples/pangkas-senja/` and `examples/arunika/` now hold reconstructed
briefs + v2.7 contracts + content packs + READMEs. Both briefs are labelled
`RECONSTRUCTED FROM FINAL HTML — no original brief` in every file: both
sites were built **without an original brief** (the owner asked for the best
possible ADES website, iterated dozens of times), so every fact traces to
the final HTML files (SHA-256 `c7663dd3…` Senja, `40e6ff4b…` Arunika).

**Render run.** Both source files were rendered at 1440 + 390 in
Playwright/Chromium (`workspace/ades-phase5/logs/render5.json`, 19:01 WIB):
0px horizontal overflow on all four renders; Senja hero 900px/844px,
Arunika hero 761px/1081px; Senja 0 console errors / 0 failed requests
(self-contained), Arunika 3 failed requests (Google Fonts Archivo + GSAP
CDN blocked by the sandbox egress — fallback fonts used; not a broken
site). The pin-scale drive and the process step-change drive were recorded
by scrolling, per the § Motion measurement rule. Screenshots
(`workspace/ades-phase5/renders/`, 4 PNG) are binary and pending upload to
`data/patterns/renders/` by the owner via GitHub web.

**New records (4):**

- `annotated-hero-photo` (Senja) — eye-toggle reveals 2 expert annotations
  on the hero photo (01 Fade, 02 Garis rambut). Dots + labels measured in
  the DOM at both widths; the toggle show/hide was read from source, NOT
  driven by click — driving owed.
- `monument-wordmark-hero` (Senja) — giant gold-outline SENJA wordmark
  (~90vw) pinned over a darkened photo, shrinking on scroll. Pin-scale
  DRIVEN at 1440 (1.0 → 0.5657 → 0.3 at scrollY 0/400/800); no pin-scale
  on mobile (transform none).
- `sticky-scrollytelling-process` (Arunika) — 4 sticky process panels,
  big step number driven (01 → 03 → 04 at both widths); pin column is
  `position: sticky` at 1440, static at 390.
- `dimensional-price-range-annotation` (Arunika) — one dimension line
  spanning Rp35.000 → Rp120.000 (track 788px at 1440, 171px at 390;
  service names hidden on mobile, prices + mid label remain).

**Not claimed.** The two sites' photos are embedded base64 data URIs in
the single-file builds — no standalone asset files exist in the example
dirs, and Arunika's photos carry no rights statement at all (Senja's are
Wikimedia CC, credited). `imagery[].localFile` paths (`assets/*.jpg`) are
canonical paths, not files in the repo; `ades build --validate` with a
contractDir will fail the file-existence check until the owner extracts /
uploads them. The 5th FAQ in the Senja pack ("Jam berapa slot terakhir?")
is assembled from booking-section facts, not an original FAQ entry.
Arunika's FAQ answers and both sites' gallery captions are condensed to
short factual versions so each section stays under the 160-word gate
(Arunika gallery: 152 words — tight, re-check before adding words).
