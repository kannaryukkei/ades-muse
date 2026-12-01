# Decision: schema version — v1.2 canonical, v2 draft, v2.1 the merge target

- **Date:** 2026-12-02
- **Decided by:** Muse, under full control of ADES delegated by the owner 2026-12-02 ~04:52 WIB ("semua keputusan gw serahkan ke lu")
- **Status:** decided and recorded in PROJECT_BRIEF.md §10 and CHANGELOG.md

## Decision

1. **Schema v1.2 (`schemas/visual-contract.schema.json`) is the canonical contract version.** Every new project records `schemaVersion: 1.2`. Both in-repo examples (Kedai Roti, Roda Pagi) are v1.2. The GPT pack, the commercial QA, and the rendered QA all run on v1.2.
2. **Schema v2 (`schemas/visual-contract-v2.schema.json`) is draft / experimental.** Do not use it for new projects. The validator keeps its v2 branch so the ARUS project (which already has a v2 contract) keeps validating — nothing already built on v2 is broken by this decision.
3. **v2.1 is the merge target, not v2 as-is.** v2.1 = v2's new concepts **plus** the v1.2 gates restored. No v2.1 schema ships until one example contract migrates to it and passes contract + commercial + rendered QA green.

## Why v2 as-is cannot be canonical

v2 drops exactly the gates the owner's 10 pairwise verdicts forced into the system:

- `hero.evidence`, `hero.visualSubject`, `hero.maxElements` (v1.1 — hero decides, hero must not be crowded, evidence under the hero builds trust)
- `cta`, `text.maxWordsPerSection`, distinct section `visualIdea` (v1.1 — monotony kills, too much text kills)
- the whole `motion` object (v1.2 — Roda Pagi 7/10, gap was motion; the 1920px strip defect is encoded as three parallax rules)

Adopting v2 as-is would silently repeal binding owner verdicts. It also has no example contract in the repo, no CHANGELOG entry, `package.json` still says 1.2.0, its validator branch has never been executed (the 206/206 ARUS audit was manual, not a Node run), and `qa-commercial.mjs` cannot score a v2 build at all (it reads `cta` / `text` / `motion`, which v2 lacks).

## Why v2 is not deleted

Its new concepts are genuinely good and worth keeping:

- `stance` (what the brand is for / against) — taste judgment in writing
- `loadBearingIdea` — the idea whose removal collapses the site's identity
- `majorDecisions` (3–5, no routine CSS) — forces real choices, not decoration
- `precommitmentPredictions` (2–3 falsifiable pre-render predictions) — makes the direction testable instead of merely assertable

These are the taste-judgment half the system has always lacked. They belong in v2.1, alongside the v1.2 gates — not instead of them.

## What changes for ARUS

Nothing breaks. The ARUS project (`kannaryukkei/ades-experiment-website`) keeps its v2 contract; `scripts/qa-creative-contract.mjs` keeps the v2 branch; `.github/workflows/arus-contract-qa.yml` is untouched. When v2.1 ships, ARUS is the first migration candidate (its contract already has the v2 concepts; it only needs the v1.2 gates added) — decided then, not now.

## Alternatives considered and rejected

- **v2 as canonical now:** rejected — repeals owner verdicts, unproven, unscorable by commercial QA.
- **Delete v2 outright:** rejected — destroys the only record of the stance/load-bearing/prediction concepts and breaks ARUS validation.
- **Freeze v1.2 forever:** rejected — v2's concepts answer a real gap (the system measures defects, not taste); freezing would keep that gap permanent.

## v2.1 scope (work to do, in order)

1. New schema `schemas/visual-contract-v2.1.schema.json`: all v1.2 required fields + v2's `stance`, `loadBearingIdea`, `majorDecisions`, `precommitmentPredictions`.
2. Validator: one `validateV2_1()` branch; v1.2 and v2 branches kept for compatibility.
3. Commercial QA: teach `qa-commercial.mjs` to read v2.1 (CTA lives in `hero.primaryCTA` in v2 — resolve the field mapping explicitly, do not guess).
4. Migrate one example (Roda Pagi) to v2.1 as proof: contract + commercial + rendered QA all green, same site, no visual change.
5. CHANGELOG v2.1.0 entry, GPT pack update, `package.json` version bump — only after step 4 is green.

## Addendum — v2.2 is now canonical (2026-12-02)

Owner decision 2026-12-02 ~06:02 WIB: "bebas pakai CDN apa aja asal ada
fallback" — any CDN allowed, as long as there is a fallback. Implemented
as ADES-Muse v2.2.0 the same day (see
`docs/decisions/2026-12-02-cdn-fallback.md` and
`docs/v2.2/validator-design.md`):

- **v2.2 is canonical for new projects.** New contracts record
  `schemaVersion: 2.2` (28 required fields — the v2.1 list + the
  required `external` object; validator runs 245 checks).
- **v2.1 and v1.2 stay supported/frozen** — their validator branches
  are byte-identical and still pass their frozen contracts (v2.1 Roda
  238/238, v1.2 Roda 173/173). Do not write new v2.1 or v1.2 contracts.
- **v2 stays draft/experimental, not for new projects.**
- The v2.1 scope above is complete and closed: v2.1.0 shipped
  2026-12-02, Roda Pagi migrated to it and passed green, and then to
  v2.2 the same day (same site, no visual change).
