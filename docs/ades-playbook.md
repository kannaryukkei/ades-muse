# ADES Playbook (portable)

A repeatable working method for building sellable websites, written so **any AI** can run it — not just the agent that first wrote it. It is a companion to `ADES.md` in [ades-muse](https://github.com/kannaryukkei/ades-muse). If this file and `ADES.md` conflict, `ADES.md` wins.

This file contains only variables that directly change the quality of the output website: the brief, the Visual Contract fields, the repo library, the motion catalogue, the QA gates, the critique, and the handover. Nothing in here is tied to one business, one demo, or one agent.

> **Owner proposal — what "pure" means (2026-12-03, NOT canon until the owner accepts it):** "Pure" means: no project, demo, or person names in the portable text — the evidence behind a rule lives in the companion docs, not in the playbook. Until it is accepted, "pure" in this file means only what the sentence above it says (nothing tied to one business, one demo, or one agent).

## How to use this file with ADES-Muse

ADES-Muse has 7 mandatory components. This Playbook maps onto them; nothing here replaces them.

| ADES-Muse component | Where it lives in the repo | What this Playbook adds |
|---|---|---|
| 1. Brief + intake | `PROJECT_BRIEF.md` | §1 — a copy-ready brief template (five-line summary, fact table, evidence labels) |
| 2. Visual Contract | `schemas/visual-contract-v2.7.schema.json` (v2.7, canonical); v2.6/v2.5/v2.4/v2.3 are supported/frozen; v1.2–v2.2 in `archive/schemas/`; per-project `visual-contract.json` | §2 — design tokens, source truth, stance, consequential decisions, predictions, ban list, and task-led motion policy |
| 3. One builder | The operator's AI of choice | §3 — the repo library: what the builder may draw on, and the licence rule before reuse |
| 4. Reference inspector | `scripts/reference-inspector.mjs` | §4 — how to use references: what to steal, avoid, and ban |
| 5. Rendered QA | `scripts/qa-site.mjs`, `scripts/qa-commercial.mjs`, `scripts/qa-creative-contract.mjs` | §5 — the QA checklist in Playwright terms, plus the two-round correction limit |
| 6. Fresh-context critique | A process step in `ADES.md` | §5 — the anti-slop passes: the unslop 9-pass redline during build, then Impeccable, then hallmark as critique lenses |
| 7. Handover packet | A process step in `ADES.md` | §6 — the handover contents and the NOT VERIFIED rule |

The ADES-Muse workflow is Step 1 Brief → Step 2 Look at real websites → Step 3 One direction → Step 4 Visual Contract → Step 5 Build → Step 6 Render and verify → Step 7 Handover. Release needs the operator's scored verdict of **7 or higher** ("would I show this to a paying client?"), recorded in the handover packet. Public release is a separate, explicit authorisation.

Evidence vocabulary, used everywhere: **VERIFIED** (checked in a render, a live browser, or a tool run, with evidence cited) / **USER-PROVIDED** (supplied by the operator or client, taken as given) / **INFERRED** (reasoned judgement, labelled as such) / **NOT VERIFIED** (not checked, or checked and inconclusive — stated, never hidden). **Never claim rendered QA passed without a render.**

## 1. Brief template — fill it in before building

Copy this for every project. An incomplete brief is the number-one cause of a generic website.

**Product tiers.** Before scoping, classify the project: starter is the only proven production baseline; business is in development (not production-approved); custom is a future capability, not developed. The classification rule and the full status split are in `products/README.md`; the profiles are `products/starter/PRODUCT_PROFILE.md`, `products/business/PRODUCT_PROFILE.md`, and `products/custom/PRODUCT_PROFILE.md`. Never promise business multi-page delivery or custom application behaviour as ADES-verified.

### 1.1 Five lines (ADES-Muse Step 1)

1. **Visitor's job:** what the visitor came to do.
2. **Feeling:** how the site should make them feel, in one line.
3. **Primary action:** the one thing the site exists to get them to do.
4. **What it must not do:** the one thing it must never do.
5. **Hardest constraint:** the one fact that makes this project difficult.

If the five lines cannot be written, the brief is not ready. Ask only for missing facts that would change the design or the build.

### 1.2 Business facts

| Group | Needed | Status rule |
|---|---|---|
| Identity | Business name, city and service area, niche | Required |
| Buyer | Exactly who: age, habits, main problem | Required |
| Offer | Services/products, prices, durations, conditions | Required, must be verified |
| Proof | Real photos, real testimonials, address, hours | Required if claimed |
| Contact | Active WhatsApp number, maps link, socials | Required |
| Action | Pre-filled WhatsApp message / form / checkout | Choose exactly one |
| Assets | Logo, brand fonts, photos, usage permission | Record origin and permission |

Every fact carries a source and an evidence label. A fact without a source goes in the unverified-facts field, not on the site. **Never invent** reviews, customers, credentials, prices, results, guarantees, policies, addresses, or capabilities.

### 1.3 Approval gates

Brief approval, contract approval, and release approval (scored 7+) are required on every project. Spending, credentials, deployment, and public release always need explicit authorisation — never implied by an earlier approval. Routine reversible implementation decisions covered by the approved brief and contract do not need to be asked one by one.

## 2. Design system — tokens that change, discipline that stays

Every new site starts from the same token frame, then every value is replaced for the brand. What is inherited is the discipline, not the colours.

- **Colour:** one dark/light base, one main accent, one supporting accent, text, background, success, error. Normal text contrast ≥ 4.5:1, large text ≥ 3:1 — measured against the background **as rendered** (darkest gradient stop, or panel plus opacity over its photo), and pre-computed in the Visual Contract.
- **Typography:** one display font for headlines, one text font for body. At most two families. Body ≥ 15px, informative labels ≥ 11px. Scale as numbers with `clamp()` values.
- **Spacing and radius:** one consistent spacing scale and one corner radius for cards, buttons, and inputs.
- **Core components:** primary button, secondary button, card, form input, choice (radio/chip), FAQ accordion, badge, toast — each with default, hover, focus, active, disabled, and error states.
- **Icons:** SVG only, one set per project (Lucide is the default).
- **Imagery:** local files first, with source, rights, crop, and load evidence recorded in the contract. Generated imagery is never presented as a documentary photograph. Never hotlink an expiring URL.

### 2.1 Default ban list

Every project writes its own ban list (from rendered references and the anti-default review). Starting point: generic purple-blue gradients and "welcome to our website" heroes; identical card grids in every section; empty copy ("best and most trusted service") with no evidence; "contact us" pricing for services that actually have a price; decorative buttons and forms that do not work; invented testimonials, client logos, and achievement numbers.

### 2.2 One component system per project

**When a component system is justified, pick at most ONE** — shadcn/ui **or** daisyUI, never mix them in one site. A lean static HTML/CSS/JS site may use neither. Mixing systems produces inconsistent states, radii, and feel. Record the choice (including “none”) and the reason in the project notes.

## 3. Repo library — start from a proven base

Do not start from a blank page when a maintained base fits. The machine-readable library is `data/repo-library.json` (23 Core entries, stars verified 2026-12-02; unslop and Ponytail verified 2026-12-03). It contains only repos whose pattern, component, or check directly changes the built website or its QA verdict. Repos that only support the process, only promote the finished site, or could not be verified are excluded — they are not listed here. Read the library before choosing a stack. Star counts are a snapshot on the verification date, not permanent facts.

### 3.1 Core library — select by need, not as a bundle

The Core label means an entry is eligible for use when its stated need exists; it does **not** mean every project installs or invokes it. Ponytail is the minimal-code discipline (§8.1): before writing new code, run its 7-rung ladder and record the rung used. Tailwind CSS is a styling option; shadcn/ui and Radix are for projects that need a component system; Lucide is the preferred icon set when icons are needed; GSAP is a real library only when deliberately loaded and licensed, otherwise a motion reference; Lighthouse is an audit standard, not a runtime library. The project brief and simplest-suitable-stack rule decide what is actually used.

### 3.2 How to choose a stack (ADES-Muse Step 5)

- **Simple content-led site, one page, one action:** static HTML/CSS/JS, with no framework or styling dependency unless one solves a demonstrated need. Tailwind is optional, not mandatory.
- **Many pages, repeated components, or room to grow:** consider a framework such as Next.js; add Tailwind and at most one component system only if the project benefits from them. When the brief genuinely needs a component-based build, the React/Vite reference is Karsa Cycle Lab (`experiments/02-karsa-cycle-lab/README.md`): React 18.3 + Vite 6.4.6 with Playwright browser tests 19/19 at the tested commit `ffdf97e7…` — cite that commit, not HEAD, for the test results.
- **Accounts, database, payments, or real data:** add a backend only for that need. Never build a backend for a feature that does not exist yet.
- State the choice and its trade-off briefly in the project notes.
- When the brief genuinely needs a framework (many pages, repeated components), the reusable scaffold is `kits/react-vite/` — see `kits/react-vite/IMPORT_NOTE.md` for its provenance, verification record, and the known `test:unit` defect. It is a scaffold, not a template and not a proven site.

### 3.3 Licence rule (binding)

1. Decide the need first. Search for a repo to solve a specific problem — a component, an animation, a boilerplate — not to copy a whole website.
2. **Check the licence before reuse.** Open the repo's `LICENSE` file and record the type in the project notes. Permissive licences (MIT, ISC, Apache-2.0) generally allow use with attribution and licence text; other licences have different conditions. If the licence is unclear, do **not** copy the code — use it as a pattern reference only, then rewrite it.
3. Record the source: repo name, link, version or fetch date, and what was taken (pattern, component, or base).
4. Take the pattern, write your own identity. Never copy another repo owner's or business's logo, copy, photos, or visual identity.
5. Check maintenance. Prefer repos still updated with an active community.
6. Do not add a dependency without a need. Every new library is load cost and maintenance cost.

Special cases recorded in the library: Firecrawl is AGPL-3.0 — never copy its core into a client project; use the official API / MIT-licensed MCP server instead. react-bits has a **NOT VERIFIED** licence — pattern/inspiration only until the licence is checked. unslop is CC BY 4.0 — credit Damir Sokolovsky (@heydamir) + link back in any adaptation; no paid image generation, no Higgsfield.

### 3.4 Honesty about what actually runs

In static builds, the motion that actually runs is **CSS + IntersectionObserver**, with GSAP (and Motion) as the feel reference for easing and timing. In a full framework build, GSAP or Motion may be loaded as a real local library. The handover must state honestly which is which — never claim to use something that does not actually run on the page. The same applies to every tool in the library: if it was not actually run on the project, write it as a pattern and mark it **NOT VERIFIED** — never claim a live run, a scrape, or an automated pass that did not happen.

## 4. References — look before deciding (ADES-Muse Step 2)

Inspect at least three live reference sites in a real browser at 1440px and 390px, using `scripts/reference-inspector.mjs` (`npm run refs`). Keep three layers separate for each reference: **observable evidence** (what was actually captured, with URL and viewport), **interpretation** (labelled as interpretation), and **design implications** (what to steal, what to avoid, what to ban — each tied to a captured fact).

A URL is not render evidence. A reference that was not rendered is a reference that was not inspected — say so as NOT VERIFIED. A reference that changes no line of the contract is recorded as looked-at-and-rejected, not as research performed.

Helpers from the library: Firecrawl extracts reference content to clean markdown for analysis (never to copy it); screenshot-to-code reads a reference's visual structure as a starting point for analysis — with the binding copyright warning never to copy the reference's identity or design. The ban list comes out of this step and goes into the Visual Contract.

Record the Step 2 research as a benchmark pack in the format in `docs/creative-governance/benchmark-pack-method.md`: directly inspected references kept separate from search-only leads, a confidence level on every reference, and an explicit do-not-copy rule attached to every reference. Freeze the pack before Step 3 — nothing is added to it after the direction is written without a new dated version.

Then write **one** direction (Step 3): a thesis in one sentence, visual identity, composition (a named hero treatment and one visual idea per major section), image approach, responsive approach, and interaction approach. Run the **anti-default review** on the draft: what would the model produce for a similar generic prompt? If the draft overlaps with that generic answer, revise it and write down what changed. Name **one justified aesthetic risk** and **one signature element** — one of each, both in the contract. The direction spec is REQUIRED and follows `docs/direction-spec-template.md` (concept sentence + keywords + avoid-list + identity rule + contrast table + type scale + layout + component inventory); the worked example is `reference/laundry-ceria/fresh-and-orderly.md`. The direction-spec template pairs with the Visual Contract (Step 4) as its human-readable front end.

**Template-likeness gate — refuse before the contract.** Before the contract is written, run the direction against the five template-likeness markers from the ADES marketing-site rejection (ades-marketing-web-2 §10, 2026-11-25 — the operator rejected all three R1 concepts and the R2 synthesis candidate as visually poor, "jelek semua"). A direction exhibiting **any one** marker must be refused and reworked; no contract is written from it:

1. Predictable centered cards.
2. Soft gradients.
3. Generic service-agency section sequencing.
4. CSS placeholder illustrations instead of a coherent art direction.
5. Identity reduced to palette/serif choice.

The corrective order is premise → type system → grid → imagery → rhythm → sections, decided in that order before sections are chosen — and editorial identity comes from the grid and information architecture, with type roles (display / reading / metadata), not from a beige background and a serif font. The corrective premise itself is **UNAPPROVED** — the operator has not approved it, so never present it as approved direction. Full record: `docs/creative-governance/rejection-and-corrective-research.md`.

Inputs for direction: UI UX Pro Max (tokens), Impeccable (design vocabulary), TasteSkill (art direction from reference images). Hero-first: build and judge the hero before the rest of the page — the hero patterns, photo-treatment checklist, and composition decision tree live in `docs/hero-patterns.md` (§7 adds the room-first hero + italic second-clause headline), with the hero QA gate in §5.2. Room-fit / discovery-by-need lives in `docs/body-patterns.md` (§9); both patterns are recorded in `docs/pattern-library.md` (§ Phase 4). Both are source-level entries — read at named SHAs, not yet rendered — not canonical library records until the 1440 + 390 render evidence is recorded. Provenance notes: `reference/nara-objects/PROVENANCE.md`, `reference/sela-botanika/PROVENANCE.md`. The HERO FORCE gate (five yes/no checks, `docs/hero-patterns.md` §3) runs with it — it measures hero strength, not just absence of defects. The contract is written in `visual-contract.json` against the schema matching its `schemaVersion`: v2.7 is canonical (`schemas/visual-contract-v2.7.schema.json`); v2.6 and earlier remain supported/frozen. Use `npm.cmd run qa:v27` for new contracts. `scripts/qa-creative-contract.mjs` dispatches by version and `npm run qa:contract` checks either format before anyone builds from it.

Write the direction as an art-direction contract in the 8-slot format in `docs/creative-governance/art-direction-contract.md` — intent / composition / type / palette / media / motion / interaction / responsive, in that order, each slot specific enough to build from and to check against the render. When the direction synthesizes more than one explored concept, record a kept/rejected synthesis audit with it: for each concept, what was kept and why, and what was rejected and why.

One worked reference for an editorial service-site direction is "The Detail Visit" (`reference/zacks-detailing/the-detail-visit.md`): a split hero with a ghost display glyph, a facts row with a top rule, and the vehicle picker separated from the hero into its own band — recorded source-level only, **visual quality NOT VERIFIED**, so render it and let the operator judge it before leaning on it.

**Optional divergent-exploration mode:** instead of writing one direction straight away, the agent may generate 2–3 materially distinct directions under the divergence test and synthesise one integrated direction from them — see `docs/creative-governance/multi-model-exploration.md`. This mode is optional, never mandatory, and the single direction above remains the default.

## 5. Motion catalogue and QA (ADES-Muse Steps 5–6)

### 5.1 Motion catalogue — four layers

Motion is part of the product, planned from the start, not patched on at the end. Pick what fits the project; do not install all of it blindly.

- **Layer 1 — navigation and frame:** scroll progress bar; header that changes on scroll, plus scrollspy for the active menu item; back-to-top button after enough scrolling.
- **Layer 2 — content entering:** optional, brief-specific hero entrance (headline, subheadline, buttons, then visual); drawn headline underline (never gold in the hero — see `docs/hero-patterns.md` §4(c)), floating badge or light hero-photo parallax only when they clarify the composition. **Body sections are static/visible by default; there is no default staggered reveal per section.** A single, purposeful entrance may be used when its start state is stable before first paint and it survives script failure, resize and reduced motion. Never hide a whole section or make readability depend on a scroll trigger (see `docs/body-patterns.md` §5 F1 and the Pangkas Senja v35/v39 benchmark notes).
- **Layer 3 — micro-interactions:** service cards lift on hover (translate only — no card scale/rotate, see `docs/hero-patterns.md` H7) with the icon rotating or shifting; gallery zoom and 3D tilt with captions sliding in; price and statistic count-up / tween on first sight; testimonial stars popping one by one; booking choices bouncing on selection with a check on the active choice; order summary flashing on change with the total tweening between values; primary button pulsing softly only when the form is valid; failed validation shaking with focus moving to the empty field and a clear error message; FAQ opening and closing smoothly; short confirmation toast when a service is picked from a card.

- **Layer 4 — direct manipulation (§8.3):** every motion is a response to visitor input — one strong interaction per section, each named from the §8.4 vocabulary, with fallbacks for reduced motion, touch, and dead WebGL. Motion with no named trigger is decoration and is refused.

**Hard rule: content must be visible by default.** Reveals use transform-only movement and must never gate content behind permanent `opacity: 0` — content trapped invisible is a failure, not an animation. If JavaScript fails, everything must still read. And never use a `from()` entrance with `immediateRender: false` behind a scroll trigger: the element is already visible when the trigger fires, then jumps to hidden and animates back — that is a glitch, not an entrance (`docs/body-patterns.md` §5 F1). An entrance must start hidden — from CSS or from init — never from a trigger (F2). Load entrances live in CSS, not in end-of-body script (F3).

**Motion budget (Visual Contract v1.2; retained as a binding discipline for v2 builds):** declare the library (`gsap` local, `css-only`, `vanilla-js`, or `none`), the local files it loads, hero load-in in milliseconds (at most 1200), the number of scroll reveals, parallax drift in percent (at most 10, centred, with an oversize margin covering it), and a reduced-motion guard that must exist in the built page. Motion not in the contract is motion the operator never approved. **Reduced motion is mandatory:** all animation stops or simplifies under `prefers-reduced-motion`. No exceptions. Motion must serve comprehension, trust, or conversion; animation that blocks reading, blocks clicks, or shifts layout is removed. Test on mobile — tilt and parallax that feel good on desktop are often too much on touch; reduce or disable on small screens.

Motion sources: Magic UI (animated components), scroll-craft (scroll-driven patterns), Motion (successor to Framer Motion), react-bits and emilkowalski/skills (patterns — the code that runs stays CSS + IntersectionObserver in static builds).

### 5.2 QA checklist — run on the render, not the code

Run `npm run qa` (validator first in `scripts/qa-creative-contract.mjs`, then technical gates in `scripts/qa-site.mjs`, then commercial gates in `scripts/qa-commercial.mjs`). The commercial gates check: hero evidence text is present in the render; hero element count is within the contract's crowding budget at 1440px and 390px; every section's visible word count is within the contract's cap; the primary CTA appears in the hero; the hero contains a visual. The hero gate (`docs/hero-patterns.md` §3) runs with the commercial gates: photo-treatment checklist, one dominant element, the 5-second test, and the template check — a failed hero gate is a failed QA run, not a note. The body-patterns checks (`docs/body-patterns.md` §8) run with the render QA: a section that flashes on entry fails; an annotation label below 4.5:1 at the photo's brightest point fails; a leader that does not touch its label fails; a hover state below 4.5:1 fails; a carousel button that does not work by mouse click fails; the last gallery figure not fully visible fails. The HERO FORCE gate runs with it (pass = F1 mandatory + ≥4/5); a self-scored pass does not count — only the owner verdict ratifies it. The technical gates check at 320, 360, 390, 640, 768, 900, 1024, 1280, 1440, and 1920px: horizontal overflow, console errors, failed requests, unexpected external requests; every image actually loaded; contrast from **computed styles as rendered**; layout rules from computed geometry (minimum side gutter, no text overlap, touch targets ≥ 44px, line-length caps, heading scale ratio); an axe-core run (a floor, never a verdict); golden screenshots and aria snapshots at 390 and 1440; functional edge states driven live (empty submit, invalid input, same-day deadline, multi-item totals). **The page's own claims are the oracle** — if the hero says the shop is closed today, the form must refuse a same-day pickup. The opt-in rendered-audit gates (`--rendered-audit`, `npm run qa:rendered-audit -- <site-dir>`) add exactly one H1 at every width, type floors by role (body ≥ 15px, control ≥ 13px, metadata ≥ 11px, disclosures ≥ 13px), at least 20 measurable contrast samples per viewport with zero skipped, focused-control contrast at 390/768/1440, and the mobile-nav open/focus/Escape/close-by-link test at 390px — full list in `docs/qa/rendered-audit.md`, ACFIX lifecycle record and evidence-manifest pattern in `experiments/04-acfix-studio/README.md`, readability lesson in `docs/qa/readability.md`. They stay opt-in because the proof build and the v23–v26 fixtures still carry 13–14px label and disclaimer copy: never make them pass by editing a fixture, and never weaken a gate to make a build pass. The ACFIX design records are `experiments/04-acfix-studio/03-design/00-art-direction.md` and `experiments/04-acfix-studio/03-design/01-type-scale-and-legibility.md`; the evidence-manifest template is `experiments/04-acfix-studio/.website-quality/evidence-manifest.json`.

G1 (contract side) and the pin entry/exit continuity gate are built in v2.6 and part of this checklist; G2–G8 stay candidates until they are built and proven on an existing build.

**Responsive R2 QA (extension of per-viewport verification).** The pin gate proves one motion behaviour at every scroll step; the R2 QA rule proves every material R2 decision at every viewport: each decision maps to a rendered selector per viewport role (large/medium/small, `selectorByViewport` with a shared-selector fallback), and the checklist checks each decision's selector exists and is visible at each role — a decision that passes at desktop and fails at mobile fails. The rules are in `docs/methodology/visual-contract/responsive-r2-qa.md`; the lean single-agent guard (no mandatory three-concept R1 / R2 synthesis in single-agent mode, with the Brief §5 line 132 correction) is in `docs/methodology/visual-contract/lean-single-agent-consistency.md`; the mode-specific north-star evidence fields are in `docs/methodology/visual-contract/mode-specific-north-star-evidence.md`; the source schema-v2 vs Muse v2.6/v2.7 diff is in `docs/methodology/visual-contract/creative-contract-schema-diff.md`.

Then take the **fresh-context critique**: one pass from a non-author agent, one rotating lens (composition and hierarchy; typography and spacing; imagery and crop; interaction and motion), with screenshot evidence for every finding. Run the unslop 9-pass redline on the render first (audit → five-line direction → spacing, color, icons, copy, type, layout, details, visuals, motion → checklist + template check; no paid image generation, no Higgsfield — the visuals pass uses licensed real photos or code-built previews only). Then the anti-slop double pass: Impeccable audit against the ban list on the render, then hallmark as the second pass.

**Convergence** means two consecutive clean sweeps — a QA run and a critique pass with no new MAJOR or CRITICAL finding. **At most two correction rounds.** Fix only evidenced defects, from observed evidence. Then the operator decides: accept, redirect, or stop.

**Whole-site sweep procedure.** The two clean sweeps above are run as the whole-site sweep in `docs/qa/creative-contract/whole-site-sweep.md`: Sweep A (visitor outcome — message, trust, demo truth, package comparison, contact journey) and Sweep B (art direction — composition, typography, finish, responsive behaviour, interactions, at every viewport), each covering the full page, each with its own disposition. Record them in the QA record format — machine record (per-viewport widths, H1/main/section counts, every in-page link, CTA target visibility, keyboard, reduced-motion, page errors) plus human record (method, first-render findings and corrections, sweep findings by severity) — and consolidate operator readiness in one line with its limitation named (six hard gates, five-flag release boundary). The two sweeps must use different lenses; the same checklist run twice is one sweep, not two. Sweep B also carries the **gallery figure legibility** check: every gallery figure identifiable without its caption at 1440px and at 390px — a figure that reads only as a schematic shape, or that needs its caption to be understood, is a MINOR finding; a gallery where most figures fail is MAJOR. This check is new in Phase 4, to be exercised in the Phase 4 after-run, not a tested fix.

**Evaluation method (research, gated — not run).** Two evaluation methods are recorded as method only and must not be cited as executed evidence: the 59-case conformance suite + controlled A/B protocol (`docs/research/ades-advanced/EVALUATION/conformance-suite-and-ab-protocol.md` — the A/B protocol is "DRAFT / NOT AUTHORIZED TO START", no pilot authorised or run) and the BIZ ablation method (`docs/research/ades-experimental-studio/ablation/ablation-method.md` — matched baseline-vs-treatment generations, frozen Core, rendered QA, blind review; the pilot has no AI-generated outputs yet). Until either is authorised and run, the working substitute for judging a workflow change is the baseline / after-run comparison on the fixed Roda Pagi brief — a before/after on one brief, not a controlled A/B and not an ablation.

Tool-assisted QA: Browser-Use clicks the primary flow end to end on the project's own preview; Firecrawl scrapes the rendered page and the machine-readable text, prices, and contacts must match the approved brief. If a tool is not available in the build environment, mark that check **NOT VERIFIED** — never claim a pass. If the browser render is unavailable at all, do the strongest checks possible, label visual verification NOT VERIFIED, and write exactly what could not be inspected.

#### 5.2a Blind-benchmark trial (optional — Step 6 evaluation mode, NOT the default)

Only when the operator explicitly asks for a trial, for a specific brief: build from the normalized brief without seeing the reference visual, freeze the first-run build, and open the reference only for the post-build benchmark audit. Score the frozen build with the 100-point scorecard — business accuracy/content completeness 25, service clarity/conversion 20, visual design/UX 20, responsive design/usability 20, technical quality/maintainability 15 — and test the hard failures (fabricated business info/proof, broken primary CTA, false booking/payment claim, accidental public indexing, materially broken mobile experience): any one zeroes the score to 0/100 and blocks release. Apply the media-sourcing gates (no fictional work photos/testimonials/ratings/credentials; provenance recorded per asset). Full procedure: `docs/qa/blind-benchmark-trial.md`; method: `experiments/05-starpoint-garage/method/README.md` (`experiments/05-starpoint-garage/method/blind-benchmark.md`, `experiments/05-starpoint-garage/method/scorecard-100-point.md`, `experiments/05-starpoint-garage/method/media-sourcing-gates.md`). **PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY: visual isolation was only partial in the source experiment (the reference screenshot was visible in the initial user message), so strict blindness was never established and this is a trial mode, not a proven method; the first trial must record how well isolation actually held.** The trial is explicitly NOT a replacement for the 7+ release threshold — the scorecard informs the operator's verdict and can block release through a hard failure, but it can never grant release. The scorecard was never applied to a finished build under strict blindness and is NOT validated. Never use the benchmark material (`98-benchmark-only/`) as design input, and never copy any website from Starpoint.

### 5.3 What the audits kept catching (learn from them)

- Content trapped invisible by a reveal gate; claims of a Lighthouse score that was only a target, not an audit result; a marquee measurement artefact that looked like horizontal overflow on mobile while screenshots and probes were clean — verify with a real probe at 390px before removing a working element, and record the ambiguity honestly.
- An audit can report `SUCCEEDED` while its attestation field says the latest audit did not come back OK. Treat that as probe-passed, not a fully attested clean audit, until the contradiction is resolved.

## 6. Handover packet (ADES-Muse Step 7)

Deliver: complete source code and project structure; asset inventory with origins, licences/permissions, and original/generated/placeholder status; exact local run/build instructions; required environment variable **names** (never values); working features and any frontend-only or simulated features; verification performed and its results; known limitations, unresolved risks, and every NOT VERIFIED item; ownership, access, and cost notes. Live DNS, TLS, and headers are not claimed as verified from a local preview.

Component documentation follows the Storybook pattern: every core component (§2) documented with all its states. For static projects without a framework, the lightweight form is one internal component-catalogue page doing the same job, labelled as such in the handover.

## 7. Workflow per new website

1. Duplicate the brief template (§1) and fill it in with the owner. Get brief approval.
2. Research 3 live references (Step 2) — use the reference inspector; Firecrawl, Browser-Use, and screenshot-to-code are optional aids only when available and actually run. Write the ban list.
3. Propose 1 creative direction, get approval — it must pass the template-likeness gate (§4) before any contract is written — hero-first: the hero is built and judged first (`docs/hero-patterns.md`). Direction inputs: UI UX Pro Max, Impeccable, TasteSkill.
4. Write the Visual Contract, check with `npm run qa:contract`, get approval.
5. Choose stack and base from §3 / `data/repo-library.json`, check and record licences (§3.3). Before writing a new component, run the Ponytail ladder (§8.1).
6. Set brand-specific design tokens (§2) and pick only the motion layers that serve the contract (§5.1). Name each section's interaction from the §8.4 vocabulary — no unnamed motion. Magic UI and scroll-craft are optional pattern sources, not defaults to install.
7. Build the complete first version (hero first), inspect with §5.2 including the hero gate and the body-patterns checks (`docs/body-patterns.md` §8), fix at most two rounds.
8. Fresh-context critique, then handover with the packet in §6. Release needs the operator's scored verdict ≥ 7.

---

## 8. Minimal-code discipline, direct manipulation, and a motion vocabulary

Added 2026-12-03. Ten skills were verified one by one via GitHub on that date (canonical repo, stars, licence). Result: **1 new Core, 1 already Core, 7 Supporting (6 verified + 1 candidate), 1 Held.** The motion material in §8.3–§8.4 comes from the same source as principles and a naming vocabulary, not from repos — no repo was verified for any component or effect in it.

| # | Name | Canonical repo | ★ | Licence | Status | Main slot |
|---|---|---|---|---|---|---|
| 1 | Ponytail | DietrichGebert/ponytail | 203,813 | MIT | Core | Build (Step 5) — minimal-code ladder |
| 2 | Humanizer | Identity of the video's repo **NOT VERIFIED** — strongest candidate blader/humanizer, see §8.7 | (76,400) | (MIT) | Supporting (candidate) | Direction + Verify — voice check on copy |
| 3 | Anti-Slop | rand/cc-polymath | 194 | MIT | Supporting | Verify (§5) — executable slop detection, third layer |
| 4 | TasteSkill | Leonxlnx/taste-skill | 124,866 | MIT | Already Core | Direction (Step 3) — no new action |
| 5 | Unslop (Cursor) | cursor/plugins (`pstack/skills/unslop`) | 21,189 | MIT per README, no LICENSE file — see §8.7 | Supporting | Direction + Verify — numbered writing rules |
| 6 | Grill Me | mattpocock/skills (`docs/productivity/grill-me.md`) | 338,068 | MIT | Supporting | Brief (Step 1) — clarify vague ideas |
| 7 | Caveman | JuliusBrussee/caveman | 124,509 | Apache-2.0 | Held | — see §8.2 |
| 8 | Trail of Bits skills | trailofbits/skills | 8,622 | **CC BY-SA 4.0** — see §8.7 | Supporting | Verify (Step 6) — selective security audit |
| 9 | Superpowers | obra/superpowers | 331,657 | MIT | Supporting | Brief + Build — brainstorming, plan, TDD, hypothesis-driven debug |
| 10 | Security Audit (Cloudflare) | cloudflare/security-audit-skill — repo verified 2026-12-03 (identity as the video's repo still NOT VERIFIED, see §8.7) | 81,742 | MIT | Supporting | Verify (Step 6) — 6-phase security audit, lightweight form |

Parenthesised figures on row #2 are candidate data, NOT data for the video's repo. Star counts are a snapshot on the verification date, not permanent facts; maintenance status and licence decide, not the number.

### 8.1 The Ponytail ladder (Core)

Before writing code — before adding a dependency, a component, or a new section — stop at the first rung that can carry the load, in order:

1. Does it need to exist?
2. Is it already in the codebase?
3. Can the standard library do it?
4. Is there a native platform feature?
5. Is a dependency already installed?
6. Can it be one line?
7. Only then write the minimum that works, plus one small test if there is logic.

Record the rung used in the project notes. Reuse order for any new component or interaction: (1) the ADES pattern library first, (2) verified library repos (§3), (3) platform standards — only then write your own code. A component that already exists in the pattern library must not be rewritten with small variations. The ladder is not a reason to use a whole template or copy a reference's identity — the licence rule (§3.3) and the ban on copying identity still apply.

### 8.2 How to use the rest, per slot

**Brief — Grill Me + Superpowers brainstorming.** When the owner's idea is still vague, do not fill in the brief template yet: run a round-by-round interview. Each round asks every question whose prerequisites are already answered; never ask about something that depends on an answer not yet heard. One question at a time, waiting for each answer; at most 3 rounds, then the rest becomes marked placeholders. If the brief is already specific, skip it. At direction stage, ask three things one by one before proposing a direction: (1) one-sentence creative thesis, (2) signature element + its justification, (3) one strong interaction per section. A direction proposed without all three is not ready. Brainstorming pairs with it: it explores directions, and records the rejected ones (2–3 alternatives + a one-line reason each) in the project notes — the same discipline as recording rejected effects (§8.5).

**Build — contract-first + TDD + hypothesis-driven debug.** The contract is written and validated **before** the build starts, not alongside it. A build started without a valid contract is a process violation, recorded in the QA report. The implementation plan is written so a context-free junior could execute it. Tests are written first, as the contract plus the QA checklist with its targets filled in; the build then "runs" those tests in Step 6. This turns QA from a final inspection into an initial specification. Each correction round records **hypothesis → render evidence → result**; a round without a written hypothesis is a wasted round. The full Superpowers methodology is **not** adopted — the §7 workflow stays canonical, and its subagent-driven execution is not adopted as-is.

**Anti-slop, third layer + one writing-rules source.** Audit order: Impeccable → hallmark → cc-polymath `detect_slop.py` (slop score 0–100 + specific findings on the final copy). Only the `anti-slop` skill is used (`SKILL.md`, `detect_slop.py`, `clean_slop.py`, text/code/design pattern references) — not the repo's whole 410+ skill collection. **Hard rule: one writing-rules source per project.** Pick Cursor unslop (33 stably-numbered rules, so QA findings can cite rule numbers) **OR** Humanizer/blader (26 patterns based on Wikipedia's "Signs of AI writing"), never both. heydamir/unslop stays the design method, not the writing rules.

**Security, double layer, lightweight and selective.** Static sites have a small attack surface (no backend, no user data), so both repos are used selectively, in lightweight form, never both fully at once without a recorded need. **Trail of Bits** supplies the tools: `supply-chain-risk-auditor` for loaded CDN/npm dependencies, and `static-analysis` patterns (CodeQL, Semgrep, SARIF parsing) for code hygiene. **Cloudflare** supplies the methodology: a 6-phase audit — (1) reconnaissance, (2) coverage-led hunting, (3) candidate validation (a fresh verifier tries to refute each candidate), (4) structured output (`findings.json`, verdicts `confirmed` / `needs_validation` / `rejected`), (5) independent record verification, (6) target-neutral reporting. For static sites use the lightweight form (phases 1–4 on dependencies + forms + external links), only when the project has a surface worth auditing. **Cloudflare was promoted from candidate to Supporting by owner decision 2026-12-03** — the repo is verified; only its identity as the video's repo is still NOT VERIFIED.

**Held — Caveman.** Its value lives in a local proxy/CLI wrapping other CLIs; there is no CLI to wrap here, and the `npx` install + account is operational load outside the §7 flow. The portable part ("say less" ultra-short answers) clashes with the QA evidence §5 demands. Release condition: this system runs on a wrappable CLI, or its own measurement proves "say less" value without harming QA evidence.

**Communication.** Chat answers to the owner are short, no performative preamble — decision, evidence, one next step. QA reports and handovers stay complete (they are documents, not chat).

### 8.3 Direct manipulation — Layer 4 of the motion system (§5.1)

Every motion on the page is a **response** to visitor input — not decoration that runs on its own. If nobody touches, drags, or scrolls, the page is still (except one signature element that has earned its place, and even that is bound to scroll/pointer).

| # | Rule |
|---|---|
| DM-1 | **One strong interaction per section, maximum.** A section may have a reveal plus one main interaction; never stack two "wow" effects in one section. The signature (DM-3) is counted at build level, not per section — see G1. |
| DM-2 | **Every motion is bound to an input** — hover, drag, scroll (scrub), or click — and the input is written in the contract (`motion.interactions[].trigger`). Motion with no clear trigger is decoration and is refused. |
| DM-3 | **One signature element per build, and it must earn its place.** It is written in the contract with a one-sentence `justification`: what does this motion explain that a static layout cannot? Without justification it is not built. |
| DM-4 | **Three-layer fallback, mandatory:** (a) `prefers-reduced-motion` → all motion stops or simplifies, content stays complete; (b) touch (no hover) → hover interactions get a tap/scroll equivalent, no feature works by hover alone; (c) WebGL dead/blocked → static-image fallback (already in schema v2.5 `webgl`). |
| DM-5 | **Interaction must never block the main task.** Booking, price, and contact must be completable without playing a single effect. Motion that delays, hides, or shifts an action control is a defect, not a feature. |
| DM-6 | **No self-running (looping) motion** except an approved signature — and that must pause under reduced motion. |

**Ten portfolio components, mapped to this stack.** Four are candidates to enter the pattern library (none built or verified yet — see the end of this paragraph): **dot matrix reveal** (a dot grid that sharpens into the real image, CSS + GSAP or light 2D canvas), **record wall** (cards/vinyl sliding horizontally on scroll/drag, GSAP pin + scrub — inside the v2.5 budget: at most 1 horizontal section, at most 2 pinned sections), **grid collage** (a portrait cut into a grid of tiles that keep flipping, CSS grid + GSAP hover), **walk-through zoom** (the camera flies into the next section on scroll, GSAP scrub + pin — costs 1 pin from the budget; reduced motion shows the sections statically in sequence). Six are a conditional catalogue, used per project, not library defaults: **liquid distortion**, **particle morph**, **warped grid** (all three contest the **single** WebGL slot per build — the direction stage picks one, records why in the contract, and the losers are **not built**), **rift transition** (at most 1–2 per page, only at a chapter change), **floral scramble** (short text only, ≤1 line; the final text must read in full without waiting, and never for prices, addresses, or facts), **book flip** (card back must be reachable without the flip; never hide a price behind it). **None of the ten has yet been built and verified with recorded interaction in this system — all are design until render evidence exists (§8.8).**

### 8.4 Motion vocabulary — precise briefing language

The brief and the contract name effects exactly, never "cool animation" or "wow effect". Each section of the brief names **one main interaction** in a fixed format: `Section | Effect (exact name from this section) | Trigger (hover/drag/scroll/click) | What this motion explains (1 sentence) | Fallback (reduced-motion/touch/WebGL-dead)`. If there is no effect name, the motion has not been planned yet.

- **Adopted (6):** zoom-through, pop-in, count-up, mask-transition, shape-transition, line-draw. Overshoot is adopted as **easing vocabulary**, not an effect.
- **Conditional (8):** liquid-transition, particles, kinetic-typography, shape-morph, typewriter, flip, liquid-motion, light-sweep — each with its written limit (readability, accessibility, facts, and the single WebGL slot).
- **Rejected as defaults (5):** glitch (always — reads as an error and breaks readability); motion-trail (dead on touch, explains nothing); decorative parallax (only a hero photo, at most ±8% shift, off on touch and reduced motion); decorative burst (only success micro-feedback, once, small, off under reduced motion); impact-shake (only failed form validation, where it already exists). **Hard ban:** GSAP's MorphSVGPlugin is a paid Club plugin — banned by the free/no-API rule. Shape morph is allowed only via manual path interpolation, CSS clip-path, or SMIL; without that, it is not built.

Line draw (#17) is the annotation effect: guide lines are drawn smoothly when active (never appearing suddenly), in a token colour (never a contrasting foreign colour), and labels are contrast-tested at the **brightest point of the photo** — not the average (gate G8, §8.6).

### 8.5 Schema v2.6 (legacy frozen contract — preserved unchanged)

Schema v2.5 is **frozen**. Schema v2.6 is **built** (2026-12-03): it fixes the G1 finding from the first proof run (see §8.6 and `docs/body-patterns.md` §7) and adds the pin entry/exit continuity gate. New fields, all under `motion` — v2.6 adds no top-level field, so the contract still has 32 required top-level fields:

```jsonc
"motion": {
  // ... existing v2.5 fields (patterns, budget, lenis, webgl, cssScrollDriven) ...
  "vocabulary": { "type": "array", "minItems": 1, "uniqueItems": true,
    "items": { "enum": ["zoom-through", "pop-in", "liquid-transition", "count-up",
      "particles", "mask-transition", "kinetic-typography", "shape-morph",
      "shape-transition", "typewriter", "flip", "liquid-motion", "line-draw",
      "overshoot-easing", "light-sweep"] },
    "description": "Only names from this list (§8.4). Decorative parallax, glitch, decorative burst, motion-trail, and impact-shake are NOT in the enum." },
  "interactions": { "type": "array", "minItems": 1,
    "items": { "type": "object", "additionalProperties": false,
      "required": ["section", "effect", "trigger", "purpose", "fallback"],
      "properties": {
        "section":   { "type": "string" },
        "effect":    { "type": "string" },
        "trigger":   { "enum": ["hover", "drag", "scroll", "click"] },
        "purpose":   { "type": "string", "minLength": 10 },
        "fallback":  { "enum": ["static", "tap", "scroll-reveal", "none-if-decorative"] } } },
    "description": "At most 1 strong interaction per section (DM-1), not counting the signature." },
  "signature": { "type": "object", "additionalProperties": false,
    "required": ["section", "effect", "justification", "webgl"],
    "properties": {
      "section":       { "type": "string",
        "description": "The section the signature element lives in. Required so the G1 exclusion is unambiguous and machine-checkable." },
      "effect":        { "type": "string" },
      "justification": { "type": "string", "minLength": 20 },
      "webgl":         { "type": "boolean",
        "description": "true = uses the build's only WebGL slot" } } },
  "rejected": { "type": "array", "minItems": 1,
    "items": { "type": "string", "minLength": 3 },
    "description": "Effects considered then rejected + a one-line reason, as plain strings. Required (at least 1 entry) — it forces the builder to record what was NOT used and why." },
  "budget": {
    // ... v2.5 fields (maxPinnedSections, maxWebGL, maxHorizontalSections) ...
    "maxInteractionsPerSection": { "const": 1 },
    "maxSignatureElements": { "const": 1 } }
}
```

`motion.required` in v2.6 is the 18 v2.5 fields plus `vocabulary`, `interactions`, `signature`, `rejected` (22 fields). The signature's `effect` must be in the build's declared `motion.vocabulary`, and the signature is declared once per build in `motion.signature` — never listed in `motion.interactions[]`. The built page marks the signature element `data-signature` (exactly one).

The v2.6 validator (`scripts/qa-creative-contract-v2.6.mjs`, `npm run qa:v26`) dispatches to v2.5 + this delta (the same pattern as v2.5 dispatching to v2.2–v2.4). New validation rules: (a) every `interactions[].effect` is in the vocabulary enum; (b) at most 1 interaction per section, not counting the signature (declared once per build in `motion.signature`, never listed in `motion.interactions[]`); (c) `signature.webgl: true` at most once and only with `budget.maxWebGL: 1` and only when `motion.webgl.library` is not `"none"`; (d) `rejected` must be non-empty; (e) `signature.justification` is required (minLength 20) — without it, the signature is not built (DM-3).

### 8.6 Gates G1–G8 — legacy v2.6 proof gates (first proof run: see `docs/body-patterns.md` §7)

All gates below are **render gates** (run on the render, like §5.2), not code checks. **Honest status: first proof run done on a finished build (see `docs/body-patterns.md` §7) — G1 FAILED on that run (the gate, not the page), G2/G3 and pin entry/exit continuity needed render evidence at the time, G4–G7 passed on code, G8 passed on contrast (5-second test still owed). G1 (contract side) and pin entry/exit continuity are built in v2.6; G2–G8 stay candidates.**

| Gate | How measured | Pass if |
|---|---|---|
| **G1 — One interaction per section** | Count from the rendered DOM: per section, every element with a "wow" interaction handler (not functional controls like buttons/accordions), EXCLUDING the one element declared as `motion.signature` in the contract and marked `data-signature` in the page. The contract-side count is machine-checked: `motion.interactions[]` holds at most 1 entry per section, and the signature is never listed there. | ≤1 per section, not counting the signature. |
| **G2 — Interaction really responds to input** | Drive live (Playwright pattern): hover/drag/scroll/click each declared interaction, record the visual state change (before/after screenshots + property values). | Every declared interaction produces a recorded visual change. |
| **G3 — Interaction does not block the task** | Run the task test (find a price → book → check the closed day) without playing any effect, then again while playing them. | Task time and success do not materially worsen; action controls are never covered or shifted by an effect. |
| **G4 — Reduced motion** | Render with `prefers-reduced-motion: reduce` (extends the existing v2.5 Lenis check to all motion). | All motion stops or simplifies; **all content and all interactions remain usable** in the static version. |
| **G5 — Touch (no hover)** | Render + drive with coarse-pointer/touch emulation. | No feature works by hover alone; every hover interaction has a recorded tap/scroll equivalent. |
| **G6 — WebGL dead** | Render with WebGL disabled + `file://` (already in v2.5 QA). | Static-image fallback shows, 0 JS errors, layout intact. |
| **G7 — One component family** | Compare tokens across rendered sections (radius, border weight, hover style, type scale, image treatment), screenshots side by side. | All sections use the same tokens (§2, one component system, one icon set); deviations are recorded with a reason. Manual + checklist gate. |
| **G8 — Annotation readable (line-draw)** | For each annotation on a photo: screenshot the label at the photo's brightest point, measure label contrast; check the guide line (subtle, one token colour). | Label contrast ≥ 4.5:1 at the brightest point; subtle guide line; Worked values for "subtle": 2.5px / .85 opacity (≈2.1px effective) — see `docs/body-patterns.md` §4 E7. A new viewer spots the annotation within 1 second (5-second test). |

The pin entry/exit continuity gate (v2.6, check (20) in `qa-commercial`): for every `[data-pin]` element, record the document top (`getBoundingClientRect().top + scrollY`) of the element following the pin at every 400px scroll step (1440px); report any step-to-step jump > 2px, or any pre/post-exit median shift > 2px, as a failure. (The v2.5 gates cannot catch it: the jump is a `position:fixed` toggle, so CLS stays 0 and overflow stays 0.) (The pinned-hero trap — a pin combined with a tween that moves the element toward an edge — is a hero-patterns rule: see `docs/hero-patterns.md` §4(f).) Pins must be created in document order — a pin created out of order teleported its section 975px at pin start and left a ~750px void at pin end on the v2.5 test build.

### 8.7 Verification and licence notes

- **URL corrections.** `Leonxnx/taste-skill` **does not exist** — the canonical repo is `Leonxlnx/taste-skill` (one extra `l`), already Core. `JuliusBruseec/caveman` **does not exist** — the canonical repo is `JuliusBrussee/caveman` (ending `-see`, not `-seec`).
- **TasteSkill — no new action.** Already Core; this source only confirms that choice and corrects the URL.
- **Trail of Bits is CC BY-SA 4.0** — the only non-permissive licence in this set, verified from the `LICENSE` file. Adapting skill text requires **attribution + sharing under the same licence**; using it as a pattern/reference with attribution recorded in the project notes is the safe route. Never copy verbatim without a share-alike note.
- **Unslop (Cursor `plugins`): MIT by README statement only, no `LICENSE` file.** The root README states "MIT", but there is no `LICENSE` file in the repo root. The README statement is accepted as the licence; before copying verbatim beyond the pattern, check the per-plugin licence file if one exists.
- **Humanizer — video repo NOT VERIFIED.** The repo was never captured from the source videos; no URL was legible. Strongest candidate found by GitHub search: `blader/humanizer` — ★76,400, MIT (file `LICENSE`, copyright (c) 2025 Siqi Chen), "Agent skill that removes signs of AI-generated writing from text", 26 patterns based on Wikipedia's "Signs of AI writing". **Release condition: the owner supplies the exact link.** Until then, cite no repo as the video's Humanizer repo.
- **Security Audit (Cloudflare) — repo verified; video identity NOT VERIFIED.** The repo was never captured from the source videos; no URL was legible. The repo verified by GitHub search: `cloudflare/security-audit-skill` — ★81,742, MIT (file `LICENSE`, copyright (c) 2025–2026 Cloudflare, Inc.), 6-phase audit with verdicts `confirmed` / `needs_validation` / `rejected`. Community forks (`preventor-sec/security-audit-skill`, `iamrudhresh/cloudflare-security-audit-skill`) support the identification. **Promoted from candidate to Supporting by owner decision 2026-12-03.** What remains NOT VERIFIED is only its identity as the video's repo — do not cite this repo as the "Security Audit video repo" until the owner supplies the exact link.
- **Claims that are NOT facts.** The "~65% token savings" figure for Caveman is a **source-video claim, not a verified fact** — never quote it in any handover until this system measures it itself (the repo README only claims "1.4 to 2.4× cheaper", with examples 63 → 20 tokens and 397 → 76 tokens for one test run). The Ponytail README benchmark numbers ("-53% code, -41% time, -26% cost, -45% tokens", "98% risky logic ships with a test vs 68%") are **the repo's own claims from its internal benchmark** (39 tasks) — not independently verified, never use them as targets. The "judges preferred Humanizer's rewrite 16 times out of 16" claim is the candidate repo's README claim, not verification.
- **Portability.** All skills above are Claude Code / Codex / Cursor plugin formats (`SKILL.md`, plugin marketplaces). This system runs in a different agent — adoption is **adaptation of the text/pattern into playbook rules**, not a plugin install. Partial exceptions: Ponytail explicitly supports "any other agent" by copying `AGENTS.md` / `skills/ponytail/SKILL.md`; cc-polymath ships a Python script that runs locally as-is. For every repo the licence rule (§3.3) still applies — check the licence before copying verbatim, record the source, never copy another repo's identity.

### 8.8 Generic test plan — what can be tested on an existing build, without changing it

First proof run done 2026-12-03 — see `docs/body-patterns.md` §7 and `data/verdicts.md` pair 19. The table below records what has run and what has not; no item recorded here as "not run" may be claimed otherwise in any handover.

| Item | What can be tested without changing the build | Status |
|---|---|---|
| Ponytail ladder | Audit the build's existing components against the 7 rungs: record which rung holds each component (no refactor) | **Run 2026-12-03** — audited on the finished build (see `docs/body-patterns.md` §7) |
| Grill Me | Ask the 3 direction-stage questions retrospectively against the build's direction (thesis, signature, interaction per section) — no page change | **Planned** — not run |
| Superpowers plan/TDD | Write the contract + QA-gate targets for the build as an initial specification, then "run" them against the existing build; record correction rounds with written hypotheses | **Planned** — not run |
| Anti-Slop `detect_slop.py` | Run the script on the final copy (headline, sections, FAQ) — read-only, score + findings recorded as-is | **Run 2026-12-03** — 0/100 on the build, with a 100/100 control (see `docs/body-patterns.md` §6 P5) |
| Unslop Cursor | Audit the copy against the 33 numbered rules; findings cite rule numbers. Pick this OR Humanizer as the one writing-rules source (§8.2) | **Run 2026-12-03** — applied as the one writing-rules source (see `docs/body-patterns.md` §6 P5) |
| Humanizer (candidate) | Voice-check the copy with the 26 candidate patterns — only if chosen as the one writing-rules source, never together with Unslop | **Not run** — Unslop Cursor was the one source on the proof run (2026-12-03); Humanizer stays a candidate |
| Trail of Bits | Audit the loaded CDN/npm dependencies with the `supply-chain-risk-auditor` pattern (lightweight form) | **Planned** — not run |
| Security Audit | Apply Cloudflare phases 1–4 to dependencies + forms + external links; 3-level verdicts | **Run 2026-12-03** — first worked example on a finished build (`esc()` fix; 7 candidates checked and rejected; see `docs/body-patterns.md` §6 P5) |
| Motion vocabulary | Rename the build's existing motion with the exact §8.4 names (e.g. count-up prices, pop-in badges) — renaming, not changes | **Run 2026-12-03** — renamed on the finished build (see `docs/body-patterns.md` §7) |
| Direct Manipulation DM-1–DM-6 | Run G1–G8 (§8.6) on the existing render — read-only, no page change | **Run 2026-12-03** — see `docs/body-patterns.md` §7 and §8.6 |
| Video-2 components | Evaluate dot matrix reveal, record wall, grid collage, walk-through zoom as additional interactions — evaluation only; installing any of them needs a direction + separate approval | **Planned** — nothing built or verified with recorded interaction |
| Caveman | — | **Not applied.** Held (§8.2) |
| TasteSkill | — | **No new action.** Already Core; confirmation only |

The value of this set for a finished project is mostly **language and filters** — exact names for motion that already exists, a ladder for auditing components that already exist, and gates G1–G8 for testing interactions that already exist — not new components to install. No repo, pattern, or gate recorded here as "not run" may be claimed otherwise in any handover.
---

*Portable Playbook — pure version: only variables that directly change output quality. Library data: `data/repo-library.json` (23 Core entries), stars verified 2026-12-02 (unslop and Ponytail 2026-12-03). Re-verify the library periodically: stars, maintenance status, and licences change.*


### 8.9 Schema v2.7 — task-led motion (canonical for new projects)

Visual Contract v2.7 preserves the existing 32 top-level fields and the v2.2–v2.6 visual, content, contrast, imagery, proof, density and responsive gates. It does **not** weaken the visual-quality standard. It corrects the motion policy: a build is no longer required to animate.

New required motion fields:

- `motion.mode`: exactly `none` or `selective`.
- `motion.rationale`: at least 20 characters explaining why that amount of motion serves the visitor's task.

The existing motion object remains the declaration surface. Its patterns, vocabulary and interactions arrays may be empty. Spring easing, persistent motion, stateful widget and hover/transition minima are optional; if a threshold is explicitly declared, QA measures it. The signature is `null` when none is selected. The signature and interaction budgets accept zero or one.

**Mode none.** Use `library: "none"`, `files: []`, zero hero load-in, reveals and parallax, empty motion patterns/vocabulary/interactions, an empty spring array, `signature: null`, no persistent motion declaration, zero motion budgets, Lenis disabled, WebGL `none`, and CSS scroll-driven motion disabled. `hero.handoff.kind` is `none` or `static-proof`. The contract validator checks that the page has no scrub/pin/horizontal/WebGL/signature markers; rendered site QA also checks the settled browser has no running animations.

**Mode selective.** Declare only effects that reduce visitor effort or clarify a real sequence/state. Every selected motion pattern must exist in `data/patterns/`; every selected scrub or pin is measured from the render. Unselected scrub, pin and pin-continuity checks are recorded **NOT_APPLICABLE**, not counted as failures. If a pin is selected, the existing v2.6 continuity measurement remains in force. A marquee/ticker requires a matching persistent-motion declaration; a static proof handoff is checked as a static element.

Run the contract gate with `npm.cmd run qa:v27 -- <path/to/visual-contract.json>`; `npm.cmd run qa:v27:fixture` checks the canonical no-motion fixture. Run `qa-site.mjs` and `qa-commercial.mjs` on the rendered site; use `npm.cmd run qa:v26` only for existing v2.6 contracts. v2.6 and earlier validators remain frozen and unchanged.
