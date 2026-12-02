# ADES-Muse v1 — build spec

Source: the three-repo audit (2026-12-01), Deliverable E (Ideal ADES). This repo implements that ideal, nothing more.
Repo: https://github.com/kannaryukkei/ades-muse — EMPTY at start (409, no main branch). Build locally first in ~/workspace/ades-muse/, verify, then push file-by-file via the GitHub connector (create_or_update_file; each file needs its own approval). The connector CANNOT write `.github/workflows/` files — write the workflow file locally, do NOT try to push it via the connector; hand it to Aman with a one-command local push.

## Philosophy (goes in README + ADES.md)
- One AI, one brief, one direction, one build — with a machine-checkable contract between direction and build, and a rendered eye on the result.
- 7 mandatory components only: (1) brief+intake, (2) Visual Contract, (3) one builder (single agent, one context), (4) reference inspector, (5) rendered QA, (6) one fresh-context critique, (7) handover packet.
- Free, no API keys, no paid services, no orchestrator, no jury, no north-star pack, no conformance theatre.
- Evidence vocabulary everywhere: VERIFIED / USER-PROVIDED / INFERRED / NOT VERIFIED. Never claim rendered QA passed without a render.
- Operator approvals: brief, contract, release. Spending/credentials/deployment/public release always need explicit authorization.

## File tree (keep it small — ~12 files total)
```
README.md                    — what it is, philosophy, quickstart, the 7 components, how to run a project
ADES.md                      — the operator-facing workflow (front door, ~10 KB, Simplified's clarity)
PROJECT_BRIEF.md             — brief + intake template (merged: Simplified's tightness + Core's completeness; asset-rights table; unverified-facts field; five-line summary)
LICENSE                      — MIT
package.json                 — name ades-muse, version 2.3.0, scripts: qa, qa:contract, qa:v23, qa:site, qa:commercial, refs, test; devDeps: playwright, axe-core (both free, local)
schemas/visual-contract.schema.json — contract schema v1 (see below)
schemas/visual-contract-v2.3.schema.json — contract schema v2.3 (see "ADES-Muse v2.3" below); schemas/visual-contract-v1.2.schema.json is the frozen v1.2 schema
scripts/qa-creative-contract.mjs    — validate a contract JSON against the schema (hand-rolled validator, NO extra deps); check every text token's contrast against its rendered background (darkest gradient stop / panel+opacity over photo); check type scale, min sizes, ≤2 families; exit non-zero on any failure
scripts/qa-creative-contract-v2.3.mjs — validateV2_3: the v2.3 validator — runs the v2.2 checks plus 70 v2.3 delta checks (322 total on a valid v2.3 contract); dispatch: schemaVersion 2.3 runs validateV2_2 + validateV2_3, 2.2 runs the same pair (so a v2.2 contract FAILS the v2.3 validator); 1.2/2/2.1 keep frozen branches only
scripts/v23-measure.mjs      — 8 pure measurement helpers behind the v2.3 render gates (CSS :hover/transition counts, spring easing, persistent motion, stateful widget, kicker presence/style, layout-pattern signatures, empty-field ratio, component kinds)
test/validate-v23.test.mjs   — 12 validator tests for v2.3
test/measure-v23.test.mjs    — 17 measure/QA tests for v2.3
test/fixtures/valid-v2.3-contract.json, test/fixtures/index.html, test/fixtures/assets/, test/fixtures/v23-site/ — v2.3 fixtures
scripts/qa-site.mjs          — Playwright QA for a built site: widths 320/390/768/1024/1280/1440; inner vs scroll width (overflow); console errors; failed + external requests; images loaded (naturalWidth>0); contrast from COMPUTED styles as rendered (all visible text); layout rules: min side gutter ≥16px at ≤390, no text overlap, touch targets ≥44px, line-length caps, heading scale ratio; axe-core run (report as floor, never as verdict); golden + aria snapshots at 390/1440; functional edge-state driver (form: empty submit, invalid input, closed-day, deadline, multi-item totals — page's own claims are the oracle); writes qa.json + screenshots; exit non-zero on any MAJOR/CRITICAL
scripts/reference-inspector.mjs — Playwright, bounded (max 5 URLs, 3 pages, 8 interactions, SSRF/DNS guards), captures 1440×1000 + 390×844 screenshots + DOM facts; output JSON with three separated layers per reference: observable evidence / interpretation / design implications (steal / avoid / ban) + rights; rule-based only, no semantic-AI interpretation claimed
docs/what-ten-looks-like.md  — answers "what does 10/10 look like" per dimension (see below) + honest self-score of the demo build
docs/benchmark-protocol.md   — the controlled benchmark protocol (4 archetypes, cross-model, blinded, shuffled-render test, owner verdict + first-render defect count vs Rumah Ranu R4 baseline)
.github/workflows/ades-quality.yml — CI (Node 24, npm ci, qa:contract, qa:site on demo). LOCAL FILE ONLY — do not push via connector.
examples/kedai-roti-arunika/visual-contract.json — the demo contract (written BEFORE the site)
examples/kedai-roti-arunika/index.html          — the demo site (built FROM the contract)
examples/kedai-roti-arunika/qa/  — QA output for the demo (qa.json, screenshots, REPORT.md) — generated by running the scripts, not hand-written
```

