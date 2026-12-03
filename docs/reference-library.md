# ADES-Muse Reference Library

**Built:** 2026-12-01 (Fase 2.3 of the roadmap to sellable websites)
**Purpose:** 20 real, live, commercially successful small-business websites — opened, read, and mined for what to steal, what to avoid, and what to ban. This library exists to teach the builder taste: every entry is evidence, not opinion.

**Plus Appendix (2026-12-02):** an 80-resource designer index from TikTok @ux_dose (Top 100 Websites for UX/UI Designers) — names only, NOT VERIFIED live, no STEAL / AVOID / BAN per resource. See the Appendix at the end of this file for its status and relevance rule.

## How it was built

- **Method:** each site was found by search and then opened live with a page fetch (`browser.open`) and read in full on 2026-12-01. A site counts only if it was actually opened and read. Nothing here comes from a search snippet alone.
- **Attempted vs kept:** 21 sites attempted, 20 kept, 1 dropped. The one drop: The Brixton, San Francisco (cocktails-only page — no food menu, a $0.00 item, VIP-upsell banner dominating the top). Aggregator listings (DoorDash, UberEats, Yelp-style pages) and one Vercel-hosted demo-looking "Little Bakers" result were screened out before opening and are not counted as attempts.
- **Categories:** 4 each of artisan bakery/cafe, bike/repair/service, boutique retail/plant shop, restaurant, small hotel/retreat.
- **What counts as "real":** a real operating business with a real address, real hours, and real prices visible on its own domain. No templates, no AI-generated demo pages, no design-award concept pieces, no aggregators.
- **Honesty limits (read this before using the library):**
  - No rendered screenshots were possible in this session. All evidence is live page text: structure, headings, copy, image filenames/alt text, prices, hours, CTAs.
  - Every **WARMTH** judgment is therefore labelled **INFERRED** — drawn from copy tone and photo subjects named in the text, not from seeing the render.
  - No booking, order, or checkout flow was completed on any site. Anything about a flow working is **NOT VERIFIED** unless stated otherwise.
  - Press claims, review authenticity, and prices were verified only against what the site itself shows.

## How to use an entry

- **STEAL** — copy this, adapted to the brief. It is the one concrete thing the site does better than our builds.
- **AVOID** — do not repeat this. A real weakness on an otherwise good site.
- **BAN** — a candidate for the ban list: a failure (or near-failure) observed live, stated as a rule our builds must never break.

---

# Artisan bakery / cafe

## 1. Tartine Bakery — San Francisco, USA

- **URL:** https://tartinebakery.com/san-francisco/bakery
- **What it sells:** Pastries, coffee and savoury items, cult-status Country Bread, special-order cakes and tarts (7-day lead time), catering and gift cards. 600 Guerrero St, open daily 7:30am–6pm since 2002.
- **STEAL:** The one-line brand job: "Tradition. Made Modern. Since 2002." followed by a sensory sentence — "Each morning we open our doors to our neighbors with the fresh scent of croissants and newly baked morning buns." Founding date + smell + neighbour in two lines. Also the honest line "All attached PDF menus are sample menus. Visit our online ordering pages for daily offerings" — it tells you where the live truth is instead of pretending a stale PDF is the menu.
- **AVOID:** The bakery page itself shows no prices and no item list — the real menu lives behind PDFs and an external ordering subdomain, so a visitor cannot learn what anything costs without leaving the page.
- **BAN:** Duplicating the identical address + hours + "ORDER ONLINE" block three times verbatim on a single page. Ban copy-pasted footer repetition — one contact block per page.
- **TRUST:** Named founders and a real story (Elisabeth Prueitt and Chad Robertson, since 2002), the Country Bread recipe printed on the page, the press quote "open for 15 Years, and there's still a line", real street address, phone, daily hours — plus an honest constraint (special cakes need 7 days).
- **WARMTH:** INFERRED from text only — "open our doors to our neighbors", and process photos described in the page text (baguettes being removed from the oven, a baker icing a cake) rather than product shots alone.
- **NOT VERIFIED:** Could not see the render, only page text. Could not verify the online order flow completes (ordering lives on an external subdomain, not tested). No prices visible on this page.

## 2. Poilâne — Paris, France

- **URL:** https://www.poilane.com/en/pages/home (English version)
- **What it sells:** Natural-sourdough breads (the signature miche), rye breads, brioche, granola, Punitions cookies and chocolate-filled biscuit bars, sold in-store in Paris and shipped online across France and 20+ countries.
- **STEAL:** The "OUT OF THE OVEN" rail puts real prices on the homepage first screen (5,80€, From 3,70€, From 5,85€, 13,55€) — including honest "Sold out" labels on items. Price + availability with zero clicks. Also the savoir-faire section naming the exact hand process: wooden fermentation box, weighing, shaping, wood-fired oven, "a kneading machine is the only machine used".
- **AVOID:** Sloppy image naming/alt text on a luxury brand site — product images labelled "CURRENT RYE BREAD" (twice), "test3", "Capture d'écran 2022-05-04…" and "Sans-titre-34" in the page text. Alt text is part of the craft.
- **BAN:** Dead-end "Sold out" states — three of the six "Out of the Oven" items show "Sold out" with no restock date, no notify-me option, no alternative suggested. Ban a sold-out label that offers the visitor nothing to do next.
- **TRUST:** "A family business since 1932", third-generation Apollonia Poilâne named as the person running it, original address (8 Rue du Cherche-Midi), exact craft claims (hand-shaped, stone-ground flour, wood-fired ovens), exact delivery countries listed in the FAQ — and an honest limitation stated plainly: "Our breads are not organic", with the explanation that the flour is stone-ground to their own specification.
- **WARMTH:** INFERRED from text only — "The taste of sharing", the smell of sourdough rising "from the bakery and invad[ing] our small store whose red brick facade is the signature", and Apollonia's book "Nourrir" — a person, a family and a street, not a brand abstraction.
- **NOT VERIFIED:** Could not see the render, only page text. Could not verify checkout completes or delivery to the listed countries. Some homepage rail items were unnamed in the extracted text, so the exact six-item lineup is not fully confirmed.

## 3. Levain Bakery — NoHo, New York, USA

