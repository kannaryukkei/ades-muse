# Decision: CDN bebas + fallback wajib (v2.2) — 2026-12-02

## Owner decision (verbatim)

Aman, 2026-12-02 ~06:02 WIB: **"bebas pakai CDN apa aja asal ada
fallback"** — any CDN allowed, as long as there is a fallback.

Context: Aman asked what a CDN is and whether the local-only rule could
be bypassed at all, with the stance "selama baik buat ADES dan membuat
output website yang dihasilkan berkembang ya gw all up for it" (as long
as it's good for ADES and improves website output, he's all for it).
Muse recommended the middle path (a declared allowlist in the contract);
Aman chose the freer option instead. This decision supersedes the
local-only / zero-external-requests rule. It is NOT the allowlist Muse
proposed: no pre-approved host list, no per-host approval.

## The rule, precisely

1. Any external dependency (JS, font, CSS, image, other) may be loaded
   from any CDN/host.
2. EVERY external dependency must be declared in the contract, in the
   new required top-level object `external`, with a fallback.
3. The fallback must be machine-verifiable AND render-verified:
   - validator (static): declaration matches the built page, fallback
     file exists / fallback stack is present in the page.
   - qa-site (rendered): a blocked-external run (all http(s) requests
     aborted) must still render hero + form usable, with no page errors
     and no overflow. A site that dies when the CDN dies FAILS.
4. Undeclared externals fail. Phantom declarations (declared but not
   used in the page) fail. A declaration without a working fallback
   fails.

## What changed (v2.2.0, 2026-12-02)

- **Schema v2.2** (`schemas/visual-contract-v2.2.schema.json`): 28
  required fields — the v2.1 list + `external`. `motion.files` entries
  and `hero.visualAssetPath` may be CDN URLs when declared in
  `external.dependencies` (kind `js` / `image`).
- **Validator** (`scripts/qa-creative-contract.mjs`): new
  `validateV2_2()` — 245 checks on the migrated Roda Pagi contract.
  The v1.2, v2 and v2.1 branches are byte-identical. Fallback kinds:
  `local-file` (js/css/image), `system-font` (font),
  `degrades-gracefully` (other). See `docs/v2.2/validator-design.md`
  for the full check list and the two deliberate deviations from the
  design (external-URL scan scoped to resource-loading tags so Roda's
  Creative Commons footer links don't fail a fully-local build; one
  extra check, `fallback.kind fits kind`, from the fallback-kinds
  table).
- **Rendered QA** (`scripts/qa-site.mjs`): external references are
  recorded, no longer a finding; a failed external request is still
  MAJOR. NEW blocked-external run (1440px + 390px, all http(s)
  aborted) — hero visible, form usable, no page/console errors, no
  overflow. `report.static.externalReferences` is now recorded on
  every run (rendered or not), and `report.blockedExternal` carries
  the per-width results plus fallback-request basenames.
- **Commercial QA** (`scripts/qa-commercial.mjs`): no new check. Header
  comment only — the version stamp already read from
  `contract.schemaVersion`, so a v2.2 contract stamps 2.2 (verified:
  Roda commercial 13/13, stamp `2.2`).
- **Roda Pagi migrated to v2.2**: `schemaVersion` 2.1 → 2.2,
  `"external": { "dependencies": [] }`, everything else byte-identical,
  `index.html` untouched. Contract 245/245, rendered QA PASS 0/0/0
  (blockedExternal clean at 1440 and 390), commercial 13/13 stamp 2.2.
- **GPT pack, README, ADES.md**: surgical updates to the v2.2 rule
  (any CDN allowed with a declared fallback; the build must work with
  externals blocked). The GPT pack gains an EXTERNAL section in the
  contract block.
- **Tests**: `npm test` 61/61 (was 53; 8 new v2.2 tests incl. the
  synthetic `tests/fixtures/v22-cdn/` fixture, 187/187). The v2.1
  branch is now pinned against a frozen copy of the pre-migration v2.1
  contract (`tests/fixtures/roda-pagi-v21.json`, 238/238), exactly as
  the v2.1 migration did for v1.2.
- **v2.2 is now canonical for new projects.** v2.1 and v1.2 stay
  supported/frozen; v2 stays draft/experimental.

## Two amendments found during verification (both recorded, not hidden)

