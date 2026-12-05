# Experiment 05 — Starpoint Garage: blind benchmark method (D3/D4/D5)

**Source:** `kannaryukkei/web-studio-experiment-05-starpoint-garage`,
branch `experiment-05/media-local-cache` @
`ba794d6796aafbfc74e3f735c370b4e201c665ff` (PR #2 merge, 2026-11-17) —
re-verified 2026-12-05. Media-sourcing commits `17c60281` and `665b05f4`
live on that repo's `main` (tip `665b05f4`, 3 commits), not on the work
branch. **No website is copied here.** No Starpoint site exists in
ades-muse; Starpoint is not an official Star Point Garage website and
must never be presented as one (F10).

## PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY

**Visual isolation was only PARTIAL in the source experiment, so this is
a TRIAL mode, not a proven method.** The reference screenshot was visible
in the initial user message before the first run, so strict blindness was
never established and no claim of complete visual isolation is valid.
Source, verbatim: `98-benchmark-only/00-reference-register.md` —
"the experiment **does not establish a strict blind visual test**. The
model's design choices may have been affected by exposure; no claim of
complete visual isolation is valid." The same limitation is stated in
`02-design/00-art-direction.md` ("Visual isolation: PARTIAL") and in the
branch README ("Blinding limitation"). **The first trial must record how
well isolation actually held** — what the builder saw, when, and whether
any design choice can be traced to the reference visual. A trial that
does not record this has not tested the method at all.

## What this directory holds

| File | Ledger | Contents |
|---|---|---|
| `blind-benchmark.md` | D3 | The blind-benchmark method: build without seeing the reference visual; open it only during the post-build benchmark audit. |
| `scorecard-100-point.md` | D4 | The 100-point Starter scorecard (weights 25/20/20/20/15) and the hard-failure overrides that zero the score. |
| `media-sourcing-gates.md` | D5 | Media-sourcing gates: proof classes, rights gates, the isolated AI-media smoke test, and per-asset provenance. |

The trial procedure that *uses* these three files lives in
`docs/qa/blind-benchmark-trial.md` and is referenced from ADES.md Step 6,
`gpt/ADES-MUSE-GPT.md` Step 5 (Rendered QA — that pack numbers the
workflow 0–7, so its Step 5 is ADES.md's Step 6), and
`docs/ades-playbook.md` §5.2. It is an **optional Step 6 evaluation
mode only**: explicitly optional, explicitly NOT the default, and NOT a
replacement for the 7+ release threshold (operator verdict, ADES.md
Step 7). The hard failures map to release blockers.

## What was verified to exist on the true HEAD (2026-12-05)

- `README.md` — 8-step lifecycle; "TECHNICAL PASS WITH CONCERNS ·
  INTERNAL PREVIEW ONLY"; first-run baseline `ef636301`; latest validated
  commit `98db927`; scorecard 87/100 for the internal preview; "This was
  not a strict blind test. A text-only isolated rerun is required to
  establish that methodology."
- `98-benchmark-only/` — **two files only**: `00-reference-register.md`
  (2,179 B) and `01-stock-media-shortlist.md` (4,557 B). **No screenshot
  file and no source-extract file exist in the repo** — the original
  attachments remain in the conversation only. The register records
  SRC-WEB-01 (starpointgarage.com), SRC-UPLOAD-01 (388-line text
  extract), SRC-VIS-01 (screenshot, 151×2048 px).
- `02-design/` — **one file only**: `00-art-direction.md` (3,080 B),
  "FIELD NOTES / MOTORCYCLE CARE", visual isolation PARTIAL.
- `03-build/` — Vite site: `src/App.jsx` (31,353 B), `src/styles.css`
  (39,297 B), `tests/responsive.spec.js`, `tests/media-pipeline.test.mjs`,
  `.website-quality/` manifest. Contents listed, **not read in full**.
- `04-baseline/` — `00-first-run-record.md` (3,823 B). A baseline record
  exists on this branch (Phase 1's "baseline not produced" was true of
  `main` @ `665b05f4`, not of this branch); its contents were not read.
- `05-audit/` — six files, including `00-scorecard.md` (87/100 at
  `98db927`, CI run 43833049945, 14/14), `02-hard-failure-register.md`
  (seven classes tested, none detected; production BLOCKED),
  `04-media-pipeline-conformance.md` (Pexels excluded after ToS §8 review).
- `main` @ `665b05f4` (3 commits) — `01-client-input/media-requirements.csv`
  (SPG-MEDIA-001–009) and `03-build/AI_MEDIA_IMPORT_SMOKE_TEST.md`
  (isolated PASS; asset `SPG-HERO-AI-001`, `client_proof: NO`,
  `is_selected_for_build: NO`; image **not** copied into the repo).

## What does NOT exist / was NOT verified

- No finished-build scorecard application under strict blindness: the one
  recorded application (87/100) was scored under partial blindness and
  its own text says "this is not a strict blind result". **The scorecard
  is therefore NOT validated and must not be presented as validated.**
- No strict-blind rerun ("text-only isolated rerun") has been run anywhere
  in the verified material.
- `03-build/` site contents beyond listings; `04-baseline/` record
  contents; `01-stock-media-shortlist.md` contents; browser screenshots
  (GitHub Actions artifact 14208994073, run 43833049945) — none read.
- No Starpoint website is confirmed as a reusable build: do not copy any
  website from Starpoint.

## Boundaries (F10 — binding)

- **NEVER use `98-benchmark-only/` as design input.** It is
  benchmark-only: segregated, labelled as such, and usable only for the
  post-build audit. Confirm licensing first for any reference material
  before reuse.
- **Do not copy any website from Starpoint** (none confirmed as a
  reusable build). The method, the scorecard, and the gates are the
  import — not the site, not its art direction tokens, not its copy.
- **Do not present the scorecard as validated.** It was scored once, on an
  internal preview, under partial blindness.
- **Do not present Starpoint as an official site.** WhatsApp-handoff-only
  contact boundary; internal preview only; no deployment, no indexing,
  no publication.