## Visual Contract schema v1 (fields — all required unless marked optional)
thesis (1 sentence) · feeling (1 line) · visitorJob, primaryAction, mustNotDo, hardestConstraint · palette: tokens[{name, hex, role}] + contrast[{text, background, backgroundAsRendered, ratio, size, pass}] (backgroundAsRendered REQUIRED: darkest gradient stop / panel+opacity over photo) · type: families[max 2], scale{basePx, ratio, clamp values}, bodyMinPx ≥15, labelMinPx ≥11 · hero: framing (one of full-bleed-photo / immersive-image / editorial-asymmetric / text-led / interaction-led), desktopComposition, mobileComposition (independent, not a stack) · sections[]: {name, visualIdea (REQUIRED — a section with no idea defaults to the card grid and is flagged), purpose} · spacing: minSideGutterPx (≥16 at ≤390), maxLineLengthChars · imagery[]: {source, rights, crop, localFile, loadEvidence} · interactions[]: {name, purpose, expectedBehaviour, reducedMotion} · banList[] · antiDefault: {genericDefault, whatChanged} · aestheticRisk (1, justified) · signatureElement (1) · operatorApproval {by, date, version}.

## What 10/10 looks like (per dimension — docs/what-ten-looks-like.md must state this honestly)
- Visual quality 10: indistinguishable from a professionally art-directed site — distinctive, memorable, real photography or honest illustration with per-image rights, a signature element, zero generic-cluster fingerprints. A 6 is competent and clean (the Core benchmark score). A 10 is not "cleaner" — it is *specific*.
- Creative intelligence 10: directions that are genuinely divergent territories, proven by a shuffled-render test (a reader cannot tell they came from one author); the anti-default review actually changed the plan, and the change is stated.
- Fidelity 10: every contract line machine-checked — tokens, contrast as rendered, type scale, hero framing, per-section idea, spacing/gutter, interactions — plus layout rules from computed geometry.
- Business 10: every commercial fact true and sourced; the primary visitor task is the hero; the site answers the buying questions before the visitor asks; nothing invented (no tax claims, no invented windows, no scarcity claims without a source).
- Responsive 10: mobile is an independently designed composition, not a stack; gutters, hierarchy and imagery re-composed per width; zero overflow; touch targets and readability hold at 320.
- Functional 10: every interaction works as represented including error and edge states; the page never contradicts itself (form and hero agree about open/closed); keyboard + screen-reader behaviour verified, not assumed.
- Architecture 10: one small repo, one source of truth per responsibility, runnable QA in CI, a starter that ships no preloaded design.
- Accessibility/performance/security 10: 0 contrast failures from computed styles; axe as a floor with manual checks above it; lab budgets met AND field data scheduled; headers/TLS/supply-chain checklist executed, not described.
- Efficiency 10: a brochure site in one build pass + one critique + ≤2 correction rounds; the operator reads three artefacts (brief, contract, render) and nothing else.
- Research 10: rendered references captured by tooling, each steal/avoid/ban line tied to a captured fact; nothing claimed from a URL alone.
- Honest note that MUST appear in the doc: no system can guarantee 10/10 on every brief. A 10/10 *system* is one that makes 10/10 possible and checkable, and whose failures are caught before the owner sees them. Our demo must be scored honestly against this rubric — expect 7–8 on visual, not 10.

