# ADES Business-Site Reference Deep Audit

**Audit date:** 2026-12-04  
**Original source:** `docs/reference-library.md` (20 business sites opened as text in the 2026-12-01 pass).  
**Current inspection:** official-domain page text, official menus/policy/product pages and indexed source pages rechecked on 2026-12-04 where accessible.  
**Evidence boundary:** **TEXT / DOM-EXTRACTED ONLY.** No controlled Chromium screenshots, full responsive render, keyboard/assistive-technology run, checkout, booking or form submission is claimed in this audit. Search/index pages can surface page content that is not necessarily visible in the same way in the rendered viewport. The 20 records therefore become a **core commercial/content reference set**, not a measured visual-pattern library.

**Render-capture follow-up:** `business-site-render-manifest-2026-12-04.json` and `scripts/capture-business-reference-set.mjs` now provide a reproducible 20-route desktop/mobile capture pass. The Studio PR workflow is running the first capture. Its screenshots have now been inspected at the first-viewport level and the per-site outcomes are recorded separately in [`business-site-render-review-2026-12-04.md`](business-site-render-review-2026-12-04.md): 37/40 viewport pages were usable; Campfire mobile and Estéban desktop/mobile were blocked. The original commercial findings below remain a distinct text/DOM evidence stream; the render review adds visual observations and candidate patterns but does not silently rewrite business facts or claim transaction/accessibility QA.

## How to read this audit

- **OBSERVED** means the current official text/page result exposes the stated content or control.
- **INFERRED** means a design/commercial interpretation derived from observed page structure; it is not a measured cause or conversion uplift.
- **NOT VERIFIED** means a visual, responsive, transactional, inventory, testimonial or third-party fact was not independently tested.
- **CHANGE FROM 2026-12-01** corrects old claims where current page content differs. The historical note remains in Git history; it is not silently rewritten.

---

# Artisan bakery / cafe

## 01 — Tartine Bakery, San Francisco

**Current official page:** https://tartinebakery.com/san-francisco/bakery  
**Observed content:** the bakery page currently links to a Bakery Menu, states that attached PDF menus are samples and directs visitors to online ordering for daily offerings. It states the seven-day lead time for special-order cakes, online orders, catering and gift cards, plus address, phone and daily opening hours.

**Commercial and UX intelligence**
- Brand promise is anchored by a clear founding fact (“Since 2002”) and a sensory, neighbour-centred sentence. This pairs identity with a lived customer experience rather than relying on generic superlatives.
- The site distinguishes **sample content** from the live transactional source. A stale PDF is explicitly labelled as a sample, and the customer is told where daily availability is authoritative.
- The offer is not just “visit”: special-order cakes, pre-order cakes/tarts, catering and gift cards each have a distinct action.
- A specific lead-time constraint (seven days) reduces expectation failure and supports operational capacity.

**Risks / limitations**
- The bakery page itself still does not carry the full daily price list; users must move to the menu/order destination.
- The page text includes repeated contact/order blocks. This is a duplication candidate, but without a rendered comparison it may partly reflect responsive or CMS duplicates; do not call it a visible design defect yet.
- The live ordering journey was not completed.

**Change from 2026-12-01:** the sample-menu disclosure and menu/order route are confirmed again. The claim that the page has no route to a menu should not be made; a Bakery Menu link is present. The limitation is price/availability visibility on this landing page, not lack of a menu route.

**Reusable lesson:** label stale/sample information honestly and link to the current source of truth; give every distinct offer a specific CTA and disclose lead times before the visitor commits.

**Evidence:** official bakery page and current menu/order links; text-only. Transaction and visual QA NOT VERIFIED.

## 02 — Poilâne, Paris

**Current official page:** https://www.poilane.com/en/pages/home  
**Additional official source:** https://www.poilane.com/en/pages/nos-boutiques

**Observed content:** the English homepage shows a “Savoir-faire” story, the family business founded in 1932, current product cards with named products and prices, and explicit Sold Out states. The current site states that international deliveries (including US/Europe/Japan) are temporarily unavailable. Its shop locator lists five physical shops across Paris and London.

**Commercial and UX intelligence**
- Price and product identity are adjacent in the “Out of the Oven” merchandising rail. This makes a homepage product list more decision-useful than a vague hero promise.
- Sold-out items retain their names and prices, so the visitor can still understand the range. However, there is no clear notify-me/restock/alternative action in the currently surfaced cards.
- Craft credibility is made tangible through named process, founder history and a named third-generation leader.
- The store locator provides neighbourhood-specific destination information rather than treating the brand as one abstract ecommerce entity.

**Risks / limitations**
- The international-delivery banner is an operational constraint with direct conversion impact. ADES must not repeat a historic “ships to 20+ countries” statement without checking the current shipping page.
- Product cards show some image alt labels such as “test3” and repeated generic file labels in extracted text; fix image naming/alt content if confirmed in rendered DOM.
- No checkout, store visit flow or restock interaction was completed.

