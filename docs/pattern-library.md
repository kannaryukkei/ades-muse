# ADES-Muse Pattern Library (v2.4)

**Built:** 2026-12-02 · **Status:** v2.4 library, mined from renders — not from text descriptions.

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
verified. All 20 records in this version are `VERIFIED — rendered locally
in Chromium 2026-12-02`. Anything the DOM cannot establish (e.g. whether a
photo shows a human moment) is marked as judged from the render, and
anything not established is left out — see § Gaps.

## Index — 16 patterns, 4 anti-patterns

### Hero

| Pattern | Source | What it is, in one line |
|---|---|---|
| `hero-promise-h1` | Arunika Barbershop | H1 = 3 promises, 1 line each, 68.8px/900/uppercase, 3rd line amber + underline. |
| `live-status-pill` | Arunika Barbershop | Pulsing green dot + "BUKA HARI INI · 10.00–21.00 WIB" directly above the H1. |
| `hero-photo-human-moment` | Arunika Barbershop | Human moment (barber + client, faces visible) fading into the hero background, floating proof badge on the photo. |
| `named-stats-strip` | Arunika Barbershop | 3 named stats below the CTAs, each a big value + one explanation line (Rp35rb / 45 mnt / 3 barber: Andi, Bimo, Reza). |
| `price-marquee-handoff` | Arunika Barbershop | 43px amber marquee below the hero, prices + promises, pauses on hover. |
| `hero-evidence-strip` | Roda Pagi (7/10) | 4 checkable facts below the hero sub + a live open/closed pill; the time supports the promise, it does not replace it. |
| `licensed-photo-hero` | Roda Pagi (7/10) | Licensed real photo of the actual work as the hero; credited in the footer, never presented as the business itself. |
| `hero-price-strip-three` | Advanced benchmark (verdicts #5, #9) | 3 named prices under the H1, ruled off above and below, + live pill; honest SVG caption. |

### Sections, rhythm, type, motion

| Pattern | Source | What it is, in one line |
|---|---|---|
| `section-head-h2-plus-sub` | Arunika Barbershop | 9/9 sections open with H2 + one specific sub-paragraph. (Correction: the v2.2 teardown called these "kickers" — there is no kicker element in the file; the head is H2 + sub.) |
| `no-two-sections-share-layout` | Arunika Barbershop | 11 blocks, no two sharing a layout; heights 43–2,932px; two dark tones + amber jolt. |
| `option-grid-booking-live-summary` | Arunika Barbershop | 3 option grids (service / barber / time, 16 options) + live summary card with price, always visible. |
| `faq-accordion-objections` | Arunika Barbershop | 6 FAQ accordions answering real objections — honest proof without invention. |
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
- Also rendered and measured for comparison (no pattern taken): Senja v2.2
  (H1 84px/700, 3 `:hover`, 1 transition, 0 green elements, 0 FAQ),
  Senja v2.3 rematch (H1 56px/900, 3 lines, 8 green elements, 6 FAQ),
  Sela Botanika R2 (lost both its verdicts, 0/2 — no pattern taken from a
  losing build), Core benchmark (won verdict #4 on hierarchy, but its
  pattern is already covered by `section-head-h2-plus-sub` + `hero-price-strip-three`).

## § Workflow — what the builder must do differently (v2.4)

This is the binding part. Read it as instructions, not advice.

1. **Pick patterns FROM this library, named with sources.** Every section
   of a new build names the pattern it uses and the record it comes from
   (e.g. "hero: `hero-promise-h1` (Arunika); booking:
   `option-grid-booking-live-summary` (Arunika); price list:
   `dotted-leader-price-ledger` (Simplified)"). A section with no named
   pattern is not a design decision — it is invention from prior, and it
   is no longer acceptable.
2. **Inventing a section from prior is not acceptable.** If no library
   pattern fits the brief, the builder says so in the handover and mines a
   new pattern first (render a source, measure it, add a record with
   renders) — it does not improvise a layout and call it a pattern.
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
3. **No motion pattern.** Arunika's spring tokens (3 curves, 180/320/600ms)
   and Roda Pagi's GSAP reveals are real, but motion cannot be measured
   from a still render, and this pass mined stills only. A motion pattern
   needs a different measurement (recorded interaction), not a screenshot.
4. **Photo-type human-moment judgment is manual.** The inspector records
   `NOT_DETERMINED` for it by design. Every `humanMoment` claim in this
   library was judged by looking at the render, and the renders are on
   disk for anyone to re-check.
5. **Renders are local-file renders.** Arunika and the benchmarks were
   rendered from local files, not from their live URLs (Arunika has no
   live URL — it is a file the owner showed). Google Fonts were blocked in
   the sandbox for some builds, so typography measurements are on fallback
   fonts where noted in the teardown; weight/caps/tracking — the things the
   patterns actually specify — survive the fallback.
