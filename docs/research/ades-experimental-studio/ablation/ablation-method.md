# BIZ Ablation Method — Matched Full-Generation A/B Pilot (Method Only)

**Source:** `kannaryukkei/ades-experimental-studio` @
`3391384efdf9ce210f72347a2fc71e13b9fb0a41` (2026-12-04, HEAD commit
"experiment: add full-generation BIZ ablation pilot", PR #13 merged
2026-12-04T10:46:27Z) — `experiments/reference-intelligence-ablation/`.
Re-verified via GitHub MCP 2026-12-05 (Phase 4, ranks 9–10); HEAD
unchanged since Phase 2.

**Status: METHOD ONLY. The pilot has not been executed. There are no
AI-generated pilot outputs and no results. Do not cite this file as
evidence that the BIZ rules improve (or fail to improve) generated
sites.**

## Gating — read this first

The pilot README (`experiments/reference-intelligence-ablation/pilot/README.md`,
6,324 B, blob `c843af66`) states verbatim:

> **Status:** READY FOR OPERATOR GENERATION. No AI-generated pilot
> outputs have been submitted or evaluated yet.

Re-verified 2026-12-05: the `pilot/` directory contains exactly four
files — `PROMPT-BASELINE.md` (12,183 B), `PROMPT-TREATMENT.md`
(13,402 B), `README.md`, `submission-template.md` (710 B). No candidate
outputs, no results file, no evaluation record. The experiment is
**READY FOR OPERATOR GENERATION and nothing further**.

## What the pilot is

A matched, full-generation A/B pilot for one fixed fictional
bicycle-workshop brief (Roda Pagi). Both arms use the same canonical
Muse v2.6 GPT pack, Visual Contract schema, visual-pattern library,
Pangkas Senja benchmark, project facts, three live reference URLs, exact
reference screenshot pack, output requirements and QA standard. The one
intended difference is access to five codified business-design rules:

- **Baseline:** no BIZ knowledge bank.
- **Treatment:** selected BIZ-01, BIZ-02, BIZ-08, BIZ-10 and BIZ-11 rules.

Frozen Core source for the pilot: `kannaryukkei/ades-muse@93eded8e…`.
A regression test (`test/reference-intelligence-generation-pilot.test.mjs`)
enforces that the two prompts are identical outside the single
condition-specific block. The pilot's own scope statement: "This tests
the incremental value of explicit BIZ rules above the same Muse workflow
and shared visual-reference evidence. It is one pilot pair, not proof of
conversion lift or a statistically robust general result."

## The ablation method, as designed

1. **Matched generations.** Same brief, same references, same frozen
   Core, same operator approval reply at each contract gate
   ("Approved — build exactly to this contract."). The only difference
   between arms is the treatment condition (here: the five BIZ rules).
   Both arms run in fresh, independent conversations, same model and
   reasoning setting, same attached reference pack
   (`ades-biz-reference-pack-2026-12-04.png`, supplied separately, not
   stored in the repository).
2. **Frozen Core.** The Core version is pinned by commit hash
   (`93eded8e…`) and must not move between arms. A Core change mid-pilot
   invalidates the pair.
3. **Rendered QA.** Each arm returns all three deliverables
   (`index.html`, `visual-contract.json`, `run-record.md`) and is judged
   from renders, not from source. The static paired pages already in-tree
   (`baseline/index.html`, 15,239 B; `treatment/index.html`, 19,462 B)
   are the fixed paired website-output experiment, scored by a
   comparator on six observable commercial behaviors: task-to-service
   matching, contextual pricing, guided intake, operational expectations,
   visit planning, context-preserving booking handoff. CI also runs
   Playwright site QA on both pages.
4. **Blind review.** After both generations complete, anonymous labels
   (Candidate A / Candidate B) are assigned at random before review.
   Both outputs still require blind human review and an owner verdict
   before any claim of overall quality improvement.
5. **Interpretation boundary (verbatim in substance).** The six checks
   show whether the reference-informed version implements the selected
   business rules more completely. They do not measure visual taste,
   conversion lift, factual correctness beyond the fixed brief,
   accessibility conformance on real devices, or customer preference.
   The experiment is repeatable and falsifiable; it is not a claim that
   every BIZ rule improves every website.

## How Muse uses this method

The ablation protocol is Muse's evidentiary standard for judging whether
a knowledge import improves generated output: a matched baseline-vs-
treatment generation, frozen Core, rendered QA, blind review. It applies
to the highest-risk imports first (the B1 template-likeness gate, the B4
divergent-exploration mode). Until the pilot itself is executed by the
operator, **no ablation has been run in Muse either** — this file
records the method, not a result.

## The working substitute, until the pilot runs

The ablation pilot is unrun, so Phase 2/4 does **not** use ablation to
judge imports. The working substitute is the **baseline / after-run
comparison**: one fixed brief (Roda Pagi), the same commands, the same
viewports (1440/768/390), run on the baseline HEAD and again after the
change — recorded in the Phase 2 baseline (`BASELINE.md` §9, ades-muse
`dd3ead5f`) and the Phase 3 after-run (`AFTER_RUN.md`). That comparison
shows whether a change moved the validators and the renders on one
brief; it does not isolate which imported rule caused the move, and it
is not an ablation. Do not describe it as one.

## What remains GATED

- Executing the pilot — needs the operator to run the two ChatGPT
  conversations per the runbook and submit outputs via
  `submission-template.md`. No outputs have been submitted.
- Any claim about the BIZ rules' incremental value — no evidence exists
  yet, in either direction.
- Running a Muse ablation of a new import — needs an operator decision
  to spend two matched generations on it, and the same frozen-Core +
  blind-review discipline. One pilot pair is explicitly not
  statistically robust causal proof.
