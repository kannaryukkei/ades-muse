# ADES compiler — contract → scaffold HTML + CLI (Fase 2)

Fase 2 turns ADES from a prompt pack into a product that builds: a **compiler**
that turns a Visual Contract v2.7 into a working single-file HTML scaffold, a
**CLI** (`ades`) that runs it, and a **brief intake** (`brief.json`) that maps
business facts to a draft contract. Node stdlib only — zero dependencies,
same as the validators.

## Files

| Path | What it is |
|---|---|
| `bin/ades.mjs` | CLI entry (`ades build/validate/brief`). Also exposed as the `ades` bin. |
| `src/compiler/compile.mjs` | Contract + content pack → HTML scaffold. Pure function `compileContract(contract, content, options)` — `options.resourcesDir` resolves declared resources (Fase 6A) into a plain-text "Dibangun Dengan" footer credit. |
| `src/compiler/validate-contract.mjs` | Structural validation of a v2.7 contract (contract-only, no render). `validateContract(contract, opts)` — `opts.resourcesDir` validates declared resources against `data/resources/` (Fase 6A). |
| `src/compiler/brief-to-contract.mjs` | Brief → draft contract (32 keys) + content pack. `briefToContract(brief)`. |
| `src/compiler/contrast.mjs` | WCAG relative luminance + contrast ratio (same formula as the repo validator). |
| `src/compiler/util.mjs` | `escapeHtml`, `wordCount`, `sectionId` (section name → anchor id). |
| `schemas/brief-v1.schema.json` | JSON Schema for the intake brief. |
| `schemas/visual-contract-v2.7.schema.json` | The contract schema the compiler targets (v2.7 + optional `resources`, Fase 6A — the 32 required keys are unchanged). |
| `examples/roda-pagi/brief.json` | Structured intake brief for the golden example (facts only). |
| `examples/roda-pagi/content.json` | Content pack generated from `brief.json` by `ades brief` (generated file, do not hand-edit — edit `brief.json` and regenerate). |
| `test/compiler.test.mjs` | 9 tests (node:test, stdlib only). |
| `data/resources/` | One JSON record per external resource (Fase 6A) — name, repo, verified license, use, status. See `docs/resource-registry.md`. |
| `docs/resource-registry.md` | Registry format, license rule, full table, and how contracts declare resources (Fase 6A). |

## Usage

```sh
# 1. Brief -> draft contract + content pack (DRAFT, never a passing contract)
node bin/ades.mjs brief examples/roda-pagi/brief.json -o /tmp/roda-pagi-draft
#    -> /tmp/roda-pagi-draft/visual-contract.json + content.json

# 2. Contract (+ content pack) -> scaffold HTML
node bin/ades.mjs build examples/roda-pagi/visual-contract.json \
  --content examples/roda-pagi/content.json -o /tmp/roda-pagi-site
#    -> /tmp/roda-pagi-site/index.html + visual-contract.json

# 3. Strict mode: refuse to generate unless the contract passes BOTH the
#    structural check AND the repo validator (scripts/qa-creative-contract-v2.7.mjs)
node bin/ades.mjs build <contract.json> --content <content.json> -o <dir> --validate

# 4. Validate a contract without building
node bin/ades.mjs validate <contract.json> [--assets-manifest <json>]
```

`npm` shortcuts (after `npm ci`): `npm run build -- <contract.json> --content <content.json> -o <dir>`,
`npm run ades:validate -- <contract.json>`, `npm run ades:brief -- <brief.json> -o <dir>`.

## What the compiler does — and does not do

**Contract → design + gates.** Palette tokens become CSS variables; type scale
becomes `body`/`h1`/`h2` sizes; hero becomes the photo field (48% desktop,
18vh top band on mobile), two-tone H1 (highlighted line → highlight colour,
other lines → action colour), live-status numeral, evidence line, CTA row;
sections become shells by `layoutPattern` (hero, price-board, steps, gallery,
timetable, form, single-column, plus a generic shell for the other patterns);
imagery becomes `<figure><img><figcaption>`; motion becomes the GSAP layer
(parameterised by `motion.*`) or nothing at all when `mode: none`; the
reduced-motion guard is always emitted.

**Content pack → copy.** The contract does not specify H2 headlines, service
descriptions, step bodies, timetable rows, FAQ answers, or footer columns, so
that copy comes from `content.json` (produced by `ades brief` from the brief).
**The compiler never invents copy.** A missing copy slot renders as a visible
`TODO:` placeholder and is listed in the build report. A build with TODOs is a
scaffold, not a site.

