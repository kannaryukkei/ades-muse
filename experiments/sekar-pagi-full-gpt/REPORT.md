# Sekar Pagi — Full-GPT Design Boost

**Final experiment snapshot:** `82cbf6059b3b5d26bf91f6b06d9a39e324bac419`  
**Draft PR:** [#33 — Three full-page design directions](https://github.com/kannaryukkei/ades-muse/pull/33)  
**Branch:** `gpt/sekar-pagi-design-boost`  
**Latest QA run:** [GitHub Actions run #43](https://github.com/kannaryukkei/ades-muse/actions/runs/49180195237)

Three independent, self-contained HTML directions were created. The uploaded champion was copied to `champion.html` and verified byte-identical: **50,257 characters before and after**. The base branch `main` remains at `a98de84d52464bd6cb18d9f7cc9bd63d53d8a368`; no commit was made to it. No ADES checker, gate, compiler, or production source was modified.

## Champion diagnosis

The champion already had complete sections, a responsive foundation, transparent product prices, and a clear WhatsApp ordering path. Its largest design restraint was the hero: six moment-selector cards asked visitors to operate a taxonomy before seeing the florist's world. Elsewhere, repeated product cards and similar photo ratios made the catalogue, gallery, and story feel like one repeated visual grammar.

| Diagnosis | Design response | Intended result |
|---|---|---|
| Hero foregrounds the selector, not the florist | Lead with florist/market photography and a concrete operational signature | Establish the florist context and same-day promise first |
| Catalogue uses the same card rhythm throughout | Build three different product-selection patterns | Make the three directions materially different, not palette swaps |
| Fulfilment facts sit away from the decision moment | Bring the 15.00 cut-off/photo-before-dispatch into hero or route, with full delivery terms in FAQ | Reduce uncertainty before the WhatsApp handoff |
| Stock photos could be mistaken for the business's own work | Add subject-specific alt text, credits, and visible fictional-example labels | Keep the examples honest and attributable |

## The three directions

### A — Pasar Pagi

Warm paper, leaf green, flower red, and marigold; Fraunces with DM Sans. A working-florist photograph is paired with a yellow order-cutoff ticket. The catalogue is a four-column product grid with category filters. Its main signature is the market ticket: operational, local, and easy to understand at a glance.

### B — Atelier Botani

Plum, rose-linen, and wine; Cormorant Garamond with Manrope. The hero pairs a flower-market photograph with a proof note explaining the WhatsApp photo before dispatch. The catalogue is an editorial list with prices aligned to the right; product and gallery images open a native photo dialog. Its signature is the restrained atelier/editorial treatment.

### C — Jalur Kirim

Cobalt, deep navy, citron yellow, and warm paper; Newsreader with Archivo. The hero is followed by a semantic three-step route: Pesan → Lihat foto → Berangkat. Occasion buttons filter the catalogue, and a persistent mobile WhatsApp action stays available. Its signature is the delivery route and its continuation into product filtering.

## Recommendation

**A — Pasar Pagi is the recommended first candidate for owner review.** It best connects the florist's morning rhythm, the same-day cutoff, and the product catalogue without adding operational complexity. B is the more editorial challenger; C is the boldest and most conversion-oriented challenger. This is an operator recommendation, **not an owner approval or a design score**.

The three directions and the template tests are recorded in each variant's `qa/unslop-signoff.json`. The sign-off says the operator recommends A; it explicitly records that the owner has not yet selected or approved a final direction.

## Business facts preserved

All three variants retain the eight product names and exact prices from the brief, WhatsApp ordering, the supplied Surabaya address and Instagram handle, Monday–Saturday 08.00–20.00 hours, Sunday 09.00–17.00 hours, order-before-15.00 same-day delivery in Surabaya, free delivery within 5 km, flat Rp15.000 outside that radius, free greeting card, photo sent over WhatsApp before dispatch, and founding year 2021.

No testimonial, rating, client logo, stock guarantee, or additional service promise was invented. There is no checkout or booking form; orders remain on WhatsApp.

## ADES resource utilisation

| Resource | Lever used | Visible decision |
|---|---|---|
| `skills/frontend-design` | Subject-led art direction and one memorable moment | Distinct A ticket, B proof note, and C dispatch route |
| `skills/taste-skill` | Photo-led place/business pages and differentiated section composition | Three photographic hero treatments and three catalogue grammars |
| `skills/unslop` | 4px spacing rhythm, visual restraint, direction specificity, template test | Spacing grid and A button radius corrected; direction and process sign-offs recorded |
| `skills/copywriting` | Plain language and factual claims | Copy stays within the supplied business facts |
| `skills/ui-ux-pro-max-skill` | Responsive behavior, touch, keyboard focus, reduced motion | Visible focus, 44px touch targets, explicit image dimensions, and reduced-motion rules |
| `docs/pattern-library` | Hero promise/photo and differentiated section roles | Principles adapted; reference layouts were not copied |
| `docs/reference-intelligence/business-pattern-knowledge` | Decision-ready menu, fulfilment terms, attributable proof, story with a visitor task | Product name/price pairing, clear delivery FAQ, no invented proof |
| `docs/sellable-bar` | Attributable facts and owner judgement | Fictional-example disclosure and stock-image credits |
| `data/repo-library.json` | Avoid unnecessary dependencies | HTML/CSS/native JavaScript only; no added framework/runtime |

Not used: Tailwind, shadcn/ui, Radix, daisyUI, GSAP, Motion, Magic UI, Three.js/WebGL, or an external visual generator. The requested deliverable is three standalone HTML files; native CSS and JavaScript cover the required interactions.

## Final verification — run #43

### Custom browser/render checks

All **23 check slots** passed on each of the six viewport combinations (A/B/C at 390px and 1440px). This includes: one H1; ordered headings; no horizontal overflow; body and paragraph text at least 16px; touch targets at least 44px; image alt text and dimensions; all images loaded; all eight product names and prices; fictional label; WhatsApp links; skip link; address/hours/Instagram; delivery terms; zero axe WCAG A/AA violations; no browser errors; and the relevant live interaction checks.

Variant-specific interaction evidence:
- **A:** category filter returns only matching cards.
- **B:** photo dialog opens and closes.
- **C:** occasion filter returns only matching products.
- **All three:** FAQ shipping details open through a URL hash; full-page screenshot capture starts at scroll position zero.

Images loaded: **13/13 for each variant** at both checked viewport sizes. The runner generated six full-page screenshots in `screenshots/`.

### Existing ADES checkers

| Checker | A | B | C | Final meaning |
|---|---|---|---|---|
| `qa-site` | PASS | PASS | PASS | 0 critical, 0 major, 0 minor findings |
| `qa-impeccable` | PASS | PASS | PASS | 0 fail, 0 warn, 1 manual item each |
| `qa-unslop` | PASS | PASS | PASS | No fail; 4px spacing grid, control radius, direction, and process sign-offs recorded |
| `qa-wdg` | PASS | PASS | PASS | 59/104 pass; 0 hard fail, 0 minor fail; 8 manual items for A/B and 9 for C |
| `qa-hallmark` | FAIL | FAIL | FAIL | One blocking compiler-stamp floor, plus its aggregate roll-up |

Additional `qa-site` measurements: browser widths 320, 360, 390, 640, 768, 900, 1024, 1280, 1440, and 1920px; zero horizontal overflow; zero console errors; zero failed network requests; zero layout overlaps; zero failing touch targets; and zero axe violations. Contrast checks passed 105/105 (A), 100/100 (B), and 114/114 (C).

`qa-unslop` is in “no slop” mode for all three. It still records non-blocking spacing-token warnings (some values sit on the 4px grid but not on its narrower named token scale) and manual visual judgement items. C also records a non-blocking warning for three titled images.

### Remaining hard gate — intentionally not falsified

`qa-hallmark` reports:
- **F14:** the first CSS line is not the compiler-emitted `/* ADES · … */` stamp.
- **F16:** roll-up failure because F14 remains open.

These files are intentionally hand-authored standalone HTML experiments. The ADES compiler was not run to emit them, so I did **not** insert a fabricated compiler stamp or modify the checker. This is the only substantive remaining Hallmark floor failure; the workflow's overall conclusion therefore remains **FAIL**, even though the browser, site, Impeccable, Unslop, and WDG checks pass. The full ADES production build/contract pipeline was not run.

## Limits and owner review

- Stock images from Pexels/Unsplash are illustrative references, not photographs of the fictional Sekar Pagi business. They are credited in the pages.
- GitHub Actions verified image loading; it does not prove business ownership of the photos.
- Real-device rendering and screen-reader review remain untested by this run.
- No owner visual verdict, transaction test, production contract validation, or deployment approval is claimed.
- Do not merge or deploy as a compiler-validated production build until the real ADES compiler/build path is used and the owner approves a direction.

**Next human decision:** review A first, with B and C as alternatives. Once an owner direction is selected, take that one through the proper ADES contract/compiler pipeline rather than bypassing F14.
