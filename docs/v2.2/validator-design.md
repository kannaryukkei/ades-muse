# Validator design: validateV2_2() for Visual Contract v2.2

Target file: `scripts/qa-creative-contract.mjs` (HEAD 8b4f889). This note is
the spec for the merge; the implementation is `validateV2_2()` in that
file — **245 checks, all passing on the migrated Roda Pagi contract**.
The v1.2, v2 and v2.1 branches are byte-identical (the diff against HEAD
removes exactly 2 lines: the header dispatch comment and the
unsupported-version message; everything else is pure addition).

Owner decision (2026-12-02, verbatim): "bebas pakai CDN apa aja asal ada
fallback" — any CDN allowed, as long as there is a fallback. This
supersedes the local-only / zero-external-requests rule. It is NOT the
allowlist middle path: no pre-approved host list, no per-host approval.
Free = any host; the gate moves from "where it comes from" to "what
happens when it fails". See `docs/decisions/2026-12-02-cdn-fallback.md`.

## 1. Dispatch (insertion points in qa-creative-contract.mjs)

1. **Add a `validateV2_2(c)` function** after `validateV2_1`. It is a
   copy of `validateV2_1` with the deltas in §2 only. Do not edit
   `validateV2_1` — the v2.1 branch must keep passing its contract
   unchanged (frozen copy in `tests/fixtures/roda-pagi-v21.json`,
   238/238).
2. **Add the dispatch block immediately before the v2.1 dispatch** (same
   shape as the v2.1 dispatch):
   ```js
   if (c.schemaVersion===2.2){
     validateV2_2(c);
     const failedV22=checks.filter(x=>!x.ok);
     console.log('\n'+(checks.length-failedV22.length)+'/'+checks.length+' checks passed.');
     if(failedV22.length){console.error('\nCONTRACT v2.2 FAIL — '+failedV22.length+' check(s) failed.');process.exit(1);}
     console.log('\nCONTRACT v2.2 PASS — Visual Contract v2.2 is machine-checkable.');
     process.exit(0);
   }
   ```
3. **Update the unsupported-version error:** `supported: 1.2, 2, 2.1` →
   `supported: 1.2, 2, 2.1, 2.2`.
4. **Do not touch the v1.2, v2 or v2.1 branches.** A stale comment
   inside the frozen v2.1 branch ("this system ships zero external
   requests", in its motion-files check) is left as-is: it describes
   v2.1's rule correctly for v2.1, and the branch is frozen.

## 2. What validateV2_2() checks — deltas vs v2.1 only

Everything not listed here is the v2.1 checklist verbatim
(`docs/v2.1/validator-design.md`): same 27 fields plus `external`, same
descriptions except the two below. Check count: **245 on Roda Pagi**
(v2.1: 238; +7 with zero dependencies — see §3).

### Shape / version
| # | Check | Source |
|---|---|---|
| S1 | **28 required top-level fields** — the v2.1 list + `external` | v2.2 |
| S2 | No unexpected top-level field (now includes `external` as allowed) | v2.1 |
| S3 | `schemaVersion` is exactly `2.2` (number) | v2.2 |
| S4 | No top-level `cta` object — FAIL with the migration hint (unchanged from v2.1) | v2.1 |

### Motion files and hero asset may now be CDN URLs
| # | Check | Source |
|---|---|---|
| M2' | `motion.files[i]`: if a URL → **it must be declared in `external.dependencies` with kind `js`** (exact URL string match); if a local path → the v2.1 checks unchanged (local path + exists on disk) | v2.2 |
| H6' | `hero.visualAssetPath`: if a URL → **it must be declared in `external.dependencies` with kind `image`** (its local-file fallback is enforced by the external section, not here); if a local path → the v2.1 checks unchanged (local path + file exists) | v2.2 |
| — | `motion.library` description updated in the schema: gsap = local files OR CDN with fallback. **No other imagery path is relaxed** — `imagery[].localFile` and every other asset path stay local; that is a recorded known limit, not an oversight (see the decision doc). | v2.2 |

### The external section (new)
| # | Check | Source |
|---|---|---|
| E1 | `external` is an object | v2.2 |
| E2 | `external.dependencies` is an array | v2.2 |
| E3 | No duplicate dependency URLs | v2.2 |
| E4 | Per dependency (8 base checks): `url` is an `https://` or `//` URL; `kind` is js\|font\|css\|image\|other; `purpose` present (≥ 3 chars); `fallback` is an object; `fallback.kind` is local-file\|system-font\|degrades-gracefully; `fallback.detail` present (≥ 3 chars); `localPath` required when `fallback.kind` is `local-file` | v2.2 |
| E5 | **`fallback.kind` fits `kind`** (one per dependency — from the design's fallback-kinds table, one check beyond the design's literal list): js/css/image → `local-file` only; font → `system-font` only; other → `degrades-gracefully` only. A js dependency with a system-font fallback is not a fallback. | v2.2 |
| E6 | js/css + `local-file`: **fallback file exists on disk** (existsSync beside the contract) AND **the page loads the fallback** — pageSrc contains the localPath basename, or a `typeof <global>` / `window.<global>` guard, or an `onerror` handler. A declared local file nobody loads is not a fallback. Known weakness, stated in the code: for js the basename also appears in the CDN URL itself when the file keeps its name, so this check is weak for same-named files — the blocked-external render is the real proof. | v2.2 |
| E7 | image + `local-file`: **fallback file exists on disk** (size > 0; binary-aware via the assets-manifest helper, same as imagery) AND **the page has an `onerror` fallback to it OR the img already has the local file as `src`** with the CDN as `srcset`/preload. | v2.2 |
| E8 | font + `system-font`: **fallback detail names a generic family** (serif / sans-serif / monospace / system-ui / cursive / fantasy) AND **the page CSS has a generic fallback for that family** — the family name is derived from the `family=` query param when present, else from a family name the purpose names that the page actually declares; if it cannot be derived, the check fails with detail 'cannot derive family name'. The CSS check looks for a `font-family` declaration containing that family followed by a generic token. | v2.2 |
| E9 | other + `degrades-gracefully`: **fallback detail ≥ 10 chars** explaining what the visitor still gets. The check detail states openly that the validator cannot prove grace by text alone — the blocked-external render (qa-site) is the proof. | v2.2 |
| E10 | **Every external URL in the built page is declared** — one check per distinct URL; zero URLs = one passing check ('no external URLs in the built page'). **Scoped to resource-loading tags** (`script`, `link`, `img`, `source`, `video`, `audio`, `iframe`, `embed`, `object`): a plain `<a href>` is navigation, not a loaded dependency. This is a deliberate deviation from the design's literal `src|href` scan (which is qa-site's blunt text scan): Roda Pagi's footer links to creativecommons.org, and those links must not fail a fully-local build. | v2.2 |
| E11 | **Every declared dependency URL appears in the built page** — one check per declared dependency; zero dependencies = one passing check ('no external dependencies declared'). A declaration for a URL the page never loads is a phantom. | v2.2 |

