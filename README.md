# ADES-Muse

**ADES-Muse is a small, free, single-agent system for making distinctive, honest, working websites — and for knowing, from a render, whether the website is actually good.**

It is the implementation of the Ideal ADES designed in the three-repository audit of 2026-12-01 (Simplified, Core, and Advanced — `ai-design-exploration-synthesis` Guide 2.8, `ades-simplified`, `ades-advanced`). The audit's verdict was that none of the three repositories was the ideal system. ADES-Muse is the attempt to build the ideal, from first principles, in the smallest possible form.

## Philosophy

**One AI, one brief, one direction, one build** — with a machine-checkable contract between direction and build, and a rendered eye on the result.

- One brief, approved by the operator, is the governing artefact. Nothing is built before it.
- One direction, written as a Visual Contract the operator approves and a script can validate. The contract is the bridge between the idea and the build.
- One builder, one context, one ambitious build. No agent roster, no multi-agent orchestration, no jury.
- A rendered eye on the result: every claim about the finished site must come from a render, not from reading code.
- Free, no API keys, no paid services, no orchestrator. Everything in this repo runs locally with free tools.
- Honest about its limits (see below). A 10/10 system makes 10/10 possible and checkable; it does not guarantee it.

## The 7 mandatory components

Nothing else is mandatory. Everything else is optional, or removed.

| # | Component | What it is | Where it lives |
|---|---|---|---|
| 1 | Brief + intake | One form: business, audience, goals, primary visitor task, scope, factual sources, brand inputs, constraints, asset rights, unverified facts, five-line summary, decision/approval log | `PROJECT_BRIEF.md` |
| 2 | Visual Contract | Versioned contract: v1.2 remains supported; v2 adds source truth, stance, load-bearing idea, major decisions with costs/mitigations, and falsifiable pre-render predictions; v2.1 merges the two (27 required fields, 238 validator checks); v2.2 added the required `external` object (28 required fields, 245 validator checks): any CDN allowed, every external dependency declared with a fallback; **v2.3 is canonical for new projects (30 required fields, 322 validator checks — adds the presence-of-quality fields: benefit-led hero, kickers, three-gear type, honest proof, micro-interaction budget, mid-page jolt)** | `schemas/visual-contract.schema.json` (v1.2), `schemas/visual-contract-v2.schema.json` (v2), `schemas/visual-contract-v2.1.schema.json` (v2.1), `schemas/visual-contract-v2.2.schema.json` (v2.2), `schemas/visual-contract-v2.3.schema.json` (v2.3), written per project as `visual-contract.json` |
| 3 | One builder | A single agent, one context, building from the contract | The operator's AI of choice — not a file in this repo |
| 4 | Reference inspector | Playwright tooling that opens real reference sites in a real browser and captures screenshots + DOM facts, with observation, interpretation, and design implications kept in separate layers | `scripts/reference-inspector.mjs` |
| 5 | Rendered QA | Playwright + axe-core checks of the built site at seven widths (320–1920), contrast from computed styles, layout rules from computed geometry, golden + aria snapshots, and a functional edge-state driver | `scripts/qa-site.mjs`, `scripts/qa-creative-contract.mjs` |
| 6 | One fresh-context critique | One critique pass from a non-author agent, one rotating lens, with screenshot evidence | A process step in `ADES.md`, not a script |
| 7 | Handover packet | Runbook, ownership, access, costs, risks, and an explicit NOT VERIFIED list | A process step in `ADES.md` |

Optional, never mandatory: a divergent-exploration track (three rendered concepts, judged side by side), a complex/backend track (same-task stack spikes, dynamic-service harnesses), a panel/jury for high-stakes work, a curated component vocabulary. The default path never pays for the optional tracks.

## What's new in v2.3

v2.3 adds **presence-of-quality gates**: the contract now declares what a good render must contain (benefit-led H1 with a highlight and a live status, an action colour distinct from the accent, a handoff below the hero, kickers on every section, a three-gear type system, honest proof, a micro-interaction budget counted from the CSS, a jolt in the middle of the page), and the render QA measures each of those in the render. It exists because Pangkas Senja passed every v2.2 gate and scored 5/10 — the old gates measured absence of defects, not presence of quality. Validate a v2.3 contract with `npm run qa:v23 -- <path/to/visual-contract.json>` (322 checks on a valid contract); run the render gates with `npm run qa:site -- --v23` and `npm run qa:commercial -- --v23` (or a contract with `schemaVersion: 2.3`). A green v2.3 suite is necessary, not sufficient — the owner verdict is still binding. v2.3 is canonical for new projects; v2.2, v2.1, and v1.2 stay supported/frozen. `gpt/ADES-MUSE-GPT.md` is not yet updated for v2.3 (follow-up).

