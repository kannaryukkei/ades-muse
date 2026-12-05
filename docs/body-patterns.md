# Body Patterns (ADES)

> **Repo path:** `docs/body-patterns.md`
> **Status:** merged 2026-12-03 (PR #14) — covers the iteration arc from the body-character pass
> through the first proof run of the candidate gates (§8.6).
> **Companion docs:** `docs/hero-patterns.md` (the hero), the playbook §5 (motion and QA),
> §8 (minimal-code discipline, direct manipulation, motion vocabulary, candidate gates).
> **Evidence labels:** VERIFIED = measured on a real build and confirmed by the owner on a
> real device, or measured from the rendered page. NOT VERIFIED = not yet measured, or
> measured on code only and still owed on a render. A rule with NOT VERIFIED evidence is a
> rule with a debt attached, not a rule to skip.

## What this document is

The hero document (`docs/hero-patterns.md`) covers how the first screen earns its place.
This document covers everything that makes the rest of the site feel like it comes from the
same family as that hero — and the failures that happen when it does not. The arc it records
is: a strong hero was built first, and the body then read as contrasting, almost ugly next
to it, sloppy, and visibly machine-made because in a way it was "too neat". The body had to
earn the hero's character. Every rule below is a written answer to a named owner complaint,
with the measurement that proves it.

The through-line is simple: **a finished site is one family, not one hero plus a template.**
Uniform rhythm, identical section headers, copy that counts and restates, a hover on
everything, a reveal on everything — each of these reads as machine output on its own, and
together they are the strongest tell there is.

---

## 1. Body character — earning the hero

### B1. Vary the rhythm — uniform rhythm is a machine tell (VERIFIED)

Never give every section the same padding, the same background alternation, and the same
1200px container and call it a system. A metronome (cream, dark, cream, dark, every 88px)
is the most reliable machine tell in a body: the visitor cannot name it, but they feel it.

- Set each section's vertical padding as a decision, not a token: the sections that need
  air get more, the dense ones get less. (Measured example: six sections at 48–104px,
  none identical.)
- Vary the background as a decision, not a turn: one section is dark because the content
  is a statement, not because it is the third section.
- The container width is a ceiling, not a rule: one section may break out of it (a
  full-bleed gallery, a full-width profile) when the content earns it — and a
  break-out still aligns its first element to the section's content edge (see B10
  for the indent rule).

### B2. Vary the section headers — seven identical headers means none is important (VERIFIED)

A site with the same header pattern in every section (kicker + heading + subline, seven
times) has seven equally important headings, which means none is important.

- At most two or three sections use the full kicker + heading + subline form.
- The other sections use a different form, chosen for the content: a giant heading with
  no kicker ("Price, up front."); a statement heading ("Choose the person, not just the
  service."); a small mono label alone; a quiet heading with no subline.
- The gap from header to content is one value everywhere (40px), so the variety comes
  from the form, not from accidental spacing.

### B3. Copy: never count and restate (VERIFIED)

A subline that counts and restates ("Five services, from a cut to a full package",
"Three staff members, four chairs", "Four steps, from arrival to finish") is homework,
not writing. No subline may be swapped to another business without breaking — that is
the template check, applied to the body (see hero-patterns §3).

- Each subline is one sentence only this business could say, with a fact in it
  (a price, a year, a place, a rule).
- If nothing specific can be said, delete the subline. A section with no subline is
  better than a section with a counted one.
- Headings without a trailing period; kickers and labels in sentence case with tight
  tracking (see §2).

### B4. People are real or typographic — never a placeholder, never a fake (VERIFIED)

A person must be a real person or an honest typographic device. A letter in a box ("B",
"A", "D") where a face should be is a placeholder the visitor reads as "no photo yet",
and it is worse than no person at all.

- Two honest forms only: (a) the person's initials set as giant display type, breaking
  the card edge — a typographic statement, not a placeholder; (b) a licensed real photo,
  credited, with alt text that discloses the person in the photo is not the named staff
  member (the photo is illustration, not proof).
- Never invent a staff photo, never generate one, never crop a person out of another
  photo and present them as staff.
- A licensed photo that carries another business's brand text (a logo on a cap, a name
  on a pocket) is a known-accepted category, not a reason to drop the photo: the grade
  dims it, the credit discloses it, and the same category already exists in the hero
  photo. The alternative — dropping to two portraits — is worse than the disclosed
  imperfection.

### B5. Motion budget — count the hovers, count the reveals (VERIFIED)

Motion repetition is the body version of the hero's crowding problem. A body with 36
hover rules and 26 identical reveals has one idea used 62 times.

- Count hover rules from the stylesheet. The working budget is ~11, each one explaining
  a status or an action (a card lifts because it is selectable; a button fills because
  it is the primary action). A hover that only changes a colour to the accent is
  decoration and is deleted.
- Reveals: see §5. The reveal system was deleted entirely (F1). A reveal that survives
  must be one of a small set of named characters, and it must never flash (F2).
- One section may have a second display moment (B8). The rest of the body is quiet.

### B6. One source of truth for every repeated fact (VERIFIED)

A fact written in six places in six identical lines (opening hours, the full price list)
is not thoroughness — it is a maintenance trap and a rhythm killer.

- Opening hours: one line in the hours section, plus one big statement for the exception
  (the closed day, set as the largest display element in the body — see B8). Delete the
  repeats from the closing band and the footer.
- The full price list: in the services section and in the booking form, and nowhere else.
  The footer carries one line (the range + a link), not the list.
- The FAQ answers only what no other section answers. Six questions that point at other
  sections collapse to three that do not. A FAQ that answers by pointing elsewhere is
  deleted, not rewritten.

### B7. One closing line, one flag (VERIFIED)

A closing line under a price list, a note under a process, a flag on a card — each of
these is a pattern, and a pattern used three times is a template.

- One closing-line pattern per site, used at most once.
- A slanted flag ("best seller", "most popular") appears on exactly one card — the
  featured one. Every other card is unflagged. (See also B12 for the badge itself.)

### B8. A second display moment in the body (VERIFIED)

