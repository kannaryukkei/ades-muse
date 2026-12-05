# Creative-contract schema diff — source schema-v2 vs Muse v2.6 / v2.7

**Source A (kit schema-v2):** `kannaryukkei/ai-design-exploration-synthesis` @
`98e061de197cc744e962432dc56fee5b59f39f55` — `core/implementation-kits/react-vite/creative-contract.example.json`
(blob `d0974a84f578…`, 3,196 B) and `core/implementation-kits/react-vite/scripts/qa-creative-contract.mjs`
(blob `9cf886088210…`, 30,058 B), both re-fetched verbatim and executed in this rank.
There is no separate schema file in the source: the "schema" is the example contract plus
the validator's `validateCreativeContract` (the file states `schemaVersion must be 2`).

**Source B (Muse):** `schemas/visual-contract-v2.6.schema.json` (74,394 B, 32 required
fields) and `schemas/visual-contract-v2.7.schema.json` (same 32 required fields; v2.7 is
canonical for new projects), with validators `scripts/qa-creative-contract-v2.6.mjs` /
`-v2.7.mjs` (429 checks at v2.6).

**Verdict:** the two contracts are different instruments with different purposes, not two
versions of one thing. The kit's schema-v2 is a **production-candidate acceptance
contract** (a QA-gate artefact: does this rendered candidate match the frozen R2
direction, and is it ready for operator review?). Muse's v2.6/v2.7 is a
**direction→build contract** (the machine-checkable record of the direction itself).
Neither replaces the other. The delta below is what each side has that the other lacks;
nothing in this diff is adopted into a Muse schema by this rank — adoption is a
coordinator decision for a future contract version.

## 1. Field-by-field diff

### 1a. Present in kit schema-v2, absent from Muse v2.6/v2.7

| Kit field | What it does | Muse status |
|---|---|---|
| `direction.r2Decisions[].selectorByViewport` (`large` / `medium` / `small`) | Per-viewport rendered selector for an R2 decision, with shared-`selector` fallback (runner L103; validated L138–145; per-viewport visibility checked L241–246). | **Absent.** Muse has no per-viewport selector mapping. The `hero` field carries desktop + mobile composition in prose only. This is the D10 import — see `responsive-r2-qa.md`. |
| `content[].minimumWords` + `readingTime.{selector, wordsPerMinute}` | PRD-derived word minimums per content block; displayed reading time checked against the actual rendered word count (a false reading-time claim fails). | **Absent.** Muse caps word counts (commercial gates) but has no minimums and no reading-time rule. |
| `assets[].minimumIntrinsicScale` | Raster natural pixels vs rendered CSS box, checked at every viewport (e.g. `1.5`); catches low-resolution images enlarged beyond the agreed source-pixel budget. Omitted for SVG. | **Absent.** Muse checks images loaded + alt + rights, not intrinsic scale vs rendered size. |
| `assets[].provenance.{sourceType, description, rightsBasis}` + `expectedSrc` / `minimumWidthPx` / `minimumHeightPx` | Per-asset source, exact expected path, minimum delivered dimensions, rights basis — all checked against the render. | **Partial.** Muse `imagery[]` has `kind`, `crop`, `localFile`, `loadEvidence`, `assetType` (rights in prose). No expected-src match, no minimum dimensions, no structured rights basis. |
| `primaryCtas[].{selector, expectedHref, purpose}` | The primary CTA's rendered selector, exact expected href, and the promised visitor outcome — checked against the render; a fake destination fails. | **Absent as data.** Muse checks the CTA appears in the hero (commercial gate) but does not record or check its href/purpose. |
| `criticalGates[6]` — `truth_and_claims`, `primary_task`, `responsive`, `accessibility`, `security_privacy`, `rights` | Six non-compensatory hard gates as contract data, each with `status` / `rationale` / `evidence`. `NOT_VERIFIED` blocks readiness; `WAIVED` needs exact operator approval + residual risk and is never PASS; `FAIL`/`BLOCKED` overrides all positives. | **Absent as data.** Muse has hard gates in process (Step 6/7, D4 hard failures) but not six named gates with dispositions inside the contract. |
| `visualReview.{status, reviewerMode, reviewer, reviewedAt, counterfactualVerdict, dimensions, screenshotEvidence}` | The human/Lead creative review as a record: reviewer, time, counterfactual verdict (`DISTINCT` / `TOO_INTERCHANGEABLE` / `NOT_VERIFIED`), per-dimension dispositions, and screenshot evidence paths (large/medium/small required for a completed review). | **Absent as data.** Muse's fresh-context critique is a Step 6 procedure with a written report; the contract does not carry the review record. |
| `direction.counterfactualVerdict` + `visualFingerprint` + `counterfactualEvidence` | A distinctness verdict on the direction itself, with a fingerprint and evidence — the "would you remember this tomorrow" check as data. | **Absent.** Muse has the v2.3 critique lens ("would you remember this tomorrow?") as procedure, not as contract data. |
| `direction.deviations[].{change, reason, approvalReference, approved}` | Approved deviations, each requiring a reason, exact approval reference, and `approved: true`. | **Partial.** Muse requires deviations noted "in one line each, with a reason" (Step 5) but has no structured deviation record with approval reference. |
| `viewports[]` with required `large` / `medium` / `small` roles and positive dimensions | The contract declares the viewports its evidence covers. | **Absent as data.** Muse's viewports live in the QA scripts (320–1920), not in the contract. |
| `route`, `projectId`, `prdVersion`, `approvalReference`, `primaryVisitorTask` | Contract identity: which route, which PRD version, which approval, the one observable visitor task. | **Partial.** Muse `project` / `brief` / `visitorJob` / `primaryAction` / `operatorApproval` cover the same ground in different words. |