## Demo build — Kedai Roti Arunika (same brief as the audit benchmark, so it is comparable)
Same facts as the benchmark: fictional bakery, Jl. Braga No. 27, Tue–Sun 07.00–18.00, closed Monday, 24 seats, no delivery, pickup only, pre-order same-day before 10.00; prices Sourdough 45.000, Croissant 22.000, Cinnamon 25.000, Roti cokelat 18.000, Kopi tubruk 15.000, Kopi susu 20.000, Paket Sarapan 55.000; Bahasa Indonesia; single self-contained HTML, system fonts only, zero external requests; persistent "ADES BENCHMARK — DEMO, BUKAN SITUS NYATA" strip; no invented testimonials/ratings/WhatsApp/photos/extra services.
ANTI-DEFAULT DIRECTION (mandatory — this is the whole point of the demo): the audit's three benchmark builds all landed on cream + brown + rust + Georgia serif + two-column hero + price ledger. The demo MUST NOT be that. Break the cluster on at least three axes: (1) type: NO Georgia/serif display — sans-led display (system-ui, heavy weight, uppercase, tight tracking); (2) palette: NO cream-paper background as the dominant field — pick a genuinely different dominant field (e.g. deep espresso/ink hero + warm paper, or deep green + cream with a vivid accent) with contrast pre-computed; (3) hero: NOT a two-column text-left/illustration-right split — pick a different framing (e.g. full-bleed dark hero with a giant price/time motif, or editorial-asymmetric with the menu as the hero). One signature element, one justified aesthetic risk, both named in the contract. Menu presentation must not be a card grid and should not repeat the dotted-leader ledger either — find a third presentation (e.g. a chalkboard/price-board with a different structure, or a two-column editorial price list with a different rhythm). Form: multi-item (quantities per item), day-aware (Monday rejected, with the hero and form agreeing), visible error messages listing missing fields, live total. Mobile: independently composed (hero re-ordered, not stacked).
Process: contract JSON FIRST, then index.html FROM the contract, then QA (scripts), fix, re-verify until two consecutive clean sweeps (QA run + critique with no new MAJOR/CRITICAL). Do not claim live-render verification unless rendered.

## Conventions
- All docs in English (repo is public-facing; the audit was English). Demo site copy in Bahasa Indonesia (brief requirement).
- No invented facts anywhere. No paid services. No external fonts/images/scripts in the demo site.
- Every script must actually run: `npm ci && npm run qa` must pass on the demo. If a script cannot run in this environment, say so in its README section and do not fake a pass.

## ADES-Muse v2.3 — presence of quality (2026-12-02, local-only, not pushed/released)

**Why:** Pangkas Senja passed every v2.2 gate (contract 260/260, commercial 13/13, form 5/5, contrast 92/92) and the owner scored it 5/10 against Arunika Barbershop's 8/10 — "AI slop", no aspect won (verdict #11, `data/verdicts.md`). The v2.2 gates measure absence of defects; the owner measures presence of quality. v2.3 encodes the 7 lessons from the Arunika teardown (`qa/TEARDOWN.md` §6 of the barbershop test) as machine-checkable contract fields and render gates. A green v2.3 suite is necessary, not sufficient — the owner verdict is still binding and the rubric is still capped at verdict + 1.

**Contract schema v2.3** (`schemas/visual-contract-v2.3.schema.json`, `schemaVersion` const `2.3`, 30 required fields) — new fields, exact names:
- `hero.h1Lines` (string[], ≥2 benefit lines), `hero.highlightedLine` (0-based index), `hero.highlightColor` (palette token hex), `hero.liveStatus` (string ≥3), `hero.actionColor` (palette token whose role contains "action", must differ from `highlightColor`), `hero.handoff` (`{kind: marquee | ticker}`).
- `sections[]`: `layoutPattern` (enum: price-board | card-grid | option-widget | steps | gallery | timetable | form | testimonials | faq | cta-band | marquee | reference-grid | editorial-split | single-column | process | hero), `kicker` (≥3 chars), `sub` (≥3 chars), `maxEmptyFieldRatio` (0–0.6), `minComponents` (integer ≥3).
- `type.displayWeight` (integer ≥800), `type.label` (`{uppercase: exactly true, letterSpacingEm: ≥0.12}`).
- `proof`: `namedPeople` (`[{name, specialty}]`), `galleryMin` (≥4), `faqMin` (≥4), `processSection` (matching a `sections[].name`).
- `motion.springEasing` (`[{name, cubicBezier}]`, 2nd control value > 1), `motion.persistentMotion` (`{kind: marquee | ticker}`), `motion.statefulWidget` (`{kind: option-grid | accordion | tabs}`), `motion.minHoverRules` (≥10), `motion.minTransitionRules` (≥10).
- `rhythm.jolt` (`{kind: marquee | dark-slab | gallery, section: matching a sections[].name in the middle third}`).