If the largest element in the body is 3.1rem and the hero wordmark is ~374px tall, the
ratio is ~7.5:1 and the body has no second display moment — the hero is a monument and
the body is a form.

- One body element is set as display type at hero scale (measured example: the closed
  day at 72–200px in the dark hours section). It is the body's one loud element.
- One body section is as dark and bold as the hero (the hours section, dark, with the
  giant closed-day statement). The body needs one section the visitor remembers, not
  seven sections they skim.

### B9. The accent as a field (VERIFIED)

An accent colour used only as text, borders, and small highlights in the body is a
colour, not a character. The accent becomes a character when it becomes a field.

- Exactly one body section is a full accent field (the closing band: accent background,
  dark text, one dark button). Everywhere else the accent is text, a border, or a small
  mark — never a second field.
- The closing band's heading is set larger than the body headings (40–64px) so the
  field reads as a statement, not a footer.

### B10. A pinned horizontal gallery keeps uniform figures (VERIFIED)

In a pinned horizontal gallery, figures of different sizes are a downgrade, not variety:
the visitor reads the size change as a mistake, and the last figure's caption can clash
with the figure and cut an element off.

- All figures in a pinned horizontal gallery are the same size. Variation comes from the
  content, not the frame.
- The pin stays inside the section container. A full-bleed pin was tried and reverted:
  it breaks the gallery geometry.
- **Indent: a track inside a container must not re-apply the container's padding.**
  The track's own padding duplicated the container's padding (measured excess
  57.6px at desktop width), so the first figure sat one padding inside the section's
  content edge. The fix is one line — track padding 0 — and the first figure's left
  edge then equals the section content edge, like every other section. Travel is
  recomputed with the same formula (hero-patterns §4(e)); the last figure is 100%
  visible at the end of travel at every viewport.
- The travel of the gallery track is measured against the pin's visible window, not the
  viewport (see hero-patterns §4(e)). The last figure must be 100% visible at the end
  of travel, at every viewport width.

### B11. Radius nests; exactly one pill (VERIFIED)

A button inside a card must not have a larger radius than the card. Radius nests:
button radius = card radius − padding. A 999px pill inside a 10px card is a shape
mistake, not a style.

- One radius scale, five rungs, named (xs / sm / md / lg / xl). No literal radius values
  outside the tokens.
- Exactly one pill on the page: the live-status badge. Everything else is a rectangle
  with a token radius.

### B12. One badge, on the featured card only (VERIFIED)

The featured card carries one badge, and it is the most visible element on that card.
No other card has one. The badge is the card's attention device, not a label: if it
does not catch the eye at a glance, the card reads as unfeatured.

---

### B13. A badge pops by its field, not its text (VERIFIED)

- The badge text can be 8.07:1 and the badge still invisible. The text was never
  the problem; the field was: the accent field against the featured card
  measured 2.71:1, and against the page 2.02:1 — the bottom half of the badge
  merged with the card, the top half merged with the page above it. Measure
  the FIELD against BOTH surfaces it straddles, not just the text.
- The fix is size + field + ring, not motion: font-size .68rem → .8rem; weight
  700 → 800; letter-spacing .03em → .06em; uppercase set in CSS (so the copy
  stays sentence case per the writing rules); padding 4px 10px → 7px 14px
  (height ~21px → ~29px, +40%); a 1.5px dark ring around the field, separating
  it from the card (2.98:1) and especially from the page (16.29:1; ring vs
  field 8.07:1); a soft shadow (0 4px 12px, dark .35) lifting the badge off
  the card; top -13px → -15px, right 18px → 20px; the -2deg tilt kept (the
  only slanted flag — see B7).
- Static only: no pulse, no repeated animation (DM-6, §8.3 — no looping
  without input). The pop comes from size + field + ring, not from movement.
- Give the protrusion room: the featured card's top margin rises (14px →
  22px) because the taller badge sticks out 15px above the card and needs 7px
  of clear space from the price row above it — otherwise the badge touches
  the row's border.
- NOT VERIFIED on a real render: whether the badge now catches the eye on the
  featured card, and whether it clears the price row above it.

### B14. Coherence before novelty — variety is not randomness (OWNER FEEDBACK / PAIR BENCHMARK SYNTHESIS)

A page can avoid monotony and still feel scattered. Making every section a different layout is not the goal; the goal is one coherent visual world that changes composition as the visitor's task changes.

- Give every section one clear job in the visitor journey. Its heading, visual, interaction and CTA must serve that same job.
- Keep a shared underlying grammar: consistent content edges/grid, type roles, colour meanings, control styles, image treatment and a small number of recurring graphic/material cues.
- Vary section composition when the task changes (compare, browse, understand, book, visit); reuse a layout when repeated items genuinely belong to one family. Do not create novelty for novelty's sake.
- Anchor intentional asymmetry to the same grid. A shifted block, image or oversized word must have a visible relationship to another edge or object; unrelated offsets read as accidental.
- Treat whitespace as part of composition. Every large gap must have a reason—separation, pacing, focus or image breathing room. Empty height without a narrative or layout purpose is a defect, not “editorial air”.
- Check the handoff between adjacent sections: the next section should answer, deepen or resolve something introduced immediately before it. A colour change alone is not a transition.
- Review the full page at one zoom level before polishing individual components. If each section looks good alone but the full page feels like a collage of unrelated templates, fix the system-level relationships first.

## 2. One component family — harmonisation

### C1. One token per job (VERIFIED)

Harmony is not a matter of preference; it is one value per job, repeated everywhere, with named
exceptions kept few. A site with six heading sizes, five subline variants, four meta
sizes, three small-caps sizes, and four border alphas is not a system — it is six
systems arguing.

- One `:root` token set: colours (one line token, one accent, one action colour), one
  radius scale (§1 B11), one duration scale (fast 200ms / mid 250ms / slow 400ms), one
  type scale with named rungs.
- Type scale, three named rungs only: display (the giant headings — services,
  the closed-day statement, the closing band), standard (section headings 36–56px),
  calm (small headings 30–48px). Card titles: three sizes (caption 1.05, standard
  1.15, panel 1.3). Small-caps labels: two rungs, one letter-spacing (.14em).
  Meta text: one size (.88rem) + one fine size (.82rem).
