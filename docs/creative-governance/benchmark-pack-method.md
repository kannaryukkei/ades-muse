# Benchmark-pack method — the required format for Step 2 reference packs

> **Provenance.** Method adopted from `kannaryukkei/nusa-forma-studio-website`,
> `ADES_PROJECT_BRIEF.md` §5 ("Research & Experience Benchmark Pack — FROZEN
> 2026-11-23"), commit `4cb1a950cc53dd2ee9f1beb60e4cf7bcb287458d`
> (short `4cb1a950`, 2026-11-22). Re-verified against the source by direct
> read on 2026-12-05; no discrepancies with the Phase 1 audit record.
> The worked reference list in this format is
> `reference/nusa-forma/benchmark-pack.md`. This document is the method and
> the format only — it does not import the Nusa Forma site, its R1/R2 files,
> or its branch contents.

## Why this format exists

Reference analysis drifts into copying, and padded reference lists pretend to
be evidence. The pack format prevents both: every reference is graded by how
it was actually inspected, every reference carries a confidence level, and
every reference carries an explicit do-not-copy rule. A pack that cannot say
how each reference was inspected is not a pack; it is a reading list.

## The pack, in order

### A. Directly inspected references

References whose pages were opened and inspected (in Muse terms: rendered in
a real browser at 1440px and 390px via the reference inspector in render
mode, and the render actually looked at). For each reference record:

- **Name and URL** (verbatim).
- **Inspected:** date, widths, what was observed (navigation, service
  taxonomy, process, portfolio structure — page content as surfaced).
- **Learn:** the one transferable lesson for this project.
- **Do not copy:** the explicit rule for this reference — claims, visual
  language, layout, images, copy, contact UI, scale, credentials, numbers,
  testimonials, or delivery claims that belong to that business only.
- **Confidence:** per reference, and per claim where it differs (e.g. high
  for surfaced page text, low for dynamic visual states that were not
  exercised).
- **Evidence:** what kind of evidence it is (render, page-content crawl,
  screenshot) — and what it is not (browser-interaction evidence, unless the
  interaction was actually driven).

### B. Search-only leads

References found by search and not directly inspected. They are discovery
evidence only. For each lead record the same fields as A, plus the explicit
mark **search-only — not counted as direct inspection**. A search-only lead
may supply a lesson or an anti-pattern; it may never supply a visual claim
(layout, composition, responsive behaviour, visual warmth, working
interaction) and it may never enter the measured pattern library.

### C. Authoritative implementation references

Normative and technical references that govern how the site is built, not
what it looks like: accessibility baselines (e.g. WCAG 2.2), framework
documentation (e.g. routing, image pipelines), platform guidance (e.g.
responsive design, CSS layout). Each records what it governs and its limit
(e.g. "conformance still requires testing, not a statement of intent";
"engineering reference, not a visual direction"). An implementation reference
is never a design brief and never a scale to adopt.

### D. Synthesis — adopt / challenge / avoid

The pack ends in a synthesis, written before any direction is drafted:

- **Adopt:** the patterns the project will use (e.g. crisp route/navigation
  hierarchy; service descriptions with explicit inclusions/exclusions;
  process stages with named outputs and approval points; project
  storytelling with typology/context and clear captions; low-friction
  contextual inquiry preparation; reusable layout tokens and components).
- **Challenge:** the category defaults the project must beat (e.g. generic
  "premium" hero claims, repeated metric strips, undifferentiated service
  grids, giant nav taxonomies, fake counters, ornamental scroll effects,
  conversion overlays).
- **Avoid:** the hard prohibitions (e.g. unverified awards, certifications,
  team credentials, years, metrics or testimonials; implying generated
  visuals are built projects; claiming in-house manufacture or turnkey
  construction; dead contact endpoints; placeholder service copy; copied
  competitor layouts, copy, code or media).

### E. Implementation-only coding reference (when one is supplied)

A supplied code reference is implementation patterns only — it is not design
inspiration and must not be copied wholesale or used as art direction. Record
what was taken (named interaction/semantic patterns), what was checked
(statically, with results), what is missing (e.g. absent assets that mean the
reference cannot run as supplied), and the reuse policy (selectively adapt
proven patterns; rewrite around the approved routes and the candidate's own
design system).

## Rules

1. **Freeze before Step 3.** The pack is frozen before the direction is
   written (in the source project: frozen 2026-11-23, before R1). Record the
   freeze date in the pack. After freezing, nothing is added silently: a
   change needs a new dated version and a note of what changed and why.
2. **Separate the classes.** Directly inspected references and search-only
   leads live in separate sections and are never mixed. A reference that was
   not rendered is a reference that was not inspected — say so in the pack as
   NOT VERIFIED for visual claims.
3. **Confidence per reference.** Every reference carries a confidence level
   for what it evidences. Confidence for surfaced text is not confidence for
   dynamic visual states.
4. **Do-not-copy per reference.** Every reference carries its own explicit
   do-not-copy rule. A reference without one is an unfinished entry.
5. **No licence by inspection.** No source visual, code, copy or asset is
   licensed for reuse by inspection. Rights and provenance are recorded
   separately; generated media is labelled synthetic with provenance, never
   presented as documentary truth.
6. **Browser states are NOT_VERIFIED until rendered.** Live interactive and
   browser states (sticky/menu/hover/focus/touch/animation/viewport behaviour)
   are NOT_VERIFIED unless a browser render exercised them. No claim of
   browser QA or visual screenshot pass without the render.

## Checking a Step 2 pack

A Step 2 pack complies when: every reference sits in exactly one class
(inspected or search-only) with a confidence level and a do-not-copy rule;
the pack carries a freeze date before Step 3; no visual claim rests on a
search-only lead; the synthesis (adopt / challenge / avoid) is written; and
the ban list in the Visual Contract can be traced back to entries in the
pack. A reference that changes no line of the contract is recorded as
looked-at-and-rejected, not as research performed.

## What this method is not

It is not a template for the site, and the originating project's references
are not Muse's references. A new project builds its own pack in this format
from its own references. The originating pack
(`reference/nusa-forma/benchmark-pack.md`) is the worked example of the
format, not a list to reuse.