**Change from 2026-12-01:** the temporary international-delivery suspension is a material current fact and overrides the earlier general description of international shipping. The product rail remains a useful price/availability pattern, but the dead-end Sold Out treatment remains a candidate weakness.

**Reusable lesson:** show named product + current price + stock state together; when stock is unavailable, provide an alternative, notify-me or explanation; expose location options clearly.

**Evidence:** official homepage and shop locator; text-only; delivery/checkout fulfillment not independently tested.

## 03 — Levain Bakery, NoHo, New York

**Current official page:** https://levainbakery.com/pages/noho

**Observed content:** the NoHo page lists the store's address, phone, opening hours (daily 7am–midnight in the current result), a category-based menu (cookies, loaf cakes, savoury, breads, pastries/brioche and beverages), links to delivery/pickup, and a “While You're Here” neighbourhood section with nearby destinations.

**Commercial and UX intelligence**
- It functions as a **visit planner**, not simply a product billboard: a first-time visitor can answer where, when, what is sold and what else is nearby.
- Menu taxonomy mirrors how a customer scans a bakery rather than the retailer's internal inventory structure.
- Neighbourhood context sells the outing and increases usefulness for visitors unfamiliar with the area.
- Local and delivery actions are distinguished instead of making all customers follow one generic “Order” flow.

**Risks / limitations**
- Prices are not visible in the store/location page content surfaced here; the customer must move to the ordering destination.
- Some menu items have names without descriptions, so a first-time visitor may not know differences between variants.
- Delivery/pickup checkout was not completed.

**Change from 2026-12-01:** the self-contained visit-planner assessment is still supported. Keep the limitation precise: location-page prices and item explanations are incomplete; do not imply the business has no priced menu anywhere.

**Reusable lesson:** local business pages should resolve the visit task (location, hours, offer, menu/service, directions, local context) and clearly separate in-person and remote order journeys.

**Evidence:** official NoHo location page; text-only, order flow NOT VERIFIED.

## 04 — Flour Bakery + Cafe, Boston/Cambridge

**Current official sources:** https://www.flourbakery.com/ and https://www.flourbakery.com/menu

**Observed content:** the homepage acts primarily as a brand, promotions, location and catering/cakes gateway. The menu page exposes item names, short sensory descriptions, dietary/allergen tags and item prices (for example, the current menu surfaces a sticky sticky bun at $5.50 and sour-cream coffee cake at $4.75).

**Commercial and UX intelligence**
- Product descriptions help sell the item, not merely label it. Sensory detail is short and adjacent to price.
- Dietary markers sit next to the food they describe, lowering the effort to scan suitability.
- Separate menu, location and catering surfaces let the customer follow a clear task path.
- The menu is a stronger buying reference than the homepage; this is a reasonable separation if the homepage provides a prominent menu route.

**Risks / limitations**
- A menu price may change by location, season or order provider; the surfaced page should be checked against the selected store and actual order destination.
- The marketing homepage itself is not a substitute for the priced menu.
- The ordering and scheduled-order behavior was not executed.

**Correction to the 2026-12-01 note:** the old “menu has prices only on an order subdomain” claim is outdated/too broad. The current official menu page itself exposes descriptions, dietary tags and prices. Keep the homepage/menu distinction, not a blanket assertion that the business hides all prices.

**Reusable lesson:** product cards and menus should combine name, useful description, key dietary/spec attributes and current price in one scannable unit; route users to a location-aware order flow when availability differs by shop.

**Evidence:** official homepage and menu page; text-only, no checkout verification.

---

# Bike / repair / service

## 05 — Angry Catfish Bicycle Shop + Coffee Bar, Minneapolis

**Current official source:** https://www.angrycatfishbicycle.com/

**Observed content:** the current site exposes bike categories, service/repair, a “Schedule Your Service Appointment” route and a distinct coffee-bar identity (Northern Coffeeworks). The older service page described estimates within 24 hours, approval before work starts, seasonal turnaround and included safety-check tasks.

**Commercial and UX intelligence**
- The service process is a promise in stages: schedule → inspect/estimate → customer approval → repair. That reduces uncertainty for a high-trust service purchase.
- Specific inclusions (safety check, wipe-down, chain lubrication and tire pressure) are more credible than “expert service”.
- A bike shop plus coffee-bar combination is differentiating, but the coffee offer needs its own explanation, location/hours and reason to visit; a brand name alone is not enough.
- Clear appointment language is better than a vague “Contact Us” for a service with capacity constraints.

**Risks / limitations**
- The older $150/hour shop rate and $80 minimum are historical observations; recheck current service pricing before using as a current benchmark.
- The actual appointment flow and available dates were not submitted or tested.
- It is not clear from extracted page text how coffee-bar hours align with bike-shop hours.

