# ADES-Muse

**ADES-Muse is a small, free, single-agent system for making distinctive, honest, working websites — and for knowing, from a render, whether the website is actually good.**

One AI, one brief, one direction, one build — with a machine-checkable contract between direction and build, and a rendered eye on the result. No API keys, no paid services, no orchestrator.

Visual Contract **v2.7 is canonical for new projects** (`schemas/visual-contract-v2.7.schema.json`, `scripts/qa-creative-contract-v2.7.mjs`, `npm.cmd run qa:v27`). It keeps the 32 top-level contract fields and all established visual-quality gates, but replaces v2.6's compulsory motion quota with an explicit task-led policy: `motion.mode` is `none` or `selective`, and `motion.rationale` explains the choice. `none` means no forced ticker, scrub, pin, spring, signature or motion library; `selective` means only effects that serve the visitor task are declared and measured. Unselected scrub/pin/signature checks are NOT_APPLICABLE, not failures. Visual Contract v2.6 remains supported and frozen, including its existing 429/429 verified validator (`npm.cmd run qa:v26`); its old requirements are not silently changed. The builder still selects visual patterns from rendered evidence (`docs/pattern-library.md`, `data/patterns/` — 28 records). Pangkas Senja v41 and Arunika Barbershop are complementary quality benchmarks, not templates; source-inspected principles do not become verified patterns without fresh renders. Three or more category references must still be rendered at desktop/mobile; the separate business-site audit supplies commercial/content/IA intelligence, and the 80-resource catalogue helps select tools/assets by need.

## Run it anywhere (no install)

1. Copy `gpt/ADES-MUSE-GPT.md` into any AI chat (ChatGPT, Claude, or any model with a browser/viewer) together with your brief.
2. The model runs the 7 steps: inspect real sites in render mode and select relevant visual patterns → choose one direction + anti-default review → write Visual Contract v2.7 with task-led motion (`none` or `selective`) → build → rendered QA for declared effects → fresh-context critique → handover.
3. Terminal + node is the operator's job: the model writes the exact command, one step at a time — you run it, paste the output back, and the model reads it. The model never runs terminal or node commands itself.
4. The machine QA scripts are optional verification: the model can QA by eye per Step 5 of the pack, and must state what it could not verify.

## Run it locally (this repo)

**Windows PowerShell:** run npm and npx as `npm.cmd` and `npx.cmd` (including `npx.cmd playwright install chromium`) — PowerShell otherwise resolves `npm.ps1` and may refuse it under the script execution policy; `npm.cmd` sidesteps that entirely. On macOS/Linux, plain `npm` / `npx` is fine. Give one command per line — Windows PowerShell 5.1 does not support `&&` chains.

1. Clone and install: `git clone https://github.com/kannaryukkei/ades-muse.git`, then `cd ades-muse`, then `npm.cmd ci` (Node 24; no other accounts, keys, or services).
2. Write the brief: copy `PROJECT_BRIEF.md`, fill it in, get the operator's approval. Nothing is built before it.
3. Research and write the contract: inspect at least three live reference sites in render mode (`node scripts/reference-inspector.mjs --render <url…>` — the operator runs it, the model reads `reference-intelligence/references.json` and the screenshots), pick the build's patterns from `docs/pattern-library.md` (named, with sources), write the one-page Visual Contract (`schemas/visual-contract-v2.7.schema.json`), get the operator's approval.
4. Build: consult `data/repo-library.json` only when a base solves a real need; verify licences before reuse. One agent, one context, one build. Check the contract first: `npm.cmd run qa:contract`.
5. Render, verify, verdict: `npm.cmd run qa:roda-pagi` for the proof build (`npm.cmd run qa` runs the same chain) — fix evidenced defects (at most two correction rounds), take the fresh-context critique, and let the operator inspect the render at 1440 and 390 and give the verdict.

