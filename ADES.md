# ADES — the workflow

This is the front door. Read it top to bottom, one step at a time. Each step ends before the next one begins. Nothing in this document is optional except the parts it marks optional.

One AI, one brief, one direction, one build — with a machine-checkable contract between direction and build, and a rendered eye on the result.

## Step 1 — Write the brief

Copy `PROJECT_BRIEF.md` and fill it in. It asks for the business, the audience, the goals, the primary visitor task, the scope and the exclusions, the factual sources, the brand inputs, the constraints, and the asset rights. Two rules:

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

Before deciding anything, look at at least three live reference sites in a real browser, at 1440px and at 390px. Use `npm run refs` (the reference inspector in `scripts/reference-inspector.mjs`). It captures screenshots and DOM facts, and it keeps three layers separate for each reference:

- **Observable evidence** — what was actually captured: positioning, hierarchy, composition, typography, contrast, imagery and crops, rhythm, responsive states. Each fact carries its URL and viewport.
- **Interpretation** — what the observation might mean. Labelled as interpretation.
- **Design implications** — what to steal, what to avoid, what to ban. Each one tied to a captured fact.

A URL is not render evidence. A reference you did not render is a reference you did not inspect — say so, in the brief, as NOT VERIFIED. A reference that changes no line of the contract is recorded as looked-at-and-rejected, not as research performed.

From the references, write the **ban list**: the patterns this site will *not* use. Ban lists move the work; praise lists do not. The ban list goes into the Visual Contract.

## Step 3 — Write one direction

Write **one** coherent direction, not three. It has a thesis (one sentence), a visual identity, a composition (a named hero treatment, and one visual idea for each major section), an image approach, a responsive approach, and an interaction approach.

Then run the **anti-default review** on your own draft. Ask: what would I produce for a similar generic prompt? If the draft overlaps with that generic answer — the familiar cream background, the high-contrast serif headline, the two-column hero, the card grid, the all-caps eyebrow — revise it, and write down what changed. A direction that cannot pass this review is a direction that has not been decided yet.

Name **one justified aesthetic risk** and **one signature element**. One of each. The risk is a choice that could fail and is worth trying; the signature is the one thing a visitor will remember. Both go into the contract by name.

## Step 4 — Write the Visual Contract

Write the one-page Visual Contract. The schema is in `schemas/visual-contract.schema.json`. Create one `visual-contract.json` in the website project's repository; do not use a preloaded design example. It contains:

- The thesis and the feeling, the visitor's job, the primary action, what the site must not do, the hardest constraint.
- The palette as tokens, with **every text contrast ratio pre-computed against the background as rendered** — the darkest gradient stop, or the panel plus its opacity over the photo. A flat token table is not enough; the background as rendered is the background the visitor sees.
- The type scale as numbers: a base size and a ratio, with `clamp()` values. At most two type families. Body text at least 15px; informative labels at least 11px.
- The hero framing — one of full-bleed photo, immersive image, editorial-asymmetric, text-led, or interaction-led — with an **independent desktop composition and an independent mobile composition**. Mobile is a composition, not a stack.
- Every major section, each with **one named visual idea and a purpose**. A section with no idea defaults to the card grid, and the contract validator flags it.
- Spacing rules: a minimum side gutter (at least 16px at 390px and below) and a maximum line length.
- Imagery: source, rights, crop, local file, and load evidence for every image. Local first.
- Interactions: each with a purpose, an expected behaviour, and a reduced-motion treatment. An interaction with no purpose is deleted before building.
- The ban list, the anti-default statement (what the generic default would have been, what changed), the aesthetic risk, the signature element.
- The operator's approval: who, when, which version.

Check it before anyone builds from it: `npm run qa:contract -- <path-to-visual-contract.json>`. It validates the contract structure, contrast ratios, type scale, minimum sizes, and two-family limit. It exits non-zero on any failure.

**Approval.** The operator approves the contract. This is the direction approval, and it is the single pre-build gate. Record it in the decision log.

## Step 5 — Build

Build the site from the contract. One agent, one context, one build. The stack is the simplest suitable technology for the brief — a single static HTML file by default, a framework only when the brief genuinely needs one. Record the stack decision and the reason in the brief.

Rules for the build:

- **Real content only.** Every fact on the page comes from the brief or a verified source. Nothing is invented. If a fact is missing, leave it out and record it as NOT VERIFIED.
- **Local assets.** Images, fonts, and scripts are local files, with their rights recorded in the contract. Never present generated imagery as a documentary photograph. Never hotlink an expiring URL.
- **Interactions must work as represented.** If a button, a form, a calculator, or a filter is shown, it works — including its error states. Do not create fake functionality. A demo form states clearly, on the page, that no data is sent anywhere.
- **Follow the contract.** If the build deviates from the contract, note the deviation in one line each, with a reason. A deviation nobody wrote down is a defect, not a decision.

## Step 6 — Render and verify

Open the built site in a real browser. Never claim rendered QA passed without a render. Run `npm run qa:site -- <website-project-directory>`. It checks, at 320, 390, 768, 1024, 1280, and 1440 pixels:

- Horizontal overflow (inner width against scroll width), console errors, failed requests, and unexpected external requests.
- That every image actually loaded.
- Contrast from **computed styles as rendered**, for every visible text node — not from a token table.
- Layout rules from computed geometry: minimum side gutter, no text overlap, touch targets of at least 44px, line-length caps, heading scale ratio.
- An axe-core run — reported as a floor, never as a verdict.
- Golden screenshots and aria snapshots at 390 and 1440.
- Basic native form constraints, where present. Business-specific edge states must be derived from the approved brief and driven explicitly during project QA: for example, a closed day only when the business defines one, a deadline only when one exists, and totals only when the site calculates them. **The page's own claims are the oracle** — the interface and its workflow must never contradict each other. Do not apply one business's rules to another project.

The run writes `qa.json` and screenshots into the website project's `qa/` directory. The contract should be re-validated against the rendered implementation. Then take the **fresh-context critique**: one pass from a non-author agent, one rotating lens (composition and hierarchy; typography and spacing; imagery and crop; interaction and motion), with screenshot evidence for every finding.

**Convergence** means two consecutive clean sweeps — a QA run and a critique pass with no new MAJOR or CRITICAL finding. **At most two correction rounds.** Fix only evidenced defects, from observed evidence. Then the operator decides: accept, redirect, or stop. Do not manufacture a change to satisfy a loop.

If something could not be checked — no browser, no reference, no real photo, screen reader, real device, or project-specific edge state — record it as NOT VERIFIED and say what the limitation is. The limitation is part of the deliverable.

## Step 7 — Hand over

The handover packet is: the source, an asset inventory with rights, run and build instructions, environment variable names only (never values), what works and what is simulated, the verification results, the known limitations and every NOT VERIFIED item, and the ownership, access, and cost notes. Live DNS, TLS, and headers are not claimed as verified from a local preview.

**Approval.** The operator approves the release. Public release is a separate, explicit authorization — it is never implied by an earlier approval.

## What this system does not do

No agent roster. No multi-agent orchestration. No jury, no sealed verdicts, no pairwise preference scores. No north-star pack. No conformance suite, no disposition ledger, no governance matrix. No mandatory three concepts — divergent exploration is an optional track, used only when the brief genuinely admits two or more plausible directions and the operator wants to choose, and it is judged from renders side by side, not from cards.

The operator reads three artefacts and nothing else: the brief, the contract, and the render. Everything else is working material.
