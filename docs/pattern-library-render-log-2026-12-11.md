# FASE 3B — Render log: 20 reference-library sites

**Run:** 2026-12-11, ~05:54–05:55 UTC (12:54–12:55 WIB) · **Agent:** subagent Fase 3B (no live browser)
**Repo:** `kannaryukkei/ades-muse`, main `5217b037` (per task brief)
**Source list:** `docs/reference-library.md` (20 sites) + `docs/pattern-library.md` § Gaps item 1 (HANDOVER.md §7 item 6)

## Method — and its honest limit

Each site was accessed with `browser.open` (text fetch of the live page). **No site was rendered in a browser at 1440/390, no screenshots were taken, and no live-DOM measurements were made** — this subagent has no live-browser access. Per the library's own rule (`docs/pattern-library.md`: "A pattern is in this library only if its source was actually rendered"; "Text-only reference reading is retired"), **the HANDOVER §7 gap is NOT closed by this run**. What this run does:

1. Proves all 20 sites are live and reachable by text fetch (0 blocked — the 2026-12-02 tunnel failure that blocked the first agent does not apply to this fetch path).
2. Extracts the first text-grounded **candidate** records (12) into staging, each labelled `TEXT-FETCH ONLY — NOT RENDER-VERIFIED` in `measurements.status`, with `renders` marked `NOT CAPTURED`.
3. Records the per-site evidence so a later live-browser run can render exactly these pages and promote the candidates.

**Promotion rule:** a candidate becomes a canonical `data/patterns/*.json` record only after a live-browser run renders its source at 1440 + 390, measures the claimed counts/sizes from the live DOM, saves the two screenshots to `data/patterns/renders/`, and rewrites `measurements.status` to `VERIFIED — rendered ...`. Nothing in this folder may be pushed to `data/patterns/` as-is. No record here was pushed to the repo.

## Status table — all 20 sites