`ADES.md` is the canonical workflow and approval authority — start there. The operator reads three artefacts and nothing else: the brief, the contract, and the render.

## Build with the compiler (Fase 2)

The compiler turns a Visual Contract v2.7 into a working single-file HTML
scaffold — no API keys, no paid services, Node stdlib only. Full docs:
`docs/compiler.md`.

```sh
# Brief -> draft contract + content pack (DRAFT, never a passing contract)
node bin/ades.mjs brief examples/roda-pagi/brief.json -o /tmp/roda-pagi-draft

# Contract (+ content pack) -> scaffold HTML
node bin/ades.mjs build examples/roda-pagi/visual-contract.json --content examples/roda-pagi/content.json -o /tmp/roda-pagi-site

# Strict mode: refuse to generate unless the contract passes the structural
# check AND the repo validator (scripts/qa-creative-contract-v2.7.mjs)
node bin/ades.mjs build <contract.json> --content <content.json> -o <dir> --validate

# Validate a contract without building
node bin/ades.mjs validate <contract.json>
```

The compiler never invents copy: anything the contract + content pack do not
specify renders as a visible `TODO:` placeholder. The output is a scaffold
starter, not a verified site — rendered QA (`qa-site`, `qa-commercial`) and a
stranger test are still required before release. The Roda Pagi contract itself
passes `--validate` since Fase 4A (the stray `colorRoles.signalElements` key
was removed — see `docs/compiler.md`); note `ades build` does not copy
`vendor/` or photos into the output dir, so a fresh-dir `--validate` run needs
those staged first. Its H1 is a declared mood line (`hero.copy.kind: "mood"` +
`moodNote`, Fase 3C), not a false attestation.

## The 7 steps

| # | Step | What happens | Gate |
|---|---|---|---|
| 1 | Brief | `PROJECT_BRIEF.md`: business, audience, goals, primary task, sources, constraints, five-line summary | Operator approves the brief |
| 2 | References | ≥3 live sites rendered in a real browser (1440 + 390) with `--render`, steal / avoid / ban, recorded with evidence; patterns picked from the library | Ban list goes into the contract; every section names its pattern + source |
| 3 | Direction | One thesis, one aesthetic risk, one signature element, anti-default review | Direction written down |
| 4 | Contract | One-page Visual Contract, v2.7 (32 top-level fields + explicit task-led motion mode and rationale) | Operator approves the contract — the single pre-build gate |
| 5 | Build | One agent, one context, from the contract; single static HTML by default | Deviations noted in one line each |
| 6 | Verify | Commercial gates first, then technical QA at 320–1920; v2.7 measures selected motion only (scrub/pin continuity when declared), blocked-external render, fresh-context critique | Two consecutive clean sweeps; at most two correction rounds |
| 7 | Handover | Source, asset rights, run instructions, verification results, NOT VERIFIED list | Operator scores the render /10 — release needs 7+ |

## Operator approvals

Three approvals are required on every project: brief, contract, release (scored verdict, 7+ to release). Spending, credentials, deployment, and public release always need explicit authorisation — never implied by an earlier approval. **Who runs what:** anything that needs a terminal and node is the operator's job — the AI writes the exact command, one step at a time, and waits for the pasted output; it never runs terminal or node itself.

## Evidence vocabulary

| Label | Meaning |
|---|---|
| **VERIFIED** | Checked in a render, a live browser, or a tool run, with evidence cited |
| **USER-PROVIDED** | Supplied by the operator or the client, taken as given |
| **INFERRED** | The builder's reasoned judgment, labelled as such |
| **NOT VERIFIED** | Not checked, or checked and inconclusive — stated, never hidden |

**Never claim rendered QA passed without a render.** A URL is not render evidence. A passing test suite is not a releasable site.

## Repo map