### 1b. Present in Muse v2.6/v2.7, absent from kit schema-v2

| Muse field | What it does | Kit status |
|---|---|---|
| `thesis`, `feeling`, `stance`, `loadBearingIdea`, `majorDecisions[]`, `precommitmentPredictions[]` | The direction itself as checkable prose: one-sentence thesis, brand stance for/against, the load-bearing idea, major decisions with rejected alternatives, falsifiable pre-render predictions per viewport. | **Absent.** The kit contract points at an approved direction (`approvedDirection` is a string) but does not contain it. |
| `palette` + `colorRoles`, `type` (families, scale, floors), `spacing`, `sections[]` (kicker, layoutPattern, minComponents, maxEmptyFieldRatio) | The full design-token and section system, machine-checked (contrast ratios, type floors, layout-pattern adjacency, component minimums). | **Absent.** The kit has no token, type, or section system. |
| `hero.{framing, desktopComposition, evidence, h1Lines, actionColor, highlightColor, …}` | The hero as a specified composition with evidence text, H1 benefit lines, and action/highlight colours. | **Absent as structure.** A hero is one R2 decision among others, named by a selector. |
| `motion.{mode, vocabulary, interactions, signature, budget, …}` + pin continuity gate (commercial check 20) | Motion as declared vocabulary + budget + one signature, with render gates proving scrub/pin/WebGL are real (429 checks at v2.6). | **Absent.** The kit contract has no motion section at all (its README notes motion only via the playground's reveal wrapper). |
| `proof.{namedPeople, galleryMin, faqMin}` + `patterns`, `rhythm` | Honest proof minimums, pattern names, section rhythm — the commercial spine. | **Absent.** Proof is covered only by the `truth_and_claims` hard gate as a disposition, not by minimums. |
| `external.dependencies[]` + blocked-external render | Every external dependency declared with a fallback; the blocked-external render proves the fallback works. | **Absent.** |
| `text`, `imagery[]`, `interactions[]`, `banList`, `antiDefault`, `aestheticRisk`, `signatureElement` | Copy rules, image records, interaction inventory, bans, anti-default statement, aesthetic risk, signature element. | **Absent as structure** (some covered loosely by R2 decisions / hard gates). |
| Versioned schema history (v2.3–v2.7) with frozen validators | Each version keeps its validator; a contract is certified at its own version. | **Absent.** Schema-v2 only, with a v1→v2 upgrade rule ("never bulk-convert legacy values to PASS"). |

### 1c. Same name, different meaning (do not conflate)

| Name | Kit meaning | Muse meaning |
|---|---|---|
| "Visual Contract" / "creative contract" | The acceptance contract for one production candidate (`creative-contract.json`, schema v2). | The direction→build contract (`visual-contract.json`, schema v2.6/v2.7). |
| "R2" | The final-render fidelity round: R2 decisions mapped to rendered selectors and checked at every viewport. | Muse has no R1/R2 rounds in its 7 steps; "R2" in Muse-adjacent material (AMW2) means a concept round. The D10 "R2" is the source's term, kept here only for the decision-mapping rule. |
| "responsive" (hard gate) | "No critical responsive defect" — a disposition on the candidate. | Muse's responsive checks are measured gates (overflow, gutters, touch targets) across 7 widths, not a single disposition. |
| "WAIVED" | A gate disposition requiring exact operator approval + residual risk; never PASS. | Same principle in Muse (Step 7 NOT VERIFIED list; the v2.7 namedPeople exception is labelled WAIVED, validator-enforced). The semantics agree; the kit records waivers per gate in the contract, Muse records them in the handover. |

## 2. File-by-file record

| File | Role in the diff |
|---|---|
| Kit `creative-contract.example.json` (3,196 B) | The schema-v2 instance. Placeholder: empty `visualFingerprint` / `counterfactualEvidence`, all gates `NOT_VERIFIED`, no `selectorByViewport`. Running the runner against it returns `CONTRACT_INVALID` (verified this rank). |
| Kit `scripts/qa-creative-contract.mjs` (30,058 B) | The schema-v2 validator + runner. Implements `resolveDirectionSelector`, `validateCreativeContract`, per-viewport decision/asset/CTA/content checks, capture-only mode, and the readiness derivation. No Muse equivalent for the per-viewport decision mapping. |
| Kit `scripts/qa-creative-contract.test.mjs` (16,762 B) | Covers resolution, invalid mappings, missing-mobile detection, word-count/reading-time rules, intrinsic scale, CTA destinations, gate dispositions. All 30 of its tests pass (part of the 56 passing tests in the kit's unit run; the two failing test files never executed — see the kit import note). |
| Muse `schemas/visual-contract-v2.6.schema.json` (74,394 B) | The direction contract. 32 required fields; no per-viewport selector mapping, no content minimums, no hard-gate data. |
| Muse `schemas/visual-contract-v2.7.schema.json` | Same 32 required fields as v2.6; v2.7 is canonical for new projects. The diff vs schema-v2 is the same as v2.6's. |
| Muse `scripts/qa-creative-contract-v2.6.mjs` (155,281 B) | The direction validator, 429 checks. No `selectorByViewport` handling anywhere in Muse's scripts (grep: zero hits). |
| Kit `scripts/quality-gates.mjs` (8,504 B) + `typography-audit.mjs` (15,217 B) + `qa-site.mjs` (20,290 B) | Supporting runners. The six-gate logic and the type-role audit (body ≥14px, controls ≥13px, secondary ≥11px) overlap Muse's `qa-site.mjs` type floors (body ≥15px per ACFIX) — a future diff, not done here. |

## 3. What this rank adopts

Only §1a row 1: the `selectorByViewport` mapping and the per-viewport R2 decision check,
as a Step 6 procedure — see `responsive-r2-qa.md`. Everything else in §1a is recorded
here as a candidate for a future contract version, not adopted. No Muse schema, validator,
or test was changed by this rank.
