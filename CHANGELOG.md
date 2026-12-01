# Changelog

## Unreleased — schema-version decision (2026-12-01/02)

**Decided 2026-12-02 by Muse under full control of ADES delegated by the owner** (see `docs/decisions/2026-12-02-schema-version.md`):

- **v1.2 stays canonical — SUPERSEDED 2026-12-02 by v2.2** (see the v2.2.0 entry below and `docs/decisions/2026-12-02-cdn-fallback.md`): v2.2 is now canonical for new projects. v1.2 and v2.1 stay supported/frozen. The rest of this section is the decision record as written at the time.
- **v2 is draft/experimental, not for new projects.** It drops the v1.1/v1.2 gates the owner's 10 verdicts forced in (hero evidence, crowding budget, text cap, CTA, motion budget), has no example contract, no executed validator run (the 206/206 ARUS audit was manual), and `qa-commercial.mjs` cannot score a v2 build. `PROJECT_BRIEF.md` §10 previously mandated v2 — corrected to 1.2.
- **v2.1 is the merge target:** v2's concepts (`stance`, `loadBearingIdea`, `majorDecisions`, `precommitmentPredictions`) plus the v1.2 gates restored. No v2.1 ships until one example migrates to it and passes contract + commercial + rendered QA green.
- **ARUS is unaffected:** its v2 contract keeps validating (validator v2 branch and `arus-contract-qa.yml` untouched); ARUS is the first v2.1 migration candidate.

## v2.2.0 — 2026-12-02

**Why:** the owner decided 2026-12-02 that any CDN may be used as long as it has a fallback ("bebas pakai CDN apa aja asal ada fallback"). This supersedes the local-only / zero-external-requests rule: the gate moves from "where it comes from" to "what happens when it fails". A build whose CDN dies must still render.

**Contract schema v2.2** (`schemas/visual-contract-v2.2.schema.json`, `scripts/qa-creative-contract.mjs`): new required top-level `external` object — every external dependency (js, font, css, image, other) declared with its URL, kind, purpose, and fallback. Fallback kinds: `local-file` (js/css/image — the file must exist on disk and the page must load it), `system-font` (font — the detail names a generic family and the page CSS falls back to it), `degrades-gracefully` (other — the detail explains what the visitor still gets; the blocked-external render is the proof). `motion.files` entries and `hero.visualAssetPath` may now be CDN URLs when declared in `external.dependencies` (kind `js` / `image`); any other imagery path stays local. `validateV2_2()` runs 245 checks on the migrated Roda Pagi contract (v2.1: 238); the v1.2, v2 and v2.1 branches are byte-identical. Undeclared externals, phantom declarations, and declarations without a working fallback all fail.

**Rendered QA** (`scripts/qa-site.mjs`, same release): external references are recorded, no longer a finding; a NEW blocked-external run (all http(s) requests aborted) must still render hero + form usable at 1440px and 390px, with no page errors and no overflow. Two amendments found during verification (both recorded in `docs/decisions/2026-12-02-cdn-fallback.md`): the harness's own `route.abort()` calls surface as `Failed to load resource` console errors, so the blocked run ignores that message — otherwise no CDN page could ever pass, however good its fallback; and `staticChecks()` now runs on every run so `report.static.externalReferences` lands in `qa.json` (it previously only ran on the no-browser paths).

**Migration:** Roda Pagi is now v2.2 — contract 245/245, rendered QA PASS 0/0/0 (blocked-external run clean at 1440px and 390px: hero visible, form visible, no errors, no overflow), commercial 13/13 (stamp `2.2`, verified live). Same site, no visual change; `index.html` byte-identical. The commercial QA stamp reads `contract.schemaVersion`, so a v2.2 contract stamps 2.2 with no code change. **v2.2 is now canonical for new projects** (v2.1 and v1.2 stay supported/frozen). Negative controls prove the gates gate: an undeclared CDN motion file, a declared CDN js dependency whose fallback file does not exist, a font dependency with no generic fallback in the page CSS, an undeclared external URL in the page, and a phantom declaration each fail on exactly 1 check; a v2.1 contract flipped to 2.2 fails on exactly 4 (the missing `external` object).