- Head-to-content gap: one value (40px) everywhere. Subline: one rule (margin-top
  12px, max-width 56ch, one size, colour by background).
- Motion: one duration scale; the only literal duration left in `transition:` is
  `.1s` for a progress fill. A duration that is not a token is a duration nobody
  approved.

### C2. One recipe per component (VERIFIED)

- **One card recipe:** surface + 1px border + token radius + 1.4–1.6rem padding.
  Every card on the page follows it; the featured card changes the surface, not the
  recipe.
- **One button system:** a base + three variants, one global hover (lift 2px +
  shadow). No per-section hover overrides. The primary hover (deep action colour)
  applies to every primary button on the page — the form submit, the hours button,
  the footer button, the header button — not just the hero's.
- **One section header:** the same pattern in the sections that use it (see B2 for
  how many may use it).
- **One form pattern:** option border 1.5px, radius 11px, ring 3px on focus; a
  selected option uses the same 3px ring as a focused input (a selected state is a
  focus state, and it must read as one).
- **One progress rail:** 4px, pill radius, in every place a progress rail appears
  (carousel progress, form meter, scroll progress).
- **One divider:** the line token, everywhere. Three light alphas and a hardcoded
  hex for the same job is not a system.

### C3. Accent discipline, focus, touch (VERIFIED)

- The accent is the accent everywhere except the one closing band (§1 B9). No second
  accent, no accent-coloured text on an accent field.
- One focus ring (3px, accent) on every focusable element, including the carousel
  arrows and the annotation control.
- Touch targets are at least 44px everywhere. The back-to-top button, the carousel
  arrows, and the annotation control are all 44–48px.
- Footer links get the accent hover. A link with no hover state is a dead end the
  visitor can feel.

### C4. A featured state needs its own hover rule — after the generic one (VERIFIED)

A generic hover rule that replaces a featured card's background with a 5% wash makes
the featured card almost invisible on hover (measured: 1.31:1). The featured card's
hover is a separate rule, written after the generic one, that deepens the featured
surface (measured: 7.91:1, flag 16.29:1).

- Write the featured/selected hover after the generic hover, and measure the contrast
  of the hover state, not just the resting state. A hover state is a state, and it
  has a contrast ratio.
- The same applies to any selected state: the selected option, the active carousel
  arrow, the active annotation control — each has its own rule, after the generic one.

### C5. The harmonisation audit (VERIFIED)

Before changing anything, list every inconsistency in a table: the two kicker patterns,
the six heading scales, the seven card-title sizes, the three small-caps sizes, the
four meta sizes, the five subline variants, the three head-to-content gaps, the button
hovers per section, the four radius values without tokens, the three border alphas,
the four progress-rail sizes, the confirm panel that does not match the error recipe,
the 1px selected ring next to a 3px focus ring, the 43 literal transition durations.
Then fix the table, not the page. The table is the work; the page is the result.

---

## 3. Carousel and interaction

### D1. Buttons over drag — never ship a drag that feels cheap (VERIFIED)

A carousel that the visitor drags with a mouse must have real drag physics (see D2).
If the drag feels cheap — and a native scroll-snap drag does, because the snap is
abrupt, the scrollbar is visible, and the mouse cannot drag on desktop — replace it
with buttons and a smooth tween. Better no swipe than an ugly one.

- One poster per click, one smooth tween (0.7s, eased). Not an instant jump, not a
  free scroll.
- The buttons are the interaction; the counter and the progress bar are the feedback.
- Keyboard arrows still work. Touch stays native (the visitor's thumb is a real
  drag; the mouse is not).

### D2. If drag is used at all, it needs real physics (VERIFIED, conditional)

This rule applies only if a build chooses drag. The default is D1 (buttons).

- Custom pointer drag for the mouse (touch left native, so vertical scroll is never
  hijacked), momentum + projected-rest snap, counter + progress bar, thin scrollbar
  hidden, keyboard arrows, click-after-drag suppressed, reduced motion without
  inertia. No paid drag plugin — the physics is a few dozen lines.
- Two bugs the simulation caught before any visitor saw them: (a) pure inertia only
  glides ~375px for a fast flick — less than half a poster, then snaps back, which
  feels dead — so the snap target is the projected rest position, not the release
  position; (b) velocity must be stored as scroll velocity, not mouse velocity, or
  the glide runs backwards.
- Simulate the physics (see §6 P3) before reporting it works. A drag feel cannot be
  proven by a screenshot.

### D3. Never capture a pointer on pointerdown if the surface holds clickable children (VERIFIED)

A track that calls `setPointerCapture` on `pointerdown` retargets the click to the
track — and every button on the poster ("Choose this one") stops working. The defect
reproduces every time, and the keyboard still works, which is how you know it is a
pointer-capture defect and not a handler defect.

- Defer the capture until the drag passes a threshold (8px of movement). A pure click
  never captures, so it always reaches the button.
- Keep the click-suppress threshold separate (6px): a drag shorter than the threshold
  still clicks; a drag longer than it is suppressed.
- Ignore foreign pointer IDs; reset the capture state on pointer cancel and on drag
  end. Simulate the state machine (10 cases: pure click, 5px drag, 7px drag, 100px
  slow drag, flick forward, flick back, pointer cancel, touch, next click after
  120ms, foreign pointer ID) before reporting the fix.

### D4. The counter clamps by end-of-track, never by rounding (VERIFIED)

`round(scrollLeft / step)` is wrong when the maximum scroll is less than two steps
(for example, a 580px poster in a track whose maximum scroll is 703px): the counter
sticks at 02/03 and never reaches 03/03.

- The rule: `scrollLeft >= maxScroll − 1` → last index. The last index is an
  end-of-track condition, not an arithmetic one.
- The tolerance (1px) absorbs floating-point error in the geometry.

### D5. One profile per view; arrows on the photo's edges, vertically centred (VERIFIED)

