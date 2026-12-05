# Product tiers — starter / business / custom

**Source:** `kannaryukkei/ai-design-exploration-synthesis` @ `98e061de197cc744e962432dc56fee5b59f39f55`
— `products/starter/PRODUCT_PROFILE.md` (blob `0e7eaa0bc42d…`, 6,483 B),
`products/business/PRODUCT_PROFILE.md` (blob `eb412642a9cd…`, 34,476 B),
`products/custom/PRODUCT_PROFILE.md` (blob `8e31bfd8a203…`, 3,607 B), all re-fetched
verbatim in this rank and imported byte-identical (blob SHAs verified on import).
**Status (CORRECTED, D11):** the Phase 1 ledger entry for D11 did not carry the status
split. The corrected statuses below are the profiles' own words — do not present any
tier as more ready than its profile states.

## The status split (read this first)

| Tier | Profile | Version | Status | What that means |
|---|---|---|---|---|
| Starter | `products/starter/PRODUCT_PROFILE.md` | `0.1.0` | **CURRENT PROVEN PRODUCTION BASELINE** | The only tier proven in production. One-page static-first landing page. |
| Business | `products/business/PRODUCT_PROFILE.md` | (no version stated; §9 draft) | **IN DEVELOPMENT — NOT PRODUCTION-APPROVED** | Multi-page public-site capability. Its 11 production-readiness requirements (§9, listed below) are **unmet**. Do not promise multi-page delivery as an ADES-verified capability, fixed page limits, delivery times, or prices. |
| Custom | `products/custom/PRODUCT_PROFILE.md` | `0.2.0-placeholder` | **FUTURE CAPABILITY — NOT DEVELOPED / NOT PRODUCTION-APPROVED** | Application/integration behaviour. Placeholder only; the 8 capability areas in its "Not yet defined or approved" section do not exist yet. |

Two public offers, three internal profiles (source §2.2): the **Landing Page** offer uses
the `starter` profile; the **Custom Website** offer uses `business` (static-first
multi-page public content) or `custom` (application/integration behaviour). These are
internal delivery classifications, not separate public packages. Do not create a third
Business package or a public add-on catalog.

## Business — the 11 unmet production-readiness requirements (profile §9, verbatim)

The Business profile itself remains draft until all of the following are completed and
reviewed. Passing them is necessary but does not automatically authorize commercial
release; the operator approves production status and commercial terms separately.

1. Three materially different synthetic studio validation projects: corporate/company,
   professional services and product/catalog.
2. Each project has a complete approved PRD, sitemap, page inventory, route map,
   page-level acceptance matrix and documented content/asset provenance. Synthetic
   content must be labelled as demo and must not masquerade as real business proof.
3. Each R1/R2/R3 cycle demonstrates site-level design-system, page-specific art
   direction, navigation, reusable components, representative secondary-page/template
   coverage and cross-page journeys across all three experiments.
4. Every route is directly loadable and has verified internal navigation/link integrity.
5. Every route has rendered narrow, medium and wide QA evidence; tablet coverage is
   also retained in the validation matrix.
6. Page-level SEO, canonical, sitemap and robots behaviour is verified where
   applicable.
7. Interactions and any external handoff are safely tested; no production mutation or
   real customer data is used in smoke tests.
8. The selected project-specific stack works from a clean checkout with a documented
   deployment/staging path; route handling, metadata, sitemap, robots, not-found
   response and reproducibility are tested where applicable.
9. No unresolved material functional, responsive, accessibility, security/privacy,
   content-truth, rights or operational blocker remains. The Security & Deployment
   Standard review is evidenced, with live deployment checks completed only where the
   environment is authorized and available.
10. The universal Core workflow is completed without weakening its gates, creative
    exploration, operator approvals, evidence or handover standards.
11. Validation outcomes, defects, limitations and corrective changes are reviewed;
    only then may the operator approve a new Profile version and production status.

**None of the 11 has been verified as met.** The Nusa Forma business example
(`products/business/examples/nusa-forma-studio/`) was not imported or verified in this
rank — it is not evidence for any item above.

## Classification rule (source §2.2 — the scoping delta)

- **Starter** when the approved brief delivers as: one public page / one primary route,
  one business, one primary audience and conversion goal, mostly static content and
  client-approved facts, frontend interactions with no persistent application data.
  Section count alone does not determine eligibility; page architecture, functionality,
  risk, and maintenance needs do.
- **Business** when the approved scope requires multiple distinct public pages/routes
  with cross-page information architecture, navigation, a shared design system, and
  page-level acceptance. It may be static-first and does not require a backend by
  default. Page count alone does not determine technical complexity, effort, or price.
- **Custom** when the approved solution requires application behaviour: persistent data,
  authentication, roles/permissions, dashboards, business workflows, booking, payment
  processing, private APIs, backend-owned state, or complex integrations.