```
README.md                              — this file
ADES.md                                — canonical operator workflow and approval authority (start here)
docs/operating-guide.md                — the operating guide: architecture, GPT pack, contracts, pattern library, creative governance, QA gates, evaluation trial modes (one authoritative guide for the consolidated system)
PROJECT_BRIEF.md                       — brief + intake template
CHANGELOG.md                           — version history
LICENSE                                — MIT
package.json                           — scripts: qa, qa:contract, qa:v23, qa:v24, qa:v25, qa:v26, qa:site, qa:commercial, refs, test (201 tests)
.github/workflows/ades-quality.yml     — CI workflow (Node 24, npm ci, npm test, npm run qa:roda-pagi) — active on relevant main pushes and pull requests
.github/workflows/arus-contract-qa.yml — CI workflow validating the ARUS v2 contract + rendered QA — separate cross-repository workflow; requires ARUS repository access
data/repo-library.json                 — curated machine-readable repo/tool library; select by need, verify before reuse
data/verdicts.md                       — owner pairwise verdicts: 19 pairs + synthesis (taste data, not a jury)
docs/pattern-library.md                — the pattern library: 28 records (16 visual patterns + 4 anti-patterns mined from renders, 8 motion patterns mined from recorded interaction), with the binding builder workflow
data/patterns/                         — the machine-readable pattern records + their 1440/390 renders (`data/patterns/renders/`)
docs/reference-library.md              — original 20 business-site notes (2026-12-01; historical text extraction)
docs/reference-intelligence/business-site-deep-audit-2026-12-04.md — current 20-site commercial/IA audit with corrections and explicit NOT VERIFIED boundaries
docs/reference-intelligence/business-site-render-review-2026-12-04.md — 37/40 usable desktop/mobile page captures with visual observations, blockers, defects and candidate lessons
docs/reference-intelligence/business-site-evidence-index.json — machine-readable SITE-01…SITE-20 records joining commercial, visual, capture and pattern-promotion evidence
docs/reference-intelligence/resource-catalogue.md + .json — all 80 original IN resource names audited and classified; reference catalogue, not 80 dependencies
docs/reference-intelligence/business-pattern-knowledge.md + .json — 14 reusable business-design and QA rules extracted from the 20-site evidence
experimental paired ablation benchmark — [ADES Experimental Studio](https://github.com/kannaryukkei/ades-experimental-studio/tree/main/experiments/reference-intelligence-ablation); structural coverage only, not a taste or release score
docs/reference-intelligence/operating-rules.md — evidence classes, Core promotion criteria and project-use rules
docs/reference-intelligence/business-site-render-manifest-2026-12-04.json — 20 representative public routes for the 1440px/390px render pass
scripts/capture-business-reference-set.mjs — runs the 20-site capture in bounded batches of five; output under `artifacts/business-reference-render/2026-12-04/`
archive/reference-research/unverified-designer-resource-index-2026-12-02.md — original source index preserved for provenance
docs/benchmarks/pangkas-senja-v41.md  — Tier 0 owner-rated benchmark: immersive photo art direction, image annotation and selective motion (not a universal template)
docs/benchmarks/arunika-barbershop.md — companion owner benchmark: commercial option grids, live booking summary, cross-section state handoff and bounded sticky summary
docs/sellable-bar.md                   — the sellable bar: 5 checks + the cap rule (owner verdict + 1)
docs/what-ten-looks-like.md            — what 10/10 looks like, per dimension
examples/roda-pagi/                    — v2.2 proof build: fictional bike workshop, closed Sunday, 4 licensed real photos, visual-contract.json, index.html, assets/, vendor/ (local GSAP), qa/ — run with `npm.cmd run qa:roda-pagi`; `brief.json` is the structured intake brief and `content.json` the compiler content pack (generated by `ades brief`, do not hand-edit)
bin/ades.mjs                           — the `ades` compiler CLI: `build` / `validate` / `brief` (Fase 2; docs/compiler.md)
src/compiler/                          — the compiler: compile.mjs (contract + content -> HTML), validate-contract.mjs (structural v2.7 check), brief-to-contract.mjs (brief -> draft contract + content pack), contrast.mjs (WCAG ratios), util.mjs
schemas/brief-v1.schema.json           — JSON Schema for the intake brief (`ades brief`)
docs/compiler.md                       — compiler architecture, usage, contract->HTML mapping, known limits, regeneration proof (Roda Pagi 93.1% identical lines, repo validator 391/392)
gpt/ADES-MUSE-GPT.md                   — the whole system in one file, written to be run by an AI in a chat (ChatGPT, Claude, …)
gpt/CRITIQUE-GPT.md                    — independent-critic prompt: judge a build blind, without the pack or the self-score
schemas/visual-contract-v2.7.schema.json — Visual Contract schema v2.7 (canonical; 32 top-level fields + task-led motion policy)
schemas/visual-contract-v2.6.schema.json — Visual Contract schema v2.6 (supported/frozen; original motion minimums preserved)
schemas/visual-contract-v2.5.schema.json — Visual Contract schema v2.5 (supported/frozen; do not write a new v2.5 contract)
schemas/visual-contract-v2.4.schema.json — Visual Contract schema v2.4 (supported/frozen; do not write a new v2.4 contract)
schemas/visual-contract-v2.3.schema.json — Visual Contract schema v2.3 (supported/frozen; do not write a new v2.3 contract)
scripts/qa-creative-contract.mjs       — validates a contract JSON (v1.2 / v2 / v2.1 / v2.2 branches; no extra deps)
scripts/qa-creative-contract-v2.3.mjs  — v2.3 validator: 322 checks on a valid v2.3 contract (`npm.cmd run qa:v23`)
scripts/qa-creative-contract-v2.4.mjs  — v2.4 validator: 361 checks on a valid v2.4 contract (`npm.cmd run qa:v24`)
scripts/qa-creative-contract-v2.5.mjs  — v2.5 validator: 400 checks on a valid v2.5 contract (`npm.cmd run qa:v25`)
scripts/qa-creative-contract-v2.6.mjs  — frozen v2.6 validator: 429/429 on the valid v2.6 fixture
scripts/qa-creative-contract-v2.7.mjs  — v2.7 task-led validator; `npm.cmd run qa:v27 -- <contract.json>` validates a project; `qa:v27:fixture` validates the no-motion fixture
test/fixtures/v27-static-site/         — valid v2.7 `motion.mode: none` contract and static HTML fixture
scripts/v23-measure.mjs                — 8 pure measurement helpers behind the v2.3 render gates
scripts/v24-measure.mjs                — 12 pure measurement helpers behind the v2.4 render gates (loud proxy, signal count, column balance, visual lines, photo dominance, perceived elements)
scripts/v25-measure.mjs                — pure measurement helpers behind the v2.5 render gates (scrub delta, pin hold, motion budget, Lenis-off-under-reduced-motion, WebGL fallback, scroll-pass CLS/overflow)
scripts/v26-measure.mjs                — pure measurement helper behind the v2.6 pin-continuity gate (pinContinuityOk)
scripts/qa-site.mjs                    — Playwright QA for a built site (incl. the blocked-external run; v2.3 gates with `--v23`, v2.4 gates with `--v24`, v2.5 gates with `--v25`)
scripts/qa-commercial.mjs              — rendered commercial QA: hero evidence, hero budget, text cap, CTA, hero visual (+ v2.3 checks 7–12 with `--v23`, + v2.4 checks 13–16 with `--v24`, + v2.5 checks 17–19 with `--v25`, + v2.6 check (20) pin entry/exit continuity with `--v26`)
scripts/reference-inspector.mjs        — Playwright reference capture (bounded; `--render` mode captures screenshots + pattern observations per reference)
scripts/reference-page-status.mjs      — reference page status checks
scripts/image-quality.mjs              — image quality checks
test/                                  — the full suite (201 tests): validators, render gates, reference-intelligence integrity, fixtures
```

