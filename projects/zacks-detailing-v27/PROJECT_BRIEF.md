# ADES Project Brief — Zacks Detailing (v2.7 experiment)

**Status:** REVIEW_REQUIRED — brief draft only; no Visual Contract or site build is approved yet.  
**Purpose:** Test ADES v2.7 on a real local-service context that differs from the frozen Roda Pagi and the barbershop benchmarks. This is a concept/QA build until the operator verifies the outstanding business facts.  
**Evidence labels:** USER-PROVIDED / INFERRED / NOT VERIFIED. No unverified item may appear as a business claim on the site.

## 1. Project control

- **Project / business:** Zacks Detailing
- **Operator:** Business manager (USER-PROVIDED project context)
- **Builder:** ADES-Muse, Visual Contract v2.7
- **Project entry:** `new_build`
- **Website repository:** `kannaryukkei/ades-muse`, branch `experiment/zacks-detailing-v27`, project folder `projects/zacks-detailing-v27/`
- **Existing website:** NOT VERIFIED / URL not supplied
- **Current stage:** Step 4 — Visual Contract v2.7 review; brief and reference selection are prepared; design contract is awaiting operator approval
- **Overall status:** `REVIEW_REQUIRED`
- **Last verified state:** PR #27 head `99cbad1`; Core quality workflow passed on 2026-12-04. ARUS integration itself was skipped because its credential was absent.
- **Next action:** Operator approves/corrects the Visual Contract v2.7. No site build begins before that gate.

## 2. Business and audience

- **Offer:** Home detailing service. Known package names: Motor Express and Motor Signature. (USER-PROVIDED; the exact inclusion list is NOT VERIFIED.)
- **Service area:** Surabaya, Sidoarjo and Gresik. (USER-PROVIDED; neighbourhood-level coverage and travel limits are NOT VERIFIED.)
- **Audience:** Motorcycle owners within the stated service area who want detailing at their chosen location. (INFERRED from the offer and service model.)
- **Business goal:** Generate qualified inquiries for the appropriate motor-detailing package. (INFERRED; exact conversion and operations process need operator confirmation.)
- **Positioning:** A home-visit detailing service, not a workshop-only visit. (USER-PROVIDED.)
- **Competitors:** None supplied. The references below are adjacent service-design examples, not direct competitors.

## 3. Visitor task and outcome

- **Primary visitor task:** Understand which service is relevant, whether the business serves their location, and what information is needed to request an assessment.
- **Primary conversion hypothesis:** Start a qualified service inquiry. This is a hypothesis, not a confirmed operational handoff.
- **Questions the page must answer once verified:** What each package includes; vehicle/condition eligibility; price; service-area limits; how an appointment is requested; what constitutes a confirmed booking.
- **Secondary task:** Understand the service process before sharing details.

## 4. Five-line summary

1. **Visitor's job:** Find the right motorcycle-detailing service and request it without guessing what to choose.
2. **Feeling:** Informed, confident and in control of the next step.
3. **Primary action:** Request a package recommendation / service assessment.
4. **What it must not do:** Pretend an inquiry is a confirmed appointment or publish unverified prices, proof or operational promises.
5. **Hardest constraint:** The package inclusions, price mapping, contact handoff and operational rules are not yet verified.

## 5. Scope

**Proposed first build:** One responsive landing page, designed as a concept/QA build, with:
- A distinctive service-led hero explaining home detailing.
- A clear service/package comparison only to the level supported by verified facts.
- A guided inquiry path that teaches the customer what information helps the team assess the request.
- A process explanation with explicit “request received” versus “booking confirmed” boundaries.
- Service-area explanation, FAQ and contact handoff only after the facts and destination are confirmed.

**Out of scope until separately authorised:** backend, real booking/availability, payment, customer accounts, photo storage, WhatsApp integration, analytics, deployment and public release.

### Material facts and evidence