**Gate-shaped output.** The renderer enforces the countable gates: exactly
`motion.revealCount` `.reveal` elements (warns on mismatch), exactly the six
structural signal placements (header CTA, hero CTA, submit, status pill,
closed-day marker, H1 accent line) within `signalMaxElements`, gallery
figures ≥ `galleryMin`, FAQ `<details>` ≥ `faqMin`, visible words per section
≤ `text.maxWordsPerSection` (hidden error/confirm panels excluded, matching
qa-commercial check 3), H1 lines ≤ `copy.maxWordsPerLine`.

## Validation: two layers

1. **Structural** (`validate-contract.mjs`, contract-only): the 32 top-level
   keys exactly (no extras — stricter than the repo validator, which only
   checks top-level keys; this is what caught the `colorRoles.signalElements`
   extra key in the Fase 1 Roda Pagi contract), contrast ratios recomputed
   from hex (±0.05 tolerance, raw values vs thresholds), signal/loud/photo
   rules, motion mode consistency, asset existence (when a contract dir or
   `--assets-manifest` is given), pattern names against `data/patterns/`,
   resource slugs against `data/resources/` + license-verified status
   (Fase 6A — a `pending` or unknown resource fails validation).
2. **Repo validator** (`scripts/qa-creative-contract-v2.7.mjs`, run by
   `ades build --validate` / `ades validate` when it can be found by walking
   up from the contract): the full 392-check suite, including page-dependent
   checks against the generated `index.html`.

`--validate` fails fast: a structural failure means nothing is generated at
all; a repo-validator failure means the generated files are removed again.
Exit code is 1 in both cases.

## Resources (Fase 6A)

A contract may declare external resources from the registry:

```json
"resources": [
  { "resource": "tailwindcss", "use": "Design tokens: warna, spacing, dan radius konsisten di semua komponen." }
]
```

`resources` is an OPTIONAL top-level field — contracts without it validate
exactly as before. The structural validator fails on an unknown slug or a
record whose `status` is not `verified` (an unverified license is never
built on); the compiler renders verified resources as a plain-text
"Dibangun Dengan" credit in the footer (no hyperlinks — credits are not
loaded dependencies, and a link would trip the repo validator's
external-URL gate). Declared resources add footer words, which count toward
`text.maxWordsPerSection` for the Footer section. Full format, license
rule, and the verified table: `docs/resource-registry.md`.

## Known honest limits

- **The Roda Pagi contract passes `--validate` since Fase 4A** (2026-12-11):
  the last structural failure — the extra `colorRoles.signalElements` key —
  was removed from the contract (schema hygiene; the key was never read by
  the compiler, which hardcodes the six signal placements). The
  `hero.copy` gate was already resolved in Fase 3C: the H1 is a DECLARED
  mood line (`hero.copy.kind: "mood"`, `promisesAttested: false` as an
  explicit declaration, plus a `moodNote` saying why it is not a promise
  and where the checkable claims live) — the old deliberate Fase 1 failure
  is gone because the gate itself was changed explicitly (schema v2.7 +
  repo validator + compiler gate), not because anything was attested
  falsely. A draft still cannot pass the copy gate: it declares no kind.
  One staging caveat remains: `ades build` does not copy `vendor/` or the
  photos into the output dir, so `--validate` on a fresh dir fails the
  generated-site repo validator on `motion.files` / imagery existence
  (the Fase 3C artefact). Stage `vendor/` + `assets/` into the output dir
  first — or build into the example dir — and `--validate` exits 0
  (structural 142/142, repo validator 394/394). Fase 4A also fixed a
  dormant CLI bug on that path: `REPO_ROOT_HINT` in `bin/ades.mjs` pointed
  one level above the repo root, so the repo validator could not be found
  for contracts outside the repo tree (in-tree builds never hit the
  fallback); it now points at the repo root.
- **The contract under-specifies commercial copy.** Services, prices, hours,
  steps, FAQ and headlines live in the content pack, not in contract v2.7.
  Folding those fields into the contract schema (a v2.8 decision) is Fase 3
  work; until then the content pack is the explicit, documented boundary.
- **Scaffold ≠ releasable site.** The compiler guarantees structure and
  countable gates. Rendered QA (`qa-site`, `qa-commercial`), a stranger test,
  and the operator's verdict are still required before release — see
  `docs/sellable-bar.md`. The compiler output says so in its own report.