| # | Site | URL fetched | Access | Evidence | Pattern extracted / outcome |
|---|---|---|---|---|---|
| 1 | Tartine Bakery (SF) | https://tartinebakery.com/san-francisco/bakery | BERHASIL — text fetch, crawled <1 min ago | 116 lines; 6 work photos; hours table 7:30am–6pm ×7 days shown twice; press line "Tartine Bakery has been open for 15 Years, and there's still a line" | Observed: one-job-per-section location page + hours-twice. **No record this phase** — overlaps `location-menu-ledger`; candidate for a later record |
| 2 | Poilâne (Paris) | https://www.poilane.com/en/pages/home | BERHASIL — text fetch, crawled <1 min ago | 107 lines; hero video; 16 images; OUT OF THE OVEN row: 5 products, 4 prices (5,80€ / from 3,70€ / from 5,85€ / 13,55€), 3 "Sold out" labels; founded 1932 | ✅ `heritage-story-plus-live-stock-row.json` |
| 3 | Levain Bakery (NoHo) | https://levainbakery.com/pages/noho | BERHASIL — text fetch, crawled <1 min ago | 196 lines; 43 named items in 6 groups; hours 7:00AM–12:00AM ×7 days shown twice; 3 images; 0 prices shown | ✅ `location-menu-ledger.json` |
| 4 | Flour Bakery (Boston) | https://flourbakery.com/ | BERHASIL — text fetch, crawled <1 min ago | 65 lines; hero quote "Baking is love"; 5 category tiles (Catering, Cakes, Holidays, Rewards App, Dinner + Provisions Club); 18 images, mostly a repeating 3-image carousel | Observed: category-tile homepage. **No record this phase** — fetch too thin (tile text minimal, carousel repeats); candidate for a render-run record |
| 5 | Angry Catfish (Minneapolis) | http://www.angrycatfishbicycle.com/ | BERHASIL — text fetch, crawled 2026-12-08 (3 days old) | 29 lines only; 3 sections (Shop Bikes / Featured Gear / Bike Services) + Gazelle sale banner; philosophy line "we sell what we ride" | **No record** — fetch too thin (29 lines) to ground a record; re-fetch + render owed |
| 6 | Campfire Cycling (Tucson) | https://www.campfirecycling.com/bicycle-repair-center | BERHASIL — text fetch, crawled <1 min ago | 245 lines; 86 price rows in 12 groups; shop rate $100/hr; e-bike +$10; 4 Free jobs; 1 image | ✅ `service-price-ledger-by-system.json` |
| 7 | Skip's Mobile Bike Repair (St. George) | https://www.skipsbikecompany.com/book/ | BERHASIL — text fetch, crawled <1 min ago | 113 lines; photo-first form, 3 photo instructions, upload ≤8 photos; 4 options (Basic $90 / Full $150); marquee "Skip the shop" ×6; 8-town service area | ✅ `photo-first-quote-form.json` |
| 8 | Spoke Project (Singapore) | https://spokeproject.org/ | BERHASIL — text fetch, crawled <1 min ago | 175 lines; 3 tiers $45/$90/$140 (Most Popular = Tier 01); 16 a-la-carte rows in 3 groups; 4 numbered values; Google Form booking, confirm <24h | ✅ `three-tier-service-cards-plus-ala-carte.json` |
| 9 | The Sill (USA) | https://thesill.com/ | BERHASIL — text fetch, crawled <1 min ago | 87 lines; "As Featured In" 6 press quotes, 6 publications, 6 desks; 30-day guarantee + unlimited care support | ✅ `press-quote-wall-six-angles.json` |
| 10 | Bloomscape (USA) | https://bloomscape.com/ | BERHASIL — text fetch, crawled <1 min ago | 76 lines; "Find the right gift" 4 recipient cards; e-gift card fallback; corporate gifts; 3-claim guarantee strip; 8 images; 1 review quote | ✅ `gift-finder-by-recipient.json` |
| 11 | Patch Plants (UK) | https://www.patchplants.com/ | BERHASIL — text fetch, crawled <1 min ago | 118 lines; 6 named plants (Bertie, Pippa, Fidel, Lizzie, Rapunzel, David); Why Patch trio; Plant Doctor video consult (Kelly Dyer, RHS-trained); 2 consult testimonials; grower-count conflict on-page (100+ vs 40+) | ✅ `named-product-personas-plus-expert-consult.json` |
| 12 | Grace & Thorn (London) | https://graceandthorn.com/ | BERHASIL — text fetch, crawled <1 min ago | 116 lines; delivery trio (Cut-off / Coverage / Method £10–£20); size ladder £96/£126/£156/£221; 9 named bouquets (1 sold out); 6 testimonials incl. long-form wedding story | ✅ `delivery-promise-trio-plus-size-ladder.json` |
| 13 | Estéban (Monterey) | https://www.estebanrestaurant.com/menus/dinner-menu | BERHASIL — text fetch, crawled <1 min ago | 338 lines; menu ledger 24 items in 4 groups ($14–$74); GF flags; "Add:" upsells ($15 prawns, $4 bacon); Paella 25-min shareable note; OpenTable widget | Observed: menu ledger with add-on upsells. **No record this phase** — close cousin of `location-menu-ledger` + `service-price-ledger-by-system`; candidate for a later record |
| 14 | Roots Steakhouse (Princeton) | https://rootssteakhouse.com/locations-hours/princeton/ | BERHASIL — text fetch, crawled <1 min ago | 32 lines only; dress-code + family policy stated before hours/location; lunch/dinner/bar hours; Resy + Toast links | **No record** — fetch too thin (32 lines); candidate `house-rules-before-hours` for a render run |
| 15 | Dellarocco's (Brooklyn) | https://www.dellaroccospizza.com/ | BERHASIL — text fetch, crawled <1 min ago | 94 lines; marquee tagline "WOOD-Fired Neapolitan Pizza, in Brooklyn Heights" ×3; since-2012 story; 1 hero image; hours + address + phone repeated | Observed: repeating marquee tagline + since-story. **No record this phase** — candidate for a render-run record |
| 16 | Dishoom Kensington (London) | https://www.dishoom.com/kensington/ | BERHASIL — text fetch, crawled <1 min ago | 167 lines; "Bombay, 1949" story opening; 2 signature dishes with stories; house band; 9-question FAQ; hours 08:00–23:00; band-nights conflict (Thu–Fri vs Wed–Fri) | ✅ `story-first-location-page-with-faq.json` |
| 17 | Bohemia Experience (Santa Teresa) | https://bohemiacr.com/ | BERHASIL — text fetch, crawled <1 min ago | 254 lines; 6 named rooms (Luna, Bahia, Maya; Fazia, Noor-A, Sofia); 4 packages (5 nights + breakfast + 3 experiences); 7 guest testimonials; 34 images; press badges (NatGeo, Country & Town House, Airbnb Superhost) | Observed: named rooms + package builder. **No record this phase** — close cousin of `room-chooser-by-traveller-type` + `named-suite-rate-table`; candidate for a later record |
| 18 | Oasi Eco Boutique Hotel (Levanto) | https://www.oasihotel.eu/rooms | BERHASIL — text fetch, crawled <1 min ago | 341 lines; 14 rooms, letters not numbers; 4 room types × 4 "Ideal for" bullets; 12-question FAQ; Standard vs Book Worry-Free rates; 7 direct-booking benefits | ✅ `room-chooser-by-traveller-type.json` |
| 19 | Château Le Tour (Dordogne) | https://www.chateauletour.com/en/bed-and-breakfast/ | BERHASIL — text fetch, crawled <1 min ago | 275 lines; hero line "Five spacious rooms… from €110 for two"; 7-image room carousel (01/07); 4 one-line services; table d'hôte €28/person; 6-question FAQ; 25 images | Observed: one-price-line hero + room carousel. **No record this phase** — candidate for a render-run record |
| 20 | The Smithfield Inn (Virginia) | https://smithfieldinn.net/stay/ | BERHASIL — text fetch, crawled <1 min ago | 245 lines; 5 named suites $179/$199 in one table; 3 Garden House rooms + whole-house $489/$569; 7 amenities; Romance Package $450 + tax; heading-vs-table price conflict ($165 vs $169 lowest) | ✅ `named-suite-rate-table.json` |

