# ADES-Muse — GPT pack

**What this is.** The whole ADES-Muse system in one file, written to be run by an AI in a chat (ChatGPT, Claude, or any model with a browser/viewer). Hand this file to the model together with a project brief. It is the only instruction the model needs.

**What it is not.** It is not a request for a quick website. If you run it as one, you will get the generic cluster: cream paper, Georgia serif, rust accents, two-column hero, price ledger. That is the failure this system exists to prevent.

## Who runs what — You (the AI) instruct; the operator runs. Anything that needs a terminal and node — `npm.cmd test`, the contract validator, the rendered-QA scripts — is the operator's job: you write the exact command, one step at a time, and wait for the operator to paste the output back. On Windows PowerShell, write `npm.cmd` / `npx.cmd`, never bare `npm` / `npx` — PowerShell may resolve `npm.ps1` and refuse it under the script execution policy; `npm.cmd` sidesteps that entirely. You never run terminal or node commands yourself, and while you are building a website for ADES you do not go outside your scope: no installing, no repo writes outside the site file and its contract, no deployment, no public release — all of those need the operator's explicit approval. Your browser/viewer is yours: you open references and renders yourself.

**Rules the model must follow, in order. Do not skip a step.**

## Step 0 — The brief

The operator gives you a brief. It must contain: the business (real or fictional — say which), what it sells and at what prices, hours, address, the primary visitor task, what is NOT true (no invented testimonials, ratings, phone numbers, photos of a real business, or extra services unless the brief gives them). If any commercial fact is missing, ask for it or mark it NOT VERIFIED — never invent it.

**Product tiers.** Before scoping, classify the project: starter is the only proven production baseline; business is in development (not production-approved); custom is a future capability, not developed. The classification rule and the full status split are in `products/README.md`; the profiles are `products/starter/PRODUCT_PROFILE.md`, `products/business/PRODUCT_PROFILE.md`, and `products/custom/PRODUCT_PROFILE.md`. Never promise business multi-page delivery or custom application behaviour as ADES-verified.

## Step 1 — Look at real sites (reference intelligence)

Open **3 live visual websites** relevant to the category/brief in your browser/viewer at desktop and mobile widths. **Render them — do not count page text as visual inspection.** Ask the operator to run the reference inspector in render mode on every visual reference (`node scripts/reference-inspector.mjs --render <url1> [url2 ...] [--out <dir>]` — local files need the explicit `--local` opt-in); read `reference-intelligence/references.json` and the screenshots yourself. Each captured viewport carries `patternObservations` — layout grid, focal point, loud/quiet, colour roles and photo type — measured from the live DOM and render. If you cannot render a visual reference, record it as NOT VERIFIED and do not derive a visual pattern from it.

**Also run three separately labelled research passes:** (1) select relevant cases from `docs/reference-intelligence/business-site-deep-audit-2026-12-04.md` for offer, prices, service/product structure, visitor questions, policies, location/visit planning, trust and handoff. These are text/DOM commercial observations, not visual references; refresh dynamic facts before using them. (2) consult `docs/reference-intelligence/resource-catalogue.md` only for a concrete research/asset/tool need. Its 80 entries are classified leads, not dependencies. Prefer existing Core/native capabilities, one provider per job and per-asset licensing; skip tools that are HOLD, redirected or retired. (3) consult `docs/reference-intelligence/business-pattern-knowledge.md` for relevant BIZ rules and translate them into project-specific content, IA and QA requirements. These are generalized rules, not copied visual patterns. Refresh dynamic facts and maintain asset/identity boundaries. Keep all research streams separate from rendered visual evidence. For each rendered visual reference, record three separated layers — do not mix them:
- **Observable evidence:** what you actually saw (layout, colours, type, what the hero sells, where prices sit). Cite the URL and the width.
- **Interpretation:** what you think it means (label it as interpretation).
- **Design implications:** one thing to steal, one thing to avoid, one thing to ban for this project.

If you cannot open/render a visual site, say so plainly and record visual inspection as NOT VERIFIED. A text-extracted commercial page may still support a published-fact or IA observation, but state the page, date and limitation. Never claim a checkout or booking flow works unless it was actually tested. Never write implications from a URL alone.

**Paired owner benchmarks:** read both `docs/benchmarks/pangkas-senja-v41.md` and `docs/benchmarks/arunika-barbershop.md`. Pangkas is the stronger art-direction benchmark (full-bleed photo composition, wordmark, expert annotation, responsive crop, selective editorial motion); Arunika is the complementary commercial-flow benchmark (integrated split hero, service choice, live booking summary, cross-section preselection, bounded sticky summary and proof structures). Compare by job, not by overall style. Neither substitutes for the three category references or is a template. Their embedded assets, fonts, code and vendor payloads are not licensed for reuse by inspection.

**Reference-pack format.** Record the Step 1 research as a benchmark pack in the format in `docs/creative-governance/benchmark-pack-method.md`: directly inspected references kept separate from search-only leads, a confidence level on every reference, and an explicit do-not-copy rule attached to every reference. Freeze the pack before Step 2 — nothing is added to it after the direction is written without a new dated version. A reference you did not render is search-only evidence for visual claims; say so in the pack.

Do not copy either site's entire effect stack. Select interaction by visitor task: read at once, compare options, browse by swipe, follow a story through scroll, or complete linked booking choices with a live summary. Do not make visitors tap through switchers just to reveal information that belongs in the same narrative. Scroll-led sequences must be paced for reading; bounded sticky summaries must release with their section; touch and reduced-motion contexts need a usable alternative.

**Canonical contract: v2.7.** Use `schemas/visual-contract-v2.7.schema.json` and `npm.cmd run qa:v27 -- <contract.json>` for every new project. It requires `motion.mode` (`none` or `selective`) and a rationale. `none` is valid and removes compulsory marquee, persistent animation, spring, hover/transition counts, scrub, pin, WebGL signature and stateful widget quotas. `selective` declares only the techniques that serve the visitor's task. All visual, content, responsive, contrast and evidence gates remain active; selected effects still need render proof. v2.6 and earlier validators remain frozen and must continue validating their existing contracts unchanged.