- **H1 scale follows the contract, not the golden HTML.** The contract says
  `clamp(40px, 7vw, 84px)`; the hand-built golden HTML uses
  `clamp(36px, 6.5vw, 72px)`. The compiler trusts the contract. If the render
  proves the contract value wrong, fix the contract.
- **Dead code from the golden file is not reproduced.** `.facts-row` (defined
  but never used) and the `--line` variable (declared, never referenced) are
  dropped; the `.todo` rule is added. Both are noted in the regeneration diff.

## Regeneration proof (Roda Pagi, 2026-12-11)

`ades build` on the golden contract + the content pack generated from
`brief.json` reproduces the golden `index.html` at **93.1% identical lines**
(568/610; golden file 607 lines). The remaining diffs are: contract-canonical
values where the contract and the hand-built HTML disagree (H1 clamp,
`clamp()` spacing, kicker case — rendered identically via CSS uppercase),
formatting (CSS variables one-per-line, blank lines, comments), the two dead
rules dropped above, the `.todo` rule added, and safer generic JS
(`nowLocal()` instead of `nowJakarta()`, null-guards before listeners).
No content, price, name, or testimonial was invented: every word in the
generated file comes from the contract or the content pack.

Verification actually run (local mirror of `main` @ `c7fe318d`, with the
`--assets-manifest` sizes from the repo tree listing):

- Repo validator on the generated site: **391/392 PASS** — identical to the
  golden build, the single FAIL being the intentional `promisesAttested`.
- `ades build --validate` on the golden contract: **refuses, exit 1**,
  nothing generated (structural 138/140: the two honest failures above;
  imagery passes via the manifest).
- `node --test test/compiler.test.mjs`: **9/9 pass**.
- Rendered QA (`qa-site` / `qa-commercial`, Playwright): **NOT RUN in this
  environment for the generated site** — see Fase 2 report; run
  `npm run qa:roda-pagi` in a checkout with Chromium before relying on it.

## Fase 3C re-verification (2026-12-11, local mirror of `main` @ `5217b037`)

Patch set: `workspace/ades-phase3/promises/patches/` (validator v2.7,
schema v2.7, golden contract, compiler gate + draft comment, compiler
tests, v27 fixture, this doc, `bin/ades.mjs`, `README.md`, `ADES.md`,
`gpt/ADES-MUSE-GPT.md`). Decision: OPSI B — the gate was changed
explicitly (`hero.copy.kind: "promise" | "mood"` + `moodNote`); the H1 was
NOT rewritten and nothing was attested falsely. Numbers actually run,
before → after the patch, same procedure both sides:

- Repo validator on the golden build: **391/392 → 394/394 PASS** — the
  single deliberate `promisesAttested` FAIL is gone; the suite grew by the
  two new v2.7 checks (`kind`, `moodNote`).
- Repo validator on the generated site (same `--assets-manifest`
  procedure): **389/392 → 392/394** — the remaining 2 FAILs are
  `motion.files[0]/[1] exists on disk`, an artifact of the generated dir
  not containing vendor JS (`ades build` does not copy `vendor/`); they
  are identical before and after the patch and are not caused by it.
  Generated `index.html` is byte-identical to the unpatched build, so the
  93.1% regeneration figure above is unchanged.
- `ades build --validate` on the golden contract: **refuses, exit 1**,
  nothing generated (structural **141/142**: the one honest failure is
  the `colorRoles.signalElements` extra key).
- `node --test test/compiler.test.mjs`: **13/13 pass** (was 9/9; +4 Fase 3C
  tests: mood without note fails, mood attested true fails, promise
  attested false fails, promise attested true passes the copy gate).
- `node --test test/validate-v24..v27.test.mjs test/v27-static-page.test.mjs`:
  **76/76 pass**. Frozen v2.4–v2.6 fixtures produce byte-identical FAIL
  lists before and after the patch (the old `promisesAttested` rule is
  preserved for them).
- `node --test test/qa-creative-contract.test.mjs`: **46/48** — the same 2
  pre-existing failures as on unpatched `main` (both in the frozen v2.2
  branch, which rejects the migrated golden contract's `schemaVersion`
  2.7); not caused by this patch, not fixed by it.
- Rendered QA (`qa-site` / `qa-commercial`, Playwright): **NOT RUN in this
  environment for the generated site** — same as Fase 2; run
  `npm run qa:roda-pagi` in a checkout with Chromium before relying on it.

## Fase 6B (2026-12-11): Senja + Arunika patterns

