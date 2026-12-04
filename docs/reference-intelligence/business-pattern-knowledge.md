# ADES Business Reference Knowledge Bank

**Version:** 1.0.0 · **Audit date:** 2026-12-04 · **Status:** CORE REFERENCE RULES
**Source set:** 20 business websites SITE-01…SITE-20. The 80-resource catalogue is separate.
**Render evidence:** 37/40 usable first-viewport captures at 1440×1000 and 390×844.

## Purpose and boundary

This bank extracts reusable business-design logic: service intake, offer hierarchy, menus, product matching, fulfilment, pricing context, local visit planning, trust and responsive QA.

It is not a set of sites to copy and not the canonical rendered pattern library. Rules generalize observations and specify conditions, limitations and acceptance tests; they do not establish conversion uplift.

## How ADES uses it
1. Start from the approved visitor task; select only relevant BIZ rules.
2. Translate selected rules into client-specific content, IA and QA acceptance tests.
3. Separate observed source facts from interpretation and client-approved claims.
4. Refresh dynamic facts before reuse.
5. Do not promote a rule into the visual pattern library without source-specific renders, measurements and required interaction evidence.

## Rule index

| ID | Rule | Kind | Confidence boundary |
|---|---|---|---|
| BIZ-01 | Guided service intake: ask for evidence before a diagnosis | SERVICE_INTAKE | HIGH_FOR_INFORMATION_ARCHITECTURE / FORM_BEHAVIOR_NOT_VERIFIED |
| BIZ-02 | Service proposition → operational explanation → two actions → relevant proof | SERVICE_HERO | HIGH_FOR_FIRST_VIEW / METRICS_ARE_SOURCE_CLAIMS |
| BIZ-03 | A menu is a product decision interface, not a text dump | MENU_INFORMATION_ARCHITECTURE | HIGH_FOR_MENU_CONTENT_AND_FIRST_VIEW |
| BIZ-04 | Let customers self-select by real-world constraints | PRODUCT_DISCOVERY | MEDIUM / QUIZ_BEHAVIOR_NOT_VERIFIED |
| BIZ-05 | Follow brand story with a decision-ready product/availability rail | MERCHANDISING | MEDIUM / TRANSACTION_NOT_VERIFIED |
| BIZ-06 | Treat location pages as visit planners | LOCAL_BUSINESS_INFORMATION_ARCHITECTURE | HIGH_FOR_PUBLISHED_CONTENT / INTERACTIONS_NOT_TESTED |
| BIZ-07 | Make delivery/fulfilment promises operationally complete | FULFILMENT_POLICY | HIGH_FOR_CONTENT_REQUIREMENTS / CHECKOUT_NOT_TESTED |
| BIZ-08 | Never display or compare a price without its context | COMMERCIAL_DATA_QUALITY | HIGH |
| BIZ-09 | Make the room offer understandable before asking for a booking | HOSPITALITY_COMMERCE | HIGH_FOR_FIRST_VIEW / RATE_ENGINE_NOT_TESTED |
| BIZ-10 | Put lead times, wait times and limits beside the decision | OPERATIONS_AND_TRUST | HIGH_FOR_INFORMATION_PRINCIPLE |
| BIZ-11 | Use attributable evidence instead of generic superiority claims | TRUST_AND_PROOF | HIGH_FOR_CONTENT_STRATEGY |
| BIZ-12 | Let brand story coexist with obvious customer tasks | EDITORIAL_INFORMATION_ARCHITECTURE | HIGH_FOR_INFORMATION_ARCHITECTURE |
| BIZ-13 | Treat consent, promotions and chat overlays as first-view QA states | ANTI_PATTERN_AND_QA | HIGH_FOR_OBSERVED_INTERFERENCE |
| BIZ-14 | Treat horizontal overflow as measurable defect, not visual hunch | RESPONSIVE_ANTI_PATTERN | HIGH_FOR_DELLAROCCO / SIGNAL_ONLY_FOR_OASI |

## Detailed rules

### BIZ-01 — Guided service intake: ask for evidence before a diagnosis

**Kind:** SERVICE_INTAKE · **Confidence:** HIGH_FOR_INFORMATION_ARCHITECTURE / FORM_BEHAVIOR_NOT_VERIFIED