**Change from 2026-12-01:** an explicit schedule-service CTA is now surfaced. This improves the earlier observation that the booking path was not visible in text; the actual flow remains NOT VERIFIED.

**Reusable lesson:** explain a service journey, estimate turnaround, approval boundary, inclusions and exclusions before the form; expose a specific scheduling action and keep ancillary offers discoverable.

**Evidence:** current official homepage/service CTA plus historical service-page notes; booking/pricing verification incomplete.

## 06 — Campfire Cycling, Tucson

**Current official page:** https://www.campfirecycling.com/bicycle-repair-center

**Observed content:** the current service page shows an hourly rate, a separate e-bike surcharge, and a broad itemized labour list grouped by bike system. Several line items remain free or low-cost, and the copy includes misspellings such as “derialleur” and “Derialleurs”.

**Commercial and UX intelligence**
- Granular line-item prices let customers understand likely labour before they call.
- Grouping by drivetrain, brakes, wheels, suspension and accessories follows the physical structure of the bike and makes a long menu navigable.
- “Free” checks/installation can signal confidence when clearly described.
- Parts are distinct from labour; that distinction must be visible wherever the price is “+ parts”.

**Risks / limitations**
- Long price lists become hard to scan without anchors, filters, collapsible groups or a short “most common jobs” summary.
- Repeated spelling errors undermine a promise of mechanical precision.
- The page's contact/availability path is less decisive than its price content; no live appointment completion was checked.
- Do not assume an itemized price is the total customer price if parts, diagnosis or minimum labour fees apply.

**Change from 2026-12-01:** the price list is still visible in the current official source, and the proofreading issue remains supported. The list should not be described as “no prices” today.

**Reusable lesson:** keep labour, parts, minimum fees and surcharges legible; group granular price menus by customer-recognisable system; proofread technical terms before publication.

**Evidence:** official service/price page; no booking completion.

## 07 — Skip's Mobile Bike Repair, St. George, Utah

**Archived official URL:** https://www.skipsbikecompany.com/book/

**What the 2026-12-01 source record captured:** a mobile-service booking form asking for useful bike photos (whole bike/drive side, close-up of issue, model sticker), up to eight image uploads, a “not sure—please take a look” option, two named tune tiers, service-area towns and a response expectation from the named mechanic.

**Commercial and UX intelligence**
- A form can educate the customer about the evidence the operator needs, improving lead quality and reducing clarification messages.
- A “not sure” path prevents users from abandoning because they cannot diagnose their own problem.
- Naming the actual person who will reply makes a mobile service feel accountable.
- Confirmation should state the next action, expected response time and contact channel.

**Current verification status:** the legacy URL could not be reliably re-opened in this audit. Treat the listed prices, response promise and service-area facts as historic source observations, not current facts.

**Risks / limitations**
- Image upload requires clear consent, file-type/size limits, safe storage and a privacy statement; an upload UI without backend behavior is misleading.
- “Usually same day” must be operationally supported and kept current.
- No current form submission was made.

**Reusable lesson:** use guided intake for complex services; ask customers for evidence they can reasonably provide; always distinguish an estimate request from a confirmed booking.

**Evidence:** prior text inspection only; current state, submission and response NOT VERIFIED.

## 08 — Spoke Project, Singapore

**Archived official URL:** https://spokeproject.org/

**What the 2026-12-01 source record captured:** onsite bike servicing with three fixed packages, itemized labour, a stated turnaround, a parts-quoted-first rule and booking handed to a Google Form.

**Commercial and UX intelligence**
- Package tiers work best when every tier has an explicit inclusion checklist and the difference between them is obvious.
- An “onsite” promise should say the service area, travel charge, appointment window and whether the customer must supply parts.
- Parts quoted first is a strong trust promise for uncertain repairs.
- A third-party form can work as a low-cost operational bridge if the handoff is clearly labelled and the form retains context.

**Current verification status:** current site/booking endpoint could not be reliably re-opened in this audit. Prices, timing, booking destination and service coverage remain historic observations, not current facts.

**Risks / limitations**
- A Google Form handoff can break brand continuity and reduce confidence; measure abandonment before calling it a conversion failure.
- “Most work under 90 minutes” must distinguish workshop labour time from onsite arrival/total visit.
- The price table must disclose the exceptions rather than use “Contact Us” as an unexplained price.

**Reusable lesson:** present service packages as included work, not adjectives; make parts, travel, timing and handoff terms explicit.

**Evidence:** archived page-text extraction; current source and booking NOT VERIFIED.

---

# Boutique retail / plant shop

## 09 — The Sill, United States

**Current official sources:** https://www.thesill.com/ and https://www.thesill.com/collections/live-plants

**Observed content:** the current catalogue shows plant names and prices; categories include easy-care, pet-friendly and low-light plants. A “Plant Match” flow asks three questions about home light, pets and care confidence. Shipping speed and a 30-day customer happiness guarantee are visible, with a dedicated guarantee page.