| Fact | Source | Status / publication rule |
|---|---|---|
| Zacks Detailing provides home detailing | Prior operator-provided project context | USER-PROVIDED; reconfirm wording before release |
| Service area includes Surabaya, Sidoarjo and Gresik | Prior operator-provided project context | USER-PROVIDED; exact boundaries NOT VERIFIED |
| Motor Express and Motor Signature are offered | Prior operator-provided project context | USER-PROVIDED; inclusions NOT VERIFIED |
| Motor Express price notes: Rp145k / Rp165k / Rp195k | Prior project notes | USER-PROVIDED but mapping/date NOT VERIFIED; do not publish yet |
| Signature Motor price and inclusions | No source supplied | NOT VERIFIED; do not publish |
| Hours, turnaround, contact number, booking channel, cancellation/deposit rules | No source supplied | NOT VERIFIED; do not publish |
| Customer ratings, testimonials, staff, credentials, performance claims | No source supplied | NOT VERIFIED; do not invent |

## 6. Brand and assets

- **Name:** Zacks Detailing (USER-PROVIDED).
- **Logo, palette, typefaces:** No approved source supplied; do not invent or imply an existing identity.
- **Voice direction (INFERRED):** Technically confident, clear and practical; explain value without unsupported superlatives.
- **Photography:** No approved Zacks photo set supplied. Do not present generated imagery or generic stock imagery as photographs of Zacks work.
- **Asset rule:** Every shipped asset needs source, rights, local path and load evidence. No assets are approved yet.

## 7. Constraints

- Do not invent services, package inclusions, prices, vehicle classes, opening hours, coverage boundaries, guarantees, staff, ratings, testimonials, phone numbers or response-time promises.
- Do not imply real-time capacity, a held slot, confirmed booking, payment or completed job.
- A client-side form may only be used as an explicitly labelled simulation until a real destination and privacy/storage design are approved.
- Keep the build static by default; add a backend only if an approved operational requirement demands it.
- Preserve the current Roda Pagi benchmark untouched.

## 8. Asset-rights table

| Asset | Source | Rights / licence | Local file | Load evidence |
|---|---|---|---|---|
| None approved | — | — | — | — |

## 9. Unverified facts requiring resolution before a production-ready build

| Fact | What would verify it | Required before |
|---|---|---|
| Motor Express price mapping (Rp145k / Rp165k / Rp195k) | Current approved price sheet and mapping to vehicle/category | Publishing prices |
| Motor Signature inclusions and price | Current package list | Package comparison |
| Eligible motor types / condition exclusions | Operations confirmation | Package recommendation |
| Exact service coverage / travel surcharge | Current service-area policy | Location eligibility |
| Contact channel / destination | Active business-owned number or URL | Live CTA |
| Hours, response time, turnaround, booking/cancellation rules | Operations confirmation | Operational promises |
| Real work photos and permission | Original files + rights confirmation | Documentary gallery / photo hero |
| Testimonials, ratings, named staff / credentials | Verifiable source + consent | Any proof claims |

## 10. Visual Contract

**Pending.** Do not build until the brief is approved and the one-page Visual Contract v2.7 is drafted and approved. The contract will be a project-specific decision record, not a copy of either barbershop benchmark.

## 11. Stack decision

- **Proposed:** Single static HTML/CSS/JS page.
- **Why:** The currently approved scope is one page and one inquiry task; no backend is yet authorised.
- **Revisit trigger:** A confirmed requirement for server-side booking, uploads, payment or customer data.

## 12. Verification and handover

- Rendered site QA: NOT RUN — no site exists yet.
- Accessibility / real-device checks: NOT RUN.
- Working vs simulated functions: No functions implemented.
- Known limitations: All unverified facts above remain excluded from public-facing claims.
- Release status: NOT APPROVED.

## 13. Decision and approval log

| Date | Decision | By | Evidence |
|---|---|---|---|
| 2026-12-05 | Zacks experiment and concept-prototype boundary approved | Operator | Explicit approval in conversation; no production booking system, deployment or public release authorized |
| 2026-12-05 | Brief, reference decisions and Visual Contract v2.7 draft prepared | ADES builder | Links in the experiment branch; Visual Contract approval remains pending |
| — | Brief approval | Pending | — |
| — | Visual Contract v2.7 approval | Pending | — |
| — | Release approval | Not requested | — |
