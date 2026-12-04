# ADES — 20 Business Reference Render Review

**Capture date:** 2026-12-04  
**Render run:** Experimental Studio GitHub Actions run [47292128652](https://github.com/kannaryukkei/ades-experimental-studio/actions/runs/47292128652)  
**Method:** Playwright Chromium; one public route per business; 1440×1000 and 390×844; bounded scroll to trigger lazy content, then viewport screenshot at the top.  
**Artifact:** `ades-business-reference-render-2026-12-04` (GitHub Actions artifact ID 15820895641).  
**Scope:** first-viewport visual evidence plus DOM-derived facts. This is not a full-page crawl, an interaction test, accessibility conformance audit, or a booking/checkout test.

## 1. Capture outcome

| Outcome | Count | Interpretation |
|---|---:|---|
| Both desktop and mobile routes usable | 18 sites | The intended page loaded at both viewports and passed the inspector's conservative page-identity check. |
| One viewport usable | 1 site | Campfire Cycling: desktop usable; mobile intercepted by a Cloudflare challenge. |
| Neither viewport usable | 1 site | Estéban Restaurant: Cloudflare block at both viewports. |
| **Usable viewport captures** | **37 / 40** | 20 targets × 2 viewports; 3 pages are blocked/challenge evidence, not usable site renders. |

A `usable` result means the expected page identity was detected; it does not mean the design is good or the site passes QA. The inspector did not dismiss popups, cookie dialogs, newsletter overlays, chat widgets or other first-view layers. These remain part of the captured state and are explicitly noted below.

### Route and capture register

| ID | Business / inspected route | Capture status | Desktop / mobile note |
|---|---|---|---|
| SITE-01 | Tartine Bakery — bakery location | CAPTURED | Both usable; cookie/privacy overlay present on mobile. |
| SITE-02 | Poilâne — English homepage | CAPTURED | Both usable; delivery-status banner and product/price rail visible. |
| SITE-03 | Levain Bakery — NoHo location | CAPTURED | Both usable; free-tote signup modal covers much of desktop first view. |
| SITE-04 | Flour Bakery — official menu | CAPTURED | Both usable; menu/category actions and breakfast items visible. |
| SITE-05 | Angry Catfish — homepage | CAPTURED | Both usable; discount modal/privacy overlay obstruct the first view. |
| SITE-06 | Campfire Cycling — repair pricing | PARTIAL | Desktop usable; mobile is a Cloudflare “Just a moment…” challenge. |
| SITE-07 | Skip’s Mobile Bike Repair — booking page | CAPTURED | Both usable; guided photo/intake sequence visible on mobile. |
| SITE-08 | Spoke Project — homepage | CAPTURED | Both usable; high-contrast type-led hero and three proof metrics. |
| SITE-09 | The Sill — live plant catalogue | CAPTURED | Both usable; lifestyle hero and customer-language product matching. |
| SITE-10 | Bloomscape — homepage | CAPTURED | Both usable; seasonal/newsletter promotion overlays the first view. |
| SITE-11 | Patch Plants — homepage | CAPTURED | Both usable; cookie preference modal covers the central first-view area. |
| SITE-12 | Grace & Thorn — homepage | CAPTURED | Both usable; newsletter/discount overlay obstructs the desktop first view. |
| SITE-13 | Estéban Restaurant — dinner menu | BLOCKED | Cloudflare “Attention Required / blocked” at both viewports; no restaurant design judgment is made. |
| SITE-14 | Roots Steakhouse — Princeton location | CAPTURED | Both usable; dark restaurant/location treatment and practical visit details. |
| SITE-15 | Dellarocco’s — homepage | CAPTURED | Both usable; DOM detects mobile horizontal overflow; screenshot visibly clips hero headline and controls at the right edge. |
| SITE-16 | Dishoom — Kensington location | CAPTURED | Both usable; editorial hero, clear Book action; mobile cookie panel covers lower fold. |
| SITE-17 | Bohemia Experience — homepage | CAPTURED | Both usable; immersive destination image, collage and overlaid booking action. |
| SITE-18 | Oasi Eco Boutique Hotel — rooms page | CAPTURED | Both usable; room-led hero; mobile DOM reports horizontal overflow, but screenshot does not clearly show the cause. |
| SITE-19 | Château Le Tour — bed & breakfast offer | CAPTURED | Both usable; room photo, concise offer, starting price and Book a Room action. |
| SITE-20 | The Smithfield Inn — Stay page | CAPTURED | Both usable; named heritage brand, Book a Stay action and average nightly rate. |

## 2. Site-by-site visual observations

These are observations of the captured screenshot, not inferred conversion results. Overlay states are noted because they can obscure the underlying page.

### Artisan bakery / cafe

#### SITE-01 — Tartine Bakery

- **Desktop:** large bakery/bread photograph forms the hero surface. A white information panel (“The Bakery”) overlays the image and carries location/contact/hours and ordering details. The navigation is compact and secondary to the food image.
- **Mobile:** the image-led composition persists; the cookie/privacy panel occupies much of the lower viewport and obscures page content.
- **Transferable lesson:** place the practical visit facts in a readable, stable panel over or adjacent to real product/process imagery. Keep the source of live menu/order truth distinct from sample content.
- **Caveat:** the captured viewport does not show the full below-fold menu. The consent UI is not a brand pattern.

#### SITE-02 — Poilâne

- **Desktop:** restrained editorial header above a full-width bread photograph and oversized “NOURRIR” wordmark. The product rail (“OUT OF THE OVEN”) follows as a clear merchandise section.
- **Mobile:** the editorial image and wordmark remain recognisable; the product rail and product categories follow in a more vertical sequence. The current delivery-status banner is visible in the source experience.
- **Transferable lesson:** pair a distinctive editorial brand moment with an immediate product/price/availability route. Availability information must remain current and visible.
- **Caveat:** the banner and product availability can change. The captured screenshot does not verify delivery fulfillment or checkout.

#### SITE-03 — Levain Bakery, NoHo

- **Desktop:** the NoHo location page is partly obscured by a “Want a Free Tote?” signup modal. Beneath it, the location identity and store/menu information remain discernible.
- **Mobile:** the location name, image and practical store content are visible in a more compact view; no transaction was attempted.
- **Transferable lesson:** a location page can be a visit planner, with the location identity, menu, hours and nearby context organised around the visit task.
- **Caveat:** the desktop modal is a captured obstruction, not a recommended hero treatment. No order, delivery or pickup flow was tested.

#### SITE-04 — Flour Bakery + Cafe

- **Desktop:** the menu page starts with a product-photo collage and a prominent MENU label. Rounded category/action links (download menu, ingredients, cakes, allergens) create a direct route into useful menu content. The breakfast list begins immediately below.
- **Mobile:** the menu categories become compact pill actions, followed by item names, descriptions and prices in a vertical list.
- **Transferable lesson:** make a long menu navigable by customer task and keep product name, useful description, dietary information and price together.
- **Caveat:** this is the official menu route, not the marketing homepage. The rendered snapshot does not verify ordering or location-specific stock.

### Bike / repair / service

#### SITE-05 — Angry Catfish Bicycle Shop + Coffee Bar

- **Desktop:** the first view is obstructed by a discount/signup modal and privacy notice. The underlying page uses strong store branding and a promotional band.
- **Mobile:** a clear “Need your bike serviced? Schedule your service appointment” panel appears prominently below the retail/navigation header.
- **Transferable lesson:** when a service has capacity constraints, use a specific appointment CTA rather than a generic “Contact Us” label. Explain the service process and approval boundary before requesting details.
- **Caveat:** discount modals and privacy dialogs dominate the desktop capture. The current appointment path and price were not submitted or verified.

#### SITE-06 — Campfire Cycling

- **Desktop:** service-pricing page has a simple header, centred repair-pricing heading, workshop image and a long, text-led price list.
- **Mobile:** Cloudflare challenge page only; the actual service page was not captured on mobile.
- **Transferable lesson:** group labour prices by recognisable bike system; keep parts, minimum charges and surcharges attached to the relevant item.
- **Caveat:** mobile behavior is NOT VERIFIED. No responsive conclusion may be drawn from the desktop capture alone.

#### SITE-07 — Skip’s Mobile Bike Repair

- **Desktop:** two-column service-intake experience: large “TELL SKIP WHAT’S UP” heading, named mechanic/photo, and intake form presented in the same first-view composition.
- **Mobile:** the order becomes a readable sequence: branded booking navigation, direct headline, short response promise, “Photos that help” checklist, call/text alternative and service-tier choice beginning below.
- **Transferable lesson:** a complex service form can teach the customer what evidence to provide. Ask for the whole item, the problem close-up and the model/serial information; offer a “not sure” option so the customer does not need to diagnose the fault.
- **Caveat:** the form was not submitted. Historical prices, same-day response and phone details must be re-verified before any current use. File uploads require a real privacy/storage design.

#### SITE-08 — Spoke Project

- **Desktop:** black, cream and vivid orange visual system; oversized three-line proposition “YOUR BIKE. Serviced YOUR WAY.”; service CTA and pricing CTA; proof strip with service tiers, starting price and onsite percentage.
- **Mobile:** the same hierarchy survives: compact wordmark/nav, “Now taking bookings” status, oversized headline, concise onsite proposition, two clear actions, then three numerical proof points.
- **Transferable lesson:** a service hero can communicate positioning, location/fulfillment model, first action and three concrete proof points without relying on a stock-photo hero. The information is concise and the responsive hierarchy remains intentional.
- **Caveat:** the proof values and current booking status are business claims, not independently validated performance metrics. No booking flow was completed.

### Boutique retail / plant shop

#### SITE-09 — The Sill

- **Desktop:** lifestyle image paired with a clear plant/home promise, followed by category navigation and customer-oriented “find your match” language.
- **Mobile:** the lifestyle image precedes the headline and explanatory copy; a clear shopping action and live-chat affordance follow. The floating chat control overlaps part of the CTA area in the captured viewport.
- **Transferable lesson:** product discovery can be framed around customer conditions (light, pets, care confidence) rather than only the retailer’s internal categories. Keep the main shopping action and assistant control from competing for the same screen area.
- **Caveat:** the three-question Plant Match and its recommendations were not interacted with in this capture.

#### SITE-10 — Bloomscape

- **Desktop:** seasonal image-led promotion; a “Get $20 Off” panel dominates and dims the underlying homepage.
- **Mobile:** the seasonal proposition is visible with a signup/promotion panel covering the central content.
- **Transferable lesson:** seasonal campaigns can be prominent, but the underlying offer, product destination and dismissal path must remain obvious.
- **Caveat:** the overlay state makes the underlying homepage difficult to judge. Product detail, shipping eligibility and checkout were not tested.

#### SITE-11 — Patch Plants

- **Desktop:** the homepage uses an image-led product/lifestyle composition and a broad catalogue proposition, but the cookie-settings dialog covers the central first view.
- **Mobile:** the same cookie-preference panel occupies much of the viewport; underlying imagery and navigation remain partially visible.
- **Transferable lesson:** preference interfaces must be operable and proportionate. The core offer should remain understandable without accepting optional tracking.
- **Caveat:** the underlying visual hierarchy is partly obscured; the screenshot is not a clean hero benchmark.

#### SITE-12 — Grace & Thorn

- **Desktop:** flower/product imagery and a clear retail navigation are visible, but a promotional/newsletter panel overlays the central page.
- **Mobile:** a promotional panel and delivery messaging compete with the first-view space.
- **Transferable lesson:** shipping zones, cutoffs, delivery windows and product restrictions need to be near the delivery decision and consistent between policy and FAQ.
- **Caveat:** the captured overlay prevents a clean evaluation of the underlying hero. The published weekday cutoff discrepancy remains a content-consistency issue from the text audit; no checkout was tested.

### Restaurant

#### SITE-13 — Estéban Restaurant

- **Desktop and mobile:** the route returns a Cloudflare “Attention Required / blocked” page.
- **Transferable lesson:** none from the visual render. Keep the commercial/menu text research as a separate source-derived record only.
- **Caveat:** Estéban is NOT VERIFIED as a rendered visual reference. The challenge page is not the restaurant design and must not be used as a pattern.

#### SITE-14 — Roots Steakhouse, Princeton

- **Desktop:** dark restaurant photography, formal wordmark and a location-led layout. Hours/location and additional visit information are clearly separated into content areas.
- **Mobile:** the photograph and monogram remain prominent, with navigation and reservation action compacted at the top; supporting visit details follow.
- **Transferable lesson:** a location page can combine atmosphere with visit-critical information (where, when, how to reserve, practical details) without forcing the customer to search the general homepage.
- **Caveat:** hours/menu details vary by service period. Reservation availability and restaurant access were not tested.

#### SITE-15 — Dellarocco’s of Brooklyn

- **Desktop:** large pizza photography, prominent serif brand identity and short craft statement, followed by a gallery and separate restaurant actions.
- **Mobile:** the hero headline and some controls visibly extend beyond the right viewport edge; the DOM also reports horizontal overflow. The clipped title and partial controls make this a concrete responsive defect in the captured state.
- **Transferable lesson:** strong photography and an ownable type treatment can establish craft quickly, but mobile headline width and control bounds must be tested at the actual viewport. Do not assume a desktop composition will shrink gracefully.
- **Defect status:** MOBILE OVERFLOW OBSERVED. Retest after correction at 390px and at intermediate widths; identify the overflowing element before patching.
- **Caveat:** no menu/order/reservation action was completed.

#### SITE-16 — Dishoom Kensington

- **Desktop:** editorial restaurant imagery and a strong branded hero; the experience combines a storytelling-led visual direction with distinct task navigation.
- **Mobile:** a large photographic/wordmark hero sits below a compact navigation with a visible Book action. A cookie-preference panel covers much of the lower first view.
- **Transferable lesson:** storytelling and task-first navigation can coexist. A prominent Book action and accessible menu/visit/FAQ routes make the editorial world navigable.
- **Caveat:** the cookie panel is a captured state; booking, queue and venue accessibility were not tested.

### Hotel / retreat

#### SITE-17 — Bohemia Experience

- **Desktop:** immersive landscape photography, layered collage of activity/place imagery, script display phrase and text overlay; booking action is integrated into the hero.
- **Mobile:** the landscape imagery remains full-bleed, while the collage and text are compressed into a single vertical hero composition. A floating chat affordance remains near the bottom edge.
- **Transferable lesson:** for a destination product, show the place and the experience in one visual proposition, but preserve enough contrast and hierarchy for the practical offer and booking action.
- **Caveat:** the captured content does not prove current availability, room inventory or any specific rate. Do not use the public debug/availability endpoint as commercial truth.

#### SITE-18 — Oasi Eco Boutique Hotel

- **Desktop:** room page opens with a large room photograph and centered “Rooms in Levanto, near the Cinque Terre” headline, then a concise room-selection prompt.
- **Mobile:** same visual thesis is retained with a stacked heading over the room photograph and a narrow booking/navigation header. A cookie panel obscures the next section.
- **Measured note:** the inspector reports horizontal overflow at 390px, but the captured screenshot does not clearly show a clipped edge or overflowing control. Treat this as a DOM signal requiring targeted retest, not a confirmed visible defect.
- **Transferable lesson:** hotel room discovery benefits from a destination-led hero followed by a clear invitation to choose a room. Rates, cancellation and property variants should be contextualised near that choice.
- **Caveat:** no date selection, inventory, rate, or booking behavior was tested.

#### SITE-19 — Château Le Tour

- **Desktop:** room photography is the dominant visual, with a compact top navigation and a concise “Stay at the château” offer.
- **Mobile:** a full-height room image retains the headline, supporting copy, price for two and “Book a Room” action over the image. Room imagery follows in a vertical sequence.
- **Transferable lesson:** for a small accommodation offer, place destination, room proposition, inclusion and starting price together—but only when the price truly applies to an identifiable room/occupancy.
- **Caveat:** the “from €110 for two” statement comes from published site content; it is not live inventory verification. No booking was made.

#### SITE-20 — The Smithfield Inn

- **Desktop:** heritage wordmark and accommodation imagery anchor the page; rate/room categories and booking actions are discoverable below the hero.
- **Mobile:** the brand and “Book a Stay” action are prominent, followed by “$165 average per night” and accommodation/experience category cards.
- **Transferable lesson:** separate room classes and experiences before comparing prices; clearly label average price, standard rate, weekday/weekend and promotion context.
- **Caveat:** “average” is not an eligible guaranteed starting rate. No booking inventory, date-specific rate or checkout was tested.

## 3. Cross-site visual lessons now supported by viewport captures

The following are hypotheses for ADES to use in direction/QA. They are not conversion claims and are not universal requirements.

1. **Show the actual work or product when it is the main trust signal.** Tartine, Flour, Levain, Campfire, Dellarocco and the plant shops use product/work imagery; Skip’s named mechanic and Spoke’s clear service proposition are alternatives when photography is not the primary differentiator.
2. **A service intake can be the hero when the next step requires customer evidence.** Skip’s mobile layout combines a plain-language promise, a photo checklist, a named reply channel and the start of the service choice. This is a stronger pattern candidate than a generic “Contact Us” band.
3. **Use compact proof after the proposition, not arbitrary stats.** Spoke’s three proof points follow the main onsite-service explanation and two action choices. Each number is directly tied to the offer; this is a candidate to mine further.
4. **Product matching works when it reduces specialist knowledge.** The Sill frames plants around the home/customer fit and makes matching a named action; its quiz behavior still needs interaction inspection.
5. **Menus are product interfaces.** Flour places categories and menu utilities before the item list; individual items carry descriptions, dietary detail and prices. The visual hierarchy should keep category controls useful without hiding the list.
6. **Destination pages can sell a feeling and a visit task in the same hero.** Roots, Bohemia, Oasi, Château and Smithfield show different ways to pair place imagery with hours, room selection, inclusions or booking.
7. **The primary CTA must survive overlays.** Levain, Angry Catfish, Bloomscape, Patch, Grace & Thorn, Dishoom and Oasi all captured marketing/privacy/cookie layers. ADES should test first-view readability and task access with and without such layers.
8. **Mobile is not a smaller desktop screenshot.** Spoke, Skip, Sill and Château preserve a deliberate sequence; Dellarocco shows a real failure when the desktop heading/control composition overflows the mobile viewport.
9. **Long pages need task-specific route labels.** Menu, Visit, Book, Services & Prices, Stay and Room options are more actionable than a generic navigation label when those are the core visitor tasks.
10. **First-view capture is state-dependent.** Newsletter modals, cookie dialogs, promotional bars, chat widgets and delayed overlays can materially alter what appears. Record the state instead of silently dismissing it or pretending the screenshot is the baseline design.

## 4. Pattern candidates — not yet promoted into the measured pattern library

The following deserve deeper source/interaction inspection before promotion. The screenshot and DOM evidence is useful, but promotion still requires a clear purpose, exact source element, measurements, interaction behavior and a canonical pattern record.

| Candidate | Source | Why it merits follow-up | Required verification before promotion |
|---|---|---|---|
| Guided visual-evidence service intake | Skip’s Mobile Bike Repair | Customer learns which photos to supply; the booking task and named service operator are in the same flow. | Inspect actual form fields/validation, file limits/privacy, submission and confirmation. |
| Type-led onsite service hero + proof strip | Spoke Project | Strong mobile hierarchy, clear offer, two actions and directly relevant metrics. | Inspect pricing/handoff route, proof definitions, keyboard states, actual booking submission and performance. |
| Environmental product matcher entry | The Sill | Customer-language promise and direct match action reduce knowledge burden. | Inspect the three-question flow, recommendation logic, product/stock destination and keyboard/touch states. |
| Editorial bakery image + information panel | Tartine Bakery | Product/process imagery shares the first view with the practical visit block. | Inspect panel responsiveness, order/menu destinations, image rights and contrast. |
| Product-led price rail | Poilâne | Named product and price/availability rail follows distinctive brand storytelling. | Inspect sold-out behavior, alternatives, current availability and complete product detail. |
| Category-first menu interface | Flour Bakery | Category utilities and item cards create a decision-ready menu. | Inspect anchor behavior, allergen details, selected location and live order path. |
| Heritage accommodation offer hero | Château Le Tour / Smithfield Inn | Place, inclusions, room context and starting/average price are made discoverable early. | Reconcile actual eligible rates/room classes, booking route, mobile overflow and image rights. |
| Serviceable destination hero | Bohemia Experience | Landscape, experience collage and booking action communicate destination positioning. | Inspect source DOM/assets, text contrast, responsive crop, chat/booking interactions and actual availability. |

## 5. Visual defects and follow-up queue

| ID | Finding | Status | Next check |
|---|---|---|---|
| RENDER-01 | Dellarocco’s mobile headline/controls visibly clip beyond the right viewport boundary; DOM reports horizontal overflow. | OBSERVED / MOBILE | Inspect overflowing element and computed width/margins at 390px, then retest 360/390/768px. |
| RENDER-02 | Oasi mobile DOM reports horizontal overflow, but the captured screenshot does not reveal an obvious clipped element. | SIGNAL ONLY / NOT CONFIRMED VISUALLY | Identify actual overflowing node with element-level DOM inspection; do not file a visible UX defect until confirmed. |
| RENDER-03 | Several sites' first view is materially obscured by newsletter or cookie overlays. | OBSERVED CAPTURE STATE | Capture a second, consent-safe state only where “Reject non-essential/necessary only” is explicit; compare before and after. Do not accept all or infer a default design from the overlay. |
| RENDER-04 | Campfire Cycling desktop succeeds but mobile shows Cloudflare challenge. | PARTIAL / MOBILE NOT VERIFIED | Retry later or use an authorised browser environment; do not bypass challenge. |
| RENDER-05 | Estéban is blocked by Cloudflare at both viewports. | NOT VERIFIED | Use only accessible official source text until a normal browser session can inspect it. |

## 6. What this capture does not prove

- No full-site/page inventory was crawled. The manifest intentionally captures one representative route per business.
- No booking, order, checkout, payment, account, newsletter submission, contact form, chat or review submission was executed.
- No accessibility conformance or keyboard-only inspection was performed.
- No asset, image, font or logo licence is granted by rendering the site.
- A usable screenshot is evidence of one route/state at a particular date and viewport only.
- DOM-derived counts and computed styles are rule-based observations; they do not replace visual judgment.
- A blocked/challenge page is not a visual reference and has not been silently substituted.

## 7. Evidence locations

The GitHub Actions artifact contains:
- `summary.json` — all per-site capture outcomes and the 37 usable viewport records;
- `manifest.json` — exact 20-route input manifest;
- `batch-01/` through `batch-04/` — each site's `desktop.png`, `mobile.png` and `references.json`;
- `README.md` — capture summary and limitations.

A contact-sheet review is also retained with this audit for quick comparison, but individual screenshots remain the evidence source for every judgment.
