# Kedai Roti Arunika — ADES-Muse v1 demo: QA report

**Build:** `examples/kedai-roti-arunika/index.html` (single self-contained HTML, system fonts only, zero external requests), built from `visual-contract.json` v1.1 (contract first, site second).
**Brief:** the audit's controlled benchmark brief (fictional bakery, Jl. Braga No. 27, Tue–Sun 07.00–18.00, closed Monday, 24 seats, no delivery, pickup only, pre-order same-day before 10.00; seven prices as briefed).
**Tools:** `npm run qa` = `qa-creative-contract.mjs` + `qa-site.mjs` + `qa-commercial.mjs` (Playwright Chromium, Asia/Jakarta timezone). Raw data: `qa.json` + `commercial.json`. Screenshots: `390.png`, `1440.png`, `390-full.png`, `1440-full.png` (viewport + full-page). Aria snapshots beside them.

## Final result — CONVERGENCE MET (v1.1, re-verified 2026-12-01 ~20:30 WIB)

Two consecutive clean sweeps, 2026-12-01 ~05:03 WIB (v1.0), re-verified under v1.1:

- **Contract QA: 194/194 checks PASS** (v1.0 was 181/181; v1.1 adds the verdict-driven gates — hero evidence, visual subject, element budget, CTA hierarchy, text cap, distinct visual ideas, imagery kind — every token, contrast ratio recomputed from hex, type scale, per-section visual idea, spacing, ban list, anti-default statement).
- **Commercial QA: 10/10 checks PASS** (new in v1.1): hero evidence text present in the render; hero element count 9 ≤ 9 at 1440px, 8 ≤ 9 at 390px; per-section word counts within the 160 cap (hero 63, menu 139, steps 94, hours 81, order 153); primary CTA "Pre-order hari ini" in the hero; hero contains a visual.
- **Rendered QA: PASS — 0 CRITICAL, 0 MAJOR, 0 MINOR**, twice in a row.
  - Widths 320 / 390 / 768 / 1024 / 1280 / 1440: inner = scroll, 0 horizontal overflow, 0 console errors, 0 failed requests, 0 external requests.
  - Images: 3/3 loaded (inline SVG). Contrast from computed styles: **173/173 pairs pass** (0 over image backgrounds).
  - Layout: 0 overlapping text, 0 touch targets under 44px, 0 long lines. Gutter: brand 20px at 390 (contract minimum 16).
  - axe-core: **0 violations**.
  - Form, driven live: empty submit → visible error listing all 4 missing fields; name-only submit → visible error; **Monday 2026-12-07 → rejected with "Kami tutup hari Senin — pilih hari lain"** (hero pill agrees); multi-item totals → **2× Sourdough + 3× Croissant = Rp156.000, correct**.
  - Keyboard walk (live, 390px): 26 focusable elements, first Tab lands on the skip link, Enter moves **focus** to `<main id="utama">`, order follows the visual order, no trap.

## What the QA process actually caught (and why this matters)

The first rendered sweep **failed** (1 CRITICAL, 3 MAJOR, 6 MINOR). Three of those were genuine site defects; four were bugs in the QA script itself — and telling them apart is what the process is for:

**Real site defects, fixed (correction round 1):**
1. **Duplicate `id="jam"`** — the hours section and the pickup-time `<select>` shared an id, so `getElementById("jam")` returned the section and the form could never read a pickup time: every valid submit failed silently. Fixed by renaming the select to `jamAmbil` (label + JS updated). A duplicate-id check is now part of `qa-site.mjs`.
2. **axe `label-content-name-mismatch` (serious)** — the brand link's `aria-label` did not contain its visible text. Fixed by removing the aria-label.
3. **axe `region` (moderate)** — the demo strip sat outside any landmark. Fixed by moving it inside `<header>` and making the header sticky (the strip stays persistent).
4. **Nav touch targets 24px** at mobile. Fixed with padding (44px).

