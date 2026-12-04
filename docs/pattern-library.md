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


## Cross-cutting quality benchmark

See `docs/benchmarks/pangkas-senja-v41.md`. Pangkas Senja v41 is an owner-rated, source-inspected benchmark, not a render-verified pattern. Use as a critical lens, not a template.

## Commercial and resource reference companions

- `docs/reference-intelligence/business-site-deep-audit-2026-12-04.md` contains the refreshed 20-site offer/content/IA research. These pages were inspected as text/DOM sources, not rendered in this audit; they are not measured visual patterns.
- `docs/reference-intelligence/resource-catalogue.md` classifies the 80 original resource names. It is a supporting catalogue, not a dependency checklist or pattern source.
- Only add a pattern to `data/patterns/` after rendering/driving the actual source at the required viewports and recording evidence in the canonical record shape. Commercial text, screenshots in a gallery, and a tool's marketing page do not qualify.