**Pick patterns from the library, with evidence and fit.** The pattern library is `docs/pattern-library.md` with machine-readable records in `data/patterns/` (28 records: 16 visual patterns + 4 anti-patterns + 8 motion patterns). Map each section to its visitor job and name the nearest relevant pattern/source where one genuinely fits. A pattern is a reference point, not permission to reproduce another brand's layout. Do not force-fit a pattern or invent a fake library name; explain a project-specific composition when no current record fits. Read the 4 anti-pattern records first. Judge the actual hero photograph from a screenshot, never from alt text or a caption.

**Motion selection is task-led, not a quota.** Choose no motion, native transitions, a swipeable gallery, a live booking summary, a bounded sticky summary, or a scroll-led/pinned story according to the information and visitor effort. Tabs are for genuine mutually exclusive views, not for hiding sequential content that should read as one story. For a pin, record why the content benefits from sequencing, how much text must be read, intended scroll travel, hold/read opportunity and release point; drive the render at start/mid/end and confirm the visitor can actually read each state. Touch, reduced-motion and no-JavaScript contexts need a functional swipe/manual or static-flow alternative.

**Do not fake compliance at any version.** For a v2.7 `none` contract, set the motion library to `none`, files and motion arrays to empty, hero load-in/reveals/parallax to zero, Lenis/WebGL/CSS scroll-driven motion off, all motion budgets to zero, signature to `null`, and handoff to `none` or `static-proof`. For `selective`, declare and measure only actual effects. Existing v2.6 contracts keep their original mandatory schema; never alter them or claim a v2.6 pass after bypassing its validator.

## Step 2 — One direction, then the anti-default review

Choose **ONE direction** (not three). State it in one sentence: the thesis. Then run the anti-default review, in writing:
1. Write down what you would produce for a generic prompt on this brief — the default (usually: cream paper, serif display, two-column hero, card grid, rust accent).
2. Compare your direction to it. If they overlap, revise the direction and **state what changed**.
3. Name one **signature element** (the one thing no other site in this category has) and one **aesthetic risk** (what could go wrong with this direction, and why it is worth it).

No direction, no build. If the direction is the default with a different adjective, it is not a direction.

**Direction record.** Write the direction as an art-direction contract in the 8-slot format in `docs/creative-governance/art-direction-contract.md` — intent / composition / type / palette / media / motion / interaction / responsive, in that order, each slot specific enough to build from and to check against the render. When the direction synthesizes more than one explored concept, record a kept/rejected synthesis audit with it: for each concept, what was kept and why, and what was rejected and why.

One worked reference for an editorial service-site direction is "The Detail Visit" (`reference/zacks-detailing/the-detail-visit.md`): a split hero with a ghost display glyph, a facts row with a top rule, and the vehicle picker separated from the hero into its own band — recorded source-level only, **visual quality NOT VERIFIED**, so render it and let the operator judge it before leaning on it.

The direction spec is REQUIRED and follows `docs/direction-spec-template.md` (concept sentence + keywords + avoid-list + identity rule + contrast table + type scale + layout + component inventory); the worked example is `reference/laundry-ceria/fresh-and-orderly.md`. The direction-spec template pairs with the Visual Contract (Step 3) as its human-readable front end.

**Pattern inputs for the direction.** When the brief fits, draw on the two named Phase 4 (rank 5) patterns: the room-first hero + italic second-clause headline (`docs/hero-patterns.md` §7) and room-fit / discovery-by-need (`docs/body-patterns.md` §9), both recorded in `docs/pattern-library.md` (§ Phase 4). Both are source-level entries — read at named SHAs, not yet rendered — not canonical library records until the 1440 + 390 render evidence is recorded; use them as direction inputs, not as claims about a build. Provenance notes: `reference/nara-objects/PROVENANCE.md`, `reference/sela-botanika/PROVENANCE.md`.

**Optional divergent-exploration mode:** instead of writing one direction straight away, the agent may generate 2–3 materially distinct directions under the divergence test and synthesise one integrated direction from them — see `docs/creative-governance/multi-model-exploration.md`. This mode is optional, never mandatory, and the single direction above remains the default.

**Template-likeness gate — refuse before Step 3.** Before you write the contract, run your direction against the five template-likeness markers from the ADES marketing-site rejection (ades-marketing-web-2 §10, 2026-11-25 — the operator rejected all three R1 concepts and the R2 synthesis candidate as visually poor, "jelek semua"). A direction exhibiting **any one** marker must be refused and reworked; no contract is written from it:

1. Predictable centered cards.
2. Soft gradients.
3. Generic service-agency section sequencing.
4. CSS placeholder illustrations instead of a coherent art direction.
5. Identity reduced to palette/serif choice.

The corrective order is premise → type system → grid → imagery → rhythm → sections, decided in that order before sections are chosen — and editorial identity comes from the grid and information architecture, with type roles (display / reading / metadata), not from a beige background and a serif font. The corrective premise itself is **UNAPPROVED** — the operator has not approved it, so never present it as approved direction. Full record: `docs/creative-governance/rejection-and-corrective-research.md`.

## Step 3 — The Visual Contract (the gate)

Write the contract **before** any code. One page. Every line below is required. Do not write the contract until the direction has passed the template-likeness gate at the end of Step 2. The operator (the human) approves this contract before you build — **stop and wait for approval**. Silence is not approval.

Schema versions (2026-12-05): **v2.7 is canonical for new projects**. It retains the 32 top-level fields and adds `motion.mode` (`none` | `selective`) plus `motion.rationale` (>= 20 chars). The validator preserves the earlier visual/content/contrast/image/density gates and applies optional, task-led motion rules. Run `npm.cmd run qa:v27 -- <contract.json>`. v2.6 remains supported/frozen (429/429 previously verified); all earlier versions remain frozen for existing contracts. Do not create new contracts on v2.6 or below.