**Principle:** When a service cannot quote accurately before seeing the issue, teach the customer what evidence to send before presenting a long form. Request observable material; do not ask customers to diagnose what they cannot know.

**Observed source evidence**
- **SITE-07 — Skip's Mobile Bike Repair** (https://www.skipsbikecompany.com/book/; render + text/DOM; no submission).

**Use when**
- Repair, detailing, maintenance, installation and bespoke work where scope is uncertain.

**Avoid when**
- Fixed-price services that can be booked directly; unnecessary evidence or sensitive data.

**Implementation**
- Explain evidence → review → quote → approval → confirmed appointment.
- Ask for 2–4 observable evidence items and explain why each helps.
- Offer a 'not sure' path and a clear call/text fallback.
- Define file types, sizes, count, consent, storage and retention.
- Distinguish response time, completion time, quote and booking confirmation.

**Acceptance tests**
- [ ] Customer understands what to send before upload.
- [ ] Required/optional fields and upload constraints are accessible and validated.
- [ ] 'Not sure' is a genuine route; success explains next step without implying confirmed booking.

**Not verified / limitations**
- Form submission, validation, storage, privacy and operator response were NOT VERIFIED.,Visible price and 'usually same day' response are source claims observed 2026-12-04; refresh.

**Do not copy:** Do not copy Skip's branding, copy, portrait, phone, prices, colors or form implementation.

### BIZ-02 — Service proposition → operational explanation → two actions → relevant proof

**Kind:** SERVICE_HERO · **Confidence:** HIGH_FOR_FIRST_VIEW / METRICS_ARE_SOURCE_CLAIMS

**Principle:** For a service with a clear offer and operational differentiator, explain the promise and delivery model before showing a few relevant proof points. Make booking and price research distinct.