**Commercial and UX intelligence**
- The quiz translates expert product attributes into customer context (light, pets, care confidence); it reduces category knowledge required of a first-time buyer.
- Product cards can explain the choice (“best for dim spaces”) while preserving the product name and starting price.
- Trust is strengthened by making the guarantee process concrete: report within 30 days and supply photos of the damage.
- Filters and collections repeat the same buyer-oriented taxonomy, creating more than one route into the catalogue.

**Risks / limitations**
- Guarantee conditions and weather-related shipping holds matter; do not compress “30-day guarantee” into an unconditional promise.
- Live stock and product prices change. No checkout or guarantee claim was submitted.
- A quiz recommendation is not a horticultural diagnosis; plant toxicity and care guidance should be fact-checked.

**Correction to the 2026-12-01 note:** the claim that the homepage/collection provides no named products or prices is no longer accurate. The current catalogue exposes both, and the three-question Plant Match is directly verifiable.

**Reusable lesson:** help novices choose by their environment and constraints, not by internal taxonomy; show named products, current starting prices and a plain-language reason to choose them.

**Evidence:** current live-plant collection, plant-match and guarantee pages; text-only, no quiz/checkout run.

## 10 — Bloomscape, United States

**Current official source:** https://bloomscape.com/

**Observed content:** product pages expose a concise care snapshot (light, water, difficulty, pet suitability and air claim), size/pot options, product price, customer reviews, delivery threshold and 30-day replacement guarantee. A current product result also shows a shipping exclusion for Indonesia.

**Commercial and UX intelligence**
- The care snapshot reduces the risk of buying the wrong plant by making its ongoing requirements part of product selection.
- Product-size and pot choices are distinct decisions and should show the effect on price.
- Named, dated reviews—including negative experiences—can help a buyer calibrate expectations when presented honestly.
- The guarantee is tied to a concrete window and replacement action.

**Risks / limitations**
- Pet safety, air-quality benefits and care claims require reliable product data; do not present simplified tags as medical or scientific guarantees.
- Shipping eligibility is product/destination-specific; a country exclusion can be a purchase blocker and must appear before checkout.
- Do not imply stock plant photography shows the exact delivered specimen.
- No current checkout was completed.

**Correction to the 2026-12-01 note:** product-page care snapshots and the guarantee are confirmed. The old observation that the homepage contains no useful product details should be treated as homepage-specific and not generalized to the current shop.

**Reusable lesson:** turn specialist product metadata into an at-a-glance decision aid; show variants, price, delivery eligibility and warranty at the same decision point.

**Evidence:** current official product and shipping/guarantee snippets; product/checkout execution NOT VERIFIED.

## 11 — Patch Plants, United Kingdom

**Current official sources:** https://www.patchplants.com/ and https://www.patchplants.com/pages/about/

**Observed content:** product naming uses human names alongside botanical names (for example, Susie/Snake Plant and Fidel/Fiddle-leaf Fig); the site surfaces indoor/outdoor, care and shade categories. The current homepage has both “over 100 top-rated growers” and “over 40 specialist growers” wording in different quality statements. It states free standard delivery over £50 and a 30-day Patch Promise; a named RHS-trained plant doctor offers tailored video consultations.

**Commercial and UX intelligence**
- Personifying products can make an unfamiliar catalogue approachable, especially when paired with the actual plant name.
- A “care forgiveness” collection turns a feared failure (“I kill plants”) into a self-selecting segment without shaming the customer.
- Named expert support and bookable consultations create a tangible post-purchase service rather than a generic “customer support” promise.
- Delivery thresholds and a defined guarantee should sit near products and cart actions.

**Risks / limitations**
- The “over 100” and “over 40” grower figures may describe different partner subsets, but the site does not explain the distinction in the surfaced copy. It remains an ambiguity requiring clarification, not proof of fraud.
- The 30-day promise is dependent on reporting conditions and terms; do not paraphrase as an unconditional refund.
- Prices and live availability should be checked in the shop, not inferred from the homepage.

**Correction to 2026-12-01 note:** the grower-count mismatch remains visible in current indexed/home content, but should be worded as unexplained differing counts, not definitively as the same denominator.

**Reusable lesson:** product naming can combine warmth and precise taxonomy; expert access and guarantee details are differentiators when their actual conditions are stated.

**Evidence:** current official homepage/about page; text-only, no consultation or claim process tested.

## 12 — Grace & Thorn, London

**Current official sources:** https://graceandthorn.com/ and https://graceandthorn.com/pages/shipping

**Observed content:** the shop sells named bouquet/plant collections; the shipping page separates same-day London, nationwide next-day and studio click-and-collect. It gives postcode coverage, delivery days, cutoff times, delivery windows, safe-place rules and item restrictions for bulky/delicate products. The current shipping page states 1pm weekday same-day and 10am Saturday cutoffs; the FAQ page uses a different “before midday” weekday phrase.

