# ADES-Muse — GPT pack

**What this is.** The whole ADES-Muse system in one file, written to be run by an AI in a chat (ChatGPT, Claude, or any model with a browser/viewer). Hand this file to the model together with a project brief. It is the only instruction the model needs.

**What it is not.** It is not a request for a quick website. If you run it as one, you will get the generic cluster: cream paper, Georgia serif, rust accents, two-column hero, price ledger. That is the failure this system exists to prevent.

## Who runs what — You (the AI) instruct; the operator runs. Anything that needs a terminal and node — `npm.cmd test`, the contract validator, the rendered-QA scripts — is the operator's job: you write the exact command, one step at a time, and wait for the operator to paste the output back. On Windows PowerShell, write `npm.cmd` / `npx.cmd`, never bare `npm` / `npx` — PowerShell may resolve `npm.ps1` and refuse it under the script execution policy; `npm.cmd` sidesteps that entirely. You never run terminal or node commands yourself, and while you are building a website for ADES you do not go outside your scope: no installing, no repo writes outside the site file and its contract, no deployment, no public release — all of those need the operator's explicit approval. Your browser/viewer is yours: you open references and renders yourself.

**Rules the model must follow, in order. Do not skip a step.**

## Step 0 — The brief

The operator gives you a brief. It must contain: the business (real or fictional — say which), what it sells and at what prices, hours, address, the primary visitor task, what is NOT true (no invented testimonials, ratings, phone numbers, photos of a real business, or extra services unless the brief gives them). If any commercial fact is missing, ask for it or mark it NOT VERIFIED — never invent it.

## Step 1 — Look at real sites (reference intelligence)

Open **3 live visual websites** relevant to the category/brief in your browser/viewer at desktop and mobile widths. **Render them — do not count page text as visual inspection.** Ask the operator to run the reference inspector in render mode on every visual reference (`node scripts/reference-inspector.mjs --render <url1> [url2 ...] [--out <dir>]` — local files need the explicit `--local` opt-in); read `reference-intelligence/references.json` and the screenshots yourself. Each captured viewport carries `patternObservations` — layout grid, focal point, loud/quiet, colour roles and photo type — measured from the live DOM and render. If you cannot render a visual reference, record it as NOT VERIFIED and do not derive a visual pattern from it.

**Also run three separately labelled research passes:** (1) select relevant cases from `docs/reference-intelligence/business-site-deep-audit-2026-12-04.md` for offer, prices, service/product structure, visitor questions, policies, location/visit planning, trust and handoff. These are text/DOM commercial observations, not visual references; refresh dynamic facts before using them. (2) consult `docs/reference-intelligence/resource-catalogue.md` only for a concrete research/asset/tool need. Its 80 entries are classified leads, not dependencies. Prefer existing Core/native capabilities, one provider per job and per-asset licensing; skip tools that are HOLD, redirected or retired. (3) consult `docs/reference-intelligence/business-pattern-knowledge.md` for relevant BIZ rules and translate them into project-specific content, IA and QA requirements. These are generalized rules, not copied visual patterns. Refresh dynamic facts and maintain asset/identity boundaries. Keep all research streams separate from rendered visual evidence. For each rendered visual reference, record three separated layers — do not mix them:
- **Observable evidence:** what you actually saw (layout, colours, type, what the hero sells, where prices sit). Cite the URL and the width.
- **Interpretation:** what you think it means (label it as interpretation).
- **Design implications:** one thing to steal, one thing to avoid, one thing to ban for this project.

If you cannot open/render a visual site, say so plainly and record visual inspection as NOT VERIFIED. A text-extracted commercial page may still support a published-fact or IA observation, but state the page, date and limitation. Never claim a checkout or booking flow works unless it was actually tested. Never write implications from a URL alone.

**Paired owner benchmarks:** read both `docs/benchmarks/pangkas-senja-v41.md` and `docs/benchmarks/arunika-barbershop.md`. Pangkas is the stronger art-direction benchmark (full-bleed photo composition, wordmark, expert annotation, responsive crop, selective editorial motion); Arunika is the complementary commercial-flow benchmark (integrated split hero, service choice, live booking summary, cross-section preselection, bounded sticky summary and proof structures). Compare by job, not by overall style. Neither substitutes for the three category references or is a template. Their embedded assets, fonts, code and vendor payloads are not licensed for reuse by inspection.

