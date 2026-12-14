# Hero Patterns (ADES)

A repeatable method for building a hero section that carries the site — written
so **any AI** can run it. It is a companion to `ADES.md` and to the portable
Playbook (`docs/ades-playbook.md`); if this file and `ADES.md`
conflict, `ADES.md` wins.

**Status:** pure version, 2026-12-03. Only variables that directly change the
quality of the hero. No business data, no project examples, no prices, names,
addresses, hours, or photos in here — every rule is stated so it applies to
the next project, not the last one.

**Why this file exists:** across verdicts #11–#17 the hero was the weakest
part of the build and the most-named bottleneck — three straight verdicts
called it the wall — while the QA gates measured it softest. A defect-free
build can still read as a template when its hero is a raw photo with text
dropped on it. This file is the hero-first correction: build and judge the
hero before the rest of the page.

**Sources:** 12 researched hero references (§1), the @designgrids carousel
(§1b), the unslop redline method (§5, [heydamir/unslop](https://github.com/heydamir/unslop)
by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0 — credit
+ link back in any adaptation), one seven-iteration hero arc that moved
an owner score from 8.25 to 8.5 (verdict #17, §4), and the HERO FORCE
research plus the three-direction arc that followed it (§3, §4i) — including
the direction the owner approved as his favourite.

**How to use this file:** hero-first. The hero is built first and judged
first — before the sections below it. The hero gate (§3) and the HERO FORCE
gate (§3) run with the commercial QA gates: a failed gate is a failed QA run,
not a note. The verdict always asks the hero question (§6).

---

## 1. What good looks like — the researched formula

### 1a. Twelve references actually read

| # | Reference | Why it matters | What to steal |
|---|-----------|----------------|---------------|
| 1 | Terminal Industries (Awwwards SOTD Sep 2025, Webby 2026 nominee) | Homepage as a film opening: golden-hour scene, then the same scene re-read as machine vision | One scene, two readings (§H4) |
| 2 | United Carriers (Awwwards SOTD Sep 2026) | One continuous camera move on scroll; numbers set as large as the headline | Scroll as film; one big number as proof (§H9) |
| 3 | Shift5 (Awwwards SOTD Mar 2026) | Giant headline + an instrument panel in mono type; the product's own world becomes UI | Instrument panel as a complement (§H3a) |
| 4 | Lando Norris official site (Awwwards Site of the Year 2026) | Magazine editorial: oversized type, every photo captioned with place + year | Caption under every photo (§H2) |
| 5 | Kingston's Barbershop (hero specification, read in full) | Layers: photo → gradient to solid → striped accent → content; clip-reveal H1; mono location tag | Layering instead of a flat photo |
| 6 | Fade barbershop template (premium, read in full) | Floating device mockup showing the real booking UI; before/after gallery | The product's own UI inside the hero (§H3e) |
| 7 | Patagonia / Away / Exhibition Magazine (hero gallery) | Candid photo + one category + pills; macro detail + five words; masthead over full-bleed fashion | The photo must carry its own message; text sits on the photo's quiet part |
| 8 | Airbnb host page (hero gallery) | Interactive hero: earnings estimate + slider + local map — a personal answer before any commitment | Mini-interaction that answers before asking (§H3e) |
| 9 | MUUDS — 14 Hero Layouts (taxonomy, read in full) | 14 compositions: split, full bleed, typographic, editorial grid, collage, centered, frame, sliced, interlocked, stacked, wall, statement, wordmark, immersive | Choose the layout from the assets (§H6); one dominant element; design the mobile version deliberately |
| 10 | Bulgari Eclettica (Awwwards SOTD 2026) | Drag-to-explore, macro photography, chapter navigation | A product page as an expedition, not a poster |
| 11 | Seasats (Awwwards SOTD Sep 2026) | Calm foggy sea; scroll lifts the camera to the ship | Scroll as film; restraint |
| 12 | TypeSafe AI (launch 2026) | Old desktop computer + one hard colour + benchmark as centrepiece | The design point of view is the product's point of view |

### 1b. The main reference — @designgrids carousel

The strongest single source is a 7-slide carousel by @designgrids ("Hero
Designs", source (x) adeebrq) — six hero designs, no motion, no 3D, no
parallax inside the slides at all. The strength comes from typography,
cropping, colour discipline (one accent colour per hero), and dense
micro-detail (tiny mono labels, coordinates, grid lines).

**The shared formula:** the photo is **never** a raw full-bleed background
with text dropped on it. Each hero is a designed page — nav, eyebrow label,
one huge typographic statement, a short subline, one solid and one outline
button, and a proof strip (stats, logos, or annotations) — with the photo
cropped hard, darkened / desaturated / halftone-treated, and framed by grids,
borders, ticker strips, and annotation lines, so the image and the interface
read as **one composition**. The type does the selling; the image supplies
mood and texture.

**Sentry (strongest of the six):** near-black hero. Left half typography,
right half a tight, close-cropped photo of a masked figure, dark and
high-contrast, the face filling the right edge; diagonal hazard stripes cut
across one corner; faint grid lines and tiny code text in the dark field.
Headline: "We see nothing. That's the point." — a paradox that sells privacy
better than any feature list. One accent (gold) matched exactly to the mask.
The photo is treated as a dark, cropped, almost abstract texture — the face
half-hidden, so the mystery *is* the product message.

**"Understand behavior. Not just [data.]" (clearest photo lesson):** black
hero. A grainy, motion-blurred grayscale photo of a person walking, overlaid
with orange pose-estimation graphics — dots and connecting lines tracking the
body, annotation labels, binary-code patterns in the corners. The headline
keeps one word in orange brackets. Pixelated blocks dissolve the photo's edges
into the background. The photo is not shown raw — it is blurred, grained, and
annotated, so it becomes **evidence of what the product does** rather than
decoration. This is the model for §H3c: annotation turns a stock photo into
proof of expertise.

---

## 2. Ten principles (H1–H10)

### H1 — One dominant element; three questions in 5 seconds

The hero must answer: (1) what is this, (2) who is it for, (3) what do I
click. If the headline and the photo are equally heavy, nothing leads. The
5-second test: show the first screen for 5 seconds, hide it, ask the three
questions. Doubt on any one = change the headline first, not the layout.

### H2 — The photo is never raw: five treatments

1. **Grade** — pull the photo toward the brand palette with a *declared*
   tint/overlay. Honesty rule: a licensed photo must not be recolored as if
   that were its real colour. A light, honest tint overlay is allowed; a
   total hue change is not.
2. **Crop** — the subject must survive at every width. Set `object-position`
   per breakpoint and **verify it** (render, don't guess). A photo that loses
   its subject on mobile is the wrong photo.
3. **Ground** — readability of text over the photo is a technique: gradient,
   band, or solid card. Never luck, never a scrim over faces.
4. **Frame** — the photo is presented (border/mat like a print frame), not
   used as wallpaper. A border under ~24px reads as a mistake; 40–80px on
   desktop reads as deliberate.
5. **Caption** — a magazine caption (who / where / when) gives a stock photo
   a place, a time, and a context. A photo without a caption is a photo
   without an address. Licence credit stays with the caption.

### H3 — Elements that complement the photo (Aman's rule)

A strong hero has **at least 2** of the following — site elements that live
ON or AROUND the photo, not in a separate box below it:

- **(a) Instrument panel** — live data from the product's own world, in mono
  type: status, next slot, opening hours.
- **(b) Price/offer chips stuck to the photo's edge** — price as UI on the
  photo, not a ledger below it.
- **(c) Expertise annotation ON the photo** — lines + mono labels showing the
  expert's eye: the points a professional would point at. This is what makes
  a stock photo belong to the brand. Anchors must be grounded (§4b).
- **(d) Magazine caption** — who, where, when (§H2).
- **(e) Mini-interaction in the hero** — a slider, a choice, or a booking
  strip that gives a personal answer before asking for commitment.
- **(f) Type interlocked with the photo** — the headline crossing the photo's
  edge, one line behind the photo, a giant wordmark below it.

### H4 — "The second reading": one scene, two ways of seeing

The strongest pattern in the research: the same scene read twice — as the
customer sees it, then as the product/expert sees it. That second reading is
what turns a stock photo into character: the same photo, but only this brand
could give that annotation. Build it as a toggle, hover, or scroll state —
not as two different photos.

### H5 — Type interlocked, not stacked

- The headline cuts across the photo's edge; at least one word/line crosses
  the photo boundary.
- A giant wordmark (the brand name) runs along the bottom, partly behind the
  photo. It must fit whole — a clipped wordmark reads as a bug, not a
  signature (§4f).
- Line breaks are controlled with explicit spans; sizes use `clamp()`.
- One primary action + at most one secondary, clearly quieter.

### H6 — Choose the composition from the assets (decision tree)

| If you have… | Use… |
|---|---|
| A product/service that needs explaining | Split (5:7 / 4:6, not 50:50), centered |
| One outstanding photo | Full bleed, immersive, frame |
| A strong brand voice, few photos | Typographic, statement |
| Many strong photos | Editorial grid, wall, stacked |
| A memorable name/object | Wordmark, interlocked |
| A brand that must be remembered, with sections below to explain | Sliced, collage, interlocked |

Safe layouts (split/centered/full bleed) explain; bold layouts
(sliced/interlocked/wall/wordmark) impress and explain less — the sections
below must then work harder.

### H7 — Motion: one meaningful movement

- Scroll is film: one continuous camera move; a scene change is a topic
  change.
- Entrance: one clip/blur reveal for the H1; a small stagger.
- No decorative looping, no parallax for its own sake, no hover
  scale/rotate on cards. Motion explains something, or it does not exist.
- A pin only when the scene carries an argument. A pin that holds an
  element in place after the user has scrolled past it is a defect (§4f).
- If information is best understood at once, show it at once. Do not make
  the visitor tap through switchers just to reveal information that belongs
  in the same story.
- For genuinely sequential information, a scroll-led chapter can reduce
  repeated tapping. Pace state changes for reading, not spectacle: each
  paragraph and fact must remain readable; measure start/hold/release;
  provide touch-native swipe or a static stack where pinning is unsuitable.
  Never use a pin simply to satisfy an effect quota.
- For browsing a small set of images, use a manually navigable, swipe-native
  carousel; for linked booking choices, update a live summary; for a long
  form, consider a bounded sticky summary. These are different jobs, not
  interchangeable animation treatments.

### H8 — Mobile is a second composition, not a collapse

- Re-crop for the portrait frame; headline + main CTA fit the first screen
  with no scroll.
- Decide which 1–2 photo elements survive on mobile; hide or move the rest —
  never zoom the whole thing out.
- Annotations / instrument panels become a horizontal scrollable strip on
  mobile, not a long vertical stack.

### H9 — Proof inside the hero

- One real number/fact set as large as the headline. No unverified claims.
- Price up front is proof, not decoration — a price chip in the hero is a
  promise that can be checked below.

### H10 — Template check + 5-second test

- Swap the brand name for another brand's: if the hero still fits, the
  direction is not strong enough.
- Run the 5-second test (H1) before the verdict.

---

## 2a. Paired photo-composition lessons — Arunika + Pangkas

The owner benchmarks demonstrate two different ways to make the image carry the hero:

- **Integrated split (Arunika):** the copy has a protected field; the working photograph fills the other side at full hero height. A gradient makes the columns one continuous scene. The photo remains a primary visual, not a small bordered card.
- **Immersive (Pangkas v41):** one strong image fills the hero; a dark treatment and large brand wordmark interlock with the scene. The photo becomes the world the brand inhabits.

Choose from the image and message, not from a fixed ADES hero template. A full-bleed hero is not automatically stronger; a split hero is not automatically safer. The failure to avoid is an underpowered, boxed image that cannot carry the section's visual weight.

**Photo-first art direction:** shortlist and inspect real candidate assets before locking the hero layout. Evaluate the actual subject, action, light, background clutter, available negative space, crop latitude, rights and truthful disclosure. Test `object-position` separately at 1440px and 390px; do not assume one crop serves both. If no candidate can carry the hero, source a better photograph before adding decoration.

**Transparent cut-out exploration (operator-proposed, not present in either source):** a high-quality subject cut-out can be composited over a bespoke background to create a more ownable scene. Attempt it only when the cut-out is legitimately sourced, edges (especially hair/fine detail) are clean, lighting and shadows agree with the background, and the composition survives mobile cropping. A weak extraction or mismatched lighting is worse than a well-treated original photograph. This is an optional experiment, not an ADES rule.

### The pair's shared rule

The photo and the interface must read as one composition. Put only grounded, useful evidence on or around the photo; integrate the gradient, caption, type and controls into the image's visual world. Do not shrink the photo to a decorative tile, and do not force it to 100% of the hero when the message needs a separate copy field.

## 3. Photo-treatment checklist — the hero gate

Run with the commercial QA gates. **Fail one item = the hero has not passed;
the QA run fails, it is not a note.**

- [ ] Grade declared and honest (no fake recolor)
- [ ] Crop verified per breakpoint (subject survives at 1440 + 390)
- [ ] Readability grounded and measured (text contrast ≥ 4.5:1 body, ≥ 3:1 headline)
- [ ] Magazine caption present (who / where / when) + licence credit
- [ ] At least 2 complement elements (H3) present and working
- [ ] Second reading (H4) present and user-activatable
- [ ] One dominant element; H1 passes the 5-second test
- [ ] Mobile composition designed on its own (not a collapse)
- [ ] Motion: one meaningful movement, no decorative looping
- [ ] Template check passes

### The HERO FORCE gate — five yes/no checks (strength, not just defects)

The checklist above measures absence of defects; a defect-free hero can
still read as a template. HERO FORCE measures strength, on one hero
screenshot — no scroll, no code. **Pass = F1 mandatory YES + total ≥ 4/5.**

| # | Check | YES/NO test on one screenshot |
|---|-------|-------------------------------|
| F1 | **One thing remembered after 1 second** | Show the hero for 1 second, hide it, ask a stranger what they remember. YES if the answer is one sentence — or the brand name (see the F1 revision below). A generic category ("a barbershop") is NO. |
| F2 | **Cannot be swapped to another brand** | Swap the brand name for a similar brand's. YES if the hero feels WRONG — because its statement, numbers, or composition belong only to this brand. Still fitting = NO. |
| F3 | **Visual treated, not displayed** | YES if the photo shows ≥1 visible treatment: total duotone/grade, hard crop, halftone/pixel, masking, annotation on the photo, or type crossing the photo. A raw full-bleed photo with text on it = NO. |
| F4 | **Composition tension** | YES if ≥1 deliberate grid violation is visible: type crossing the photo's edge, scale contrast ≥4:1 between largest and smallest text, extreme asymmetry, or one tilted/floating element. A balanced split or centered layout = NO. |
| F5 | **One unavoidable action** | YES if in 1 second the eye lands on ONE action (one dominant button, one price, one slot, one personal answer) — not two equal buttons + a link. |

**F1 revision — "one thing remembered: a sentence OR the name."** The gate
as first written demanded a sentence. The name-as-monument direction (§4i,
direction C) proved in the owner's eyes that a name can be the remembered
thing: the owner approved it as his favourite hero, as good as or better
than the split hero, more varied and fresh — while the gate as written still
scored it F1 NO. When a gate and the owner disagree, the gate is revised,
not the score inflated. So F1 passes on a sentence **or** the name — never on
a generic category, and never by re-scoring a failure as a pass.

**A self-scored pass does not count.** Record a self-score as a claim, never
as a pass — only the owner verdict ratifies it. Evidence: one build
self-scored 5/5 (gate passed on paper) and the owner rejected it as too
spacey and empty, with failed composition and hierarchy. The gate is a tool
for judging, not a certificate.

---

## 4. Hard lessons from the verdict-#17 hero arc

Seven iterations on one hero, owner score 8.25 → 8.5. Each lesson below was
paid for with a round of work; treat it as a rule, not a suggestion.

**(a) The photo is evidence, not a background.** A raw full-bleed photo with
text dropped on it reads as a stock photo however good the photo is. Crop
hard to the subject, grade toward the palette (declared), melt the edges
into the background, and annotate honestly — the annotation is what makes
the photo belong to the brand (§1b, H3c). If treatment + annotation still
don't make the photo feel like the brand, say so honestly: a replacement
photo is still needed. Treatment is not a substitute for the right photo.

**(b) Annotation anchors must be grounded to a real, visible point — or the
annotation is deleted, not faked.** In the arc, one annotation pointed at a
feature that is not visible in the photo at all (a nape hidden behind the
subject, covered by hands). It was deleted outright; the remaining anchors
were located by visual grounding on the full photo (0–1000 scale) and then
mapped to the rendered crop with the cover-fit formula
(`scale = max(boxW/imgW, boxH/imgH)`, offsets from `object-position`),
recomputed on load, toggle, and resize, and proven with screenshots at
1440 and 390. A leader line that lands on the wrong spot is worse than no
annotation: the owner reads it as sloppiness, not detail.

**(c) Gold underlines and divider lines read as AI-generated; flat gold
reads as editorial.** A thick underline under a gold headline word, a gold
right border where the headline overlaps the photo, and gold horizon/divider
rules made the hero text look AI-generated. Removing every line — keeping
the word flat gold, with no underline and no border — fixed it; the colour
was never the problem, the lines were. Rule: one accent colour, flat, used
rarely. Underlines and divider rules in gold are banned in the hero.

**(d) An unreadable moving marquee is deleted, not restyled.** A gold band
of moving price text below the hero could not be read and had no visible
point. It was removed entirely, with no moving-text replacement. Prices stay
where they belong: the services section, the booking summary, and one static
one-line proof strip. Motion that cannot be read is decoration; decoration
that cannot be read is removed. This bans an unreadable moving marquee in the hero. A legible price marquee used as a section handoff is a different use — see `data/patterns/price-marquee-handoff.json` — the ban here is about legibility, not the marquee form.

**(e) A horizontal-scroll end must be measured against the pin's visible
window, not the viewport.** The classic end formula (`track.scrollWidth −
window.innerWidth`) left the last figure half-visible at the end of the
scroll: it ignored the track's left offset and its right padding, and —
found only by reading end-of-scroll screenshots pixel by pixel — the real
visible window is the pin (`overflow:hidden`), whose right edge sits well
inside the viewport. Correct formula:
`travel = (lastRect.right − xNow) − (pinRect.right − trackPaddingRight)`,
used for both the tween and the ScrollTrigger end, with the last figure
ending one track-padding inside the pin's right edge, symmetric with the
first figure's left inset. "Visible" must be measured as the intersection
of the figure rect with the pin rect *and* the visual viewport — a figure
rect alone is not proof.

**(f) A pinned hero plus a downward tween can trap an element at the bottom
edge on short viewports — replace it with a pin-free rise.** The wordmark
animation pinned the hero while tweening the wordmark *down* (`yPercent`
positive). On short viewports the hero is taller than the screen, so the
wordmark starts below the fold; the pin held the hero while the tween pushed
the wordmark further down — it stayed stuck at the bottom edge however far
the user scrolled. Fix: delete the pin; the wordmark rises instead
(`yPercent` negative, scrubbed as the hero leaves, no pin). Nothing pinned
means nothing can stick. General rule: never pin an element whose tween
moves it *toward* the edge it can get stuck on; and a fitted wordmark must
fit whole — when a photo spanning both grid rows covered the wordmark's
right half, only the first letters showed, which reads as a bug. Raise the
wordmark above the photo (z-index) so the whole word draws over the photo's
bottom edge, or remove it.

**(g) The Sentry model: one statement + one subline + two buttons + one
proof strip.** When the hero had 19 visible text elements, the owner called
it overwhelming — hierarchy destroyed, visitors would not read it. Cutting
to 7 (live pill, H1, one subline, two buttons, annotation toggle, one-line
proof strip) fixed it. That is the ceiling, not a starting point: one
dominant H1, everything else quiet and level. Count the hero's visible text
elements in the render; more than ~9 with annotations on is a smell.

**(h) Open debts (verdict #17, partly resolved).** Three things the owner
named and the arc did not solve: the hero can still be stronger — that debt
is now a gate (§3, HERO FORCE) rather than a vibe, but no build has yet
passed it under an owner score; micro-interactions repeat too much (motion
discipline: one idea, used once, or not at all — repetition is the next
audit, not a style); and section layout/rhythm still reads as a template
(rhythm variety is a named debt, not a vibe — no two adjacent sections share
a layout). The 1-second stranger test for F1/F2 is still owed: no gate
self-score has ever been confirmed by a stranger. These are the next
frontier, not a footnote. Follow-up, 2026-12-03: the body half of this debt is now audited in `docs/body-patterns.md` §1 B1 (rhythm variety) and B5 (motion budget), and the frontier has moved past the body (`data/verdicts.md` pairs 18–19) — but the 1-second stranger test is still owed, so no debt here is declared closed.

**(i) Three hero directions, with their outcomes — not theory.** After the
verdict-#17 arc, three directions were tried on the same hero, in order:
- **A — Photo as surface.** Total duotone + annotations projected onto the
  photo + a halftone band. The owner liked it; it raises F3 and F4. It does
  not pass the gate alone — copy (F1/F2) and the single action (F5) are
  untouched by it.
- **B — Statement first.** A giant headline with the photo demoted to an
  evidence box. **Failed.** The owner called it too spacey and empty, with
  failed composition and hierarchy, and far preferred direction A. Lesson: a
  giant statement plus a small photo leaves holes the page cannot fill —
  scale contrast without a composition that fills the frame reads as empty,
  not bold.
- **C — Name as monument.** The brand name at ~90vw over a fully darkened
  photo, pinned while shrinking on scroll. The owner's favourite — as good
  as or better than the split hero, more varied and fresh. Lesson: the name
  itself can be the remembered thing (hence the F1 revision in §3); a pin
  must shrink (scale), not move down, and must release cleanly — see (f).

**(j) One element, one tween.** Driving the same element with two GSAP
tweens at once — a group entrance tween and a pin scrub tween — left its
opacity stuck at 0: the element laid out perfectly and was invisible on
desktop, while it showed on mobile. The fix was to take the element out of
the group tween and give its entrance to pure CSS, keeping the pin scrub.
Rule: one element, one tween. If an element needs an entrance and a scroll
effect, give the entrance to CSS or a wrapper — never a second tween on the
same element. And never trust a mock or a static capture on this: only a
real browser render proves an element is actually painted.

**(k) An overlay pseudo-element must reset every property the old rule
set.** A dark overlay limited to the top 22% of the photo was caused by a
leftover `height:22%` from an old rule surviving the cascade — same
specificity, the property present only in the old rule, so it stayed in
force while the new rule's `inset:0` was ignored on that axis. Rule: when
overriding a pseudo-element, reset every property the old rule set
(`height:auto` with `inset:0`), and verify coverage in the render, not the
code. Related, and the same failure class — with the opposite fix from the one
first written here: a scroll-reveal entrance must start hidden — from CSS or
from init — never from a `from()` tween with `immediateRender:false` behind
a scroll trigger. The trigger fires after the element is already visible, so
the element jumps to hidden and animates back: a glitch, not an entrance
(`docs/body-patterns.md` §5 F1–F2). This reverses the prescription first
written here after the v27 monument fix, which solved content stuck at opacity
0 from load; the v35 body pass proved the same flag is itself the flash on
entry. If the entrance cannot start hidden from CSS or init, do not build the
reveal. Content is visible by default; a reveal animates on scroll, it never
hides content waiting for scroll.

---

## 5. The unslop redline (how to apply it to a hero)

The anti-slop redline method, adapted from
[heydamir/unslop](https://github.com/heydamir/unslop) (Damir Sokolovsky,
@heydamir, CC BY 4.0 — credit + link back in any adaptation). Run it on the
render, in order:

1. **Audit.** List every sign of slop with where it lives. Decide honestly:
   heavy slop (run the full process), light slop (polish mode — fix only
   what the audit found, take the direction from the existing brand), or no
   slop (say so plainly, suggest at most two or three small refinements).
2. **Direction, five lines, before touching anything.** Product (one plain
   sentence) / Character (two or three concrete words — "clean", "modern",
   "sleek", "minimal", "premium" are banned, they describe every template)
   / World (the place or material the product naturally belongs to) /
   Moments (one or two places where the screen gets rich colour, material,
   and detail) / Signature (one small detail only this product would have).
   Show the audit and the direction to the operator and wait before editing,
   unless already told to just do it.
3. **Nine passes, in order.** Spacing, color, icons, copy, type, layout,
   details, visuals, motion. Finish a pass across the whole screen before
   starting the next. Spacing first (everything reads differently once the
   rhythm is right); copy before type and layout (headline length decides
   size and placement); visuals and motion last (they must fit a screen that
   already works without them).
4. **Check.** The checklist (§3) + the template check (H10). Anything still
   on the audit list gets fixed. Report the direction, a few lines per pass,
   and any image prompt written.

**ADES adaptations (binding):** no paid image generation (fal, Replicate,
OpenAI images) and no Higgsfield — the visuals pass uses licensed real
photos or code-built previews only. Display type may stay heavy for the H1
character (one display face for large headlines); the rest of the type rules
apply. Motion discipline (no looping, no bouncy, no parallax for its own
sake; motion must explain something) constrains the alive stack. Unslop is
the build-time redline; Impeccable, then hallmark, remain the critique
lenses after it.

**Honest limit, learned in the arc:** on a hero that is already designed,
unslop is light-slop polish, not a dramatic change. It cannot fix a
photography problem or a weak composition — that is what §§1–4 are for. Do
not expect a redline pass to do a direction's job.

---

## 6. How this enters the workflow

- **Brief (Step 1):** add the hero question — what photo do you have, and
  what can complement it (status, price, annotation, a second reading)?
- **Visual Contract (Step 4):** add hero fields — `hero.composition`,
  `hero.photo_treatment` (grade / crop / ground / frame / caption),
  `hero.complement_elements[]` (minimum 2, from H3),
  `hero.second_reading` (present or not, and in what form),
  `hero.mobile_composition`.
- **Build (Step 5):** hero-first — the hero is built first and judged first.
- **QA (Step 6):** the hero gate (§3) and the HERO FORCE gate (§3) run with the commercial gates.
- **Verdict (Step 7):** the hero question is always asked — does the photo
  feel like the brand's character, or still like a stock photo? — plus the
  5-second test (H1), the template check (H10), and the HERO FORCE result.
  A self-scored HERO FORCE pass is reported as a claim; only the owner
  verdict ratifies it.
- **Direction (Step 3):** the room-first hero + italic second-clause
  headline (§7) is a Direction input — see §7 for the device, its three
  demonstrations, and the first-viewport rule for the signature device.

---

## 7. Room-first hero + italic second-clause headline (Phase 4, rank 5)

**Status:** SOURCE-LEVEL — added 2026-12-05 (ADES consolidation Phase 4,
rank 5, ledger B5). The three demonstrations below were read via GitHub
MCP at the named SHAs and quoted verbatim; none was rendered in a browser
for this entry. A rendered check on a Phase 4 generation is owed (see the
first-viewport rule below).

**Provenance:** `NARA-OBJECTS-WEBSITE` @ `1d780131` (`index.html`);
`sela-botanika-website` @ `93a80f2a` (`index.html`);
`ades-marketing-web` @ `cdff0286856b` (`site/index.html`).
What was taken is the headline device only — patterns, not the sites.
Do not copy the NARA CSS cascade (stale FAQ selector families — see
`reference/nara-objects/PROVENANCE.md`).

### The device

A house headline pattern: a plain statement, then an emphatic italic
resolution in `<em>` — "statement. *Resolution.*" The first clause states
the value; the second clause, in italics, resolves it. It appears
independently in three sites, which is the evidence: the pattern is the
value, not any one site.

**Example 1 — NARA Objects (furniture, room-first).**
H1: "Ruangmu punya cerita. *Furnitur mengikuti.*"
The same device runs through its H2s: "Yang tepat bukan selalu yang paling
besar. *Tapi yang paling memahami ruang.*"; "Kebutuhan yang
*berbeda-beda.*"; "Keindahan terasa. *Ketepatan juga.*"; "Beberapa hal
*sebelum mulai.*"

**Example 2 — Sela Botanika (botanical, room-first).**
H1: "Mulai dari ruang. *Bukan dari nama.*"
H2s in the same shape: "Bukan sekadar menambah hijau. *Menemukan
tempatnya.*"; "Tiga hal untuk *mulai membaca.*"

**Example 3 — ADES Marketing Web (marketing, general form).**
H1: "Buat *sinyal* bisnis Anda *berarti.*" (In the source the headline
breaks across lines and "berarti." carries an underline span; the italic
device is on "sinyal", and the H2s carry the `<em>` resolution.)
H2s: "Informasi yang jelas mengubah cara orang *memahami bisnis.*";
"Satu halaman. *Satu tujuan.*"

### The room-first variant

In NARA and Sela the device is specifically room-first: the first clause
states a room truth ("Ruangmu punya cerita", "Mulai dari ruang"), and the
italic second clause is the brand's response to that room ("Furnitur
mengikuti", "Bukan dari nama"). Use this variant when the brief's value is
a place truth — the visitor's room, shop, or site comes first and the
offer answers it. The AMW example is the general form: same shape, but
the value is the business's own signal, not a room. Do not force the
room-first variant onto a brief whose value is not a place truth; use the
general form only when the statement is genuinely the offer, not
decoration.

### When NOT to use it

- **Premise first (B1).** A headline device does not fix a weak hero on
  its own. If the direction fails the template-likeness gate, or the hero
  has no premise, no signature device, and no real visual, an italic
  second clause is slop with emphasis — fix the premise first.
- **Not on every heading.** Reserve the `<em>` resolution for the H1 and
  at most the section H2s that carry a claim. Never on body copy, buttons,
  labels, or prices — emphasis everywhere is emphasis nowhere.
- **One resolving clause only.** The `<em>` holds the resolution, not the
  whole headline. If both clauses need italics, the sentence is not
  written as statement + resolution yet — rewrite the sentence, do not
  restyle it.
- **Do not invent the room truth.** The first clause must be true of the
  visitor's actual room or situation (from the brief), not a poetic claim
  about a room the business has never seen.

### Rule — signature device in the first viewport at 1440px (NEW)

**Exact wording:** "The build's signature device — the one visual element
the direction names as the thing a visitor will remember — must be visible
without scrolling at 1440×900, or the contract records an explicit
exception with its reason. Check on the render, not the code."

**Why this rule exists:** in the Phase 3 after-run the annotated bicycle
plate — the signature device of that build — started around 700px down at
1440px and was mostly below the first viewport, while the H1, live-status
pill, evidence line, and both CTAs sat inside it. The H1 stated the offer
without scrolling, so the precommitment prediction survived, but the
thing a visitor would remember was not visible until they scrolled. The
governance documents as written did not force the plate into the first
viewport. This rule closes that gap.

**Status of this rule:** NEW — recorded 2026-12-05. It has NOT been
tested on a new generation. It is a rule to be exercised in the Phase 4
after-run, not a claim about any existing build. An exception is allowed
only as a recorded exception with a reason (for example: the device needs
the full first viewport at 390px and the trade-off was approved by the
operator) — never as silence.

---

## 7. Hero yang gong — prinsip teruji lapangan (2026-12-14)

Diekstrak dari tiga referensi hero yang diberikan operator dan diuji pada
brief nyata (toko e-bike fiktif): hero lemah menahan skor halaman di ±7,
hero diperbaiki mengangkatnya ke 7,5 sendirian. Prinsip ini berlaku
lintas bisnis; yang berubah per proyek adalah jangkar dan motifnya.

1. **Satu jangkar visual.** Satu objek/adegan dominan yang diingat —
   produk melayang, subjek raksasa terpotong tepi, lengkung bercahaya.
   Banyak elemen sama besar = tidak ada yang diingat.
2. **Benturan skala.** Tipografi raksasa × metadata mungil; produk
   oversize × teks didemosi ke sudut. Kontras skala adalah keberanian.
3. **Ruang negatif percaya diri.** Kekosongan sebagai pernyataan, bukan
   karena janji/harga disembunyikan di balik scroll.
4. **Tipografi sebagai gambar.** Kata membentang selebar layar, subjek
   menimpa/ditimpa huruf, pengungkapan kata sebagai koreografi.
5. **Produk sebagai objek seni.** Diagonal, terpotong tepi frame,
   lapisan depan-belakang memberi kedalaman parallax.
6. **Koreografi masuk ±1 detik.** Jangkar masuk → kata terungkap →
   angka/proof → harga + CTA menyusul. Janji terbaca sejak frame
   pertama; scroll tidak boleh menjadi syarat memahami website.
7. **Grid dipecah terkendali.** Satu pelanggaran (mask diagonal, kolase
   asimetris, strip melengkung), sisanya disiplin.
8. **Interaksi yang terlihat.** Gerak pengunjung mengubah adegan secara
   nyata; animasi dekoratif yang berjalan sendiri bukan interaksi.

Kegagalan yang sudah terbukti: foto bagus ditaruh di kotak di samping
headline; subjek kecil kalah oleh latar; headline disembunyikan di balik
scroll-scrub; panel kontrol menempel di foto. Teknik (parallax/3D/video)
tanpa komposisi tidak menaikkan skor.