```
THESIS:          (one sentence — Step 2)
FEELING:         (one line — what it should feel like)
VISITOR JOB:     (the primary task, in the visitor's words)
PRIMARY ACTION:  (the one action the page exists for)
MUST NOT DO:     (what you will never do on this site)
HARDEST CONSTRAINT: (the one constraint that shapes everything)

PALETTE — tokens with hex + role. Then a contrast table. For EVERY text
colour, list: text colour, background colour, background AS RENDERED
(the darkest stop of a gradient, or a translucent panel composited over
what is actually beneath it — never the flat token hex alone), the ratio
you computed with the WCAG formula, the size, and pass/fail.
Rule: >= 4.5:1 normal text, >= 3:1 large text. No exceptions.
If a pair fails, change the colours, not the threshold.

TYPE — at most 2 families. Body >= 15px, smallest label >= 11px.
Type scale as numbers (base px × ratio, as clamp() values).
Three gears, not two: DISPLAY (the H1 and section H2s, weight >= 800 —
the H1 is the loudest element on the page), LABEL (kickers and eyebrows,
UPPERCASE with tracking >= 0.12em, in every section), BODY (everything
else). A site with two weights and no label gear reads flat.

HERO — framing (one of: full-bleed-photo / immersive-image /
editorial-asymmetric / text-led / interaction-led). Desktop composition
AND mobile composition, written separately — mobile is an independent
design, not a stack of the desktop.
EVIDENCE — one short line directly below the hero (10–140 chars):
facts from the brief (hours, seats, address) that make the business
feel real. A hero with no evidence line fails the build.
VISUAL SUBJECT — what the hero visual depicts, in plain words. If it
is not the product, say so — the operator judges that at approval.
MAX ELEMENTS — a crowding budget for the hero (1–20 PERCEIVED elements).
A perceived element is a visible element that carries direct text (counted
once at its topmost text-bearing ancestor — the H1 counts as ONE, not once
per line-span), or an img/video/input/select/textarea/button, or a
standalone svg. The hero must not be crowded.
CTA — `hero.primaryCTA`: label (the text as rendered) + destination (anchor or URL — it must exist in the built page) + expectedResult (what happens when the visitor clicks it) + placement (in the hero or directly under it). There is no top-level `cta` object — a contract that still carries one fails validation, with a migration hint. The hero is the first impression and determines
50% of it; a primary action that only appears below the fold fails.
H1 LINES (v2.3) — the H1 as >= 2 benefit lines (verb + outcome, one per
line — e.g. "POTONG RAPI." / "TANPA ANTRE." / "HARGA JELAS."). A mood
sentence is not a benefit line. One line is highlighted: name its index
and its colour (a palette token). The primary CTA gets its own colour —
a palette token whose role contains "action", DIFFERENT from the
highlight colour. Above the H1, a live-status line (e.g. "Buka hari ini ·
10.00–21.00"). For v2.7, `hero.handoff.kind` is `none`, `static-proof`, `marquee`, or `ticker`; choose what fits the brief. An animated handoff is never a creative requirement. Frozen v2.6 contracts retain their legacy marquee/ticker requirement.
HERO COPY (v2.4, revised Fase 3C for v2.7) — the H1 as customer promises,
or as a DECLARED mood line. Each H1 line is at most
maxWordsPerLine words (1–5) and must fit ONE visual line at the hero panel
width — measured from the render, not assumed. Declare the kind:
`kind: "promise"` means every H1 line is a customer promise (verb +
outcome) — attest it with `promisesAttested: true`. `kind: "mood"` means
the H1 is a mood line, not a promise — attest `promisesAttested: false`
explicitly (the false is a declaration, not a failure) and add a `moodNote`
(>= 20 chars) saying why it is not a promise and where the checkable claims
live (heroSub / evidence / rules). The critic checks the attestation from
the render; for a mood H1 it also verifies the line carries no guarantee
language and any outcome it implies is stated with its condition in the
hero or adjacent. The machine check is structural only. A line that wraps, or a
line that reads as a typo, fails. Never attest true for a mood line, and
never rewrite an H1 into a promise just to satisfy this gate when the brief
forbids promises. Frozen v2.4–v2.6 contracts keep the old rule
(`promisesAttested: true`, no `kind`).
FOCAL POINT (v2.4) — exactly one loud element in the hero, and it is the
H1: `loudElement: "h1"`, `maxLoudElements: 1`. Loud means weight >= 800 AND
size >= 32px, or a saturated background (HSL saturation >= 0.5) covering
>= 5% of the hero area with lightness <= 0.75 — counted outermost-only, so
the H1 counts once. Zero loud elements also fails (no focal point).
Everything else in the hero must be quiet: if nothing is quiet, the hero is
crowded whatever the element count says.
HERO PHOTO (v2.4) — `photoType` (humanMoment / interior / product /
illustration / other) + `evidence` (>= 10 chars: what the photo shows,
concretely, and its source). Judge the type from the render, never the
caption. If the photo is not a human moment, the hero must NOT be
photo-dominant: the photo covers < 50% of the hero area, measured from the
render. An empty room as a photo-dominant hero fails.
TEXT CAP — maximum visible words in any one section (20–300). Too
much text makes visitors scroll mindlessly past crowded content.

MOTION (v2.7) — task-led policy. Choose `mode: none` when static reading and direct task completion are clearer. Choose `mode: selective` only when an effect helps the visitor compare, browse, understand a sequence or complete a task. Record `rationale` (>= 20 chars). No motion pattern, spring, hover quota, transition quota, persistent ticker, pin, scrub, WebGL or signature is compulsory. If an effect is selected, declare it in the existing `patterns`, `vocabulary`, `interactions` and/or `signature` fields; the render must prove it works. The v2.7 `none` validator also checks the page has no scrub/pin/horizontal/WebGL/signature markers and the settled browser has no running animations.

The detailed v2.3–v2.6 motion requirements below are **legacy-only** and apply only when validating an existing contract on that exact frozen schema version. Never apply their minimums to a new v2.7 project.
- REVEALS — body content is static/visible
- REVEALS — body content is static/visible by default. Do not create a blanket per-section reveal system. Never use a scroll trigger that changes already-visible content to opacity 0 (including `from()` with `immediateRender: false`). An optional entrance must have a stable initial state before first paint and a visible no-JS/reduced-motion fallback. Zero reveals is a valid decision; use motion only when it earns attention or clarifies state. See the Pangkas Senja v41 benchmark for the v35/v39 removal history.
- LIBRARY — one of: gsap (local files, or a CDN URL declared in
  `external.dependencies` with a local-file fallback — see EXTERNAL),
  css-only (CSS animations/transitions), vanilla-js (hand-written JS),
  none.
- FILES — the library files, as paths relative to the site folder
  (e.g. vendor/gsap.min.js), or CDN URLs. Every file must exist in the
  folder or be declared in `external.dependencies` (kind js) with a
  fallback. An undeclared URL anywhere in this list fails the build.
- HERO LOAD-IN — how long the hero entrance takes, in milliseconds
  (0 = none). At most 1200ms — longer, and the QA measures the hero
  mid-fade and fails it on contrast.
- REVEALS — how many scroll-reveal elements the page has (elements
  with class "reveal"). Count them in your own HTML when you finish;
  the number in the contract must match the number in the file.
- PARALLAX — total drift in percent of the image height (0 = none,
  at most 10). If you use parallax: the drift MUST be centred on the
  resting position (e.g. -3% to +3%, never 0% to 6% — a one-way drift
  leaves a bare band at one edge at full scroll), and the image must
  be oversized enough to cover the drift: oversize percent >= drift
  percent (scale 1.18 = 18% oversize covers a 6% drift). The
  parallaxed image's container must clip it (overflow: hidden) — a
  scaled image that escapes its frame shows a strip of raw photo
  past the gradient, which is a defect.
- REDUCED MOTION — the page MUST honour prefers-reduced-motion: every
  animation and reveal is off, and all content is visible. State it
  here, and put the guard in the code (a media query and, for JS
  motion, an early return). A contract that declares reduced motion
  without the guard in the code fails.
- SPRING + DENSITY (frozen v2.6 schema requirement) — the schema
  requires a spring cubic-bezier (2nd control value > 1), >= 10
  `:hover` rules, >= 10 `transition` rules, one persistent-motion
  element and one stateful widget. These are machine-contract
  minimums, not a recommendation to decorate every site with more
  effects. Use meaningful existing controls where possible. If the
  brief cannot justify this set coherently, stop and record the
  contract mismatch; do not create fake loops, meaningless switchers
  or arbitrary hover rules to satisfy a count.
Check your own motion by reading your code: files local or declared
CDN with a fallback, load-in duration from the code, guard string
present, parallax centred with oversize covering it, reveal count by
counting class="reveal", hover/transition counts from the CSS, spring
easing from the easing tokens, persistent motion and stateful widget by
using them.

LEGACY MOTION FIELDS (v2.5 — frozen contracts only). The v2.3 motion budget above still
applies; these fields sit inside `motion` and declare the motion the
build actually performs, so QA can measure it from the render instead
of taking your word for it.
- PATTERNS — frozen v2.6 requires at least two named motion patterns
  from the library, including one scrub and one pin. This is a schema
  requirement, not a creative quota. Mark only real behavior with
  `data-scrub`, `data-pin`, `data-horizontal`, `data-webgl` and
  `data-webgl-fallback`. If the visitor task does not justify both
  scrub and pin, stop and report the v2.6 contract mismatch. Never
  mark a static element as moving or add an unreadable sequence just
  to pass the gate.
- BUDGET — the per-build caps are maximums, not targets:
  `maxPinnedSections` 0–2, `maxWebGL` 0–1, and
  `maxHorizontalSections` 0–1. Use only what the story earns; the
  frozen v2.6 scrub + pin minimum remains a known schema mismatch
  when either effect is not justified.
- LENIS — smooth scroll (Lenis 1.3.30, MIT, ~3.6KB, vendored locally).
  `enabled` says whether the build uses it; `disabledOnTouch` and
  `disabledOnReducedMotion` must both be exactly true — Lenis is never
  active on touch devices or under prefers-reduced-motion. QA measures
  the reduced-motion case from the render: no lenis class on <html>
  and a programmatic scrollTo must land immediately.
- WEBGL — one signature canvas per build: `library` ogl (shader /
  distortion, ~25KB, first choice) or threejs (only when a real 3D
  scene is needed — ESM-only since r160, import map, needs HTTP(S)
  not file://) or none. When a library is used, `fallback` is
  "static-image": the real <img> underneath must render when WebGL
  is off — QA checks it with WebGL disabled over file://, with zero
  JS errors. A WebGL build without a visible fallback fails.
- CSS SCROLL-DRIVEN — `cssScrollDriven` (true/false): whether the
  build uses CSS scroll-driven animations (`animation-timeline:
  scroll()` / `view()`) as progressive enhancement, guarded by
  `@supports` so old browsers get the finished static state.
  Declared-only — no render gate measures it.
- VENDORS — GSAP 3.13.0 (SplitText is free since 3.13 — the old
  3.12.5 has SplitText Club-only, so a build that uses SplitText
  must vendor 3.13+), Lenis 1.3.30, OGL 1.0.11, Three.js 0.187.0.
  The reduced-motion + no-JS guards from v1.2 stay mandatory: under
  prefers-reduced-motion every animation and reveal is off and all
  content is visible; with JS off, everything still reads.

LEGACY MOTION FIELDS (v2.6 — frozen contracts only). The v2.5
motion fields above still apply; these fields sit inside `motion` and fix
the G1 finding from the first proof run (the signature counted per section)
plus the pin defect the v2.5 gates could not catch. No new top-level field
— the contract still has 32 required fields.
- VOCABULARY — at least 1 effect name, each from the §8.4 list in the
  playbook (15 names: zoom-through, pop-in, liquid-transition, count-up,
  particles, mask-transition, kinetic-typography, shape-morph,
  shape-transition, typewriter, flip, liquid-motion, line-draw,
  overshoot-easing, light-sweep). Decorative parallax, glitch, decorative
  burst, motion-trail, and impact-shake are NOT in it. Every interaction
  and the signature must name an effect from the build's own declared
  vocabulary — an effect in the §8.4 list but not in your declared
  vocabulary still fails.
- INTERACTIONS — at least 1 strong interaction, each `{section, effect,
  trigger, purpose, fallback}` — at most 1 per section (DM-1, G1), NOT
  counting the signature. The signature is never listed here. `trigger`
  is hover / drag / scroll / click; `purpose` is at least 10 characters
  (what this motion explains); `fallback` is static / tap / scroll-reveal
  / none-if-decorative.
- SIGNATURE — one per build, `{section, effect, justification, webgl}`.
  `section` names the section the signature element lives in (it must be
  a section in `sections[]`); `effect` must be in `motion.vocabulary`;
  `justification` is at least 20 characters (DM-3 — without it, the
  signature is not built); `webgl` is a required boolean — true means the
  signature uses the build's only WebGL slot, which requires
  `budget.maxWebGL: 1` and a WebGL library declared. Mark the element in
  the built page `data-signature` — exactly one element.
- REJECTED — at least 1 entry: the effects considered then rejected, each
  a plain string with a one-line reason (e.g. `"glitch — reads as an
  error"`). It forces you to record what was NOT used and why.
