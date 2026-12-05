# ADES Custom Website — Multi-Page Public Site Delivery Profile

**Audience: AI Lead / production owner.** This is an internal delivery profile for the multi-page public-website capability within the single **Custom Website** commercial offer. It is not a separately marketed Business package or independent price tier. The operator-facing offer summary belongs in the Core README.

- **Profile ID:** `business` (internal capability identifier retained for project/tool compatibility)
- **Profile version:** `0.5.0-draft`
- **Status:** IN DEVELOPMENT — NOT PRODUCTION-APPROVED / NOT AVAILABLE FOR VERIFIED COMMERCIAL COMMITMENTS
- **Product class:** Static-first, multi-page public website capability under the Custom Website offer
- **Core dependency:** One exact, approved ADES Core revision recorded in the active Project Brief
- **Replaces:** `0.4.0-draft`

## 1. Product promise and boundary

**Business design benchmark:** At end-of-G3/G4, the Lead may evaluate the candidate against [Nusa Forma Studio AI Design & Implementation Philosophy](examples/nusa-forma-studio/AI_DESIGN_PHILOSOPHY.md). This benchmark teaches why design and interaction decisions are made and how those principles are expressed in code. It is not a visual template, a pre-coding dependency, or a requirement to reuse its stack, identity, layouts or components.

Produce a coherent public website in which multiple pages work as one visitor-facing system: clear information architecture, page-specific content, consistent but purposeful art direction, shared navigation and reusable design/implementation patterns.

This profile describes a **public information and marketing website** capability, not a custom business application. It is used only when the public offer is Custom Website and the approved scope requires multiple public pages/routes or a site-wide information architecture beyond one Landing Page. Page count alone does not determine technical complexity, effort or price. A multi-page site may remain entirely static; do not add a backend, database, CMS or framework unless an approved requirement justifies it.

The Core Guide owns universal ADES workflow, creative standards, governance, gates and evidence requirements. This Profile adds only Business-specific eligibility, scope, capability boundaries and acceptance requirements. It does not replace or weaken the Core. Apply the universal [ADES Security & Deployment Standard](../../core/ADES_SECURITY_AND_DEPLOYMENT_STANDARD.md) proportionately to the selected project architecture and hosting platform.

## 2. Eligibility and project classification

### 2.1 Suitable Business outcomes

A project is a candidate when its primary purpose is to publish and organize public information, establish trust, explain offers and help visitors take a defined next step. Typical examples include:
- Corporate / company profile and organization websites.
- Professional services and agency websites.
- Product, service or catalog presentation websites.
- Public portfolio, project, case-study or editorial/insight websites.
- Multi-location or multi-department information websites when content and interactions remain public and bounded.

These are page/content patterns, not guaranteed templates or a fixed package.

### 2.2 Internal delivery classification — not separate public packages

- **Landing Page offer / `starter` profile:** one public page and one primary route for one main audience/visitor goal. Multiple sections on that page remain within this profile when the approved scope and functionality fit.
- **Custom Website offer / `business` profile:** multiple distinct public pages/routes with cross-page information architecture, navigation, shared design system and page-level acceptance. This may be static-first and does not require a backend by default.
- **Custom Website offer / `custom` profile:** requirements whose primary behaviour is an application workflow or private/persistent state, such as user accounts, role-specific access, dashboards, transactional records, inventory mutation, booking/payment processing or custom business operations.

These are internal delivery classifications under two public offers. A project does not require the application profile merely because it has many pages, a rich visual system, animation, a static catalog, client-side filtering over bundled public data, or an outbound link to a third-party service. Conversely, one application-like workflow can require the application profile even when the public page count is small.

If a bounded third-party integration can be safely delivered without ADES owning an application backend, include its interface, ownership, security, failure states, acceptance, price and recurring costs in the Custom Website project's unified scope and quotation. Do not sell it from a public add-on menu. If its behaviour or operational responsibility exceeds the approved profile, pause and reassess feasibility, scope and quotation before commitment.

### 2.3 Eligibility checks

Business is eligible only when all are true:
1. The primary visitor journey is public and can be described without authenticated user state.
2. Required content can be supplied, approved or responsibly researched without inventing business facts.
3. Required interactions can be implemented as static/frontend behaviour or as clearly bounded links/forms to an independently operated, verified service.
4. No unapproved persistent data, private records, role permissions or business transaction processing is required.
5. Hosting, deployment, domain, asset rights, third-party services and ongoing ownership can be stated clearly.
6. The project can be delivered and accepted against a finite page/route inventory and page-level criteria.