A staff section that shows three profiles at once is a comparison grid, not a profile.
One profile fills the section — zero peek — and the visitor moves between profiles
with arrows that sit on the photo's side edges, vertically centred.

- The poster is `flex: 0 0 100%` of the track width, side padding 0. One poster per
  view at every viewport.
- One pair of arrows per poster, inside the photo element: `top: 50%`,
  `transform: translateY(-50%)`, previous at the left edge, next at the right edge
  (14px desktop, 12px mobile). Inside the photo, the position is always right at
  every viewport, with no position JavaScript — a single pair outside the track
  would shift with scroll and need per-breakpoint calculation.
- The active state keeps the vertical centering (`translateY(-50%) scale(.94)`),
  never a bare `scale(.94)` — otherwise the button jumps 22px up when pressed.
- The arrows are 44px circles, dark translucent background with light text over the
  photo (not transparent — the dark background is what makes them legible), full
  accent on hover, disabled at the ends (opacity .3).
- The counter (01 / 03) and the progress bar sit below the poster, centred, in a
  narrow container (400px). They are feedback, not navigation.

### D6. Split editorial layout; a new crop must contain the old verified window (VERIFIED)

A full-width photo on top makes a poster 800–1100px tall before any text shows — it
reads as a gallery slide, not a profile. The profile is split editorial: photo left,
text right on desktop (photo 1.15fr, text 1fr), stacked on mobile. The poster is
~435px tall, the photo is still the biggest element, and the text is immediately
visible beside it.

- When the aspect ratio changes (for example 16/10 → 4/3), the new crop window must
  contain the old verified window, so every face that survived the old crop survives
  the new one. Verify with a crop mock and by eye, at every viewport.

### D7. Peek size is geometry, not preference (VERIFIED, superseded layout)

If a carousel does use a peek, the peek is `track width − poster width`. A peek of
~40% of the next poster reads as a second card, not a peek; a peek of ~84% is not a
peek at all. If the peek is too big, change the track width, not the poster size.
(This layout was superseded by D5's one-profile-per-view; the rule survives for any
carousel that keeps a peek.)

### D8. Licensed photos only, credited, disclosed as illustration (VERIFIED)

Illustrative photos of people must come from a licensed library, be credited in the
footer credits and in the photo's alt text, and the alt text must disclose that the
person in the photo is not the named staff member. The photo is illustration, not
proof — and the disclosure is part of the photo, not a footnote.

- Duotone-grade the photos to the hero's grade, and verify every face survives the
  crop at every viewport (see D6).
- See §1 B4 for the foreign-brand-text category and for what is never done.

---

## 4. The annotation system

The annotation system extends hero-patterns §4(b) (grounded anchors or delete) and the
candidate gate G8 (§8.6). The anchor rule itself lives there and is not repeated here.
What follows is everything around the anchors: the control, the labels, the leaders.

### E1. The control sits in the first scan path — one round icon-only button (VERIFIED)

An annotation toggle that sits in a corner, or below the fold, is not discoverable:
on desktop the visitor never scrolls to it, and the feature does not exist for them.
A toggle that sits in the hero flow (a pill below the proof strip) is discoverable —
and a round icon-only button at the photo's top-left is more discoverable still, and
fits the grid.

- One round button, 48px, icon only, no text. Two icons: a closed eye (outline +
  slash) when annotations are off — pressing opens the eye; an open eye (outline +
  pupil) when annotations are on — pressing again closes it. The icon shows the
  STATE of the eye, not the action.
- Position: top-left of the hero photo, aligned with the section padding, below the
  sticky header during pin (16px below the header, so the button is visible both at
  load and while pinned). Visible without scrolling at every viewport, without
  hitting the wordmark or a label.
- Active state inverted (dark button + accent icon), like the old pill. One click on,
  one click off. The wordmark dims to 0.35 while annotations are on.
- The control enters with the hero entrance (no new motion, no repeating pulse).

### E2. Label contrast is measured at the brightest point of the photo (VERIFIED)

A bare accent label on a photo is 1.71:1 at the bright end — unreadable. A kicker in
accent on a light background is 2.02:1. Both fail, and both were shipped before they
were measured.

- The label is a solid dark chip (dark background at .85 opacity + 50% accent border
  + 4px radius + 6px 10px padding). Gold on the chip is 5.41:1 over bright areas and
  5.12:1 worst case (chip over white) — both pass AA. The chip is not a white box;
  the grade survives.
- The crosshair is a dark disc + ring + strengthened shadow, so it reads on bright
  areas too.
- Measure the contrast at the brightest point of the photo, not in the code. A label
  that passes on a dark area and fails on a bright one fails.

### E3. One colour for leaders — an extra line in a different colour is tacky (VERIFIED)

A leader with a second line underneath in a different colour (a dark under-line meant
to help legibility) reads as stiff and contrasting — the extra line is the tacky part.
Delete the second line entirely. The leader is one accent colour, no dash, no second
line. A dashed leader breaks into a repeating pattern; a solid hairline is quieter.

### E4. Leaders are curves, not rigid lines (VERIFIED)

A straight leader from a dot to a label is a technical drawing, not an annotation.
The leader is a quadratic curve: control point = midpoint + perpendicular × 12% of
the length, bowed per annotation (one bows to the upper-left, one bows upward). The
curve's peak must clear the lowest glyph of the wordmark (measured clearance: ~33px).

- Entrance: the leader draws in (dash offset = line length, .7s, staggered .05s /
  .18s), the dot pops (scale .6 → 1, delayed .1s / .25s), the label fades and rises
  4px (delayed .2s / .35s). Total entrance ≈ .9s; exit follows the layer fade (.4s).
- Under reduced motion, the draw-in is instant.

### E5. Leader endpoints are computed from the rendered label box — never hardcoded (VERIFIED)

A label endpoint hardcoded in markup never moves when the label moves. The label's
width depends on its text and the viewport, so the hardcoded line ends float: measured
gaps of 138px (diagonal) and 107px (horizontal) at desktop width. Both leaders
floated; on a phone one still floated 36px while the other started inside its own
chip.