- **URL:** https://levainbakery.com/pages/noho
- **What it sells:** Giant 6-oz cookies (Chocolate Chip Walnut, Dark Chocolate Peanut Butter Chip, etc.), loaf cakes, sourdough breads, pastries and brioche, sandwiches and coffee. NoHo shop at 340 Lafayette St, open 7:00am–12:00am every day.
- **STEAL:** The location page is a complete self-contained visit planner: today's hours first, then the full menu grouped by category (Cookies, Loaf Cakes, Savory, Breads, Pastries & Brioche, Beverages), address, phone, a "Local Delivery or Pickup" link — plus a "While You're Here" section (Washington Square Park, NYU, SoHo) that sells the trip, not just the cookie.
- **AVOID:** No prices anywhere on the location page — a visitor must click through to ordering to learn what a cookie costs. And the menu is names only, with zero descriptions, so a first-timer cannot tell Dark Chocolate Peppermint from Two Chip Chocolate Chip.
- **BAN:** A menu without prices on a location page — and the identical origin paragraph ("It all began with a simple mission between two great friends…") repeated word-for-word on every location page, which makes each shop feel templated rather than local. Ban boilerplate origin copy pasted across location pages.
- **TRUST:** Exact address (340 Lafayette St, NYC 10012), phone (917-464-3746), hours stated for every day of the week, a real interior photo of the NoHo shop, and a fully itemised real menu (8 cookie flavours, 3 loaf cakes, named breads and sandwiches) — no vague "fresh daily" claims standing in for specifics.
- **WARMTH:** INFERRED from text only — "The Neighborhood / While You're Here" framing, the interior photo, and small human touches in the menu ("Cookie Milk Latte", seasonal beverage) make it read as a place embedded in a neighbourhood, not a cookie vending machine.
- **NOT VERIFIED:** Could not see the render, only page text. Could not verify the delivery/pickup order flow (the link leads to an external order site, not tested). No prices on this page.

## 4. Flour Bakery + Cafe — Boston/Cambridge, USA

- **URL:** https://flourbakery.com/ (homepage) and https://order.flourbakery.com/order/flour-bakery-cafe-tbd-1b-charles-street-boston-common (official order page, Boston Common location)
- **What it sells:** Pastries (famous sticky buns, muffins, scones), sandwiches, salads, cakes and pies, cookies, coffee and soft serve, plus catering. 9+ locations across Boston and Cambridge.
- **STEAL:** The order menu writes a one-line sensory description + dietary tags + price for every single item — e.g. "our most famous pastry, light and buttery brioche dough swirled with cinnamon sugar and pecan topped with caramelized honey and toasted pecan 'goo' — $5.50", with (v, gf, w/o nuts) tags inline. The menu itself sells, and allergy info is inline, not buried on a separate page. Also the honest day-old product: "pack of 3 pastries baked yesterday — baker's choice, no substitutions :) allergies cannot be accommodated — $7.00" turns yesterday's stock into a product with its limits stated upfront.
- **AVOID:** The marketing homepage shows no menu, no prices, no hours and no addresses — just brand sections (catering, cakes, holidays, rewards app, Dinner + Provisions Club). A hungry visitor must leave the homepage to find anything buyable.
- **BAN:** A homepage gallery that loops the same 2–3 photos to fill space — the Flour homepage repeats the same meatball-sandwich and cupcake photos across 18 image slots. Ban repeating identical images to fake abundance; if you only have three good photos, show three.
- **TRUST:** Every order item priced in dollars with ingredient-level descriptions and a named local supplier ("One Mighty Mill wheat flour milled in Lynn, MA"), all locations listed with live open/closed status, phone and address, a charity note (morning-bun proceeds donated to The Boston Fund), and the owner's cookbooks referenced in the menu.
- **WARMTH:** INFERRED from text only — "Baking is love… when you bake for someone, you're sharing a part of yourself", and the Dinner + Provisions Club ("Boston's favorite bakery at your table") — a warm first-person-plural voice throughout.
- **NOT VERIFIED:** Could not see the render, only page text. Could not verify an order completes — the order page notes "Only accepting scheduled orders". Hours and prices come from the order subdomain only; the homepage itself carries none of them.

---

# Bike / repair / service

## 5. Angry Catfish Bicycle Shop + Coffee Bar — Minneapolis, USA