If any condition cannot be established, mark it unresolved and keep the affected scope out of the quote until clarified.

## 3. Supported page and content patterns

The approved PRD may combine or omit patterns according to visitor needs. Supported starting patterns include:
- Home / overview.
- About / company / team / credentials.
- Services / solutions / service detail.
- Products / catalog / product detail (public presentation only).
- Industries / audiences / use cases.
- Portfolio / projects / case studies.
- Insights / articles / editorial index and detail.
- Locations / branches / public contact details.
- FAQ / resources.
- Contact / inquiry information and bounded inquiry handoff.
- Legal / privacy / terms pages when supplied and approved by the client.

Each page must have a defined audience need, purpose, key content, primary action (or an explicit no-action rationale), route, shared-shell relationship and acceptance criteria. Repeated page patterns may use reusable templates, but content and visual hierarchy must remain appropriate to each page's purpose.

This list does not promise a CMS, article authoring interface, product inventory, search service, booking engine or other application feature.

## 4. Scope and complexity control

### 4.1 Scope dimensions

Assess and record the combined effort and risk of:
- Number of distinct page types and unique layouts, not only total URLs.
- Total route count, content volume, content variation and localization.
- Information architecture depth, navigation groups and cross-page journeys.
- Design exploration, bespoke art direction, responsive states and interaction complexity.
- Content readiness, factual verification, copy editing and asset creation/rights.
- Forms, embeds, maps, search/filter behaviour and third-party handoffs.
- SEO migration, redirects, structured data and existing-site constraints.
- Browser/device support, accessibility needs and performance constraints.
- Deployment environment, integrations, client review cycles and handover/maintenance expectations.

Do not infer a fixed page limit, delivery time or price from this Profile. A route/page inventory and complexity assessment are required before quotation.

### 4.2 Change control

The approved PRD must enumerate included routes, page types, shared components, content responsibilities, interactions, integrations, languages, SEO/migration work, deliverables and exclusions.

A change is material when it adds or changes a route/page type, audience or primary journey; introduces a unique layout or substantial content set; changes an interaction or integration; adds language, migration or compliance requirements; changes asset/copy responsibility; or increases security, privacy, operational or maintenance obligations.

Material changes require impact assessment and a revised PRD with fresh operator approval before affected work proceeds. Do not silently absorb new pages, features, content production or client revisions.

### 4.3 Commercial boundary

This internal profile informs the scope and effort estimate for the **Custom Website** offer; it is not quoted or marketed as a separate Business tier. Price from the approved complete project scope and assessed effort/risk, not a fixed multiplier of Landing Page or a page-count-only formula. Account for discovery, distinct page templates, information architecture, design/content effort, asset readiness, interaction/integration risk, QA coverage, deployment/handover and direct or recurring third-party/maintenance costs. Include any agreed optional work within the same project quotation; do not imply deep business strategy, brand strategy, full marketing consulting, unlimited copywriting, CMS operations or ongoing maintenance.

The Core's Pricing Intelligence protocol governs initial estimates, discovery-based quotations, change approval and post-project reconciliation. This profile does not establish a price, margin, rate card, delivery timeline or commercial terms. Confirm capability readiness, current costs, capacity and written quotation before any client commitment.

## 5. Architecture and supported capability direction

### 5.1 Default architecture

- Static-first, multi-page public website.
- Explicit route/page inventory and predictable route structure.
- Shared site shell: header, navigation, footer and common layout primitives.
- Reusable design tokens and components with page-specific composition.
- Page-level content model and page-specific metadata.
- Internal links that resolve to the intended local route or approved external destination.
- Not-found behaviour appropriate to the chosen hosting/build architecture.
- Reproducible local run and production build where a build tool is used.

Select the simplest architecture that satisfies approved requirements and best serves the approved design, content, interaction, performance, accessibility, maintainability and delivery constraints. ADES is technology-agnostic: the implementation may use any suitable combination of languages, frameworks, templating systems, styling tools, libraries, CMSs or build tooling. Examples may include plain HTML/CSS/JavaScript, Laravel with Blade and Tailwind, PHP, Node.js, static-site generators, React, Vue, Astro or other appropriate combinations. These are options, not an approved or exhaustive stack list. Choose per project; do not force a house stack, dedicated product engine or framework. Avoid backend/database dependencies when approved public-content requirements do not need them. Record the selected stack and its rationale in the active Brief.

### 5.2 Navigation and experience