- Compute the label end from the label's rendered box (the nearest point of the box
  to the dot) on every load, resize, and toggle-on. The anchor is then exactly at the
  chip's edge, at every viewport.
- The dot anchors themselves do not move (they are grounded — see hero-patterns
  §4(b)). The label moves: if a label collides with its own dot on a small viewport
  (measured overlap 14×5.3px), move the label down until the gap is 45–56px — never
  move the dot.

### E6. Stroke width in real pixels, never in viewBox units (VERIFIED)

An SVG whose viewBox is stretched non-uniformly (100×100 → 1440×900) stretches its
stroke with it: a 0.4-unit hairline becomes ~5px on screen. The fix is
`vector-effect: non-scaling-stroke` with a real pixel width. A stroke width in
viewBox units on a non-uniformly scaled SVG is a bug, not a style.

### E7. The contrast pendulum — measure the line against the photo (VERIFIED)

The leader's working value was found by a pendulum, and the pendulum itself is the
lesson: ~5px effective is too thick and stiff; 1.5px at .45 opacity (~0.7px
effective) is too faint to see; 2.5px at .85 opacity (~2.1px effective, ≈ 0.23% of
the photo height) is clearly readable and still an elegant hairline. The crosshair
follows: disc .45, ring 2px, sight arms 20×1.5px. Measure the line against the photo,
not against the code.

---

## 5. Motion: entrances, reveals, and load

### F1. Never use `from()` + `immediateRender: false` with a scroll trigger (VERIFIED)

This is the hard rule the reveal system died for. With `immediateRender: false`, the
element is already fully visible when its top hits the trigger — then the trigger
fires, the element jumps to opacity 0 and y+24, and animates back over 0.7s. That is
a glitch, not an entrance. It happened on a full-screen accent band at the bottom of
the page (where it reads as broken, not as motion), and it happened in every section
at once (18 flashing elements: headers, the whole staff track, the gallery meta, the
giant closed-day statement jumping 64px).

- The reveal system was deleted entirely — 18 classes, three trigger blocks, one CSS
  rule — with no replacement. No IntersectionObserver-based replacement was built,
  because a first-paint race or an observer failure could bring back the hidden-content
  bug the system had already caused once.
- A section that flashes on entry fails QA. This rule is a QA gate, not a style note.
- **Benchmark corroboration (Pangkas Senja v41, source-inspected):** v35 removes the full 18-element reveal system after scroll-trigger flashes; v39 removes late hero JS entrances after a visible-then-hidden first-paint glitch and moves the entrance to CSS. This reinforces the existing rule; it does not constitute independent rendered QA in this audit. See `docs/benchmarks/pangkas-senja-v41.md`.
- **Playbook alignment:** the Layer 2 guidance now treats body sections as static/visible by default and permits only one-off, brief-specific entrances with a stable pre-paint start state. The blanket reveal instruction is removed; the hard rule remains binding.

### F2. An entrance must start hidden — from CSS or from init, never from a trigger (VERIFIED)

An entrance is only an entrance if the element is hidden before it starts. The
patterns that work: characters at opacity 0 from init (a heading whose letters start
hidden and stagger in — one direction, never a flash); a CSS entrance with fill
backwards (F3); a pinned scrub timeline (continuous, a function of scroll). The
pattern that does not work is a `from()` tween whose trigger fires after the element
is already visible (F1).

- Content is visible by default. Without JavaScript, without the animation library,
  everything reads. Progressive enhancement is not a fallback; it is the design.
- The remaining `opacity: 0` in a build must be accountable, one by one: the wordmark
  entering on load, a checkmark on a selected option, the back-to-top button before
  scrolling, the annotation layer before toggling, heading characters with an
  opacity-1 fallback, steps inside a scrubbed timeline. If an `opacity: 0` cannot be
  accounted for, it is a bug.

### F3. Load entrances live in CSS, not in end-of-body JavaScript (VERIFIED)

A script at the end of the body runs after first paint — because the parser must chew
through ~1.7MB of inline images first. So the hero is already fully visible, then the
script's `from()` entrance snaps it to opacity 0 and animates it back over 0.35s:
visible → gone → back, in the first second. The wordmark did not glitch, because its
entrance was already CSS with fill backwards — which is the proof of the fix.

- Move the hero entrance to pure CSS: keyframes + fill backwards, applied from the
  first style calculation, before first paint. No JavaScript dependency: if the
  animation library fails, the CSS animation still ends at opacity 1; if CSS
  animation is unsupported, the content shows directly.
- Reduced motion is handled by the existing rule (duration forced to .01ms).

### F4. Self-host display fonts with preload — no external font swap for a giant wordmark (VERIFIED)

An external font link with `display=swap` and no preconnect renders a fallback face
first, then the display face arrives 100–600ms later and a giant wordmark (26vw)
changes width suddenly — a reflow that lands after the entrance has finished, so the
visitor sees the hero settle and then the typography change shape.

- Self-host the display and text faces (woff2, same subset the external service
  serves, free licence), preload them, same origin. The swap window practically
  disappears; if the files fail to load, the fallback stack still applies.
- Glyph coverage is unchanged (identical subset). The rule is about the load path,
  not the typeface.

### F5. No looping motion without input (VERIFIED — rule already in §8.3 DM-6)

The only looping motion on the page was a live-status dot pulsing on a 2s infinite
loop. Deleting it fixed two candidate gates at once (DM-2, DM-6). The dot still
signals — by colour (green / warm), not by motion. This is the worked proof of the
rule that already exists in §8.3; it is recorded here as evidence, not as a new rule.

### F6. One element, one tween (VERIFIED — rule already in hero-patterns §4(j))

The same element driven by two tweens at once (a group entrance + a pin scrub) sticks
at opacity 0 — laid out perfectly, invisible. The fix is to remove the element from
the group tween and give it a pure CSS entrance. The rule lives in hero-patterns
§4(j); it is restated here because the load glitch (F3) is the same family of bug:
two systems touching one element's visibility.

---

### F7. Measure the fill, not just the stroke — an outlined wordmark's visibility is set by its body (VERIFIED)

