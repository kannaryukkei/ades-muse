# Blind benchmark — build without seeing the reference visual (D3)

**Source:** `kannaryukkei/web-studio-experiment-05-starpoint-garage`,
branch `experiment-05/media-local-cache` @ `ba794d67`, `README.md`
(8-step lifecycle) + `98-benchmark-only/00-reference-register.md` +
`02-design/00-art-direction.md` — re-verified 2026-12-05.

## PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY

**Visual isolation was only PARTIAL in the source experiment, so this is
a TRIAL mode, not a proven method.** The reference screenshot was visible
in the initial user message before the first run, so strict blindness was
never established and no claim of complete visual isolation is valid
(register: "the experiment **does not establish a strict blind visual
test**"). **The first trial must record how well isolation actually
held** — what the builder saw, when, and whether any design choice can
be traced to the reference visual.

## The method

Build the site from the normalized brief (business facts, offer matrix,
CTA map) **without seeing the reference visual**. Open the reference
only during the post-build benchmark audit — after the first-run build is
frozen and its CI record preserved — and compare the rendered result
against it. The point is to prevent the build from copying the reference
while still allowing an honest comparison. It directly addresses the
benchmark-pack risk (B2): reference analysis that drifts into copying.

## Lifecycle (source experiment, 8 steps)

1. Inspect the canonical workflow and the closed checkpoint of the
   previous experiment.
2. Normalize the supplied source into a traceable source packet and a
   pre-design WRP (working reference pack: facts, offers, asset
   permissions, customer-question map, gap register, CTA map).
3. Build the Starter preview from the normalized brief and original
   concept artwork.
4. Preserve the initial implementation and CI failure as the first-run
   baseline. **Freeze the first-run commit before the reference visual
   is used for anything.**
5. Compare the result with the source and the 100-point Starter
   scorecard (`scorecard-100-point.md`).
6. Record no more than three root causes and change only the
   responsible layer.
7. Re-run the failed checks and relevant regressions; retain browser
   evidence.
8. Close with a documented release boundary and repository/branch
   disposition.

## Isolation protocol (trial rules)

- **The reference visual is withheld from the builder.** The builder
  works from the normalized brief only: facts, offers, prices, policies,
  CTA map. No screenshot, no full-page capture, no pixel target.
- **Text facts are not blindness.** Business facts from the public source
  (names, prices, hours, services) are legitimate build input; the
  *visual* — layout, hierarchy, imagery, palette, composition — is what
  stays hidden. Do not confuse the two, and record which one any given
  input was.
- **The benchmark material is segregated.** It lives in a
  `98-benchmark-only/`-style folder, labelled benchmark-only, and is
  never a design input. It is opened only at step 5, after the freeze.
  Confirm licensing first (F10) before any reference material is reused
  for anything else.
- **Freeze before comparison.** The first-run commit is frozen and its
  CI record preserved before the screenshot is used for a structured
  visual comparison. A build changed after seeing the reference is not
  a blind build.
- **Compare structure, not pixels.** Compare information architecture,
  section coverage, price comprehension, conversion, trust, and visual
  hierarchy. **Do not compare pixel similarity as the objective** and
  do not copy customer photos, review quotations, member-app images, the
  logo, or other protected material without explicit owner
  permission/licence.
- **Treat public business facts as SOURCE-OBSERVED / OWNER-UNVERIFIED**
  and INTERNAL_PREVIEW_ONLY until the owner confirms them.

## Trial record (required — this is what makes it a trial)

Every trial writes a record alongside the audit (see
`docs/qa/blind-benchmark-trial.md` for the full procedure). It must
answer, honestly:

1. What reference material existed, and what exactly did the builder see
   before the freeze? (Any exposure — a screenshot in the brief, a
   thumbnail in a message, a live site glimpsed while checking a fact —
   ends the claim of strict blindness for that trial.)
2. When was the reference visual first opened, and was the build frozen
   before that moment? (Commit SHA + timestamp.)
3. Can any design choice be traced to the reference visual? Name it, or
   record that none could be found and how that was checked.
4. Isolation verdict for this trial: HELD / PARTIAL / FAILED — with the
   evidence for the verdict, not an assertion.

A trial that cannot answer (1)–(4) has not tested the method. The
method is proven only when a trial records isolation HELD under a
text-only rerun — which has not happened yet in the verified material.
The source experiment itself states: "A text-only isolated rerun is
required to establish that methodology."

## What the source experiment actually achieved (honest record)

- First-run baseline preserved (`ef636301`); final validated commit
  `98db927`; CI 14/14 PASS (run 43833049945).
- Scorecard 87/100 for the internal preview — scored under partial
  blindness, explicitly "not a strict blind result".
- Release verdict: internal preview PASS WITH CONCERNS; production
  BLOCKED pending owner confirmation, rights, and operations validation.
- No hard failure found in the tested preview (see
  `scorecard-100-point.md`).
- Master `main` was not changed. The experiment is private, noindex,
  internal preview only.