## Result

- **Accessed: 20/20. Blocked: 0.** No login wall, bot block, or dead site on any of the 20 URLs via text fetch.
- **Records written: 12** (see table; files in this folder, one per record).
- **No record this phase: 8** — 3 thin fetches (Angry Catfish 29 lines, Roots 32 lines, Flour 65 lines with a repeating carousel) and 5 observed-but-deferred patterns (Tartine, Estéban, Dellarocco's, Bohemia, Château Le Tour) that overlap a written record or need a render to be grounded properly. All 8 are named above as candidates for the render run.
- **Honest defects found on live pages (recorded in the records, not hidden):** Patch states two different grower counts on one page (100+ vs 40+); Dishoom's band nights disagree between heading and body; Smithfield Inn's "Starting at $165/night" headline disagrees with its own rate table ($169 lowest). These are recorded as `*Conflict` fields in the relevant records.

## What is still needed

1. **A live-browser render run** (Playwright/Chromium on a machine with web egress, or the live-browser agent) over the same 20 URLs at 1440 + 390: screenshots to `data/patterns/renders/<slug>-1440.png` / `-390.png`, DOM measurements (font sizes, counts, geometry) to replace the text-fetch counts, and a rewrite of each record's `measurements.status` to `VERIFIED`.
2. **Re-fetch of the 3 thin sites** (Angry Catfish — its crawl was 3 days old; Roots; Flour) in the same render run before any record is attempted from them.
3. **A second pass for the 5 deferred patterns** (Tartine, Estéban, Dellarocco's, Bohemia, Château Le Tour) once renders exist — they are the natural next 5 records.
4. Nothing was pushed to the repo in this run; staging only.
