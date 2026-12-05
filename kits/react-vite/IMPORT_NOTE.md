# React + Vite implementation kit — import note

**Source:** `kannaryukkei/ai-design-exploration-synthesis` @ `98e061de197cc744e962432dc56fee5b59f39f55`
— `core/implementation-kits/react-vite/` (README 15,125 B; `creative-contract.example.json`
3,196 B; `package.json`; `package-lock.json` 63,035 B; `vite.config.js`; `tsconfig.app.json`;
`playwright.config.js` + `playwright.starter.config.js`; `src/` 6 files; `scripts/` 12 files;
`tests/` 2 files; `public/` 2 SVGs). Every file in this directory is byte-identical to its
source blob (20 files spot-checked by blob SHA on import, 0 mismatches; the full
35-file reconstruction was verified the same way before copying). Nothing was edited.
**Imported:** 2026-12-05, rank 8, Phase 4. No `node_modules/`, `dist/`, `test-results/`,
or `playwright-report/` was imported (the kit's own `.gitignore` excludes them).

## What the kit is

A runnable, optional React 19 + TypeScript + Vite 8 + Tailwind 4 scaffold: a neutral
default route, an opt-in component playground at `/__kit-playground`, reusable primitives
(responsive `SiteHeader`, reduced-motion-aware `Reveal`, native accessible `Accordion`,
responsive `MediaFrame` with `srcSet`/`sizes`/`<picture>` sources), and the runners
(`qa-creative-contract`, `qa-site`, `typography-audit`, `quality-gates`,
`inspect-github-repo`, `verify-build`). Pinned dependencies (Motion 14.14.0, Lucide 1.82.0).
It is an implementation starter, not a visual template and not a requirement for every
website — the kit's own README says so, and Muse's default stays a single static HTML
file (Step 5: a framework only when the brief genuinely needs one; the kit does not
override the "Do NOT adopt React" default — it is the scaffold for the case where a
framework is justified, nothing more).

## Verification runs (executed in this rank — verbatim results)

Reconstruction: all kit files + the NARA example site re-fetched via the GitHub MCP
(paced, zero 429s) and verified byte-identical by blob SHA before any run. Node v24.22.1,
npm 10.9.4, Playwright Chromium already present in the VM cache.

| Run | Command | Result |
|---|---|---|
| Install | `npm install` | EXIT 0 — `added 52 packages in 2m` |
| Locked install | `npm ci` (lockfile) | EXIT 0 — `added 51 packages in 4s` |
| Typecheck + build | `npm run check` | EXIT 0 — `vite v8.4.0 building… ✓ 2587 modules transformed… ✓ built in 3.23s` (1.07s on re-run after `npm ci`) |
| Output verify | `npm run verify` | EXIT 0 — `Build output verified: 4 assets.` |
| Unit tests | `npm run test:unit` | **EXIT 1 — 58 tests, 56 pass, 2 fail** (see defect below) |
| Unit tests, 5 files | `node --test` on the 5 runnable files | 57 tests, 56 pass, 1 fail (the `qa-site.test.mjs` file-level failure) |
| Browser suite (kit) | `npm run test:e2e` | EXIT 0 — `9 passed (37.6s)` |
| Browser suite (NARA starter) | `npm run test:starter` | EXIT 0 — `12 passed (13.9s)` (after reconstructing the NARA example site; the first attempt without it failed with `Timed out waiting 60000ms from config.webServer`) |
| Creative runner on the example | `node scripts/qa-creative-contract.mjs --url http://127.0.0.1:4173 --contract creative-contract.example.json --output test-results/creative/report.json --capture-only true` | EXIT 2 — `{"disposition": "CONTRACT_INVALID", "errors": ["direction.visualFingerprint is required.", "direction.counterfactualEvidence is required."]}` |
| Site auditor on the kit preview | `node scripts/qa-site.mjs --url http://127.0.0.1:4173 --routes / --output test-results/site-qa/kit/report.json` | EXIT 0 — `checks: 18, failures: 0, disposition: READY_FOR_OPERATOR_REVIEW` |
| Full `npm run qa` | `check && verify && test:unit && test:e2e && test:starter` | **FAILS** — because `test:unit` fails (below). Every other stage passes. |

**Workflow** (`.github/workflows/ades-quality.yml`, source blob `19b79ef11a59…`, 4,328 B):
read in full in this rank. It runs `npm ci`, `npm run check`, `npm run verify`,
`node --check` on the runners, `npm run test:unit`, Playwright Chromium install, then
`qa:site` audits of the kit (port 4173), the NARA example (4174), and the Nusa Forma
business example (4175, 9 routes), then `test:e2e && test:starter`, uploading browser
evidence as an artifact. It was **not** executed as a GitHub Actions run (no such run is
possible from this rank); its steps were simulated locally except the Nusa Forma audit
(the business example site was not imported — see below) and the Actions run itself.
Muse already has its own `.github/workflows/ades-quality.yml` ("ADES quality", repo-scoped:
`npm ci` + `npm test` + `qa:roda-pagi` + `qa:v27:static`) — a name collision, not a
duplicate. Merging the kit's steps into Muse's CI is a coordinator decision; this rank
does not touch `.github/`. Consequence of the merge question: the source workflow's
`test:unit` step **fails as committed** (below), so no merged workflow can go green
until the defect is fixed.

## KNOWN DEFECT — `test:unit` fails at source HEAD (scaffold-only caveat)

Two test files are syntactically invalid **as committed** in the source repo. This is
not a fetch artefact: the fetched bytes match the committed blob SHAs exactly
(`qa-site.test.mjs` `2425e209a9c3…`, `qa-ades-contract.test.mjs` `0a9065aa9753…`).

1. `scripts/qa-site.test.mjs`, test "canonical ADES Quality workflow always runs
   browser QA" (line ~183): the source contains literal `\n` sequences where real
   newlines belong —
   `assert.match(workflow, /npm run test:e2e && npm run test:starter/);\n  assert.doesNotMatch(workflow, /if:\\s*github\\.event_name\\s*==\\s*workflow_dispatch/);\n  assert.match(workflow, /if: always\\`
   — and the test's closing lines are mangled. `node --check` fails:
   `SyntaxError: Invalid or unexpected token` at line 183. Its 11 tests never execute.
2. `scripts/qa-ades-contract.test.mjs`, test "north-star covers whole-site structure
   and high-resolution responsive detail" (lines 21–26): the same corruption —
   `assert.match(guide, /whole-site overview frame/);\n  assert.match(guide, /whole-site overview\/contact sheet/);\n …`
   `node --check` fails the same way. Its 12 tests never execute — including the lean
   guard test (see `docs/methodology/visual-contract/lean-single-agent-consistency.md`
   §4), which is therefore doubly broken: it does not parse, and even parsed it would
   not catch the Brief §5 line 132 contradiction.

**Exact fix (for the coordinator, not applied here):** in each file, replace the literal
`\n` sequences at the affected lines with real newlines and restore the mangled regex
escapes (`\\s` → `\s`, `\\(` → `\(`) so the statements parse as the surrounding code
does. Then re-run `npm run test:unit` — the expected result is 79 tests passing (30 +
11 + 12 + 11 + 11 + 4 across the six files), but that result has **not** been observed
and must not be claimed until the fixed files are actually run.

**What still passes:** the 56 tests in the four runnable files all pass, including all
30 `qa-creative-contract` tests (selector resolution, invalid mappings, missing-mobile
detection, word-count/reading-time, intrinsic scale, CTA destinations, gate
dispositions) and all 11 `quality-gates` + 11 `typography-audit` + 4
`inspect-github-repo` tests.

## Layout coupling — the guard test is not runnable as-imported

`scripts/qa-ades-contract.test.mjs` reads `../../ADES_GUIDE.md`,
`../../ADES_PROJECT_BRIEF.md`, `../README.md`, and
`../.github/workflows/ades-quality.yml` relative to the kit directory — paths that only
resolve inside the source repo's layout (`core/` + repo root). In Muse's layout
(`kits/react-vite/`) they do not resolve to the same files: Muse has no `ADES_GUIDE.md`,
no `ADES_PROJECT_BRIEF.md` at the kit's parent, and its `.github/workflows/` holds
different files. The file is imported verbatim as a record of the source's guard
assertions; it is not runnable here, and no Muse test runs it. Adapting it to Muse's
layout (and to Muse's own Brief) is coordinator work, not done in this rank.

## What the kit is not

- **Not a template.** The default route is a neutral canvas (`data-ades-neutral-shell`);
  the playground is a test surface, not a starting design. The kit README forbids copying
  playground composition into production without independent justification and approval.
- **Not the contract.** The kit's `creative-contract.example.json` is schema-v2, a
  production-candidate acceptance contract — not Muse's Visual Contract v2.6/v2.7. The
  example is a placeholder (all gates `NOT_VERIFIED`, empty fingerprint/evidence, no
  `selectorByViewport`) and fails its own runner's validation. The full diff is in
  `docs/methodology/visual-contract/creative-contract-schema-diff.md`.
- **Not a passing `npm run qa`.** See the defect above. Do not present the kit as
  fully green until the two test files are fixed and `test:unit` is re-run.
- **Not Karsa.** Reconciliation vs Karsa (A4, tested commit `ffdf97e7…`, 19/19 Playwright):
  the kit is the reusable scaffold; Karsa is the proven built site. Do not duplicate
  Karsa into the kit, and do not present the kit as a proven site — the kit's own
  evidence is its 9 + 12 browser tests, not a shipped client site.

## Dependencies on the NARA example site

The kit's `test:starter` serves `../../../products/starter/examples/nara-objects/website`
(port 4179) — that site is imported alongside the kit at
`products/starter/examples/nara-objects/` (text files + 6 WebP assets, blob-SHA verified)
so the kit's browser QA is runnable in Muse's layout. The Nusa Forma business example
site was **not** imported (not verified in this rank); the source workflow's Nusa Forma
audit step therefore cannot run from this import, and the kit's `qa:site` audit of it is
NOT VERIFIED.

## Typography floors (for the record — kit vs Muse)

The kit's floors (README + `typography-audit.mjs`): body copy ≥14px (target ~16px),
controls ≥13px, secondary labels/metadata ≥11px, body line-height ≥1.4. Muse's ACFIX
floors are stricter on body (≥15px). The kit's floors are legibility floors for the
scaffold's own suites, not a Muse gate change; no Muse QA file was altered for them.
