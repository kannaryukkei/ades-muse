# ADES Playbook (portable)

A repeatable working method for building sellable websites, written so **any AI** can run it — not just the agent that first wrote it. It is a companion to `ADES.md` in [ades-muse](https://github.com/kannaryukkei/ades-muse). If this file and `ADES.md` conflict, `ADES.md` wins.

This file contains only variables that directly change the quality of the output website: the brief, the Visual Contract fields, the repo library, the motion catalogue, the QA gates, the critique, and the handover. Nothing in here is tied to one business, one demo, or one agent.

## How to use this file with ADES-Muse

ADES-Muse has 7 mandatory components. This Playbook maps onto them; nothing here replaces them.

| ADES-Muse component | Where it lives in the repo | What this Playbook adds |
|---|---|---|
| 1. Brief + intake | `PROJECT_BRIEF.md` | §1 — a copy-ready brief template (five-line summary, fact table, evidence labels) |
| 2. Visual Contract | `schemas/visual-contract.schema.json` (v1.2) and `schemas/visual-contract-v2.schema.json` (v2), per-project `visual-contract.json` | §2 — design tokens, source truth, stance, consequential decisions, predictions, ban list, and motion discipline |
| 3. One builder | The operator's AI of choice | §3 — the repo library: what the builder may draw on, and the licence rule before reuse |
| 4. Reference inspector | `scripts/reference-inspector.mjs` | §4 — how to use references: what to steal, avoid, and ban |
| 5. Rendered QA | `scripts/qa-site.mjs`, `scripts/qa-commercial.mjs`, `scripts/qa-creative-contract.mjs` | §5 — the QA checklist in Playwright terms, plus the two-round correction limit |
| 6. Fresh-context critique | A process step in `ADES.md` | §5 — the anti-slop passes: the unslop 9-pass redline during build, then Impeccable, then hallmark as critique lenses |
| 7. Handover packet | A process step in `ADES.md` | §6 — the handover contents and the NOT VERIFIED rule |

The ADES-Muse workflow is Step 1 Brief → Step 2 Look at real websites → Step 3 One direction → Step 4 Visual Contract → Step 5 Build → Step 6 Render and verify → Step 7 Handover. Release needs the operator's scored verdict of **7 or higher** ("would I show this to a paying client?"), recorded in the handover packet. Public release is a separate, explicit authorisation.

Evidence vocabulary, used everywhere: **VERIFIED** (checked in a render, a live browser, or a tool run, with evidence cited) / **USER-PROVIDED** (supplied by the operator or client, taken as given) / **INFERRED** (reasoned judgement, labelled as such) / **NOT VERIFIED** (not checked, or checked and inconclusive — stated, never hidden). **Never claim rendered QA passed without a render.**

## 1. Brief template — fill it in before building

Copy this for every project. An incomplete brief is the number-one cause of a generic website.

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

Do not start from a blank page when a maintained base fits. The machine-readable library is `data/repo-library.json` (22 Core entries, stars verified 2026-12-02; unslop verified 2026-12-03). It contains only repos whose pattern, component, or check directly changes the built website or its QA verdict. Repos that only support the process, only promote the finished site, or could not be verified are excluded — they are not listed here. Read the library before choosing a stack. Star counts are a snapshot on the verification date, not permanent facts.

### 3.1 Core library — select by need, not as a bundle

The Core label means an entry is eligible for use when its stated need exists; it does **not** mean every project installs or invokes it. Tailwind CSS is a styling option; shadcn/ui and Radix are for projects that need a component system; Lucide is the preferred icon set when icons are needed; GSAP is a real library only when deliberately loaded and licensed, otherwise a motion reference; Lighthouse is an audit standard, not a runtime library. The project brief and simplest-suitable-stack rule decide what is actually used.

### 3.2 How to choose a stack (ADES-Muse Step 5)

- **Simple content-led site, one page, one action:** static HTML/CSS/JS, with no framework or styling dependency unless one solves a demonstrated need. Tailwind is optional, not mandatory.
- **Many pages, repeated components, or room to grow:** consider a framework such as Next.js; add Tailwind and at most one component system only if the project benefits from them.
- **Accounts, database, payments, or real data:** add a backend only for that need. Never build a backend for a feature that does not exist yet.
- State the choice and its trade-off briefly in the project notes.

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

Then write **one** direction (Step 3): a thesis in one sentence, visual identity, composition (a named hero treatment and one visual idea per major section), image approach, responsive approach, and interaction approach. Run the **anti-default review** on the draft: what would the model produce for a similar generic prompt? If the draft overlaps with that generic answer, revise it and write down what changed. Name **one justified aesthetic risk** and **one signature element** — one of each, both in the contract. Inputs for direction: UI UX Pro Max (tokens), Impeccable (design vocabulary), TasteSkill (art direction from reference images). Hero-first: build and judge the hero before the rest of the page — the hero patterns, photo-treatment checklist, and composition decision tree live in `docs/hero-patterns.md`, with the hero QA gate in §5.2. The HERO FORCE gate (five yes/no checks, `docs/hero-patterns.md` §3) runs with it — it measures hero strength, not just absence of defects. The contract is written in `visual-contract.json` against the schema matching its `schemaVersion`: v1.2 uses `schemas/visual-contract.schema.json`; v2 uses `schemas/visual-contract-v2.schema.json`. `scripts/qa-creative-contract.mjs` dispatches by version and `npm run qa:contract` checks either format before anyone builds from it.

## 5. Motion catalogue and QA (ADES-Muse Steps 5–6)

### 5.1 Motion catalogue — three layers

Motion is part of the product, planned from the start, not patched on at the end. Pick what fits the project; do not install all of it blindly.

- **Layer 1 — navigation and frame:** scroll progress bar; header that changes on scroll, plus scrollspy for the active menu item; back-to-top button after enough scrolling.
- **Layer 2 — content entering:** staggered hero entry (headline, subheadline, buttons, then visual); drawn headline underline, floating badge, light hero-photo parallax; staggered scroll reveal per section.
- **Layer 3 — micro-interactions:** service cards lift on hover with the icon rotating or shifting; gallery zoom and 3D tilt with captions sliding in; price and statistic count-up / tween on first sight; testimonial stars popping one by one; booking choices bouncing on selection with a check on the active choice; order summary flashing on change with the total tweening between values; primary button pulsing softly only when the form is valid; failed validation shaking with focus moving to the empty field and a clear error message; FAQ opening and closing smoothly; short confirmation toast when a service is picked from a card.

**Hard rule: content must be visible by default.** Reveals use transform-only movement and must never gate content behind permanent `opacity: 0` — content trapped invisible is a failure, not an animation. If JavaScript fails, everything must still read. And never use a `from()` entrance with `immediateRender: false` behind a scroll trigger: the element is already visible when the trigger fires, then jumps to hidden and animates back — that is a glitch, not an entrance (`docs/body-patterns.md` §5 F1). An entrance must start hidden — from CSS or from init — never from a trigger (F2). Load entrances live in CSS, not in end-of-body script (F3).

**Motion budget (Visual Contract v1.2; retained as a binding discipline for v2 builds):** declare the library (`gsap` local, `css-only`, `vanilla-js`, or `none`), the local files it loads, hero load-in in milliseconds (at most 1200), the number of scroll reveals, parallax drift in percent (at most 10, centred, with an oversize margin covering it), and a reduced-motion guard that must exist in the built page. Motion not in the contract is motion the operator never approved. **Reduced motion is mandatory:** all animation stops or simplifies under `prefers-reduced-motion`. No exceptions. Motion must serve comprehension, trust, or conversion; animation that blocks reading, blocks clicks, or shifts layout is removed. Test on mobile — tilt and parallax that feel good on desktop are often too much on touch; reduce or disable on small screens.

Motion sources: Magic UI (animated components), scroll-craft (scroll-driven patterns), Motion (successor to Framer Motion), react-bits and emilkowalski/skills (patterns — the code that runs stays CSS + IntersectionObserver in static builds).

### 5.2 QA checklist — run on the render, not the code

Run `npm run qa` (commercial gates first in `scripts/qa-commercial.mjs`, then technical gates in `scripts/qa-site.mjs`). The commercial gates check: hero evidence text is present in the render; hero element count is within the contract's crowding budget at 1440px and 390px; every section's visible word count is within the contract's cap; the primary CTA appears in the hero; the hero contains a visual. The hero gate (`docs/hero-patterns.md` §3) runs with the commercial gates: photo-treatment checklist, one dominant element, the 5-second test, and the template check — a failed hero gate is a failed QA run, not a note. The body-patterns checks (`docs/body-patterns.md` §8) run with the render QA: a section that flashes on entry fails; an annotation label below 4.5:1 at the photo's brightest point fails; a leader that does not touch its label fails; a hover state below 4.5:1 fails; a carousel button that does not work by mouse click fails; the last gallery figure not fully visible fails. The HERO FORCE gate runs with it (pass = F1 mandatory + ≥4/5); a self-scored pass does not count — only the owner verdict ratifies it. The technical gates check at 320, 390, 768, 1024, 1280, 1440, and 1920px: horizontal overflow, console errors, failed requests, unexpected external requests; every image actually loaded; contrast from **computed styles as rendered**; layout rules from computed geometry (minimum side gutter, no text overlap, touch targets ≥ 44px, line-length caps, heading scale ratio); an axe-core run (a floor, never a verdict); golden screenshots and aria snapshots at 390 and 1440; functional edge states driven live (empty submit, invalid input, same-day deadline, multi-item totals). **The page's own claims are the oracle** — if the hero says the shop is closed today, the form must refuse a same-day pickup.

Then take the **fresh-context critique**: one pass from a non-author agent, one rotating lens (composition and hierarchy; typography and spacing; imagery and crop; interaction and motion), with screenshot evidence for every finding. Run the unslop 9-pass redline on the render first (audit → five-line direction → spacing, color, icons, copy, type, layout, details, visuals, motion → checklist + template check; no paid image generation, no Higgsfield — the visuals pass uses licensed real photos or code-built previews only). Then the anti-slop double pass: Impeccable audit against the ban list on the render, then hallmark as the second pass.

**Convergence** means two consecutive clean sweeps — a QA run and a critique pass with no new MAJOR or CRITICAL finding. **At most two correction rounds.** Fix only evidenced defects, from observed evidence. Then the operator decides: accept, redirect, or stop.

Tool-assisted QA: Browser-Use clicks the primary flow end to end on the project's own preview; Firecrawl scrapes the rendered page and the machine-readable text, prices, and contacts must match the approved brief. If a tool is not available in the build environment, mark that check **NOT VERIFIED** — never claim a pass. If the browser render is unavailable at all, do the strongest checks possible, label visual verification NOT VERIFIED, and write exactly what could not be inspected.

### 5.3 What the audits kept catching (learn from them)

- Content trapped invisible by a reveal gate; claims of a Lighthouse score that was only a target, not an audit result; a marquee measurement artefact that looked like horizontal overflow on mobile while screenshots and probes were clean — verify with a real probe at 390px before removing a working element, and record the ambiguity honestly.
- An audit can report `SUCCEEDED` while its attestation field says the latest audit did not come back OK. Treat that as probe-passed, not a fully attested clean audit, until the contradiction is resolved.

## 6. Handover packet (ADES-Muse Step 7)

Deliver: complete source code and project structure; asset inventory with origins, licences/permissions, and original/generated/placeholder status; exact local run/build instructions; required environment variable **names** (never values); working features and any frontend-only or simulated features; verification performed and its results; known limitations, unresolved risks, and every NOT VERIFIED item; ownership, access, and cost notes. Live DNS, TLS, and headers are not claimed as verified from a local preview.

Component documentation follows the Storybook pattern: every core component (§2) documented with all its states. For static projects without a framework, the lightweight form is one internal component-catalogue page doing the same job, labelled as such in the handover.

## 7. Workflow per new website

1. Duplicate the brief template (§1) and fill it in with the owner. Get brief approval.
2. Research 3 live references (Step 2) — use the reference inspector; Firecrawl, Browser-Use, and screenshot-to-code are optional aids only when available and actually run. Write the ban list.
3. Propose 1 creative direction, get approval — hero-first: the hero is built and judged first (`docs/hero-patterns.md`). Direction inputs: UI UX Pro Max, Impeccable, TasteSkill.
4. Write the Visual Contract, check with `npm run qa:contract`, get approval.
5. Choose stack and base from §3 / `data/repo-library.json`, check and record licences (§3.3).
6. Set brand-specific design tokens (§2) and pick only the motion layers that serve the contract (§5.1). Magic UI and scroll-craft are optional pattern sources, not defaults to install.
7. Build the complete first version (hero first), inspect with §5.2 including the hero gate and the body-patterns checks (`docs/body-patterns.md` §8), fix at most two rounds.
8. Fresh-context critique, then handover with the packet in §6. Release needs the operator's scored verdict ≥ 7.

---

*Portable Playbook — pure version: only variables that directly change output quality. Library data: `data/repo-library.json` (22 Core entries), stars verified 2026-12-02 (unslop 2026-12-03). Re-verify the library periodically: stars, maintenance status, and licences change.*
