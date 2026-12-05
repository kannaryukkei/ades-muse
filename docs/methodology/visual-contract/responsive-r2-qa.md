# Responsive R2 QA — verify contract decisions at every viewport

**Source:** `kannaryukkei/ai-design-exploration-synthesis` @ `98e061de197cc744e962432dc56fee5b59f39f55`
(merge PR #87, "Verify Visual Contract decisions across responsive viewports", 2026-11-30) —
`core/ADES_GUIDE.md` Rev 2.8, blob `c3f0c0b1f060599611213064489b01c67b92919a` (192,554 B, 1,144 lines;
re-verified 2026-12-05: blob SHA identical to the Phase 2 full read; the Guide's full text
could not be re-fetched this run — the GitHub MCP returns an empty resource at this size and
the blob page returns 404 to an anonymous fetch — so section wording below rests on the
Phase 2 full read of the identical blob, plus the runner code re-fetched and executed here),
`core/implementation-kits/react-vite/scripts/qa-creative-contract.mjs` (blob `9cf886088210…`,
30,058 B) and its test file (blob `76107ba3c82f…`, 16,762 B), commits `f3b261b`
("docs(guide): specify responsive R2 selector mapping"), `1af9415`
("verify R2 visual decisions at every viewport"), `5b8f5db`
("test(creative-qa): cover responsive R2 decision checks").
**Status:** method + runner VERIFIED by execution in this rank (see
`kits/react-vite/IMPORT_NOTE.md` for the run record). The example contract does **not**
demonstrate the mapping (see §5).

**What this extends in Muse:** the v2.6 pin-continuity gate (commercial check 20, `--v26`)
proves *one* motion behaviour at every scroll step. This rule extends the same idea to
*every* material R2 decision: a decision that is verified only at desktop is not verified.
Muse's per-viewport verification (Step 6) already renders at 320–1920; this rule adds the
decision-to-selector mapping that makes those renders checkable per decision, instead of
eyeballed per page.

## 1. The rule

For every material R2 decision recorded in the direction (Step 3) and the Visual Contract
(Step 4), record the rendered selector that proves it **at each viewport role** — large,
medium, small — or record the single shared selector it falls back to. Then, at Step 6,
check each decision's selector at each viewport: the element must exist and be visible.
A decision whose mobile treatment is a different element, a different crop, or a different
composition must name that element explicitly; a shared selector that silently matches a
different (or missing) mobile element is a defect, not a pass.

Viewport roles (source: Guide line 436; runner `validateCreativeContract`; example
contract `viewports`):

| Role | Width × height in the source example | Muse equivalent |
|---|---|---|
| large | 1440 × 900 | 1440 (Step 6 desktop) |
| medium | 768 × 1024 | 768 (Step 6 tablet) |
| small | 390 × 844 | 390 (Step 6 mobile) |

The source contract requires exactly one positive viewport per role. Muse's Step 6 renders
at more widths (320, 390, 768, 1024, 1280, 1440, 1920); the three roles are the minimum
mapping — a decision verified at large/medium/small is the floor, and the extra widths are
checked against the nearest role's selector.

## 2. The selector mapping (`selectorByViewport`)

Each R2 decision carries:

- `id` — unique within the contract.
- `visualIntent` — what R2 approved and why it matters to the visitor (non-empty).
- `selector` — the shared rendered selector (non-empty; required even when a per-viewport
  mapping exists — it is the fallback).
- `selectorByViewport` — optional object with only the keys `large`, `medium`, `small`,
  each a non-empty selector. Any other key, an empty selector, a non-object, or an array
  is invalid.
- `r2EvidenceReference` — path to the frozen R2 reference for this decision (non-empty).

Resolution rule (runner `resolveDirectionSelector`, line 103, verified by execution):

```js
decision?.selectorByViewport?.[viewportRole] ?? decision?.selector ?? null
```

The per-viewport selector wins when present; otherwise the shared selector is used. There
is no fourth fallback: a decision with neither is unresolvable and fails validation.

Validation rules (runner lines 138–145, covered by its test file):

- `selectorByViewport`, when present, must be an object (not an array).
- Every entry's role must be one of `large`, `medium`, `small` and its selector non-empty.
- The test file covers: resolution to the per-viewport selector, fallback to the shared
  selector, rejection of an invalid mapping (`{ mobile: …, small: "" }` — wrong role name
  and empty selector), and detection of a missing mobile treatment (a decision whose
  `small` selector matches no visible element — the test names it "Independent mobile
  crop", and the runner records the finding "R2 decision … is not visible at … for small
  viewport").

## 3. What Step 6 must check, per decision and per viewport

For each R2 decision, at each of the large/medium/small viewports, from the **render**
(not the source):

1. Resolve the selector for that viewport role (§2).
2. The selector must match exactly one element, and that element must be visible. Zero
   matches, multiple matches, or a matched-but-hidden element is a finding.
3. For assets named by a decision, the same per-viewport check applies to the asset's
   selector, and the rendered asset's actual source, dimensions, and crop are checked
   against the contract at that viewport (the source runner checks `minimumIntrinsicScale`
   for raster assets: natural pixels against the rendered CSS box at every viewport).
4. Record the outcome per decision per viewport. A decision that passes at large and
   fails at small fails the R2 QA rule — viewports do not compensate for each other.

This is an extension of Muse's existing per-viewport verification, not a replacement:
overflow, contrast, type floors, and the pin gate still run as before. The new part is
that the *direction's decisions* are the checklist, so a render can no longer pass while
quietly dropping a decision on mobile.

## 4. The independent mobile treatment

A decision whose mobile form is a genuinely different composition or crop (the Guide's
"independent mobile crop") must have a `small` selector that names the mobile element.
The runner's test proves the negative case: when the `small` selector resolves to an
element that is not visible (`.missing-mobile` in the test), the check fails with a
named finding — it does not fall back to the desktop selector and pass. Muse's contract
already requires an "independent desktop + mobile composition" in prose (`hero` field);
this rule makes that prose checkable: if the contract claims an independent mobile hero,
the `small` selector must point at the mobile hero element, and Step 6 must see it.

## 5. What the source example does NOT demonstrate

`kits/react-vite/creative-contract.example.json` (blob `d0974a84f578…`, 3,196 B) uses
viewports 1440×900 / 768×1024 / 390×844 and a single `selector` per decision. It contains
**no** `selectorByViewport` entry. Its `direction.visualFingerprint` and
`direction.counterfactualEvidence` are empty strings, and every critical gate is
`NOT_VERIFIED` with empty evidence. Running the source runner against it returns
`CONTRACT_INVALID` (verified in this rank — see `kits/react-vite/IMPORT_NOTE.md`).
The example is a placeholder structure, not a passing contract and not a demonstration of
this rule. Do not cite it as evidence that the mapping works; the runner code and its
tests are the evidence.

## 6. What Muse does NOT adopt from this

- The source schema-v2 contract as a whole is **not** adopted as a replacement for the
  Visual Contract v2.6/v2.7. It is a production-candidate acceptance contract (a QA-gate
  artefact); Muse's Visual Contract is the direction→build record. The two overlap but
  are not the same thing. The full file-by-file diff is in
  `docs/methodology/visual-contract/creative-contract-schema-diff.md`.
- No new validator is created by this document. The rule is a Step 6 procedure until a
  coordinator decides to encode `selectorByViewport` in a future contract version; the
  source runner lives in `kits/react-vite/scripts/` as the reference implementation.
- The source's six hard gates, content word minimums, reading-time rules, asset
  intrinsic-scale checks, and visual-review record are recorded in the schema diff, not
  adopted here. They may be proposed as future contract additions; they are not gates
  today.

## 7. Evidence labels

- VERIFIED: the Guide's `selectorByViewport` mandate (line 436), the runner's resolve +
  validate + per-viewport inspection code (lines 103, 138–145, 241–246), and the test
  coverage (resolution, invalid mapping, missing-mobile detection) — re-fetched by blob
  SHA in this rank and executed (runner + tests run; see the kit import note).
- NOT VERIFIED: a live end-to-end run of the source runner against a real Muse site at
  three viewports (no such run was done in this rank — the runner was executed against
  the placeholder example only, which correctly fails validation). That run is the
  remaining verification for this rule.