This rule is not about motion; it is the legibility correction to the hero
wordmark, recorded here because the load rules (F3, F4) already live in this
section.

- A contrast ratio measured on an outline stroke does not describe an outlined
  wordmark's visibility. An earlier measurement (stroke 4.60:1) declared the
  monument visible — and the owner was right that on a real screen it still
  felt almost invisible.
- The cause is the empty fill, not the stroke. Measured from a proxy render:
  on a 374px glyph, the fill covers 29.7% of the bounding box and a 2px stroke
  only 3.2% — the stroke is 10.7% of the glyph area. A fill at 10% opacity is
  practically transparent, so 97.0% of the letter body is uncolored. What the
  eye sees is 3.2% of the box as a hairline + 29.7% as clear glass. The 4.60:1
  ratio applies only to that 3.2%; the perception of the monument's presence
  is set by the 29.7% that is empty — and that is 1.20:1.
- Measured from the real hero photo (same method as the overlay measurement):
  fill at .10 → 1.21:1 average / 1.18:1 at the brightest point; stroke 2px at
  .78 → 4.44:1 / 3.38:1. After the fix (fill .22, stroke 2.5px at .90): fill
  1.54:1 / 1.44:1; stroke 5.38:1 / 3.96:1. A stronger variant (fill .25,
  stroke 3px at .95) was measured and rejected — fill 1.64:1 / 1.52:1, stroke
  5.80:1 / 4.22:1 — because the complaint was "slightly": raise just enough,
  not a redesign.
- Raise the fill, not the background: no extra scrim was added — the photo
  was already evenly darkened. On small screens the stroke rises (1.5px → 2px
  at .90) while the fill is inherited.
- Report both numbers (fill contrast AND stroke contrast) plus the fill
  coverage (% of the glyph box that is ink). A stroke-only number is a
  misleading measurement.
- Measurement honesty: the first measurement run contained a bug (colour-space
  values read as RGB, the photo rendered green/purple). Those numbers were
  discarded; all numbers above are from the second run after the fix. A
  discarded run is reported, not hidden.
- NOT VERIFIED on a real render: the numbers come from photo pixels + a proxy
  font that is wider than the real display face, so the real ink coverage is
  slightly smaller; only a real render proves the final impression — whether
  the wordmark is now clearly readable on desktop and phone at scroll 0, and
  whether it still feels elegant and translucent rather than a solid block.

## 6. Process rules

### P1. Backport every inspection repair to the source — the same day (VERIFIED)

**This is the process lesson that nearly got lost.** A repair applied only to a preview
artifact (the monument made visible by removing it from a double tween, plus an
overlay height reset) was never backported to the staging source. The next build
inherited the unfixed code, and the monument vanished again on the owner's real device
— the most important bug in the arc, caused by a repair that existed in exactly one
place.

- The staging source is the only truth. A repair lands in staging the same day it
  lands in the preview, or it does not exist.
- Verify the backport by diffing: the staging hero code and the repaired preview code
  must be identical on the repaired lines. A byte-identical diff is the proof; a
  prime suspect named from memory is not (the first suspect for the regression — a
  reveal-block rewrite — was proven wrong by grep: the wordmark had no reveal class).
- The same rule applies to any fix made by inspection, by audit, or by a probe: the
  fix is not done until the source carries it.

### P2. Diagnose from code, then prove — measure, don't guess (VERIFIED)

Every fix in this document started the same way: the mechanism named with selector +
line + values, the other candidates ruled out in writing, the measurement taken before
the fix.

- Gallery travel: measured from the pin's visible window, not the viewport
  (hero-patterns §4(e)).
- Leader gaps: measured in pixels at desktop and phone widths (138px, 107px, 36px).
- Contrast: measured from the rendered photo (5.41:1, 5.12:1 worst case), not from
  the colour tokens.
- Counter geometry: computed per viewport in a script, with the floating-point
  tolerance stated (3e-13), not eyeballed.
- A prime suspect named from memory is a hypothesis, not a diagnosis. Grep first.

### P3. Simulate the interaction before shipping (VERIFIED)

Drag physics, the pointer-capture state machine, and the arrow navigation were all
simulated in a local script with the exact constants from the page, before anyone
reported them working. The simulation caught real bugs: a pure-inertia glide too short
to reach the next poster, a velocity stored with the wrong sign, a counter that could
never reach the last index. A simulation is cheap; a regression on the owner's device
is not.

### P4. The owner verdict is binding; self-scores don't count (VERIFIED — doctrine already in the playbook §5.2)

A build that self-scored 5/5 on the HERO FORCE gate was overturned by the owner's eye
in one sentence ("too spacey, too empty, the hierarchy fails"). The self-score is not
evidence. Only the owner verdict ratifies a pass. This doctrine already lives in the
playbook (§5.2) and in the verdict record; it is restated here because it is the
reason the proof run in §7 is reported as a proof run, not as a pass.

### P5. Security and writing audits run on a finished build, not on a draft (VERIFIED)

- **Escape user input before it enters the page.** A visitor's name went into the
  confirmation panel unescaped — a real self-scripting hole, low impact but real.
  The fix is one function (`esc()`), applied at the single insertion point. Seven
  other candidates were checked and rejected with reasons (the date line is a
  computed string, no new-tab links, the single-file architecture has no content
  policy to set, all dependencies are local, the form sends nothing over the
  network, no mixed content, the error string stays a string). The audit method is
  the security-audit skill (§8.2); this is its first worked example on a finished
  build.
- **One writing-rules source (Unslop Cursor), applied to the finished copy.** Unslop Cursor's 33 numbered rules (§8.2) applied to a finished build, with counts: ~40 em dashes used as connectors
  → commas, periods, middots, colons; two "not just X but Y" hedges → direct
  statements; four Title Case headings → sentence case; five curly quotes →
  straight quotes. One em dash survives as a placeholder in a date summary, and
  en-dash ranges are correct as written. The rules already exist in §8.2; this is
  the worked application.
