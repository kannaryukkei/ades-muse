# Benchmark pack — Nusa Forma Studio (reference list in the new format)

> **Provenance.** Source: `kannaryukkei/nusa-forma-studio-website`,
> `ADES_PROJECT_BRIEF.md` §5, commit
> `4cb1a950cc53dd2ee9f1beb60e4cf7bcb287458d` (short `4cb1a950`, 2026-11-22);
> pack frozen 2026-11-23. Transcribed from the brief text, re-verified by
> direct read on 2026-12-05; no discrepancies with the Phase 1 audit record.
>
> **Fixture label: brief-text only; concept files not imported; browser
> rendering NOT_VERIFIED.** This file is the §5 reference list transcribed
> into the format in `docs/creative-governance/benchmark-pack-method.md`.
> The R1/R2 concept files on branch `ades/r1-divergent-concepts` were NOT
> imported — their contents are unverified beyond the brief text. No source
> visual, code, copy or asset is licensed for reuse by inspection. The
> north-star mockup image is not in the source repo (local `/mnt/data/` path
> only) and was not imported. No claim of browser QA or visual screenshot
> pass is made for any reference below beyond what the brief itself records.

## A. Directly inspected references

### 1. Sudut Ruang Arsitek — https://sudutruang.com/

- **Class:** directly inspected — homepage opened and inspected 2026-11-23.
- **Observation:** navigation exposes Services, Projects, About, Gallery, FAQ,
  story and Contact; homepage explains architecture/interior/landscape,
  consultation, service taxonomy, project examples and process/trust claims.
  Its broad integrated design-build claims, metrics and project proof belong
  to that business only.
- **Learn:** make service choices and next step understandable; connect service
  explanation with project examples.
- **Do not copy:** claims, visual language, layout, images or contact UI.
- **Relevance:** Surabaya local category and service-overlap context.
- **Evidence:** page content crawl; not browser-interaction evidence.
- **Confidence:** high for surfaced page text, low for dynamic visual states.

### 2. Beta Design Studio — https://betadesain.com/

- **Class:** directly inspected — homepage opened and inspected 2026-11-23.
- **Observation:** broad navigation separates studio/story/certifications/
  technology/founders/process, services (architecture/interior/furniture),
  portfolio taxonomy, journal and contact; homepage combines editorial
  statements, project media, founder/team proof, metrics, manufacturing and
  six process steps.
- **Learn:** relate service taxonomy, process and portfolio into a coherent
  journey.
- **Do not copy:** do not transfer Beta's scale, founders, ISO certifications,
  awards, in-house manufacturing, project/client numbers, testimonials or
  delivery claims to Nusa Forma; do not copy its design/copy/assets.
- **Evidence:** page content crawl; no browser state testing.
- **Confidence:** high for surfaced text.

### 3. Yona Design Studio — https://yonadesignstudio.com/

- **Class:** directly inspected — homepage opened and inspected 2026-11-23.
- **Observation:** compact navigation groups Works/Projects/Products/News/Team/
  Connect; studio narrative foregrounds contextual research and
  multidisciplinary approach; timeline communicates practice evolution.
- **Learn:** concise navigation and a specific, process-led studio story.
- **Do not copy:** their project/product archive, collaborator proof, timeline
  facts, or claims.
- **Evidence:** page content crawl; no browser state testing.
- **Confidence:** high for surfaced text.

## B. Search-only leads (not counted as direct inspection)

### 4. TWJ Interior — https://twjinterior.com/

- **Class:** search-only — search-discovered, not directly inspected.
- **Observation (search result):** visualization-first service, selected-work
  archive, process steps, 2D-to-3D comparison, testimonials and FAQ.
- **Learn:** a visualization service needs a clear distinction between
  concept/render and physical delivery.
- **Do not copy:** no adoption of their claims, visual assets or slider without
  direct inspection and separate rights review.
- **Confidence:** search-snippet only.

### 5. ARSENT — https://www.arsentdesign.com/

- **Class:** search-only — search-discovered, not directly inspected.
- **Observation (search result):** architecture/interior/build/manufacture as
  one studio; dedicated practice pages explain responsibility and handoffs.