**Validator** (`scripts/qa-creative-contract-v2.3.mjs`, `npm run qa:v23 -- <path/to/visual-contract.json>`): dispatch 2.3 → validateV2_2 + validateV2_3; 2.2 → validateV2_2 + validateV2_3 (a v2.2 contract FAILS the v2.3 validator); 1.2/2/2.1 keep frozen branches only. Valid v2.3 contract: **322/322 PASS** (252 base + 70 delta).

**Render gates** — activated by contract `schemaVersion` 2.3 OR the `--v23` flag on `qa-site.mjs` / `qa-commercial.mjs`; otherwise NOT_APPLICABLE (listed, not counted, exit code unchanged):
- `qa-site.mjs` owns: CSS `:hover` / `transition` counts, spring easing, persistent motion, stateful widget, kicker presence per section (missing kicker = MAJOR FAIL), layout-pattern adjacency (measured structural signatures), empty-field ratio, component kinds per section, H1 computed weight, kicker label style.
- `qa-commercial.mjs` owns checks v2.3 (7)–(12): H1 benefit lines in render, highlighted-line colour, live status + animated indicator, primary CTA background == `actionColor` (≠ `highlightColor`), handoff below hero, proof in render (names present, captioned gallery ≥ `galleryMin`, FAQ ≥ `faqMin`, process section present). Caveat: name-presence is a weak check — it proves names are present, not that they are presented as people with specialties; the critique judges the presentation.

**Defaults rule (coordinator decision):** when the v2.3 gates are active and a v2.3 threshold field is missing from the contract, `qa-site.mjs` records BOTH a declaration MAJOR ("contract does not declare …") AND runs the measured check against the v2.3 default — `minHoverRules` 10, `minTransitionRules` 10, `displayWeight` 800, `labelLetterSpacingEm` 0.12em, `maxEmptyFieldRatio` 0.5, `minComponents` 3. A silent contract must not hide a thin render. `qa-commercial.mjs` cannot measure without the declared field, so its v2.3 checks fail on the missing declaration only.

**Tests:** `npm test` 29/29 green (12 validator + 17 measure/QA). `scripts/v23-measure.mjs` holds the 8 pure helpers the render gates measure with.

**Verification (2026-12-02, on /tmp copies, fixtures untouched):**
- Pangkas Senja under v2.3 — validator 260/309, CONTRACT v2.3 FAIL (the v2.2 portion passes 260/260 in full; exactly the 49 delta checks fail: hero 5, sections 35 = 7 sections × 5, type 2, proof 1, motion 5, rhythm 1). `qa-site --v23`: QA FAIL 0 CRITICAL / 35 MAJOR / 2 MINOR — 14 MAJOR are the pre-existing Google Fonts sandbox-tunnel failures (sandbox Chromium cannot reach Google Fonts; curl gets HTTP 200; NOT a real defect), 21 MAJOR are v2.3 (6 declaration + measured: 3 `:hover` < 10, 1 transition < 10, no spring easing, no persistent motion, no stateful widget, H1 weight 700 < 800, 6 sections with no kicker, 2 component-density, 1 rhythm pair). No empty-field-ratio failures (all ≤ 0.5). `qa-commercial --v23`: 13/19, COMMERCIAL FAIL — all 6 v2.3 checks fail on missing declarations, all 13 old checks pass.
- Roda Pagi under v2.3 (regression) — validator 173/173 CONTRACT PASS on its FROZEN v1.2 branch (the v2.3 delta is not applied to a 1.2 contract by design; Roda's contract is certified v1.2, not v2.3). `qa-site --v23`: QA FAIL 0 CRITICAL / 18 MAJOR / 0 MINOR, all 18 v2.3 (same 6 declaration + measured: 7 `:hover` < 10, 4 transition < 10, no spring easing, no persistent motion, no stateful widget, 6 kicker-label-spec failures — Roda HAS kickers on all 6 sections, but they are uppercase at 1.12px/14px = 0.08em, below the 0.12em floor which needs ≥1.68px — and 1 rhythm pair). Roda PASSES where Senja fails: H1 weight 900 ≥ 800, kickers present, all sections ≥3 component kinds, all empty-field ratios ≤ 0.5 (max 0.17). `qa-commercial --v23`: 12/18, COMMERCIAL FAIL — all 6 v2.3 checks fail on missing declarations, all 12 old checks pass. Honest read: Roda (owner 7/10) passes more than Senja (owner 5/10), exactly as predicted, but v2.3 still fails it — it was built under v1.2 with no motion budget and under-tracked labels.

**Not done in v2.3:** `gpt/ADES-MUSE-GPT.md` is NOT yet updated — that is a separate follow-up. v2.3 is local-only, not pushed/released.
