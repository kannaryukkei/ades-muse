# ADES — the workflow

This is the front door. Read it top to bottom, one step at a time. Each step ends before the next one begins. Nothing in this document is optional except the parts it marks optional.

The portable operating companion is [`docs/ades-playbook.md`](docs/ades-playbook.md): use it for reusable design discipline, the curated tool/repository library, motion patterns, and critique lenses. The machine-readable source is [`data/repo-library.json`](data/repo-library.json). This file remains the canonical workflow and approval authority; the Playbook adds execution detail but never overrides a gate here. Library entries are options selected by need, not a mandate to install every tool.

One AI, one brief, one direction, one build — with a machine-checkable contract between direction and build, and a rendered eye on the result.

## Step 1 — Write the brief

Copy `PROJECT_BRIEF.md` and fill it in, using Playbook §1 as the concise intake aid. The canonical project-state record remains `PROJECT_BRIEF.md`. It asks for the business, the audience, the goals, the primary visitor task, the scope and the exclusions, the factual sources, the brand inputs, the constraints, and the asset rights. Two rules:

- **Every fact has a source.** A fact without a source goes in the unverified-facts field, not in the site.
- **Nothing is invented.** No testimonials, no ratings, no phone numbers, no extra services, no prices, no claims the brief does not contain. Plausible-sounding copy is still invention.

Then write the **five-line summary** — five lines, no more:

1. The visitor's job: what the visitor came to do.
2. The feeling: how the site should make them feel, in one line.
3. The primary action: the one thing the site exists to get them to do.
4. What it must not do: the one thing it must never do.
5. The hardest constraint: the one fact that makes this project difficult.

If those five lines cannot be written, the brief is not ready. Say so, and ask the operator for what is missing. Ask only when a missing fact would change the design or the build — never as a questionnaire for its own sake.

**Approval.** The operator approves the brief. Record who approved it and when, in the decision log. Nothing is built before this approval.

## Step 2 — Look at real websites

Use Playbook §4 to turn research into actionable steal / avoid / ban decisions. The repo library in `data/repo-library.json` lists optional reference-inspection tools; use only those actually available. Before deciding anything, look at at least three live reference sites in a real browser, at 1440px and at 390px. Use `npm run refs` (the reference inspector in `scripts/reference-inspector.mjs`). It captures screenshots and DOM facts, and it keeps three layers separate for each reference:

- **Observable evidence** — what was actually captured: positioning, hierarchy, composition, typography, contrast, imagery and crops, rhythm, responsive states. Each fact carries its URL and viewport.
- **Interpretation** — what the observation might mean. Labelled as interpretation.
- **Design implications** — what to steal, what to avoid, what to ban. Each one tied to a captured fact.

A URL is not render evidence. A reference you did not render is a reference you did not inspect — say so, in the brief, as NOT VERIFIED. A reference that changes no line of the contract is recorded as looked-at-and-rejected, not as research performed.

From the references, write the **ban list**: the patterns this site will *not* use. Ban lists move the work; praise lists do not. The ban list goes into the Visual Contract.

## Step 3 — Write one direction

Use the Playbook's design-token frame and anti-slop vocabulary as prompts, not as a preset aesthetic. Tools such as UI UX Pro Max, TasteSkill, Impeccable, and hallmark are optional inputs; do not claim they ran unless they did. Write **one** coherent direction, not three. It has a thesis (one sentence), a visual identity, a composition (a named hero treatment, and one visual idea for each major section), an image approach, a responsive approach, and an interaction approach.

Then run the **anti-default review** on your own draft. Ask: what would I produce for a similar generic prompt? If the draft overlaps with that generic answer — the familiar cream background, the high-contrast serif headline, the two-column hero, the card grid, the all-caps eyebrow — revise it, and write down what changed. A direction that cannot pass this review is a direction that has not been decided yet.

