# Roda Pagi — ADES-Muse v1.1 proof build (Fase 4.1): QA report

**Build:** `examples/roda-pagi/index.html` (single self-contained HTML, system fonts only, three local licensed photos, zero external requests), built from `visual-contract.json` v1.1 (contract first, site second).
**Brief:** fictional bicycle workshop & shop, Jl. Cihampelas No. 88, Bandung. Mon–Sat 08.00–17.00, closed Sunday. Six services as briefed (Tune-up dasar Rp150.000; Servis lengkap Rp350.000; Ganti ban dalam Rp75.000 +ban; Ganti rantai Rp120.000 +rantai; Setting rem & gigi Rp60.000; Cuci & poles Rp90.000). Same-day if booked before 10.00, else next working day. Drop-off only. 6 waiting seats, coffee Rp15.000. Same brief as the (skipped) Roda Pagi A/B test — with ONE deliberate override: Fase 4 replaces the test brief's SVG-only imagery rule with licensed real photos.
**Tools:** `npm run qa:roda-pagi` = `qa-creative-contract.mjs` + `qa-site.mjs --closed-day minggu` + `qa-commercial.mjs` (Playwright Chromium, Asia/Jakarta timezone). Raw data: `qa.json` + `commercial.json`. Screenshots: `390.png`, `1440.png`, `390-full.png`, `1440-full.png`. Aria snapshots beside them.

## Final result — PASS

- **Contract QA: 156/156 checks PASS** (schema v1.1: hero evidence, visual subject, element budget 7, CTA hierarchy, text cap 160, distinct visual ideas, imagery kind photo).
- **Rendered QA: PASS 0/0/0** — widths 320–1440 zero overflow, 0 console errors, 0 failed/external requests; images 4/4 loaded; contrast 123/123; axe 0; form live: empty submit → error listing 3 missing fields; Sunday 2026-12-06 → rejected "Kami tutup hari Minggu — pilih hari lain"; open-day control (Wed 2026-12-02) → confirmed "Tune-up dasar — Rp150.000, Rabu, 2 Desember 2026"; live price matches the selected service.
- **Commercial QA: 11/11 checks PASS** — hero evidence present in the render; hero element count 7 ≤ 7 at 1440px and 390px; per-section word counts within the 160 cap (hero 56, services 105, steps 75, workshop 48, hours 36, order 157); primary CTA "Booking servis" in the hero; hero contains a visual (real photo).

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

## Honest limits

- The photos are licensed real photos of other workshops, captioned as illustrative — NOT photos of Roda Pagi (a fictional business has no photos). Attribution in the footer.
- The `order` section is at 157/160 words — 3 words from the cap. The cap is doing its job; any copy added there must cut words elsewhere.
- The mobile first-viewport margin is 10px (CTA bottom 834px of 844px) — a real pass, but thin; a different font-metric environment could push it over. Desktop has 226px of headroom.
- Screen reader, real-device rendering, and per-photo rights beyond the stated CC licenses are NOT VERIFIED. The CC licenses were checked via the Wikimedia Commons API (license + author recorded in the contract).
- No owner verdict yet — release requires the operator's scored verdict ≥ 7/10 (ADES.md Step 7).