- **URL:** http://www.angrycatfishbicycle.com/ (repair page also opened: https://www.angrycatfishbicycle.com/articles/bike-repair-pg247.htm)
- **What it sells:** Bikes and gear from brands the staff ride themselves, plus expert repair, demo fleet, bike fitting, handbuilt wheels and custom builds — with an in-house specialty coffee bar (Northern Coffeeworks).
- **STEAL:** State the service process as a numbered promise before any price: schedule a drop-off day (don't just turn up), get a detailed cost + timeframe estimate within 24 hours for approval before work starts, 2–4 day turnaround in colder seasons, and every service includes a multi-point safety check, wipe-down, lubed chain and tyres inflated to preferred PSI.
- **AVOID:** Burying the shop's most distinctive fact — the coffee bar — in the name only. The homepage copy mentions coffee in one line ("we live and breathe cycling and coffee") and the footer links, but no homepage section in the text read explains the coffee bar, its hours, or why to linger there.
- **BAN:** Never publish a service price list that fails to render as prices. The repair page promises "A la Carte Pricing… here is an example of what we charge for some common services" but the extracted text shows no itemised prices at all — only the $150/hour shop rate and $80 minimum in the prose above it. A pricing heading with no prices is worse than no pricing section.
- **TRUST:** Radical honesty about limits: it explicitly rejects flat "tune-up" packages ("we will only repair or replace what needs to be addressed… so that we will not charge you for more than what actually needs to be done"), states the $150/hr rate and $80 minimum up front, and names exactly which e-bike motor systems it is certified to service (Bosch, Fazua, Mahle, SRAM, Shimano Steps, Giant/Liv/Momentum post-'22) — and that it only services e-bikes it sold.
- **WARMTH:** INFERRED from text only — "born out of the vibrant Minneapolis bicycle culture… on the streets, dirt, gravel, and snow", staff involved in local cycling advocacy, and its own spin-off brands (Wilde Bicycle Co., Mend Provisions, Northern Coffeeworks) make it read as a local scene hub, not a retail outlet.
- **NOT VERIFIED:** Could not see the render, photos, or hero; the homepage's single image had filename `unnamed1.webp` with no alt text in the extract, so what it shows cannot be confirmed. Could not verify the "Schedule Your Dropoff" booking flow completes, or any itemised à la carte prices. Footer still reads "© 2021", which could not be verified as stale or merely un-updated.

## 6. Campfire Cycling — Tucson, USA

- **URL:** https://www.campfirecycling.com/bicycle-repair-center
- **What it sells:** Expert bicycle repair and service at a stated $100/hour shop rate, from safety checks ($50–$75) and tune-ups ($125–$175) to full "Rejuvination" overhauls ($300–$500 by bike type), plus suspension, e-bike diagnostics and frame-up builds.
- **STEAL:** Publish the full, granular à la carte price list — every job named with its price ("Replace Chain $10 + Parts", "Brake Bleed $30 each / $50 pair", "True Wheel $20–30", "Install Pedals Free", "Check Frame Alignment Free") — grouped by system (Drivetrain, Brakes, Fork/Handlebars, Suspension, Wheels, Accessory Install), so a rider can price their exact problem before calling.
- **AVOID:** Dumping the entire price list as one unbroken wall of tables with no booking path. The page's only next step is "Stop on by or call or email us to check on availability" — no online booking, no drop-off form, no turnaround time stated anywhere on the page.
- **BAN:** Never ship a price list with unproofed copy. This page contains repeated typos in customer-facing prices ("derialleur", "Rejuvination", "Addtional labor", "applicaple", "NO valaves", "Consultaion fee") — on a page whose whole job is to prove meticulous mechanical care, sloppy text directly contradicts the claim.
- **TRUST:** Total price transparency plus small freebies that signal confidence: free pedal installation, free frame-alignment check, free lights/bags installation with purchase, and a link to "Read reviews of our bicycle repairs" — plus an explicit e-bike surcharge (+$10) stated once and repeated, rather than hidden.
- **WARMTH:** INFERRED from text only — the "Spa Treatment for the bike" framing of the top overhaul package and a photo filename suggesting a named person in the repair centre hint at a personal shop; the text itself is otherwise purely transactional, with no staff names, story, or local detail visible on this page.
- **NOT VERIFIED:** Opened the service/prices page only, not the homepage — so the shop's location, hours, hero, and overall site structure were not verified. Could not see the render or the photo, and could not verify the linked reviews (not opened) or any booking, since none exists on this page.

## 7. Skip's Mobile Bike Repair — St. George, Utah, USA

- **URL:** https://www.skipsbikecompany.com/book/
- **What it sells:** Mobile bike repair — Skip comes to your home/driveway for mountain, road, e-bike and BMX tune-ups and repairs, same-day where possible. Basic Tune $90, Full Tune $150.
- **STEAL:** Make the booking form teach the customer how to help you: "Photos that help — The whole bike, drive side / A close-up of the problem / Brand / model sticker, if you can find it", photo upload up to 8 files (JPG/PNG/HEIC), a "Not sure — please take a look" option alongside the two priced tunes, and a named-person reply promise ("Skip replies with a price and a time to roll up, usually the same day").
- **AVOID:** Repeating the same tagline as filler. "Skip the shop. We bring the bike shop to your driveway." / "Skip the shop" appears seven times in the extracted page text, including a six-times-repeated marquee line — a good line worn out by repetition.
- **BAN:** Never credit stock photos on a one-person service business site. The footer reads "Photos: Unsplash" — for a business whose entire trust proposition is "a real named mechanic comes to your driveway", admitting the photos are stock destroys the one thing the site exists to prove. Real photos of Skip, his van, or a bike being fixed are mandatory here.
- **TRUST:** A named human with a direct phone number everywhere (435-429-6348, call or text), a named service area listing eight specific towns (St. George, Washington, Santa Clara, Ivins, Hurricane, LaVerkin, Toquerville, Leeds), clear hours (Mon–Sat 9am–5pm, closed Sundays), upfront prices, and a confirmation state that tells the customer exactly what happens next ("Watch for a text from 435-429-6348… Save the number so it doesn't get lost").
- **WARMTH:** INFERRED from text only — first-name, second-person, plain-spoken copy throughout ("Tell Skip what's up", "Go ride", "Something went sideways. Try again, or text your photos…") makes it feel like texting a neighbour who fixes bikes, not submitting a ticket.
- **NOT VERIFIED:** Could not see the render or any photos (and the footer says they are Unsplash stock, not real). Could not verify the form actually submits or that Skip replies same-day. No reviews, testimonials, or credentials were visible on this page.

## 8. Spoke Project — Singapore

- **URL:** https://spokeproject.org/
- **What it sells:** Onsite bike servicing ("island wide") that comes to your home or office — three fixed tiers from $45 (Basic Check & Tune) through $90 (Drivetrain) to $140 (Full Service), plus an à la carte labour list, most services completed in under 90 minutes.
- **STEAL:** Lead with a three-number proof strip before any selling: "3+ service tiers, $45 starting from, 100% onsite, all bike types" — then make each tier a scannable checklist of exactly what is included (Full Service lists six items: inspection, drivetrain clean & lube, brake adjustment & bleed check, gear indexing, wheel true & bearing check, tyre pressure & safety check), so the buyer can compare tiers without reading prose.
- **AVOID:** Sending the booking off-site to a Google Form. The CTA is "Open Booking Form → … You'll be taken to our Google Form · Takes ~2 mins", with confirmation only promised "within 24 hours" — the site builds confidence, then hands the decisive moment to a generic third-party form.
- **BAN:** Never leave "Contact Us" as a price. The à la carte table prices almost everything ($30 fork/seat-post cut, $28/side hydraulic bleed, $15 bar tape) but lists "Headset Bearing Replacement — Contact Us" and "Wheelset Truing — Contact Us" with no reason given; on a page whose headline value is "Honest Pricing… no hidden costs", two unexplained price gaps read as the hidden costs it denies.
- **TRUST:** Fixed prices with the parts rule stated plainly ("Any parts needed are always quoted first"), a named phone (+65 8539 0079) and email, stated hours (Mon–Sat 7am–6pm), a "most services completed in under 90 mins" turnaround claim, and a small-team "About Us" ("a small team of passionate cyclists and experienced mechanics… worked on everything from entry-level commuters to high-end race bikes").
- **WARMTH:** INFERRED from text only — the values section ("We Come To You… Honest Pricing… Quality Work… All Bikes Welcome") and the "if it has two wheels, we service it" line give it a friendly, inclusive tone; but no individual mechanic is named, no neighbourhood or landmark is mentioned, and no photo subjects were visible in the text, so it feels warm in voice and anonymous in person.
- **NOT VERIFIED:** Could not see the render, any photos, or any reviews/testimonials (none appeared in the page text). Could not verify the Google Form booking flow completes or that confirmation arrives within 24 hours. Currency is $ with no explicit SGD label on the page text read (business is Singapore-based, phone +65).

---

# Boutique retail / plant shop

## 9. The Sill — USA

- **URL:** https://thesill.com/
- **What it sells:** Indoor and outdoor potted plants and planters, plus plant gifts and decor, delivered to the door in the US (325 live plants listed; ships in 1–2 days).
- **STEAL:** A 3-question, 30-second "Plant Match" finder ("Success starts with choosing the *right plants*") plus shop-by-need categories — Pet-Friendly Plants, Low-Light Tolerant Plants, Large Houseplants — so a beginner shops by their home, not by Latin names.
- **AVOID:** The homepage leads with two stacked sale banners (Cyber Week "Up to 50% Off", then Large Plants "Up to $200 Off") before any plant, offer, or price is explained — discount first, product second.
- **BAN:** Never publish prices detached from product names — on the live-plants collection page, prices ($39–$289) appear only in a variant table of numeric IDs with no product name attached, so the prices are unreadable as shopping information.
- **TRUST:** 30-day happiness guarantee plus "unlimited care support", ships in 1–2 days, and real human contact (Mon–Fri 9am–5pm EST, info@thesill.com, (888) 974-2079) alongside press mastheads (The New York Times, Vogue, Architectural Digest, Apartment Therapy, Bon Appétit, Domino).
- **WARMTH:** INFERRED — "Gifts with *roots*" ("something living is a breath of fresh air") and a living-room collection photo frame plants as home, not inventory.
- **NOT VERIFIED:** Could not see the render, only page text; could not verify checkout completes; the homepage itself showed no individual product names or prices; could not verify the press quotes verbatim.

## 10. Bloomscape — USA

- **URL:** https://bloomscape.com/
- **What it sells:** Home-ready potted indoor plants (e.g. Snake Plant, $39), EcoPots, care tools and decor, delivered in the US with Grow-How® care instructions.
- **STEAL:** Every product page opens with a 4-fact care snapshot — Light, Difficulty, Pets, Air — followed by a seasonal section ("What your Snake Plant needs this winter": humidity, leaves, display, each with one concrete action, e.g. "a mist between waterings keeps the leaf tips from browning").
- **AVOID:** The homepage is very thin (49 lines of text): "Send a Little Holiday Cheer / Give the Gift of Green" with no plant names, no prices, and no delivery terms — a visitor must click through to learn anything shoppable.
- **BAN:** Never bury a delivery exclusion where only a buyer already on a product page finds it — the Snake Plant page says only "Can't ship to TX", with no explanation and nothing about it on the homepage.
- **TRUST:** 30-day guarantee ("If your plant dies within 30 days, we'll replace it for free" on product pages), "unlimited access to our team of plant experts", and per-product verified-buyer reviews with names and dates — Snake Plant 4.5/5 from 11 reviews, including negative ones published unedited (soil spilled, plant smaller than shown).
- **WARMTH:** INFERRED — "Join the plant family", "What kind of plant parent are you?", a photo of a person carrying a Bloomscape package, and a customer photo attached to a review.
- **NOT VERIFIED:** Could not see the render, only page text; could not verify checkout completes; could not verify why Texas is excluded; the homepage gave no prices at all.

## 11. Patch Plants — UK

- **URL:** https://www.patchplants.com/
- **What it sells:** Indoor and outdoor plants, pots, plant-and-pot bundles and Christmas trees, with UK delivery and plant-care help.
- **STEAL:** Every plant gets a human name and a room/need story — Bertie the Boston fern and Pippa the peace lily for the lounge, Fidel the fiddle-leaf fig framing the sofa, trailing pothos Lizzie / Rapunzel / David for shelves — plus an "(Almost) unkillable houseplants" collection that openly jokes about plant murder ("we've pulled together a collection of plants who are low maintenance enough to forgive you for the odd missed watering").
- **AVOID:** The homepage shows no prices at all in the text read — the "Patch's top 20" and "New plants just dropped!" sections name plants but no prices, so shopping intent stalls on the homepage.
- **BAN:** Never print two different versions of the same trust fact on one page — the homepage says "over 100 top-rated growers" in "Why Patch?" and "over 40 specialist growers" in the Quality section.
- **TRUST:** The 30-day Patch Promise ("tell us within 30 days of delivery — we'll sort it"), free standard delivery on orders over £50, a named RHS-trained Plant Doctor (Kelly Dyer) offering bookable video consultations, named customer quotes (Jenny, Jason), and customer-service hours Mon–Sun 9am–7pm with live chat Mon–Fri 10am–7pm.
- **WARMTH:** INFERRED — the named plants, the plant-murder humour, an "On set with Team Patch" video, and a customer describing the Plant Doctor consult as "a bit like therapy for the plant and myself".
- **NOT VERIFIED:** Could not see the render, only page text; could not verify checkout completes; could not verify either grower count (100 vs 40) or any price, since none appeared on the homepage text.

## 12. Grace & Thorn — London, UK

- **URL:** https://graceandthorn.com/
- **What it sells:** Wild, asymmetrical fresh and dried bouquets, houseplants, pots, gifts and homeware, Ready-to-Wear wedding flowers and workshops, from a Hackney studio — same-day London delivery and next-day UK delivery.
- **STEAL:** Delivery made brutally concrete on the homepage — Nationwide Delivery £16, same-day London £10–£20 depending on postcode, order-by cut-off for same-day dispatch, international orders accepted — plus named bouquets with exact contents in their alt text (e.g. Burnished Blossom: bronze, peach, pale pink and burgundy flowers in a pickle jar vase).
- **AVOID:** A bouquet in the homepage grid (English Country Garden) is shown as "Sold out" with no price and no waitlist, notify-me, or suggested alternative visible in the text.
- **BAN:** Never let a product's only price live in an ID-only table — the sole price in the fetched homepage is £60 attached to variant ID 60232318976384, with no named bouquet attached, so a reader cannot tell what costs £60.
- **TRUST:** Named press (Vogue, Condé Nast Traveller, Time Out, Harper's Bazaar, Tatler), full-name wedding testimonials with specific delivery detail (Louisa Combs: "more beautiful in real life than the pictures"; Dan & Anna: bouquets and reception flowers delivered separately, on time), plus a real studio (London Fields, Hackney), phone +44 (0) 207 739 1521, info@graceandthorn.com, and click-and-collect.
- **WARMTH:** INFERRED — "Visit us for flowers, cards, gifts + homeware....and a chat!", pickle-jar and mayo-jar arrangements, and bouquet names like "Alright Mate?", "Stand By Me" and "Wild Thing", with the line "no bouquet this east-London florist arranges is ever the same".
- **NOT VERIFIED:** Could not see the render, only page text; could not verify checkout completes or that same-day delivery works as stated; the same-day cut-off is stated ("Order by cut-off") but no clock time appears in the text read; no price for any named bouquet was visible.

---

# Restaurant

## 13. Estéban Restaurant — Monterey, USA

- **URL:** https://www.estebanrestaurant.com/menus/dinner-menu
- **What it sells:** Spanish restaurant in Monterey — shareable tapas, paella, steaks and 72-hour-fermented pizzas at Casa Munras.
- **STEAL:** Menu sections framed by how you eat, not just what it is — "TAPAS: Shareable small plates for the table" — plus practical expectation-setting on the hero dish: Paella Del Mar $62, "Made to order and shareable for up to two guests. Please allow 25 minutes to prepare."
- **AVOID:** The whole menu is printed twice on one page (full menu, then a second structured "Menu" summary repeating every item), making the page very long for no added information.
- **BAN:** Ban repeating the same hours/location block verbatim twice on one page — breakfast/brunch/happy-hour/dinner hours and the 700 Munras Avenue address appear identically twice, which reads as a template-assembly error.
- **TRUST:** A price on every dish ($14–$74), named local suppliers (Swank Farm, Otto's sourdough, Snake River Farms, Baker's Bacon), real address/phone/email, "Locals' Favorite" label, and a Reserve a Table (OpenTable) widget.
- **WARMTH:** INFERRED from text only — named farms and bakers, "house fermented hot sauce", 72-hour dough, and dishes built to share suggest a real kitchen with regular suppliers, not a generic menu.
- **NOT VERIFIED:** Could not verify the reservation flow completes (only a widget link was visible); could not see the render or any photos — the page text carried no image descriptions.

## 14. Roots Steakhouse — Princeton, New Jersey, USA

- **URL:** https://rootssteakhouse.com/locations-hours/princeton/
- **What it sells:** Family-owned prime steakhouse in Princeton, NJ — dry-aged steaks, raw bar, American Wagyu, lobster and seafood.
- **STEAL:** Hours split by service (Lunch / Dinner / Bar and Lounge, each with different times per day) plus cheaper lunch entry points to an expensive steakhouse — Roots Express Lunch $22.95 and The Ultimate Roots Trio $29.95 — so the price ladder is visible before the $55–$95 steaks.
- **AVOID:** Dumping dinner, lunch and the full wine list (hundreds of bottles, $48–$599) onto a single location page — 724 lines — with the raw bar and appetizers repeated in two blocks.
- **BAN:** Ban showing two different prices for the same dish on the same page without a clear label on each block — e.g. Local East Coast Oysters $19.95 in one block and $18.95 in the other, 12 oz Filet Mignon $64.95 vs $59.95 — a visitor cannot tell which price is current.
- **TRUST:** Real photo (alt text: "dining room with a figurative mural"), exact address and phone, named provenance (Snake River Farms Wagyu; True Dover Sole "shipped directly from the Strait of Dover", limited availability Thursday–Saturday), and explicit family-owned copy.
- **WARMTH:** INFERRED from text only — "As a family-owned and operated restaurant, we love welcoming families of all sizes", the Dover sole story, and house rules stated plainly (dress code, bring-your-own highchair) make it feel like a real room with real regulars.
- **NOT VERIFIED:** No online booking link or button was visible on this page — reservations are "please contact the restaurant" — so the reservation path could not be verified; could not see the render, only one image filename/alt text.

## 15. Dellarocco's of Brooklyn — Brooklyn, New York, USA

- **URL:** https://www.dellaroccospizza.com/
- **What it sells:** Wood-fired Neapolitan pizza, antipasti, cocktails and wine in Brooklyn Heights, family-owned since 2012.
- **STEAL:** A one-paragraph intro that proves craft with specifics, not adjectives: "Family-owned since 2012… Our kitchen is led by Chef Arnulfo, who has been with us since the day we opened. Every pizza starts with long-fermented dough, stretched by hand and baked in our Valoriani oven." Date + named person + named oven.
- **AVOID:** The homepage headline ("Dellarocco's of Brooklyn") and tagline are repeated three times verbatim, and the hours block is repeated twice — the page feels assembled from duplicated blocks.
- **BAN:** Ban a homepage with no menu and no prices — the entire offer (what food, what it costs) is only reachable via an "ORDER ONLINE" link to Toast; a visitor deciding what to eat must leave the site.
- **TRUST:** Real photo (alt text: "Table of Neapolitan pizzas, salads and antipasti"), exact address (214 Hicks Street, Brooklyn, NY 11201), phone (718-858-1010), "since 2012", named chef, Instagram/Facebook links, and a Get Directions link.
- **WARMTH:** INFERRED from text only — Chef Arnulfo there "since the day we opened", "indoors or outside", and the family-owned-since-2012 framing make it feel like a neighbourhood fixture.
- **NOT VERIFIED:** Could not verify any menu or prices on the site itself (no menu page appeared in the opened text); could not verify the order-online flow completes; could not see the render — only one image alt text.

## 16. Dishoom Kensington — London, UK

- **URL:** https://www.dishoom.com/kensington/ (menu page also opened: https://www.dishoom.com/menu/kensington-all-day/)
- **What it sells:** Bombay Irani-café food all day in Kensington, London — breakfast naan rolls, small plates, grills, curries and biryani.
- **STEAL:** An FAQ that answers the visitor's real anxieties before they arrive, each with a specific honest answer: queue length ("30 minutes to 1 hour", complimentary chai while you wait), "Do I need to book?" (most tables kept for walk-ins; after 6pm, groups of 6+ only), halal/vegan/gluten-free, wheelchair access, and how to get there.
- **AVOID:** The homepage leads with a long fictional story ("Bombay, 1949… Cyrus Irani… racketeers") before any food, hours or booking information — a first-time visitor must scroll past narrative to find the offer, and the homepage carries no prices at all.
- **BAN:** Ban leading with fiction/history instead of the offer — ban burying hours, address and booking rules below a story; the offer (what, what it costs, when, how to book) must come first.
- **TRUST:** A price on every dish on the menu page (£5.50–£29.50; House Black Daal £11.70, Chicken Ruby £18.90), an honest service-charge note (12.5% optional, "Every penny of this goes to the team", removable on request), exact address/phone/hours (Mon–Fri 8am–11pm, Sat–Sun 9am–11pm), dietary labels (V/Ve/S) on every dish, and a detailed accessibility list.
- **WARMTH:** INFERRED from text only — live house band The Marine Liners on Thursday/Friday evenings, complimentary chai in the queue, "All are welcome", and dishes introduced with stories ("First relished by Nawabs…") suggest a place with rituals and regulars.
- **NOT VERIFIED:** Could not verify the reservation flow completes (booking rules described, no live booking tested); could not see the render — images were largely unlabelled, so visual warmth is inferred from copy only; prices were verified only on the separate menu page, not the homepage.

---

# Small hotel / retreat

## 17. Bohemia Experience — Santa Teresa, Costa Rica

- **URL:** https://bohemiacr.com/
- **Business name:** Bohemia Experience
- **What it sells:** 6-room jungle-hillside lodge in Santa Teresa — 3 ocean-view bungalows (Luna, Bahia, Maya) + 3 jungle glamping suites (Fazia, Noor-A, Sofia), daily yoga, breakfast, chef, massages, plus 5-night curated packages and small retreat buyouts (capacity ~16).
- **STEAL:** Name every room and give each a distinct identity — the named bungalows/suites (Luna, Bahia, Maya…) turn 6 rooms into 6 choices a guest can picture and ask for by name, instead of generic "Deluxe Room / Superior Room".
- **AVOID:** Purple-prose homepage copy with almost no facts — "ethereal sanctuary… where dreams and reality meet… suspended between heaven and earth" runs for several sections before any concrete detail (room size, what's included, price) appears.
- **BAN:** No prices anywhere on the homepage. It claims "transparent pricing" for packages, but a visitor cannot see a single nightly rate without clicking into booking — ban hiding the price behind the booking engine on a site whose whole pitch is "book direct".
- **TRUST:** Named guest reviews with first names and specific detail (honeymoon, staff by role, "treated like family"), plus press logos: featured in National Geographic Traveler's 100th-issue special and Country & Town House, and Airbnb Superhost status.
- **WARMTH:** INFERRED from text only — a named host ("Welcome — I'm Amalia, your host between jungle and sea"), breakfast fruit grown on their own land, 2,000+ trees planted, and photo subjects named in alt text (monkeys, iguana, sunset, yoga, pool, cocktails) make it feel like a specific place run by specific people.
- **NOT VERIFIED:** Could not verify any price (none shown on homepage), could not verify the booking flow completes, could not see the render (page text only), could not verify the press features or review authenticity beyond the site's own claims.

## 18. Oasi Eco Boutique Hotel — Levanto, Italy

- **URL:** https://www.oasihotel.eu/rooms
- **What it sells:** 14-room eco boutique hotel in Levanto (gateway to Cinque Terre), rooms from garden/balcony/standard/twin categories plus a 45 m² flat in Vernazza, open 365 days a year, with direct-booking rates and included travel insurance on its best rate.
- **STEAL:** "Ideal for:" lists under every room type — each room gets 4 plain-language guest-match bullets (e.g. Garden Room: "solo travellers who want to relax in the garden; guests travelling with their pets"), so the visitor self-selects instead of comparing spec tables.
- **AVOID:** The rates/cancellation section is a wall of insurance fine print — the "Book Worry-Free" explanation runs ~15 paragraphs about refund percentages, excesses, claim deadlines and insurer URLs, burying the simple facts (free cancellation until 5 days before; pay on arrival) a guest actually needs.
- **BAN:** No nightly price on the rooms page at all. The page explains three rate types in exhaustive detail but never states what any of them costs — ban explaining rate *conditions* at length while omitting the rate itself.
- **TRUST:** Radical operational honesty: exact check-in/out times, winter low-season staffing explained plainly ("reception is staffed in the morning… team can be on site within minutes"), exact cancellation deadlines, pet fee (€10/night), and a named local detail (mattresses custom-made by a local craftsman, softer topper on request).
- **WARMTH:** INFERRED from text only — rooms have letters, not numbers ("a small detail… very much like us: we love design, fonts, personal touches"), plus the offer to help plan each day (train/boat/walking routes, restaurant tips, quiet corners by the sea) reads like a host, not a hotel.
- **NOT VERIFIED:** Could not verify any nightly price (none on the page — rates live behind the booking engine), could not verify the booking flow completes, could not see the render (page text only; photo filenames suggest real property photos, e.g. `rooms-017.jpeg`).

## 19. Château Le Tour — Dordogne, France

- **URL:** https://www.chateauletour.com/en/bed-and-breakfast/
- **What it sells:** Five-room bed & breakfast in an 18th-century chartreuse on 15 hectares near Bergerac — rooms from €110 for two including breakfast, plus weekly table d'hôte dinners (€28/person), e-bikes, microlight flights and a private chef.
- **STEAL:** Lead with the price in the hero line itself — "Five spacious rooms, breakfast on the terrace and the peace of the Périgord, from €110 for two" answers the only question that matters (what, where, how much) in one sentence, then repeats the price in the FAQ.
- **AVOID:** The room gallery labels all seven photos identically ("Room 1 – The château", "Room 2 – The château"…) with no per-room names or distinguishing detail, so the "five rooms, five atmospheres" claim is unverifiable from the page — the photos do the work but the words don't.
- **BAN:** The booking section is a dead end in the text read — "Tell us your dates and the number of guests: we will quickly confirm our availability" with no visible form fields, no booking-engine link and no stated response time in the extracted text; ban a "Book" section that asks for dates but shows no way to send them.
- **TRUST:** Price stated three times identically (€110, breakfast included for 2), exact specs (20 m², 160×200 bed or twins, private shower room in every room), full postal address, phone, email, Instagram, and photo credits naming three real photographers (© Justine Nerini, Miriam Bubna, Maude C. Photographe).
- **WARMTH:** INFERRED from text only — "Welcome home", breakfast on the garden terrace, a communal table d'hôte dinner once or twice a week, and the host François personally flying guests in his microlight over the Dordogne make it feel like staying at someone's house, not a hotel.
- **NOT VERIFIED:** Could not verify the booking form works (no form visible in page text), could not verify room availability or that each room truly differs, could not see the render (page text only).

## 20. The Smithfield Inn — Smithfield, Virginia, USA

- **URL:** https://smithfieldinn.net/stay/
- **What it sells:** Historic 5-suite bed & breakfast (plus adjacent 3-room Garden House) at 112 N. Main St., Smithfield, Virginia — suites $179/$199 per night with a Southern-style breakfast at its sister bakery-café, plus a $450 Romance Package and whole-house rental.
- **STEAL:** A complete, scannable rate table on the stay page — every named suite (Luter, Todd, Sykes, Washington, Gwaltney) with Sun–Thu vs Fri–Sat prices in one grid, plus whole-house pricing; a guest can budget the trip without clicking anything.
- **AVOID:** The same asterisked caveat repeated four times on one page ("Free breakfast is not included with promotional rates, except for military discounts") — once as a footnote is honest; four times reads as the inn arguing with its own offer.
- **BAN:** The page contradicts its own headline price: the section header says "Starting at $165/night" while the rate table's cheapest room is $169 (Sprigg, Sun–Thu) and every suite is $179+ — ban a "from $X" price that no bookable room on the page actually matches.
- **TRUST:** Full rate transparency (prices, taxes-not-included note, 3rd-person and discount rules, cancellation terms), exact street address with lat/long and Google Maps link, phone number, and a dated third-party accolade ("named a Top Wedding Vendor for 2027 by Virginia Living Magazine").
- **WARMTH:** INFERRED from text only — named suites with individual character (gas fireplaces in Luter and Todd), bathrobes, a Romance Package spelled out item by item (red rose, chocolate on the pillow, Simonet Champagne, 3-course dinner), and breakfast "just a few doors down" at their own bakery make it feel like a family-run house.
- **NOT VERIFIED:** Could not verify the booking flow completes (Book a Stay links out to a third-party engine, via.eviivo.com), could not verify the $165 starting price against any live rate, could not see the render (page text only; only one image, the parlor, was listed in the extracted text).

---

# What the best sites have in common

## 5 patterns across the best sites

1. **Price and availability on the page that sells — zero clicks.** Poilâne's "OUT OF THE OVEN" rail, Smithfield's rate table, Campfire's priced-by-system list, Flour's priced order menu, Dishoom's priced menu page. The sites a visitor can budget on without clicking are the ones that feel honest; every site that hides price behind booking or ordering (Bohemia, Oasi, Tartine's bakery page, Levain's location page, Dellarocco's homepage) reads as evasive, however beautiful it is.
2. **Named specifics instead of adjectives.** Named rooms (Bohemia's Luna/Bahia/Maya, Smithfield's Luter/Todd/Sykes), named people (Chef Arnulfo, Skip, Amalia, François, Kelly Dyer the Plant Doctor), named suppliers (Swank Farm, Snake River Farms, One Mighty Mill), named equipment (Valoriani oven, wood-fired oven). Specifics are the trust signal; adjectives are the tell of a site with nothing to say.
3. **The visitor's job answered in order: what, how much, when, how to book — before the story.** Le Tour's hero line answers all four in one sentence. Levain's location page is a visit planner. Spoke's three-number proof strip comes before any selling. Dishoom is the counterexample that proves the rule: a long fictional 1949 story first, and the offer has to be hunted for.
4. **Trust from operational specifics, not badges.** Exact hours per service (Roots), exact specs (Le Tour: 20 m², 160×200 bed), honest limits stated plainly (Angry Catfish rejecting flat tune-up packages; Poilâne "our breads are not organic"; Oasi explaining winter staffing), and named, dated third-party proof (Smithfield's 2027 accolade, Bohemia's National Geographic feature). No site in this library earned trust from a star-rating widget — trust came from specifics.
5. **A named human host, or a place embedded in a neighbourhood.** Amalia, François, Skip, Chef Arnulfo; Levain's "While You're Here" (Washington Square Park, NYU, SoHo); Grace & Thorn's Hackney voice; Tartine's "open our doors to our neighbors". Warmth is not a colour palette — it is a person and a street. The sites that feel anonymous (Spoke: warm voice, no named mechanic; Campfire: purely transactional page) are the ones that feel thinnest, even when their prices are perfect.

## 5 anti-patterns across the worst moments

1. **Price hidden behind the transaction.** The single most common failure in this library: the price exists, but only after clicking into booking/ordering (Bohemia, Oasi, Tartine, Levain, Dellarocco's). A site that will not state its price on the page that pitches the offer is a site the visitor learns not to trust.
2. **Prices detached from names, or contradicting themselves.** Prices in ID-only tables with no product attached (The Sill, Grace & Thorn); two different prices for the same dish on one page (Roots: oysters $19.95 vs $18.95); a "from $165" headline no room matches (Smithfield); two different grower counts on one page (Patch: 100 vs 40). One contradictory number undoes a whole page of honest copy.
3. **Verbatim duplication — the template-assembly tell.** The same address/hours block three times (Tartine), the whole menu printed twice (Estéban), the headline repeated three times (Dellarocco's), the same origin paragraph on every location page (Levain), the same caveat four times (Smithfield). Duplication is how a visitor recognises a site nobody re-read.
4. **Dead ends at the decisive moment.** "Sold out" with no restock date, notify-me, or alternative (Poilâne, Grace & Thorn); a "Book" section with no visible way to send dates (Le Tour); "Contact Us" standing in for a price (Spoke); a booking handed off to a generic Google Form (Spoke). Every dead end is a sale the site chose to lose.
5. **Fake abundance and fake photography.** The same 2–3 photos looped across 18 gallery slots (Flour); a "Photos: Unsplash" credit on a one-person service business whose whole pitch is a real mechanic at your door (Skip's); screenshot filenames as alt text on a luxury brand (Poilâne: "test3"). If you only have three good photos, show three. If the photos are not yours, do not pretend the place is.

---

# Drops

| Site | URL | Reason dropped |
|------|-----|----------------|
| The Brixton, San Francisco | https://www.brixtonsf.com/menus/cocktails?location=the-brixton | Cocktails-only page: no food menu, no dish descriptions, bare price list ($18.00 repeated, one item at $0.00), VIP-upsell banner dominating the top. Not a usable full-restaurant reference. |

Screened out before opening (not counted as attempts or drops): aggregator listings (DoorDash, UberEats, order.online, Yelp-style pages), one Vercel-hosted "Little Bakers" result that read like a demo, Etsy shops, PlantsStore.info, Tula House, Conservatory Archives.

## What this library does not prove

- **No render was seen.** Every visual judgment here (especially WARMTH) is inferred from page text. A future pass should open these 20 sites in a live browser and check the renders — layout, colour, typography, and whether the photographed warmth survives the screen.
- **No flow was completed.** Booking, ordering, and checkout are all NOT VERIFIED. A site can read perfectly and still lose the sale at the form.
- **n=20, one day, one reader per category.** The patterns above are the ones that recurred across these 20 sites on 2026-12-01. They are strong enough to become ban-list candidates and steal-list defaults; they are not a validated theory of taste. The owner's verdicts (Fase 2.1) remain the binding judgment.

---

# Appendix — Designer resource index from TikTok @ux_dose (2026-12-02)

**Source:** TikTok post by @ux_dose (UX Dose), "Top 100 Websites for UX/UI Designers" — https://www.tiktok.com/@ux_dose/photo/7712665239891840277 (short link https://vt.tiktok.com/ZSsxeSNAw/, posted "4d ago" as shown 2026-12-02, 577 likes / 751 favourites / 119 shares / 2 comments). The post is a 12-slide photo carousel, not a video. Slide 1 is the cover; slides 2–11 are the 10 lists of 10; slide 12 is a promo for the creator's 510-page UX/UI playbook (link in bio).

**How this appendix was built:** read signed-out in the TikTok web view on 2026-12-02. No login. The comments (2) could not be read — the panel showed only placeholders and "Log in to comment".

**Status — read this before using it:** this appendix is a *name index only*, and it is NOT held to the same bar as the 20 entries above.
- The source gives names only — no URLs, no descriptions, no prices, no licences. **No URL is given here, and none was invented.** The builder must resolve each name to its canonical domain at build time and record it in the brief/contract.
- None of the 100 was opened live for this appendix. No STEAL / AVOID / BAN per resource — those judgments require opening the site, which has not been done.
- The 10th item on several slides sits at the very bottom edge of the web player and is partly clipped, though its name was legible in every case.
- One duplicate in the source: Spline appears in both Animation & Motion (slide 10) and 3D Design Resources (slide 11). It is counted once below. The source therefore has 100 names but 99 unique resources.

**Relevance rule (owner instruction 2026-12-02: "masukin yang relevan"):** a resource is IN if the ADES builder can use it directly as an input to a build — inspiration, type, colour, imagery, icons, motion, or presentation mockups. A resource is OUT if it is a design-workflow tool or heavy 3D production work, i.e. not something a finished small-business site consumes. Result: **80 in, 20 out.**

## IN — 80 resources, 8 categories

### Design Inspiration — use to break the default cluster, never to copy a layout wholesale
Behance, Dribbble, Awwwards, SiteInspire, Land-book, Mobbin, UI Movement, Godly, Collect UI, Lapa Ninja.

ADES use: check hero, section rhythm and palette on real sites *before* writing the contract. A reference that only confirms the cream/Georgia/price-ledger cluster is not a reference — find the one that breaks it.

### Fonts & Typography — v2.2 CDN rule applies
Google Fonts, Fontshare, DaFont, Typewolf, Fontpair, Pangram Pangram, Velvetyne, Adobe Fonts, WhatFont, Fontjoy.

ADES use: Google Fonts / Fontshare are CDN fonts — declare in `external.dependencies` with a `system-font` fallback and prove the site survives with externals blocked (v2.2 blocked-external run). Typewolf / Fontpair for pairing decisions; record the pairing in the contract, not just in the CSS.

### Colour Palette Tools — palette is a contract decision, not a CSS afterthought
Coolors, Color Hunt, Khroma, Happy Hues, Muzli Colors, Colormind, BrandColors, Eva Colors, UI Colors, ColorSpace.

ADES use: generate the palette, then run it through QA — contrast is judged on *unrounded* ratios against WCAG AA (4.5:1), and the rendered QA checks computed styles, not the token table.

### Mockups & Devices — for presenting the work, not for the site itself
Mockup World, LS Graphics, Angle.sh, Artboard Studio, Previewed, Shots.so, Smartmockups, Rotato, Mockuuups Studio, Screely.

ADES use: handover / portfolio presentation only. A mockup never ships inside a client site as if it were a real photo of the business.

### Free Illustrations — the illustration-led route that won the owner's verdicts
Storyset, unDraw, DrawKit, ManyPixels, Icons8 Ouch, IRA Design, Humaaans, Open Doodles, Blush, Lukasz Adam.

ADES use: Laundry Ceria build 1 won on imagery + uncrowded hero. Use illustrations where real photos do not exist, download them local, and label them as illustrations — never present them as the business's own photos.

### Icons & Assets — inline SVG, local, no icon-font CDN without fallback
Flaticon, Icons8, Phosphor Icons, Heroicons, Feather Icons, Remix Icon, Lucide, SVG Repo, Noun Project, Iconoir.

ADES use: Lucide is already proven in the Arunika build. Prefer a small set of inline SVGs over an icon font; any CDN icon source must be declared in `external` with a fallback under v2.2.

### Stock Images & Videos — real photography (Fase 1), licence-checked, local
Pexels, Unsplash, Pixabay, Mixkit, Coverr, Freepik, Videvo, Life of Vids, Burst, Mazwai.

ADES use: the source of real photos for fictional briefs (Unsplash / Pexels already used for Roda Pagi and Sela). Download local, check the licence per photo, never hotlink, never claim a stock photo is the business's premises / staff / product.

### Animation & Motion — motion budget applies; hero + form must survive CDN-off
LottieFiles, Rive, Jitter, Haiku Animator, Spline, Principle, Motionity, Animista, Loading.io, Keyshape.

ADES use: motion is a budget in the contract, not decoration added at the end. GSAP / Lottie must have a local fallback file (v2.2 `local-file`) and the blocked-external run must still show a usable hero + form.

## OUT — 20 resources, excluded with reason (not deleted from history)

### UI/UX Design Tools — 10, excluded
Figma, Framer, Adobe XD, Sketch, Penpot, Webflow, Lunacy, InVision, Axure RP, Balsamiq.

Reason: workflow tools, not build inputs. ADES builds a static site from a brief + contract; it does not consume a Figma / XD / Axure file. Framer / Webflow may be consulted as inspiration (see Design Inspiration above), but they add nothing as a named resource for the builder.

### 3D Design Resources — 10, excluded (except Spline, already IN above)
Spline, Blender, Sketchfab, Vectary, Poly Pizza, CGTrader, Clara.io, Adobe Substance 3D, Thangs, Dimensions.

Reason: heavy 3D production, out of scope for a small-business site that must load fast, survive CDN-off, and pass the motion budget. Spline is the single exception and is already counted under Animation & Motion — it is not double-counted here.

## Counts
- Source: 100 names across 10 slides (10 per slide).
- Unique: 99 (Spline duplicated).
- IN: 80 (8 categories x 10). OUT: 20 names listed (2 categories x 10), 19 unique — Spline is already counted under Animation & Motion and is not double-counted here. Overlap with the 20 live entries above: 0 — none of these 99 names appears in the main library.
- Next step for any resource the builder actually uses: open it live, record its canonical URL + licence / cost, and only then promote it to a full STEAL / AVOID / BAN entry. Until then it stays a name in this index.
