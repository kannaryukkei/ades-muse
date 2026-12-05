# Media-sourcing gates — AI media import, proof classes, provenance (D5)

**Source:** `kannaryukkei/web-studio-experiment-05-starpoint-garage` —
commits `17c60281` ("define Starpoint media requirements and sourcing
gates") and `665b05f4` ("record isolated AI media import smoke test"),
both on that repo's `main` (tip `665b05f4`, 3 commits); plus
`05-audit/04-media-pipeline-conformance.md` and
`05-audit/05-local-media-cache.md` on branch
`experiment-05/media-local-cache` @ `ba794d67` — re-verified 2026-12-05.
The commit contents were read in full at ref `main`:
`01-client-input/media-requirements.csv` (SPG-MEDIA-001–009) and
`03-build/AI_MEDIA_IMPORT_SMOKE_TEST.md`.

## PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY

These gates come from the same partially-blind experiment as D3/D4 (see
`README.md` in this directory). They are a **trial** import: the gates
themselves were written and smoke-tested, but the media pipeline they
govern was never proven on a finished, owner-approved build. Record
provenance per asset in every trial; do not present the gates as a
validated pipeline.

## The gates

### 1. No fictional work photos, testimonials, ratings, or credentials — ever

No fictional work photos, testimonials, ratings, credentials, claims,
or metrics are permitted in a build. This is the same honesty discipline
as B11 (honest disclosure) expressed as a media rule, and it is a
hard-failure class in the scorecard (`scorecard-100-point.md`):
fabricated business information/proof zeroes the score. Stock and AI
imagery can **never** satisfy a proof requirement — a gallery of genuine
completed work, a storefront photo, a team photo, or an app screenshot
is omitted until genuine approved originals exist. Never fill the gap
with stock or generated imagery presented as the business's own.

### 2. Proof classes — every asset carries one

From `media-requirements.csv` (SPG-MEDIA-001–009):

| Proof class | Meaning | Sourcing rule |
|---|---|---|
| `CLIENT_WORK` | Actual business work, premises, staff, customers, completed jobs | Client-supplied originals first. Required for hero, location, treatments, gallery, process, brand. If missing: omit, or use a clearly labelled concept/stock-context fallback — never imply it is the real thing. |
| `PRODUCT_ASSET` | Official brand/app assets (logo, app screens) | Client-supplied first. Fallback is a plain text wordmark (logo) or a factual text explanation + link to the official destination (app). Never invent screens or functionality. |
| `STOCK_CONTEXT` | Generic technique explanation with professional photography | Licensed stock first, only after recording the exact asset page, item licence, current provider terms, acquisition method, and third-party rights. Never labelled as client work. No recognisable business signage or implied client result. |
| `CONCEPT_ART` | Original commissioned/generated illustrative concept | AI-generated or commissioned, labelled as illustrative concept imagery in the preview, registered `AI_GENERATED` + `CONCEPT_ART` + `client_proof=NO`. Must not be mistaken for a real business photo; use typography/neutral background instead if it could be. |

Fallbacks are defined per requirement, not improvised: omit the photo
and keep verified address/map info; use a labelled stock-context image
only for generic technique explanation; use a four-step static process
diagram, never generated/stock video presented as the business's actual
process.

### 3. Rights gate (G0_G3) — before any asset enters a build

Before adding any asset, record: source, creator/owner, proof class,
licence/permission evidence, depicted third-party rights, release
status, intended section, and local project path. The source's terms
must explicitly permit **this project context and this method of
acquisition**. Do not automate downloads from a stock provider without
express authorization. A general stock licence does not override the
provider's Terms of Service, and it does not grant permission for every
visible logo, brand, person, artwork, or private property in the image.

**Pexels precedent (source, `04-media-pipeline-conformance.md`):** four
Pexels items used in an earlier private visual trial were **excluded
from the active build** after review of Pexels Terms of Service,
Section 8 (last updated 2024-11-15), which restricts access for
performance benchmarking or building/marketing a competitive product,
and restricts unauthorized automated data extraction and systematic
copying. The experiment evaluates an AI-operated web-production system,
so the terms were a material restriction. Local caching does not cure a
restriction on how source content was obtained; a CDN URL does not cure
it either. The four records were kept in the asset register for audit
traceability, marked `EXCLUDED_FROM_BUILD`, `NOT_USED`, and
`NOT_CLEARED_FOR_THIS_BENCHMARK`; the historical local-cache evidence
was kept separate from the active site build and must not be reused.
The active build returned to original SVG/CSS concept illustration only,
with no stock photographs and no external media requests. **The lesson
generalises: check the provider's terms for the benchmarking/competitive
use, not just the content licence, before any stock enters a trial.**

### 4. Isolated smoke test — the D5 precedent

The one recorded AI-media import test (`AI_MEDIA_IMPORT_SMOKE_TEST.md`,
commit `665b05f4`) was an **isolated tooling smoke test, not a website
build or production approval**. Result: PASS in an isolated execution
workspace. Asset `SPG-HERO-AI-001`: `AI_GENERATED`, role
`CONCEPT_VISUAL`, proof `CONCEPT_ART`, `client_proof: NO`,
`rights_status: PENDING`, `publication_status: PENDING`,
`permission_evidence_ref` blank, `license_status: NOT_APPLICABLE`,
`provider_terms_status: NOT_APPLICABLE`, `is_selected_for_build: NO`.
Original 1,892,859 bytes, 1672×941, SHA-256 recorded; 1 consumed, 0
remaining; one register row + one log record. Limitation: `sharp` was
not installed, so the importer retained the original and reported
`optimized=false` — no WebP or responsive optimization is claimed.
The file, register, and log stayed in the isolated evidence bundle;
**they were not copied into the GitHub repo or selected for a site
build**. No website build, public deployment, publication, or production
approval occurred. A trial that imports AI media follows this shape:
isolated first, registered, unselected until rights are settled.

### 5. Per-asset provenance (required in every trial)

Every asset in a trial build carries a provenance row — adapt the source
register fields:

```
asset_id | source | creator/owner | proof_class | client_proof (YES/NO)
| rights_status | publication_status | permission_evidence_ref
| license_status | provider_terms_status | is_selected_for_build (YES/NO)
| local_path | intended_section | notes
```

CI (or the trial checklist, if no CI runs) must confirm: no excluded
stock URLs or stock-image components in the rendered build; the original
concept illustration (if used) is visible; no media downloader runs
during build/CI; excluded historical records stay excluded; all
responsive, content-integrity, and browser checks still pass.

### 6. What stays blocked until owner-supplied originals exist

Actual client-work gallery, official logo, team photos, app
screenshots, customer-work photos, review excerpts, and any customer
imagery. Production remains blocked until exact authorized media files
are acquired, rights reviewed, optimized locally, and performance
measured. Future media intake is: (1) original media supplied by the
business owner with documented commercial-use and publication
permission; or (2) original commissioned/created artwork with
documented ownership and rights.
