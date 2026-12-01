# ADES-Muse — GPT pack

**What this is.** The whole ADES-Muse system in one file, written to be run by an AI in a chat (ChatGPT, Claude, or any model with a browser/viewer). Hand this file to the model together with a project brief. It is the only instruction the model needs.

**What it is not.** It is not a request for a quick website. If you run it as one, you will get the generic cluster: cream paper, Georgia serif, rust accents, two-column hero, price ledger. That is the failure this system exists to prevent.

**Rules the model must follow, in order. Do not skip a step.**

## Step 0 — The brief

The operator gives you a brief. It must contain: the business (real or fictional — say which), what it sells and at what prices, hours, address, the primary visitor task, what is NOT true (no invented testimonials, ratings, phone numbers, photos of a real business, or extra services unless the brief gives them). If any commercial fact is missing, ask for it or mark it NOT VERIFIED — never invent it.

## Step 1 — Look at real sites (reference intelligence)

Open **3 live websites** in the same category, in your browser/viewer, at desktop and mobile widths. For each, record three separated layers — do not mix them:
- **Observable evidence:** what you actually saw (layout, colours, type, what the hero sells, where prices sit). Cite the URL and the width.
- **Interpretation:** what you think it means (label it as interpretation).
- **Design implications:** one thing to steal, one thing to avoid, one thing to ban for this project.

If you cannot open a live site, say so plainly and record the step as NOT VERIFIED. Never claim a reference you did not open. Never write implications from a URL alone.

## Step 2 — One direction, then the anti-default review

Choose **ONE direction** (not three). State it in one sentence: the thesis. Then run the anti-default review, in writing:
1. Write down what you would produce for a generic prompt on this brief — the default (usually: cream paper, serif display, two-column hero, card grid, rust accent).
2. Compare your direction to it. If they overlap, revise the direction and **state what changed**.
3. Name one **signature element** (the one thing no other site in this category has) and one **aesthetic risk** (what could go wrong with this direction, and why it is worth it).

No direction, no build. If the direction is the default with a different adjective, it is not a direction.

## Step 3 — The Visual Contract (the gate)

Write the contract **before** any code. One page. Every line below is required. The operator (the human) approves this contract before you build — **stop and wait for approval**. Silence is not approval.

Schema versions (2026-12-02): v2.2 is canonical for new projects (28 required fields; the machine validator runs 245 checks; rendered commercial QA runs 13 checks, including check 7 — the hero must render the asset the contract declares). v2.1 and v1.2 stay supported/frozen — do not write a new v2.1 or v1.2 contract. v2 is draft/experimental — do not write a v2 contract. The CTA's canonical location in v2.2 is `hero.primaryCTA` — see CTA below. There is no top-level `cta` object: a contract carrying one fails validation. **External dependencies (v2.2, owner decision 2026-12-02): any CDN is allowed, but EVERY external dependency must be declared in the contract's `external.dependencies` with a fallback — see EXTERNAL below. A build that dies when its CDN dies fails.**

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

HERO — framing (one of: full-bleed-photo / immersive-image /
editorial-asymmetric / text-led / interaction-led). Desktop composition
AND mobile composition, written separately — mobile is an independent
design, not a stack of the desktop.
EVIDENCE — one short line directly below the hero (10–140 chars):
facts from the brief (hours, seats, address) that make the business
feel real. A hero with no evidence line fails the build.
VISUAL SUBJECT — what the hero visual depicts, in plain words. If it
is not the product, say so — the operator judges that at approval.
MAX ELEMENTS — a crowding budget for the hero (1–10 visible
block-level elements). The hero must not be crowded.
CTA — `hero.primaryCTA`: label (the text as rendered) + destination (anchor or URL — it must exist in the built page) + expectedResult (what happens when the visitor clicks it) + placement (in the hero or directly under it). There is no top-level `cta` object — a contract that still carries one fails validation, with a migration hint. The hero is the first impression and determines
50% of it; a primary action that only appears below the fold fails.
TEXT CAP — maximum visible words in any one section (20–300). Too
much text makes visitors scroll mindlessly past crowded content.

MOTION (v2.2) — a motion budget, written before any code. If the site
has no motion at all, say so (library: none) and declare zeros
everywhere — a "none" that hides motion is a lie by omission.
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
Check your own motion by reading your code: files local or declared
CDN with a fallback, load-in duration from the code, guard string
present, parallax centred with oversize covering it, reveal count by
counting class="reveal".

EXTERNAL (v2.2, required) — every external dependency the build loads,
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

Build **one** site from the contract, in a single self-contained HTML file unless the brief says otherwise. Any CDN is allowed, but every external dependency (JS, font, CSS, image) must be declared in the contract's `external.dependencies` with a fallback — and the build must still work with every external blocked (Step 5 proves it with a blocked-external render). Implement every contract line: palette tokens, type scale, hero framing, each section's visual idea, spacing, signature element. Every commercial fact comes from the brief. Interactions must work as represented — a form that looks submittable must submit (or clearly state it is a demo and show a confirmation), a date that is closed must be rejected, a total must add up. Do not invent a fact to make the design work.

## Step 5 — Rendered QA (look at it, do not just read the code)

Open the built file in your browser/viewer and check it live. A code read is not a render. Report only what the render showed.

- **Widths:** 320, 390, 768, 1024, 1280, 1440, 1920. At each: horizontal overflow (inner vs scroll width), console errors, failed requests, external requests (recorded, not a failure — a FAILED external request still fails).
- **Blocked-external render:** reload the page at 1440 and 390 with every http(s) request aborted (the CDN dies). The hero must stay visible, the form (if any) usable, with no page errors and no overflow. A site that dies when its CDN dies FAILS — this is the proof the declared fallbacks work.
- **Contrast:** measure every text colour against its background **as rendered** (see Step 3). List passes and failures with ratios.
- **Layout:** side gutter at 390px (>= 16px for brand, kicker, H1), overlapping text, touch targets >= 44px, line length.
- **Form/interactions:** drive them with real inputs. Empty submit (expect a visible error, never silence), invalid input, the edge state the brief implies (closed day, deadline, invalid time), multi-item totals (compute them by hand and compare).
- **Keyboard:** tab through every focusable element. Count them, note the order, check the focus outline is visible, check the skip link moves **focus** to main (not just the view).
- **Facts:** every price, hour, address and claim on the page against the brief. Flag anything invented, including soft copy (scarcity claims, "near the city centre", flavour descriptions presented as fact).

Write the findings with severity: CRITICAL (broken, contradictory, or illegible), MAJOR (a real defect a visitor would notice), MINOR (polish). Then fix what you found — **at most two correction rounds**, and only accept a revision if it improves the render. Stop after two rounds whether or not it is perfect, and say so.

## Step 6 — Fresh-context critique

After the build and QA, re-read your own renders as if you had never seen the project, with one lens (the operator picks it, or use this default: **composition + hierarchy + typography + spacing**). Judge only what the renders show. Be blunt: a clean bill of health is only useful if it is earned. List defects with severity, section, and width. Do not score the system — only the rendered website.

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
