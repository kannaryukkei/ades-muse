# Sekar Pagi — Full-GPT design boost

**Status:** three HTML variants and a scoped verification workflow are committed to the experiment branch. **Render belum terverifikasi** sampai workflow selesai dan screenshot artifact diperiksa secara visual. Final QA status is determined by the GitHub Actions evidence artifact.

## Champion diagnosis

The 8.15 champion already has a sound responsive structure, complete page sections, clear WhatsApp ordering, and a coherent Fraunces/Instrument Sans visual voice. The largest design restraint is not a technical defect: six moment selector cards occupy the hero's second column, so the first viewport asks visitors to operate a taxonomy before they have seen the florist's world. Across the rest of the page, repeated rounded product cards and similar image ratios keep the catalogue, gallery, and story in one visual rhythm. The imagery is useful as a catalogue placeholder, but the overall set does not yet read as one intentional photographic direction.

| Visual issue | Specific design move | Intended improvement |
|---|---|---|
| Hero leads with six choice cards rather than the florist | Replace the selector as the first-screen signature with a working-florist photo, a market photo with an operational note, or a delivery route | Put the business world and same-day promise in the first impression |
| Product catalogue repeats a uniform card grammar | A uses a market-style filtered grid; B uses an editorial list with image enlargement; C uses a dispatch grid filtered by occasion | Make product choice feel different in each direction, not like a recolour |
| Operational details are spread across sections | Bring the 15.00 cut-off, same-day service and pre-departure photo into the hero/route; restate full shipping details in FAQ | Make the real reason to contact the florist easy to understand |
| Photo references are not proof of this fictional business | Label stock images as illustrations, write subject-specific alt text, and credit the source | Avoid implying the photos show actual stock or past customer orders |

## Three directions

**Variant A — Pasar Pagi.** Warm paper, leaf green, flower red and marigold; Fraunces with DM Sans. A photograph of a florist at work is paired with a yellow order-cutoff ticket. A category filter turns the catalogue into a practical market shelf. Its signature is the yellow market ticket and is repeated only where the 15.00 promise matters.

**Variant B — Atelier Botani.** Plum, rose-linen and wine; Cormorant Garamond with Manrope. The hero combines a flower-market photograph with a note explaining the pre-departure WhatsApp photo. The catalogue changes into editorial rows; image buttons open a native dialog to enlarge photographs. Its signature is the proof note and the deliberate editorial pacing.

**Variant C — Jalur Kirim.** Cobalt, deep navy, citron yellow and warm paper; Newsreader with Archivo. A high-contrast hero is followed by a three-step Pesan → Lihat foto → Berangkat route. Occasion buttons filter the catalogue, with a persistent mobile WhatsApp action. Its signature is the delivery route and its continuation into the product filter.

## ADES resource utilisation

| Resource | Lever/specialty | Design decision | Visible evidence |
|---|---|---|---|
| skills/frontend-design | Subject-derived art direction; one memorable moment; avoid category templates | Each variant starts with a different florist-specific signature | A market ticket; B proof note; C delivery route |
| skills/taste-skill | Place businesses are photo-led; vary section composition; no decorative shader scenes for a florist | Photography and distinct editorial composition replace abstract effects | All three heroes, catalogues and galleries |
| skills/unslop | Five-line direction; keep chrome quiet; concentrate visual richness; sequential design critique | Distinct worlds, restrained interface chrome, one main visual signature per variant | Hero, catalogue and CTA systems |
| skills/copywriting | Factual claims, plain language, one or two memorable copy moments | Headline, operational copy and FAQ use only the supplied business facts | Hero, product summaries, FAQ and delivery details |
| skills/ui-ux-pro-max | Accessibility, touch, responsive layout, type and reduced-motion priorities | 16px base text, visible focus, explicit image dimensions, reduced-motion handling and keyboard-operable filters/dialog | All three HTML files; automated check is in workflow |
| docs/pattern-library | Named patterns are render-evidence-based; visual section roles should vary | Adapt principles of photo-led hero, differentiated section roles and clear handoff; do not claim the repo patterns as newly re-measured | Three different hero/catalogue structures |
| docs/reference-intelligence/business-pattern-knowledge | BIZ-03 decision-ready menu; BIZ-07 complete fulfilment terms; BIZ-11 attributable proof; BIZ-12 story plus visitor tasks | Product identity stays adjacent to price; fulfilment is explained; no invented testimonial or review | Three catalogues, FAQ, story, visit block |
| docs/sellable-bar | Facts and proof must be attributable; automated hygiene cannot replace owner judgement | Each page carries the fictional-example label; stock photography is marked illustrative | Visible fictional label and photo notes |
| data/repo-library.json | Match tooling to task; avoid unnecessary dependencies | Use one self-contained HTML document per direction and native browser interactions | Inline CSS/JS; no additional runtime dependency |

### Not used

Tailwind, shadcn/ui, Radix, daisyUI, GSAP, Motion, Magic UI, scroll-craft, Three.js/WebGL, and external visual generators were not installed or used. The requested output is static self-contained HTML, and native CSS/JavaScript is sufficient for the three small interactions. Resource-registry entries were not treated as runtime dependencies. The Pangkas Senja and Arunika examples were read as quality reference points; their specific layouts and identities were not copied.

## Business facts retained

Each variant includes the eight products at the exact prices in the brief, WhatsApp ordering, the supplied address and Instagram handle, Monday–Saturday 08.00–20.00 hours, Sunday 09.00–17.00 hours, the order-before-15.00 same-day Surabaya claim, free delivery within 5 km, flat Rp15.000 outside that radius, free greeting card, pre-departure WhatsApp photo, and founding year 2021. No booking form was added. No testimonial, rating, client logo, stock claim, or extra service guarantee was invented.

## Photo and verification boundary

Images are sourced only from Pexels or Unsplash endpoints and labelled as illustrative, not as Sekar Pagi's own work. Image comments and a footer credit line identify available source/photographer information. Some endpoints have source-page metadata; however, the sandbox could not reliably fetch the image CDN bytes during authoring. Therefore no complete visual inspection of every final crop is claimed. The browser workflow checks whether every image loads and captures screenshots so remaining mismatches can be found in the artifact.

The workflow renders each variant at 390px and 1440px, saves full-page screenshots, checks the specified product names/prices, fictional label, WhatsApp links, skip link, image alt/dimensions/loading, text sizing, headings, overflow, core business facts, and axe WCAG A/AA tags. It also runs the existing ADES scripts qa-site, qa-hallmark, qa-impeccable, qa-unslop and qa-wdg. Existing checker/gate/compiler source is not modified. Any result not present in the uploaded artifact remains NOT VERIFIED.

**Human review:** no owner verdict or design score is claimed. The sellable-bar decision remains with the human reviewer.

## Initial recommendation

**Variant A — Pasar Pagi** is the best first candidate for human review: its working-florist photograph and order-cutoff ticket make the business's morning rhythm, same-day urgency and product choice feel like one coherent story. Variants B and C remain distinct challengers rather than colour skins.

## Limitations

- Image CDN reachability and final visual crop are not confirmed from the authoring sandbox; GitHub Actions image-load checks and human screenshot inspection remain necessary.
- No human owner score, stranger task test, transaction test, or production release verdict is included.
- The full ADES production pipeline was not run: this is a creative experiment, not a contract-validated deploy.