Do not copy either site's entire effect stack. Select interaction by visitor task: read at once, compare options, browse by swipe, follow a story through scroll, or complete linked booking choices with a live summary. Do not make visitors tap through switchers just to reveal information that belongs in the same narrative. Scroll-led sequences must be paced for reading; bounded sticky summaries must release with their section; touch and reduced-motion contexts need a usable alternative.

**Frozen-contract warning:** current Visual Contract v2.6 still enforces a marquee/ticker handoff, one persistent motion element, one stateful widget, at least 10 hover rules, at least 10 transition rules, and at least two motion patterns including one scrub and one pin. This can conflict with a brief whose best experience needs little or no motion. Do not fake effects, label a static element as moving, or claim v2.6 compliance after bypassing its validator. Treat this as a versioned-contract blocker; v2.6 remains frozen and binding until a separately tested schema/validator revision exists.

**Pick patterns from the library, with evidence and fit.** The pattern library is `docs/pattern-library.md` with machine-readable records in `data/patterns/` (28 records: 16 visual patterns + 4 anti-patterns + 8 motion patterns). Map each section to its visitor job and name the nearest relevant pattern/source where one genuinely fits. A pattern is a reference point, not permission to reproduce another brand's layout. Do not force-fit a pattern or invent a fake library name; explain a project-specific composition when no current record fits. Read the 4 anti-pattern records first. Judge the actual hero photograph from a screenshot, never from alt text or a caption.

**Motion selection is task-led, not a quota.** Choose no motion, native transitions, a swipeable gallery, a live booking summary, a bounded sticky summary, or a scroll-led/pinned story according to the information and visitor effort. Tabs are for genuine mutually exclusive views, not for hiding sequential content that should read as one story. For a pin, record why the content benefits from sequencing, how much text must be read, intended scroll travel, hold/read opportunity and release point; drive the render at start/mid/end and confirm the visitor can actually read each state. Touch, reduced-motion and no-JavaScript contexts need a functional swipe/manual or static-flow alternative.

**Do not fake v2.6 compliance.** The frozen v2.6 schema still requires two named motion patterns (one scrub + one pin), a persistent motion element and a stateful widget, plus minimum hover/transition counts. If the approved direction does not naturally justify these requirements, stop and report the schema mismatch; do not add a forced pin, decorative ticker or arbitrary switcher to satisfy a quota, and do not claim a v2.6 pass after omitting required fields. This is a versioned-contract improvement debt, not a prompt-level workaround.

## Step 2 — One direction, then the anti-default review

Choose **ONE direction** (not three). State it in one sentence: the thesis. Then run the anti-default review, in writing:
1. Write down what you would produce for a generic prompt on this brief — the default (usually: cream paper, serif display, two-column hero, card grid, rust accent).
2. Compare your direction to it. If they overlap, revise the direction and **state what changed**.
3. Name one **signature element** (the one thing no other site in this category has) and one **aesthetic risk** (what could go wrong with this direction, and why it is worth it).

No direction, no build. If the direction is the default with a different adjective, it is not a direction.

## Step 3 — The Visual Contract (the gate)

Write the contract **before** any code. One page. Every line below is required. The operator (the human) approves this contract before you build — **stop and wait for approval**. Silence is not approval.

