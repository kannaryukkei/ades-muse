> **Provenance — Muse-added header; everything below the rule is a verbatim copy.**
> Source: `kannaryukkei/web-studio-experiment-04-acfix-studio` @ `7caabf13`, path `03-design/00-art-direction.md`, source SHA `56407bbce55dd914225063f9462c9556130f7dd8` (as reported by the GitHub MCP read, 2026-12-05).
> Do not edit in place — re-verify against the source repo instead; this copy exists so the design evidence travels with the lifecycle record.

---
# Art Direction — ACFIX

**Version:** 1.2 · **Status:** internally reviewed preview concept; not client-approved  
**Basis:** WRP-EXP04-0001 (DRAFT; explicitly out-of-gate synthetic simulation)

## Design fingerprint: Aircare field manual

Technical editorial language based on airflow, equipment sections and service boundaries. The design is a field guide for understanding an AC service need, not generic home-services advertising.

- Off-center typographic masthead paired with a line-drawn split AC unit and airflow paths.
- Three service routes presented as an editorial sequence rather than identical marketing cards.
- Prices shown as a compact ledger with their limitations adjacent to each figure.
- Technical filter/airflow diagram explicitly labeled conceptual.
- Process as an annotated sequence.
- Coverage as plain text; no fake map, address or availability claim.
- FAQ and an explicit unavailable/offline contact state.

## Original direction vs implemented layout

The original art-direction fixture proposed a very wide 1440px three-column service strip and a more compact two-column service composition at 768px. The implemented page deliberately uses editorial service rows with description and caveat in the center and a separate price ledger at the right. This keeps the scope, limitation and demo price close to one another instead of forcing short marketing cards.

At tablet, the hero and paired copy/diagram sections collapse as needed to preserve reading order; at mobile, the page becomes a single-column flow with stacked service content and a two-column process sequence. This is an intentional implementation decision after fitting the full Indonesian caveats, not a claim that the original layout shipped unchanged.

The original system-font direction was refined into Georgia for editorial display headings and Arial/Helvetica for interface/body text. That choice supports the field-manual tone without external font dependencies.

## Current visual tokens

- Paper: #F2F1EB
- Ink: #17252B
- Muted slate: #566568 (darkened from #657477 after rendered contrast testing)
- Cobalt: #2457D6
- Secondary light surface: #E8E9E2
- Coverage surface: #DFE4DF
- Divider: #C8D0CC

No external font, photo, stock image, embed or image request is used. The page uses original inline SVG/CSS diagrams only. Those diagrams represent general airflow/filter concepts; they are not documentation of a real AC unit, job result, technician, customer, staff member or premises.

## Responsive composition and measured constraints

Wide screens use an asymmetric two-column hero, editorial service rows and paired copy/diagram layouts. Tablet retains the major hierarchy while collapsing selected side-by-side content. Mobile uses a single-column reading order, stacked service content, compact two-column process steps and a collapsible navigation.

The responsive test covers 320, 360, 390, 640, 768, 900, 1024, 1280 and 1440px. It verifies no horizontal overflow, role-based text floors and selected solid-surface contrast at every sampled width. Four full-page screenshot widths (1440, 768, 390 and 320px) were also inspected.

## Differentiation intent and limitation

ZACKS is an automotive service context with vehicle/package selection and automotive imagery; Semburat is a bakery/product and order-flow context; RUANG RAPI is a home-organisation service context. ACFIX uses HVAC decision information, airflow schematics, service-scope boundaries and an unavailable contact state. The intended difference is expressed through information architecture, diagram language and task hierarchy, not merely palette.

The current ACFIX render was inspected. A full side-by-side screenshot comparison against two prior project renders was not completed in this experiment, so no formal DISTINCTIVE / GENERIC / DERIVATIVE aesthetic verdict is claimed. Owner approval is also unavailable because the business scenario is synthetic.