**Commercial and UX intelligence**
- Delivery geography is a product attribute: customers need to know the service area, cutoff, day, time window, fee logic and exclusions before paying.
- Product names and composition details help customers understand what they are buying, particularly for gifts.
- Click-and-collect is a distinct fulfilment option, not just another contact route.
- A safe-place/re-attempt policy prepares the recipient for a real operational edge case.

**Risks / limitations**
- The cutoff wording differs between the main Shipping page and FAQ (1pm vs before midday on weekdays). This should be reconciled or scoped by product/order type before it is repeated in a client build.
- The delivery fee is calculated at checkout based on distance, so a fixed homepage fee can become inaccurate.
- A broad “same-day” claim must be constrained to the qualifying postcodes and weekdays.

**Correction to 2026-12-01 note:** a named product's price is available in current product listings, and the shipping rules are more detailed than the earlier text extraction captured. The exact old “£60 attached to variant ID only” observation should not be treated as a current sitewide pricing pattern.

**Reusable lesson:** delivery promise = destination + eligible postcode + order cutoff + delivery day/window + fee + exception rules; keep each of those in sync across policy, FAQ and checkout.

**Evidence:** current official shipping and FAQ pages; checkout/delivery execution NOT VERIFIED.

---

# Restaurant

## 13 — Estéban Restaurant, Monterey

**Current official sources:** https://www.estebanrestaurant.com/menus/dinner-menu and https://www.estebanrestaurant.com/

**Observed content:** the menu groups food by eating occasion and describes tapas as shareable small plates. The Paella Del Mar is priced at $62, marked shareable for up to two guests and carries a 25-minute preparation expectation. The current site exposes a table-reservation route and location details.

**Commercial and UX intelligence**
- Menu descriptions should set expectations about portion, shareability and preparation time, not merely list ingredients.
- “Allow 25 minutes” converts an operational delay into a transparent expectation and can prevent complaints.
- Grouping food by dining behavior (“shareable”) helps customers plan an order.
- Suppliers and preparation methods can reinforce provenance when specific and verifiable.

**Risks / limitations**
- A reservation widget being present does not prove inventory, confirmation or cancellation behavior; no booking was completed.
- Menu and homepage information are separate surfaces; ensure prices and dietary details are current on the actual menu page.
- The 2026-12-01 note identified duplicated menu/contact content in extracted text. Without render evidence, duplicates may be hidden responsive copies; confirm visually before classifying as visible repetition.

**Reusable lesson:** menus should help a group decide what to order, how much to share and how long it takes; operational prep time belongs next to the affected dish.

**Evidence:** official dinner menu and site page text; reservation flow NOT VERIFIED.

## 14 — Roots Steakhouse, Princeton

**Current official sources:** https://rootssteakhouse.com/locations-hours/princeton/ and its current lunch/dinner menu sections.

**Observed content:** the Princeton page separates lunch, dinner and bar/lounge operating hours, with address, phone, directions and dress/family notes. Menu content is split into labelled service periods. The same oyster item appears at different prices in the explicitly labelled lunch and dinner sections.

**Commercial and UX intelligence**
- Service period is meaningful price context. A dish price should be interpreted with meal period/menu, portion and applicable terms.
- Lower-priced lunch entry points can help a customer understand that a premium restaurant has accessible daytime options.
- Practical arrival details (dress, highchairs, hours and directions) are part of the visit decision and belong near booking/location content.
- A long menu needs category/period hierarchy so customers do not confuse lunch and dinner offers.

**Correction to 2026-12-01 note:** the $19.95 dinner and $18.95 lunch oyster prices are not automatically a contradiction; they appear in different, clearly labelled menu contexts. Do not promote a false “same page conflict” pattern. The correct rule is that context must remain attached to each price.

**Risks / limitations**
- The location page says reservations are encouraged by contacting the restaurant; a full confirmed reservation path was not tested.
- Menu length and repeated sections need rendered review before calling it a visual defect.
- Price changes should be date-stamped and sourced.

**Reusable lesson:** prices need their variant/context label (meal period, size, tier, channel or date); QA must compare like with like before flagging contradictory pricing.

**Evidence:** current official location page and labelled menu sections; booking not completed.

## 15 — Dellarocco's of Brooklyn

**Current official page:** https://www.dellaroccospizza.com/

**Observed content:** the current homepage includes a menu CTA, reservations/events, delivery, e-gift cards, a craft introduction naming Chef Arnulfo and the Valoriani oven, location/phone/hours and order-online links.

**Commercial and UX intelligence**
- Craft claims become credible when tied to named people, a process and a specific piece of equipment (long-fermented dough, hand-stretched, wood-fired).
- Separate menu, reservation/event, delivery and gift-card actions serve distinct customer intents.
- A local identity is reinforced by address, neighbourhood and “since 2012” context rather than abstract Italian adjectives.

