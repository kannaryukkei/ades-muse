# Reference decisions — Zacks Detailing v2.7 experiment

**Status:** selection draft; these references inform design decisions, not factual claims about Zacks.

## 1. Rendered service references already present in ADES evidence

The 2026-12-04 Playwright capture set contains these usable desktop and mobile first-viewport captures at 1440×1000 and 390×844:

| Reference | Captured evidence | Useful lesson | Limitation |
|---|---|---|---|
| SITE-05 — Angry Catfish Bicycle Shop + Coffee Bar | Desktop and mobile pages usable; desktop first view obstructed by signup/privacy overlays; mobile service appointment prompt visible | Put the service appointment task in a direct, specific action rather than a generic contact label | No appointment was submitted; price and booking path were not verified |
| SITE-07 — Skip's Mobile Bike Repair | Desktop and mobile service-intake layouts captured | Teach customers what observable evidence to provide; include a genuine “not sure” path and a clear fallback | Form submission, upload handling, privacy and operator response were not tested |
| SITE-08 — Spoke Project | Desktop and mobile service proposition captured | State the service model, make booking and price research distinct, and use only sourced proof | Source metrics are business claims; no booking was completed |

These are adjacent local-service references, not detailing competitors. Their logos, words, photography, prices, proof values and implementation are not reusable.

## 2. Owner benchmarks — source-inspected, not copied

### Pangkas Senja v41

Transfer only the principles that fit this task:
- Give the service one memorable art-directed visual idea; the hero image, if approved Zacks photography exists, must be composed and cropped deliberately rather than used as wallpaper.
- Ground any annotations in details actually visible in the image and recalculate them after crop changes.
- Keep the H1 stable and readable; avoid a marquee as a compulsory handoff.
- Let package discovery and the inquiry path share state only where it genuinely helps.
- Motion is selective, never quota-driven; content stays visible without JavaScript.

Evidence boundary: the uploaded source was inspected, but a fresh browser render of that exact v41 file was NOT VERIFIED. Its 9/10 is the operator's rating, not an independent test.

### Arunika Barbershop

Transfer only the commercial interaction principles:
- If the approved packages have meaningful differences, use explicit options and a live summary that reflects the selected package.
- A selection made in the service section may preselect the corresponding inquiry option.
- Keep a summary sticky only if the task is long enough; use normal document flow on mobile.
- Make the end state explicit: an inquiry is not a confirmed appointment.

Evidence boundary: the 2026-12-05 uploaded source was inspected; that exact upload was not re-rendered in this pass. Older local pattern records have separate render evidence and must not be silently conflated with this upload.

## 3. Business rules selected

- **BIZ-01 — Guided service intake:** relevant because detailing scope may depend on observable vehicle condition. Ask only for evidence that helps assessment; offer “not sure”; explain the path from evidence → review → quote → customer approval → confirmed booking. Upload/storage/privacy are NOT implemented or verified.
- **BIZ-02 — Service proposition → operational explanation → actions → proof:** considered, but proof metrics are excluded until Zacks supplies verifiable source facts. The structural sequence may inform the page; no stats are to be invented.
- **BIZ-10 (or another matching rule):** do not select until exact rule name/source is checked against the complete knowledge file; no rule is assumed here.

## 4. Initial steal / avoid / ban

**Steal**
- Specific service task and a clear booking/pricing distinction (SITE-05, SITE-08).
- Guided evidence intake and a real “not sure” path (SITE-07, BIZ-01).
- Shared state between package discovery and inquiry only if verified package distinctions warrant it (Arunika source inspection).
- Crop-aware imagery and visible-by-default content as art-direction principles (Pangkas source inspection).

**Avoid**
- Signup overlays or chat widgets that obscure the primary CTA.
- A tall form that asks customers to diagnose their own vehicle.
- Sticky summaries that dominate mobile or continue beyond the decision task.
- Repeating the same service list in the hero, a ticker and the menu.

**Ban**
- Fake price mappings, package inclusions, response-time promises, ratings, testimonials, staff identities and availability.
- A fake WhatsApp/booking endpoint or any UI that claims a request has reached the business.
- Forced ticker, scrub, pin, WebGL or scroll animation.
- Copying either benchmark's palette, layout, typography, assets, copy or identity.

## 5. Next design gate

Before the Visual Contract is written:
1. Operator approves/corrects the brief and the prototype boundary.
2. If the concept is approved, choose a hero composition that does not rely on unapproved documentary photos.
3. Write the v2.7 contract with `motion.mode: none` unless a visitor-task reason supports a declared selective effect.
4. Name a distinct composition for each section, define the package/inquiry state handoff, and keep every unknown operational fact out of the build.
