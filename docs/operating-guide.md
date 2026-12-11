# Operating Guide — Consolidated ADES-Muse

**Date:** 2026-12-05 (Asia/Jakarta)
**Applies to:** `kannaryukkei/ades-muse`, main @ `cd197c4a` + Phase 3 (merged
PR #30 @ `962ce9bb`) + Phase 4 branch `consolidation/phase-4-ranks-5-10`
(draft PR, NOT merged — see §9)
**Canonical copy:** this guide also lives inside ades-muse as
`docs/operating-guide.md` on the Phase 4 branch, cited once in `README.md`
and once in `ADES.md`. If the two copies disagree, the copy in ades-muse
governs — it is the one that ships with the system.
**Companion records:** `PHASE4.md`, `VERIFICATION_REPORT.md`,
`PURGE_READINESS.md`, `KNOWLEDGE_LEDGER.md` (Phase 4 update),
`MIGRATION_ARCHITECTURE.md` (Phase 4 update).

## 1. What ADES-Muse is

ADES-Muse is a single-agent system for building distinctive, honest, working
websites. One agent, one brief, one direction, one machine-checkable Visual
Contract, one build, and a verification suite that proves the build matches
the contract — in the browser, at real viewports, with real interactions.

Three properties define it:

1. **Distinctive, not templated.** A direction that exhibits any of the five
   template-likeness markers (centered card rows, gradients as decoration,
   generic sequencing, CSS placeholder illustrations, identity by logo
   instead of by system) is refused and reworked before any contract is
   written. The gate exists because the operator rejected an entire
   marketing-site attempt as "jelek semua" — the system is built to make
   that failure impossible to repeat silently.
2. **Honest.** Every fact on the page comes from the brief. No testimonials,
   no review scores, no staff names unless the brief provides them, no
   guarantees, no invented services, no photos presented as the real thing.
   When the brief forbids staff identities, the contract records the omission
   as a labelled WAIVED exception (narrow v2.7 exception — see §4), it does
   not invent a name.
3. **Verified, not asserted.** The contract validator, qa-site, qa-commercial,
   and the interaction probe all run in a real browser. A claim that was not
   measured is recorded as NOT VERIFIED, never as a pass.

## 2. Architecture — the 7 steps

The workflow is `ADES.md` (canonical workflow and approval authority) with
`docs/ades-playbook.md` as the live companion (design discipline,
library-selection rules, motion planning, critique aids — folded into
`ADES.md` Steps 2–6 except §8, which lives only in the playbook).

| Step | What happens | Gate |
|---|---|---|
| 1 — Write the brief | The brief is the single source of truth for facts, prices, hours, constraints. | Brief is frozen before Step 2. |
| 2 — Look at real websites | Reference research recorded as a benchmark pack (evidence-graded, frozen, do-not-copy). | Pack frozen before Step 3. A reference that was not rendered is search-only evidence for visual claims. |
| 3 — Write one direction | One coherent direction: thesis (one sentence), visual identity, composition, image approach, responsive approach, interaction approach. Written as a direction spec (`docs/direction-spec-template.md`) AND an 8-slot art-direction contract (intent / composition / type / palette / media / motion / interaction / responsive). | **Template-likeness gate** — any of the five markers means refuse + rework; no contract is written. |
| 4 — Write the Visual Contract | The direction translated into the machine-checkable Visual Contract (v2.6 or v2.7 — see §4). | **Operator approval of the contract** — the single pre-build gate. Record it in the decision log. |
| 5 — Build | One self-contained build from the contract. | Build from the contract, not from memory. |
| 6 — Render and verify | Contract validator + qa-site + qa-commercial + interaction probe, in headless Chromium at 1440/768/390 (+ full-page). | All gates pass, or the build is corrected (max two correction rounds per the Studio house rules) and re-verified. |
| 7 — Hand over | Decision log, evidence, screenshots, and the run record. | Handover states what was NOT verified. |

### Step 2 detail — benchmark pack

Format: `docs/creative-governance/benchmark-pack-method.md`. Directly
inspected references kept separate from search-only leads; a confidence
level on every reference; an explicit do-not-copy rule on every reference.
Freeze before Step 3 — nothing is added after the direction is written
without a new dated version. Worked reference list:
`reference/nusa-forma/benchmark-pack.md`. Live renders can be BLOCKED in
some environments (`net::ERR_TUNNEL_CONNECTION_FAILED` — recorded the same
way in the baseline, Phase 3, and Phase 4 runs); when blocked, carry forward
prior-render evidence labelled NOT fresh, never fake a fresh render.

### Step 3 detail — direction spec + art-direction contract

- Direction spec template: `docs/direction-spec-template.md` (concept
  sentence + keywords + avoid-list + identity rule + contrast table + type
  scale + layout + component inventory). Worked example:
  `reference/laundry-ceria/fresh-and-orderly.md`.
- Art-direction contract: `docs/creative-governance/art-direction-contract.md`
  (8 slots, in order). When the direction synthesises more than one explored
  concept, record a kept/rejected synthesis audit with it.
- Divergent exploration (optional, not default): explore several concepts
  first, then synthesise — method in
  `docs/creative-governance/multi-model-exploration.md`. In single-agent
  mode the lean guard applies: no mandatory three-concept R1 / R2 synthesis
  (`docs/methodology/visual-contract/lean-single-agent-consistency.md` —
  includes the Brief §5 line 132 correction).
- Room-first hero + discovery-by-need (Phase 4, rank 5): the hero shows the
  room the site will live in; the visitor's need selects the room. Documented
  patterns, not enforced by a gate — promotion to default behaviour is owed,
  not claimed.

### Step 4 detail — the Visual Contract

- v2.6: 32 fields, 429 validator checks (`scripts/qa-creative-contract-v2.6.mjs`).
- v2.7: the current contract (`scripts/qa-creative-contract-v2.7.mjs`). The
  schema-v2 vs Muse v2.6/v2.7 diff is in
  `docs/methodology/visual-contract/creative-contract-schema-diff.md`.
- Patterns: the contract's `patterns` array (at least 3) names patterns from
  `data/patterns/`; a build that mines one pattern is still inventing.
- External dependencies: every external — JS, font, CSS, image, other —
  declared with URL, kind, purpose, and fallback. An undeclared external, a
  phantom declaration, or a declaration without a working fallback fails the
  contract. The blocked-external render (Step 6) proves the fallback works.
- Motion: `mode: selective` with a rationale (≥ 20 chars) declaring exactly
  the effects built. No marquee, no pin, no count-up, no reveals unless the
  contract declares and measures them. Handoff: `static-proof` or animated
  with the marker the commercial gate checks.
- namedPeople: the narrow v2.7 exception — waived ONLY when the brief
  explicitly forbids staff identities, labelled as such
  (`proof.namedPeopleForbiddenByBrief: true` + a reason ≥ 20 chars). Schema
  `minItems: 1` remains; the waiver is validator-enforced only. The owner
  may overturn it. The broader waiver in ades-muse PR #28 was NOT adopted.

## 3. The GPT pack

`gpt/ADES-MUSE-GPT.md` is the portable GPT pack (the workflow in GPT form);
`gpt/CRITIQUE-GPT.md` is the critique pack. Both are wired to the same
sources as `ADES.md` — every new doc is cited exactly once in each of the
three files (`ADES.md`, `gpt/ADES-MUSE-GPT.md`, `docs/ades-playbook.md`).
The pack is how the system travels: the same workflow, the same gates, the
same evidence vocabulary, without the repo.

## 4. Contracts — v2.6 and v2.7

| | v2.6 | v2.7 |
|---|---|---|
| Validator | `scripts/qa-creative-contract-v2.6.mjs` | `scripts/qa-creative-contract-v2.7.mjs` |
| Checks | 429 | 429 (fixture) / 486 (Phase 4 after-run contract — denominator differs: 8 imagery entries vs 5) |
| Fixture | `test/fixtures/valid-v2.6-contract.json` | `test/fixtures/v27-static-site/visual-contract.json` |
| Run | `npm run qa:v26` | `npm run qa:v27:fixture` (`qa:v27` bare takes a contract path) |

v2.7 is the canonical contract for new projects (see README.md L11 and
`docs/freeze-v2.7.md`). v2.6 remains supported and frozen. v2.3–v2.5
schemas/validators are retained frozen (F8 — closed: retained frozen,
see `docs/freeze-v2.7.md` §3).

## 5. Pattern library

`data/patterns/` (machine-readable source `data/repo-library.json`) and the
human-readable `docs/pattern-library.md`, `docs/hero-patterns.md`,
`docs/body-patterns.md`. Patterns are options selected by need, not a mandate
to install every tool. The library carries 28 rendered-evidence records
(pattern records with real renders behind them). Provenance for the
Phase 4 pattern sources is in `reference/nara-objects/PROVENANCE.md` and
`reference/sela-botanika/PROVENANCE.md`.

## 6. Creative governance

- **Template-likeness gate** — `docs/creative-governance/rejection-and-corrective-research.md`
  §4 (five markers; refuse + rework; no contract from a failing direction).
  Source: ades-marketing-web-2 §10 (operator rejected all R1/R2 as
  "jelek semua").
- **Benchmark-pack method** — `docs/creative-governance/benchmark-pack-method.md`
  (evidence-graded, frozen, do-not-copy).
- **Art-direction contract** — `docs/creative-governance/art-direction-contract.md`
  (8 slots).
- **Multi-model exploration** — `docs/creative-governance/multi-model-exploration.md`
  (divergent exploration + Lead synthesis + evidence grading).
- **Direction-spec template** — `docs/direction-spec-template.md`.
- **What ten looks like** — `docs/what-ten-looks-like.md` (the quality bar).
- **Sellable bar** — `docs/sellable-bar.md`.
- **Rejected, permanently:** the character-led Zacks v2.7 Treatment
  (ades-experimental-studio PR #14, OPERATOR REJECTED 5/10). Never promote it
  to Core. Recorded in the ledger as E1.

## 7. QA gates — what runs, in what order

Run in the repo root, after `npm ci`:

```bash
npm test                    # unit + contract tests — 219/219 on the Phase 4 branch
npm run qa:v26              # v2.6 validator on the fixture — 429/429 PASS
npm run qa:v27:fixture      # v2.7 validator on the fixture — 429/429 PASS
```

For a generation directory `<gen>`:

```bash
node scripts/qa-creative-contract-v2.7.mjs <gen>/visual-contract.json
node scripts/qa-site.mjs <gen> --closed-day minggu --v23 --v24 --v25
node scripts/qa-site.mjs <gen> --rendered-audit --closed-day minggu --v23 --v24 --v25
node scripts/qa-commercial.mjs <gen> --v23 --v24 --v25 --v26
```

| Gate | What it proves | Pass bar (Phase 4 after-run) |
|---|---|---|
| Contract validator (v2.7) | The contract is machine-checkable and complete | 486/486 |
| qa-site | Structure, contrast, overlap, touch targets, axe, scroll (CLS 0, 0px overflow), form behaviour, closed-day | QA PASS 0/0/1 (the 1 MINOR is the structural multi-item-totals check, N/A for a single-service form) |
| qa-site `--rendered-audit` (opt-in) | Type floors at 10 widths (320–1920), contrast sampling, focused contrast at 390/768/1440 | QA PASS 0/0/1, 0 floor violations, contrast 160/160, focused 0 failures |
| qa-commercial | Hero element count, signal cap, word caps, H1 wrap, handoff, proof, process, pin/scrub | 27/27 PASS |
| Interaction probe | Bench/symptoms → result → preselected form → confirmation; Sunday rejection; scrub; R2 per-viewport; first-viewport rule; no overflow; 0 console/page errors | All VERIFIED (probe script, run by hand — not part of `npm test`) |

### The `--rendered-audit` flag (opt-in, NOT always-on)

It honestly FAILs the Roda Pagi proof build (100 BODY-floor MAJORs) and the
Phase 3 after-run generation (20 MAJORs). Do not weaken the floors or the
fixtures to make it pass. The Phase 4 after-run is the first Roda Pagi build
to pass it — the build was designed to the floors. Promoting it to always-on
is an owner decision, once the failing fixtures are rebuilt to the floors.

### Correction rounds

At most **two** correction rounds per build (Studio house rules). After the
second round, record any remaining defect — do not fix further. The Phase 4
after-run used both rounds (qa-site round 1 → fix → round 2 pass;
qa-commercial round 1 → fix → round 2 pass) and recorded two MINOR sweep
findings unfixed.

### R2 per-viewport QA (Phase 4, rank 8)

Every material R2 decision maps to a rendered selector per viewport role
(large/medium/small, `selectorByViewport` with a shared-selector fallback).
Step 6 checks each decision's selector exists and is visible at each role —
a decision that passes at desktop and fails at mobile fails. Rules:
`docs/methodology/visual-contract/responsive-r2-qa.md`.

### First-viewport rule (Phase 4, rank 5)

The signature device must be whole in the first viewport at 1440×900,
measured (bench strip bottom ≤ 900px), not eyeballed. The Phase 4 after-run
measures 844px.

### Gallery legibility check (Phase 4, rank 5 + rank 9/10)

Every gallery figure must be identifiable without its caption, at desktop
and at mobile. Checked by eye from the screenshots, recorded in the
run-record. The Phase 4 after-run passes it; both earlier Roda Pagi builds
failed it.

## 8. Evaluation trial modes (gated — documented, not authorised)

These methods exist in the repo. They are **not** runnable without owner
authorisation, and none has been executed as an evaluation in this programme.

| Mode | Doc | State |
|---|---|---|
| Blind-benchmark trial | `docs/qa/blind-benchmark-trial.md` | TRIAL ONLY. **PARTIAL-BLINDNESS QUALIFIER** — strict blindness was never established in the source experiment. A clean trial needs an agent with no prior exposure to the brief/references. The Phase 4 after-run did NOT run it. |
| 100-point scorecard | `experiments/05-starpoint-garage/method/scorecard-100-point.md` | Trial method with hard-failure overrides. Not executed as an evaluation. |
| Conformance suite (59 cases) + A/B protocol | Rank 9–10 docs | **DRAFT / NOT AUTHORIZED TO START.** Needs owner authorisation before any run. |
| BIZ ablation method | Rank 9–10 docs | Documented; pilot merged but "No AI-generated pilot outputs… yet". Needs a pilot run. |
| Whole-site sweep | Rank 9–10 docs (sweep pattern) | Integrated and APPLIED (Phase 4 after-run: Sweep A visitor outcome + Sweep B art direction, PASS with two MINOR findings). This one is live, not gated. |

The working substitute for C2/C4 evaluation is the baseline/after-run
comparison (BASELINE.md §9): same fixed brief, same reproduction conditions,
before/after/after2 numbers, structured visual verdict.

## 9. Capabilities and workflows (operator's quick reference)

**Start a new site:** brief (Step 1) → benchmark pack (Step 2, freeze) →
direction spec + art-direction contract (Step 3) → template-likeness gate →
contract (Step 4) → operator approval → build (Step 5) → verify (Step 6:
validator + qa-site + rendered-audit + qa-commercial + probe) → handover
(Step 7, stating what was NOT verified).

**Re-run the fixed benchmark (Roda Pagi):** brief =
`ades-experimental-studio/experiments/reference-intelligence-ablation/brief.md`
+ `pilot/PROMPT-BASELINE.md` (baseline arm, brief-only, no BIZ knowledge
bank). Reference renders may be BLOCKED by tunnel failure in this
environment — record it, carry forward prior-render evidence labelled NOT
fresh, do not fake fresh renders. Capture 1440/768/390 + full-page each +
1440 diagnosis. Write the run-record with the same headings as BASELINE.md
§7 and the before/after/after2 table.

**Check a build quickly:** `npm run qa:roda-pagi` (contract + site +
commercial on the proof build) or the four commands in §7 for any generation
directory.

**Use the kit scaffold:** `kits/` (React + Vite, from rank 8) — scaffold
WITH a recorded defect (unit tests fail at source HEAD; see `IMPORT_NOTE.md`).
Do not present it as fully green.

**Product profiles:** starter (v0.1.0 — the only CURRENT PROVEN PRODUCTION
BASELINE), business (IN DEVELOPMENT — NOT PRODUCTION-APPROVED), custom
(FUTURE CAPABILITY — NOT DEVELOPED). Do not sell business/custom as ready.

**Evidence vocabulary (use exactly):** VERIFIED (measured/read in this run),
USER-PROVIDED (the user or operator supplied it), INFERRED (a reasoned
conclusion, labelled as such), NOT VERIFIED (not established — never present
as a pass). Operator /10 is NOT scored by the agent — never invent one.

## 10. Honest limits (what this system does not do)

- It does not score itself. Operator /10 is the operator's, not the agent's.
- It does not run the gated evaluation modes (C2/C4, blind trial) without
  authorisation.
- It does not verify screen-reader or real-device rendering (qa-site states
  this; all renders are headless Chromium).
- It does not guarantee the reference sites' current live state (renders can
  be blocked; prior evidence is labelled NOT fresh).
- It does not delete or archive any repository. Purge readiness is a
  separate report (`PURGE_READINESS.md` — 0 of 21 ready); deletion needs
  verified migration + snapshot/dependency checks + the user's explicit
  final approval.
- It does not promote the rejected character-led Zacks v2.7 Treatment (E1),
  and it does not merge PR #28 (draft, QA pending) or anything into main
  without the owner.
