# ADES Project Brief — Zacks Detailing (v2.7 experiment)

**Status:** BUILD_IMPLEMENTED — Visual Contract v2.7 approved; prototype implemented; rendered QA and production release remain pending.  
**Purpose:** Test ADES v2.7 on a real local-service context that differs from the frozen Roda Pagi and the barbershop benchmarks. This is a concept/QA build until the operator verifies the outstanding business facts.  
**Evidence labels:** USER-PROVIDED / INFERRED / NOT VERIFIED. No unverified item may appear as a business claim on the site.

## 1. Project control

- **Project / business:** Zacks Detailing
- **Operator:** Business manager (USER-PROVIDED project context)
- **Builder:** ADES-Muse, Visual Contract v2.7
- **Project entry:** `new_build`
- **Website repository:** `kannaryukkei/ades-muse`, branch `experiment/zacks-detailing-v27`, project folder `projects/zacks-detailing-v27/`
- **Existing website:** NOT VERIFIED / URL not supplied
- **Current stage:** Step 5 — implementation and QA of the approved Visual Contract v2.7 prototype
- **Overall status:** `BUILD_IMPLEMENTED / QA_PENDING`
- **Last verified state:** Visual Contract approved on 2026-12-05. Project page and five original SVG concepts are committed to `experiment/zacks-detailing-v27`. Draft PR #28 currently targets `main` temporarily for its quality run; it will be retargeted to PR #27's v2.7 foundation branch after checks. An earlier run exposed a duplicate declaration in the new test file; that declaration has been removed and the latest head is awaiting its check result.
- **Next action:** Complete unit, rendered-site and commercial QA; fix measured defects. No merge, live booking, deployment or public release is authorized.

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

**Implemented prototype:** One responsive Indonesian landing page, designed as a concept/QA build, with:
- A distinctive editorial hero with original motorcycle concept artwork and a static factual service-area proof strip.
- A two-option package-interest selector for Motor Express / Motor Signature / Belum yakin; no invented prices or inclusions.
- A three-step context guide, four captioned conceptual surface studies, city coverage note and five FAQs.
- A local-only briefing form with visible validation and an explicitly labelled preview; selection carries into the form.
- Clear “preview only / not sent” language. No real contact handoff or booking confirmation.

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
- **Logo, palette, typefaces:** No existing approved identity supplied. The `Surface Trace` palette and type treatment are an approved prototype art direction only, not a claim about the business's existing brand.
- **Voice direction (INFERRED):** Technically confident, clear and practical; explain value without unsupported superlatives.
- **Photography:** No approved Zacks photo set supplied. The prototype uses only original conceptual SVG illustrations, explicitly labelled as not documentary evidence of Zacks work.
- **Asset rule:** Every shipped asset needs source, rights, local path and load evidence. Source and local paths are recorded below; browser load evidence is pending rendered QA.

## 7. Constraints

- Do not invent services, package inclusions, prices, vehicle classes, opening hours, coverage boundaries, guarantees, staff, ratings, testimonials, phone numbers or response-time promises.
- Do not imply real-time capacity, a held slot, confirmed booking, payment or completed job.
- A client-side form may only be used as an explicitly labelled simulation until a real destination and privacy/storage design are approved.
- Keep the build static by default; add a backend only if an approved operational requirement demands it.
- Preserve the current Roda Pagi benchmark untouched.

## 8. Asset-rights table

| Asset | Source | Rights / licence | Local file | Load evidence |
|---|---|---|---|---|
| Motorcycle blueprint hero | Original SVG created for this prototype by ADES builder | Original project artwork; no third-party content; not documentary evidence | `assets/zacks-motorcycle-blueprint.svg` | Path verified; browser loading pending |
| Panel study | Original SVG created for this prototype by ADES builder | Original conceptual artwork; not customer work | `assets/panel-study.svg` | Path verified; browser loading pending |
| Wheel study | Original SVG created for this prototype by ADES builder | Original conceptual artwork; not customer work | `assets/wheel-study.svg` | Path verified; browser loading pending |
| Light study | Original SVG created for this prototype by ADES builder | Original conceptual artwork; not customer work | `assets/light-study.svg` | Path verified; browser loading pending |
| Detail study | Original SVG created for this prototype by ADES builder | Original conceptual artwork; not customer work | `assets/detail-study.svg` | Path verified; browser loading pending |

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

**Approved on 2026-12-05.** The operator explicitly approved the Zacks Detailing Visual Contract v2.7 for implementation. It is recorded in `visual-contract.json` with the approval date and version. The approved direction is `Surface Trace`: warm paper and ink, cobalt structure, coral highlights and acid-lime action, with task-led static presentation. The implemented page follows the declared seven-section structure. This approval authorizes the prototype only, not production identity claims or release.

## 11. Stack decision

- **Proposed:** Single static HTML/CSS/JS page.
- **Why:** The currently approved scope is one page and one inquiry task; no backend is yet authorised.
- **Revisit trigger:** A confirmed requirement for server-side booking, uploads, payment or customer data.

## 12. Verification and handover

- Contract validation: structural/schema check passed before implementation; final official CI validation on the latest PR head is pending.
- Unit tests: latest PR head rerun pending after the duplicate declaration fix; the prior run failed before browser QA because of that test-file syntax error.
- Rendered browser QA (responsive widths, accessibility scan, image loading, contrast, layout and form driver): PENDING; no pass is claimed yet.
- Commercial QA: PENDING; no pass is claimed yet.
- Working functions: package-interest selection and local preview/validation only. Simulated/not connected: contact, order, booking, availability, payment and storage.
- Known limitations: all unverified facts above remain excluded from public-facing claims; original SVGs are conceptual, not real portfolio proof.
- Release status: NOT APPROVED.

## 13. Decision and approval log

| Date | Decision | By | Evidence |
|---|---|---|---|
| 2026-12-05 | Zacks experiment and concept-prototype boundary approved | Operator | Explicit approval in conversation; no production booking system, deployment or public release authorized |
| 2026-12-05 | Brief, reference decisions and Visual Contract v2.7 draft prepared | ADES builder | Files committed in `projects/zacks-detailing-v27/` |
| 2026-12-05 | Visual Contract v2.7 explicitly approved for implementation | Operator | `visual-contract.json` operatorApproval record; explicit approval in conversation |
| 2026-12-05 | Static prototype implemented and opened as draft PR #28 | ADES builder | `index.html`, five original SVGs, project tests and QA command on `experiment/zacks-detailing-v27`; PR remains draft and unmerged |
| 2026-12-05 | QA test syntax issue identified and duplicate declaration removed | ADES builder | Latest branch head awaits full CI results |
| — | Business-fact verification and production release approval | Pending | Not requested; no live release authorized |
