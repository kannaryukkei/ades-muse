# NARA Objects — AI Implementation Principles

**Audience:** ADES AI Lead / production owner. This is an implementation reference, not an operator onboarding document.

## Purpose and boundary

NARA demonstrates a compact static Starter website implemented with semantic HTML, custom CSS and vanilla JavaScript. Inspect its exact source before reusing a pattern. Do not copy its brand, visual identity, content, assets or layout into a new project.

## Transferable implementation patterns

| Concern | Source | Principle to evaluate |
|---|---|---|
| Document structure | `website/index.html` | Use semantic landmarks, a clear heading hierarchy, meaningful labels and native controls |
| Design tokens and responsive layout | `website/styles.css` | Centralize repeated values; use responsive layout rules rather than fixed desktop assumptions |
| Navigation | `website/script.js` | Keep mobile menu state explicit, expose `aria-expanded`, support Escape and restore focus when appropriate |
| Active section / reading progress | `website/script.js` | Give visitors orientation feedback without obscuring content |
| Material tabs | `website/index.html`, `website/script.js` | Keep selected state, image and explanatory copy synchronized |
| FAQ disclosure | `website/index.html`, `website/script.js` | Prefer native disclosure semantics and communicate expanded/collapsed state |
| Local inquiry brief | `website/index.html`, `website/script.js` | Validate required inputs, produce honest local feedback and disclose that no submission occurs |
| Motion | `website/styles.css`, `website/script.js` | Respect reduced-motion preferences and keep essential content available without animation |

## Reuse rules

1. Confirm the new project's requirements and chosen stack first.
2. Reuse a pattern only when its semantics and behavior fit the visitor task.
3. Preserve native browser behavior where it improves accessibility and reliability.
4. Keep local-only interactions explicitly distinct from real submission, persistence or integration.
5. Verify the adapted pattern in the actual rendered page, including keyboard and responsive states.
6. Record deviations when a different solution is better.

## Do not generalize

- NARA's visual identity, typography, palette, copy, images and content are project-specific.
- Its one-page structure does not define Business multi-page architecture.
- Its vanilla JavaScript approach is an option, not a required ADES stack.
- The source and bundled assets have not received fresh Core-checkout rendered QA; treat this verification limitation as part of the example's provenance.
- Do not treat the example as proof of complete WCAG conformance or commercial readiness.

**Decision principle:** reuse the smallest proven implementation idea that solves the new project's actual problem. Do not reuse code merely because it is available.