- **Learn:** explain exactly who owns design, build and custom-furniture
  production. Critical for Nusa Forma: never claim a single integrated
  delivery chain where intake only allows partner coordination if explicitly
  agreed.
- **Do not copy:** no adoption of their claims, visual assets or delivery
  model without direct inspection and separate rights review.
- **Confidence:** search-snippet only.

### 6. WS Interior Studio — https://www.wsinteriorstudio.com/

- **Class:** search-only — search-discovered, not directly inspected.
- **Observation (search result):** service cards containing generic template
  instruction copy.
- **Learn (anti-pattern):** incomplete/placeholder content undermines trust
  and must not reach final routes.
- **Do not copy:** the placeholder service copy, or any template instruction
  text.
- **Confidence:** search-snippet only.

## C. Adjacent digital-experience / technical references

### 7. H-Studio — FORMA Architecture Studio case study — https://www.h-studio.id/en/case-studies/forma-architecture-studio

- **Class:** directly inspected — case-study page opened and inspected
  2026-11-23. Agency-authored case study, not independently verified
  performance proof.
- **Observation:** structured portfolio/editorial/expertise architecture, core
  pages, 20 routes, reusable components/tokens, SEO structure and media
  loading.
- **Learn:** use project pages for context/story and make route architecture
  intentional.
- **Do not copy:** do not adopt its dark-editorial direction as a design brief
  or its scale.
- **Confidence:** high for surfaced case-study text; performance claims not
  independently verified.

### 8. W3C WCAG 2.2 Recommendation — https://www.w3.org/TR/WCAG22/

- **Class:** authoritative implementation reference — opened 2026-11-23.
- **Governs:** normative accessibility baseline. Keyboard accessibility and
  testable success criteria apply across desktop, tablet and mobile. Use as
  the technical baseline for semantic, operable and perceivable UI.
- **Limit:** conformance still requires testing, not a statement of intent.
- **Do not copy:** n/a (normative reference, not a visual direction).

### 9. Astro routing documentation — https://docs.astro.build/en/guides/routing/

- **Class:** authoritative implementation reference — opened 2026-11-23.
- **Governs:** static pages map to files in `src/pages/`; standard anchors
  navigate; static output can generate routes at build time. Supports a simple
  multi-route static architecture without application backend.
- **Limit:** engineering reference, not a visual direction.

### 10. Astro image documentation — https://docs.astro.build/en/guides/images/

- **Class:** authoritative implementation reference — opened 2026-11-23.
- **Governs:** Astro offers Image/Picture and responsive image processing;
  ordinary native image elements are possible but not processed automatically.
  Supports choosing an image pipeline intentionally and recording
  dimensions/crops/alt/provenance.
- **Limit:** engineering reference, not a visual direction.

### 11. Chrome for Developers — Responsive Design — https://developer.chrome.com/docs/modern-web-guidance/guides/css/responsive-design