Name **one justified aesthetic risk** and **one signature element**. One of each. The risk is a choice that could fail and is worth trying; the signature is the one thing a visitor will remember. Both go into the contract by name.

## Step 4 — Write the Visual Contract

Use Playbook §2 for the token/component discipline and §5.1 for motion planning. Translate only project-relevant choices into the contract; do not inherit a generic palette or add motion by default. Write the one-page Visual Contract. Schema v1.2 is in `schemas/visual-contract.schema.json`; Visual Contract v2 is in `schemas/visual-contract-v2.schema.json`; the v2.1 schema is in `schemas/visual-contract-v2.1.schema.json`; the v2.2 schema is in `schemas/visual-contract-v2.2.schema.json`; the v2.3 schema (canonical for new projects) is in `schemas/visual-contract-v2.3.schema.json`. The validator auto-selects by `schemaVersion` and preserves v1.2 compatibility. The v2 brief structure is defined in `PROJECT_BRIEF.md` §10. The worked example is `examples/roda-pagi/visual-contract.json` (v2.2, the only runnable example — `npm run qa` runs its full chain). The Kedai Roti contract (`examples/kedai-roti-arunika/visual-contract.json`) remains as a v1.2 reference only; its site was deleted, so it cannot be run end to end. It contains:

- The thesis and the feeling, the visitor's job, the primary action, what the site must not do, the hardest constraint.
- The palette as tokens, with **every text contrast ratio pre-computed against the background as rendered** — the darkest gradient stop, or the panel plus its opacity over the photo. A flat token table is not enough; the background as rendered is the background the visitor sees.
- The type scale as numbers: a base size and a ratio, with `clamp()` values. At most two type families. Body text at least 15px; informative labels at least 11px.
- The hero framing — one of full-bleed photo, immersive image, editorial-asymmetric, text-led, or interaction-led — with an **independent desktop composition and an independent mobile composition**. Mobile is a composition, not a stack.
- Every major section, each with **one named visual idea and a purpose**. A section with no idea defaults to the card grid, and the contract validator flags it.
- Spacing rules: a minimum side gutter (at least 16px at 390px and below) and a maximum line length.
- Imagery: source, rights, crop, local file, and load evidence for every image. Local first; a CDN URL is allowed only for the hero visual asset, declared in `external.dependencies` (kind `image`) with a local-file fallback — every other imagery path stays local.
- Interactions: each with a purpose, an expected behaviour, and a reduced-motion treatment. An interaction with no purpose is deleted before building.
- Motion (v1.2): a declared budget — the library (GSAP local or CDN-with-fallback, CSS-only, vanilla JS, or none), the files it loads (local paths, or CDN URLs declared in `external.dependencies` with kind `js`), the hero load-in in milliseconds (at most 1200, the QA settle), the number of scroll reveals, the parallax drift in percent (at most 10, centred, with an oversize margin that covers it), and a reduced-motion guard that must exist in the built page. Motion that is not in the contract is motion the operator never approved.
- External dependencies (v2.2): every external dependency — JS, font, CSS, image, other — declared in the contract's required `external` object with its URL, kind, purpose, and fallback (a local file, a system-font stack, or a written degrades-gracefully explanation). Any CDN/host is allowed; an undeclared external, a phantom declaration, or a declaration without a working fallback fails the contract. The blocked-external render (Step 6) proves the fallback works.
- Presence of quality (v2.3): the contract now declares what a good render must *contain*, not just what it must not break. The v2.3 validator (`scripts/qa-creative-contract-v2.3.mjs`, `npm run qa:v23 -- <path/to/visual-contract.json>`) runs the v2.2 checks plus 70 new delta checks — a valid v2.3 contract passes **322/322** (252 base + 70 delta), and a v2.2 contract, which lacks the v2.3 fields, FAILS it. Contracts at v1.2, v2, and v2.1 keep their frozen validators and are untouched by the v2.3 delta: a v1.2 contract is certified v1.2, not v2.3, and is never judged against v2.3. The new fields:
  - `hero.h1Lines` (string[], at least 2): the H1 as benefit lines — verb + outcome, not mood. `hero.highlightedLine` (0-based index into `h1Lines`) is the line that carries the highlight colour; `hero.highlightColor` is a palette token (hex). `hero.liveStatus` (string, at least 3 chars): a live status line, e.g. "BUKA HARI INI · 09.00–20.00". `hero.actionColor` is a palette token whose role contains "action" and must differ from `highlightColor` — the primary CTA gets its own colour, not the accent. `hero.handoff` (`{kind: marquee | ticker}`): the motion that carries the hero into the next section; a hero that stops dead at its bottom edge fails.
  - `sections[]`: each section declares `layoutPattern` (one of price-board, card-grid, option-widget, steps, gallery, timetable, form, testimonials, faq, cta-band, marquee, reference-grid, editorial-split, single-column, process, hero), a `kicker` (at least 3 chars) and a `sub` (at least 3 chars) — a section with no kicker fails, it is no longer a probe gap — `maxEmptyFieldRatio` (0–0.6) and `minComponents` (integer, at least 3: the minimum number of distinct component kinds in the section).
  - `type.displayWeight` (integer, at least 800) and `type.label` (`{uppercase: exactly true, letterSpacingEm: at least 0.12}`): the display gear and the label gear of the three-gear type system.
  - `proof`: `namedPeople` (each `{name, specialty}` — real people from the brief, never invented), `galleryMin` (at least 4 captioned photos), `faqMin` (at least 4 questions answering real objections, not facts), `processSection` (the name of a section in `sections[]` that shows the process). Honest proof, not invented proof: the honesty rule still forbids invented testimonials, ratings, and names — the proof fields force the builder to fill the vacuum with things that are actually true.
  - `motion.springEasing` (at least one `{name, cubicBezier}` whose second control value is greater than 1 — a real spring, not a linear ease), `motion.persistentMotion` (`{kind: marquee | ticker}`), `motion.statefulWidget` (`{kind: option-grid | accordion | tabs}`), `motion.minHoverRules` (at least 10) and `motion.minTransitionRules` (at least 10): the micro-interaction budget, counted from the CSS, not claimed in prose.
  - `rhythm.jolt` (`{kind: marquee | dark-slab | gallery, section: <a sections[].name in the middle third>}`): one jolt in the middle of the page that breaks the field — the thing that stops the middle sections from running as one long flat field.