## Archive

Frozen history lives in `archive/` — do not edit it, do not build from it. The live execution companion now lives at `docs/ades-playbook.md` (moved out of the archive 2026-12-03; its §8 lives only there). It holds: the frozen v1.2–v2.2 schemas; the v2.1/v2.2 validator-design docs and the v2.1 commercial-QA doc; the two 2026-12-02 decision records (CDN fallback, schema version); the Kedai Roti demo contract + QA (its site was deleted); the skipped A/B test and its blind-scoring kit; the demo's baseline re-score. See `archive/README.md` for the full moved-from table.

## Continuous integration

`.github/workflows/ades-quality.yml` runs on relevant pushes and pull requests to `main`: Node 24, `npm ci`, Chromium installation, `npm test`, rendered Roda Pagi site QA, and commercial checks. Latest verified post-reference-intelligence run: [47305487815](https://github.com/kannaryukkei/ades-muse/actions/runs/47305487815) — **201/201 tests**, Visual Contract v2.6 **429/429** in the test suite, Roda Pagi site QA **PASS**, and commercial QA **13/13**. Recheck the latest run before relying on this status; CI is evidence, not a promise that every future run will pass.

Local verification 2026-12-05 on this rebased branch (main @ `962ce9bb`, after PR #30): `npm test` **214/214 pass**, `qa:v26` **429/429 PASS**, `qa:v27:fixture` **429/429 PASS**. (Bare `qa:v27` takes a contract path and prints usage with no checks; the fixture run is the measured v2.7 count.) The 199/199 figure from the original PR #22 title was the owner's 2026-12-03 local run on the pre-#26 base and is superseded; the cited 201/201 CI runs above are historical records of those runs and are left unchanged.

## Honest limits

- **No validated taste judge exists.** The contract, the rendered gates, and the fresh-context critique catch defects and generic choices; distinction and emotional impact are still judged by a human looking at the render. The operator's verdict is the only binding judgment. The system's rubric score is capped at the owner verdict + 1.
- **A green v2.6 suite is necessary, not sufficient.** Pangkas Senja passed every v2.2 gate and scored 5/10 — and the v2.3 rematch passed all 369 contract checks and scored the same 5/10. The old gates measured absence of defects, the v2.3 gates presence of features, the v2.4 gates their force; none measures whether the site feels alive. A build that passes all 429 contract checks can still be refused at release.
- **The pattern library is mined from local renders and recorded interaction only.** Its 28 records come from Arunika, Roda Pagi, the two benchmarks, and Senja round 2 (visual, rendered locally) plus the local v2.5 motion demo fixture (motion, measured by recorded interaction — not from a live reference site). The 20 reference-library sites were NOT rendered on this VM (its Chromium cannot reach the web), so none of them contributed a pattern. A pattern is only in the library if its source was actually rendered or measured.
- **One build, one brief.** The evidence base is a handful of owner-reviewed projects and benchmark builds. It has not been tested across multiple models, a broad range of briefs, or at scale.
- **Screen-reader behaviour, real-device rendering, and field performance data are checked where the QA scripts reach them, and otherwise recorded as NOT VERIFIED.** Lab results are lab results.


## Latest validation evidence — 2026-12-04

- ADES Core workflow [47302081540](https://github.com/kannaryukkei/ades-muse/actions/runs/47302081540): **201/201 tests passed**.
- Visual Contract: **245/245 checks passed**.
- Roda Pagi rendered QA: **PASS — 0 critical, 0 major, 0 minor**.
- Commercial QA: **13/13 checks passed**.
- This validation includes the 14-rule BIZ reference-integrity test and the reference-intelligence documentation/prompt wiring.

The 20 external business sites remain first-viewport captures only (37/40 usable pages); no booking, payment, checkout or full accessibility conformance test is claimed.