- A project does **not** require the application profile merely because it has many
  pages, a rich visual system, animation, a static catalog, client-side filtering over
  bundled public data, or an outbound link to a third-party service. Conversely, one
  application-like workflow can require the application profile even when the public
  page count is small.

## Diff vs Muse's `PROJECT_BRIEF.md` (what the profiles add — delta only)

Muse's brief template (§5 Scope, §7 Constraints, §11 Stack decision) records scope,
exclusions, facts, and the stack choice, but has no product-tier concept. The delta the
profiles contribute, kept here and not duplicated into the brief template by this rank:

1. **Eligibility classification** — the starter/business/custom decision rule above,
   including the six Business eligibility checks (§2.3: public primary journey; content
   suppliable without inventing facts; interactions as static/frontend behaviour or
   bounded verified-service links; no unapproved persistent data/roles/transactions;
   hosting/domain/rights statable; finite page/route inventory with page-level criteria).
2. **Scope dimensions for multi-page work** (§4.1: distinct page types and unique
   layouts, route count, IA depth, design exploration, content readiness, forms/embeds,
   SEO migration, browser/device support, deployment/integrations) and the material-change
   rule (§4.2: any route/page-type/audience/journey/layout/content/interaction/language/
   compliance change needs impact assessment + revised PRD + fresh operator approval).
3. **Multi-page R1–R3 overlay** (§5.7): R1 adds a site-wide experience thesis plus ≥1
   representative secondary-page preview per concept; R2 adds the sitemap/route-to-template
   map, shared design-system spec + component inventory, a designed/rendered page for
   every distinct template, global shell states, page-specific art direction, ≥1
   demonstrated cross-page journey, and responsive intent at narrow/medium/wide; R3
   evaluates the complete experience system including route coverage — "Missing route
   coverage or a visually coherent homepage attached to an incoherent secondary-page
   system is a material acceptance gap."
4. **Page/content patterns** (§3: home, about, services, products/catalog, industries,
   portfolio, insights, locations, FAQ, contact/inquiry, legal) — each page needs a
   defined audience need, purpose, key content, primary action (or an explicit no-action
   rationale), route, shared-shell relationship, and acceptance criteria. The list does
   not promise a CMS, authoring interface, inventory, search, booking engine, or other
   application feature.
5. **Commercial boundary** (§4.3, starter §8): price from the approved complete scope
   and assessed effort/risk, not a fixed multiplier or page-count formula; no fixed page
   limit, delivery time, or price is established by any profile. Starter's commercial
   reference (IDR 1,500,000 base offer) is operator-managed, not a technical acceptance
   criterion — confirm price, capacity, scope, and written quotation before each client
   commitment. Anything beyond the one-page boundary is reassessed under the Custom
   Website offer; never preserve the Landing Page price by silently absorbing scope.
6. **Acceptance criteria** (starter §6, 8 items; business §8 matrix): rendered page
   implements the approved PRD and primary visitor task; facts accurate or explicitly
   unresolved/omitted; coherent art direction at mobile/tablet/desktop; every visible
   in-scope link/button/menu/CTA/interaction works or is explicitly marked
   unavailable/simulated; images load with alt text and documented rights; no material
   responsive overflow, blocking runtime error, or critical accessibility issue without
   a recorded exception; handover identifies repo/commit, requirements, limitations,
   ownership, hosting/domain, and recurring costs; Security Standard controls applied
   proportionately.
7. **Custom's "not yet defined" list** (8 items): approved reference architecture and
   stack; application intake/requirements model; data model, migrations, API contracts,
   integration conventions; auth/authorization/tenant-isolation strategy; project threat
   model + ASVS 5.0.0 mapping + backup/restore/incident architecture; unit/integration/
   E2E/security/regression test strategy; staging/production/monitoring/maintenance
   boundaries; representative E2E pilot applications with acceptance evidence.

**Not imported:** the source's `core/ADES_SECURITY_AND_DEPLOYMENT_STANDARD.md` (referenced
by all three profiles) — Muse has no equivalent file; the profiles' security references
are recorded here as pointers, not as adopted requirements.

## Labelling oddity (preserved verbatim)

The business profile's H1 reads **"ADES Custom Website — Multi-Page Public Site
Delivery Profile"** (not "Business"). That is the file's own heading, preserved verbatim
on import. Its Profile ID is `business`; do not "fix" the H1 by renaming the file's
subject — record the oddity wherever the profile is cited.

## Examples

- Starter example: `products/starter/examples/nara-objects/` — the NARA Objects site,
  imported in this rank as the React/Vite kit's `test:starter` fixture (see
  `kits/react-vite/IMPORT_NOTE.md`). It is a test fixture, not a Muse product example.
- Business example: `products/business/examples/nusa-forma-studio/` — **not imported**,
  not verified in this rank. The kit's workflow audits it; that audit was not run here.
- Custom: no examples directory exists in the source. None imported.