**Observed source evidence**
- **SITE-08 — Spoke Project** (https://spokeproject.org/; render + text/DOM; no booking).

**Use when**
- A service has one clear proposition and visitors need booking plus pricing routes.

**Avoid when**
- Unverified statistics, multiple incompatible audiences, or oversized type that harms mobile.

**Implementation**
- State one specific promise and how/where service is delivered.
- Make booking primary and pricing secondary.
- Use only proof points that answer buyer questions; each needs source, owner and checked date.

**Acceptance tests**
- [ ] At 390px proposition, service model and CTA remain clear without overflow.
- [ ] Primary and secondary actions have distinct destinations.
- [ ] Every metric has provenance; display type does not hide the CTA.

**Not verified / limitations**
- Spoke's metrics are business claims, not independently verified.,No booking/pricing action was submitted.

**Do not copy:** Do not copy Spoke's headline, typeface, palette, proof values, service tiers or layout.

### BIZ-03 — A menu is a product decision interface, not a text dump

**Kind:** MENU_INFORMATION_ARCHITECTURE · **Confidence:** HIGH_FOR_MENU_CONTENT_AND_FIRST_VIEW

**Principle:** Structure menus and service lists around how customers compare choices. Keep name, useful description, attributes and applicable price together.

**Observed source evidence**
- **SITE-04 — Flour Bakery + Cafe** (https://www.flourbakery.com/menu; render + text/DOM).
- **SITE-06 — Campfire Cycling** (https://www.campfirecycling.com/bicycle-repair-center; desktop render only; mobile challenge).

**Use when**
- Food menus, product ranges, packages and repair/service lists with comparable options.

**Avoid when**
- One simple offer or catalogues better served by search/filter.

**Implementation**
- Group by customer-recognisable category/task.
- Keep item description, dietary/technical attributes, price and exclusions adjacent.
- Expose high-utility actions (ingredients, allergens, booking, parts) near the top.

**Acceptance tests**
- [ ] Item, scope and price are clear without unexplained handoff.
- [ ] Category links work by keyboard/touch.
- [ ] Price context and exclusions remain attached.

**Not verified / limitations**
- Flour ordering/location-specific availability not tested.,Campfire mobile blocked; no mobile pattern claim.

**Do not copy:** Do not copy Flour imagery, fonts, buttons, item names or prices.

### BIZ-04 — Let customers self-select by real-world constraints

**Kind:** PRODUCT_DISCOVERY · **Confidence:** MEDIUM / QUIZ_BEHAVIOR_NOT_VERIFIED

**Principle:** Translate specialist attributes into customer-language questions or filters (environment, skill, budget, use). Visitors should not need internal taxonomy to choose.

**Observed source evidence**
- **SITE-09 — The Sill** (https://www.thesill.com/collections/live-plants; render + text/DOM; quiz not tested).
- **SITE-10 — Bloomscape** (https://bloomscape.com/; render + product/shipping text).
- **SITE-11 — Patch Plants** (https://www.patchplants.com/; render + text/DOM).

**Use when**
- Product choice depends on buyer environment, capability, constraints or intended use.

**Avoid when**
- Unreliable metadata, safety-sensitive claims without authority, or a simple filter is enough.

**Implementation**
- Ask only questions that change the result.
- Map answers to actual product attributes and explain fit.
- Allow browse-without-quiz and editable answers.
- Source-check safety/care claims; keep chat UI clear of the main CTA.

**Acceptance tests**
- [ ] Each question maps to testable product data.
- [ ] Visitors can see why results fit and change answers.
- [ ] Safety/care/shipping claims are sourced and dated.
- [ ] Keyboard/touch works and browsing without quiz is possible.

**Not verified / limitations**
- The Sill quiz not completed; recommendation logic NOT_VERIFIED.,Floating chat overlap needs bounding-box retest.,Bloomscape/Patch quiz behavior not tested.

**Do not copy:** Do not copy product names, images, brand voice, categories or exact quiz questions.

### BIZ-05 — Follow brand story with a decision-ready product/availability rail

**Kind:** MERCHANDISING · **Confidence:** MEDIUM / TRANSACTION_NOT_VERIFIED

**Principle:** Connect editorial story quickly to named products with current price, variant, availability and valid next action.

**Observed source evidence**
- **SITE-02 — Poilâne** (https://www.poilane.com/en/pages/home; render + text/DOM).
- **SITE-09 — The Sill** (https://www.thesill.com/collections/live-plants; render + text/DOM; quiz not tested).

**Use when**
- Craft/provenance matters but the visitor also has purchase intent.

**Avoid when**
- Inventory is volatile and cards cannot stay accurate; page is purely editorial.

**Implementation**
- Attach price, variant and stock state to each item.
- Provide real product destinations.
- Give sold-out items an alternative/restock route or clear state.
- Show shipping restrictions before checkout.

**Acceptance tests**
- [ ] Cards map to current products/variants.
- [ ] Price/stock/shipping share a source of truth.
- [ ] Unavailable items have truthful next step.
- [ ] Mobile rail is navigable without page overflow.

**Not verified / limitations**
- No checkout, inventory feed or restock behavior tested.,Poilâne delivery status is dynamic.

**Do not copy:** Do not copy Poilâne's bread imagery, product names, story or visual identity.

### BIZ-06 — Treat location pages as visit planners

**Kind:** LOCAL_BUSINESS_INFORMATION_ARCHITECTURE · **Confidence:** HIGH_FOR_PUBLISHED_CONTENT / INTERACTIONS_NOT_TESTED

**Principle:** A location page should answer where, when, what's available, how to arrive and what to do next. Keep walk-in visits distinct from pickup, delivery and booking.

**Observed source evidence**
- **SITE-01 — Tartine Bakery** (https://tartinebakery.com/san-francisco/bakery; render + text/DOM).
- **SITE-03 — Levain Bakery — NoHo** (https://levainbakery.com/pages/noho; render + text/DOM).
- **SITE-14 — Roots Steakhouse — Princeton** (https://rootssteakhouse.com/locations-hours/princeton/; render + menu text).
- **SITE-16 — Dishoom Kensington** (https://www.dishoom.com/kensington/; render + visit/FAQ/menu text).

**Use when**
- Physical location, walk-in, service area or on-site logistics matter.

**Avoid when**
- Remote-only business with no location-dependent customer task.

**Implementation**
- Show correct address, hours and contact.
- Separate visit, menu/service, reservation, pickup, delivery and events.
- Add local context only when verified and useful.
- Name the live menu/order source when daily availability changes.

**Acceptance tests**
- [ ] Location data maps to correct branch.
- [ ] Visitors distinguish each intent.
- [ ] Mobile exposes directions/hours clearly.
- [ ] Dynamic hours are dated and sourced.

**Not verified / limitations**
- No booking, order or directions interaction was completed.,Hours and seasonal operations change.

**Do not copy:** Never copy another business's location, map, hours or neighborhood claim.

### BIZ-07 — Make delivery/fulfilment promises operationally complete

**Kind:** FULFILMENT_POLICY · **Confidence:** HIGH_FOR_CONTENT_REQUIREMENTS / CHECKOUT_NOT_TESTED

**Principle:** A delivery promise is a full tuple: destination eligibility, cutoff, delivery date/window, fee, product restrictions and exception policy.

**Observed source evidence**
- **SITE-02 — Poilâne** (https://www.poilane.com/en/pages/home; render + text/DOM).
- **SITE-10 — Bloomscape** (https://bloomscape.com/; render + product/shipping text).
- **SITE-12 — Grace & Thorn** (https://graceandthorn.com/; render + shipping/FAQ text).

**Use when**
- E-commerce, floristry, food or time-bound fulfilment.

**Avoid when**
- No delivery service exists.

**Implementation**
- Define zone/postcode and cutoff day/timezone.
- Show date/window, fee and restrictions before commitment.
- Keep product, policy, FAQ, cart and checkout aligned.
- State when service is unavailable.

**Acceptance tests**
- [ ] Same order receives same fee/window across pages.
- [ ] Exclusions appear before payment.
- [ ] Every promise has owner/source/date.
- [ ] Unavailable routes are explicit.

**Not verified / limitations**
- No checkout/postcode calculation executed.,Grace & Thorn's page/FAQ cutoff mismatch needs reconciliation.

**Do not copy:** Do not copy delivery zones, cutoffs, fees or guarantees.

### BIZ-08 — Never display or compare a price without its context

**Kind:** COMMERCIAL_DATA_QUALITY · **Confidence:** HIGH

**Principle:** A price belongs to an item/variant, unit, period, date, location, occupancy, channel, inclusions, fees and conditions. Different numbers are not contradictory until context matches.

**Observed source evidence**
- **SITE-14 — Roots Steakhouse — Princeton** (https://rootssteakhouse.com/locations-hours/princeton/; render + menu text).
- **SITE-18 — Oasi Eco Boutique Hotel** (https://www.oasihotel.eu/rooms; render + policy text; overflow signal unconfirmed).
- **SITE-19 — Château Le Tour** (https://www.chateauletour.com/en/bed-and-breakfast/; render + room/price text).
- **SITE-20 — The Smithfield Inn** (https://smithfieldinn.net/stay/; render + rate text).

**Use when**
- Menus, services, packages, room rates, subscriptions and seasonal pricing.

**Avoid when**
- A value has no current source or cannot be represented accurately.

**Implementation**
- Model price context as structured data.
- Label from/average/per-person/per-night and weekday/weekend accurately.
- Show what's included and extra.
- Compare like with like before reporting discrepancy.

**Acceptance tests**
- [ ] Each price maps to active item/rate and dated source.
- [ ] Variant, currency, unit, period and exclusions are visible.
- [ ] Hero/list/summary/checkout reconcile.
- [ ] QA compares context fields before flagging amounts.

**Not verified / limitations**
- No hotel inventory, booking or checkout tested.

**Do not copy:** Never import reference prices as client content.

### BIZ-09 — Make the room offer understandable before asking for a booking

**Kind:** HOSPITALITY_COMMERCE · **Confidence:** HIGH_FOR_FIRST_VIEW / RATE_ENGINE_NOT_TESTED

**Principle:** Sequence accommodation choice: place/property → room fit → occupancy/inclusions → rate/cancellation → real availability/booking.

**Observed source evidence**
- **SITE-18 — Oasi Eco Boutique Hotel** (https://www.oasihotel.eu/rooms; render + policy text; overflow signal unconfirmed).
- **SITE-19 — Château Le Tour** (https://www.chateauletour.com/en/bed-and-breakfast/; render + room/price text).
- **SITE-20 — The Smithfield Inn** (https://smithfieldinn.net/stay/; render + rate text).

**Use when**
- Hotels, guesthouses, retreats, B&Bs or rentals with room/rate variants.

**Avoid when**
- No meaningful room/rate variants.

**Implementation**
- Use rights-cleared property photography.
- Differentiate rooms by capacity, bed, size, view, access and fit.
- Attach rate to occupancy/date/plan/tax/inclusion.
- Place cancellation/payment next to rate.
- Label inquiry as inquiry without a live booking engine.

**Acceptance tests**
- [ ] Visitor compares fit/inclusions before payment.
- [ ] Average/from is not a guaranteed rate.
- [ ] Cancellation/payment visible before commitment.
- [ ] Mobile rate/booking clear with no unexplained overflow.

**Not verified / limitations**
- No live date-specific inventory or booking tested.

**Do not copy:** Do not copy room photos, names, rates or destination story.

### BIZ-10 — Put lead times, wait times and limits beside the decision

**Kind:** OPERATIONS_AND_TRUST · **Confidence:** HIGH_FOR_INFORMATION_PRINCIPLE

**Principle:** Disclose operational reality before commitment: lead time, response time, queue, prep time, capacity, service area and exceptions.

**Observed source evidence**
- **SITE-01 — Tartine Bakery** (https://tartinebakery.com/san-francisco/bakery; render + text/DOM).
- **SITE-07 — Skip's Mobile Bike Repair** (https://www.skipsbikecompany.com/book/; render + text/DOM; no submission).
- **SITE-16 — Dishoom Kensington** (https://www.dishoom.com/kensington/; render + visit/FAQ/menu text).

**Use when**
- Made-to-order, booking, repair, catering, queues and seasonal services.

**Avoid when**
- Operator cannot maintain the statement or no meaningful estimate exists.

**Implementation**
- State trigger, duration, timezone and exceptions.
- Separate response from completion and quote from confirmation.
- Use live status only with a reliable data source.
- Explain what happens when promise cannot be met.

**Acceptance tests**
- [ ] Every SLA has owner/source.
- [ ] An estimate is not presented as guarantee.
- [ ] Capacity limits are near CTA.
- [ ] Dynamic status cannot remain stale.

**Not verified / limitations**
- Queue, staff capacity and response performance were not independently tested.

**Do not copy:** Do not reuse reference lead times or wait estimates as client promises.

### BIZ-11 — Use attributable evidence instead of generic superiority claims

**Kind:** TRUST_AND_PROOF · **Confidence:** HIGH_FOR_CONTENT_STRATEGY

**Principle:** Trust comes from proof visitors can understand and verify: named people, real process, inclusions, sourceable metrics, actual hours and honest limits.

**Observed source evidence**
- **SITE-05 — Angry Catfish Bicycle Shop + Coffee Bar** (https://www.angrycatfishbicycle.com/; render + text/DOM).
- **SITE-07 — Skip's Mobile Bike Repair** (https://www.skipsbikecompany.com/book/; render + text/DOM; no submission).
- **SITE-15 — Dellarocco's of Brooklyn** (https://www.dellaroccospizza.com/; render; mobile overflow visibly confirmed).
- **SITE-16 — Dishoom Kensington** (https://www.dishoom.com/kensington/; render + visit/FAQ/menu text).

**Use when**
- Expertise, risk, price or service trust changes the purchase decision.

**Avoid when**
- Evidence is unauthorised, stale, irrelevant or unsupported.

**Implementation**
- Ask for proof before inventing badges/counters.
- Name who performs work and what is included.
- Attribute metrics, credentials and reviews.
- Separate client-supplied claims from independent verification.

**Acceptance tests**
- [ ] Every metric/person/credential/testimonial has source and permission.
- [ ] Stock images never imply real staff/customer/premises/results.
- [ ] Claim strength does not exceed evidence.

**Not verified / limitations**
- No person, qualification, testimonial or credential independently verified.

**Do not copy:** Never reuse source names, portraits, reviews, claims or photos.

### BIZ-12 — Let brand story coexist with obvious customer tasks

**Kind:** EDITORIAL_INFORMATION_ARCHITECTURE · **Confidence:** HIGH_FOR_INFORMATION_ARCHITECTURE

**Principle:** Storytelling fails when it hides menu, location, offer or booking; it can coexist with task-first navigation.

**Observed source evidence**
- **SITE-01 — Tartine Bakery** (https://tartinebakery.com/san-francisco/bakery; render + text/DOM).
- **SITE-02 — Poilâne** (https://www.poilane.com/en/pages/home; render + text/DOM).
- **SITE-16 — Dishoom Kensington** (https://www.dishoom.com/kensington/; render + visit/FAQ/menu text).

**Use when**
- Founder, craft, history, place or point of view explains value.

**Avoid when**
- An urgent task would be delayed by story-first experience.

**Implementation**
- Use task-oriented navigation.
- Connect story to offer/menu/booking early.
- Place operational proof near offer.
- Provide short paths for returning visitors.

**Acceptance tests**
- [ ] First-time visitor identifies offer and main task without reading everything.
- [ ] Returning visitor reaches price/menu/book/location through clear nav.
- [ ] Mobile task paths remain discoverable.

**Not verified / limitations**
- Navigation click-through and conversion not measured.

**Do not copy:** Do not copy source story, wording, photos or art direction.

### BIZ-13 — Treat consent, promotions and chat overlays as first-view QA states

**Kind:** ANTI_PATTERN_AND_QA · **Confidence:** HIGH_FOR_OBSERVED_INTERFERENCE

**Principle:** An overlay can become the actual first screen. Evaluate what visitors see, not the page after assuming a modal disappears.

**Observed source evidence**
- **SITE-03 — Levain Bakery — NoHo** (https://levainbakery.com/pages/noho; render + text/DOM).
- **SITE-05 — Angry Catfish Bicycle Shop + Coffee Bar** (https://www.angrycatfishbicycle.com/; render + text/DOM).
- **SITE-10 — Bloomscape** (https://bloomscape.com/; render + product/shipping text).
- **SITE-11 — Patch Plants** (https://www.patchplants.com/; render + text/DOM).
- **SITE-12 — Grace & Thorn** (https://graceandthorn.com/; render + shipping/FAQ text).
- **SITE-16 — Dishoom Kensington** (https://www.dishoom.com/kensington/; render + visit/FAQ/menu text).

**Use when**
- Consent, signup, sale, sticky banner, modal or floating chat is present.

**Avoid when**
- Do not add interruption UI for decoration.

**Implementation**
- Test initial and consent-safe states.
- Do not obscure H1, price, primary CTA or focus.
- Provide clear close/reject controls.
- Keep floating chat clear of primary controls.

**Acceptance tests**
- [ ] At 390px offer and main action remain understandable.
- [ ] Consent choice is accessible and non-deceptive.
- [ ] Focus/close behavior is correct.
- [ ] Offer remains clear after dismissal.

**Not verified / limitations**
- Keyboard/dismiss/persistence behavior not tested; screenshots show initial states.

**Do not copy:** These are interference examples, not patterns to imitate.

### BIZ-14 — Treat horizontal overflow as measurable defect, not visual hunch

**Kind:** RESPONSIVE_ANTI_PATTERN · **Confidence:** HIGH_FOR_DELLAROCCO / SIGNAL_ONLY_FOR_OASI

**Principle:** Measure document scrollWidth against viewport and identify the offending node before patching; a page-level flag alone does not prove cause.

**Observed source evidence**
- **SITE-15 — Dellarocco's of Brooklyn** (https://www.dellaroccospizza.com/; render; mobile overflow visibly confirmed).
- **SITE-18 — Oasi Eco Boutique Hotel** (https://www.oasihotel.eu/rooms; render + policy text; overflow signal unconfirmed).

**Use when**
- All responsive sites, especially oversized type, fixed controls, absolute positioning, carousels and embeds.

**Avoid when**
- Do not hide body overflow globally; it may conceal clipped content and focus.

**Implementation**
- Measure at 320/360/390/768/1024/1440/1920.
- Inspect H1, controls, nav, media, tables, floating widgets and transforms.
- Fix with responsive type, max-width, min-width:0, wrapping or component-specific rules.

**Acceptance tests**
- [ ] No unexplained page overflow at target widths.
- [ ] Text/control bounds remain visible and focusable.
- [ ] Fix does not clip focus/menu or intended scroll containers.
- [ ] Intentional carousels documented separately.

**Not verified / limitations**
- Dellarocco clipping/page overflow confirmed but exact node not isolated.,Oasi overflow is DOM signal only; screenshot does not confirm visible clipping.

**Do not copy:** Do not apply global overflow:hidden or call Oasi a confirmed visual defect.

## Final rule

The strongest learning is the relationship between evidence and the customer's decision—not the source site's exact colors, typeface, photography, wording or composition. Adapt each principle to the client's actual offer, proof and operating model.