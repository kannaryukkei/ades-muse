# What 10/10 looks like

The three-repository audit of 2026-12-01 scored the best existing ADES implementation at 6.33/10. This document answers the question that follows from that: what would a 10 actually look like, on each of the ten dimensions the audit scored? The weights are the audit's weights, unchanged.

**v2 note (2026-12-01):** the demo scored 8.21 here, against other AI builds — and the owner scored the same build 3/10 against a paying customer. The rubric measures hygiene, not selling. The sellable bar is now defined in `docs/sellable-bar.md`, the demo is re-scored against it in `archive/docs/baseline-score.md` (rubric 6.23, reportable 4/10 under the cap rule: owner verdict + 1). Until the rubric is fixed (contract v1.1 + QA v2 with commercial tests), the owner verdict is the score and the rubric is the diagnosis. Nothing in this file overrules that.

**The honest note, first:** no system can guarantee 10/10 on every brief. A 10/10 *system* is one that makes 10/10 possible and checkable, and whose failures are caught before the owner sees them. A 10 is not "a 6, but cleaner". A 10 is specific, and specificity is the hard part. The demo build in this repo is scored honestly against this rubric — expect 7–8 on visual, not 10.

## 1. Visual quality — 25%

**A 6** is competent and clean: correct hierarchy, a coherent palette, a readable page, nothing broken. That was Core's benchmark score.

**A 10** is indistinguishable from a professionally art-directed site. It is distinctive and memorable: a visitor could describe it to someone else the next day. It has real photography or honest illustration with per-image rights — not clip-art, not stock that could belong to any business in the category. It has a signature element, one thing the page owns. It carries zero fingerprints of the generic cluster: no cream paper + high-contrast serif + terracotta by default, no two-column text-left/illustration-right hero by default, no card grid as the section language. A 10 is not "cleaner" than a 6 — it is *specific*. The test is the shuffled-render test: show the site to a reader who has never seen it and ask what business it is for, and what it feels like. A 6 answers the first question. A 10 answers both.

## 2. Creative intelligence and differentiation — 15%

**A 10** produces directions that are genuinely divergent territories, proven by a shuffled-render test: a reader shown the concepts side by side cannot tell they came from one author. The anti-default review actually changed the plan, and the change is stated in the contract — not "we considered alternatives", but "the generic default would have been X, we changed it to Y, because Z". The direction is derived from the business's own facts (its hours, its prices, its place, its constraint), not from a style applied on top of them. A direction that would work equally well for a different business in the same category is not a direction; it is a template.

## 3. Direction-to-implementation fidelity — 12%

**A 10** means every contract line is machine-checked: tokens, contrast against the background as rendered, type scale, hero framing, the visual idea of every section, spacing and gutter rules, and every interaction — plus layout rules derived from computed geometry, not from reading code. The contract validator passes or the build does not ship. A drift between the approved direction and the render is caught by a script, not by someone happening to notice. The 2026-12-01 benchmark showed the failure mode a 10 must prevent: a contract that passed 49/49 contrast pairs while the site shipped a 0px mobile gutter, because gutters were not a contract item.

## 4. Business understanding and commercial usefulness — 10%

**A 10** means every commercial fact on the page is true and sourced. The primary visitor task *is* the hero — the visitor does not have to scroll, search, or guess to do the one thing they came to do. The site answers the buying questions before the visitor asks them: price, hours, location, how to order, what happens next. Nothing is invented: no tax-included claims, no invented pickup windows, no scarcity claims without a source, no flavour copy presented as fact. The site is useful to the business, not just presentable — it does the commercial job the brief named, and the brief's owner can say how.

## 5. Responsive art direction — 10%

**A 10** means mobile is an independently designed composition, not a stack. The hero is re-composed at 390 — re-ordered, re-cropped, re-weighted — not the desktop hero with its columns removed. Gutters, hierarchy, and imagery are re-decided per width. Zero overflow at 320 through 1440. Touch targets and readability hold at 320, the narrowest width, not just at 390. A 10 at 1440 that falls apart at 390 is not a 10.

## 6. Functional and interaction quality — 8%

**A 10** means every interaction works as represented, including its error and edge states: empty submit, invalid input, closed-day logic, same-day deadlines, multi-item totals — all driven live, not code-read. The page never contradicts itself: the form and the hero agree about whether the shop is open, what time it opens, and what the pickup window is. Keyboard behaviour is verified by a keyboard walk, and screen-reader behaviour is verified, not assumed. A form that blocks an invalid submit silently — focus moved, no message anywhere — is not a 10, whatever its totals compute to.

## 7. Architecture and maintainability — 7%

**A 10** is one small repo, one source of truth per responsibility: the brief is the project state, the contract is the direction, the QA output is the evidence record. Runnable QA runs in CI on every change. A starter ships no preloaded design — a blank scaffold proves it by containing nothing that looks like a decision. The repo is small enough to read in an afternoon and honest enough that its own limits are written down in it.

## 8. Accessibility, performance, and security — 6%

**A 10** means zero contrast failures measured from computed styles against backgrounds as rendered. Axe-core is treated as a floor — it catches roughly half of accessibility issues by volume, so manual checks (keyboard walk, skip link with focus landing on main, reduced-motion behaviour) sit above it, not instead of it. Lab performance budgets are met, *and* field data is scheduled — a Lighthouse score is a lab result, not a verdict. Headers, TLS, and the supply-chain checklist are executed, not described. Security and privacy are checked in the render and the build, not asserted in a document.