## Quickstart — run a project in 5 steps

1. **Clone and install.**
   ```sh
   git clone https://github.com/kannaryukkei/ades-muse.git
   cd ades-muse
   npm ci
   ```
   Requirements: Node 24. No other accounts, keys, or services.
2. **Write the brief.** Copy `PROJECT_BRIEF.md`, fill it in, and get the operator's approval. Do not start without it.
3. **Research and write the contract.** Use `docs/ades-playbook.md` for the reference, design-token, and anti-default method. Inspect at least three live reference sites with `npm run refs`, then write the one-page Visual Contract and get the operator's approval.
4. **Build.** Consult `data/repo-library.json` for a suitable base only when it solves a real need; verify licences before reuse. Build from the contract — one agent, one context, one build. Check the contract first: `npm run qa:contract`.
5. **Render, verify, verdict.** Run `npm run qa:roda-pagi` for the proof build (`npm run qa` runs the same chain) — fix evidenced defects (at most two correction rounds), take the fresh-context critique, and let the operator inspect the render at 1440 and 390 and give the verdict. `ADES.md` remains the canonical gate; the Playbook is its portable companion.

The operator reads three artefacts and nothing else: the brief, the contract, and the render.

## Evidence vocabulary

Used everywhere in this repo — in the brief, the contract, QA output, and handover:

| Label | Meaning |
|---|---|
| **VERIFIED** | Checked in a render, a live browser, or a tool run, with evidence cited |
| **USER-PROVIDED** | Supplied by the operator or the client, taken as given |
| **INFERRED** | The builder's reasoned judgment, labelled as such |
| **NOT VERIFIED** | Not checked, or checked and inconclusive — stated, never hidden |

**Never claim rendered QA passed without a render.** A URL is not render evidence. A passing test suite is not a releasable site. A build that succeeds is not proof the site is good.

## Operator approvals

Three approvals are required on every project: **brief**, **contract**, **release**. These are the only gates that have ever changed an outcome. In addition, spending, credentials, deployment, and public release always require explicit authorization — they are never implied by an earlier approval.

## Repo map

```
README.md                              — this file
ADES.md                                — canonical operator workflow and approval authority (start here)
docs/ades-playbook.md                  — portable execution playbook: design discipline, library, motion, QA, critique, handover
data/repo-library.json                 — curated machine-readable repo/tool library; select by need, verify before reuse
PROJECT_BRIEF.md                       — brief + intake template
LICENSE                                — MIT
package.json                           — scripts: qa, qa:contract, qa:v23, qa:site, qa:commercial, refs, test
CHANGELOG.md                           — version history (v2.3.0: presence-of-quality gates)
schemas/visual-contract.schema.json    — Visual Contract schema v1.2 (frozen)
schemas/visual-contract-v2.3.schema.json — Visual Contract schema v2.3 (presence of quality; 30 required fields)
scripts/qa-creative-contract.mjs       — validates a contract JSON (no extra deps)
scripts/qa-creative-contract-v2.3.mjs  — v2.3 validator: 322 checks on a valid v2.3 contract (`npm run qa:v23`)
scripts/v23-measure.mjs                — 8 pure measurement helpers behind the v2.3 render gates
scripts/qa-site.mjs                    — Playwright QA for a built site (incl. the v2.2 blocked-external run: the page re-loaded with every http(s) request aborted; v2.3 gates with `--v23`)
scripts/qa-commercial.mjs              — rendered commercial QA: hero evidence, hero budget, text cap, CTA, hero visual (+ v2.3 checks 7–12 with `--v23`)
test/                                  — v2.3 validator + render-gate tests (12 + 17) with fixtures
scripts/reference-inspector.mjs        — Playwright reference capture (bounded)
docs/what-ten-looks-like.md            — what 10/10 looks like, per dimension
docs/reference-library.md              — 20 real sites, opened live: steal / avoid / ban per site; + Appendix 2026-12-02: 80-resource designer index (TikTok @ux_dose, names only, NOT VERIFIED live)
.github/workflows/ades-quality.yml     — CI workflow (Node 24, npm ci, npm test, npm run qa:roda-pagi) — currently dormant, see "Continuous integration" below
gpt/ADES-MUSE-GPT.md                   — the whole system in one file, written to be run by an AI in a chat (ChatGPT, Claude, …)
gpt/AB-TEST-GPT.md                     — A/B test: GPT alone vs GPT + ADES-Muse — SKIPPED by owner decision, preserved
gpt/CRITIQUE-GPT.md                    — independent-critic prompt: judge the demo blind, without the pack or the self-score
gpt/eval/                              — blind-scoring kit for the Roda Pagi test (Sunday-patched QA + keyboard/fact checks + sealed-key runner)
docs/sellable-bar.md                   — the sellable bar: 5 checks + the cap rule (owner verdict + 1)
docs/baseline-score.md                 — the demo re-scored against the sellable bar (rubric 6.23, reportable 4/10)
data/verdicts.md                       — owner pairwise verdicts: 11 pairs, 11 recorded + synthesis
examples/kedai-roti-arunika/           — demo project: visual-contract.json, index.html, qa/
examples/roda-pagi/                    — v2.2 proof build (Fase 4.1 + motion pass): fictional bike workshop, closed Sunday, 4 licensed real photos, visual-contract.json, index.html, assets/, vendor/ (local GSAP), qa/ — run with `npm run qa:roda-pagi`
```