- **Run the slop-scoring script on the finished build** (third layer of the
  anti-slop method, §8.2): 0/100 on the build, with a 100/100 control proving the
  tool works. A score without a control is a number, not evidence.

---

## 7. The first proof run — candidate gates G1–G8 on a finished build

The candidate gates (§8.6) had never been run on any build. The first proof run was
on a finished build, and it found a real flaw in a gate — which is exactly what a
proof run is for.

| Gate | Result |
|---|---|
| G1 — one interaction per section | **PASSED on a v40-like v2.6 contract** (validator test `signature-excluded-from-g1`) |
| G2 — interaction responds to input | Needs render evidence (code complete; render evidence from earlier builds exists but the file changed — re-proof owed) |
| G3 — doesn't block the task | Needs render evidence (code: the booking form works without effects; no effect covers a control) |
| G4 — reduced motion | **PASSED (code)** — the motion layer is fully dead under reduced motion; render confirmation still owed |
| G5 — touch | **PASSED (code)** — all 26 hover rules are feedback on clickable elements; render confirmation still owed |
| G6 — WebGL dead | **PASSED** — no WebGL code at all |
| G7 — one family of components | **PASSED (code)** — the §2 harmonisation; side-by-side screenshot comparison still owed |
| G8 — annotation readable | **PASSED on contrast** — measured from the actual hero photo: worst case 5.12:1, chip areas 6.61:1 / 6.18:1 (≥4.5:1). The 5-second test is NOT VERIFIED (needs a stranger test) |
| Pin entry/exit continuity (v2.6) | Gate built in v2.6 (qa-commercial check (20)); render proof on a real build still owed |

**The G1 finding — built in v2.6.** Both hero elements are locked by
owner verdicts (the monument and the toggle were each iterated four times on the
owner's word). No minimal honest page fix exists. The finding is in the gate, not the
page: the signature (DM-3, §8.3) must be counted at BUILD level, not in the G1
section count — otherwise a hero-first build whose signature lives in the hero can
never pass G1, and the playbook's own moon-rising direction (a pinned wordmark
shrinking over 250vh) would fail its own gate. Built in v2.6: `motion.signature` is
declared once per build (never in `motion.interactions[]`), the v2.6 validator
machine-checks the exclusion (test `signature-excluded-from-g1`), and the render
gate excludes the element marked `data-signature` — see playbook §8.5/§8.6.

**Direct manipulation (§8.3) on the same build:** DM-1 failed (same as G1 — hero
2/1); DM-2 failed, then fixed by deleting the looping dot (F5); DM-3 passed (the
signature is the pin-shrink monument, with a written justification); DM-4 passed;
DM-5 passed (code); DM-6 failed, then fixed by the same deletion.

**Minimal-code ladder (§8.1) on the same build:** pin / gallery / process /
closing-band stagger / smooth-scroll library at rung 5; fonts / entrance / progress
bar / icon swap at rung 4; toggle / form / FAQ / status / escaping at rung 3.

**Motion vocabulary (§8.4) on the same build:** line-draw #17 = the annotation
leaders; pop-in #2 = the dot and the slot pop; kinetic-typography #7 = the pin-shrink
+ the closing-band stagger; overshoot-easing #18 = the hover spring. The rest is
unnamed (entrance, progress bar, arrow slide, gallery pin, process scrub, summary
flash, icon swap, accordion, smooth scroll). No rejected effect (§8.4) is in the
build. No new component was built.

---

## 8. How this enters the workflow

- **Brief (§1):** the brief asks one new question — "what is the body's second display
  moment?" (B8) — and one new constraint — "the body must read as one family with the
  hero, not as a template after it."
- **Contract (§2):** the contract declares the motion budget (number of hover rules),
  the header forms per section (B2), the single source of truth for repeated facts
  (B6), and the carousel interaction (buttons or drag, D1/D2).
- **Build order:** hero first (hero-patterns §6), then the body character pass (§1),
  then the component-family pass (§2), then the carousel and annotation passes
  (§3, §4), then the motion/load pass (§5). The passes are in that order because each
  one can regress the previous one — and P1 (backport) is what stops the regression.
- **QA (§5.2):** the body-patterns checks run with the render QA: a section that
  flashes on entry fails (F1); a label below 4.5:1 at the photo's brightest point
  fails (E2); a leader that does not touch its label fails (E5); a hover state below
  4.5:1 fails (C4); a carousel button that does not work by mouse click fails (D3);
  the last gallery figure not fully visible fails (§1 B10). A self-scored pass does
  not count (P4).
- **Verdict (§7 of the playbook):** the owner scores the whole site, and the body is
  scored against the hero — a hero that outruns its body caps the score (see the
  verdict record, pair 18).

## Honest limits

- The 5-second test (G8, HERO FORCE F1/F2) is NOT VERIFIED — it needs a stranger
  test (3–5 people the owner recruits), which is still owed.
- G2, G3, G4, G5, G7 have code evidence only; the render proof is still owed.
- Pin entry/exit continuity now has check (20) with fixture render evidence (v26-site, maxJumpPx 0; broken variant G fails only check (20) at 320px) — the proof run on a real production build is still owed.
- A licensed replacement hero photo is NOT VERIFIED — the current hero photo is
  licensed illustration, not the shop's own photo, and its limits (a legible logo,
  empty hands, a setting that is not the shop's interior) are known and disclosed.
- The rules in this document come from iterating one build to the owner's highest
  score. They are rules with evidence, not universal laws: a rule that contradicts
  an owner verdict loses to the verdict.
- The v41 render proof is NOT VERIFIED: the wordmark fill raise (F7) and the
  badge field fix (B13) are measured from photo pixels and a proxy font, not
  yet confirmed on a real browser render — whether the wordmark reads clearly
  at scroll 0 on desktop and phone while staying translucent, and whether the
  badge catches the eye without colliding with the row above it.

---

## 9. Room-fit / discovery-by-need (Phase 4, rank 5)

**Status:** SOURCE-LEVEL — added 2026-12-05 (ADES consolidation Phase 4,
rank 5, ledger B7 + B10). The implementation below was read via GitHub MCP
at the named SHA; it was not rendered or driven in a browser for this
entry. A rendered check of the Sela fixture at 1440/390 and a Phase 4 site
for a comparable service brief using the pattern are both owed.