## 9. Workflow efficiency and complexity — 5%

**A 10** is a brochure site in one build pass, one critique, and at most two correction rounds. The operator reads three artefacts — the brief, the contract, the render — and nothing else. There is no roster to manage, no jury to convene, no ledger to maintain, no conformance suite to keep in sync. The workflow's cost is visible and small; its value is visible in the render. Efficiency is not doing less work for the sake of it — it is refusing to pay for process that has never been shown to improve the website.

## 10. Research and reference intelligence — 2%

**A 10** means rendered references captured by tooling, each steal / avoid / ban line tied to a captured fact with a URL and a viewport. Nothing is claimed from a URL alone. Observation, interpretation, and design implication are kept in separate layers, so a reader can check whether the implication follows from the observation. A reference that changed no line of the contract is recorded as looked-at-and-rejected. The research is small, rendered, and traceable — not a dossier for its own sake.

---

## Demo self-score (to be filled after QA)

<!-- DEMO SELF-SCORE — DO NOT FILL UNTIL THE DEMO HAS BEEN BUILT AND ITS QA HAS RUN. Scores here must come from the QA output (qa.json, screenshots, critique) and the operator's verdict, not from the build. -->

| Dimension (weight) | Score / 10 | Evidence |
|---|---|---|
| Visual quality (25%) | 8 | Distinctive and memorable — dark pine + amber 07.00 poster hero, price ticker, paper price-board; the only one of the four benchmark builds that does not look like the other three (fresh-context critique). Held back: no product visual in the first viewport, the poster reads colder than a warm bakery, residual dead space in the steps/form sections at 1440. |
| Creative intelligence and differentiation (15%) | 8 | Genuinely divergent on three axes (sans-led display, dark dominant field, typographic hero, third menu presentation); the anti-default review changed the plan and the change is stated in the contract. Held back: a single direction by design (no territories compared) and no shuffled-render test was run. |
| Direction-to-implementation fidelity (12%) | 9 | Contract QA 181/181; every section's visual idea implemented; spacing/gutter machine-checked (20px at 390). Held back: the two residual spacing notes are contract-compliant but not machine-caught, and the date-input format is environment-dependent. |
| Business understanding and commercial usefulness (10%) | 9 | All seven prices, hours, address, seats and the pre-10.00 pickup rule exact; hero sells price + opening time; no invented pickup window or tax claim (unlike the Core benchmark build). Held back: soft flavour copy beyond the brief (sell-out line, "dekat pusat kota") — disclosed in the QA report. |
| Responsive art direction (10%) | 8 | Mobile independently composed (menu re-flows with prices below descriptions, steps become a vertical ruled list, header re-composed); 0 overflow at 320–1440. Held back: mobile hero is type-only (sunrise dome hidden below 560px) and the nav is a scroll row rather than a composed menu. |
| Functional and interaction quality (8%) | 8 | Form fully verified live: multi-item totals correct (Rp156.000), Monday rejected with hero agreement, visible error lists, no silent blocks. Keyboard walk verified live (26 focusable at 390, skip link moves focus to main, no trap). Held back: no screen-reader walk, and the date input's locale rendering is unverified. |
| Architecture and maintainability (7%) | 8 | Small repo, one source of truth per responsibility, runnable QA (`npm.cmd run qa`), CI exists (`.github/workflows/ades-quality.yml`, Node 24) — but it only runs on manual dispatch and is currently red; see the audit note in `archive/docs/baseline-score.md`. Held back: no deployed site, and the reference inspector's live capture is unproven in the sandbox. |
| Accessibility, performance, and security (6%) | 8 | 0 contrast failures (173/173 pairs from computed styles), axe 0 violations, 0 external requests, 0 console errors. Held back: screen reader and real-device rendering NOT VERIFIED; no security-headers story (static single file). |
| Workflow efficiency and complexity (5%) | 9 | One build pass + one critique round + fixes; the operator reads three artefacts (brief, contract, render). Held back: the QA driver itself needed a debugging cycle (four false positives fixed mid-run — disclosed in the QA report). |
| Research and reference intelligence (2%) | 5 | The direction was built from the audit's already-captured references, not a fresh inspector run — and the inspector's live capture is NOT VERIFIED in this environment (sandbox tunnel blocks external sites). This is the system's weakest dimension and the honest reason it is not higher. |
| **Weighted total** | **8.21** | 8×0.25 + 8×0.15 + 9×0.12 + 9×0.10 + 8×0.10 + 8×0.08 + 8×0.07 + 8×0.06 + 9×0.05 + 5×0.02 = **8.21**. A real jump from Core's 6.33 — and honestly not a 10. The gap to 10 is named, not hidden: real photography/art direction, a validated taste judgment (an owner verdict, not a self-score), live reference capture, and screen-reader/real-device proof. The system as demonstrated makes 8/10 repeatable; 10/10 on a given brief still needs the owner looking at the render and saying so. |

Scores are the author's self-scores from the QA evidence (`archive/examples/kedai-roti-arunika/qa/qa.json`, `archive/examples/kedai-roti-arunika/qa/REPORT.md`, screenshots, fresh-context critique). They are not an owner verdict. The only judgment that has ever decided anything in ADES work is the owner's — this one is still owed.

<!-- END DEMO SELF-SCORE -->