- BUDGET — two new caps, both exactly 1: `maxInteractionsPerSection` and
  `maxSignatureElements`. They sit in `motion.budget` beside the v2.5 caps
  (`maxPinnedSections`, `maxWebGL`, `maxHorizontalSections`).

EXTERNAL (required — unchanged from v2.2) — every external dependency the build loads,
with its fallback. Any CDN/host is allowed; an undeclared external
fails, a declaration without a working fallback fails.
- For each dependency: the full URL exactly as referenced in the page,
  its kind (js / font / css / image / other), what it is for, and its
  fallback.
- Fallback kinds: js/css/image → a local file that exists in the site
  folder AND is actually loaded when the CDN fails (a fallback loader
  in the page — a `typeof`/`window.` guard or an `onerror` handler — a
  declared file nobody loads is not a fallback); font → a system-font
  stack (the page CSS must fall back to a generic family, e.g.
  `font-family:'Archivo',system-ui,sans-serif`); other → a written
  explanation (>= 10 chars) of what the visitor still gets, proved by
  the blocked-external render.
- A fully local build declares `"external": { "dependencies": [] }`.
- The hero visual asset may be a CDN URL only if declared here (kind
  image, local-file fallback). Every other imagery path stays local.

SECTIONS — for each section: name, purpose, and a visual idea.
A section with no visual idea defaults to a card grid and is flagged.
Card grids are banned unless the contract justifies one. Every
section's visual idea must be DIFFERENT from every other section's
— two sections sharing one idea is monotony, and monotony kills:
even a good hero cannot save a monotonous site.
Every section also carries (v2.3): a KICKER (uppercase label line,
tracking >= 0.12em) + H2 + SUB (one line under the H2) — a section
with no kicker fails; a LAYOUT PATTERN, one of: price-board,
card-grid, option-widget, steps, gallery, timetable, form,
testimonials, faq, cta-band, marquee, reference-grid,
editorial-split, single-column, process, hero — and no two ADJACENT
sections may share a pattern; at least 3 distinct COMPONENTS (badge,
divider, stat, floating card, ...); a MAX EMPTY-FIELD RATIO
(0–0.6) — a section that is mostly empty bone fails; and a MIN COLUMN
BALANCE (v2.4, 0.4–0.9, default 0.45) — for each row of side-by-side
columns, the shortest column's content height / the tallest must be >=
the budget. The old vertical-span empty-field check passed a section
whose content spanned the full height in one column while the other
column sat empty; column balance catches that void.