The compiler could only build Roda Pagi shapes (renderer, layout and
section names hardcoded to it). Pangkas Senja (owner score 9) and Arunika
(8.5) entered the repo as contracts in Fase 5, but 6/9 Senja sections and
5/11 Arunika sections had no dedicated renderer. Fase 6B teaches the
compiler those patterns, proven by regenerating both originals and
diffing — no pattern is claimed usable until its regeneration proves it.

New renderers (`src/compiler/compile.mjs`): `renderCardGrid` (service
cards with a computed dimensional price-range annotation, barber cards
with photos + pick links, rule cards), `renderProcess` (photo-less
numbered steps; sticky scrollytelling variant with an IntersectionObserver
big number + rail), `renderTestimonials`, `renderCtaBand`,
`renderReferenceGrid`, `renderMarquee` (hero handoff kind `marquee`,
items looped x2, CSS animation, pause on hover). Hero patterns:
`monument-wordmark-hero` (text H1 visually hidden, giant outline wordmark
from the last word of `shortName`, size from `type.scale.display`, fill
22% / stroke 2.5px 90% of `highlightColor`) and `annotated-hero-photo`
(eye-toggle button + dots/labels from `content.heroAnnotations`).

Semantic theme (`themeFor()`): CSS reads `--c-*` vars derived from the
contract's own tokens/roles — never hardcoded token names. `isDark` is
the "ink" token's luminance > 0.5. Page bg is the brand token on dark
contracts (Arunika bg #141311 exact), "paper" on light ones. Round 3
adds on-dark variants: `--c-muted-on-dark` / `--c-signal-on-dark` /
`--c-signal-on-surface` — the muted/signal token lightened toward white
until it passes 4.5:1 on the dark surface, returned unchanged when it
already passes (Roda/Arunika output identical for those vars; Senja
steel #6E4B32 and ember #B23E0F were 2.26:1 / 2.98:1 on espresso).

H1 rule: the highlighted line takes `highlightColor`; the LAST line takes
`actionColor`; other lines are plain. No new contract field (schema v2.7
forbids extra hero keys). This is exactly the Roda Pagi rule for a 2-line
H1, and it matches Arunika (only line 3 amber).

`sectionId()` is the full slug of the section name — no Roda Pagi
mapping. Exceptions: a name containing "(form)" takes "pesan"; "Footer"
takes "footer". A form section without the marker slugs from its name
("Booking Kursi Kamu" -> "booking-kursi-kamu"). All nav hrefs and CTA
destinations in the content packs and contracts were updated to the new
slugs.

Generic booking form: when `content.booking` exists, the form is option
grids (service / barber / time-slot radios), a live summary + completeness
meter, and a WhatsApp handoff when `booking.waNumber` is set (Arunika's
verbatim message template); otherwise a demo confirm panel (Senja).
Without `content.booking` the legacy Roda Pagi form is kept verbatim.
Round 3: the summary lives OUTSIDE the `<form>` in a sticky dark aside
(form left 1.55fr, aside right 1fr — the original's split; qa-site reads
any `.summary` inside the form as a confirmation), and card pick links
(`data-pick-service` / `data-pick-barber`) preselect the matching radio
via a document-level handler that does not preventDefault.

Motion is real, not decorative: the scaffold vendors and runs the
originals' own motion — Senja GSAP 3.12.5 + ScrollTrigger + Lenis 1.1.18
(the v41 file carries only guarded custom code; the scaffold vendors the
libs) with the source's own pin (scale 1.0 -> 0.3, trigger `.hero`,
`+=60%`, scrub, desktop >= 1021px only, `pinType: 'transform'`) and its
Lenis policy (off on touch + reduced motion). Arunika loads GSAP 3.12.5
from the jsdelivr CDN declared in its `external.dependencies`, with
vendored copies as `onerror` fallback. `motion.files` entries are emitted
verbatim as `<script src>`; font/css deps become `<link>`s with the URL
emitted raw (the repo validator matches the declared URL verbatim).

Regeneration (method: `workspace/ades-phase6/diff_sim.py` — visible text
is script/style/tags stripped, entities unescaped, whitespace collapsed,
lowercased; similarity is `difflib.SequenceMatcher` ratio, token recall
is the fraction of the original's deduped word tokens, len >= 3, present
in the generated text):

- Senja: similarity **7.0% -> 18.0%**, token recall **70.1% -> 84.2%**,
  headings 9/10 -> 10/10. Structural **161/161**, repo validator
  **460/460**. qa-site **0 CRITICAL, 1 MAJOR, 1 MINOR** (was 3/16/21):
  the MAJOR is an axe color-contrast node on the wordmark — axe rates the
  22% fill (1.55:1) and does not model the 2.5px 90%-gold stroke that
  carries the legibility; the fill is the original's own value, so it is
  kept and reported, not changed to pass. The MINOR is the totals check,
  which cannot apply to this form shape (no quantities).
- Arunika: similarity **5.4% -> 16.7%** (round 2: 17.1%; the 0.4pp drop
  is DOM order only — the summary and the Kunjungi blocks moved, no
  visible text changed), token recall **31.1% -> 60.4%**, headings 10/11
  -> 11/11. Structural **173/173**, repo validator **511/511**. qa-site
  **0 CRITICAL, 60 MAJOR, 1 MINOR** — all 60 MAJORs are the sandbox proxy
  blocking Chromium's network for the 3 declared CDN URLs (Google Fonts
  + 2x GSAP jsdelivr, 3 URLs x 10 widths x console+request); the URLs
  verify with curl and the vendored fallback loads. The MINOR is the
  totals check, same as Senja.