Schema versions (2026-12-04): **v2.6 is canonical for new projects** (the 32 required fields plus the new v2.6 motion fields inside `motion`, listed below; the v2.5 motion fields still apply; the machine validator runs the versioned checks on a valid contract (v2.3: 322 checks, v2.4: 361, v2.5: 400, v2.6: 429 — `test/validate-v23.test.mjs`, `test/validate-v24.test.mjs`, `test/validate-v25.test.mjs` and `test/validate-v26.test.mjs` assert those valid-contract totals; the v2.3–v2.5 totals are confirmed by the 2026-12-03 `npm test` run (322/322, 361/361, 400/400), and the v2.6 valid-contract total (429/429) is verified by the 2026-12-04 `main` CI run (`npm test`, 201/201); version deltas 49 + 12 + 5 = 66 from v2.2, plus 29 for v2.6. The cross-version numbers 334 and 366 are something else: a valid v2.3 contract runs 334 checks through the v2.4 validator (322 + 12 delta) and a valid v2.4 contract runs 366 through the v2.5 validator (361 + 5 delta) — never quote them as the version totals. Totals are per-contract, not universal: they scale with section count, so the Senja v2.2 contract runs 309 checks under v2.3, 321 under v2.4 and 326 under v2.5 — confirm with `npm test`); rendered commercial QA runs the base checks plus the v2.3 checks 7–12, the v2.4 checks 13–16, plus the v2.5 checks 17–19, plus the v2.6 check (20), listed in Step 5). v2.5, v2.4, v2.3, v2.2, v2.1 and v1.2 stay supported/frozen — do not write a new v2.5, v2.4, v2.3, v2.2, v2.1 or v1.2 contract. v2 is draft/experimental — do not write a v2 contract. v2.5 exists because of verdict #14 (2026-12-03): the v2.4 Senja build scored 7.5/10 and PASSES the ≥7 release gate — structure, layout and section rhythm are now good — but the hero is still weak visually, business character is still absent, and the site does not feel alive. Motion fixes only the "alive" gap, not the hero or the character gap — those are photography/direction/proof problems. The research (Remotion + Higgsfield) found the alive feel comes from free open-source web tech, not from either of them: advanced GSAP ScrollTrigger first, then Lenis, then CSS scroll-driven animations, then one WebGL signature per build (OGL first, Three.js only for a real 3D scene). Do NOT use React, Framer Motion, React Three Fiber, Remotion, or Higgsfield — they fail the no-build / free / no-API-key constraints. The v2.4 fields below still apply — named patterns mined from renders, colour roles with a signal cap, H1 promises on one visual line each, exactly one loud element, a hero photo type — and a green v2.6 suite is necessary, not sufficient; the owner's verdict is still binding. The CTA's canonical location in v2.6 is `hero.primaryCTA` — see CTA below. There is no top-level `cta` object: a contract carrying one fails validation. **External dependencies (owner decision 2026-12-02, unchanged in v2.6): any CDN is allowed, but EVERY external dependency must be declared in the contract's `external.dependencies` with a fallback — see EXTERNAL below. A build that dies when its CDN dies fails.**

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
10.00–21.00"). The frozen v2.6 schema requires a marquee or ticker
handoff below the hero. This is a schema constraint, not a universal
design principle: if it would distract from the brief, stop and report
the contract mismatch instead of adding a forced moving element.
HERO COPY (v2.4) — the H1 as customer promises. Each H1 line is at most
maxWordsPerLine words (1–5) and must fit ONE visual line at the hero panel
width — measured from the render, not assumed. Attest it:
`promisesAttested: true` means every H1 line is a customer promise (verb +
outcome), not a slogan or mood line. The critic checks the attestation from
the render; the machine check is structural only. A line that wraps, or a
line that reads as a typo, fails.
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

MOTION (v2.3) — declare the actual motion budget before code. Zero
scroll reveals and zero parallax remain valid choices. However, the
frozen v2.6 schema does not permit a fully motion-free contract: it
still requires persistent motion, a stateful widget, measured hover
and transition minimums, a scrub + pin pair, and a hero handoff.
If the brief does not justify those requirements, flag a versioned-
contract blocker. Do not invent decorative behavior or claim a v2.6
pass. The detailed v2.3–v2.6 fields below describe these frozen
schema constraints; they are not a creative effect checklist.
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

MOTION (v2.5) — the motion layer. The v2.3 motion budget above still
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

MOTION (v2.6) — the signature at build level + pin continuity. The v2.5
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

Build **one** site from the contract, in a single self-contained HTML file unless the brief says otherwise. Build each section from the pattern it names in the contract — the pattern is the design, not decoration. A section you improvise instead of building from its named pattern is a deviation: note it in one line, with a reason. Any CDN is allowed, but every external dependency (JS, font, CSS, image) must be declared in the contract's `external.dependencies` with a fallback — and the build must still work with every external blocked (Step 5 proves it with a blocked-external render). Implement every contract line: palette tokens, type scale, hero framing, each section's visual idea, spacing, signature element. Every commercial fact comes from the brief. Interactions must work as represented — a form that looks submittable must submit (or clearly state it is a demo and show a confirmation), a date that is closed must be rejected, a total must add up. Do not invent a fact to make the design work.

## Step 5 — Rendered QA (look at it, do not just read the code)

Open the built file in your browser/viewer and check it live. A code read is not a render. Report only what the render showed.

