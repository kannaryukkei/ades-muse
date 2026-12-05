# Whole-Site Sweep Pattern — Contract → Sweep → Operator Readiness

**Source:** `kannaryukkei/ades-zacks-test` @
`c149faade5c7ed2a308ba7d7b1147483175fd2df` (2026-11-30, "Record completed
whole-site sweeps and consolidated operator review readiness") —
`creative-contract.json` (9,214 B, blob `7c112325`), `qa/qa-results.json`
(13,929 B, blob `f2c54f3a`), `qa/qa-report.md` (9,989 B, blob `b91b9acf`).
Re-verified via GitHub MCP 2026-12-05 (Phase 4, ranks 9–10); HEAD
unchanged since Phase 2.

This is the Step 6 whole-site sweep procedure. It is a **pattern**, not a
new validator: the sweep is a manual, rendered review against the Visual
Contract, recorded in JSON + Markdown. No new engine, schema, or script
is added by this file.

## The pattern, as demonstrated

1. **Contract.** One creative contract for the site. In the source repo
   it is `creative-contract.json`: project "Zacks Detailing", direction
   **"Workshop Fieldnotes" v1.0** (APPROVED 2026-12-01 — a different
   direction from zacks-detailing's "The Detail Visit"; do not confuse
   them), 7 `creativeDecisions` each with `id` / `intent` /
   `selector` or `selectorByViewport` / `evidence`, `deviations: []`,
   content minimums, primary/secondary CTAs, hard gates, release
   boundary. In Muse the contract is the Visual Contract (Step 4); the
   sweep reads the contract, it does not replace it.
2. **Two whole-site sweeps, different lenses.** Sweep A — visitor
   outcome: message, trust, demo truth, package comparison, contact
   journey. Sweep B — art direction: composition, typography, finish,
   responsive behaviour, interactions, at every viewport. Both sweeps
   cover the full page, both record a disposition. In the source repo
   both sweeps are `PASS_WITHIN_TESTED_SCOPE`, recorded in
   `renderedReview.wholeSiteSweeps` in the contract itself, with
   `qa/qa-report.md` (+ `qa/qa-results.json` for Sweep B) as evidence.
   The two sweeps are what Muse Step 6 calls "two consecutive clean
   sweeps" — and the lenses must differ; the same checklist run twice
   is one sweep, not two.
3. **Record format.** Machine record `qa-results.json` (per viewport:
   doc width vs viewport width, H1/main/section counts, every in-page
   link with `exists`, broken-link list, CTA target visibility, FAQ
   keyboard toggle, skip-link first-tab, reduced-motion behavior, page
   errors, failed requests, forms/controls, images, demo notices, CSS
   rule count, critical tokens, small-text findings) plus human record
   `qa-report.md` (method, palette tokens, first-render findings and
   corrections, sweep findings by severity, disposition). Both files
   name the same five screenshots (`qa/small-mobile.png`,
   `qa/mobile.png`, `qa/tablet.png`, `qa/laptop.png`,
   `qa/desktop.png`).
4. **Operator-readiness consolidation.** The contract's
   `renderedReview.overallDisposition` states readiness in one line —
   in the source repo:
   `READY_FOR_OPERATOR_REVIEW_WITH_RUNTIME_PATH_LIMITATION` — with the
   limitation named, not hidden. The six `hardGates` (truth_and_claims,
   primary_task, responsive, accessibility, security_privacy, rights)
   are each PASS with evidence + note. The `releaseBoundary` is five
   explicit `NOT_AUTHORIZED` flags (deployment, public release, DNS
   changes, third-party contact, spending). Readiness is a consolidation
   of the sweeps + gates + boundary, not a feeling.

## First-pass defects are part of the record

The source repo's first render found two correctable issues, and the
report records both with their corrections: (1) a few metadata labels
below the contract's 11px floor — raised to ≥11px (body/supporting copy
to ≥14px); (2) the hero primary CTA initially pointed to packages
instead of the PRD's contact-panel destination — retargeted to
`#kontak`. All five viewports + interactions were re-rendered after
correction. Sweeps A/B found "no CRITICAL, MAJOR or material MINOR"
issue in tested scope. A sweep that finds nothing on the first pass is
suspicious; a sweep that records its first-pass finds and re-renders is
the pattern working.

## Gallery figure legibility — new sweep check (Phase 4)

