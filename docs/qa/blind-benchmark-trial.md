# Blind-benchmark trial — optional Step 6 evaluation mode

**Method source:** `experiments/05-starpoint-garage/method/` (D3 blind
benchmark, D4 100-point scorecard, D5 media-sourcing gates), from
`kannaryukkei/web-studio-experiment-05-starpoint-garage`, branch
`experiment-05/media-local-cache` @ `ba794d67` — re-verified 2026-12-05.

## PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY

**Visual isolation was only PARTIAL in the source experiment, so this is
a TRIAL mode, not a proven method.** The reference screenshot was visible
in the initial user message before the first run, so strict blindness was
never established and no claim of complete visual isolation is valid.
**The first trial must record how well isolation actually held** — what
the builder saw, when, and whether any design choice can be traced to
the reference visual. A trial that does not record this has not tested
the method at all.

## Status: optional, not default, not a replacement

- **Optional.** A trial runs only when the operator explicitly asks for
  one, for a specific brief. It is never the default evaluation.
- **NOT the default.** The default Step 6 is the ordinary rendered QA +
  fresh-context critique (ADES.md Step 6). A trial adds to it; it does
  not replace any gate, check, or correction round.
- **NOT a replacement for the 7+ release threshold.** Release still
  requires the operator's scored verdict of 7 or higher ("would I show
  this to a paying client?", ADES.md Step 7), and the system's weighted
  rubric score is still capped at the owner verdict + 1
  (`docs/sellable-bar.md`). The scorecard can inform the verdict and can
  block release through a hard failure; it can never grant release.
- **Hard failures map to release blockers.** Any hard failure
  (`scorecard-100-point.md`) zeroes the score to 0/100 and blocks release,
  whatever the operator verdict would have been.

## When a trial is worth running

- The brief has a real, live reference site (or a supplied screenshot)
  that the build could plausibly copy — the trial tests whether the
  workflow produces an original direction instead of a reconstruction.
- The operator wants an honest comparison against that reference, not a
  pixel match.
- The trial can actually be run blind: the reference visual can be
  withheld from the builder until the freeze. If it cannot be withheld
  (e.g. it is already in the conversation), say so up front and run the
  trial as PARTIAL — do not claim a blind result.

## Procedure

### 1. Set up (before the build)

1. The operator (or coordinator) prepares the normalized brief: business
   facts, offer matrix, prices, policies, CTA map, asset permissions,
   customer-question map, gap register. Text facts are legitimate build
   input.
2. The reference visual (screenshot / live-site capture) is placed in a
   segregated `98-benchmark-only/`-style folder, labelled
   benchmark-only, with a reference register recording source, material,
   and handling (see the source register: SRC-WEB-01 / SRC-UPLOAD-01 /
   SRC-VIS-01). **Confirm licensing first (F10)** before any reference
   material is reused for anything else.
3. Record the isolation baseline in writing: who has seen the reference
   visual, when, and in what form. If anyone on the build has already
   seen it, the trial is PARTIAL from the start — record that, do not
   hide it.
4. Agree the media gates up front (`media-sourcing-gates.md`): proof
   classes per asset, rights gate, and the per-asset provenance register.
   No fictional work photos, testimonials, ratings, or credentials.

### 2. Build blind (Steps 1–5, unchanged)

Build from the normalized brief only. The builder does not open the
reference visual, the live reference site's rendered pages, or any
full-page capture. (Checking a *text fact* — a price, an hour — against
the source is not a blindness breach; looking at the site's layout or
imagery is. Record any fact-check that involved seeing the rendered
site.)

### 3. Freeze

Freeze the first-run commit (or the first-run build + its QA record) and
preserve its CI/test evidence **before** the reference visual is opened
for comparison. Note the commit SHA and timestamp. A build changed after
seeing the reference is not a blind build.

### 4. Benchmark audit (Step 6, after the freeze)

1. Open the reference visual. Compare the frozen render against it on
   structure, not pixels: information architecture, section coverage,
   price comprehension, conversion, trust, visual hierarchy. **Do not
   compare pixel similarity as the objective.**
2. Score the frozen build with the 100-point scorecard
   (`experiments/05-starpoint-garage/method/scorecard-100-point.md`):
   business accuracy 25, service clarity/conversion 20, visual design/UX
   20, responsive/usability 20, technical quality 15 — one evidence line
   per dimension, from the render.
3. Test the hard failures: fabricated business info/proof, broken
   primary CTA, false booking/payment claim, accidental public indexing,
   materially broken mobile experience. Any one zeroes the score to
   0/100 and blocks release.
4. Apply the media gates: every asset's provenance row is checked;
   excluded stock stays excluded; no asset is presented as client work
   unless it is owner-supplied with documented rights.
5. Record at most three root causes for the gap between build and
   reference, and change only the responsible layer (source lifecycle
   step 6). Re-run the failed checks and relevant regressions; retain
   browser evidence.

### 5. Trial record (required)

Write the trial record alongside the QA report. It must answer:

1. **Exposure:** what reference material existed, and what exactly did
   the builder see before the freeze? (Any exposure — a screenshot in
   the brief, a thumbnail in a message, a live site glimpsed while
   checking a fact — ends the claim of strict blindness.)
2. **Freeze:** when was the reference visual first opened, and was the
   build frozen before that moment? (Commit SHA + timestamp.)
3. **Traceability:** can any design choice be traced to the reference
   visual? Name it, or record that none could be found and how that was
   checked.
4. **Isolation verdict:** HELD / PARTIAL / FAILED — with evidence, not
   an assertion.
5. **Scorecard result:** the five dimension scores + total, the hard-
   failure check, and the explicit statement that the score is a trial
   score, not a validated measurement.
6. **Media provenance:** the per-asset register, and any asset that was
   excluded or omitted for rights reasons.

## What "success" means for a trial

- **Method success** is isolation HELD under a text-only rerun, with a
  completed trial record. That has not happened yet in the verified
  material; the first trial that achieves it is the first real evidence
  for the method.
- **Build success** is judged by the ordinary rules: QA gates, critique,
  operator verdict ≥ 7. The trial scorecard informs the verdict; it does
  not replace it.
- A trial that records isolation PARTIAL or FAILED is still a useful
  trial — it is evidence about the method. A trial that claims HELD
  without the record is not evidence at all.

## What this trial is NOT

- Not a way to copy a reference site: the benchmark material is never a
  design input, and protected material (customer photos, review quotes,
  member-app images, logo) is never copied without explicit owner
  permission/licence.
- Not a production approval: the source experiment's verdict was
  internal preview PASS WITH CONCERNS, production BLOCKED. A trial
  score of 87/100 (or any score) proves nothing about current
  operational truth, owner authorization, contact reachability, or
  commercial deployability.
- Not a validation of the scorecard: the scorecard was scored once, on
  an internal preview, under partial blindness. It becomes a validated
  instrument only after trials apply it to builds whose blindness held
  and the scores discriminate good builds from bad ones.