- Roda Pagi: structural **137/137**, repo validator **394/394**; qa-site
  **QA PASS — 0/0/0** (baseline 0/3/0; the FAQ overlaps are fixed by the
  closed-details rule). Pilot 1: structural **134/134**, repo validator
  **399/399** (its H1 line 1 is now plain ink instead of green — the new
  H1 rule; v1 was already judged a design failure and v2 is Fase 6C).
- CLS: Senja pin 0.4735 -> **0.0000** (`pinType: 'transform'`); the hero
  top holds at 0 across scroll 100-600, then releases.
- `node --test test/compiler.test.mjs`: **23/23 pass** (was 19/19; +4
  round-3 tests: barber photos + pick links, summary outside the form,
  on-dark contrast vars, layout fixes).

Word-count overages are reported, NOT fixed by trimming: the faithful
forms and the reference wall exceed `text.maxWordsPerSection=160`
(Senja form 191 vs the original's ~175; Arunika form 169 vs the
original's 162; Arunika reference wall 222 vs the original's 1298).
qa-commercial check 3 flags them; the gate stands. Other qa-commercial
residuals: Senja check 14 (focal-point — the visible H1 is a `<p>`
wordmark, the real `<h1>` is visually hidden, so the check's "the loud
element must be the H1" premise cannot hold for this pattern) and check
18 (pin — the check samples every 400px and cannot resolve the
original's own 524px `+=60%` pin range; the pin demonstrably holds, see
the CLS probe); Arunika checks 8 (highlight = ink by the contract's own
declaration, matching the original), 15 (signal count 9 vs cap 6 — the
rendered count includes the original's amber marquee, badges, meter and
rail fill), hero evidence text and hero element count (pre-existing Fase
6B gaps, not round-3 regressions).

Rebase note (2026-12-11): this work was rebased onto `main` @ `e0776ec1`
(Phase 6A, landed while Fase 6B was in progress). Phase 6A touched
`src/compiler/compile.mjs` (resources footer credit), `src/compiler/
validate-contract.mjs` (optional-resources check) and this doc; the 6B
changes were re-applied on top, and the structural counts moved by the
one 6A resources check (golden contract 142 -> 143). The regeneration
and QA numbers above were re-verified after the rebase.

Known unverified: the stranger test was never run; barber photos are not
in the repo until the user uploads them via GitHub web (binary assets
cannot be pushed via the connector); the pin uses GSAP 3.12.5 while the
original's comment names 3.13; the reveal stagger/spring easing is the
scaffold's approximation (the contract's `springEasing` is empty).

## Fase 6C (2026-12-11): Pilot 1 v2 rebuild + form-less order CTAs + mobile hero fix

Pilot 1 v1 was judged a total design failure by the owner (score 5 —
"just a copy of Roda Pagi"). v2 is a REBUILD on the Fase 6B patterns,
not a patch: a Senja monument-wordmark hero (giant outline ADES wordmark,
text H1 visually hidden), an Arunika marquee handoff under the hero, an
Arunika sticky-scrollytelling process, an Arunika four-rule Kenapa grid,
and an Arunika closing CTA band. The single service is one large card
(`card-grid`), not a price board; the form is gone — conversion is
WhatsApp chat. Facts are unchanged (WA +62 812-4602-7946, 24-hour
consultation, Starter Rp1.500.000, 2 revisions, 7–14 working days, Roda
Pagi as the internal example, no business tier). Proof of difference vs
Roda Pagi (`workspace/ades-phase6/diff_sim.py`): visible-text similarity
**3.0%**, 0/6 Roda headings present in v2; section/pattern table —
Hero hero (wordmark vs photo-field H1), Layanan card-grid (vs
price-board), Cara Kerja process sticky (vs steps), Kenapa ADES card-grid
(new), Contoh Nyata gallery (same), Jam & Lokasi timetable (same), Siap
Pesan? cta-band (new), Footer single-column (same); the form section is
removed and a marquee handoff is added. v1 vs v2 similarity is 69.7%
(same facts, new structure), token recall 98.8%.