1. **Blocked-run abort noise (qa-site).** As literally specified, the
   blocked run could never pass a CDN page with a working fallback:
   Playwright's `route.abort()` itself surfaces in the console as
   `Failed to load resource: net::ERR_FAILED` for every aborted
   request — proven live on a localhost-HTTP control page whose
   fallback loaded correctly (hero/form visible, no overflow, 0 page
   errors) yet collected 2 MAJORs, one per width, from the aborts
   alone. Fix applied in `qa-site.mjs`: in the blocked run only,
   console errors starting with `Failed to load resource` are ignored
   (they are the harness's own aborts). Genuine page failures still
   surface via `pageerror` events, page-authored `console.error()`
   calls, and the normal sweep's failed-request check. Recorded in the
   qa-site header comment.
2. **Static checks now run on every run.** In HEAD, `staticChecks()`
   (which records `report.static.externalReferences`) only ran on the
   no-browser paths, so a rendered run's `qa.json` never carried it.
   `main()` now calls it first (idempotent). One consequence worth
   knowing: the static text scan also catches plain `<a href>` links
   (Roda's two Creative Commons footer links appear in
   `externalReferences`) — recorded, not a finding; the validator's
   declaration check is scoped to resource-loading tags for exactly
   this reason.

## What did NOT change

- **Free / no-API still binding.** A CDN is a free file host, not a
  paid service and not an API key. Nothing in v2.2 needs an account, a
  key, or a payment.
- **Fallback is mandatory, not optional.** "Bebas pakai CDN" does not
  mean "CDN without fallback" — an undeclared external or a
  declaration without a working fallback fails the contract, and a
  site that dies with its CDN blocked fails the render.
- **Imagery paths other than the hero asset stay local.** Only
  `hero.visualAssetPath` may be a CDN URL (declared, kind `image`,
  local-file fallback). `imagery[].localFile` and every other asset
  path are unchanged — recorded as a known limit, not an oversight.
  Lifting it is a future decision, not part of v2.2.
- **The owner's verdict is still binding, and the gates still measure
  the hero hardest.** v2.2 changes where files may come from, not
  what the system values.

## The Arunika test (evidence only — the build is not in the repo)

The single-file Arunika Barbershop build (`workspace/user/files/
Arunika_Barbershop.html`) was run through the new qa-site as the
demonstration that the v2.2 gate gates. Honest result, NOT the
expected one:

- **The blocked-external run PASSED.** Hero visible, no overflow, 0
  console errors, 0 page errors at 1440 and 390; no
  `blocked-external` findings at all. The design expected a FAIL
  (GSAP via CDN, no fallback loader) — but the page's own script
  never references `gsap` at all (the string occurs exactly twice in
  the file, both in the CDN `<script src>` URLs). The CDN GSAP is
  loaded but unused; the motion is CSS/vanilla. With the CDN aborted,
  nothing in the page breaks, because nothing calls it. The fonts do
  have a system fallback (`"Archivo",system-ui,…sans-serif`), as the
  design predicted.
- **The overall QA still FAILED: 0 CRITICAL, 53 MAJOR, 1 MINOR** — but
  none of the 53 are blocked-external findings. They are: 42× failed
  CDN requests + console errors in the normal sweep (the sandbox's
  Chromium tunnel blocks real CDN loads — `curl` reaches jsDelivr
  fine, so on a real network these would likely load; NOT VERIFIED as
  real-world failures), 6× lazy images below the fold reported as
  "not loaded" (a qa-site measurement artifact: the images check
  doesn't scroll, and all 6 are `loading="lazy"` — the 7 embedded
  JPEGs all decode as valid JPEGs, so they are not broken images), 3×
  overlapping text, 2× axe violations, 1 MINOR gutter.
- **What this proves:** the blocked run tests what the design intended
  it to test — whether the page *depends* on its externals — not
  whether it *references* them. A CDN dependency nobody uses passes
  the blocked run, correctly. The validator is the layer that would
  catch Arunika: it has no contract at all, and a v2.2 contract for it
  would fail on the undeclared GSAP + fonts (no `external` object, no
  fallback loader for the GSAP file). The two layers catch different
  things, and both are needed.
- **Known qa-site limitation observed, not fixed here:** the images
  check measures `naturalWidth` without scrolling, so `loading="lazy"`
  images below the fold read as "not loaded". Out of scope for v2.2;
  recorded for a future fix.

## Still open (not v2.2's job)

- The owner's post-motion re-score of Roda Pagi (estimated 7.5).
- Stranger user tests on Roda Pagi (owner recruits 3–5 testers; the
  shareable copy exists, unshared).
- ARUS migration to v2.1 — still HOLD (parallel track active; re-check
  condition stands).
- Lifting the local-only rule for non-hero imagery paths (see "known
  limit" above) — a future owner decision.
