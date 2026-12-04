# Arunika Barbershop — Commercial Interaction Benchmark

**Role:** Companion owner benchmark to [Pangkas Senja v41](pangkas-senja-v41.md). Arunika is strongest here as a commercial decision-flow and interaction comparator; it is not a universal layout template and not a runtime dependency.

**Source:** Operator-uploaded `Arunika Barbershop.html`, inspected 5 December 2026.  
**Source fingerprint:** SHA-256 `40e6ff4b6ef01a61616e43505c35d9d6b679dd9ee308c50e32de05a0e592dd6c`; 2,886,535 bytes; 1,798 lines.  
**Inspection status:** **SOURCE-INSPECTED** for this upload. CSS, HTML and JavaScript were examined. A new browser render / interaction replay of this exact upload was not verified in this pass. Older Arunika comparator records in `data/patterns/` retain their own 2 December 2026 render evidence; do not silently transfer that evidence to this upload.

## Why Arunika belongs beside Pangkas

The two projects teach different but complementary strengths:

- **Pangkas Senja v41:** stronger art direction and photographic composition; a full-bleed, treated image; a name-as-monument; expert annotations tied to the real photo crop; editorial storytelling; a controlled profile carousel; selective scroll choreography; and a guided multi-step booking experience.
- **Arunika Barbershop:** clearer commercial packaging; an integrated split hero with a full-height working photograph; service cards with price and duration; option-grid booking; live price/selection summary; a bounded sticky summary; cross-section preselection; and practical proof / visit / FAQ structures.

The common quality is not a shared palette, font, section count or effect stack. Both make the photograph and the visitor's next decision feel central. Pangkas shows how to make a brand memorable; Arunika shows how to make a service easier to choose and book.

## What the source shows

### 1. The hero photograph is a composition, not a thumbnail

The hero is a split layout (`.hero-grid`, CSS lines 102–137): the copy occupies roughly 1.05fr and the photograph roughly .95fr within a hero up to 88vh / 760px. The photo fills the entire right column, while a left-to-right gradient blends its edge into the charcoal copy field. A concrete proof badge sits over the photograph rather than below it.

The source image depicts a barber cutting a client's hair. It communicates the service in progress, not merely the room or equipment. The useful decision is the relationship between copy and image: the two columns read as one continuous scene, not a copy card beside a framed photo.

**Use when:** the visitor needs a clear promise and CTA beside a human working moment, and the photograph is strong enough to own a substantial part of the hero.

**Avoid:** reducing the image to a small decorative card, adding a border that separates it from the hero, or copying the floating badge's availability promise without verified operational truth.

### 2. Choose full-bleed or split from the asset and the message

Arunika and Pangkas are not competing recipes. Arunika's full-height split preserves a readable text field while giving the working photo almost half the visual stage. Pangkas uses a single immersive photo across the hero, then puts its oversized wordmark over the scene.

Use the split when copy and task clarity need their own protected field. Use full bleed when one exceptional image can carry the scene and the brand has a strong visual statement to interlock with it. Neither ratio is a universal rule. A small, boxed photo occupying roughly 40% of a tall hero can be underpowered; that is a composition diagnosis, not a requirement that every hero be 100% photographic.

**Operator-proposed exploration, not a source pattern:** test a high-quality transparent cut-out subject over a separately art-directed background when the subject can be sourced or created with clean edges, consistent lighting, believable shadow and appropriate rights. Neither uploaded reference demonstrates this exact cut-out/background composite. Do not manufacture a poor cut-out merely to claim a more advanced treatment.

### 3. Booking is a decision interface with visible consequences

The booking area (CSS lines 192–244; JavaScript around 1350–1579) uses selectable option cards for service, barber and time, plus date and name fields. The summary reflects the selected service, barber, date, time, duration, name and price. A completeness meter explains what remains, and the price updates when the service changes.

Arunika's service links can preselect the matching service in the booking form. Pangkas extends the same idea: service and barber actions from earlier sections preselect the matching choice and move the visitor to the booking task. This cross-section handoff is more valuable than adding another isolated tab or switcher.

The Arunika CTA composes a WhatsApp message and opens the handoff. The message asks the business to confirm; the client-side UI is not proof of live availability or a confirmed appointment. Pangkas's booking end state is explicitly a local demo, not a real reservation, payment or message.

**Use when:** several linked decisions genuinely change the selected service, staff, date/time, duration or price. Keep the current selection and derived summary visible. Let earlier service/team links prefill the relevant field.

**Avoid when:** one simple choice can be made with one control; a large configurator would create unnecessary work; or the page has no approved backend/channel to receive the request. Never imply live availability, a held seat or a confirmed booking without a real source of truth.

### 4. Sticky summary is useful when it follows a long task

Arunika uses `.summary{position:sticky;top:5.2rem}` (CSS line 223). Pangkas's booking summary is also sticky within the booking layout (source CSS line 310, top 86px). Both return to normal flow at narrower breakpoints. The useful behavior is bounded: the summary accompanies the visitor while they complete a related form, then releases with the section.

**Use when:** the form is long enough that the visitor could lose sight of the current choice or total, and the sticky panel remains within the form's section.