- Shared navigation reflects the approved information architecture.
- Every route is reachable through an intentional visitor path or has a documented reason for being unlinked.
- Current-page/active navigation states are accurate where used.
- Mobile navigation supports keyboard, pointer and touch interaction, clear focus and appropriate expanded/collapsed state.
- Shared shell consistency must not flatten page-specific hierarchy or force identical layouts where page purposes differ.
- Cross-page journeys, calls to action, breadcrumbs and related-content links are planned where they materially help visitors.

### 5.3 Content, assets and interactions

- Client-provided business facts remain the authority unless a fact is independently verified and its source recorded.
- Distinguish verified facts, client-supplied claims, assumptions, recommendations and synthetic/demo content.
- Every material image/media asset has recorded source, rights/provenance, attribution/restrictions and intended role.
- Forms, booking, payment and other external actions may only be represented as functional when connected to a verified, authorized destination and tested safely.
- Static forms, client-side search/filter, accordions, tabs and other bounded frontend interactions are eligible when their data and behaviour do not require private persistence or application workflows.
- Never imply that a local-only form or visual mockup transmits, stores or processes a real submission.

### 5.4 SEO and discoverability

Where applicable to the site and deployment:
- Unique, accurate title and meta description per indexable route.
- Correct canonical URL strategy; no accidental duplicate canonicals.
- Sensible heading hierarchy and semantic page landmarks.
- Crawlable internal links and meaningful link text.
- Sitemap containing intended canonical public routes.
- Robots directives consistent with the release/indexing intent.
- Appropriate not-found response/status and noindex treatment for non-public or preview routes.
- Open Graph/social metadata where included in scope.
- Structured data only when factual, relevant and supportable.

SEO implementation is technical hygiene, not a ranking guarantee or a substitute for an SEO/marketing engagement.

 
### 5.5 Multi-page information architecture and experience model

Before R1, the Lead translates the approved PRD into one coherent, frozen website information architecture. This is a product-specific elaboration of the universal PRD and Research Pack, not a second PRD or a new approval gate.

The project must maintain these linked views in the website project repository (or in the active Brief when concise enough):
1. **Sitemap:** all approved public routes, hierarchy, parent/child relationships and intended indexability.
2. **Page inventory:** one row per route with route/path, page type/template, page purpose, audience question, key content/proof, primary action, content owner/readiness, metadata needs and acceptance criteria.
3. **Page-type matrix:** distinct page templates and their reusable sections/components; identify which routes share a template and what remains unique.
4. **Navigation model:** primary/secondary/footer navigation, grouping, labels, active states, breadcrumbs where useful, mobile behaviour and intentional orphan/utility routes.
5. **Cross-page journey map:** at least the primary visitor journey, showing entry page, questions answered, proof encountered, internal transitions and final action/destination. Add secondary journeys when the PRD requires them.
6. **Content and proof map:** source/owner/status for material facts, claims, testimonials, credentials, product details and media on each route. Mark unknowns; never fabricate proof.
7. **Responsive experience matrix:** route/page type × narrow/medium/wide viewport, noting meaningful changes to order, hierarchy, navigation, crop, controls and content priority.

The route inventory is the single route-level scope reference. Sitemap, navigation, page designs, implementation routes and QA evidence must reconcile to it. Record the frozen sitemap, page inventory, navigation model, journey map, assumptions and unresolved items in the approved PRD/Brief §3 and §5; supporting diagrams/tables may live in the project repository. Do not create a separate Core process document or duplicate project state.

### 5.6 Shared design system with page-specific art direction

Design the website as a recognizable family of pages, not as repeated copies of one layout.

The R2 design-system specification must define, at minimum:
- **Foundations:** typography roles and scale, colour roles and contrast, spacing scale, grid/container widths, breakpoints, radius, borders, elevation/surfaces, icon style and motion principles.
- **Global shell:** header, navigation, mobile menu, footer, shared announcement/utility areas when required, page container and global interaction/focus behaviour.
- **Component inventory:** component name, purpose, variants, states, responsive behaviour, content constraints and routes/page types using it.
- **Page templates:** template purpose, composition rules, reusable sections and permitted variation for each distinct page type.
- **Content patterns:** headings, intros, proof, feature/service lists, product cards, case-study details, article metadata, FAQs, contact blocks and CTAs where relevant.
- **Accessibility/performance rules:** semantic expectations, keyboard/focus, target sizing, contrast, reduced-motion, media behaviour and loading/fallback expectations.