Two compiler fixes (`src/compiler/compile.mjs`, both covered by new
tests, 25/25):

- **Form-less order CTAs (dead `#pesan` fix).** v1 shipped two "Pesan
  paket starter" buttons pointing at `href="#pesan"` — an id that does
  not exist. `compileContract` now computes `ctx.orderHref`: the form
  anchor when a form section exists (unchanged for Roda/Senja/Arunika),
  otherwise the hero primary CTA destination (WhatsApp for Pilot 1).
  All five `href="#${ctx.formId}"` sites (price-board, barber/service
  pick links, CTA band, timetable button) use it. The v2 build has
  zero `#pesan` links and five `wa.me/6281246027946` order links.
- **Mobile hero dead padding.** The generic `section{padding:56px 0}`
  put 56px of dead space above the mobile photo band and pushed the
  Pilot 1 hero CTA below the 844px fold (v1: CTA top 894px). The
  `<=640px` query now zeroes the hero's top padding
  (`.hero{padding-top:0}`); the photo band sits directly under the
  header. Measured at 390x844 (Playwright): hero CTA top **755px**,
  bottom **803px** — fully inside the viewport, evidence bottom 739px,
  zero horizontal overflow. The secondary ghost link still wraps to a
  second row (bottom 862px, 18px below the fold) — reported, not fixed
  by shortening labels.

Resources (Fase 6A) verified live in this phase: the v2 contract
declares `gsap` + `playwright` (both `verified` in `data/resources/`);
the build reports "resources declared: 2, credited: 2" and the footer
carries "Dibangun dengan: GSAP (...) — ...; Playwright (Apache-2.0) —
...". Note the build only finds the registry when the contract lives
under the repo tree (`findUp` from the contract dir); a contract staged
outside the repo builds with "resource not in the registry" warnings and
no credit. The `playwright` registry record still says QA is "planned,
not run live" — stale since Fase 6B, which ran Playwright qa-site on all
four sites; the v2 `use` string states the true current use (rendered QA
via Playwright) and the record is flagged for a registry sync, not
edited here.

QA tooling fix, not a gate loosening (`scripts/qa-commercial.mjs`):
the handoff detector read `hero.nextElementSibling`, which is `null`
when GSAP pins the hero (the pin wraps it in a `.pin-spacer`); the
marquee — verified present directly below the hero in the HTML — was
missed, failing check 11. The detector now also checks the pin-spacer's
next sibling. Drift check: Arunika 21/28 (unchanged), Senja 25/28
(unchanged), Roda Pagi COMMERCIAL PASS (unchanged).

v2 gates (2026-12-11, staging `examples/ades-landing-page-v2/`):
`ades build --validate` structural **156/156**, repo validator
**417/417**; reveals 13/13; compiler signal list 4/6; all section word
counts <= 160. qa-site **QA PASS — 0/0/0** (CLS 0, overflow 0).
qa-commercial **26/28** — the 2 FAILs are the known Senja-class
residuals of the monument-wordmark pattern, reported not fixed: check
14 (focal-point — hidden H1 + wordmark = 2 loud elements, exactly as
Senja) and check 18 (pin — the check samples every 400px and cannot
resolve the ~420px `+=60%` pin range; the pin demonstrably holds —
hero top 0.1 at scroll 400 vs -307.9 unpinned — and qa-site CLS is 0).
Roda Pagi regression: rebuilt with the new compiler, the pushed
`index.html` differs by exactly 4 lines (the mobile hero CSS rule +
comment); structural 143/143, repo validator 395/395, qa-site 0/0/0,
qa-commercial PASS — Roda Pagi is not broken.

Known unverified: the stranger test was never run; the mobile CTA was
measured in headless Chromium, not on the owner's phone (the phone
check remains the arbiter for feel); the ghost link sits 18px below the
mobile fold (see above).
