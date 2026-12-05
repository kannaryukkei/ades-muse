# Experiment #4 — ACFIX Studio (lifecycle record)

The ACFIX 8-stage lifecycle, recorded as-is from
`kannaryukkei/web-studio-experiment-04-acfix-studio` @ `7caabf13`.
ACFIX is the experiment that proved the rendered-audit gates now in
Muse (`docs/qa/rendered-audit.md`): nine widths, role-based type
floors, solid-surface contrast sampling, and the mobile-nav interaction
test. This record is fixture + evidence only — the whole ACFIX site is
NOT copied here as a Muse dependency.

**Status:** CLOSED — internal synthetic evaluation only.
**Release status:** PREVIEW ONLY / NOT FOR PRODUCTION.
**Latest repository validation:** Run #41 — PASS.
**Website source acceptance and rendered evidence:** Run #39 — PASS.
**Validated source commit:** `dc7cda021e705d9ee852c719380363100be96200`.
**Master baseline:** `kannaryukkei/ai-operated-web-studio` main @
`4991ba2fd849d45d54b982cf8d131d7a8eb91743`.

**Truth boundary (from the source README):** ACFIX Studio is fictional.
No real client interview, business, customer, transaction, testimonial,
review, business approval, asset permission, public contact endpoint,
live service or commercial validation exists. All service, price,
location and process details are DEMO-ONLY. The WRP remains
DRAFT/PENDING. Publication is not authorized. The page has noindex,
nofollow and no active enquiry or booking action.

## Lifecycle — the 8 stages, as-is

| Stage | Contents (source repository map) |
|---|---|
| 01-discovery/raw-materials/ | Synthetic interview and asset packet. |
| 02-discovery/ | Source coverage, fact/asset records, brief, business intelligence, gaps, customer questions, buying journey and WRP. |
| 03-design/ | Art direction, visual fingerprint and type-scale contract. Copies of the two design documents live in `03-design/` below, verbatim, with provenance headers. |
| 04-build/ | Website source, local scripts and acceptance tests. See the website fixture pointer below. |
| 05-audit/ | Static findings, rendered browser evidence and remaining limitations. Includes `00-initial-audit.md` and `01-rendered-browser-audit-status.md` — the per-width matrix (9/9 widths, document width = viewport width, body min 15 / controls 13 / metadata 11, contrast samples 90, 90, 90, 94, 94, 94, 95, 95, 95, zero failures, zero skipped). |
| 06-revisions/ | Verified revisions. Includes `00-mobile-legibility-correction.md` and `01-typography-and-contrast-correction.md` — the readability fix (commit `2dc3b5ac`, see `docs/qa/readability.md`). |
| 07-system-learning/ | Root cause, cross-category evidence and system calibration decision. Includes `00-initial-root-cause.md`, `01-calibration-candidate.md`, `02-cross-category-evidence.md`. See the system-learning note below. |
| 08-close/ | Experiment verdict and release boundary. `00-status.md`: CLOSED, PASS for the defined checks, release BLOCKED — PREVIEW ONLY / NOT FOR PRODUCTION. |

## System-learning note

From `07-system-learning/01-calibration-candidate.md` ("Calibration
Decision — No Duplicate Master Rule Required"):

- **Decision: no new global rule was proposed.** The Master main
  baseline already defines and automates the nine responsive viewport
  widths, the role-based type floors (body/list/label/FAQ ≥ 15px,
  controls/navigation ≥ 13px, compact metadata/disclosures ≥ 11px,
  important transaction/service detail from 13px), the WCAG AA
  contrast checks for measurable solid-color surfaces including
  supported alpha compositing, and screenshot review for
  imagery/gradients with explicit NOT TESTED boundaries. ACFIX was
  corrected to implement this existing contract and passes its bounded
  project-specific adaptation in Run #39.
- **Operational observation: a test file existing in a project
  repository is not evidence that its CI workflow actually executes
  that test.** Cross-category inspection found a workflow run executing
  a menu/section screenshot QA job with no evidence the entire
  responsive/type/contrast spec ran in that workflow. Future audits
  should inspect the actual workflow steps and run SHA before reporting
  a spec as run. Muse follows the same rule: a gate counts only when
  its check executes and its output is read — see
  `docs/qa/rendered-audit.md`.

## Website fixture pointer

The ACFIX website itself lives in the source repo, not here. To fetch
and verify it:

```sh
# Source: kannaryukkei/web-studio-experiment-04-acfix-studio @ 7caabf13
cd 04-build
npm test        # static acceptance, 10/10
node tests/rendered-audit.mjs   # Chromium rendered audit (Playwright)
```

Verified at re-verification (2026-12-05, GitHub MCP, paced, zero 429s):

- `04-build/index.html` — blob `82e9d15e`.
- `04-build/tests/rendered-audit.mjs` — SHA `7cc55072`: 9 viewports
  (320/360/390/640/768/900/1024/1280/1440); H1 == 1, sections ≥ 8;
  role floors via site-specific selectors; mobile-nav test at 390px
  (open/focus/Escape/close-by-link "Layanan"); zero console/page
  errors. It does NOT check overflow (delegated to the shared gate)
  and does NOT do contrast — contrast lives in the shared gate.
- `.github/workflows/experiment-04.yml` — static-acceptance job
  (`npm test` 10/10), browser-audit job (Playwright Chromium,
  `node tests/rendered-audit.mjs`), shared-quality-gate job pinned to
  `kannaryukkei/ai-operated-web-studio/.github/actions/shared-website-quality-gate@1d7f85367693355a776e110de1ab71aec8270811`.
- Layout decisions: commit `d48d2500` ("Document final ACFIX layout
  decisions and design deviations", 2026-11-15) touched
  `03-design/00-art-direction.md` only — the original 1440px
  three-column service strip became editorial service rows with a
  price ledger at the right.
- Readability fix: commit `2dc3b5ac` ("fix(qa): improve ACFIX text
  readability", 2026-11-17) touched `04-build/src/styles.css` only —
  see `docs/qa/readability.md`.

## Evidence-manifest pattern

The shared gate validates an evidence manifest at
`04-build/.website-quality/evidence-manifest.json`. The ACFIX manifest
is an empty template — no evidence claims have been validated into it:

```json
{"version": 1, "humanReviewRequired": true, "items": []}
```

The same template is kept here as
`.website-quality/evidence-manifest.json` (byte-identical to the source
template, blob `d300048f`). The validation rules, from the shared
gate's `lib.mjs` (`validateEvidenceManifest`), are the pattern Muse
adopts as fixture documentation — NOT as a Muse runtime gate (that
would require every Muse build to ship a manifest; see
`docs/qa/rendered-audit.md`):

- `version` must be 1; `humanReviewRequired` must be true.
- Each item needs an `id`, a `category`, and a `match` — either a
  locator or an `exactText` — plus `source.reference`,
  `source.dateOrScope`, `source.publicationPermission`,
  `source.accuracyVerification`, `source.ownerApproval`, and a
  `status` of `VERIFIED`.
- Categories: `testimonial`, `customer-story`, `review-rating`,
  `review-total`, `customer-count`, `award-certification`,
  `completed-work`, `business-performance`.
- Provenance for any item placed in a manifest: the source repo, the
  source path, and the source SHA — the same provenance this record
  carries for its copied files.

## NOT TESTED (per the source README)

Screen-reader testing, full keyboard-path audit, Firefox/WebKit,
performance/Lighthouse, deployment behavior, real owner approval, real
asset rights, live operations and commercial validation remain NOT
TESTED or PENDING. A passing synthetic experiment is not proof of
market fit or production readiness.
