# Validator design: validateV2_1() for Visual Contract v2.1

Target file: `scripts/qa-creative-contract.mjs` (HEAD 9f6e521). This note is the
spec for the merge; the executable draft is `check-v21.mjs` in this work dir
(237 checks, all passing on the migrated Roda Pagi contract — see REPORT.md).

## 1. Dispatch (insertion points in qa-creative-contract.mjs)

Current dispatch (lines 184–193):

```js
if (c.schemaVersion===2){ validateV2(c); ... process.exit(0); }
if (c.schemaVersion!==undefined && c.schemaVersion!==1.2 && c.schemaVersion!=='1.2'){
  console.error('FAIL  unsupported Visual Contract schemaVersion='+c.schemaVersion+'; supported: 1.2, 2');
  process.exit(1);
}
```

Changes:

1. **Add a `validateV2_1(c)` function** after `validateV2` (after line ~182,
   before the `if (c.schemaVersion===2)` block). Do not edit `validateV2` —
   ARUS still validates on v2, and the v2 branch must keep passing its
   contract unchanged.
2. **Add the dispatch block immediately before the v2 dispatch:**
   ```js
   if (c.schemaVersion===2.1){
     validateV2_1(c);
     const failedV21=checks.filter(x=>!x.ok);
     console.log('\n'+(checks.length-failedV21.length)+'/'+checks.length+' checks passed.');
     if(failedV21.length){console.error('\nCONTRACT v2.1 FAIL — '+failedV21.length+' check(s) failed.');process.exit(1);}
     console.log('\nCONTRACT v2.1 PASS — Visual Contract v2.1 is machine-checkable.');
     process.exit(0);
   }
   ```
   (Same shape as the v2 dispatch at lines 184–190.)
3. **Update the unsupported-version error (line 193):** `supported: 1.2, 2`
   → `supported: 1.2, 2, 2.1`. A contract with `schemaVersion: 2.1` must
   never fall through to the v1.2 branch — the v1.2 branch requires a
   top-level `cta` that v2.1 forbids, so fall-through would fail a correct
   v2.1 contract for the wrong reason.
4. **Do not touch the v1.2 branch** (line 198 onwards). It stays the
   validator for `schemaVersion: 1.2` contracts (Kedai Roti).

## 2. What validateV2_1() checks (checklist)

Source of each check: **(v1.2)** = restored verbatim from the v1.2 branch,
**(v2)** = kept verbatim from `validateV2`, **(v2.1)** = new.

### Shape / version
| # | Check | Source |
|---|---|---|
| S1 | All 27 required top-level fields present (see schema §required) | v2.1 (union) |
| S2 | No unexpected top-level field | v1.2 + v2 pattern |
| S3 | `schemaVersion` is exactly `2.1` (number) | v2.1 |
| S4 | **No top-level `cta` object — FAIL with the migration hint** (`cta.primary -> hero.primaryCTA.label`, `cta.placement -> hero.primaryCTA.placement`). A half-migrated contract must fail loudly, never pass as v2.1. | v2.1 |

### One-line fields
| # | Check | Source |
|---|---|---|
| O1 | thesis ≥ 10 chars; feeling, visitorJob, primaryAction, mustNotDo, hardestConstraint ≥ 3; aestheticRisk ≥ 10; signatureElement ≥ 5 | v1.2 |
| O2 | project, brief non-empty | v2 |
| O3 | loadBearingIdea ≥ 10 chars | v2 |

### Palette (contrast is RECOMPUTED — the recomputed ratio is the authority)
| # | Check | Source |
|---|---|---|
| P1 | tokens: array ≥ 2, each with name + role + valid hex; hexes unique | v1.2 + v2 |
| P2 | contrast: non-empty array; every pair has text/background/backgroundAsRendered hexes (extracted via `normaliseHex`, so "paper #F6F1E7" and "#2B1D12 (darkest stop)" both work) | v1.2 + v2 |
| P3 | Per pair: claimed ratio matches recomputed (±0.05); recomputed ≥ threshold (normal 4.5, large 3.0); `pass` flag matches the threshold | v1.2 + v2 |
| P4 | `palette.contrastNote`, if present, is a non-empty string (optional field, legitimised in v2.1 — the Roda Pagi contract already carries one) | v2.1 |

### Type / spacing / sections
| # | Check | Source |
|---|---|---|
| T1 | families 1–2; bodyMinPx ≥ 15; labelMinPx ≥ 11; scale.basePx > 0, scale.ratio > 1 | v1.2 + v2 |
| SP1 | minSideGutterPx ≥ 16; maxLineLengthChars 1–90 | v1.2 + v2 |
| SE1 | sections non-empty; each has name, purpose ≥ 3, visualIdea ≥ 5 | v1.2 + v2 |
| SE2 | Section visualIdeas all distinct (monotony check, owner verdict 10) | v1.2 |

