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
| `src/compiler/compile.mjs` | Contract + content pack → HTML scaffold. Pure function `compileContract(contract, content)`. |
| `src/compiler/validate-contract.mjs` | Structural validation of a v2.7 contract (contract-only, no render). `validateContract(contract, opts)`. |
| `src/compiler/brief-to-contract.mjs` | Brief → draft contract (32 keys) + content pack. `briefToContract(brief)`. |
| `src/compiler/contrast.mjs` | WCAG relative luminance + contrast ratio (same formula as the repo validator). |
| `src/compiler/util.mjs` | `escapeHtml`, `wordCount`, `sectionId` (section name → anchor id). |
| `schemas/brief-v1.schema.json` | JSON Schema for the intake brief. |
| `schemas/visual-contract-v2.7.schema.json` | The contract schema the compiler targets (unchanged). |
| `examples/roda-pagi/brief.json` | Structured intake brief for the golden example (facts only). |
| `examples/roda-pagi/content.json` | Content pack generated from `brief.json` by `ades brief` (generated file, do not hand-edit — edit `brief.json` and regenerate). |
| `test/compiler.test.mjs` | 9 tests (node:test, stdlib only). |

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
   `--assets-manifest` is given), pattern names against `data/patterns/`.
2. **Repo validator** (`scripts/qa-creative-contract-v2.7.mjs`, run by
   `ades build --validate` / `ades validate` when it can be found by walking
   up from the contract): the full 392-check suite, including page-dependent
   checks against the generated `index.html`.

`--validate` fails fast: a structural failure means nothing is generated at
all; a repo-validator failure means the generated files are removed again.
Exit code is 1 in both cases.

## Known honest limits

- **The Roda Pagi contract does not pass `--validate`.** It fails on exactly
  one repo-validator check (`hero.copy.promisesAttested` must be `true`) plus
  one structural check (the extra `colorRoles.signalElements` key). The first
  is a deliberate Fase 1 decision — the H1 is a mood line, not a promise, and
  the compiler will not attest falsely. Resolving it is a schema/contract
  decision for Fase 3 (rewrite the H1 as a promise, or change the gate
  explicitly), not something the compiler may paper over.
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
