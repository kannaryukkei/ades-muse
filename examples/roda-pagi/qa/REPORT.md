# Roda Pagi — ADES-Muse v2.1 proof build (Fase 4.1): QA report

**Build:** `examples/roda-pagi/index.html` (single self-contained HTML, system fonts only, four local licensed photos, zero external requests), built from `visual-contract.json` v2.1 (contract first, site second). Migrated from v1.2 on 2026-12-02: same site, no visual change — `index.html` byte-identical; only the contract changed (top-level `cta` removed; `stance`, `loadBearingIdea`, `majorDecisions`, `precommitmentPredictions` added; hero gains `primaryCTA` / `secondaryCTA` / `visualAssetPath` / `visualAssetType` / `visualAssetPurpose`).
**Brief:** fictional bicycle workshop & shop, Jl. Cihampelas No. 88, Bandung. Mon–Sat 08.00–17.00, closed Sunday. Six services as briefed (Tune-up dasar Rp150.000; Servis lengkap Rp350.000; Ganti ban dalam Rp75.000 +ban; Ganti rantai Rp120.000 +rantai; Setting rem & gigi Rp60.000; Cuci & poles Rp90.000). Same-day if booked before 10.00, else next working day. Drop-off only. 6 waiting seats, coffee Rp15.000. Same brief as the (skipped) Roda Pagi A/B test — with ONE deliberate override: Fase 4 replaces the test brief's SVG-only imagery rule with licensed real photos.
**Tools:** `npm run qa:roda-pagi` = `qa-creative-contract.mjs` + `qa-site.mjs --closed-day minggu` + `qa-commercial.mjs` (Playwright Chromium, Asia/Jakarta timezone). Raw data: `qa.json` + `commercial.json`. Screenshots: `390.png`, `1440.png`, `390-full.png`, `1440-full.png`. Aria snapshots beside them.
**Run:** 2026-12-02 (this report).

## Final result — PASS

- **Contract QA: 238/238 checks PASS** (schema v2.1: 27 required fields — every v2 concept plus every v1.2 gate restored; CTA canonical at `hero.primaryCTA`, top-level `cta` removed).
- **Rendered QA: PASS 0/0/0** — widths 320–1920 (seven widths, incl. 1920) zero overflow, 0 console errors, 0 failed/external requests; images 4/4 loaded (naturalWidth 1280 each); contrast 118/118 (0 over image backgrounds — NOT verified); axe 0; form live: empty submit → "Belum lengkap"; Sunday (closed day) → rejected "Kami tutup hari Minggu — pilih hari lain"; open-day control (Thu 2026-12-03) → confirmed "Tune-up dasar — Rp150.000, Kamis, 3 Desember 2026"; live price matches the selected service (Rp150.000).
- **Commercial QA: 13/13 checks PASS** (stamp `2.1`, `ctaSource: hero.primaryCTA.label`) — hero evidence present in the render; hero element count 7 ≤ 7 at 1440px and 390px; per-section word counts within the 160 cap (hero 48, services 105, steps 75, workshop 34, hours 36, order 157); primary CTA "Booking servis" in the hero (from `hero.primaryCTA.label`); hero renders the declared hero asset `workshop.jpg` (new check 7); rendered `.reveal` count 21 == `motion.revealCount` 21.

## What v2.1 changed (2026-12-02)

- The contract migrated v1.2 → v2.1 (see Build line above). The validator gained a third dispatch branch, `validateV2_1()` (238 checks); the v1.2 and v2 branches are byte-identical, and the v1.2 contract still passes 173/173 beside the same site.
- The commercial QA gained check 7 (hero renders the declared `hero.visualAssetPath`, basename match) and reads the CTA from `hero.primaryCTA.label`, falling back to `cta.primary` for v1.2 contracts (source recorded as `ctaSource`). Check 7 only runs when the contract declares the asset — v1.2 contracts still score 12/12.
- Negative controls prove the gates gate: a wrong CTA label fails exactly check 4; a wrong hero asset fails exactly check 7; a re-added top-level `cta` + `maxElements` 12 fails exactly 3 contract checks; a v1.2 contract flipped to 2.1 fails exactly 31.
- The render is unchanged by the migration: `index.html` byte-identical to the v1.2 run. `npm test` is 49/49 (3 new v2.1 tests; the v1.2 branch is pinned against a frozen copy of the pre-migration contract, `tests/fixtures/roda-pagi-v12.json`).

**History note:** the sections below describe the v1.1/v1.2-era runs. Their numbers are as-run at the time; the current run is "Final result" above.