- The ban list, the anti-default statement (what the generic default would have been, what changed), the aesthetic risk, the signature element.
- The operator's approval: who, when, which version.

Check it before anyone builds from it: `npm run qa:contract`. It validates the schema, the contrast ratios, the type scale, the minimum sizes, and the two-family limit. It exits non-zero on any failure.

**Approval.** The operator approves the contract. This is the direction approval, and it is the single pre-build gate. Record it in the decision log.

## Step 5 — Build

Before building, consult `data/repo-library.json` and Playbook §3 for candidate bases and components. Select by a concrete project need, verify the chosen repository's current licence and maintenance, and record exactly what is reused; do not install the library wholesale. Choose at most one component system (or none for a lean static site). Build the site from the contract. One agent, one context, one build. The stack is the simplest suitable technology for the brief — a single static HTML file by default, a framework only when the brief genuinely needs one. Record the stack decision and the reason in the brief.

Rules for the build:

- **Real content only.** Every fact on the page comes from the brief or a verified source. Nothing is invented. If a fact is missing, leave it out and record it as NOT VERIFIED.
- **Local assets by default.** Images, fonts, and scripts are local files, with their rights recorded in the contract. A CDN is allowed for any of them when declared in the contract's `external` object with a fallback (v2.2, owner decision 2026-12-02). Never present generated imagery as a documentary photograph. Never hotlink an expiring URL.
- **Interactions must work as represented.** If a button, a form, a calculator, or a filter is shown, it works — including its error states. Do not create fake functionality. A demo form states clearly, on the page, that no data is sent anywhere.
- **Follow the contract.** If the build deviates from the contract, note the deviation in one line each, with a reason. A deviation nobody wrote down is a defect, not a decision.

