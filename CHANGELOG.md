# Changelog

## v1.1.0 — 2026-12-01

**Why:** the owner's 10 pairwise verdicts (2026-12-01, `data/verdicts.md`) proved the system measured the wrong thing hardest — form correctness hardest, the hero softest — while the owner measures the opposite. The hero is the first impression and determines 50% of it; a contradictory form is tolerable, a weak hero is not. Every change below traces to a verdict.

**Contract schema v1.1** (`schemas/visual-contract.schema.json`, `scripts/qa-creative-contract.mjs`):
- `hero.evidence` (required, 10–140 chars): short evidence text directly below the hero. Verdict 8: evidence text under the hero builds trust.
- `hero.visualSubject` (required): what the hero visual depicts, in plain words. Forces the "is the visual the product?" question into writing.
- `hero.maxElements` (required, integer 1–10): crowding budget for the hero. Verdicts 1–2: the hero must not be crowded.
- `cta` (required): primary CTA text + placement — the primary action must sit in the hero or directly under it. Verdict 9.
- `text.maxWordsPerSection` (required, 20–300): text discipline. Verdict 9: too much text makes visitors scroll mindlessly past crowded content.
- Sections' `visualIdea` values must all be distinct — two sections sharing one idea is monotony. Verdict 10: monotony kills; even a good hero cannot save a monotonous site.
- `imagery[].kind` (required: photo | illustration | svg): the kind of every image must be declared. An all-SVG build passes with the gap stated in the open.

**Rendered commercial QA** (`scripts/qa-commercial.mjs`, `npm run qa:commercial`): the v1.1 gates checked against the live render — hero evidence present, hero element count within budget at 1440px and 390px, per-section word counts within cap, primary CTA in the hero, hero contains a visual. Results in `qa/commercial.json`. The demo passes 10/10 on the live render.

**Workflow** (`ADES.md`): commercial gates run first, form gates second. Release now requires a scored owner verdict of 7 or higher, recorded in the handover packet, and the rubric score is capped at the owner verdict + 1 (the cap rule, `docs/sellable-bar.md`).

**Demo:** the demo contract is now v1.1 (194/194 contract checks pass). No change to the demo site itself — the hero already carried the evidence line ("Buka Selasa–Minggu, 07.00–18.00, Senin tutup, 24 kursi dine-in"), which the v1.1 contract now names and the commercial QA now verifies. The demo's honest standing is unchanged: rubric 6.23 against the sellable bar, reportable 4/10 under the cap rule (owner verdict 3/10). See `docs/baseline-score.md`.

**Skipped, recorded honestly:** the real-business proof step and the Roda Pagi GPT A/B test were both skipped by owner decision (2026-12-01). The A/B test file and eval kit remain in the repo, unused unless resumed.

## v1.0.0 — 2026-12-01

Initial release: the Ideal ADES as 7 mandatory components — brief+intake, machine-checkable Visual Contract (schema v1), one builder, reference inspector, rendered QA, one fresh-context critique, handover packet. Proved on the Kedai Roti Arunika demo: contract 181/181, rendered QA PASS 0/0/0 twice, honest self-score 8.21/10 (against other AI builds — re-scored 6.23 against the sellable bar, reportable 4/10).
