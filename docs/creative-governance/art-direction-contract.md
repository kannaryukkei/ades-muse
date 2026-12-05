# Art-direction contract — the Direction record for Step 3

> **Provenance.** Format adopted from `kannaryukkei/nusa-forma-studio-website`,
> `ADES_PROJECT_BRIEF.md` §7 ("Exploration and decision state"), commit
> `4cb1a950cc53dd2ee9f1beb60e4cf7bcb287458d` (short `4cb1a950`, 2026-11-22).
> Re-verified against the source by direct read on 2026-12-05; no
> discrepancies with the Phase 1 audit record. The R2 candidate files
> themselves were not read and its browser rendering was NOT_VERIFIED; the
> contract below is the brief's text, not a claim about the built candidate.
> This document is the format only — it does not import the Nusa Forma site,
> its R1/R2 files, or its branch contents.

## The contract

The Direction record for Step 3 is an art-direction contract in eight slots,
in this order, each specific enough to build from and to check against the
render:

1. **intent** — the emotional intent in one line: how the site should feel
   and what it should make the visitor understand (e.g. warm, spatially
   literate, calm, precise).
2. **composition** — the page composition: the hero treatment and one visual
   idea per major section (e.g. asymmetric editorial hero with illustrated
   room diagram, clear service grid, paired concept cards, four-stage
   process, native FAQ, focused inquiry close).
3. **type** — the type roles: display, body, and labels/meta, each with its
   role named (e.g. expressive serif display, neutral sans body, monospaced
   labels/meta). At most two families; the roles, not just the fonts.
4. **palette** — the palette as named colour roles, not vibes (e.g. forest
   ink, mineral cream, terracotta accent, sage). Token hex values and
   contrast ratios live in the Visual Contract (Step 4); the slot names the
   roles the tokens must fill.
5. **media** — the media rule: what imagery the site uses, where it comes
   from, and how it is labelled (e.g. original inline SVG only, labelled
   synthetic, meaningful accessible titles/descriptions). No invented
   photography, no implied built work.
6. **motion** — the motion rule: what moves, why, and the fallback (e.g.
   restrained reveal and reading progress only, with reduced-motion
   fallback). Motion that clarifies hierarchy or state; nothing ornamental
   by default.
7. **interaction** — the interaction rule: navigation, disclosure, and the
   conversion handoff, each with its behaviour and its fallback (e.g.
   responsive navigation with Escape/outside-click/focus return, native
   details, local-only inquiry summary with required-field validation,
   stale-summary invalidation, clipboard copy/fallback, no network/storage).
8. **responsive** — the responsive intent: the wide composition and the
   narrow composition as two designed layouts, not one stacked (e.g. wide
   split hero/grid, narrow art-first stacked layout, mobile navigation with
   no-JS fallback).

Slot order is fixed: intent / composition / type / palette / media / motion /
interaction / responsive. The order is the decision order — intent first,
responsive last — and every file that cites the contract uses the same order.
(The brief's wording "emotional intent" and "type roles" map to the slots
**intent** and **type**; "responsive intent" maps to **responsive**.)

## The kept/rejected synthesis audit (the required R1→R2 record)

When the direction synthesizes more than one explored concept, the contract
is accompanied by a synthesis audit — one entry per concept, each recording
what was kept and why, and what was rejected and why. The audit is written
before the contract is finalized; it is the record of the R1→R2 decision,
not a post-hoc justification. A synthesis with no rejection recorded has not
been decided yet: every concept gives something up.

## Worked example — the source example, not a Muse template

The following is the Nusa Forma R2 contract (`NUSA-FORMA-R2-01 / Ruang yang
Memahami Cara Hidup`), transcribed from `ADES_PROJECT_BRIEF.md` §7. It is the
worked example of the format. It is not a Muse template and its choices
(forest ink, terracotta, serif display) are that project's, not house style.
Do not copy its values into another project.

- **intent:** warm, spatially literate, calm, precise.
- **composition:** asymmetric editorial hero with illustrated room diagram;
  clear service grid; paired concept cards; four-stage process; native FAQ;
  focused inquiry close.
- **type:** expressive serif display; neutral sans body; monospaced
  labels/meta.
- **palette:** forest ink; mineral cream; terracotta accent; sage.
- **media:** original inline SVG only, labelled synthetic, meaningful
  accessible titles/descriptions.
- **motion:** restrained reveal and reading progress only, with
  reduced-motion fallback.
- **interaction:** responsive navigation with Escape/outside-click/focus
  return; native details; local-only inquiry summary with required-field
  validation, stale-summary invalidation, clipboard copy/fallback; no
  network/storage.
- **responsive:** wide split hero/grid; narrow art-first stacked layout;
  mobile navigation with no-JS fallback.

Synthesis audit for the same candidate (from §7):

- **Concept 01 — Ruang Terukur (architectural field-notes / measured grid /
  spatial diagrams).** Kept: clear spatial annotations, measured hierarchy,
  explicit service boundaries. Rejected: overly technical density as the
  dominant mood.
- **Concept 02 — Ritme Huni (organic editorial / lived-in routines /
  tactile warmth).** Kept: warm, human-scale narrative and softer material
  character. Rejected: residential-only emotional emphasis.
- **Concept 03 — Atlas Ruang (high-contrast spatial index / typographic
  archive / category filtering).** Kept: concise index logic and strong
  typographic structure. Rejected: dark/high-contrast archive as the primary
  surface.

## Status and limits (carried from the source)

- The R2 candidate files were not read for this integration; the contract
  above is brief text, verified verbatim, not a claim about the built files.
- Browser rendering and visual quality of the R2 candidate remain
  NOT_VERIFIED; no screenshot or live browser pass is claimed.
- The R3 assessment in the source is a non-independent Lead/author
  self-assessment; its `SELECT` of the R2 candidate is conditional on
  browser-rendered visual QA. Do not present the candidate as an approved
  finished site.
- The north-star mockup image referenced in §7 is not in the source repo
  (local `/mnt/data/` path only) and was not imported.

## Relation to Step 3 and Step 4

The art-direction contract is the Direction record for Step 3. It does not
replace the thesis (one sentence), the anti-default review, the one justified
aesthetic risk, or the one signature element — those are still written, and
the risk and signature still go into the contract by name. Step 4 translates
the eight slots into the machine-checkable Visual Contract: palette slots
become tokens with pre-computed contrast ratios, type roles become the type
scale, composition becomes the hero framing and section ideas, media becomes
the imagery provenance fields, motion and interaction become the declared
motion and interaction fields, responsive becomes the independent desktop and
mobile compositions. No new validator, schema, or workflow is added by this
document: the format is prose discipline checked by the existing render QA
against each of the eight slots.
