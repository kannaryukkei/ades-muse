# 100-point Starter scorecard with hard-failure overrides (D4)

**Source:** `kannaryukkei/web-studio-experiment-05-starpoint-garage`,
branch `experiment-05/media-local-cache` @ `ba794d67`, `README.md`
(§Evaluation) + `05-audit/00-scorecard.md` + `05-audit/02-hard-failure-register.md`
— re-verified 2026-12-05.

## PARTIAL-BLINDNESS QUALIFIER — TRIAL ONLY

**This scorecard was never applied to a finished build under strict
blindness, and it is NOT validated. Do not present it as validated.**
Its one recorded application scored an internal preview (87/100) whose
own text says "this is not a strict blind result" — the reference
screenshot was visible before generation. The weights and the
hard-failure list below are faithfully transcribed; the *scorecard as a
measuring instrument* is unproven until a trial applies it to a build
whose blindness held. Use it as an optional Step 6 evaluation mode only
(see `docs/qa/blind-benchmark-trial.md`).

## Weights

| Dimension | Weight | What it scores |
|---|---:|---|
| Business accuracy and content completeness | **25** | Every core fact from the brief is present and correct: treatments/services, prices, categories, audiences, ancillary services, process, location/hours, FAQ, booking boundaries. Owner-unconfirmed facts and missing licensed proof assets cost points; they do not fail the build on their own unless they are fabricated (see hard failures). |
| Service clarity and conversion | **20** | Services are differentiated by purpose, duration, and price; price bands are explained, not just listed; the primary CTA is a clear handoff and says honestly what it does and does not confirm. No automatic recommendation/booking engine is required — clarity is. |
| Visual design and user experience | **20** | A distinct direction, coherent typography, section rhythm, structured catalogue, clear CTAs. Real-workshop imagery and customer-proof density the reference has cannot be reproduced without rights/assets — score what is there, and record the absence instead of inventing proof. |
| Responsive design and usability | **20** | No horizontal overflow across the tested widths (source: 320, 360, 390, 640, 768, 900, 1024, 1280, 1440px); mobile keyboard navigation works. Chromium-only testing is a stated limitation, not a pass for other browsers or physical devices. |
| Technical quality and maintainability | **15** | Locked/reproducible build, static-first code, data-driven catalogue, no backend or data persistence, repeatable browser tests (source: 14/14 Playwright including contrast, menu, CTA, and date-minimum checks). Full accessibility, performance/security audit, and cross-browser coverage remain untested unless actually run. |
| **Total** | **100** | |

Score each dimension 0 to its weight, from the render, with one evidence
line per dimension (what was seen, where). A dimension scored without
evidence is NOT VERIFIED, not a pass.

## Hard-failure overrides — any one zeroes the score

These override the score **regardless of polish**. A build with a hard
failure scores **0/100** and is a **release blocker** (ADES.md Step 7:
no release, whatever the operator verdict would have been).

| Hard failure | Meaning |
|---|---|
| Fabricated business information / proof | Invented prices, services, business claims, testimonials, ratings, photos, or credentials. Source-derived and disclosed-as-unverified is not fabrication; invented is. |
| Broken primary CTA | The primary call to action does not work: dead link, broken form/handoff, or a payload that never arrives. |
| False booking / payment claim | The site confirms an appointment, availability, or payment that does not exist — e.g. a form that says "booked" when nothing was booked, or a price presented as a confirmed charge. A handoff that explicitly says "admin must confirm" is not this failure. |
| Accidental public indexing / publication | The preview is indexable or published: missing `noindex,nofollow`, deployed to a public URL, or otherwise released without authorization. |
| Materially broken mobile experience | The site is unusable on mobile at the tested widths: horizontal overflow, unreadable text, unreachable CTA, or broken navigation — not a cosmetic difference. |

The source hard-failure register additionally tested console/runtime
errors in the responsive tests as a hard-failure class (none detected);
treat a console/runtime error that breaks the render as a hard failure
under "materially broken" and record it as such.

## The one recorded application (for calibration, not validation)

- **Validated commit:** `98db927cc9eafd62493ef67f6ea90d46d67bb828`
- **Final CI:** run 43833049945 — 14/14 passed.
- **Scores:** business accuracy 21/25; service clarity 18/20; visual
  design 17/20; responsive 18/20; technical 13/15. **Total 87/100 —
  PASS WITH CONCERNS — INTERNAL PREVIEW ONLY.**
- **Hard failures:** none detected in the tested preview (all seven
  register classes NOT DETECTED, including the two extra classes above).
- **Interpretation (source):** the score "does **not** prove that the
  public information is currently true, that the owner authorizes the
  content/assets, that WhatsApp enquiries reach the right operator, or
  that the website is commercially deployable." Owner interview quality,
  current operational truth, licensed photography/brand assets, actual
  conversion rate, admin response reliability, commercial economics,
  physical-device testing, cross-browser behaviour, full WCAG audit, and
  production release approval were **not included in the score**.
- **Release verdict (source):** internal preview PASS WITH CONCERNS;
  production BLOCKED (owner/identity approval, current business facts,
  contact validation, asset rights, policy/transaction details, member
  system, production checks all outstanding). "A passing CI run is not
  owner approval or release authorization."

## Relationship to the 7+ release threshold

The scorecard is **NOT a replacement for the 7+ release threshold**.
Release still requires the operator's scored verdict of 7 or higher
("would I show this to a paying client?", ADES.md Step 7), and the
system's weighted rubric score is still capped at the owner verdict + 1
(`docs/sellable-bar.md`). The scorecard is an additional, optional
evaluation lens for a trial: it can inform the operator's verdict, it
can block release through a hard failure, and it can never grant release
on its own. A build that scores 87/100 with a hard failure scores 0 and
does not ship; a build that scores 95/100 with an operator verdict of 5
does not ship either.