**Risks / limitations**
- The text extraction repeats the title/tagline multiple times. This may be duplicate desktop/mobile markup, not necessarily three visible repetitions. Render inspection is required before calling it a visible anti-pattern.
- Menu and order destinations were linked but no order was completed.
- Verify price and menu detail on the actual menu page rather than claiming it is unavailable because it is not all repeated on the homepage.

**Correction to 2026-12-01 note:** the current page has a clear “See Menu” and separate Reservations & Events / Delivery links. The old “no menu route” statement is outdated. The more precise observation is that the homepage hands off to dedicated menu/order surfaces.

**Reusable lesson:** separate high-intent routes (menu, reserve, delivery, event, gift card) while keeping the business's most credible craft proof close to the top.

**Evidence:** current official homepage; linked transaction routes NOT VERIFIED.

## 16 — Dishoom Kensington, London

**Current official sources:** https://www.dishoom.com/kensington/ and https://www.dishoom.com/menu/kensington-all-day/

**Observed content:** the page combines an editorial Bombay-inspired narrative with clear navigation to Menu, Visit, FAQs and Book. It exposes address, hours, transport, dietary/accessibility information, booking rules, walk-in policy and queue expectations. The current FAQ says queues can range from 30 minutes to one hour at busy times and complimentary chai is offered while waiting. Its menu has individual dish prices and a clearly described optional 12.5% service charge.

**Commercial and UX intelligence**
- Editorial storytelling can create a strong world if task routes remain easy to reach. The presence of a long story is not automatically a failure when Menu/Visit/FAQs/Book are explicit and discoverable.
- Queue guidance converts uncertainty into a planned wait; complimentary chai is a service recovery detail, not just copy.
- Booking rules should specify time cutoff and party size rather than say “reservations available”.
- Optional service charge policy is trust content and should say who receives it and how a customer can remove it.
- Accessibility/dietary answers should be in the visit FAQ, not hidden in vague prose.

**Correction to 2026-12-01 note:** the “fiction before offer” critique is too absolute. The story does lead the page, but task navigation and visit content are available in clear routes. The proper QA question is whether the primary user task is still quickly discoverable.

**Risks / limitations**
- Queue length and booking availability vary with date/time; no current wait or booking inventory was tested.
- The menu is a separate route; menu prices must be checked there, not assumed on the homepage.
- Accessibility copy is not the same as an independent access audit of the venue.

**Reusable lesson:** brand storytelling and conversion are not binary; narrative can coexist with task-first navigation, explicit booking rules and practical arrival information.

**Evidence:** official location/FAQ/menu text; booking and accessibility behavior NOT_VERIFIED.

---

# Hotel / retreat

## 17 — Bohemia Experience, Santa Teresa, Costa Rica

**Current official page:** https://bohemiacr.com/

**Observed content:** the current source describes six named accommodation options (three ocean-view bungalows and three jungle glamping suites), yoga, breakfast, chef, massages, experiences and retreat/group opportunities. A public search also surfaced an availability-debug page containing test/date-based rates and technical availability details.

**Commercial and UX intelligence**
- Naming rooms individually makes six accommodation choices feel distinct and memorable; each name needs a clear differentiator (view, layout, amenity, occupancy or setting).
- The offer includes accommodation plus experiences/services. A useful site should make it clear what is included in a base stay and what is paid separately.
- Group/retreat capacity is a distinct purchase journey from an individual room booking.

**Risks / limitations**
- The surfaced debug/availability endpoint is not reliable proof of live public inventory. It exposed date/sample pricing and internal-style diagnostic information; an owner should confirm whether such diagnostics are intended to be public and remove or protect them if not.
- Do not reuse test dates, debug output, promotion identifiers or price values from that endpoint as live facts.
- Current public booking/availability was not independently tested; press/review authenticity is not independently verified.

**Reusable lesson:** turn a multi-offer retreat into clear room choices and experience packages; separate included vs add-on; treat public diagnostic endpoints and test availability as a security/operational QA issue.

**Evidence:** official homepage and indexed debug output; no reservation was made. Diagnostic exposure is a finding to verify with the owner, not a confirmed vulnerability severity rating.

## 18 — Oasi Eco Boutique Hotel, Levanto, Italy

**Current official sources:** https://www.oasihotel.eu/rooms and https://www.oasihotel.eu/

**Observed content:** the current rooms page describes 14 rooms, named by letters rather than numbers, with a persona/fit “Ideal for” list per category. It distinguishes the hotel rooms from a separate 45 m² flat in Vernazza. The page also includes local transport/visit advice, custom mattresses, check-in/out, pet/parking details, year-round operation and seasonal staffing changes. It now explains standard vs prepaid rates and a five-day free cancellation deadline for standard rates, with payment on arrival; discounted prepaid rates have different conditions and voucher treatment.