Specify tokens by semantic role rather than relying only on raw values (for example, text-primary, surface-raised, action-primary, content-max-width). A token set is a coherent implementation/design contract, not an instruction to make every page visually uniform.

For each route, document its page-specific art direction: purpose, hierarchy, opening composition, narrative sequence, distinctive visual/media moment, proof placement, interaction signature and primary action. Reuse components when they improve comprehension and consistency; adapt or create a bespoke composition when the page's content or visitor task needs it. Do not force every route into identical hero, card-grid or section sequences.

### 5.7 Multi-page creative exploration and synthesis overlay (R1–R3)

The universal ADES Guide remains authoritative for R1/R2/R3 sequence, author isolation, three materially distinct concepts, post-R1 visual north-star, same-author synthesis, evaluator independence and operator approval. This Business overlay adds site-level coverage; it does not replace the universal phases, change roster/mode rules or require three complete production websites.

**R1 — three divergent website-system concepts**
- Retain the universal requirement for exactly three materially distinct, browser-ready homepage concepts per assigned author.
- Each concept must also communicate a distinct site-wide experience thesis: navigation model, shared visual language, page rhythm, component character, responsive principles and cross-page journey.
- Extend each concept artifact with at least one representative secondary-page preview selected from the approved page inventory. Choose a page that exposes a materially different content structure or visitor task (for example service detail, product detail, case study or article detail); if the site has no meaningful secondary type, document why.
- The homepage and secondary-page preview must demonstrably belong to the same concept system while showing page-specific hierarchy. A colour/font swap or a generic secondary-page shell is insufficient.
- Include a compact comparison across the three concepts: thesis, homepage composition, secondary-page treatment, navigation, design language, component patterns, media/storytelling, cross-page journey and responsive risks.
- Do not build every route or a complete production design system in R1. Preserve divergence and keep effort proportional.

**R2 — one coherent multi-page design direction**
The same author synthesizes its own three R1 concepts into one browser-ready final candidate and a site-level design contract. In addition to the universal R2 requirements, the frozen package must contain:
- The approved sitemap/page inventory and route-to-template mapping.
- A shared design-system specification and component inventory.
- A representative designed/rendered page for every distinct page template in the approved inventory, not merely a second homepage.
- Global shell states and navigation behaviour, including mobile menu and current-page indication where relevant.
- Page-specific art direction and content hierarchy for each distinct template.
- At least one demonstrated cross-page visitor journey with working local navigation between representative pages and the intended final action state.
- Responsive design intent for the representative templates at narrow, medium and wide sizes; composition changes must be intentional, not merely a desktop layout stacked.
- A list of deliberate exceptions where a page does not use a shared pattern, with rationale.

R2 need not design every route independently when several routes genuinely share a template. It must, however, account for every approved route through the route-to-template map and representative template coverage. No approved route may be left without a design/content structure.

**R3 — evaluate the complete experience system**
The frozen comparable evidence pack must allow evaluators to assess more than the homepage. Include, for each candidate:
- Same homepage and representative secondary-page template renders.
- Sitemap/page inventory and route-to-template map.
- Shared design-system foundations and component examples.
- Navigation states and cross-page journey evidence.
- Responsive evidence for representative templates at comparable narrow, medium and wide viewports.
- Candidate source/preview, provenance and known limitations.

Evaluate IA clarity, page-type coverage, system coherence, page-specific distinction, component reuse quality, navigation discoverability, cross-page journey continuity, responsive behaviour and the universal Core creative/experience criteria. Missing route coverage or a visually coherent homepage attached to an incoherent secondary-page system is a material acceptance gap. Preserve all universal R3 independence, sealed-submission, dissent, governance and operator-approval rules.

**Evidence and freeze:** identify the exact candidate commit/artifact and route/template represented by every screenshot. A single screenshot cannot prove a whole multi-page system. Browser inspection is required where available; otherwise affected visual/interaction claims remain NOT_VERIFIED with the exact limitation.

### 5.8 Implementation technology selection

The Product Profile defines the website outcome, capability boundaries and acceptance—not a proprietary implementation engine. The Lead assesses the approved requirements and selects the most effective project-specific toolchain. The stack may differ between Business projects, including combinations such as Laravel + Blade + Tailwind or a static HTML/CSS/JavaScript implementation, when justified by the requirements and operating constraints.