The Phase 3 after-run found the gallery still the weakest area (the
brake caliper too schematic; two of four diagrams too schematic in the
baseline). The validators do not check this. Add this check to Sweep B,
to be exercised in the Phase 4 after-run — **it is a new sweep check,
not a tested fix**:

> **Gallery figure legibility.** Every gallery figure must be
> identifiable without its caption, at desktop (1440px) and at mobile
> (390px). Cover the captions, look at each figure, and name what it
> shows. A figure that reads only as a schematic shape, or that needs
> its caption to be understood, is a MINOR finding; a gallery where
> most figures fail is a MAJOR finding. The check is judged from the
> render, by eye — no validator measures it.

## The D9 contract vs Muse Visual Contract v2.6 — diff

Read in the same session, 2026-12-05: the D9 contract
(`ades-zacks-test/creative-contract.json`) against Muse's
`schemas/visual-contract-v2.6.schema.json` (32 required fields, 429
validator checks).

**Same shape, different vocabulary.** The D9 contract is a flat project
record. Top-level keys: `schemaVersion, project, productProfile,
approvedPRD, selectedDirection, operatorApproval, primaryVisitorTask,
route, stack, creativeDecisions, deviations, contentMinimums, media,
decorativeGraphics, primaryCTA, secondaryCTA, renderedReview, hardGates,
releaseBoundary`. Decisions carry `id / intent / selector |
selectorByViewport / evidence`. Notably it has **`selectorByViewport`
(large/medium/small) per decision** — the same responsive-R2 idea as
v2.6's per-viewport verification, expressed as a plain 3-key map rather
than a schema.

**Present in D9, no v2.6 counterpart:** the operator-approval record
with exact quoted wording ("I approve Zacks Detailing Creative
Direction / Visual Contract v1.0 — Workshop Fieldnotes, dated
2026-12-01. Proceed to R4 within the approved PRD v0.2 scope. Do not
deploy or publicly release."), `approvedPRD` version/date/status,
`wholeSiteSweeps` A/B with dispositions (nested under
`renderedReview`), `hardGates` as six named PASS records with notes,
`releaseBoundary` as five explicit NOT_AUTHORIZED flags, `readingTime`
with a stated tokenization method (536 words / 2.98 min at 180 wpm,
rendered `main.innerText` tokenized by Unicode word boundaries),
`deviations: []` as an explicit empty list.

**Present in v2.6, absent in D9:** a machine-checkable schema with 32
required fields, a validator (429 checks), build signatures
(`motion.signature`, `data-signature`), motion declarations, and a pin
entry/exit continuity gate. **The D9 contract has no validator, no
motion section, and no schema file** — its checks are recorded
prose/JSON evidence (`qa-report.md` + `qa-results.json`), not executable
assertions.

**Version confusion to avoid:** `schemaVersion: 2` in the D9 file is
that file's own schema version — not "Visual Contract v2" and not
related to Muse v2.6. The direction calls itself "Visual Contract v1.0
— Workshop Fieldnotes".

**Consequence for Muse:** the D9 contract is a pattern, not a new
validator. Muse keeps v2.6/v2.7 as the machine-checkable contract. What
Muse adopts from D9 is the sweep procedure above (two lenses, JSON +
Markdown record, operator-readiness consolidation) and three record
habits worth copying into the handover: the exact quoted operator
approval, the explicit empty `deviations` list, and the five-flag
release boundary.

## Limits of the source record (carried, not fixed)

- **Self-review, not independent.** Reviewer: "GPT GO — Lead /
  Execution Agent / Governance Lead overlap; self-review, not
  independent." The sweeps were run by the same identity that built the
  site. Muse's Step 6 fresh-context critique exists for exactly this
  reason — the sweep does not replace it.
- **Screenshots not committed.** The five screenshots referenced by
  both QA files are NOT in the repo (the report states they "are not
  committed to the Git repository due [to] the repository connector's
  text-file upload path" and exist only in a supplied QA ZIP, not in
  this repo). Screenshot evidence is therefore UNVERIFIED from the repo.
  Muse commits its screenshots with the QA record; a sweep whose
  screenshots are elsewhere is incomplete.
- **Served path NOT_VERIFIED.** Chromium navigation to localhost and
  `file://` was blocked by environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR`);
  the method was `page.set_content` with inlined HTML/CSS, explicitly
  "not claimed as a substitute" for a served render. No clean-checkout
  run, no Firefox/Safari/devices, no axe/screen-reader. Operator G4
  review remains pending.