## Step 6 — Render and verify

Open the built site in a real browser. Never claim rendered QA passed without a render. Run `npm run qa`. The checks run in priority order — the owner's verdicts (11 pairwise verdicts, 2026-12-01 to 2026-12-02, in `data/verdicts.md`) proved the system was measuring the wrong thing hardest: it checked form correctness hardest and the hero softest, while the owner measures the opposite. So the commercial gates run first, and the form gates run after them:

**Commercial gates first (`npm run qa:commercial`, `scripts/qa-commercial.mjs`):** the hero evidence text is present in the render; the hero element count is within the contract's crowding budget at 1440px and at 390px; every section's visible word count is within the contract's cap; the primary CTA appears in the hero; the hero contains a visual. A build that fails these does not proceed to form QA — a weak hero cannot be saved by a perfect form.

**v2.3 presence-of-quality gates** — activated by a contract with `schemaVersion: 2.3`, or by passing `--v23` to the QA scripts. Otherwise they are NOT_APPLICABLE: listed, not counted, and they do not change the exit code.
- `qa-site.mjs` owns the measured gates: CSS counts (`:hover` rules at least `motion.minHoverRules`, `transition` rules at least `motion.minTransitionRules`), spring easing present in the CSS, persistent motion present, stateful widget present, kicker presence per section — a missing kicker is a MAJOR FAIL, not a probe gap — layout-pattern adjacency (no two adjacent sections sharing a measured structural signature), empty-field ratio per section (at most `maxEmptyFieldRatio`), component kinds per section (at least `minComponents`), H1 computed weight (at least `type.displayWeight`), kicker label style (uppercase, letter-spacing at least `type.label.letterSpacingEm`).
- `qa-commercial.mjs` owns checks v2.3 (7)–(12): (7) the H1 benefit lines appear in the render, (8) the highlighted line renders in `highlightColor`, (9) the live status renders with an animated indicator, (10) the primary CTA background is `actionColor` (and `actionColor` differs from `highlightColor`), (11) a handoff (marquee/ticker) renders below the hero, (12) the proof renders — named people present, captioned gallery at least `galleryMin`, FAQ at least `faqMin`, process section present. One honest caveat on (12): name-presence is a weak check — it proves the names are on the page, not that they are presented as people with specialties. The fresh-context critique judges the presentation.

**The defaults rule (coordinator decision).** When the v2.3 gates are active and a v2.3 threshold field is missing from the contract, `qa-site.mjs` records BOTH a declaration MAJOR ("contract does not declare …") AND runs the measured check against the v2.3 default — `minHoverRules` 10, `minTransitionRules` 10, `displayWeight` 800, `labelLetterSpacingEm` 0.12em, `maxEmptyFieldRatio` 0.5, `minComponents` 3. A silent contract must not hide a thin render. `qa-commercial.mjs` cannot measure without the declared field, so its v2.3 checks fail on the missing declaration only — say so in the report.

**Technical gates second (`npm run qa:site`, `scripts/qa-site.mjs`).** It checks, at 320, 390, 768, 1024, 1280, 1440, and 1920 pixels:

