# ADES resource registry — `data/resources/` (Fase 6A)

**Built:** 2026-12-11 · **Status:** 25 records, all `verified`.

## Why this registry exists

Arunika Barbershop — the 8.5/10 benchmark — was built by mining named
patterns from ~18 public repos, and its page carries a "Dibangun Dengan" wall
listing its sources: name, repo, what each one does on the page, and its
state (used directly, pattern only, deliberately not used, planned). The
ADES compiler was closed: the only vendored library was GSAP copied from
Roda Pagi, with no mechanism for a contract to declare a resource, no
license check, and no credits in the output.

This registry is the mechanism. A contract may declare resources from it
(`resources: [{ "resource": "<slug>", "use": "<what it does on this site>" }]`);
the structural validator refuses any name that is not in the registry and
any record whose `status` is not `verified`; the compiler renders the
declared resources as a plain-text "Dibangun Dengan" credit in the footer
(no hyperlinks — a link would be an undeclared external URL in the built
page and would fail the repo validator's external-dependency gate).

## Record format

One JSON file per resource at `data/resources/<slug>.json`, following the
pattern-library convention (`data/patterns/<slug>.json` — one record per
file, kebab-case slug). Every record has exactly these 13 fields:

| Field | Meaning |
|---|---|
| `name` | Registry slug (kebab-case, unique, = filename). |
| `displayName` | Human name as the source site writes it. |
| `repo` | Canonical `owner/repo` (after a move, the NEW location). |
| `url` | `https://github.com/<repo>`. |
| `license` | SPDX id when one exists; otherwise the exact license name as the repo states it. |
| `licenseUrl` | Where the license text lives (repo LICENSE file, or the vendor's license page when the repo carries none). |
| `licenseVerified` | Date the license was verified (`YYYY-MM-DD`). |
| `licenseVerifiedVia` | HOW it was verified — the exact source, so a later check can repeat it. |
| `kind` | `pattern` / `library` / `icon-set` / `font` / `tool` / `audit-pattern` / `audit-standard` / `process-pattern`. `pattern` means only the pattern was used (rewritten as local CSS/JS); `library` means code is loaded. |
| `use` | What the resource does on the site that declares it — copied from that site's own "Dibangun Dengan" card where one exists, never invented. |
| `arunikaState` | The state string from Arunika's card (`pola dipakai`, `dipakai langsung`, `acuan saja`, `alternatif, tidak dipakai`, `pola QA (direncanakan)`, …). Empty of meaning for non-Arunika resources. |
| `usedBy` | ADES example sites verified to use it (`roda-pagi`, `pangkas-senja`, `arunika`, `ades-landing-page`). Empty means: in the registry, license verified, but no ADES site verified to use it yet (deliberate non-use and planned-only both land here — read `arunikaState` + `notes`). |
| `status` | `verified` or `pending`. |
| `notes` | Corrections, moves, and restrictions that change how the resource may be used. |

## The license rule (never loosened)

- A record is `verified` only when the license text was actually read — from
  the GitHub API `/license` endpoint, from the repo's LICENSE file, or from a
  vendor license page the repo itself points to. `licenseVerifiedVia` names
  the source. No license is ever guessed from the repo's fame or from
  `data/repo-library.json` (whose license column predates verification).
- A record whose license cannot be verified is `pending`, and the compiler
  MUST NOT use it: the structural validator fails any contract that
  declares a `pending` resource, and `compileContract` skips it with a
  visible TODO instead of a credit. There are no `pending` records in this
  first batch — every record below was verified 2026-12-11.
- A non-OSI license is still a verified license when its text was read, but
  its restrictions travel with the record in `notes` and the compiler never
  hides them: GSAP (custom GreenSock Standard License, no LICENSE file in
  the repo), Firecrawl (AGPL-3.0 — method only, never copy core code),
  react-bits (MIT + Commons Clause — never copy verbatim into a product
  for sale).

## What is in the registry (2026-12-11)

24 repos from Arunika's "Dibangun Dengan" wall + Google Fonts (the font
families the example contracts declare). NOT in the registry, deliberately:

- **Dimensional Drawing** — a showcase pattern in Arunika's wall, not a
  repo. It belongs in `data/patterns/`, not here.
- **scroll-world & canvas-ui** — rejected by Arunika with reasons (heavy
  3D/WebGL on a phone-first price-and-booking page). The rejection is
  already recorded in the Arunika contract's `banList`; no registry record.
- **browser-use** — in `data/repo-library.json` but NOT in Arunika's wall
  (only mentioned inside Firecrawl's card text as a QA companion). Not
  added: this registry records what sites declare, not what cards mention
  in passing.

| # | Slug | Repo | License | Kind | Arunika state |
|---|---|---|---|---|---|
| 1 | `tailwindcss` | tailwindlabs/tailwindcss | MIT | pattern | pola dipakai |
| 2 | `shadcn-ui` | shadcn-ui/ui | MIT | pattern | pola dipakai |
| 3 | `radix-primitives` | radix-ui/primitives | MIT | pattern | pola dipakai |
| 4 | `lucide` | lucide-icons/lucide | ISC | icon-set | dipakai langsung |
| 5 | `gsap` | greensock/GSAP | GreenSock Standard (no-charge) | library | acuan saja |
| 6 | `lighthouse` | GoogleChrome/lighthouse | Apache-2.0 | audit-standard | standar QA |
| 7 | `magic-ui` | magicuidesign/magicui | MIT | pattern | pola dipakai |
| 8 | `scroll-craft` | nateherkai/scroll-craft | MIT | pattern | pola dipakai |
| 9 | `impeccable` | pbakaus/impeccable | Apache-2.0 | audit-pattern | pola audit |
| 10 | `taste-skill` | Leonxlnx/taste-skill | MIT | pattern | pola dipakai |
| 11 | `ui-ux-pro-max-skill` | nextlevelbuilder/ui-ux-pro-max-skill | MIT | pattern | pola dipakai |
| 12 | `firecrawl` | firecrawl/firecrawl | AGPL-3.0 | process-pattern | pola proses |
| 13 | `penpot` | penpot/penpot | MPL-2.0 | process-pattern | pola proses |
| 14 | `daisyui` | saadeghi/daisyui | MIT | pattern | token dipakai |
| 15 | `tabler-icons` | tabler/tabler-icons | MIT | icon-set | alternatif, tidak dipakai |
| 16 | `uiverse-galaxy` | uiverse-io/galaxy | MIT | pattern | 1 komponen dipakai |
| 17 | `motion` | motiondivision/motion | MIT | pattern | pola dipakai |
| 18 | `onlook` | onlook-dev/onlook | Apache-2.0 | process-pattern | pola proses |
| 19 | `screenshot-to-code` | abi/screenshot-to-code | MIT | process-pattern | pola proses |
| 20 | `storybook` | storybookjs/storybook | MIT | pattern | pola dokumentasi |
| 21 | `react-bits` | DavidHDev/react-bits | MIT + Commons Clause v1.0 | pattern | pola dipakai, bukan impor |
| 22 | `emilkowalski-skills` | emilkowalski/skills | MIT | pattern | pola dipakai |
| 23 | `hallmark` | Nutlope/hallmark | MIT | audit-pattern | pola audit |
| 24 | `playwright` | microsoft/playwright | Apache-2.0 | tool | pola QA (direncanakan) |
| 25 | `google-fonts` | google/fonts | OFL-1.1 (per family) | font | dipakai langsung (Arunika) |

License mix: MIT 15, Apache-2.0 4, ISC 1, MPL-2.0 1, AGPL-3.0 1,
GreenSock Standard 1, MIT + Commons Clause 1, OFL-1.1 1.

## Corrections found while verifying (2026-12-11)

These correct earlier ADES records — the registry is the corrected source:

1. **Firecrawl moved.** `mendableai/firecrawl` now returns 301 Moved
   Permanently. Canonical repo is `firecrawl/firecrawl`; license AGPL-3.0
   verified at the new location. The old URL must not be used.
2. **react-bits license IS verifiable.** Arunika's card ("lisensi repo belum
   terverifikasi") and `data/repo-library.json` ("NOT VERIFIED") predate the
   check. `LICENSE.md` reads "MIT + Commons Clause License Condition v1.0"
   (GitHub API `/license` returns NOASSERTION for it, which is why the
   check was skipped). Verified — with the Commons Clause restriction in
   `notes`.
3. **Lucide is ISC, not MIT.** GitHub API `/license` returns NOASSERTION;
   the LICENSE file itself reads "ISC License". `data/repo-library.json`
   already said ISC — confirmed, not assumed.
4. **GSAP has no LICENSE file in the repo.** GitHub API `/license` returns
   404. The license is declared in `package.json` ("Standard 'no charge'
   license: https://gsap.com/standard-license", v3.15.1) and README
   §License. Verified as a custom license, with the vendor URL as
   `licenseUrl`.
5. **Google Fonts has no single repo license.** GitHub API `/license`
   returns 404 for `google/fonts`. Verified per family instead: `OFL.txt`
   exists and reads "SIL Open Font License, Version 1.1" for Archivo,
   Fraunces, and Inter.
6. **Senja does NOT load Google Fonts.** Its contract declares Fraunces +
   Inter in `type.families`, but `Pangkas_Senja_Hero_v41.html` contains zero
   `fonts.googleapis` references — so `google-fonts.usedBy` lists only
   `arunika` (verified CDN use, declared in its `external.dependencies`).
   Senja's font naming is declared intent, not a verified loaded
   dependency. Pre-existing gap in the reconstructed Senja contract, not
   fixed here.

## How a contract declares resources

```json
"resources": [
  { "resource": "tailwindcss", "use": "Design tokens: warna, spacing, dan radius konsisten di semua komponen." },
  { "resource": "lucide", "use": "Satu-satunya set ikon — seluruh ikon SVG halaman ini." }
]
```

- `resources` is an OPTIONAL top-level contract field (schema v2.7 —
  `schemas/visual-contract-v2.7.schema.json`; not in `required`, so the 32
  existing required keys are untouched and contracts without `resources`
  validate exactly as before).
- Each entry: `resource` is a registry slug (must exist in
  `data/resources/`), `use` is ≥ 10 chars stating what the resource does
  on THIS site. The compiler renders the contract's `use`, not the
  registry's — a site that lists Tabler Icons as "cadangan" must say so.
- The structural validator (`src/compiler/validate-contract.mjs`) checks:
  shape, slug exists in `data/resources/` (when the dir is found, same
  `findUp` mechanism as `data/patterns/`), and `status === "verified"`.
  A `pending` or unknown resource FAILS validation — `ades build
  --validate` generates nothing.
- The repo validator (`scripts/qa-creative-contract-v2.7.mjs`) tolerates
  the new top-level field (same convention as v2.3 `proof`/`rhythm` and
  v2.4 `patterns`/`colorRoles`) and checks entry shape in `validateV2_7`.
- The compiler (`src/compiler/compile.mjs`, `compileContract(contract,
  content, { resourcesDir })`) resolves declared slugs against the
  registry and appends a plain-text "Dibangun Dengan" block to the footer
  credits: `Dibangun dengan: <DisplayName> (<license>) — <use>; …`.
  Plain text on purpose: a hyperlink to github.com would be an external
  URL in the built page, which the repo validator requires to be declared
  in `external.dependencies` — these are credits, not loaded dependencies,
  so they carry no link. A resource the registry cannot resolve (or whose
  status is not `verified`) is NEVER credited: the compiler emits a
  visible TODO and lists it in the build report instead.
- Declared resources add footer words, which count toward
  `text.maxWordsPerSection` for the Footer section (visible-words rule,
  same as the photo credits). Keep declarations short, or the compiler
  warns and qa-commercial fails the section — that is the gate working,
  not a bug.
- Resources that ship code (`kind: library`, today only GSAP) still go
  through the existing `motion.files` / `external.dependencies` machinery
  for loading and fallbacks. The registry declares and credits them; it
  does not load them.

## Adding a resource (operator checklist)

1. Read the license text yourself (API `/license`, LICENSE file, or the
   vendor page the repo points to). Record the exact source in
   `licenseVerifiedVia`. If it cannot be read, `status: "pending"` and the
   resource MUST NOT be declared by any contract.
2. Copy `use` from the site that uses it, or write what it verifiably does
   on the declaring site. Never invent a use.
3. One file: `data/resources/<slug>.json`, 13 fields, `status` explicit.
4. Re-run `ades validate` on a contract that declares it (structural +
   repo validator) before claiming the registry works.
