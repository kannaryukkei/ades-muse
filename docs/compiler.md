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