- **Class:** authoritative implementation reference — search result reviewed
  2026-11-23 (search-only class for the pack's inspected/search-only split).
- **Governs:** container queries, dynamic viewport units, aspect-ratio
  reservation and fluid typography with bounded `clamp()`; viewport-only
  scaling and unbounded `vw` type are discouraged.
- **Limit:** engineering reference, not a visual direction.

### 12. Chrome for Developers — CSS Layout — https://developer.chrome.com/docs/modern-web-guidance/guides/css/css-layout

- **Class:** authoritative implementation reference — search result reviewed
  2026-11-23 (search-only class for the pack's inspected/search-only split).
- **Governs:** Flexbox for one-dimensional distribution, Grid for
  two-dimensional structure, subgrid for shared tracks, container queries for
  component context. Use only where it simplifies actual composition.
- **Limit:** engineering reference, not a visual direction.

## D. Synthesis — patterns, anti-patterns and design opportunities (from §5C)

- **Adopt:** a crisp route/navigation hierarchy; service descriptions with
  explicit inclusions/exclusions; process stages with named outputs and
  approval points; project storytelling with typology/context and clear image
  captions; low-friction contextual inquiry preparation; reusable layout
  tokens and components; semantic links/buttons and responsive media.
- **Challenge:** generic "premium" studio hero claims, repeated metric strips,
  undifferentiated service-card grids, giant nav taxonomies, fake project
  counters, overbuilt CMS/editorial architecture, ornamental scroll effects
  and conversion overlays.
- **Avoid:** unverified awards/certifications/team credentials/years/metrics/
  testimonials; implying generated visuals are built projects; claiming
  in-house manufacture or turnkey construction; dead contact endpoints;
  placeholder service copy; copied competitor layouts/copy/code/media.
- **Nusa Forma-specific opportunity:** make the distinction between **design**,
  **custom furniture**, and **optional implementation coordination** unusually
  clear; use the two synthetic concepts as labelled demonstrations of thinking
  rather than proof; show how a visitor moves from space problem → relevant
  service → process/decision checkpoint → prepared inquiry.
- **Conversion principle:** primary CTA remains "Konsultasikan Proyek Anda" but
  honestly opens a local-only preparation state, with visible disclosure that
  nothing is sent or saved. No fabricated WhatsApp handoff.
- **Motion principle:** interaction should clarify hierarchy or state; keep
  motion restrained and respect reduced-motion. No carousel/autoplay required.
- **Responsive principle:** treat narrow, medium/tablet and wide layouts as
  designed compositions; reserve image aspect ratios; allow typography to
  scale with readable bounds and content.
- **Reference inspection limitation:** no browser automation, screenshot capture
  or live interaction testing. Page content was inspected via accessible page
  extraction/search; actual sticky/menu/hover/focus/touch/animation/viewport
  states remain NOT_VERIFIED. No claim of browser QA or visual screenshot pass.
- **Asset rights:** none of the reference-site assets may be reused. No asset
  source has yet been approved for Nusa Forma; use original CSS/SVG diagrams
  or generated media with provenance and visible concept disclosure. If
  generated imagery is used, record tool/model if exposed and do not imply
  documentary truth.

## E. Coding reference supplied by operator — implementation-only (from §5D)

- **Inputs:** uploaded `index.html`, `script.js`, `styles.css` (2026-11-23) from
  the NARA Objects furniture microsite. Explicit instruction: use as coding
  reference only; it is not design inspiration.
- **Useful implementation patterns:** semantic page sections and native anchors;
  explicit mobile-menu `aria-expanded` / `aria-controls`, Escape-to-close and
  outside-click close; reduced-motion fallback; FAQ state uses `aria-expanded`,
  `aria-hidden` and `inert`; tabs update content and support arrow/Home/End
  keys; inquiry preview uses `textContent`, validates fields, invalidates
  stale generated summaries on edits and offers clipboard fallback; responsive
  CSS and visible focus styles.
- **Static checks on supplied files:** `node --check script.js` PASS (Node
  v22.16.0); HTML language is `id`; no duplicate IDs; no broken in-page hash
  targets found. Five referenced image files under `assets/` are absent from
  the supplied upload (`hero.webp`, `wardrobe.webp`, `workspace.webp`,
  `credenza.webp`, `pantry.webp`); script also references `joinery-detail.webp`.
  This reference cannot run as supplied without those assets.
- **Risks/limitations:** one-page NARA Objects furniture microsite, not the
  approved nine-route Nusa Forma interior-studio site; brand/title/meta and
  category names are unrelated; its single-page anchor architecture cannot
  satisfy route inventory; CSS contains a long accumulated cascade with
  repeated/overlapping rules and stale FAQ selector families; some progressive
  enhancements rely on IntersectionObserver and CSS transitions; no browser
  interaction or visual QA was possible. It must not be copied wholesale or
  used as art direction.
- **Reuse policy:** selectively adapt proven interaction/semantic patterns;
  rewrite and simplify code around the approved routes and candidate-specific
  design systems; retain dependency-light native HTML/CSS/JS where appropriate.
  Keep implementation modular, typed/validated where useful, with explicit
  interaction states, no stale UI state, reduced-motion and accessible
  fallbacks.
