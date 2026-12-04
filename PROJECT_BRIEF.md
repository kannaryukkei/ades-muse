# ADES Project Brief — template

Copy this file for each project. It is the single project-state document: the facts, the decisions, the evidence, the approvals, and the current status. Do not duplicate the operating instructions from `ADES.md`. Do not turn it into a transcript.

**Evidence vocabulary:** VERIFIED / USER-PROVIDED / INFERRED / NOT VERIFIED. Use it for every fact. A fact without a source is an unverified fact — record it in §9, do not put it on the site.

---

## 1. Project control

- Project / business:
- Operator (who approves):
- Builder (agent/product, provider/model if known):
- Project entry: `new_build` / `redo_existing_project`
- Website repository (canonical target):
- Existing / live website URL (if any):
- Current stage / gate:
- Overall status: `IN_PROGRESS` / `REVIEW_REQUIRED` / `OPERATOR_APPROVED` / `RELEASED`
- Last verified state / date:
- Next action / owner:

## 2. Business and audience

- Offer / product / service:
- Primary audience and market:
- Business goal (what success looks like for the business):
- Positioning / differentiation (what makes this business different, and why a visitor should care):
- Competitors / references the operator named (URLs):

## 3. Goals and visitor outcome

- Primary visitor task (the one job the visitor came to do):
- Primary conversion action (the one thing the site exists to get them to do):
- Buying questions / trust requirements (what the visitor needs answered before acting):
- Secondary tasks (if any):

## 4. Five-line summary

Written by the builder, shown to the operator as the alignment check. If these five lines cannot be written, the brief is not ready.

1. The visitor's job:
2. The feeling (one line):
3. The primary action:
4. What it must not do:
5. The hardest constraint:

## 5. Scope

- Pages / content / interactions included:
- Exclusions (explicitly out of scope):
- Material facts and their sources (one line per fact: fact — source — VERIFIED / USER-PROVIDED):
- Assumptions (labelled INFERRED, one line each):

## 6. Brand inputs

- Name, wordmark, logo (file / rights):
- Palette direction (if the operator supplied one):
- Typefaces (if the operator supplied any):
- Tone of voice:
- Imagery supplied by the operator (files, rights, provenance):
- Imagery the builder must source or create (and its rights status):

## 7. Constraints

- Operational constraints (hours, capacity, delivery, pickup, booking rules — with sources):
- Legal / privacy constraints:
- Technical constraints (hosting, domain, existing systems, performance needs):
- Budget / cost constraints:
- What is explicitly forbidden (e.g. invented testimonials, ratings, phone numbers, extra services):

## 8. Asset-rights table

One row per asset used on the site. No asset ships without a row.

| Asset | Source | Rights / licence | Local file | Load evidence |
|---|---|---|---|---|
| | | | | |

Rule: local first. Generated imagery is never presented as a documentary photograph. A URL is not render evidence and not a rights record.

## 9. Unverified facts

Facts that are needed, plausible, or asserted, but not yet verified. Each one: the fact, who asserted it, what would verify it, and the date it must be resolved by. Nothing in this section goes on the site until it is verified and moved to §5.

| Fact | Asserted by | How to verify | Resolve by |
|---|---|---|---|
| | | | |

## 10. Visual Contract (approved direction)

The one-page Visual Contract is recorded here in full, or by reference to the approved `visual-contract.json` (file path + version + SHA). Record schemaVersion: 2.7 — v2.7 is the canonical version for new projects (`schemas/visual-contract-v2.7.schema.json`). It retains the 32 top-level fields and requires `motion.mode` (`none` or `selective`) plus a motion rationale. v2.6 and earlier stay supported/frozen — use them only to validate existing contracts; v2 is draft/experimental. The fields below (stance, load-bearing idea, major decisions) are v2 concepts carried into v2.6.

- Source truth (specific customer moment, product/asset/process, category convention, or visitor friction that gives the idea legitimacy):
- Brand stance — what it is for:
- Brand stance — what it is against:
- Concrete autopilot default (hero, palette, type, imagery, section order, copy tone, motion):
- Project-specific default bans:
- Load-bearing idea (the idea whose removal would collapse the site's identity):
- Major decisions (normally 3–5; do not list routine CSS choices):

| Decision | Strongest rejected alternative | Reason class (timeless / trend / original / novel) + why | Cost of chosen direction | Mitigation |
|---|---|---|---|---|
| | | | | |

- Pre-render predictions (2–3; preserve the original wording):

| Dimension (perception / comprehension / responsive) | Falsifiable prediction | Viewport | Observable pass condition |
|---|---|---|---|
| | | | |

- Thesis (one sentence):
- Feeling (one line):
- Palette tokens and every text contrast ratio (against the background as rendered). Store each colour field as bare `#RGB` or `#RRGGBB` only—no names, notes, or suffixes:
- Type families (at most two), scale, body and label sizes:
- Hero framing and independent desktop + mobile composition:
- One visual idea per section:
- Ban list:
- Anti-default statement (generic default — what changed):
- Aesthetic risk (one, justified):
- Signature element (one):
- References inspected (URL, viewport, principle extracted / avoided / banned):

## 11. Stack decision

- Recommended stack:
- Alternatives considered (at most two) and why they were rejected:
- Evidence for the decision (task/constraint map; spike results if one was run):
- Decision date / by whom:
- Revisit trigger (what would reopen this decision):

Rule: the simplest suitable technology. A single static HTML file by default; a framework only when the brief genuinely needs one.

## 12. Verification and handover

- Rendered QA results (qa.json path, date, widths, outcome):
- Contrast results (pairs checked, failures):
- Functional edge states driven (empty submit, invalid input, closed-day, deadline, multi-item totals):
- Pre-render prediction outcomes (PASS / PARTIAL / FAIL against the original wording and render evidence):
- Refusal checks (logo/copy swap, transplant, mobile survival, remove-one-unnecessary-element):
- Blind comparison (only if run: anonymised pair, reviewer type, rank, guardrail findings; never treat AI consensus as ground truth):
- Human rejection signal (only when it happens: polished choice rejected by the operator and the reason; no separate registry):
- Fresh-context critique (lens used, findings, date):
- Known limitations and NOT VERIFIED items (one line each):
- Handover: source, asset inventory, run/build instructions, env var names only, working vs simulated features, ownership / access / costs / risks:

## 13. Decision and approval log

| Date | Decision | By | Evidence |
|---|---|---|---|
| | Brief approved | | |
| | Visual Contract approved (version) | | |
| | Release approved | | |
| | | | |

Spending, credentials, deployment, and public release always require explicit authorization. Record each one here as its own line — never implied by an earlier approval.
