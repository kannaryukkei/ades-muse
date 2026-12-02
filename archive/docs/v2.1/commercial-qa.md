# Commercial QA for v2.1: exact changes to scripts/qa-commercial.mjs

Target file: `scripts/qa-commercial.mjs` (HEAD 9f6e521, "ADES-Muse v1.2 rendered
commercial QA"). The good news first: **v2.1 restores every field commercial
QA reads, at the same location — except the CTA.** Five of the six checks need
no change at all. This note lists every line that must change, and proves the
rest do not need to.

## 0. What does NOT change (and why)

| Check | Reads | v2.1 location | Change? |
|---|---|---|---|
| 1. Hero evidence | `contract.hero.evidence` (line 129) | same | No |
| 2/2b. Hero element budget | `contract.hero.maxElements` (line 135) | same | No |
| 3. Text discipline | `contract.text.maxWordsPerSection` (line 161) | same | No |
| 5. Hero has a visual | DOM only, no contract read | — | No |
| 6. Reveal count | `contract.motion.revealCount` (line 180) | same | No |

These fields were the ones v2 dropped and v2.1 restores. The restore is what
makes commercial QA work on v2.1 without a rewrite — and it is also the
proof that v2 could never be scored by this script (it has none of them).

## 1. Check 4 — the CTA read (line 169): MUST change

Current (lines 168–173):

```js
  // 4. Primary CTA in the hero
  const cta = contract.cta?.primary ?? '';
  check('primary CTA text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(cta)),
    cta ? `"${cta}"` : 'contract has no cta.primary');
```

v2.1 has no top-level `cta`. The canonical CTA is `hero.primaryCTA.label`.
Change to:

```js
  // 4. Primary CTA in the hero (v2.1: canonical location is
  // hero.primaryCTA.label; fall back to cta.primary for v1.2 contracts,
  // which keep the top-level cta object)
  const cta = contract.hero?.primaryCTA?.label ?? contract.cta?.primary ?? '';
  const ctaSource = contract.hero?.primaryCTA?.label ? 'hero.primaryCTA.label'
    : contract.cta?.primary ? 'cta.primary (v1.2 contract)' : 'none';
  check('primary CTA text appears in the rendered hero',
    normalise(data.heroText).includes(normalise(cta)),
    cta ? `"${cta}" (from ${ctaSource})` : 'contract has no primary CTA');
```

**Why a fallback instead of a hard switch:** the same script scores both
in-repo examples. Kedai Roti is v1.2 (`cta.primary`); Roda Pagi migrates to
v2.1 (`hero.primaryCTA.label`). A hard switch would break the Kedai Roti
run; a silent fallback would hide which schema was read. The fallback +
`ctaSource` in the detail string does neither: one script, both versions,
and the source is recorded in the output for every run.

**Why the fallback order is hero-first:** if a contract ever carried both
locations (a half-migration), the canonical v2.1 location wins and the
stale `cta.primary` is ignored. The validator already fails such a contract
(`no top-level cta` check), so the fallback order is a safety net, not a
second source of truth.

Also update the header comment for check 4 (lines 31–35): "the contract's
`cta.primary` text" → "the contract's primary CTA text
(`hero.primaryCTA.label` in v2.1, `cta.primary` in v1.2)".

## 2. Output stamp (line 196): MUST change

Current:

```js
const result = {
  tool: 'qa-commercial.mjs',
  schemaVersion: '1.2',
  ...
```

Change to:

```js
const result = {
  tool: 'qa-commercial.mjs',
  schemaVersion: contract.schemaVersion ?? 'unknown',
  ...
```

A hardcoded `'1.2'` in the output of a v2.1 run would stamp v2.1 evidence
as v1.2 evidence. The stamp must come from the contract being scored.
(While here: record `ctaSource` in the result object too, so
`commercial.json` shows which CTA location was read:
`ctaSource,` next to `schemaVersion`.)

## 3. Header comment (lines 1–45): update, do not rewrite

- Line 3: "ADES-Muse v1.2 rendered commercial QA" → "ADES-Muse rendered
  commercial QA (v1.2 and v2.1)".
- After the check-6 paragraph (lines 9–11), add: "v2.1 moves the primary
  CTA to `hero.primaryCTA.label` (check 4 reads it, falling back to
  `cta.primary` for v1.2 contracts) and adds check 7 (hero visual matches
  the declared hero asset)."
- The closing line (line ~45) lists what a pass means; append "and the
  hero shows the asset the contract declares (check 7)."

## 4. Proposed check 7 (v2.1, NEW, optional but recommended): hero visual matches the declared hero asset

v2 introduced `hero.visualAssetPath` and v2.1 keeps it, but nothing in the
system currently checks that the render uses the declared asset — a build
could declare `assets/workshop.jpg` and render a different photo. Check 7
closes that gap. It is marked optional because it is new coverage, not a
restored gate; the decision doc's step 4 (Roda Pagi green on all three QAs)
is the moment to decide whether it ships as a hard check or a warning.

Spec (insert after check 6, before `await browser.close()`):

1. **Collect in the existing `page.evaluate` (around line 124):** add
   `heroImgSrc` — the `src` of the first `img` inside the hero, resolved
   against the page URL:
   ```js
   const heroImg = hero ? hero.querySelector('img') : null;
   const heroImgSrc = heroImg ? new URL(heroImg.getAttribute('src'), location.href).pathname : '';
   ```
   and return it alongside `heroText, heroElements, sections, hasVisual, revealCount`.
   (One evaluate, no extra page load — the data is already being collected.)
2. **Check:**
   ```js
   // 7. Hero visual is the declared hero asset (v2.1)
   const declaredAsset = contract.hero?.visualAssetPath ?? '';
   const declaredBase = declaredAsset.split('/').pop();
   check(`hero renders the declared hero asset (${declaredBase})`,
     declaredBase !== '' && data.heroImgSrc.endsWith(declaredBase),
     declaredAsset ? `hero img src ends with "${declaredBase}"` : 'contract has no hero.visualAssetPath');
   ```
3. **Expected result on Roda Pagi:** PASS — the hero `<img>` is
   `assets/workshop.jpg` (index.html line 203) and the migrated contract
   declares `hero.visualAssetPath: "assets/workshop.jpg"`.
4. **Known limitation:** the check matches the file basename, not the
   bytes — a build could serve a different image under the same filename.
   That is a content-trust question, not a QA question; the basename match
   plus the validator's existence check is the right depth for this script.

## 5. What must be re-verified after the change (acceptance)

1. `node scripts/qa-commercial.mjs examples/kedai-roti-arunika` — must
   still pass/fail exactly as before (v1.2 fallback path; Kedai Roti has
   no `index.html` on main, so this needs the demo file restored or a
   local copy — the CI gap from the 2026-12-02 audit, not this change).
2. `node scripts/qa-commercial.mjs examples/roda-pagi` — must pass all
   checks including the new check 7, with `commercial.json` stamped
   `schemaVersion: 2.1` and `ctaSource: "hero.primaryCTA.label"`.
3. **Negative control:** a copy of the Roda Pagi contract with
   `hero.primaryCTA.label` changed to a string that does not appear in the
   hero must fail check 4 — and only check 4 — proving the check reads
   the new location and nothing else drifted.
4. **Negative control 2:** a copy with `hero.visualAssetPath` changed to
   `assets/tools.jpg` must fail check 7 — and only check 7.

## 6. Files that do NOT need changes for v2.1

- `scripts/qa-site.mjs` — contract-agnostic (reads no contract at all).
  No change.
- `scripts/reference-inspector.mjs`, `scripts/image-quality.mjs`,
  `scripts/reference-page-status.mjs` — no contract reads. No change.
- `gpt/ADES-MUSE-GPT.md` — the pack is v1.2-based and describes the CTA
  as a top-level contract field; it needs a v2.1 update as a *docs* task
  (decision doc step 5), not a code change, and only after the Roda Pagi
  migration is green.