## What QA caught (correction round 1 — all fixed and disclosed)

First sweep FAILED (0 CRITICAL, 14 MAJOR, 3 MINOR). Every failure traced to four root causes:

1. **Duplicate `id="layanan"`** (section id + form select id). `getElementById` returned the section, so the page script threw on load (`Cannot read properties of undefined (reading 'undefined')`) — the live-price updater and the submit handler never registered. One defect, five symptoms: console errors at all six widths + all four form steps failing + live price stuck at Rp0. Fixed by renaming the select to `layananSelect`. Lesson (same class as the bakery demo's duplicate `id="jam"`): an id collision in the build kills the whole page script silently — the contract cannot catch it, only the render can.
2. **Steel secondary text on dark sections** (2 MAJOR contrast): `.section-head p` (steel #5C6B70, 2.66:1 on ink) overrode the orange kicker class by specificity in the dark sections. Fixed by adding the `on-dark` class to the steps and hours sections (description text now paper on ink, 13.32:1). Note: the light-section kickers render steel on paper (5.01:1, pass) — the orange kicker only renders in the hero.
3. **Header CTA overflow at 320px** (1 CRITICAL): the "Booking servis" button (172px) pushed 3px past the viewport. Fixed by shrinking header CTA padding/font and brand size below 640px.
4. **Brand link touch target 31px** (1 MINOR): `.brand` given min-height 44px.
5. **Axe region** (1 MINOR): the demo strip sat outside any landmark. Moved inside the `<header>` (it is persistent by design).
6. **Flaky lazy image** (1 MAJOR, intermittent): `oils.jpg` failed once with `net::ERR_ABORTED` at 1024px during the viewport sweep — a lazy-load abort, not a missing file. Fixed by removing `loading="lazy"` from the three photos (a 3-image local page does not need it). The re-run loaded 4/4.

## System changes this build forced (all in v1.1.0, same release)

- `qa-site.mjs` gained `--closed-day <weekday>` (default `senin`): the closed-day test and the hero oracle now use the business's actual closed day. A Monday-hard-coded driver FAILs a correct Sunday-closing site — proven live on the first Roda Pagi fixture run.
- `qa-site.mjs` gained an **open-day positive control**: a working day must confirm. Without it, a form that rejects everything would pass the closed-day test.
- `qa-site.mjs` totals step gained the **service-select branch**: for a form with a service select and no quantities, the live price must match the selected service (the service-form equivalent of multi-item totals).
- The "single-item-per-order" MINOR now fires only for order forms (a total element exists); a service-booking form books one service per booking by design.

## Correction round 2 — fresh-context critique (composition & hierarchy lens, 2026-12-01)

The critic (who did not author the build) judged the render against the owner's 10 verdicts. No CRITICAL. 2 MAJOR, 4 MINOR — all addressed:

1. **MAJOR — hero's commercial payload below the fold.** At 1440×900 the evidence line and both CTAs were below the fold; at 390px they needed another full screen. Root cause, measured: the H1 was **4 lines tall, not 2** — `max-width:12ch` broke each line span internally ("Sepeda" / "kembali" / "jalan hari" / "ini.") at 84px. Fixed by widening to 16ch, capping the H1 at 72px, shrinking the 08.00 numeral (120→96px), tightening hero margins/padding, shortening the kicker and the sub-copy. **Measured after the fix: 1440×900 — evidence bottom 604px, CTA bottom 674px (viewport 900). 390×844 — evidence bottom 711px, CTA bottom 834px (viewport 844).** Both fully visible on first paint; the mobile margin is 10px, recorded honestly as thin.
2. **MAJOR — tools.jpg used twice, one section apart.** The gallery repeated the Cara Booking photo. Fixed with a fourth licensed photo: "Atelier vélo Ballenberg" by Gzzz, CC BY-SA 4.0 (warm wooden atelier, a bike on the stand — a different corner of a workshop, not a repeat). The two rejected candidates (Sopo co-op, ICECycles street event) were deleted; they showed crowds, not a workshop.
3. **MINOR — gallery captions called a real photo an "ilustrasi".** Captions now read "Foto: …" and the honest license note lives once in the section intro; full attribution stays in the footer.
4. **MINOR — key facts repeated 3–4 times.** The redundant facts strip under the gallery was removed (seats/coffee/drop-off already appear in the hero evidence and step 03).
5. **MINOR — "Jam & Lokasi" undercooked.** Its header is now centered (the one break in the section-header recipe) and the band's padding tightened from 72px to 56px, so the whitespace reads as intentional. No facts were invented to fill it.
6. **MINOR — every section header the same recipe.** Only the hours header breaks the pattern (see 5). The verdicts reward rhythm; one deliberate break is enough — a second would read as inconsistency, not variety.

Contract updated to match: mobile photo band 42vh → 30vh → 18vh across the two rounds, atelier.jpg added as a fourth imagery entry, Bengkel visual idea rewritten. Re-verified after round 2: contract 158/158, site QA 0/0/0, commercial 11/11.

## Owner verdict — 7/10 (2026-12-01, ~21:16 WIB)

**PASS — meets the Step 7 release gate (≥7/10).** Aman's words: the site is good and sellable as it stands; the missing piece is motion and interactivity — no GSAP, ScrollTrigger, parallax, or scroll reveal, so the site does not feel "alive" yet. He is confident that adding interactive motion would make it feel alive. Nothing else was faulted.

Implication for the system (acted on in v1.2, 2026-12-01): the v1.1 commercial gates measure evidence, crowding, text discipline, CTA placement, and imagery — they do not measure motion or aliveness at all, even though the owner named it as the deciding gap between 7/10 and higher. v1.2 adds the motion budget to the contract (library, local files, load-in cap, reveal count, parallax rules, reduced-motion guard) and a reveal-count check to the commercial QA. Reportable score under the cap rule: rubric capped at owner verdict + 1 = 8/10.

Aman approved the motion pass the same evening (~21:19 WIB, "Gas, tambahin motion") — see "Motion pass" below.

## Motion pass (2026-12-01, after the 7/10 verdict)

**What was added:** GSAP 3.12.5 + ScrollTrigger 3.12.5 as local files (`vendor/gsap.min.js`, `vendor/ScrollTrigger.min.js` — downloaded from jsDelivr, syntax-checked, version string verified). Zero external requests preserved; no CDN dependency. Motion budget, deliberately small: (1) hero load-in — kicker/H1/08.00/sub/evidence/CTA stagger up 18px over 0.55s, photo settles from scale 1.25 → 1.18; (2) one scroll parallax — hero photo drifts 6% while the hero scrolls out (pre-scaled 1.18 so the shift never exposes an edge); (3) scroll reveals — 21 elements (5 section-heads, 6 service rows, 3 steps, 2 figures, 3 timetable rows, address, booking form), each fading up 24px once at 88% viewport; (4) hover micro-interactions in CSS only — service row slides 4px, CTA lifts 2px with a soft shadow, gallery photos zoom 1.02×. No autoplay, no infinite loops, no marquee.

**Guards (verified live, not just coded):** (1) `prefers-reduced-motion: reduce` → the motion script returns before creating any tween — probe confirmed zero inline motion styles and everything visible; (2) GSAP fails to load → same early return, content stays visible; (3) nothing is ever hidden in CSS — reveals hide only via JS, so no-JS means fully visible; (4) every tween ends with `clearProps: 'all'`, so the final state is exactly the authored CSS — probe confirmed 0 leftover inline styles after the hero load-in and after scrolling through all 21 reveals.

**Verified live (Playwright, 2026-12-01):** GSAP 3.12.5 + ScrollTrigger loaded; hero load-in completes (6/6 elements opaque); all 21 reveals complete after a full scroll (0 still hidden); 0 console errors, 0 failed requests, 0 external requests; first viewport unchanged on fresh load — 1440×900 evidence 604 / CTA 674, 390×844 evidence 711 / CTA 834.

**Honest limits of this pass (superseded by v1.2):** at the time of the motion pass, schema v1.1 had `additionalProperties: false` at every level, so motion had NO contract field — the decisions above were recorded here, not in `visual-contract.json`, and the validator did not check them. v1.2 (2026-12-01, same day) landed the motion budget in the contract: this build's contract now declares `motion` (GSAP local, load-in 900ms, 21 reveals, parallax 6% centred with 18% oversize, reduced-motion guard) and passes 173/173 contract checks; the commercial QA now checks the reveal count (12/12). v2.1 (2026-12-02) supersedes those numbers: contract 238/238, commercial 13/13 — see "Final result" above. The QA screenshots are taken ~seconds after load, so the hero load-in is complete in them; the full-page screenshots may catch late reveals mid-fade (Playwright resizes the viewport to full height, which fires all triggers at once) — the viewport screenshots are the reliable evidence.

## Hero-strip defect (2026-12-01, found by the owner at 1920px, ~21:35 WIB)

**What Aman saw:** a bright vertical strip of raw photo cutting through the hero's left edge — through the kicker text and the sub-copy — misaligned with the rest of the hero photo. His words: "error dikit gambarnya kayak gitu" — if fixed, probably a 7.5.

**Root cause (motion, my bug):** the GSAP `scale: 1.18` on the hero photo made the image 18% larger than its figure, so it overflowed the figure to the left by 80–107px (measured live: 107px at 1920, 80px at 1440). The figure's `::after` gradient scrim — the thing that blends the photo into the dark text panel — only covers the figure's own box, so the overflowed strip showed the raw, unscrimmed photo behind the text. The one-way `yPercent: 6` parallax would also have left a bare band at the photo's top at full scroll.

**Why QA missed it (two honest limits, both mine):** (1) I verified the motion pass with numbers only (opacity, rects, zero errors) and never LOOKED at the 1440px screenshot — the strip is plainly visible in it; the numbers stayed green because the overflow is inside the hero (which has `overflow: hidden`, so no scrollWidth growth) and the contrast checker measures ancestor background-colour, not the photo behind the text. (2) The QA sweep stopped at 1440px; Aman's monitor is 1920px, and the strip is widest there. Lesson recorded: after any visual change, look at the render; the sweep must cover the screen the verdict is given on.

**Fix:** `overflow: hidden` on `.hero-photo` (clips the scaled image to the figure at every width, mobile band included), and the parallax re-centred to `fromTo(yPercent: -3 → +3)` so both extremes stay inside the 9%-per-side oversize margin. `WIDTHS` in `qa-site.mjs` gained 1920. Verified live: screenshots at 1920 and 1440 viewed — no strip, clean gradient blend, text on dark ink throughout; geometry confirmed the image still covers the figure at full scroll (top edge −48px). QA re-run after the fix: contract 158/158, site PASS 0/0/0 (1920px: inner 1920 / scroll 1920, 0 errors), commercial 11/11; bakery regression still green (194/194, 0/0/0, 10/10). Aman's re-score is pending — he estimated 7.5 if the strip is fixed.

**What the motion caught in the QA tool (fixed and disclosed, same practice as v1.0):** the first motion QA run FAILED with 1 MAJOR — axe color-contrast on the hero CTA (`<a class="cta">Booking servis</a>`). The resting state passes (ink on orange, 5.66:1); axe had measured the CTA mid-fade (~0.5 opacity, ~600ms after load) and blends partial opacity into its contrast computation. That is a measurement-timing defect in `qa-site.mjs`, not a design defect: the tool measured 300ms after load while the hero load-in runs ~0.9s. Fixed in the tool: a `SETTLE_MS = 1200` wait before the contrast and layout/axe measurements, so the steady state is what gets judged. Re-run after the fix: contract 158/158, site QA PASS 0/0/0 (axe 0, contrast 118/118 — was 123/123 before critique round 2; the difference is the removed facts strip), commercial 11/11, and the bakery regression run stayed green (194/194, 0/0/0, 10/10). All five form steps still pass live.

## Honest limits (this run, 2026-12-02)

- **Stance INFERRED.** The contract's `stance` is the operator's reasoned judgment about a fictional business, not a statement from the business — the operator confirms or replaces it at the next verdict.
- **Predictions NOT VERIFIED (except responsive).** Of the contract's `precommitmentPredictions`, only the responsive one is VERIFIED (0 overflow 320–1920, evidence + CTA above the fold at 390px). Perception and comprehension predictions are NOT VERIFIED — the stranger user tests have not run.
- Screen reader, real-device rendering, and reduced motion are NOT VERIFIED in this run. (Reduced motion was probe-verified in the v1.2 motion pass — the guard returns before any tween is created, zero inline motion styles, everything visible — but the v2.1 run itself did not re-test it.)
- The photos are licensed real photos of other workshops, captioned as illustrative — NOT photos of Roda Pagi (a fictional business has no photos). Attribution in the footer. Per-photo rights beyond the stated CC licenses are NOT VERIFIED; the CC licenses were checked via the Wikimedia Commons API (license + author recorded in the contract).
- The `order` section is at 157/160 words — 3 words from the cap. The cap is doing its job; any copy added there must cut words elsewhere.
- The mobile first-viewport margin is 10px (CTA bottom 834px of 844px) — a real pass, but thin; a different font-metric environment could push it over. Desktop has 226px of headroom.
- Contrast pairs over image backgrounds (0 in this run) are NOT verified — the sampler cannot measure text over a photo.
- Owner verdict stands at 7/10 (2026-12-01, above); the post-motion re-score is still pending — the owner estimated 7.5 if the strip is fixed.