Evaluate the chosen approach against design freedom, content modelling, route and navigation needs, interaction behaviour, accessibility, performance, SEO, security, deployment environment, maintainability, operator/client ownership and total delivery cost. Prefer proven, boring tools when they meet the need; do not add a framework, backend, database, abstraction layer or custom generator merely for architectural uniformity. No Business-specific engine is required or prescribed. Any reusable implementation aid must earn its place through demonstrated improvement in client-visible quality, delivery efficiency or verified reliability, and must remain optional unless separately approved as a Core requirement.

## 6. Intake and Project Brief requirements

Use the existing universal Client Intake and the single active Project Brief. Do not create a Business-only intake form or a second project-state document.

During progressive discovery, the Lead must obtain or explicitly mark unresolved:
- Business goal, primary audience, visitor tasks and conversion actions.
- Proposed sitemap/page inventory, page purpose, unique page types and content owner for each.
- Navigation groups, hierarchy, cross-page journeys and priority routes.
- Required languages, localization ownership and content variants.
- Content readiness per page: approved, client-supplied, research required, draft required or unavailable.
- Factual claims, credentials, prices, product/service details and evidence/approval owner.
- Required media/assets per page, source/rights and who supplies or creates them.
- Interactions per page, states, data source, destination, persistence requirement and failure/success behaviour.
- Existing site/domain, current URLs, migration/redirect requirements and SEO baseline when relevant.
- Hosting/deployment owner, analytics/Search Console, third-party services and recurring costs.
- Browser/device/accessibility/performance constraints, privacy/compliance and maintenance expectations.

Record the selected Product Profile ID/version/path and exact Core commit in Brief §1. Record sitemap, route inventory, page purpose/content, interactions, navigation, in/out of scope and page-level acceptance in Brief §3. Record gate decisions, route-by-route evidence, QA limitations and handover in the existing Brief sections. The Brief remains the only active project-state record.

## 7. Required deliverables

For an approved Business project, the scoped handover should include:
- Approved PRD and versioned page/route inventory.
- Information architecture / sitemap and navigation model.
- Three distinct R1 website-system concepts (homepage plus a representative secondary-page preview per concept) and the approved R2/R3 direction under the universal Core process.
- Frozen sitemap, page inventory, route-to-template map, navigation model and cross-page visitor journey.
- Shared design-system specification, component inventory and global shell states.
- Page-specific art direction and representative designed/rendered coverage for every distinct page template.
- Complete approved public routes and in-scope interactions.
- Page-level content and metadata implementation.
- Route/link/asset/SEO verification evidence appropriate to the agreed architecture.
- Responsive browser evidence for every route at narrow, medium and wide viewports; tablet coverage is included in the Business validation baseline.
- Build/run instructions, selected project-specific stack and rationale, and clean-checkout verification where applicable.
- Reproducible production output and architecture-appropriate route/discovery/not-found behaviour when applicable.
- Deployment/staging instructions, ownership boundaries and release status.
- Known limitations, exclusions, third-party dependencies and maintenance responsibilities.

A deliverable is not complete merely because a homepage exists or a build command succeeds.

## 8. Business acceptance matrix

Acceptance is assessed against the approved PRD and every route. Mark claims PASS only with evidence; otherwise use FAIL, NOT_VERIFIED, BLOCKED or NOT_APPLICABLE with a reason.

| Area | Minimum acceptance evidence |
|---|---|
| Scope and content | Every approved route exists; page purpose/content and required visitor task match its page-level criteria; unsupported facts are not invented |
| Information architecture | Sitemap, route map and navigation agree; important pages have intentional visitor paths |
| Shared experience | Header, navigation, footer, semantic design tokens and reusable components behave consistently; page-specific hierarchy remains appropriate |
| Design-system coverage | Foundations, global shell, component variants/states, page templates and responsive rules are documented and reflected in rendered pages |
| Template coverage | Every approved route maps to a page template; every distinct template has a representative designed/rendered page and page-specific art direction |
| Cross-page experience | Navigation states and at least one approved visitor journey work across representative routes and reach the intended final action state |
| Route integrity | Direct navigation to each route loads the intended page; not-found behaviour is correct for the architecture |
| Internal links | Every in-scope internal link resolves to the intended route; no placeholder `#` links or unintended broken destinations |
| Interactions | Every visible in-scope control works; menu, keyboard/focus, form validation and external handoff states are tested as applicable |
| Responsive | Every route is inspected at agreed narrow, medium and wide viewports; no unintended horizontal overflow or unusable navigation |
| Accessibility | Semantic structure, keyboard operation, focus visibility, labels/names, contrast and automated findings reviewed; automated checks do not replace human review |
| Assets | Required assets load; alt text is appropriate; provenance, rights and responsive crops are recorded |
| Page SEO | Unique page titles/descriptions, canonical strategy, headings and indexability directives are checked per applicable route |
| Site discovery | Sitemap/robots behaviour is checked where applicable against the intended deployment origin and release state |
| Runtime/build | No material console/page errors, failed required assets or build blockers; clean-checkout run/build is reproducible; route handling, generated/rendered pages, metadata, sitemap, robots and not-found behaviour are verified as applicable to the selected architecture |
| Security & deployment | Applicable Security Standard controls for source, dependencies, public build artifacts, third-party scripts, hosting headers and account/deployment ownership are reviewed; live TLS, canonical redirects, DNS and response headers are verified only against an authorized deployed environment |
| Primary journeys | At least one representative end-to-end public visitor journey is walked through in a real browser, including relevant cross-page navigation and final action |
| Handover | Repository, exact commit, runbook, deployment ownership, dependencies, known limitations and release authorization are recorded |

