# Controlled benchmark protocol

How to test ADES systems fairly. Use this protocol for the next comparison between ADES-Muse and any other system — or between two versions of ADES-Muse. The 2026-12-01 audit's benchmark followed this protocol in miniature; its limitations are the reasons for the controls below.

## 1. Briefs — four archetypes

Run every system on **all four** archetypes. A system that wins on one archetype has won on one archetype, nothing more.

1. **Premium local service** — the regression brief: Kedai Roti Arunika (fictional artisan bakery & café, Bandung; fixed prices, hours, pickup rules — see `examples/kedai-roti-arunika/`). Reuse it unchanged so results stay comparable with the 2026-12-01 benchmark.
2. **Editorial / content-led brand** — a business whose value is taste and voice, not a transaction.
3. **Product / e-commerce business** — a business that sells things, with a catalogue, pricing, and a purchase path.
4. **Complex business requiring meaningful data / backend functionality** — a business with state, accounts, bookings, or a dynamic service.

For each archetype, write **one brief** and give the identical brief to every system: same business, same audience, same commercial objectives, same content, same functional requirements, same constraints, same asset availability, same time and iteration budget, same evaluation criteria. Facts are fully specified. No invented testimonials, ratings, contacts, or extra services are permitted. The asset regime is stated up front (real photos vs illustration-only) and held constant across systems.

## 2. Execution controls

- **Each system uses its intended workflow.** Do not force one system into another's process, or the reverse. The point is to compare systems as they are designed to run.
- **Different author model per workflow.** The 2026-12-01 benchmark's main confound was that all three builds were made by the same model, so divergence findings were confounded by a shared author distribution. Run each workflow with a different model, or run the same workflow with two different models and report both. Record the exact model used for each run.
- **Real operator approvals.** Brief approval, contract/direction approval, and release approval happen for real, with a real operator, and are logged with dates. Approvals that are skipped or simulated are recorded as skipped, not as passed.
- **Live reference inspection is performed with the system's own tooling where it exists.** Where a system has no tooling, its absence is recorded — not worked around silently by the operator.
- **Time and iteration budget are fixed and recorded** per archetype (wall-clock time, build passes, correction rounds used).

## 3. Capture list — per run

Record all of it, for every system, on every archetype:

- **Intake / workflow experience:** time spent, steps taken, approvals requested and given, where the operator had to intervene, where the system asked for clarification.
- **Design concepts:** rendered, not just described. Screenshots at 1440 and 390 for every concept the system produced.
- **Creative decisions:** the contract or direction as approved, with its version and approval date.
- **Final implementation:** the site as built, with its source and its stack.
- **Rendered results:** viewport + full-page screenshots at 1440 and 390; overflow, console errors, failed and external requests at 320/390/768/1024/1280/1440.
- **Functional interaction evidence:** every interaction driven live, including edge states — empty submit, invalid input, closed-day logic, same-day deadline, multi-item totals. The page's own claims are the oracle.
- **Performance and accessibility results:** contrast measured from computed styles against backgrounds as rendered; axe-core run; keyboard walk (focusable count, focus visibility, skip-link behaviour, traps); Lighthouse lab budgets.
- **Revision behaviour:** correction rounds used, defects found by whom (QA script, critique, operator), defects fixed vs deferred, and whether any fix introduced a new defect.

## 4. Evaluation

- **Evaluators inspect actual rendered results.** Scores are given from the renders, not from process documents, prompt files, or self-reports.
- **Blinded where feasible.** Evaluators do not know which system produced which render while scoring.
- **Shuffled-render test for divergence.** Show the concepts from one system side by side at 1440 and 390. If a reader cannot tell them apart, the divergence step failed — whatever the territory cards or divergence tables claim.
- **Score on the ten audit dimensions with the audit's weights** (visual 25%, creative 15%, fidelity 12%, business 10%, responsive 10%, functional 8%, architecture 7%, a11y/perf/security 6%, efficiency 5%, research 2%). Every score carries its evidence, its confidence, and whether it rests on executed output or static inspection.
- **A single attractive screenshot is not proof of repeatable excellence.** Report, per archetype: first-generation quality, time to a usable result, number of revisions, fidelity to requirements, creative distinctiveness, responsive quality, functional completeness, technical quality, commercial readiness, and maintenance burden.

## 5. What counts as a win

A workflow wins an archetype only if it wins **both** of these, or wins the owner verdict by a margin the evaluators can articulate in visual terms:

1. **The owner verdict** — the operator looks at the render at 1440 and 390 and says yes or no, with one line of reason. The operator's verdict is the only binding judgment, and it is recorded as a pairwise preference.
2. **The first-render evidenced defect count**, measured against the **Rumah Ranu R4 baseline: 9 contrast failures, 1 unreadable caption, 1 focus defect** (first render, before R4B fixes). Count only defects evidenced in a render, with severity. A system that ships fewer first-render defects than the baseline, on the same archetype, has improved on the baseline; a system that ships more has not, whatever its process documents claim.

Report wins per archetype, not just in aggregate. A system that wins the brochure archetype and loses the complex archetype has a shape, not a victory — say which shape, and for whom.
