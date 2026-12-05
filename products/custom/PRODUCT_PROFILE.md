# ADES Custom Website — Application & Integration Delivery Profile

**Audience: AI Lead / production owner.** This is the internal delivery profile for application and integration behaviour within the single **Custom Website** commercial offer. It is not a separate third product or an automatic promise that every custom capability is available. The operator-facing offer summary belongs in the Core README.

- **Profile ID:** `custom` (internal capability identifier)
- **Profile version:** `0.2.0-placeholder`
- **Status:** FUTURE CAPABILITY — NOT DEVELOPED / NOT PRODUCTION-APPROVED
- **Product class:** Custom web application / integration capability under the Custom Website offer

## Intended boundary

The **Custom Website** public offer covers projects beyond the Landing Page boundary. Select this `custom` internal profile when the approved solution requires application behaviour: persistent data, authentication, roles/permissions, dashboards, business workflows, booking, payment processing, private APIs, backend-owned state or complex integrations.

Static-first multi-page public-information websites are also within the Custom Website commercial offer, but use the separate `business` internal delivery profile when they do not require application behaviour. Do not select this application profile solely because a website has many routes, a sophisticated visual system or complex frontend presentation.

A backend, database or third-party service is selected only when actual requirements need it. It is not a badge of complexity and must never be added merely to justify a higher price.

## Security foundation and remaining application-capability work

The Core [Security & Deployment Standard](../../core/ADES_SECURITY_AND_DEPLOYMENT_STANDARD.md) now defines foundational Custom security domains in §3.7, including threat modelling, identity, authorization, sessions, API controls, data/secrets, tenant isolation, verification and production operations. This prevents Custom from starting with no security baseline, but it does **not** make the Custom product implemented, validated or production-approved. Each project still needs its own threat model, architecture, risk-appropriate ASVS requirement mapping, tests and operational ownership.

## Not yet defined or approved

The following must be designed, implemented and validated before Custom can be sold as an ADES-verified service:
- Approved reference architecture and supported technology stack.
- Application-specific intake and requirements model.
- Data model, migrations, API contracts and integration conventions.
- Authentication, authorization and tenant/data isolation strategy where relevant.
- Project-specific threat model; risk-appropriate requirements mapped to OWASP ASVS 5.0.0; authentication, authorization, session, API, data-protection, tenant-isolation, backup, restore and incident-response architecture.
- Unit, integration, end-to-end, security and regression test strategy, tooling and evidence.
- Staging, production deployment, monitoring, incident and maintenance boundaries.
- Representative end-to-end pilot applications and documented acceptance evidence.

Do not infer that ADES can deliver any of these capabilities from the existence of this placeholder profile or from the public Custom Website offer name. The application/integration capability remains unavailable for verified commercial commitments until its production-readiness criteria are completed, reviewed and approved. Every proposed project also requires project-specific feasibility, scope, cost and operational acceptance.