- **Widths:** 320, 390, 768, 1024, 1280, 1440, 1920. At each: horizontal overflow (inner vs scroll width), console errors, failed requests, external requests (recorded, not a failure — a FAILED external request still fails).
- The machine checks (the contract validator, qa-site, qa-commercial) are run by the operator — write the exact command, read the pasted output, and never claim a check you did not see the output for.
- **Blocked-external render:** reload the page at 1440 and 390 with every http(s) request aborted (the CDN dies). The hero must stay visible, the form (if any) usable, with no page errors and no overflow. A site that dies when its CDN dies FAILS — this is the proof the declared fallbacks work.
- **Presence-of-quality gates (v2.3):** the checks above prove absence of defects; these prove presence of quality. Measure them from the render, not from your contract: the frozen schema also requires >= 10 `:hover` rules, >= 10 `transition` rules, spring easing, persistent motion and a stateful widget; measure these from the render, but do not fake behavior. If the brief cannot support them coherently, report the versioned-contract blocker instead of adding pointless interactions; every section has a kicker (uppercase, tracking >= 0.12em), an H2 and a sub; no two adjacent sections share a layout pattern; every section has >= 3 distinct components and its empty-field ratio is <= what the contract allows; the H1 renders at weight >= 800. Commercial checks 7–12: the H1 benefit lines render (>= 2 lines), the highlighted line renders in its declared colour, the live status renders with an animated indicator, the primary CTA background is the declared action colour (and not the highlight colour), the handoff renders below the hero, and the proof renders (named people, captioned gallery >= the declared minimum, FAQ >= the declared minimum, process section present). If a v2.3 field is missing from the contract, record a declaration MAJOR and still run the measured check against the v2.3 default (10/10 hover-transition, 800 weight, 0.12em tracking, 0.5 empty-field ratio, 3 components) — a silent contract must not hide a thin render.
- **Owner's-measure gates (v2.4):** the v2.3 gates prove presence of features; these prove their force. Measure them from the render, with `--v24` on the QA scripts (the operator runs them; you read the output — never claim a check you did not see the output for). Commercial checks 13–16: (13) each H1 line fits ONE visual line at the hero panel width — a line that wraps fails; (14) exactly one loud element in the hero, and it is the H1 (loud = weight >= 800 and size >= 32px, or a saturated background covering >= 5% of the hero area) — zero loud elements fails too, and a chorus of medium-loud elements is the critic's call, not the machine's; (15) the signal colour appears on at most `signalMaxElements` visible elements (system cap 6) — count them from the render; (16) if the hero photo is not a human moment, the photo covers < 50% of the hero area. The hero crowding budget now counts PERCEIVED elements (the H1 counts once, not once per line). On the site side: every section's column balance >= its `minColumnBalance` (default 0.45) — no column sitting as an empty void beside a full one — and at 390px the booking summary must sit ABOVE the booking action (the visitor sees what they booked before the button that books it). Under `--v24` the empty-field ratio is still reported but no longer gates. If a v2.4 field is missing from the contract, the measurement still runs against the system default (signal cap 6, maxLoud 1, column balance 0.45) and the missing declaration is recorded — say so in the report.
- **Motion gates (v2.5):** the v2.4 gates prove force; these prove the motion is real, not declared. Measure them from the render, with `--v25` on the QA scripts (the operator runs them; you read the output — never claim a check you did not see the output for). Commercial checks 17–19: (17) scrub actually scrubs — a `[data-scrub]` element's computed transform changes between two scroll positions (a scrubbed element that never moves is a static element wearing a marker); (18) pin actually pins — every `[data-pin]` element holds its position while its scroll range passes (one broken pin must not hide behind a working one); (19) the motion budget from the live DOM — pinned sections <= `maxPinnedSections`, WebGL canvases <= `maxWebGL`, horizontal sections <= `maxHorizontalSections`. On the site side: (a) Lenis OFF under prefers-reduced-motion — no lenis class on `<html>` and a programmatic scrollTo lands immediately (only when Lenis is enabled; otherwise NOT_APPLICABLE); (b) the WebGL fallback renders — with WebGL disabled, over file://, the `[data-webgl-fallback]` static image is visible with zero JS errors (only when a WebGL library is declared; otherwise NOT_APPLICABLE); (c) the scroll pass — a full scroll at 1440px produces no horizontal overflow > 1px and cumulative layout shift < 0.1 (scrub/pin move things with transforms, never with layout). `cssScrollDriven` is declared-only: no render gate measures it. If a v2.5 field is missing from the contract, the measurement still runs against the system default (maxPinnedSections 1, maxWebGL 1, maxHorizontalSections 0) and the missing declaration is recorded — say so in the report.
- **Signature + pin gates (v2.6):** G1 (contract side) is machine-checked — the v2.6 validator (`npm.cmd run qa:v26`) requires at most 1 interaction per section in `motion.interactions[]` and never the signature there; a valid v2.6 contract passes 429/429 (400 base + 29 delta — verified by the 2026-12-04 `main` CI run, `npm test` 201/201). The G1 render side stays a manual count from the DOM: per section, every element with a "wow" interaction handler (not functional controls like buttons/accordions), EXCLUDING the one element marked `data-signature` — ≤1 per section, not counting the signature. Commercial check (20) pin entry/exit continuity, with `--v26` on the QA scripts (the operator runs them; you read the output — never claim a check you did not see the output for): for every `[data-pin]` element, the document top (`getBoundingClientRect().top + scrollY`) of the element following the pin is recorded at every 400px scroll step at 1440px; any step-to-step jump > 2px, or any pre/post-exit median shift > 2px, fails. Pins must be created in document order — a pin created out of order teleported its section 975px at pin start and left a ~750px void at pin end on the v2.5 test build. When `--v26` is active the v2.5 gates (17)–(19) (and the v2.4/v2.3 gates) run too; otherwise check (20) is NOT_APPLICABLE — listed, not counted, exit code unchanged. A pin with no following element is NOT_APPLICABLE for that pin, recorded, not passed.
- **Contrast:** measure every text colour against its background **as rendered** (see Step 3). List passes and failures with ratios.
- **Layout:** side gutter at 390px (>= 16px for brand, kicker, H1), overlapping text, touch targets >= 44px, line length.
- **Form/interactions:** drive them with real inputs. Empty submit (expect a visible error, never silence), invalid input, the edge state the brief implies (closed day, deadline, invalid time), multi-item totals (compute them by hand and compare).
- **Keyboard:** tab through every focusable element. Count them, note the order, check the focus outline is visible, check the skip link moves **focus** to main (not just the view).
- **Facts:** every price, hour, address and claim on the page against the brief. Flag anything invented, including soft copy (scarcity claims, "near the city centre", flavour descriptions presented as fact).