PROOF (v2.3) — honest proof, never invented proof. Name at least one
real NAMED PERSON from the brief (name + specialty — the barber, the
mechanic, the baker; first names only if that is all the brief gives).
A GALLERY of >= 4 captioned real photos (rights from the brief or
licensed). An FAQ of >= 4 entries answering real objections from the
brief. A PROCESS section (one of your sections, by name) that shows
how the work happens. If the brief gives you no names, no photos and
no facts to answer, say so and mark the proof NOT VERIFIED — do not
invent a testimonial, a name, or a review to fill the gap. A build
with no proof reads as a template.

RHYTHM (v2.3) — one JOLT in the middle third of the page: a marquee,
a dark slab, or a gallery band that breaks the rhythm. Three
same-feeling sections in a row is monotony, and the jolt is the thing
that stops it. Name the jolt's kind and the section it lives in.

PATTERNS (v2.4) — at least 3 named patterns this build assembles, from
Step 1: each `{pattern, source}` — the pattern name (kebab-case) must
exist in `data/patterns/`, and the source is the site it was mined from.
Record the render paths you inspected for each pattern. A build that
mines one pattern is still inventing.

COLOR ROLES (v2.4) — every palette token gets exactly one role: brand
(the brand voice), signal (the one action/live colour), background (a
field colour), or text (a text colour). At most 2 tokens may be signal.
`signalHex` is the signal colour as rendered and must equal a
signal-role token's hex. `signalMaxElements` (1–6 — the system cap is 6)
is the declared budget for how many visible elements may carry that
colour. The signal colour does exactly one job: every element that
carries it must mean the same thing (e.g. WhatsApp/live). A second
signal colour is not counted by the machine — the critic checks the
render for a second loud colour — so do not smuggle one in.

IMAGERY — for each image: source, rights, kind (photo /
illustration / svg), and how you know it loads. Real photos need
rights; without rights, use original illustration and label it as
illustration. If every image is SVG decoration, say so in the open —
the operator sees "svg only" at approval, and a photo is required
for a sellable build.