### Hero — the restored gates + the v2 asset fields + the canonical CTA
| # | Check | Source |
|---|---|---|
| H1 | framing is one of the five framings | v1.2 + v2 |
| H2 | desktopComposition, mobileComposition ≥ 10 chars and **different** (mobile is a re-composition, not a stack) | v1.2 + v2 |
| H3 | **evidence 10–140 chars** (short evidence text below the hero builds trust, verdict 8) | v1.2 RESTORED |
| H4 | **visualSubject ≥ 3 chars** (what the hero visual depicts) | v1.2 RESTORED |
| H5 | **maxElements integer 1–10** (crowding budget, verdicts 1–2) | v1.2 RESTORED |
| H6 | visualAssetPath / visualAssetType / visualAssetPurpose non-empty; visualAssetPath is a local path (no URL); **file exists** (see §4 for how binary images are checked) | v2 |
| H7 | **primaryCTA complete: label + destination + expectedResult + placement** (placement is the relocated v1.1 gate) | v2 + v2.1 |
| H8 | **(v2.1 NEW) primaryCTA.destination, when an in-page anchor (`#...`), must point at an `id` that exists in the built `index.html`.** A CTA to a missing anchor is a dead CTA. External URLs pass the shape check (existence is not checked — the rendered QA's failed-request check covers dead links). | v2.1 |
| H9 | secondaryCTA, if present, has label + destination; anchor destination must exist in the page (same rule as H8) | v2.1 |

### Text + motion — the restored gates
| # | Check | Source |
|---|---|---|
| TX1 | **text.maxWordsPerSection is a cap 20–300** (too much text kills, verdict 9) | v1.2 RESTORED |
| M1 | library is gsap \| css-only \| vanilla-js \| none | v1.2 RESTORED |
| M2 | files is an array; every entry is a local path (no CDN URL) and **exists on disk** (relative to the contract's directory) | v1.2 RESTORED |
| M3 | heroLoadInMs integer 0–1200 (QA settles 1200ms before measuring) | v1.2 RESTORED |
| M4 | revealCount integer ≥ 0 | v1.2 RESTORED |
| M5 | parallaxPct integer 0–10 | v1.2 RESTORED |
| M6 | **parallaxCentred is true when parallaxPct > 0** (one-way drift leaves a bare band — the 1920px strip defect) | v1.2 RESTORED |
| M7 | **parallaxOversizePct ≥ parallaxPct** (oversize must cover the drift) | v1.2 RESTORED |
| M8 | reducedMotion is true | v1.2 RESTORED |
| M9 | library "none" means no motion at all (no files, 0 load-in, 0 reveals, 0 parallax) | v1.2 RESTORED |
| M10 | Built `index.html` (next to the contract) contains a `prefers-reduced-motion` guard | v1.2 + v2 |

### Imagery — the v2.1 union (10 fields per image)
| # | Check | Source |
|---|---|---|
| I1 | imagery is a non-empty array | v1.2 + v2 |
| I2 | Every image has source, rights, crop, localFile, loadEvidence **and** role, assetType, subject, purpose | v2.1 (union) |
| I3 | **kind is photo \| illustration \| svg** (declared honestly; an all-SVG build passes with the gap stated in the open) | v1.2 RESTORED |
| I4 | localFile is not a URL; **file exists** (see §4) | v2 |
| — | `kind` vs `assetType` are different axes, stated in the schema so they never collapse: **kind** = render category (what it IS on the page); **assetType** = production/provenance type (how it was PRODUCED, e.g. "licensed photograph (Wikimedia Commons)"). | v2.1 |

### Interactions / ban list / anti-default / approval
| # | Check | Source |
|---|---|---|
| X1 | interactions non-empty; each has name, purpose ≥ 3, expectedBehaviour ≥ 3, reducedMotion; `role` optional | v1.2 + v2 |
| X2 | banList non-empty array of non-empty strings | v1.2 + v2 |
| X3 | antiDefault.genericDefault and .whatChanged ≥ 10 chars | v1.2 + v2 |
| X4 | operatorApproval.by non-empty; .date matches YYYY-MM-DD; .version non-empty | v1.2 + v2 |

### Stance / decisions / predictions — the v2 concepts, kept
| # | Check | Source |
|---|---|---|
| ST1 | stance complete: sourceTruth ≥ 10, sourceTruthEvidence is USER-PROVIDED \| VERIFIED \| INFERRED, for ≥ 5, against ≥ 5 | v2 |
| ST2 | If sourceTruthEvidence is INFERRED, print a NOTE (not a failure): the stance is a reconstruction; the operator confirms or replaces it at the next verdict. | v2.1 |
| D1 | majorDecisions: 3–5 items; each has decision, rejectedAlternative, reasonClass, reason, cost, mitigation (each ≥ 5 chars); reasonClass is timeless \| trend \| original \| novel | v2 |
| PR1 | precommitmentPredictions: 2–3 items; each has dimension, claim, viewport, passSignal (each ≥ 5 chars); dimension is perception \| comprehension \| responsive | v2 |
| PR2 | **(v2.1 NEW) Every prediction's passSignal states a verification status** — it must contain "VERIFIED" or "NOT VERIFIED". See §3 for why the script enforces the label and not the claim. | v2.1 |

## 3. How precommitmentPredictions are verified — the honest split

**The script verifies shape only (PR1 + PR2). The claim itself is
unverifiable-by-script, and the design says so openly instead of pretending
otherwise.** A prediction is a claim about a human ("a visitor can state the
offer in 5 seconds") or about a render ("at 390px the hero re-composes with
zero overflow"). No static check of the contract JSON can prove either.

Verification happens after the build, in two places, and the outcome is
recorded in `qa/REPORT.md` next to the prediction:

| Dimension | Verifier | Pass signal becomes… |
|---|---|---|
| `responsive` | Rendered QA (`qa-site.mjs` widths sweep + `qa-commercial.mjs`) | VERIFIED with the QA numbers (e.g. "0 overflow at 320–1920"), or FAIL with the defect |
| `comprehension` | Stranger task test (a human does the task) or rendered QA where the signal is measurable (e.g. a price visible in the DOM) | VERIFIED with the task outcome, or NOT VERIFIED if the test has not run |
| `perception` | Stranger 5-second test only — there is no script for a first impression | VERIFIED with the test outcome, or NOT VERIFIED if the test has not run |

Rules for the system:

1. **A prediction whose passSignal has no status marker fails the
   validator (PR2).** Silence is not a pass.
2. **A prediction that claims VERIFIED without evidence in `qa/REPORT.md`
   is a false claim, caught by the report — not by this script.** The
   script's job is to force the status into writing; the report's job is
   to make the status checkable.
3. **A migrated contract may reconstruct predictions** from the direction it
   migrates (the Roda Pagi migration does exactly this), but each
   reconstructed prediction must say so in its passSignal, with its current
   status. Reconstructed + NOT VERIFIED is honest; reconstructed + claimed
   VERIFIED without a QA citation is not.
4. **A prediction that fails its own passSignal after the build does not
   fail the contract retroactively** — it fails the *direction*: the
   finding goes into `qa/REPORT.md` as a direction defect (the contract
   promised something the build did not deliver), and the fix is a contract
   revision or a build fix, decided by the operator.

## 4. Binary assets: how file-existence checks work

The v2 branch already checks `imagery[].localFile` existence with
`existsSync(join(dirname(resolve(contractPath)), local))`. That works when
the validator runs on a machine that holds the site (operator's terminal,
CI checkout). It cannot work when the contract is validated without the
site files — and the GitHub connector cannot fetch binary images at all
(JPGs are UTF-8-only through the connector).

Rules for `validateV2_1`:

1. **Motion files (JS/CSS) and `index.html` are checked on disk** exactly
   as the v1.2 branch does — they are text and always present beside the
   contract in a real checkout.
2. **Image files (jpg/jpeg/png/gif/webp/avif) are checked on disk when
   present; when the run has no site dir, the check reports NOT VERIFIED,
   never a silent pass.** The draft `check-v21.mjs` accepts
   `--assets-manifest <json>` (`{filename: bytes}` from the repo tree
   listing) as the evidence source for binary images — that is how the
   migration was verified here (manifest built live from
   `examples/roda-pagi/assets/` on main: 4 files, exact byte sizes).
3. **A zero-byte or placeholder image must never satisfy the check.**
   Existence means a real file with size > 0.

## 5. What is deliberately NOT in validateV2_1()

- **No check that the hero visual is the product** (hero.visualSubject is
  a statement; judging it is the operator's job at contract approval).
- **No check that the loadBearingIdea is actually carried by the build.**
  The fresh-context critique judges that from the render.
- **No check that a prediction's claim is true** (§3 — shape + status
  label only).
- **No check of `hero.primaryCTA.label` against the render.** That is
  `qa-commercial.mjs` check 4 (see commercial-qa-v2.1.md) — the validator
  checks the direction is written down; commercial QA checks the build
  did it.

## 6. Reference implementation

`check-v21.mjs` in this work dir is the draft implementation of this
spec: 237 checks, adapted line-by-line from the real v1.2 branch and
`validateV2`. It is not yet merged into `scripts/qa-creative-contract.mjs`
— merging it is step 2 of the v2.1 scope (decision doc), and the merge
must keep the v1.2 and v2 branches untouched and passing their own
contracts (negative controls in REPORT.md prove the draft fails the right
contracts for the right reasons).
