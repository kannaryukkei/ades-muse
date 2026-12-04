# ADES Reference Intelligence — Operating Rules

**Version:** 1.0.0 · **Date:** 2026-12-04  
**Purpose:** Turn the upgraded 80-resource catalogue and 20 business-site audits into practical ADES research behavior.

## One reference system, three evidence classes

| Class | What it proves | What it does not prove | Eligible ADES use |
|---|---|---|---|
| A — Rendered/interaction-inspected website | Visible layout at specified viewport/state; tested interaction in stated environment | Universal effectiveness, conversion uplift, rights to reuse | Pattern library only when screenshots, measurements and test evidence exist |
| B — Live page/source text and navigation | Published offer, product/service facts, information labels, page routes and stated policies at checked date | Visual hierarchy, responsiveness, accessibility, real inventory or transaction completion | Commercial/content/IA research; label extracted-DOM limitations |
| C — Tool/product/repository/terms | Product purpose, available features, current service status and specific licence/plan evidence inspected | That it improves generated websites, is right for every project, or can be installed safely without project checks | Supporting resource catalogue; use only for a stated project need |

## Owner-supplied benchmark files

Owner-supplied HTML such as Pangkas Senja v41 and Arunika Barbershop is a separate cross-cutting benchmark class; it is not automatically one of the three category references and it is not a licence grant.

- Preserve a SHA-256 fingerprint, byte size, line count, upload date and inspection status for each supplied source.
- Source inspection can establish what HTML/CSS/JavaScript declares and implements. It cannot establish rendered appearance, responsive behavior, interaction timing, accessibility or conversion outcome.
- Only call a source **RENDERED** or a behavior **VERIFIED** after the exact source copy has been rendered/driven and the evidence is retained. Do not transfer verification from an older comparator build when the file fingerprint is unknown.
- Extract principles with a use condition, non-use condition and relevant counterexample. High owner ratings are preference evidence, not universal proof.
- Compare owner benchmarks by their strengths. A creative benchmark and commercial-flow benchmark may be complementary; do not average them into one generic template.
- Do not commit embedded media, fonts, scripts or vendor payloads to the reference-learning layer. Store extracted principles and provenance; independently source/license assets for each client.

## How ADES consumes the catalogue

1. Start with the approved brief and visitor task. Do not load the entire catalogue by default.
2. Pick up to a small number of references that answer explicit research questions: visual territory, visitor flow, typography, colour, media rights, icon system, motion, or presentation.
3. Use one source for one job. Do not collect five overlapping generators for the same design decision.
4. Inspect primary sources directly. Galleries and directories are search leads, not finished evidence.
5. Record the exact page, flow, viewport/device, date, browser/tool, observation and verification status.
6. Separate observation from interpretation and recommendation.
7. Never treat a gallery shot as a launched product or operating business unless its real destination is opened.
8. Do not copy distinctive brand expression, assets, layouts or code from a reference.
9. Check individual licences, creator rights, attribution and model/property releases.
10. Keep all unverified claims out of contracts as facts; state limitations instead.

## When a resource may become Core

A resource can be added to the **Core tooling index** only when all are true:
- solves a recurring ADES task that cannot be handled adequately by current Core tools or browser-native features;
- the exact current source, maintainer, release and licence are verified;
- the tool's output or runtime has demonstrated value on an actual ADES brief;
- it does not duplicate an existing Core capability;
- price, privacy, account dependency, maintenance and portability costs are acceptable;
- a fallback/removal path exists;
- evidence and operator decision are recorded.

A **Core reference** is different from a Core dependency. The 80-resource catalogue and 20 business-site audits are Core research references; they do not require agents to install, subscribe to or cite every listed source.

## Business-site reference protocol

For any of the 20 sites:
- Recheck dynamic facts before reuse: prices, opening hours, shipping/coverage, availability, staff, guarantees, policies, booking channels and live contact details.
- Record whether the source is homepage, product/menu/location/policy/booking page, and how it links to the primary task.
- Don't compare unlike prices (for example, lunch vs dinner, single room vs suite, rate vs average, labour vs parts).
- Don't call a form/booking widget functional until a real test is completed or the evidence source is explicitly labelled NOT_VERIFIED.
- Don't call duplicate text a visible layout issue without responsive renders.
- A text-only source can produce content and IA lessons, but not a visually measured pattern.

## Evidence status vocabulary

- VERIFIED — directly tested or inspected with the evidence type stated.
- SOURCE-INSPECTED — official page/repository/terms opened; no transaction or rendered QA necessarily occurred.
- REPORTED — old reference note or owner statement; not independently refreshed.
- INFERRED — interpretation based on observed facts; not a direct observation.
- NOT_VERIFIED — access, rendering, rights, state or behavior could not be confirmed.
- STALE — dynamic content checked previously but no longer current.
- REPLACED / REDIRECTED — original product/URL now points elsewhere or has merged.
- HOLD — insufficient identity, access, rights or maintenance evidence for recommendation.
- REJECT — evidence shows unsuitable, unsafe, legally incompatible or discontinued.

Never collapse these into a single score.

## Quality-learning rule

An observation only becomes a reusable principle after:
1. it is described at a level that generalizes beyond one brand;
2. the source and relevant counterexample are recorded;
3. the principle states when to use and when not to use it;
4. any operational claim has an evidence/QA test;
5. it is tested on at least one materially different client/brief before being called broadly validated.

A high rating on one project is not sufficient proof of a universal rule.


## Rendered capture of the 20-business reference set

The page-level capture manifest is `business-site-render-manifest-2026-12-04.json`; the bounded runner is `scripts/capture-business-reference-set.mjs`. After installing the pinned lockfile dependencies, run:

```sh
node scripts/capture-business-reference-set.mjs
```

The runner processes the 20 public routes in groups of five using `scripts/reference-inspector.mjs --render`. It captures 1440×1000 and 390×844, screenshots, DOM-derived page facts and rule-based pattern observations. Output is under `artifacts/business-reference-render/2026-12-04/`.

This snapshot does not submit forms, bookings, payments or checkouts; it does not test every route/state, establish rights to any media, or prove accessibility conformance. A challenge/interstitial, HTTP error or inaccessible route remains NOT VERIFIED. Before a site becomes a visual pattern source, a human must inspect the actual screenshots and relevant source/interaction evidence. The capture runner never auto-generates STEAL / AVOID / BAN or promotes patterns. The first completed visual review is `business-site-render-review-2026-12-04.md`; it records every site, viewport result, overlay/challenge state, actual first-screen observations, two mobile overflow findings and a pending pattern-candidate list. Use this as the human-reviewed interpretation layer for the run artifact.


## Business-pattern knowledge bank

`business-pattern-knowledge.md` and `.json` contain 14 generalized business-design rules extracted from the 20-site evidence set. They cover service intake, service propositions, menus, product matching, merchandising, location visits, fulfilment, pricing context, hospitality offers, operations, trust, editorial navigation, overlays and responsive overflow. Select only rules relevant to the approved task and translate acceptance tests into client QA where practical.

These are **CORE REFERENCE RULES**, not canonical render-measured data/patterns records. They grant no asset rights, prove no conversion performance and do not bypass source-specific pattern verification.