**Commercial and UX intelligence**
- “Ideal for” bullets let customers self-select based on trip style, rather than asking them to compare dimensions only.
- Giving rooms human letter-names is a brand detail, but every room category still needs explicit location/floor/outdoor-space/bed distinctions.
- Operational honesty about low-season staffing gives the visitor a realistic expectation rather than pretending a 365-day operation has identical service levels every day.
- Local destination expertise adds value beyond the room: routes, train/boat/walk information and restaurant tips.
- Direct-booking benefits are explained as service advantages (direct communication/advice/parking terms), not merely a discount claim.

**Correction to 2026-12-01 note:** the current page provides much clearer policy explanation than the older extraction captured. The former claim of a 15-paragraph wall of insurance fine print is no longer an accurate description of the current rooms page. Rates still depend on selected booking/rate channel; no specific live rate or booking availability was established here.

**Risks / limitations**
- The page provides no complete live nightly rate table in the surfaced text; customer should use the booking route/ask for help.
- Exact terms vary by standard vs prepaid rate and some insurance is included only in selected rates.
- No booking or room availability was tested.

**Reusable lesson:** make product-fit guidance persona-specific; distinguish core product from off-site add-ons; explain cancellation/payment policy in plain language near the rate decision.

**Evidence:** current official rooms page and booking policy text; rate inventory NOT VERIFIED.

## 19 — Château Le Tour, Dordogne, France

**Current official source:** https://www.chateauletour.com/en/bed-and-breakfast/  
**Additional currently indexed source:** https://www.chateauletour.com/nos-services/chambre-dhote/

**Observed content:** the current indexed room page describes five guest rooms, configurations for two or three people, approx. 20 m², private bathroom and beds that can be double or twin; the stated starting rate is €110 including breakfast for two.

**Commercial and UX intelligence**
- The hero can combine place, room count, breakfast and starting price in one sentence, giving a visitor a decision-ready overview.
- Room information should make the physical difference between categories clear (surface, bed configuration, view, bathroom, access), not merely repeat “unique atmosphere”.
- A visible “from” price must reconcile with the actual eligible room/date/occupancy and explain the inclusions (here, breakfast for two).

**Risks / limitations**
- The direct current English page could not be fully opened by the browser in this pass; the French room page was indexed and provides the detail above.
- The prior “Book section is a dead end” observation came from extracted page text. Current booking availability and submission method were not confirmed here.
- Do not treat “from €110” as a guaranteed rate without checking dates/occupancy.

**Change from 2026-12-01:** price and room specs are supported by a current official page result. Booking action remains NOT VERIFIED.

**Reusable lesson:** place, core accommodation, inclusion and starting price can be combined in a concise offer statement, but “from” pricing needs an eligible real product and transparent conditions.

**Evidence:** official room page/indexed French source; direct English-page rendering and booking NOT VERIFIED.

## 20 — The Smithfield Inn, Smithfield, Virginia

**Current official page:** https://smithfieldinn.net/stay/

**Observed content:** the current Stay page includes separate “Single Rooms” with an average $165/night label and a “2026 Standard Rates” table for named Inn Suites with Sun–Thu and Fri–Sat rates (the surfaced table shows $179/$199 for several named suites). It also describes fireplaces, a Garden House, concierge support/local excursions, promotion terms and a booking action.

**Commercial and UX intelligence**
- The price table makes named accommodation variants and weekday/weekend rate differences comparable.
- A concierge/excursion path sells the wider destination and supports higher-value stays.
- Distinguish accommodation classes (single rooms vs named suites vs Garden House) before comparing prices.
- Policy caveats about breakfast/promotional rates need one clearly linked explanation, not repeated footnotes that compete with the offer.

**Correction to 2026-12-01 note:** a headline/average $165 value and standard suite rates of $179/$199 may describe different room types rather than an automatic contradiction; “Single Rooms — Average $165/night” is surfaced separately from the 2026 suite table. Do not classify this as a false price unless the exact eligible room/date shows otherwise.

**Risks / limitations**
- “Average” is not a guaranteed starting rate. It should not be rewritten as “from $165” unless an actual reservable room/date is available at that value.
- Booking is linked to an external booking engine; no inventory, rates or transaction were tested.
- Date, tax and promotion conditions must be reconciled before customer-facing pricing.

**Reusable lesson:** rate tables should distinguish room class, date/weekday, average vs guaranteed starting rate, inclusions and promotional eligibility. A number without its pricing context is not transparent pricing.

**Evidence:** current official Stay page text; no booking or live inventory check.

---

# Cross-reference synthesis — transferable lessons from the 20 sites

These are content, commercial and task-architecture principles supported by the text/page evidence above. They are **not measured visual patterns** and do not replace the rendered pattern library.

## 1. Price and variant must travel together

