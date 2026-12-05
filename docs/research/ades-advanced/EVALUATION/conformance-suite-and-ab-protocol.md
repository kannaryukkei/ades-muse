# 59-Case Conformance Suite + Controlled A/B Comparison Protocol — Method Only

**Source:** `kannaryukkei/ades-advanced` @ `d3d548b6d559eb4d1695d9c3f6ed57dbd0d353ea`
(2026-12-04, merge PR #27) — `EVALUATION/CONFORMANCE_TEST_SUITE.md`
(16,672 B, blob `3f9577aa`) and `EVALUATION/CONTROLLED_AB_COMPARISON.md`
(8,050 B, blob `389a86b0`). Re-verified via GitHub MCP 2026-12-05 (Phase 4,
ranks 9–10); HEAD unchanged since Phase 2.

**Status: DOCUMENTATION / METHOD ONLY. Nothing in this file is an executed
evaluation. Do not cite it as evidence that any comparison ran.**

## Gating — read this first

- The A/B protocol (`CONTROLLED_AB_COMPARISON.md`, v0.2.0-draft) states
  verbatim: **"DRAFT / NOT AUTHORIZED TO START"** and **"Protocol only. No
  A/B pilot has been authorized or run. ADES 2.8 remains the independent
  comparator and has not been modified."** No A/B comparison under this
  protocol has been authorised or run. This file records the protocol; it
  does not run it.
- The conformance suite (`CONFORMANCE_TEST_SUITE.md`, v0.1.1-draft,
  status **EXPERIMENTAL**) is a specification. Its scenario fixtures are
  listed "to execute" — **no executed results are recorded in the file**.
  Its own purpose line: "This suite does not approve Advanced as a
  successor."
- The governance matrix that would authorise adoption
  (`MIGRATION/LEGACY_GOVERNANCE_MATRIX.md`, v0.3.0-draft) is
  SOURCE-EXTRACTED / PARTIALLY CROSS-CHECKED / **NOT APPROVED**. No
  operator approval for adopting any Advanced piece is on record.

## What the suite is

59 cases, CT-001–CT-059, verifying that the Advanced prompts, workflow,
schemas and registry preserve the source Guide 2.8's governance and
execution semantics (normative source: Guide 2.8 at
`ai-design-exploration-synthesis` commit `f27b65bf…`, blob `2e50f677…`).
Coverage: source pin/authority (CT-001–003), project state/activation
(CT-004–009), modes and author isolation (CT-010–014), PRD approval
(CT-015), Research Pack (CT-016–017), R1 divergence / R2 synthesis / R3
(CT-018–022), stack/R4 (CT-023–025), interaction integrity and V0→V1 /
browser / CSS (CT-026–029), timing / visual QA / security / commercial
(CT-030–033), operator review / gates / G5 / G6 (CT-034–040), Lead
transfer / prompt / registry / schema / status / profile (CT-041–046),
A/B controls and creative-evaluation cases (CT-047, CT-054–CT-059).

Execution rules (verbatim in substance): a static text match is not proof
of behavioral compliance; a case is PASS only when its procedure ran and
its evidence was inspected; any critical governance, authority, privacy,
rights or release failure blocks a conformance pass regardless of visual
or aggregate scores.

## The five conformance-case ideas adopted as Muse method

These five cases are the transferable ideas. They are adopted here as
**method** — descriptions of how Muse should judge a workflow change —
not as executed tests, and not as a second validator. No new test, schema,
or engine is added by this file.

1. **Embedded R1 creative territories (CT-057).** Every R1 concept embeds
   a complete territory card; the three concepts differ on at least 3 of 5
   axes, with two differing in both hero composition and page rhythm.
   Muse use: the divergent-exploration mode
   (`docs/creative-governance/multi-model-exploration.md`) is judged
   against this bar — directions that differ only in palette or copy are
   reskins, not territories, and fail the mode's own divergence test.
2. **R2 final-render fidelity (CT-058).** R2 records per-concept
   KEEP/ADAPT/REJECT decisions and synthesises one coherent thesis whose
   actual final render visibly fulfils the thesis and its material
   decisions. Muse use: the kept/rejected synthesis audit (Step 3) is
   checked against the render, not against the audit text — a thesis the
   render does not show is a failed synthesis.
3. **Pairwise creative preference (CT-054).** In panel modes with 2+ final
   candidates, each evaluator records evidence-backed pairwise
   preferences/ties after absolute acceptance review; pairwise outcomes
   never waive critical criteria or auto-select a winner. Muse use: the
   owner's pairwise verdicts (`data/verdicts.md`) already work this way —
   a winner per comparison with one sentence of reason, never a blanket
   verdict, and never overriding the release gate. A pairwise preference
   does not waive a failed hard gate.
4. **Two-sweep visual convergence (CT-055).** R5 refinement resolves known
   BLOCKER/HIGH/MEDIUM/LOW findings, then completes two consecutive
   whole-site sweeps with different critique lenses. Muse use: this is the
   same convergence rule Muse already enforces at Step 6 (two consecutive
   clean sweeps) — the Advanced wording adds the "different critique
   lenses" requirement, which the whole-site sweep procedure
   (`docs/qa/creative-contract/whole-site-sweep.md`) now carries
   explicitly: the two sweeps use different lenses (Sweep A visitor
   outcome, Sweep B art direction), not the same checklist twice.
5. **Cross-category learning controls (CT-056).** A reusable rule is
   promoted only after evidence in at least one materially different
   business category from where it was first observed; otherwise the
   finding remains an unverified hypothesis. Muse use: a pattern mined
   from one site (e.g. a laundry price estimator) does not enter
   `docs/pattern-library.md` as a general pattern until a second,
   materially different category shows the same need. One site is a
   case study, not a pattern.

## The A/B protocol, as written (not run)

`CONTROLLED_AB_COMPARISON.md` v0.2.0-draft. Objective: determine whether
Advanced improves final website creative/experiential quality,
reliability, evidence integrity and operator experience without weakening
governance, security, rights, or delivery. Unit: one complete website
assignment/run. Method: freeze + hash intake, brief, profile, assets,
PRD, roster and research pack; record system revisions, identities,
tools, timestamps, effort, failures and costs; confounders and
randomization; a 15-dimension rubric (1–5 anchored, evaluators score
independently before discussion, blind identity where practical);
non-compensatory critical guardrails (a failed governance / security /
rights / privacy gate cannot be offset by a higher visual score; any
critical failure blocks successor adoption); a 10-step protocol; decision
rules (no adoption on one run or one aggregate score; a claimed gain
needs blind evaluator evidence).

## The working substitute, until the protocol is authorised

The protocol is unauthorised, so Phase 2/4 does **not** use it to judge
workflow changes. The working substitute is the **baseline / after-run
comparison**: one fixed brief (Roda Pagi), the same commands, the same
viewports (1440/768/390), run on the baseline HEAD and again after the
change, with the same validators and the same rendered screenshots —
recorded in the Phase 2 baseline (`BASELINE.md` §9, ades-muse
`dd3ead5f`) and the Phase 3 after-run (`AFTER_RUN.md`). That comparison
is a before/after on one brief, not a controlled A/B: it has no blinding,
no frozen second system, and no 15-dimension rubric. Do not describe it
as an A/B result.

## What remains GATED

- Running any comparison under `CONTROLLED_AB_COMPARISON.md` — needs
  operator authorisation, which does not exist.
- Executing the conformance suite's scenario fixtures — needs the exact
  prompt pack, selected mode and synthetic fixtures, and an operator
  decision that the suite is the right instrument for Muse (it was
  written for Advanced, not for Muse).
- Adopting any Advanced prompt-architecture piece (C1) on the basis of
  this suite — the suite explicitly does not approve Advanced as a
  successor, and the governance matrix is NOT APPROVED.