SPACING — minimum side gutter in px (at least 16px at 390px wide),
maximum line length in characters.

INTERACTIONS — for each: purpose, expected behaviour, and what happens
under reduced motion.

BAN LIST — at least 5 things this site will never do (include the
AI-default fingerprints: cream + serif + rust, all-caps eyebrows,
01/02/03 markers on non-sequences, italic accent word in the headline).

ANTI-DEFAULT — the generic default from Step 2, and what changed.
SIGNATURE ELEMENT — (one, from Step 2)
AESTHETIC RISK — (one, from Step 2, with justification)
```

## Step 4 — Build

Build **one** site from the contract, in a single self-contained HTML file unless the brief says otherwise. When the brief genuinely needs a framework (many pages, repeated components), the reusable scaffold is `kits/react-vite/` — see `kits/react-vite/IMPORT_NOTE.md` for its provenance, verification record, and the known `test:unit` defect. It is a scaffold, not a template and not a proven site. When the brief genuinely needs a component-based build instead, the React/Vite reference is Karsa Cycle Lab (`experiments/02-karsa-cycle-lab/README.md`): React 18.3 + Vite 6.4.6 with Playwright browser tests 19/19 at the tested commit `ffdf97e7…` — cite that commit, not HEAD, for the test results. Build each section from the pattern it names in the contract — the pattern is the design, not decoration. A section you improvise instead of building from its named pattern is a deviation: note it in one line, with a reason. Any CDN is allowed, but every external dependency (JS, font, CSS, image) must be declared in the contract's `external.dependencies` with a fallback — and the build must still work with every external blocked (Step 5 proves it with a blocked-external render). Implement every contract line: palette tokens, type scale, hero framing, each section's visual idea, spacing, signature element. Every commercial fact comes from the brief. Interactions must work as represented — a form that looks submittable must submit (or clearly state it is a demo and show a confirmation), a date that is closed must be rejected, a total must add up. Do not invent a fact to make the design work.
## Step 5 — Rendered QA (look at it, do not just read the code)

Open the built file in your browser/viewer and check it live. A code read is not a render. Report only what the render showed.

- **Widths:** 320, 360, 390, 640, 768, 900, 1024, 1280, 1440, 1920. At each: horizontal overflow (inner vs scroll width), console errors, failed requests, external requests (recorded, not a failure — a FAILED external request still fails).
- **Rendered-audit gates (ACFIX, opt-in):** pass `--rendered-audit` to qa-site for exactly one H1 at every width, type floors by role (body >= 15px, control >= 13px, metadata >= 11px, disclosures >= 13px), at least 20 measurable contrast samples per viewport with zero skipped, focused-control contrast at 390/768/1440, and the mobile-nav open/focus/Escape/close-by-link test at 390px. The full gate list and classifier are in `docs/qa/rendered-audit.md`; the ACFIX lifecycle record and evidence-manifest pattern are in `experiments/04-acfix-studio/README.md`; readability is measured on the render, not claimed from the CSS — see `docs/qa/readability.md`. Opt-in because the proof build and the v23–v26 fixtures still carry 13–14px label and disclaimer copy: never make them pass by editing a fixture, and never weaken a gate to make a build pass. The ACFIX design records are `experiments/04-acfix-studio/03-design/00-art-direction.md` and `experiments/04-acfix-studio/03-design/01-type-scale-and-legibility.md`; the evidence-manifest template is `experiments/04-acfix-studio/.website-quality/evidence-manifest.json`.
- The machine checks (the contract validator, qa-site, qa-commercial) are run by the operator — write the exact command, read the pasted output, and never claim a check you did not see the output for.
- **Blocked-external render:** reload the page at 1440 and 390 with every http(s) request aborted (the CDN dies). The hero must stay visible, the form (if any) usable, with no page errors and no overflow. A site that dies when its CDN dies FAILS — this is the proof the declared fallbacks work.
- **Presence-of-quality gates (v2.3):** the checks above prove absence of defects; these prove presence of quality. Measure them from the render, not from your contract: the frozen schema also requires >= 10 `:hover` rules, >= 10 `transition` rules, spring easing, persistent motion and a stateful widget; measure these from the render, but do not fake behavior. If the brief cannot support them coherently, report the versioned-contract blocker instead of adding pointless interactions; every section has a kicker (uppercase, tracking >= 0.12em), an H2 and a sub; no two adjacent sections share a layout pattern; every section has >= 3 distinct components and its empty-field ratio is <= what the contract allows; the H1 renders at weight >= 800. Commercial checks 7–12: the H1 benefit lines render (>= 2 lines), the highlighted line renders in its declared colour, the live status renders with an animated indicator, the primary CTA background is the declared action colour (and not the highlight colour), the handoff renders below the hero, and the proof renders (named people, captioned gallery >= the declared minimum, FAQ >= the declared minimum, process section present). If a v2.3 field is missing from the contract, record a declaration MAJOR and still run the measured check against the v2.3 default (10/10 hover-transition, 800 weight, 0.12em tracking, 0.5 empty-field ratio, 3 components) — a silent contract must not hide a thin render.
- **Owner's-measure gates (v2.4):** the v2.3 gates prove presence of features; these prove their force. Measure them from the render, with `--v24` on the QA scripts (the operator runs them; you read the output — never claim a check you did not see the output for). Commercial checks 13–16: (13) each H1 line fits ONE visual line at the hero panel width — a line that wraps fails; (14) exactly one loud element in the hero, and it is the H1 (loud = weight >= 800 and size >= 32px, or a saturated background covering >= 5% of the hero area) — zero loud elements fails too, and a chorus of medium-loud elements is the critic's call, not the machine's; (15) the signal colour appears on at most `signalMaxElements` visible elements (system cap 6) — count them from the render; (16) if the hero photo is not a human moment, the photo covers < 50% of the hero area. The hero crowding budget now counts PERCEIVED elements (the H1 counts once, not once per line). On the site side: every section's column balance >= its `minColumnBalance` (default 0.45) — no column sitting as an empty void beside a full one — and at 390px the booking summary must sit ABOVE the booking action (the visitor sees what they booked before the button that books it). Under `--v24` the empty-field ratio is still reported but no longer gates. If a v2.4 field is missing from the contract, the measurement still runs against the system default (signal cap 6, maxLoud 1, column balance 0.45) and the missing declaration is recorded — say so in the report.
- **Motion gates (v2.5):** the v2.4 gates prove force; these prove the motion is real, not declared. Measure them from the render, with `--v25` on the QA scripts (the operator runs them; you read the output — never claim a check you did not see the output for). Commercial checks 17–19: (17) scrub actually scrubs — a `[data-scrub]` element's computed transform changes between two scroll positions (a scrubbed element that never moves is a static element wearing a marker); (18) pin actually pins — every `[data-pin]` element holds its position while its scroll range passes (one broken pin must not hide behind a working one); (19) the motion budget from the live DOM — pinned sections <= `maxPinnedSections`, WebGL canvases <= `maxWebGL`, horizontal sections <= `maxHorizontalSections`. On the site side: (a) Lenis OFF under prefers-reduced-motion — no lenis class on `<html>` and a programmatic scrollTo lands immediately (only when Lenis is enabled; otherwise NOT_APPLICABLE); (b) the WebGL fallback renders — with WebGL disabled, over file://, the `[data-webgl-fallback]` static image is visible with zero JS errors (only when a WebGL library is declared; otherwise NOT_APPLICABLE); (c) the scroll pass — a full scroll at 1440px produces no horizontal overflow > 1px and cumulative layout shift < 0.1 (scrub/pin move things with transforms, never with layout). `cssScrollDriven` is declared-only: no render gate measures it. If a v2.5 field is missing from the contract, the measurement still runs against the system default (maxPinnedSections 1, maxWebGL 1, maxHorizontalSections 0) and the missing declaration is recorded — say so in the report.
- **Signature + pin gates (v2.6):** G1 (contract side) is machine-checked — the v2.6 validator (`npm.cmd run qa:v26`) requires at most 1 interaction per section in `motion.interactions[]` and never the signature there; a valid v2.6 contract passes 429/429 (400 base + 29 delta — verified by the 2026-12-04 `main` CI run, `npm test` 201/201). The G1 render side stays a manual count from the DOM: per section, every element with a "wow" interaction handler (not functional controls like buttons/accordions), EXCLUDING the one element marked `data-signature` — ≤1 per section, not counting the signature. Commercial check (20) pin entry/exit continuity, with `--v26` on the QA scripts (the operator runs them; you read the output — never claim a check you did not see the output for): for every `[data-pin]` element, the document top (`getBoundingClientRect().top + scrollY`) of the element following the pin is recorded at every 400px scroll step at 1440px; any step-to-step jump > 2px, or any pre/post-exit median shift > 2px, fails. Pins must be created in document order — a pin created out of order teleported its section 975px at pin start and left a ~750px void at pin end on the v2.5 test build. When `--v26` is active the v2.5 gates (17)–(19) (and the v2.4/v2.3 gates) run too; otherwise check (20) is NOT_APPLICABLE — listed, not counted, exit code unchanged. A pin with no following element is NOT_APPLICABLE for that pin, recorded, not passed.
- **Responsive R2 QA (extension of per-viewport verification):** the pin gate proves one motion behaviour at every scroll step; the R2 QA rule proves every material R2 decision at every viewport: each decision maps to a rendered selector per viewport role (large/medium/small, `selectorByViewport` with a shared-selector fallback), and you check each decision's selector exists and is visible at each role — a decision that passes at desktop and fails at mobile fails. The rules are in `docs/methodology/visual-contract/responsive-r2-qa.md`; the lean single-agent guard (no mandatory three-concept R1 / R2 synthesis in single-agent mode, with the Brief §5 line 132 correction) is in `docs/methodology/visual-contract/lean-single-agent-consistency.md`; the mode-specific north-star evidence fields are in `docs/methodology/visual-contract/mode-specific-north-star-evidence.md`; the source schema-v2 vs Muse v2.6/v2.7 diff is in `docs/methodology/visual-contract/creative-contract-schema-diff.md`.
- **Contrast:** measure every text colour against its background **as rendered** (see Step 3). List passes and failures with ratios.
- **Layout:** side gutter at 390px (>= 16px for brand, kicker, H1), overlapping text, touch targets >= 44px, line length.
- **Form/interactions:** drive them with real inputs. Empty submit (expect a visible error, never silence), invalid input, the edge state the brief implies (closed day, deadline, invalid time), multi-item totals (compute them by hand and compare).
- **Keyboard:** tab through every focusable element. Count them, note the order, check the focus outline is visible, check the skip link moves **focus** to main (not just the view).
- **Facts:** every price, hour, address and claim on the page against the brief. Flag anything invented, including soft copy (scarcity claims, "near the city centre", flavour descriptions presented as fact).
- **Whole-site sweep:** run the two clean sweeps as the procedure in `docs/qa/creative-contract/whole-site-sweep.md` — Sweep A (visitor outcome: message, trust, demo truth, package comparison, contact journey) and Sweep B (art direction: composition, typography, finish, responsive behaviour, interactions, at every viewport), each covering the full page with its own disposition. The two sweeps must use different lenses; the same checklist run twice is one sweep, not two. Record them in the QA record format (machine record per viewport + human record with first-render findings and corrections) and consolidate operator readiness in one line with its limitation named. Sweep B also carries the **gallery figure legibility** check: every gallery figure identifiable without its caption at 1440px and at 390px — a figure that reads only as a schematic shape, or that needs its caption to be understood, is a MINOR finding; a gallery where most figures fail is MAJOR. This check is new in Phase 4, to be exercised in the Phase 4 after-run, not a tested fix.

Write the findings with severity: CRITICAL (broken, contradictory, or illegible), MAJOR (a real defect a visitor would notice), MINOR (polish). Then fix what you found — **at most two correction rounds**, and only accept a revision if it improves the render. Stop after two rounds whether or not it is perfect, and say so.

- **Optional trial — blind benchmark + 100-point scorecard (NOT the default; only when the operator explicitly asks for a trial, for a specific brief).** Build from the normalized brief without seeing the reference visual; freeze the first-run build, then open the reference only for the post-build benchmark audit. Score the frozen build with the 100-point scorecard — business accuracy/content completeness 25, service clarity/conversion 20, visual design/UX 20, responsive design/usability 20, technical quality/maintainability 15 — and test the hard failures (fabricated business info/proof, broken primary CTA, false booking/payment claim, accidental public indexing, materially broken mobile experience): any one zeroes the score to 0/100 and blocks release. Apply the media-sourcing gates (no fictional work photos/testimonials/ratings/credentials; provenance recorded per asset). Full procedure: `docs/qa/blind-benchmark-trial.md`; method: `experiments/05-starpoint-garage/method/README.md` (`experiments/05-starpoint-garage/method/blind-benchmark.md`, `experiments/05-starpoint-garage/method/scorecard-100-point.md`, `experiments/05-starpoint-garage/method/media-sourcing-gates.md`). **PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY: visual isolation was only partial in the source experiment (the reference screenshot was visible in the initial user message), so strict blindness was never established and this is a trial mode, not a proven method; the first trial must record how well isolation actually held.** The trial is explicitly NOT a replacement for the 7+ release threshold — the scorecard informs the operator's verdict and can block release through a hard failure, but it can never grant release. The scorecard was never applied to a finished build under strict blindness and is NOT validated. Never use the benchmark material (`98-benchmark-only/`) as design input, and never copy any website from Starpoint.

**Evaluation method (research, gated — not run).** Two evaluation methods are recorded as method only and must not be cited as executed evidence: the 59-case conformance suite + controlled A/B protocol (`docs/research/ades-advanced/EVALUATION/conformance-suite-and-ab-protocol.md` — the A/B protocol is "DRAFT / NOT AUTHORIZED TO START", no pilot authorised or run) and the BIZ ablation method (`docs/research/ades-experimental-studio/ablation/ablation-method.md` — matched baseline-vs-treatment generations, frozen Core, rendered QA, blind review; the pilot has no AI-generated outputs yet). Until either is authorised and run, the working substitute for judging a workflow change is the baseline / after-run comparison on the fixed Roda Pagi brief — a before/after on one brief, not a controlled A/B and not an ablation.
## Step 6 — Fresh-context critique

After the build and QA, re-read your own renders as if you had never seen the project. The lens (v2.3): **would you remember this tomorrow?** — then a forced per-aspect comparison against the strongest real site in the category (hero, section rhythm, typography, micro-interaction, proof): name a winner per aspect, never a blanket verdict. If a blind-benchmark trial was run, the benchmark audit (Step 5) is part of this critique — but the trial scorecard never replaces the operator's verdict, and a trial run under partial blindness is reported as such, never as a blind result. Render on a real network so type judgments are on the real fonts, not the fallback. Judge only what the renders show. Be blunt: a clean bill of health is only useful if it is earned — and neatness is not quality: a neat, clean, defect-free build can still be generic, and if it is, say so. (A fresh-context critique was once fooled by neatness into calling the weaker build the winner on three aspects; the owner's verdict said none. Do not repeat that.) The v2.4 questions, judged from the renders: is there exactly one loud thing in the hero, and is it the H1? Does any H1 line wrap to a second visual line, and does any line read as a typo rather than a promise? Does the hero photo show a person doing the work, or an empty room — and if it is not a human moment, does the photo dominate the hero? Is the signal colour doing exactly one job — how many elements carry it, and do they all mean the same thing? Does any column sit as an empty void beside a full one? At 390px, is the booking summary visible before the button that books it? The v2.5 questions, judged from the renders (the v2.4 lens still applies — keep it): does the motion make the site feel alive, or is it a static page wearing motion markers? Do scrub and pin actually work from the render — does a scrubbed element move between two scroll positions, and does every pinned element hold while its range passes? Is there exactly one WebGL signature, or is the page a demo reel — more than one canvas, a pin on every section, motion on everything? Does Lenis stay off under reduced-motion — and with WebGL disabled, does the static fallback image actually show? List defects with severity, section, and width. Do not score the system — only the rendered website.

## Step 7 — Handover

Return, in this order:
1. The site file.
2. The Visual Contract (as written in Step 3, with any changes made during correction rounds marked).
3. The QA evidence: widths checked, contrast pairs (pass/fail with ratios), form inputs and outputs (exact), keyboard walk (count, order, skip-link result), screenshots at 390 and 1440.
4. An honest **NOT VERIFIED** list: everything you did not test (screen reader, real device, per-image rights, anything your tools could not do). Never claim a check you did not run.
5. A self-score against the 10 dimensions in `docs/what-ten-looks-like.md` (if you have that file; otherwise use: visual quality, creative differentiation, direction-to-implementation fidelity, business usefulness, responsive art direction, functional quality, architecture, accessibility/performance/security, workflow efficiency, research). Score from the evidence, not from the build. Expect 7–8 on visual quality for a good build, not 10.
6. One question for the operator: the single decision only they can make (usually: does this direction feel right for the business, or does it need warmth, or a different voice?).

## Evidence vocabulary (use these words, nothing else)

- **VERIFIED** — you observed it yourself in a live render or a live tool.
- **USER-PROVIDED** — the brief or the operator gave it to you.
- **INFERRED** — a reasonable conclusion, labelled as one.
- **NOT VERIFIED** — you did not check it. Say so.

## What this system deliberately does not do

No agent roster. No three mandatory concepts. No north-star pack. No jury, no sealed verdicts, no conformance theatre. One AI, one brief, one direction, one build — with a machine-checkable contract between direction and build, and a rendered eye on the result. The operator approves the brief, the contract, and the release. Spending, credentials, deployment, and any public release always need explicit approval. Silence is never approval.
