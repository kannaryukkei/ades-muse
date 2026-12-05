> **Provenance — Muse-added header; everything below the rule is a verbatim copy.**
> Source: `kannaryukkei/web-studio-experiment-04-acfix-studio` @ `7caabf13`, path `03-design/01-type-scale-and-legibility.md`, source SHA `fa1b848772225f3dd84cd7a31664ee2dc213a1ba` (as reported by the GitHub MCP read, 2026-12-05).
> Do not edit in place — re-verify against the source repo instead; this copy exists so the type-scale contract travels with the lifecycle record.

---
# Type Scale & Legibility — ACFIX

**Status:** implemented and browser-verified in Run #39  
**Reference contract:** Master typography skill and Starter Automated Quality Gate v1.0

## Semantic type roles

| Role | Minimum | Current use |
|---|---:|---|
| Display / section headings | Fluid scale | Editorial Georgia headings |
| Primary and supporting body copy | 15px | Explanations, service descriptions, FAQ, process, preparation and footer description |
| Controls and navigation actions | 13px | Service detail links, text link, desktop/mobile navigation and return-to-top action |
| Compact metadata / eyebrow | 11px | Section labels, diagram labels, service kicker, index and footer metadata |
| Important conditions / disclosures | 13px | Demo price note, per-unit price context, coverage limitation and contact unavailability |

The role floor is a design/QA starting contract for this Starter system, not a universal accessibility guarantee. Important pricing and service limitations are not treated as decorative metadata.

## Revisions applied

- Twenty-five CSS font-size declarations below 11px were raised to the compact metadata floor.
- Body/supporting copy was normalized to at least 15px, including mobile and footer overrides.
- Service/navigation actions were kept at or above 13px.
- Price, coverage and contact limitations were set at or above 13px.
- The muted slate token changed from #657477 to #566568 after the contrast audit found 4.18–4.30:1 ratios on pale surfaces.

## Verification

Run #39 evaluated all visible instances matched by the four semantic selectors at all nine widths. Every instance passed its role floor. The solid-surface contrast checker evaluated 90, 90, 90, 94, 94, 94, 95, 95 and 95 text samples respectively at 320–1440px; no failures or skipped samples were reported.

Four full-page screenshots were captured and inspected at 1440, 768, 390 and 320px. The numeric tests do not replace manual review at actual viewport scale.

## Exceptions and boundaries

No sub-11px text remains in CSS font-size declarations. Decorative SVG geometry is not page copy. Automated contrast evaluates the selected rendered HTML text on computed solid-color surfaces; it does not certify every possible visual state, browser, external display or assistive technology.
