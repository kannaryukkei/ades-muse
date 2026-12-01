# Changelog

## Unreleased — schema-version decision (2026-12-01/02)

**Decided 2026-12-02 by Muse under full control of ADES delegated by the owner** (see `docs/decisions/2026-12-02-schema-version.md`):

- **v1.2 stays canonical.** New projects record `schemaVersion: 1.2`. Both in-repo examples, the GPT pack, the commercial QA and the rendered QA run on v1.2.
- **v2 is draft/experimental, not for new projects.** It drops the v1.1/v1.2 gates the owner's 10 verdicts forced in (hero evidence, crowding budget, text cap, CTA, motion budget), has no example contract, no executed validator run (the 206/206 ARUS audit was manual), and `qa-commercial.mjs` cannot score a v2 build. `PROJECT_BRIEF.md` §10 previously mandated v2 — corrected to 1.2.
- **v2.1 is the merge target:** v2's concepts (`stance`, `loadBearingIdea`, `majorDecisions`, `precommitmentPredictions`) plus the v1.2 gates restored. No v2.1 ships until one example migrates to it and passes contract + commercial + rendered QA green.
- **ARUS is unaffected:** its v2 contract keeps validating (validator v2 branch and `arus-contract-qa.yml` untouched); ARUS is the first v2.1 migration candidate.

## v1.2.0 — 2026-12-01

**Why:** the owner's 7/10 verdict on Roda Pagi named motion as the deciding gap — a static site does not feel alive — and the motion pass then shipped a real defect the QA numbers never saw: the hero photo, scaled 1.18 for parallax, overflowed its figure past the gradient scrim and showed a bright strip behind the hero text (found by the owner at 1920px, confirmed in the 1440px screenshot the motion pass never looked at). v1.1 measured everything except motion. v1.2 makes motion a declared, enforced budget.

**Contract schema v1.2** (`schemas/visual-contract.schema.json`, `scripts/qa-creative-contract.mjs`): new required top-level `motion` object —
- `library` (gsap | css-only | vanilla-js | none): the motion library. `none` must declare no motion at all (no files, no load-in, no reveals, no parallax) — otherwise the declaration is a lie by omission.
- `files`: motion library files as paths relative to the example directory. Each must exist on disk and must be local — a URL is a CDN dependency and fails (zero external requests).
- `heroLoadInMs` (integer 0–1200): the hero load-in duration. Capped at 1200 because `qa-site.mjs` settles 1200ms before measuring; a longer load-in is measured mid-fade and fails contrast (this is what the first motion QA run caught — axe flagged the CTA at ~0.5 opacity).
- `revealCount`: number of scroll-reveal elements (class `reveal`). Checked against the render by `qa-commercial.mjs` (new check 6).
- `parallaxPct` (integer 0–10), `parallaxCentred` (must be true when `parallaxPct > 0` — a one-way drift leaves a bare band at one edge at full scroll), `parallaxOversizePct` (must be >= `parallaxPct` — the oversize margin on each side must cover the drift). The strip defect, encoded as three rules.
- `reducedMotion` (must be true): the validator also checks the built `index.html` contains a `prefers-reduced-motion` guard — a declaration without the guard fails.

**Rendered commercial QA** (`scripts/qa-commercial.mjs`): new check 6 — the rendered `.reveal` count must equal `motion.revealCount`. Roda Pagi passes 12/12, the demo 11/11.

**Rendered QA** (`scripts/qa-site.mjs`): the width sweep now covers 1920px (seven widths, 320–1920) — the owner's monitor is 1920 wide, and the strip defect was widest there. The 1200ms settle wait before contrast/layout/axe measurements (added during the motion pass) is unchanged.

**Migrations:** both in-repo contracts are now v1.2 — Roda Pagi (173/173; motion: GSAP local, load-in 900ms, 21 reveals, parallax 6% centred with 18% oversize, reduced-motion guard) and the Kedai Roti demo (205/205; motion: CSS-only — the price ticker, which already respected `prefers-reduced-motion` — no site change). Negative tests prove the gates actually gate: a CDN file URL, a 1500ms load-in, a one-way parallax drift, an undersized oversize margin, `reducedMotion: false`, `library: "none"` with reveals declared, a missing file, and a missing reduced-motion guard each fail the contract on exactly the right check; a reveal-count mismatch fails the commercial QA.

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