## 3. Check-count arithmetic (why 245, why 187)

Roda Pagi has zero external dependencies, so the v2.2 delta on Roda is
exactly +7 over v2.1's 238:

| Delta | Count |
|---|---|
| `field present: external` (S1) | +1 |
| `no unexpected top-level field: external` (S2) | +1 |
| E1 `external is an object` | +1 |
| E2 `external.dependencies is an array` | +1 |
| E3 no duplicate URLs | +1 |
| E10 zero-URL passing check | +1 |
| E11 zero-dependency passing check | +1 |
| **Total** | **238 + 7 = 245** |

The synthetic CDN fixture (`tests/fixtures/v22-cdn/`, 2 dependencies: a
jsDep with a local-file fallback + a font dep with a system-font
fallback) passes **187/187**. Per dependency it carries the 8 base
checks (E4) + E5 + the kind-specific checks (E6/E7/E8 as applicable) +
one E11 check, plus one E10 check per distinct external URL in its
page (2: the GSAP CDN script and the Google Fonts stylesheet).

## 4. What the validator deliberately does NOT prove

- **That a fallback actually works when the CDN dies.** The static
  checks (E6/E7) prove the fallback file exists and the page references
  it; only the blocked-external render in `qa-site.mjs` proves the page
  still renders with every http(s) request aborted. A `degrades-gracefully`
  fallback (E9) is text only — the render is the proof, and the check
  says so.
- **That a `page loads the fallback` match is a real loader** for
  same-named js files (E6 weakness above — the basename match is
  satisfied by the CDN URL itself). The blocked run is the proof.
- **That a CDN URL is reachable.** The validator matches strings; the
  rendered QA's failed-request check fails a CDN that 404s (unchanged
  from v2.1).
- **That the hero visual is the product, that the loadBearingIdea is
  carried by the build, or that a prediction's claim is true** — same
  exclusions as v2.1 (§5 of the v2.1 design doc).

## 5. Negative controls (all re-run in the v2.2 ship tree)

| Control | Result | Exact FAIL line |
|---|---|---|
| Undeclared CDN motion file (Roda + `https://cdn.example.com/gsap.min.js` in `motion.files`) | 245/246, 1 fail | `FAIL motion.files[2] is a CDN URL declared in external.dependencies (kind js)` |
| Declared CDN js, fallback file missing (`localPath` → `vendor/missing.js`) | 186/187, 1 fail | `FAIL external.dependencies[0].fallback file exists on disk — vendor/missing.js` |
| Font dep, no generic fallback in page CSS | 186/187, 1 fail | `FAIL external.dependencies[1].page CSS has a generic fallback for that family — family=TestFont` |
| Undeclared external URL in page (added `evil.js` script) | 187/188, 1 fail | `FAIL external URL in the built page is declared: https://cdn.example.com/evil.js — NOT DECLARED in external.dependencies` |
| Phantom declaration (`other`/degrades-gracefully URL not in page) | 196/197, 1 fail | `FAIL external.dependencies[2] URL appears in the built page` |
| v2.1 contract flipped to 2.2 (missing `external`) | 240/244, 4 fails | `field present: external`; `external is an object`; `external.dependencies is an array`; `external.dependencies has no duplicate URLs` |

(The v2.1-flipped control fails on 4 checks, not 5: `schemaVersion is
exactly 2.2` passes on a flipped contract, as it should. The test pins
4.)

## 6. Reference implementation

`validateV2_2()` in `scripts/qa-creative-contract.mjs` is the
implementation — there is no separate draft this time; the function was
written directly into the validator and verified by `npm test` (61/61,
8 new v2.2 tests) plus the six negative controls above. The old
branches are proven untouched by the frozen contracts still passing:
v1.2 173/173, v2 fixture 161/161, v2.1 Roda 238/238.