## Continuous integration (currently dormant)

`.github/workflows/ades-quality.yml` is the CI workflow: on push/PR to main it runs `npm ci`, `npm test`, installs Chromium, and runs `npm run qa:roda-pagi` (contract + rendered + commercial QA on the Roda Pagi proof build), uploading `examples/roda-pagi/qa/` as evidence.

**It is currently dormant: the account's GitHub Actions billing is unpaid and the free minutes are exhausted, so runs fail on billing, not on code.** The workflow file stays as the record of what CI would run. Nothing in this repo promises a green Actions run.

The canonical gate is local — run `npm test` (90/90) and `npm run qa:roda-pagi` on your own machine. A passing test suite is not a releasable site (see "Evidence vocabulary" above); a green local QA run is.

## Using ADES-Muse on GPT (or any chat AI)

The repo's scripts need Node and a local browser; a chat model does not have them. `gpt/ADES-MUSE-GPT.md` is the same system rewritten as a single prompt file: attach it to a fresh chat together with your brief, and the model runs the 7 steps (look at real sites → one direction + anti-default review → Visual Contract → build → rendered QA → fresh-context critique → handover), adapting the QA step to what it can actually do in chat and stating what it could not verify. `gpt/AB-TEST-GPT.md` is the test for whether that is an upgrade over GPT alone: same brief (a fictional bike workshop), same model, two fresh chats, blind scoring afterwards, and your verdict as the binding judgment. The test is designed so "no, it is not an upgrade" is a possible, visible outcome.

## The demo

`examples/kedai-roti-arunika/` is a fictional artisan bakery in Bandung, built from the same brief the 2026-12-01 audit used for its controlled benchmark — so it is comparable with the three benchmark builds. The demo exists to prove the system works, not to be a template. Its contract was written before the site, and its QA output is generated by running the scripts, not hand-written. The demo is scored honestly against the rubric in `docs/what-ten-looks-like.md`.

## Honest limits

- **No validated taste judge exists.** Nothing in this repo — and nothing found in the external research for the audit — can look at a render and reliably judge whether it looks good. The contract, the rendered gates, and the fresh-context critique catch defects and generic choices; distinction and emotional impact are still judged by a human looking at the render. The operator's verdict is the only binding judgment.
- **A 10/10 system makes 10/10 possible and checkable; it does not guarantee it.** The system can enforce contrast, gutters, overflow, functional edge states, and a ban list. It cannot force a builder to have a good idea. Its failures are designed to be caught before the owner sees them — that is the guarantee, and it is the only one.
- **One build, one brief.** The evidence for this system is a handful of verified projects and one controlled benchmark. It has not been tested across models, across brief types, or at scale. no reusable benchmark protocol exists yet — write one before the next comparison, so it is fair.
- **Screen-reader behaviour, real-device rendering, and field performance data are checked where the QA scripts reach them, and otherwise recorded as NOT VERIFIED.** Lab results are lab results.
