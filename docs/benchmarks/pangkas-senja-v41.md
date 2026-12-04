# Pangkas Senja v41 — Gold Standard Benchmark

**Role:** Tier 0, cross-cutting quality benchmark for ADES. It is a benchmark, not a universal template and not a runtime dependency.  
**Source:** `Pangkas Senja Hero v41.html`, supplied by the operator on 2026-12-04.  
**Source fingerprint:** SHA-256 `c7663dd379174198eedc8ae1f58f1c5998919535caf6e9d995db989fac38a7cb`; 2,271,415 bytes; 1,699 lines.  
**Owner rating:** **9/10 — USER-PROVIDED**, not an independent ADES or browser score.  
**Inspection status:** **SOURCE-INSPECTED**. Static HTML/CSS/JS structure and revision notes were examined. A local browser render could not be verified in this environment (`ERR_BLOCKED_BY_ADMINISTRATOR` on file and localhost navigation). Therefore visual, responsive, accessibility, performance, and interaction QA are **NOT VERIFIED** by this audit.

## Paired benchmark

Read this with [Arunika Barbershop](arunika-barbershop.md). Pangkas is the stronger cross-cutting creative/art-direction benchmark; Arunika is the complementary commercial interaction comparator. The pair is intentionally not a single template: choose hero composition and interactions from the approved brief, available media and visitor task.

## Why this benchmark matters

Pangkas Senja is a rare ADES artifact that contains both a finished design and a legible history of design judgement. Its comments record choices that were tried, rejected, and simplified after operator feedback. ADES should learn from those decisions, not merely imitate the final screenshot.

**Implementation is not the benchmark.** The only `<h1>` in the source is visually hidden; the visible SENJA wordmark is a paragraph. That is a project-specific choice, not a semantic pattern to copy blindly. Keep a visible, meaningful semantic H1 in new work unless an explicit, tested design/accessibility decision justifies otherwise. The source is also a 2.27 MB single-file bundle with embedded fonts, eight images and four vendor scripts. Its own v39 comments tie late animation glitches to parsing a large base64 payload. Learn from the design decisions, not the monolithic delivery format.

The site is a fictional barbershop demo. Its business identity, address, hours, prices, barber profiles, availability and booking confirmation are illustrative—not factual business intelligence. The footer identifies the photography as licensed illustration, not documentary photography of this business. The booking form explicitly remains a demo: it does not send or store data and has no real availability backend or WhatsApp handoff.

## What to learn from it

### 1. A hero with a specific point of view

The final “Mata Barber” direction uses a Frame + Interlocked composition: a grounded copy panel, service photograph, duotone treatment, oversized SENJA wordmark, and two image-anchored craft annotations (fade and hairline) that can be toggled. The annotations are not floating decoration: their anchors are calculated against the displayed image crop.

**Transferable principle:** make the hero express a real, ownable detail of the service. Where annotations are used, anchor them to visible evidence and recalculate their position when the image crop changes.  
**Do not transfer:** the SENJA wordmark, espresso/gold/ember palette, exact grid, image, copy, or barbershop-specific annotations.

### 2. Information architecture that helps a customer decide

- A dotted-leader price ledger makes service, short description and price scan together.
- The hero carries a compact, static proof line; the full price list remains in the services section; the selected price remains visible in the booking summary. Each placement has a different job instead of repeating a moving banner.
- Service and barber choices use explicit selected states. Choosing a service from the pricing section or a barber from the barber section preselects the corresponding booking option and takes the visitor to the booking step.
- The five-step booking flow covers service, barber, date, time slot and name, with a live summary and progress feedback. This is a demo interaction, not real inventory or reservation logic.
- Three concise FAQs answer actual first-visit objections; the page does not pad the FAQ to hit an arbitrary count.

**Transferable principle:** connect discovery, comparison and action through shared state. Keep the price visible at every decision point. Only build a multi-step booking widget when the project actually needs that complexity.

### 3. Motion as a selective design tool

The final source records several meaningful removals:

- **v20:** the gold price marquee was removed after operator feedback that moving text was difficult to read and its point was unclear. Static proof, a price ledger and a booking summary preserve the information.
- **v35:** the broad section-reveal system was removed after 18 elements flashed from visible to hidden when scroll triggers fired. It was not replaced with another global reveal system.
- **v39:** two late JavaScript hero entrance tweens were removed after the source's large embedded payload contributed to content appearing and then disappearing. The main hero entrance moved to CSS so the first paint is stable.
- **v17:** the OGL/WebGL shader was removed. The final version does not use WebGL as a badge of quality.
- Decorative hover treatments and the carousel's drag interaction were also reduced; meaningful controls, keyboard interaction and native touch scrolling remain.

The final file still uses motion selectively: Lenis, purposeful pinned/scrubbed sections, a desktop horizontal gallery, a closing CTA heading character entrance, and small state transitions. The lesson is restraint and continuity—not “no motion”.

**Transferable principle:** default to visible, readable content. Motion must improve hierarchy, explain state, or support a real interaction. Test first paint, script failure, resize, reduced motion and the complete scroll journey before keeping an effect.

### 4. Responsive composition is intentional

The horizontal gallery is enabled only for wider screens (the source uses a 1021px threshold); smaller layouts retain a conventional gallery layout. Its travel distance is calculated from the final figure's visible edge and the actual clipping/pin boundary, rather than assuming `scrollWidth - innerWidth` is correct. The code comments document previous calculations that left the final figure partly hidden.

