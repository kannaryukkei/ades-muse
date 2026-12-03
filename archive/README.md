# Archive — frozen history

Do not edit anything in here. Do not build from anything in here. The playbook used to be the one exception to this rule; it moved back to `docs/ades-playbook.md` on 2026-12-03 (see "Moved back out" below) — a 3-line stub remains at its old path. The other files are preserved byte-identical to their last state on main so the history stays readable; the live system does not depend on them. Live pointers into the archive: the frozen-schema note and Kedai Roti reference in `ADES.md`, the decision pointer in `PROJECT_BRIEF.md` §10, the Archive section in `README.md`, the baseline-score and Kedai QA paths in `docs/what-ten-looks-like.md`, the Kedai path in `gpt/CRITIQUE-GPT.md`, the decision pointer in `examples/roda-pagi/qa/REPORT.md`, and the Kedai path in `test/qa-creative-contract.test.mjs`.

The live schema is `schemas/visual-contract-v2.5.schema.json` (canonical for new projects). The live tests live in `test/` (a single directory).

## What moved here (2026-12-02 restructure)

| Archived path | Was | Why it moved |
|---|---|---|
| `archive/docs/baseline-score.md` | `docs/baseline-score.md` | Demo re-scored against the sellable bar (v1.0.0 era); superseded by the sellable bar + verdicts. |
| `archive/docs/decisions/2026-12-02-cdn-fallback.md` | `docs/decisions/2026-12-02-cdn-fallback.md` | Decision record: any CDN allowed, every external dependency declared with a fallback. |
| `archive/docs/decisions/2026-12-02-schema-version.md` | `docs/decisions/2026-12-02-schema-version.md` | Decision record: v1.2 stays canonical, v2 draft/experimental, v2.1 the merge target (later superseded by v2.2, then v2.3). |
| `archive/docs/v2.1/commercial-qa.md` | `docs/v2.1/commercial-qa.md` | v2.1-era commercial QA design; frozen. |
| `archive/docs/v2.1/validator-design.md` | `docs/v2.1/validator-design.md` | v2.1 validator design; frozen. |
| `archive/docs/v2.2/validator-design.md` | `docs/v2.2/validator-design.md` | v2.2 validator design; frozen. |
| `archive/examples/kedai-roti-arunika/visual-contract.json` | `examples/kedai-roti-arunika/visual-contract.json` | Demo contract (v1.2); its site was deleted, so it cannot be run end to end. |
| `archive/examples/kedai-roti-arunika/qa/REPORT.md` | `examples/kedai-roti-arunika/qa/REPORT.md` | Demo QA report. |
| `archive/examples/kedai-roti-arunika/qa/commercial.json` | `examples/kedai-roti-arunika/qa/commercial.json` | Demo commercial QA output. |
| `archive/examples/kedai-roti-arunika/qa/qa.json` | `examples/kedai-roti-arunika/qa/qa.json` | Demo rendered QA output. |
| `archive/gpt/AB-TEST-GPT.md` | `gpt/AB-TEST-GPT.md` | A/B test (GPT alone vs GPT + ADES-Muse) — skipped by owner decision, preserved. |
| `archive/gpt/eval/CALIBRATION-2026-12-01.md` | `gpt/eval/CALIBRATION-2026-12-01.md` | Blind-scoring kit for the skipped Roda Pagi test. |
| `archive/gpt/eval/README.md` | `gpt/eval/README.md` | Blind-scoring kit for the skipped Roda Pagi test. |
| `archive/gpt/eval/blind-score.mjs` | `gpt/eval/blind-score.mjs` | Blind-scoring kit for the skipped Roda Pagi test. |
| `archive/gpt/eval/roda-pagi-checks.mjs` | `gpt/eval/roda-pagi-checks.mjs` | Blind-scoring kit for the skipped Roda Pagi test. |
| `archive/schemas/visual-contract.schema.json` | `schemas/visual-contract.schema.json` | v1.2 schema (frozen). |
| `archive/schemas/visual-contract-v2.schema.json` | `schemas/visual-contract-v2.schema.json` | v2 schema (draft/experimental; frozen). |
| `archive/schemas/visual-contract-v2.1.schema.json` | `schemas/visual-contract-v2.1.schema.json` | v2.1 schema (frozen). |
| `archive/schemas/visual-contract-v2.2.schema.json` | `schemas/visual-contract-v2.2.schema.json` | v2.2 schema (frozen). |

## Moved back out (2026-12-03)

| Moved back to | Was archived at | Why |
|---|---|---|
| `docs/ades-playbook.md` | `archive/docs/ades-playbook.md` | The live execution companion (extended 2026-12-03 by PR #12 and PR #14) was the one file here that was live, not frozen. A 3-line stub remains at the old path pointing to the new location; delete the stub from a terminal if a clean archive is wanted. |

## Archived later (owner decision, 2026-12-02)

| Archived path | Was | Why it moved |
|---|---|---|
| `archive/SPEC.md` | local-only `SPEC.md` (never on main) | v1 build spec (three-repo audit, Deliverable E). Planning doc from the v1 build; its paths are stale (v1 schema + Kedai site). Archived frozen by owner decision 2026-12-02. |