- Horizontal overflow (inner width against scroll width), console errors, failed requests, and external requests (recorded, not a failure — a FAILED external request still fails).
- A blocked-external run (v2.2): the same page re-loaded at 1440px and 390px with every http(s) request aborted. The hero must stay visible, the form (if any) usable, with no page errors and no overflow. A site that dies when its CDN dies fails — this is the proof the declared fallbacks work.
- That every image actually loaded.
- Contrast from **computed styles as rendered**, for every visible text node — not from a token table.
- Layout rules from computed geometry: minimum side gutter, no text overlap, touch targets of at least 44px, line-length caps, heading scale ratio.
- An axe-core run — reported as a floor, never as a verdict.
- Golden screenshots and aria snapshots at 390 and 1440.
- The functional edge states, driven live: empty submit, invalid input, closed-day logic, same-day deadline, multi-item totals. **The page's own claims are the oracle** — if the hero says the shop is closed today, the form must refuse a same-day pickup. A form that contradicts its own page is a defect, whatever else passes.

The run writes `qa.json` and screenshots. The contract is re-validated against the render. Then take the **fresh-context critique**: one pass from a non-author agent, one rotating lens (composition and hierarchy; typography and spacing; imagery and crop; interaction and motion), with screenshot evidence for every finding. Use Playbook §5.2 for the optional two-lens anti-slop sequence (Impeccable, then hallmark) when those tools are available; these are critique aids, not substitutes for the independent critique or the operator's verdict.

**Convergence** means two consecutive clean sweeps — a QA run and a critique pass with no new MAJOR or CRITICAL finding. **At most two correction rounds.** Fix only evidenced defects, from observed evidence. Then the operator decides: accept, redirect, or stop. Do not manufacture a change to satisfy a loop.

If something could not be checked — no browser, no reference, no real photo, screen reader, real device — record it as NOT VERIFIED and say what the limitation is. The limitation is part of the deliverable.

## Step 7 — Hand over

The handover packet is: the source, an asset inventory with rights, run and build instructions, environment variable names only (never values), what works and what is simulated, the verification results, the known limitations and every NOT VERIFIED item, and the ownership, access, and cost notes. Live DNS, TLS, and headers are not claimed as verified from a local preview.

**Approval.** The operator approves the release — and the approval is a scored verdict, not a nod. The operator scores the render out of 10 against one question: "would I show this to a paying client?" **Release requires 7 or higher**, recorded in the handover packet with the date. The system's weighted rubric score is capped at the owner verdict + 1 (the cap rule, `docs/sellable-bar.md`): a technically perfect, commercially dead site must never score 8 again. Public release is a separate, explicit authorization — it is never implied by an earlier approval.

## What this system does not do

No agent roster. No multi-agent orchestration. No jury, no sealed verdicts. No north-star pack. No conformance suite, no disposition ledger, no governance matrix. No mandatory three concepts — divergent exploration is an optional track, used only when the brief genuinely admits two or more plausible directions and the operator wants to choose, and it is judged from renders side by side, not from cards.

The owner's pairwise verdicts (`data/verdicts.md`) are taste data, not a jury: eleven recorded comparisons, each with a winner and one sentence of reason, that teach the system what the owner prefers. They are the closest thing this system has to a taste judge, and they are the reason the contract is at v1.1 — every v1.1 gate traces to a verdict. v1.2 adds the motion budget: the owner's 7/10 verdict on Roda Pagi named motion as the deciding gap, and the motion pass then shipped a real defect (the hero photo overflowing its figure, found by the owner at 1920px) — so motion is now declared in the contract and enforced by the validator, with the reveal count checked against the render.

v2.3 changes what the gates measure — from absence of defects to presence of quality — and it does not change who judges. The proof is Pangkas Senja (2026-12-02): it passed every v2.2 gate (contract 260/260, commercial 13/13, form 5/5, contrast 92/92) and the owner scored it 5/10 against Arunika's 8/10 — "AI slop", no aspect won. A green v2.3 suite is necessary, not sufficient: the owner verdict is still binding, the rubric is still capped at verdict + 1, and a build that passes all 322 contract checks can still be refused at release. The gates exist so the system catches a thin build before the owner has to; they do not exist to overrule him.

The operator reads three artefacts and nothing else: the brief, the contract, and the render. Everything else is working material.