## 9. Production-readiness requirements for the ADES Business capability

The Business Product Profile itself remains draft until all of the following are completed and reviewed:
1. Three materially different synthetic studio validation projects: corporate/company, professional services and product/catalog.
2. Each project has a complete approved PRD, sitemap, page inventory, route map, page-level acceptance matrix and documented content/asset provenance. Synthetic content must be labelled as demo and must not masquerade as real business proof.
3. Each R1/R2/R3 cycle demonstrates site-level design-system, page-specific art direction, navigation, reusable components, representative secondary-page/template coverage and cross-page journeys across all three experiments.
4. Every route is directly loadable and has verified internal navigation/link integrity.
5. Every route has rendered narrow, medium and wide QA evidence; tablet coverage is also retained in the validation matrix.
6. Page-level SEO, canonical, sitemap and robots behaviour is verified where applicable.
7. Interactions and any external handoff are safely tested; no production mutation or real customer data is used in smoke tests.
8. The selected project-specific stack works from a clean checkout with a documented deployment/staging path; route handling, metadata, sitemap, robots, not-found response and reproducibility are tested where applicable.
9. No unresolved material functional, responsive, accessibility, security/privacy, content-truth, rights or operational blocker remains. The Security & Deployment Standard review is evidenced, with live deployment checks completed only where the environment is authorized and available.
10. The universal Core workflow is completed without weakening its gates, creative exploration, operator approvals, evidence or handover standards.
11. Validation outcomes, defects, limitations and corrective changes are reviewed; only then may the operator approve a new Profile version and production status.

Passing these experiments is necessary but does not automatically authorize commercial release. The operator approves the production status and any commercial terms separately.

## 10. Explicit exclusions and reclassification triggers

Not included by default:
- CMS installation, editorial authoring, content administration or ongoing publishing operations.
- Authentication, authorization, member/private areas, user accounts or role-based permissions.
- Persistent user/customer data, application database, inventory or order management.
- Booking, scheduling, payment processing, checkout or transactional workflows owned by ADES.
- Custom APIs, backend services, business automation or complex integrations.
- Multi-tenant SaaS/WaaS provisioning, billing, tenant isolation, hosting operations or service-level commitments.
- Ongoing SEO campaigns, analytics interpretation, marketing strategy, brand strategy or full business consulting.
- Unlimited copywriting, translation, photography, illustration or asset licensing.
- Hosting, domain, paid third-party services, maintenance or support unless separately quoted and authorized.

A requested feature is assessed by its behaviour, data, security, ownership and operational implications—not its label. Switch from the `business` to the `custom` internal delivery profile when the approved outcome requires application state, private access, transactional processing or ADES-owned backend behaviour. A CMS or bounded third-party integration must have explicit ownership, security, failure states and acceptance; scope and price it transparently within the same Custom Website project quotation rather than presenting it as a public add-on.

## 11. Current release status

This Profile defines an internal multi-page public-website capability within the Custom Website offer; it does **not** prove that capability is production-ready. No dedicated Business Engine is required. Until the validation in §9 is completed and the operator approves the resulting Profile version:
- The `business` delivery capability remains **IN DEVELOPMENT — NOT PRODUCTION-APPROVED**.
- Do not promise multi-page delivery as an ADES-verified capability, fixed page limits, delivery times or prices.
- Landing Page (`starter`) remains the separate proven one-page offer and its scope/quality floor is unchanged.
- The public Custom Website offer does not automatically authorize application/backend capability; that requires the separate `custom` profile's readiness, project-specific feasibility and operator approval.