Write the findings with severity: CRITICAL (broken, contradictory, or illegible), MAJOR (a real defect a visitor would notice), MINOR (polish). Then fix what you found — **at most two correction rounds**, and only accept a revision if it improves the render. Stop after two rounds whether or not it is perfect, and say so.

## Step 6 — Fresh-context critique

After the build and QA, re-read your own renders as if you had never seen the project. The lens (v2.3): **would you remember this tomorrow?** — then a forced per-aspect comparison against the strongest real site in the category (hero, section rhythm, typography, micro-interaction, proof): name a winner per aspect, never a blanket verdict. Render on a real network so type judgments are on the real fonts, not the fallback. Judge only what the renders show. Be blunt: a clean bill of health is only useful if it is earned — and neatness is not quality: a neat, clean, defect-free build can still be generic, and if it is, say so. (A fresh-context critique was once fooled by neatness into calling the weaker build the winner on three aspects; the owner's verdict said none. Do not repeat that.) The v2.4 questions, judged from the renders: is there exactly one loud thing in the hero, and is it the H1? Does any H1 line wrap to a second visual line, and does any line read as a typo rather than a promise? Does the hero photo show a person doing the work, or an empty room — and if it is not a human moment, does the photo dominate the hero? Is the signal colour doing exactly one job — how many elements carry it, and do they all mean the same thing? Does any column sit as an empty void beside a full one? At 390px, is the booking summary visible before the button that books it? The v2.5 questions, judged from the renders (the v2.4 lens still applies — keep it): does the motion make the site feel alive, or is it a static page wearing motion markers? Do scrub and pin actually work from the render — does a scrubbed element move between two scroll positions, and does every pinned element hold while its range passes? Is there exactly one WebGL signature, or is the page a demo reel — more than one canvas, a pin on every section, motion on everything? Does Lenis stay off under reduced-motion — and with WebGL disabled, does the static fallback image actually show? List defects with severity, section, and width. Do not score the system — only the rendered website.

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
