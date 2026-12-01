# Baseline: the Kedai Roti Arunika demo, re-scored against the sellable bar

**Build:** `examples/kedai-roti-arunika/index.html` (ADES-Muse v1.0.0 demo, 2026-12-01).
**Evidence:** `examples/kedai-roti-arunika/qa/REPORT.md` + `qa.json` (contract 205/205 under v1.2 — the demo contract was migrated from v1.0's 181/181, no site change; rendered QA PASS 0/0/0 twice, contrast 173/173, axe 0, form live-verified) and the owner's verdict.
**Method:** the same 10-dimension rubric as `docs/what-ten-looks-like.md`, re-scored against the sellable bar (`docs/sellable-bar.md`) instead of against other AI builds. Nothing on the site was changed for this re-score.

## The binding verdict

**Owner verdict: 3/10** (2026-12-01). "Lacking in every aspect, far from 10/10." Under the cap rule, the system may therefore report **at most 4/10** for this build. The number below is the rubric re-score; the capped, reportable score is 4/10.

## Re-score (against the sellable bar)

| Dimension (weight) | Was (vs AI builds) | Now (vs sellable bar) | Why it moved |
|---|---|---|---|
| Visual quality (25%) | 8 | 4 | Distinctive, but a cold poster: no product visual in the first viewport, no real photography, dark field reads as night for a morning bakery. A stranger sees "bold poster", not "bakery I want to eat at". |
| Creative intelligence (15%) | 8 | 6 | The divergence is real (sans-led, dark field, ticker), but it served distinctiveness, not commerce — the direction has no answer to "why would a customer trust this with money?" |
| Fidelity (12%) | 9 | 9 | Unchanged. Contract 205/205 (v1.2 migration of the v1.0 181/181 contract, no site change); every contract line is in the render. The system did what it promised here. |
| Business / commercial (10%) | 9 | 4 | Facts are exact and the hero sells price + opening time — but there is no trust: fictional business, no real photos, the form is a demo, soft copy invented beyond the brief. Nothing on the page earns a stranger's money. |
| Responsive art direction (10%) | 8 | 7 | Mobile is independently composed, 0 overflow. Held back: the mobile hero is type-only (the sunrise is hidden below 560px). |
| Functional quality (8%) | 8 | 7 | Form works live including Monday rejection and correct totals; keyboard walk verified. Held back: no screen-reader walk, demo-only submission. |
| Architecture (7%) | 8 | 8 | Unchanged. |
| Accessibility / perf / security (6%) | 8 | 8 | Unchanged. 173/173 contrast, axe 0, zero external requests. |
| Workflow efficiency (5%) | 9 | 9 | Unchanged. |
| Research (2%) | 5 | 5 | Unchanged. Reference inspector live capture still NOT VERIFIED. |
| **Weighted total** | **8.21** | **6.23** | 4×0.25 + 6×0.15 + 9×0.12 + 4×0.10 + 7×0.10 + 7×0.08 + 8×0.07 + 8×0.06 + 9×0.05 + 5×0.02 = **6.23**. |
| **Reportable score (capped)** | — | **4/10** | Cap rule: owner verdict 3 + 1. |

## The finding

The rubric re-score (6.23) is still far above the owner's verdict (3). That gap is the most important number in this document: **the rubric overweights technical hygiene and underweights commercial feeling.** A site can be distinctive, contract-faithful, accessible and fully functional, and still feel unsellable — because the rubric has no dimension that measures whether a stranger would trust it. The cap rule exists to keep the report honest until the rubric itself is fixed (Fase 3 of the roadmap: contract v1.1 + QA v2 with commercial tests). Until then, the owner verdict is the score, and the rubric is the diagnosis.

Note (2026-12-02): the fixed rubric promised here was never built — the cap rule still stands, and until a fixed rubric exists this document stays a diagnosis, not a score.