**QA-script bugs, fixed (the tooling was not yet honest):**
1. **Gutter false positive** — the measurer returned the wrapper div's rect (left 0) instead of the brand's (left 20). Fixed: prefer the brand element, skip container elements.
2. **"Confirmation on empty submit" false positive** — the confirmation detector searched the whole page for `[role="status"]` and matched the hero open/closed pill, which is always visible. Fixed: scope to the form's own confirmation element.
3. **"Monday pickup confirmed" CRITICAL false positive** — the driver serialised the next Monday with `toISOString()` (UTC), so a WIB Tuesday morning produced **2026-12-06, a Sunday**, while calling it Monday. Fixed: serialise in local time + weekday guard, and run the browser context in `Asia/Jakarta`.
4. **Totals check blind to button steppers** — the driver only recognised `input[type="number"]`; the form uses +/- buttons. Fixed: stepper support (click + N times, parse prices from the item row) and a fresh page load before the totals step (earlier steps left quantities in the form).

## Fresh-context critique (step 6)

A non-author critic (composition + hierarchy + typography + spacing lens) judged the renders blind:
- **No CRITICAL defects.** Verdict: "the most distinctive of the four bakery builds in this audit series — the only one that does not look like the other three."
- **3 MAJOR (art direction, fixed):** hero's right side empty with a clipped sun dome → dome now fully visible, anchored bottom-right, with a sun circle (a deliberate sunrise); uppercase-everything flattened the hierarchy → a quiet register (menu names, step titles, form labels, stepper names now sentence case); no product visual in the first viewport → **not fixed by design** (the poster direction; the sunrise is the morning cue — the owner decides whether "bold poster" or "warm artisan" is right).
- **7 MINOR:** steps dead space at 1440 → closing line added (residual remains, ~a quarter of the section); form left-column void → compact pickup-hours timetable added (residual remains); mobile nav orphaned CTA → re-composed as brand row 1 + single-row nav + pill row 2, then `white-space:nowrap` + 14px + 44px touch targets so all three links fit on one line; date input renders `mm/dd/yyyy` → **not fixed** (browser-locale rendering; in an Indonesian user's browser it renders dd/mm/yyyy — see NOT VERIFIED); second identical ticker → removed (ticker appears once); sun motif inconsistent → unified as the sunrise dome + sun; total label wrapping at 390 → shortened to "Total bayar di toko".
- **Re-critique of the fixes:** all landed except the mobile nav, which was then fixed (`nowrap` + `flex-shrink:0`) and re-verified in the two clean sweeps. Residuals the owner should judge, not chase in another round: steps/form dead space at 1440, hero emptiness, date format.

## Honest limits — what is still NOT VERIFIED

- Screen reader behaviour (NVDA/VoiceOver walk) — NOT VERIFIED.
- Real-device rendering (actual phones/browsers) — NOT VERIFIED; all renders are desktop Chromium.
- Per-image rights — n/a (all imagery is original inline SVG, labelled as illustrations).
- The reference inspector's live capture path — NOT VERIFIED in this environment (sandbox browser tunnel blocks external sites; `net::ERR_TUNNEL_CONNECTION_FAILED`). The script records failures honestly and claims no capture it did not make.
- Date-input rendering across locales — environment-dependent (see above).
- Soft flavour copy beyond the brief ("Fermentasi alami, kulit renyah…", "Menu dapat habis sebelum pukul 18.00", "Di kawasan Braga, dekat pusat kota") — same class as the earlier benchmark builds, disclosed here; no invented pickup window, tax claim, testimonial, rating, WhatsApp number, or extra service.
- The demo self-score (see `docs/what-ten-looks-like.md`): **8.21/10** — a real jump from Core's 6.33, and honestly not a 10. The gap to 10 is named there: real photography/art direction, a validated taste judgment, live reference capture, and screen-reader/real-device proof.

## v1.2 migration (2026-12-01)

The demo contract was migrated to schema v1.2 with motion declared as `css-only`: the only motion in the build is the CSS price ticker (plus hover transitions), no JS motion library, no load-in, no reveals, no parallax. The ticker already respected `prefers-reduced-motion` (animation disabled, static wrapped band — verified live: animation `tick` running normally, `none` under reduced-motion), so **no site change was needed** — the migration is declaration-only. QA re-run after migration: contract 205/205, site PASS 0/0/0, commercial 11/11 (the new reveal-count check passes: 0 declared, 0 in the render). Negative tests on the v1.2 validator (run against temp copies, not this contract) prove the new gates actually gate — a CDN file URL, a 1500ms load-in, a one-way parallax drift, an undersized oversize margin, `reducedMotion: false`, `library: "none"` with reveals declared, a missing file, and a missing reduced-motion guard each fail on exactly the right check.