A price must remain attached to the product/service/room, its variant, service period, size, location, date, and inclusion rules. Roots demonstrates why lunch/dinner prices must not be compared without context. Smithfield shows why “average” must not be presented as a guaranteed starting rate. Flour shows item + description + dietary marker + price.

**ADES rule:** price integrity check must compare the same item, variant, channel, serving period, occupancy and effective date. Flag ambiguous context, not simply different numbers.

## 2. Offer-first navigation does not require story-free design

Dishoom shows that an editorial story can lead if menu, visit, FAQs and booking remain easy to reach. Tartine shows a sensory story supported by tangible ordering links. A story becomes a problem when it blocks tasks, not merely because it comes first.

**ADES rule:** allow brand narrative, but expose task navigation and the route to offer/price/visit early enough for the brief's primary task.

## 3. Make operational promises concrete

Examples include special-order lead time, repair estimate turnaround, service inclusions, delivery postcode/cutoff/time window, seasonal staffing, cancellation deadlines and queue waits.

**ADES rule:** for every operational promise, name the trigger, scope, timeframe, exceptions and next step. Never invent an SLA.

## 4. Use self-selection when customers lack expert vocabulary

Plant Match (light/pets/care), Bloomscape care snapshots, Patch plant naming and Oasi “Ideal for” lists reduce the customer's need to understand the provider's taxonomy.

**ADES rule:** turn domain attributes into 2–4 customer-language questions/filters; show how the result narrows choice; allow users to browse without the quiz.

## 5. Keep availability states actionable

Poilâne shows Sold Out states; plant shops show shipping/stock; service businesses need dates and staff capacity. A label without a next step creates a dead end.

**ADES rule:** where feasible provide alternative, restock notice, contact route, next available time or clear reason unavailable. Never fabricate availability.

## 6. A booking/contact handoff should preserve context

An external booking engine or Google Form can be an acceptable operational choice, but the site should identify the destination, tell the visitor what happens there, preserve selected choices where possible and state the confirmation path.

**ADES rule:** inventory external handoffs; record what's retained/lost; test the real flow before calling it working.

## 7. Trust comes from specifics and accountable people

Named founders, chefs, mechanics, expert plant doctors, suppliers, equipment, room attributes, actual hours and candid limitations are stronger than unsupported “best”, star badges or vague quality claims.

**ADES rule:** claims require source and owner approval; identify whether a person, statistic, certification, testimonial or press feature is verified, client-supplied or merely claimed by the reference website.

## 8. Put exceptions where they affect the decision

Delivery restrictions, pet fees, dietary tags, parts costs, seasonal service hours and cancellation rules should appear near the offer/variant/action they change.

**ADES rule:** an exception must be discoverable before the visitor commits money or personal data; policy pages can add detail but cannot conceal material exclusions.

## 9. Menu and service taxonomies should mirror customer tasks

Group menus into recognizable categories, services by system or outcome, rooms by use-case, and plants by home constraints.

**ADES rule:** choose the IA based on the buyer's decision model, not the provider's internal org chart.

## 10. Proofread high-trust content more strictly than decorative copy

Campfire's technical typos conflict with a precision-repair promise. Price, hours, shipping and policy text deserve data-quality tests.

**ADES rule:** include price consistency, date/unit/currency, hours, spelling, link destination and contact validation in content QA.

## 11. Use destination context as part of the offer

Levain's neighbourhood recommendations and Oasi's transport/itinerary guidance make the visit more useful; Smithfield's local excursions extend the stay.

**ADES rule:** add local context only when accurate and genuinely useful to the visitor; don't pad pages with unrelated nearby attractions.

## 12. Do not mistake extracted DOM repetition for visible duplication

Repeated H1/title/contact blocks in page text may represent responsive clones, hidden templates or repeated visible content.

**ADES rule:** classify duplication as a visible defect only after inspecting the rendered page at relevant breakpoints.

## 13. Do not convert an archived observation into a current fact

Delivery windows, rates, staff, inventory, policies and booking systems change.

**ADES rule:** all dynamic commercial facts carry a source URL, checked date and confidence. Expired facts become NOT_VERIFIED until refreshed.

## 14. Separate the business's own proof from stock imagery

Stock images can improve composition, but they cannot prove that a real person, premises, product or service belongs to the client.

**ADES rule:** asset provenance and content claim integrity are separate checks. Label illustrative/stock media honestly.

## 15. A reference is not a conversion study

These pages show what the business currently publishes. They do not prove that a layout, CTA or quiz causes higher sales.

**ADES rule:** express these as reusable hypotheses and information-design principles. Claim conversion uplift only from measured analytics or a controlled experiment.

## Evidence boundary

No one of these 20 sources is promoted to a visually measured component/pattern in the Playwright-rendered pattern library by this document. Promote a site-derived visual pattern only after capturing and inspecting the actual source render at agreed viewports and relevant interaction states.