**Transferable principle:** calculate the actual visible endpoint, invalidate measurements on resize, and verify the last item is fully visible with no document-level horizontal overflow. A desktop-only interaction needs a deliberate mobile alternative.

### 5. A coherent design system

The file defines named roles for its warm palette, Fraunces/Inter typography, type scales, line strengths, radii and motion durations. The v36 comments explicitly consolidate values and remove duplicate hover rules.

**Transferable principle:** define one token per job and reuse it. Harmonisation should reduce arbitrary exceptions, not flatten every section into the same layout.

## Patterns to update in ADES

| Existing pattern / rule | Benchmark-informed treatment |
|---|---|
| `price-marquee-handoff` | Optional, not a default or universal hero requirement. Keep only when it conveys useful, non-duplicated information and remains readable. A static proof/price handoff is valid design intent. |
| `splittext-character-reveal` | Do not prescribe it for the hero H1. Pangkas moves the character entrance to a short closing CTA H2; preserve a stable, readable plain-text H1. |
| `ogl-shader-signature` | Optional specialist treatment, not a quality requirement. The final 9/10 USER-PROVIDED benchmark deliberately ships without WebGL. |
| `lenis-smooth-scroll` | A conditional enhancement, not something every desktop build needs. Native scroll is the baseline; manage anchor links and reduced-motion/touch fallbacks if Lenis is chosen. |
| `horizontal-scroll-gallery` | Add the desktop-only/mobile-static split and measured last-item visibility rule. Do not generalise the three-pin composition as the default. |
| `option-grid-booking-live-summary` | Extend the pattern to include cross-section preselection and a clear demo/backend boundary. Do not imply live availability unless a real source exists. |
| `faq-accordion-objections` | Size the FAQ to the real objections (for example, three useful questions can be enough); do not pad to meet a fixed minimum. |

### New pattern candidate — annotated service hero

The final “Mata Barber” hero suggests a distinct pattern: a service photograph treated as a composition, with a small number of grounded annotations identifying visible craft details, a toggle for the second reading, and crop-aware anchor positioning. It is a **candidate only**. Do not add it to the selectable, render-verified pattern library until 1440px and 390px renders, crop/resize states, keyboard behavior, no-JS behavior and reduced-motion behavior have been captured and checked.

## v2.6 compatibility gap — do not silently bypass

The existing v2.6 contract/validator still requires a marquee-or-ticker hero handoff, persistent marquee/ticker motion, at least two named motion patterns including scrub and pin, and a bounded pin/WebGL/horizontal budget. The source inspected here removes the marquee and has three pin triggers in its JavaScript, while retaining selective scrub/pin motion. This means the benchmark is **not evidence of a clean v2.6 contract pass**. The three source pin triggers are the desktop hero wordmark, the horizontal gallery and the process section; together they also exceed v2.6's maximum pin count of two. Their presence in a high-rated owner example does not justify raising that cap without measured rendered continuity and a versioned rule change.

Do not fake a marquee, mislabel a static strip, or weaken the frozen v2.6 validator. Record the following for a versioned v2.7 design:
- allow a deliberately static hero handoff and zero persistent motion when justified;
- allow zero scrub/pin patterns when the brief does not benefit from them;
- make motion budgets express the approved composition rather than requiring effects to fill a quota;
- retain rendered continuity, accessibility, reduced-motion and overflow gates.

Until a versioned schema and validator implement and test those choices, existing v2.6 requirements remain binding for v2.6 projects.

## Evidence and reuse boundaries

- The 9/10 is the operator's rating, not independently reproduced in this inspection.
- Static source inspection is not rendered QA. Do not claim the final page passed responsive, accessibility, performance or interaction tests based on this note.
- The embedded photos carry third-party attributions in the source footer; fonts and bundled GSAP assets have separate provenance/licensing. Do not copy embedded image/font/vendor bytes into client builds from this benchmark. Re-source assets and verify rights.
- The website's fictional facts and demo booking behavior must never be presented as real commercial facts or production functionality.
- Treat the original HTML as a local analysis source. ADES stores extracted principles and measured patterns, not a copied brand identity or an unlicensed asset bundle.

## How agents should use this benchmark

1. Read this benchmark alongside the approved brief and the relevant category-specific rendered references.
2. Extract one or more applicable principles; state what is borrowed, avoided and banned for the current client.
3. Compare quality by aspect—hero, information hierarchy, content rhythm, service/price clarity, booking, responsive behavior, interaction and restraint—not by copying the same section order.
4. Keep benchmark-derived claims labelled SOURCE-INSPECTED until rendered evidence exists.
5. Use the v2.6 schema honestly. If the best direction requires a rule that v2.6 cannot express, record the limitation; do not falsify the contract.


## Paired owner benchmark — Arunika Barbershop

Read [Arunika Barbershop](arunika-barbershop.md) beside this note. Pangkas v41 contributes the stronger immersive-photo art direction, expert second-reading annotations and deliberate editorial motion; Arunika contributes the complementary split-hero treatment, linked booking choices, live summary, preselection and bounded sticky context. Neither is a master template. The source fingerprints and inspection boundaries are recorded separately; principles may be used without copying either site's identity or assets.