**Avoid when:** the form is short, the sticky panel obscures controls, the panel is taller than the useful viewport, or a small screen would become cramped. Use a normal-flow summary on mobile/touch unless a separately tested mobile composition proves otherwise. A visitor request form should not be pinned for the entire page.

### 5. A choice should update the rest of the interface immediately

The option groups expose a selected state, then update the live summary and price. A service CTA from the menu also carries its selected value into booking. This is the pattern's real value: state is shared across the decision journey, not trapped inside the component that received the click.

Keep the implementation accessible: use correct group and radio/pressed semantics, keyboard operation, visible focus, readable selected state and a non-motion fallback. The source's use of `aria-checked` on option buttons is an implementation detail to audit, not a reason to copy its ARIA model without checking role and keyboard behavior.

When typed visitor content is reflected elsewhere, use DOM text APIs or correctly escape it. Arunika builds toast text nodes for the visitor's name and escapes user text before it enters the confirmation HTML. Preserve that safety boundary in any implementation.

### 6. The FAQ is a real animated disclosure, not an abrupt display swap

The stylesheet contains earlier `display:none/block` declarations, but a later block (CSS lines 475–486) overrides them with a grid-row transition from `0fr` to `1fr`, an opacity transition and an overflow-hidden inner wrapper. Its JavaScript toggles the open state and `aria-expanded`. Pangkas also uses the grid-row technique and delays hiding the closed panel until its transition finishes.

The transferable lesson is to animate the disclosure container's measured/available height and opacity, not to switch `display` directly between none and block. Respect reduced motion and preserve the native/keyboard disclosure semantics.

### 7. A carousel can be a controlled, touch-native browsing task

Pangkas's barber profiles use one full-width poster per view, previous/next buttons, a counter and progress rail. The track supports touch scrolling and keyboard arrows, with scroll-snap as a no-JavaScript fallback; the script-enhanced transition is deliberately bounded. The 100%-width poster avoids ambiguous partial cards.

Use this for a small set of visual profiles or work examples. Keep manual control and natural touch scrolling. Do not convert prices, essential instructions or a required booking sequence into a hidden horizontal track.

### 8. Motion is a vocabulary, not a bundle

Arunika contains multiple motion layers (hero entrance, badge/status movement, reveals, card feedback, price interpolation, scroll progress and sticky-header state). Pangkas's later iterations remove several effects that were decorative or hard to read, retaining only the movements that carry meaning.

Do not copy the complete Arunika motion stack or the Pangkas scroll stack. Select one interaction model that reduces visitor effort: a live summary for configuration, a swipeable gallery for browsing, a bounded sticky summary for a long form, or a scroll-led chapter for a genuine sequential story. A tab is not automatically useful simply because it is interactive; a pin is not automatically useful because it looks advanced. The visitor must be able to read each state, understand the progression and recover/skip where appropriate.

### 9. Rhythm needs variety and a common visual grammar

Arunika varies section roles: service cards, booking configurator, explanatory benefits, numbered process, photo gallery, testimonials, visit facts, FAQ and a closing CTA. The lesson is to vary composition with the visitor's changing task, not to make every section arbitrarily different. Pangkas demonstrates a more authored transition between its editorial scenes.

Carry a small set of visual anchors across the page—grid alignment, type roles, image treatment, a signal colour with one meaning, recurring material or graphic detail. Asymmetry should relate to a shared grid and have a visible compositional reason. Distinct sections should feel like chapters of one site, not unrelated design experiments.

Arunika's large “Dibangun Dengan” source/tool wall is provenance disclosure, not a customer-facing conversion pattern. Do not reproduce its 26-card wall or its very long page height as a default business-site section. Keep implementation credits in project documentation or a concise footer only when the visitor needs them.

## Reusable principles and non-copy boundaries

| Keep as a principle | Do not copy as a template |
|---|---|
| Working photograph integrated into the hero; proof placed where it helps the decision | The charcoal/amber palette, Archivo fonts, exact split or floating badge |
| Linked option cards + live derived summary for genuinely multi-choice booking | The exact barber names, prices, duration, WhatsApp destination or business claims |
| Earlier CTAs preselect the matching later choice | A fake booking/availability guarantee |
| Sticky summary bounded to the long booking section and released on mobile | A page-wide sticky form or forced pin |
| FAQ disclosure animates smoothly and remains accessible | Display toggles that hide content abruptly |
| Motion is selected by task and can be absent | The whole reveal/parallax/pulse/hover bundle |
| Layout varies while shared grid/type/material cues preserve cohesion | Copying the 10-section order or the 26-card source wall |

## Reuse and evidence boundaries

- This is a source-inspected companion benchmark, not a newly render-verified pattern record.
- Existing Arunika records in `data/patterns/` retain their original measurements and render provenance. This note does not upgrade those records or claim a new render.
- The newly uploaded file's images, fonts, code and vendor libraries are not granted for reuse by inspection. Re-source or independently license assets and dependencies.
- No conversion uplift, real-world performance, accessibility conformance or transaction completion is inferred from these source files.
- Pair with `docs/benchmarks/pangkas-senja-v41.md`; read both as complementary benchmarks, not as competing templates.