**Provenance:** `sela-botanika-website` @ `93a80f2a` (`index.html` +
`assets/js/main.js` + `assets/css/styles.css`). What was taken is the
pattern — the room reader, the token set, the motion rule — not the site.
See `reference/sela-botanika/PROVENANCE.md`. Status labels travel with it:
source-level only, GSAP runtime NOT_VERIFIED, legacy criteria post-ADES
2.0.

### What it is

Discovery organized by the visitor's need and room condition — light,
space, care time, home vs business — instead of a product grid. A
catalogue-grid site forces the visitor to translate their own situation
into product taxonomy; a room-fit site asks about the situation first and
answers with a direction. It is the most distinctive domain interaction in
Group 4 and the reusable form for any service/site where the visitor's
situation, not the catalogue, is the entry point.

### Implementation sketch — the Sela room reader (`baca-ruang`)

Section `#baca-ruang` ("Pembaca ruang"), form `#roomForm`, result panel
`#roomResult` (`aria-live="polite"`, `aria-atomic="true"`). Three radio
groups, three choices each — nothing more:

1. **Cahaya di titik pot** (`light`): Naungan / Cahaya lembut / Terang
   tersaring — light at the pot spot, not light in the room generally.
2. **Waktu rawat yang realistis** (`care`): Sesekali / Teratur / Suka
   terlibat — the care time the visitor actually has, not the ideal
   routine.
3. **Skala ruang** (`space`): Sudut kecil / Ruang bersama / Ruang usaha —
   the scale and use of the room.

On `change`, `main.js` updates the result panel in place: a starting
direction ("ARAH AWAL"), a short copy, and the three chosen conditions
echoed back. The result is framed as a direction to consider, never a
diagnosis — the section copy says so plainly ("Hasilnya adalah arah awal
untuk direnungkan — bukan diagnosis botanis atau jaminan kecocokan"), and
the result carries a caveat that it judges no species, plant condition, or
pet safety. All processing is client-side; the form footnote says no data
is sent or stored ("Pilihan diproses di perangkat ini saja. Tidak ada data
yang dikirim atau disimpan.").

**Correction to the ledger's shorthand (found on re-verification):** no
element literally named "light-map" or "finder" exists at `93a80f2a` — the
hero visual is a photograph, not an SVG light-map, and the "3-input
finder" is the room-reader form itself. The light dimension is fieldset 01
of the reader. Describe it as the room reader with three inputs, not as a
light-map.

**Reference lessons recorded with the pattern (ledger B7, from
`ADES_SHARED_REFERENCE_LEARNING.md` — not re-read for this entry):**
discovery by need (Léon & George: "easy care / low light / gifts /
offices"); care knowledge as a structured library (Bloomscape); workshops
as a distinct lane with formats + outcomes and no forced calendar (Foliage
Living, The Sill).

### When to use it / when not to

- **Use it** when the visitor's situation varies more than the catalogue
  does — plants, furniture, services, care — and the wrong choice is a
  real cost (a plant that dies, furniture that does not fit). Three inputs
  is the shape: one about the environment, one about the visitor's time or
  habits, one about the scale or use.
- **Do not use it** as a quiz for its own sake. If the inputs do not
  change the answer, cut the reader and show the answer. If the answer is
  a product list, the reader has failed — it must return a direction
  ("start with one easy-to-watch point"), not a grid.
- **Never let the reader diagnose.** A room reader gives directional
  guidance only. Any claim of a diagnosis, a guarantee of fit, or a safety
  judgment is a fabrication — the result must carry the caveat in the
  open, as Sela does.

### Token set (B10 — Sela `:root`, read verbatim)

Deep-green / cream / clay / lime on warm paper; system serif + Inter;
mono metadata. Full `:root` as re-read at `93a80f2a`
(`assets/css/styles.css`) — the ledger's B10 list was abbreviated and
omitted `--white`, `--muted`, `--max`, and `--ease`:

```css
:root{
  --paper:#f4f0e6; --paper-2:#ebe5d8; --white:#fbf9f3; --ink:#1d2922; --muted:#667067;
  --green:#344f3d; --green-2:#526d56; --clay:#b86f4e; --lime:#d7ed83; --line:#d1c9ba;
  --serif:Georgia,"Times New Roman",serif;
  --sans:Inter,"Avenir Next",system-ui,-apple-system,"Segoe UI",sans-serif;
  --mono:"SFMono-Regular",Consolas,monospace;
  --max:1240px; --ease:cubic-bezier(.2,.7,.2,1);
}
```

Take the token discipline, not the palette: a complete nature-studio
palette in named tokens, type roles declared as tokens, layout and easing
declared as tokens. A palette that is vibes rather than tokens is not a
system.

### Motion note — one purposeful GSAP behaviour + reduced-motion fallback

`assets/js/main.js` uses GSAP 3.12.5 + ScrollTrigger for one purposeful
behaviour set only: a scroll-progress bar (scrub `0.35`) plus `.reveal`
entrances (`y:22`, once) and a hero-copy stagger intro. All of it is
guarded twice — by `reduceMotion`
(`matchMedia("(prefers-reduced-motion: reduce)")`) and by
`window.gsap && window.ScrollTrigger` presence — and the site remains
readable and interactive without GSAP. The rule this records:

> **One purposeful GSAP behaviour + reduced-motion fallback.** Motion is
> one behaviour that serves the visitor (here: progress + reveal), never
> motion everywhere. It must be dead under `prefers-reduced-motion` and
> the page must read and work with the motion library absent. GSAP
> runtime behaviour is NOT_VERIFIED in a browser for this source — the
> guard is source-level evidence only.

**How this enters the workflow:** a Direction input (Step 3) for
service/site briefs where the visitor's situation is the entry point, and
a motion discipline note for any build using GSAP. The gallery figure
legibility check that pairs with this section's gallery rules lives in
`docs/pattern-library.md` (Phase 4 source-level patterns).