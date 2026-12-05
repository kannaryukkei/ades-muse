# Lean single-agent consistency guard

**Source:** `kannaryukkei/ai-design-exploration-synthesis` @ `98e061de197cc744e962432dc56fee5b59f39f55`
— `core/ADES_GUIDE.md` Rev 2.8, blob `c3f0c0b1f060599611213064489b01c67b92919a`
(Guide lines 516–540, the authoritative lean rule; re-verified 2026-12-05 by blob SHA —
see the fetch caveat in `responsive-r2-qa.md` §1 header), PR #84 ("Proposal: lean
single-agent creative path", merged 2026-11-30), PR #86 ("Fix lean single-agent and Visual
Contract Brief consistency", merged 2026-11-30), `core/ADES_PROJECT_BRIEF.md`, blob
`bcaf4dd113cb036701e31353626c3f8b77e97c0a` (209 lines, re-fetched verbatim in this rank),
and the guard test `core/implementation-kits/react-vite/scripts/qa-ades-contract.test.mjs`
(blob `0a9065aa9753…`, 8,205 B, re-fetched verbatim in this rank).
**Status:** rule VERIFIED; the Brief contradiction below is VERIFIED and still present at
source HEAD; the guard test that should catch it is itself broken (see §4).

## 1. The authoritative lean rule (Guide lines 516–540)

For mode `single_agent_end_to_end`, the lean single-agent path is authoritative and
mode-specific:

- One complete high-craft candidate, one approved territory / Visual Contract.
- North-star pack optional and uncertainty-driven only — never mandatory.
- **No mandatory three-concept R1, no North-star Visual Pack, no R2 synthesis cycle,
  no V0→V1.**
- Self-assessment only, never an independent jury.

The Guide states the precedence verbatim (Phase 2 record): *"This rule supersedes any
generic R1/R2, three-concept, North-star Visual Pack, and V0→V1 wording elsewhere in this
Guide where it conflicts."* PR #84 established the path; PR #86 aligned the Guide
paragraph that still instructed single-agent mode to run the legacy R1 → North-star → R2
cycle, added the full Visual Contract capture field to Brief §5, and extended the guard
test. The Brief's own §5 North-star bullet (line 109) already states the lean position:
*"In `single_agent_end_to_end`, mark NOT_APPLICABLE with reason: the approved Visual
Contract is the creative territory and no three-concept R1/R2 cycle is performed."*

**Muse translation:** Muse is a single-agent, document-led system (one AI, one brief, one
direction, one build). Its normal operation *is* the lean path: one direction (Step 3),
one contract (Step 4), one build (Step 5). The guard below exists so that no imported
wording — from the source Guide, the source Brief, or any future multi-agent material —
can silently re-impose a three-concept R1 / R2 synthesis cycle on a single-agent Muse
project. The divergent-exploration mode (optional, 2–3 directions) is a Muse option
chosen by the operator; it is not a mandatory R1/R2 cycle and must never be described
as one.

## 2. The contradiction — Brief §5 line 132 (VERIFIED, still present at source HEAD)

The source Brief, `core/ADES_PROJECT_BRIEF.md` blob `bcaf4dd113cb…`, line 132, reads
verbatim (re-fetched 2026-12-05 in this rank):

> "For `single_agent_end_to_end`, use exactly one AI identity as Lead and Execution Agent:
> one R1 set of three concepts, one R2 synthesis, one self-assessment and one end-to-end
> website cycle. Record the one identity and set the other author rows to NOT_APPLICABLE.
> Panel verdicts and reconciliation are NOT_APPLICABLE; this is not an independent jury.
> In other single-executor modes, record one author/final candidate and the applicable
> independent or human/mixed jury. Preserve original panel verdicts and account for every
> material finding where a panel is used."

This contradicts the Guide's authoritative lean rule (§1) and the Brief's own line 109.
PR #86 fixed the Guide paragraph but did **not** fix this Brief paragraph. The
contradiction is in the *blank template*: every project brief copied from it inherits
both wordings.

## 3. The fix — applied on import (CORRECTION)

Any Muse material that reproduces the source Brief's §5 author-cycle paragraph must use
the corrected wording, not line 132 as written:

> "For `single_agent_end_to_end`, use exactly one AI identity as Lead and Execution Agent:
> one approved territory / Visual Contract, one integrated candidate, one self-assessment
> and one end-to-end website cycle. Do **not** run a mandatory three-concept R1, North-star
> Visual Pack, or R2 synthesis cycle in this mode. Record the one identity and set the
> other author rows to NOT_APPLICABLE. Panel verdicts and reconciliation are
> NOT_APPLICABLE; this is not an independent jury."

What changed and why, word by word:

| Line 132 as written | Corrected on import | Reason |
|---|---|---|
| "one R1 set of three concepts, one R2 synthesis" | "one approved territory / Visual Contract, one integrated candidate" | The Guide's lean rule forbids the mandatory three-concept R1 and R2 synthesis in this mode (PR #84; Guide lines 516–540). |
| *(no North-star sentence)* | "Do not run a mandatory three-concept R1, North-star Visual Pack, or R2 synthesis cycle in this mode." | States the lean rule explicitly so the paragraph cannot be misread; matches Brief line 109. |
| "one self-assessment and one end-to-end website cycle" | unchanged | Already lean-consistent. |
| Remainder (author rows, panel verdicts) | unchanged | Already lean-consistent. |

**Scope of the fix:** the correction applies to the *wording* wherever Muse records the
single-agent author cycle. Muse's own `PROJECT_BRIEF.md` does not contain the
contradictory sentence (it has no R1/R2 author-cycle paragraph), so no Muse file needed
editing for this fix — the fix is recorded here so the contradiction is never imported.
The source Brief itself is **not** imported into Muse.

## 4. The guard test — what it checks, and why it does not catch line 132

The source guard test (`qa-ades-contract.test.mjs`, test "the canonical Project Brief
stores mode-aware visual direction and north-star evidence", lines 40–53) asserts:

- The Brief contains the Visual Contract capture field, contrast-ratio wording,
  independent-mobile wording, North-star fields, and `single_agent_end_to_end.*NOT_APPLICABLE`.
- The Guide contains the lean rule ("Do not run the mandatory three-concept R1,
  North-star Visual Pack or R2 synthesis cycle in this mode") and does **not** contain
  the old R1→North-star→R2 sentence for single-agent.

It does **not** assert anything about Brief line 132 — it never checks that the Brief's
author-cycle paragraph is lean-consistent. That is the gap Phase 2 identified
("extend the guard test on import").

**Two further defects, found by execution in this rank:**

1. The test file itself does not parse at source HEAD. Its north-star test (lines 21–26)
   contains literal `\n` sequences where real newlines belong, so `node --test` fails
   the whole file with `SyntaxError: Invalid or unexpected token`. The committed blob
   SHA matches the fetched bytes exactly, so this is a source defect, not a fetch
   artefact. Full record: `kits/react-vite/IMPORT_NOTE.md`.
2. The test is layout-coupled to the source repo: it reads `../../ADES_GUIDE.md`,
   `../../ADES_PROJECT_BRIEF.md`, `../README.md`, and `../.github/workflows/ades-quality.yml`
   relative to the kit directory. In Muse's layout (`kits/react-vite/`) those paths do
   not resolve to the same files. The test is imported verbatim as a record; it is not
   runnable as-imported in Muse.

**The extended guard (to be implemented by the coordinator, not claimed here):** a test
that asserts the source Brief's line-132 sentence — or any Muse paragraph describing the
single-agent author cycle — does not contain "one R1 set of three concepts" or "one R2
synthesis" for `single_agent_end_to_end`, and does contain the lean wording of §3. Until
that guard exists and passes, the lean consistency of any imported Brief wording is
NOT VERIFIED by a test; it is verified only by the reading recorded in this document.

## 5. Evidence labels

- VERIFIED: the lean rule's existence and wording (Phase 2 full read of the identical
  Guide blob + the guard test's own assertions, re-fetched verbatim); Brief line 132
  verbatim (re-fetched verbatim in this rank, blob `bcaf4dd113cb…`); Brief line 109
  verbatim (same fetch); the guard test's coverage gap (read in full in this rank).
- VERIFIED (defect): the guard test file's syntax error (executed; `node --check`
  fails; blob SHA confirms the bytes are the committed ones).
- NOT VERIFIED: any future Muse guard test for this rule (does not exist yet).