**Tests:** `npm test` 61/61 (was 53). The v2.1 branch is now pinned against a frozen copy of the pre-migration v2.1 contract (`tests/fixtures/roda-pagi-v21.json`, 238/238), exactly as the v2.1 migration did for v1.2; the v2.2 branch is pinned against the live v2.2 contract (245/245) plus the synthetic `tests/fixtures/v22-cdn/` fixture (187/187, CDN GSAP + webfont with declared fallbacks) and the six negative controls above.

## v2.1.0 — 2026-12-02

**Why:** v2 (PR #8) dropped the gates the owner's verdicts forced — hero evidence, crowding budget, text cap, CTA, motion budget — while `PROJECT_BRIEF.md` §10 mandated it, and `qa-commercial.mjs` could not score a v2 build at all. v2.1 merges the two lines instead of picking one: every v2 concept (stance, loadBearingIdea, majorDecisions, precommitmentPredictions) plus every v1.2 gate restored verbatim. Recorded in `docs/decisions/2026-12-02-schema-version.md`: v1.2 stays canonical, v2 is draft/experimental and not for new projects, v2.1 is the merge target. ARUS (the v2 track) is unaffected — its v2 contract keeps validating, and it is the first v2.1 migration candidate.

**Contract schema v2.1** (`schemas/visual-contract-v2.1.schema.json`, `scripts/qa-creative-contract.mjs`): 27 required fields. CTA's canonical location is `hero.primaryCTA` (label + destination + expectedResult + `placement` from v1.2); the top-level `cta` is removed, not mirrored — the validator fails contracts still carrying it, with a migration hint. `palette.contrastNote` (optional, non-empty if present). `validateV2_1()` is a third dispatch branch (238 checks); the v1.2 and v2 branches are byte-identical. Binary images are checked on disk when the run can see them, via `--assets-manifest` when it cannot, and reported NOT VERIFIED — never a silent pass — when it can see neither. Predictions are verified by shape plus a mandatory VERIFIED / NOT VERIFIED status label only; the validator does not judge whether a claim is true.

**Rendered commercial QA** (`scripts/qa-commercial.mjs`): check 4 reads `hero.primaryCTA.label`, falling back to `cta.primary` for v1.2 contracts (the source is recorded in the output as `ctaSource`, so one script scores both versions). The output stamp is `contract.schemaVersion`, not a hardcoded `'1.2'`. NEW check 7: the hero renders the declared `hero.visualAssetPath` (basename match; only runs when the contract declares one — v1.2 contracts do not, so their 12/12 is unchanged).

**Migration:** Roda Pagi is now v2.1 — contract 238/238, commercial 13/13 (stamp `2.1`, `ctaSource: hero.primaryCTA.label`), rendered QA PASS 0/0/0 (7 widths 320–1920, images 4/4 loaded, contrast 118/118, axe 0, form live: Sunday rejected, open-day confirmed with the correct price). Same site, no visual change; `index.html` byte-identical. Negative controls prove the gates gate: a wrong CTA label fails exactly check 4, a wrong hero asset fails exactly check 7, a re-added top-level `cta` + `maxElements` 12 fails exactly 3 contract checks, a v1.2 contract flipped to 2.1 fails exactly 31. The migration's honest limits are recorded in the contract itself: stance INFERRED (fictional business), perception/comprehension predictions NOT VERIFIED (stranger tests have not run).

**Tests:** `npm test` 49/49 (was red on main, then 46/46 after the test rewrite). The v1.2 branch is pinned against a frozen copy of the pre-migration Roda Pagi contract (`tests/fixtures/roda-pagi-v12.json`, 173/173); the v2.1 branch is pinned against the live contract (238/238) plus the two negative controls above.

**Still open:** the owner's post-motion re-score of Roda Pagi (estimated 7.5); stranger user tests (owner recruits 3–5 testers); `examples/roda-pagi/qa/REPORT.md` still describes the v1.1 run and needs a v2.1 rewrite; the GPT pack still describes the CTA as a top-level field; `package.json` scripts `qa` / `qa:commercial` still target the deleted Kedai Roti `index.html` (known CI gap).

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
