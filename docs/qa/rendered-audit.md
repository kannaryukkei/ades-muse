# Rendered-audit gates (ACFIX)

Opt-in rendered-audit gates on `scripts/qa-site.mjs`, ported from the
ACFIX experiment (`experiments/04-acfix-studio/`) and the shared website
quality gate in `kannaryukkei/ai-operated-web-studio`
(`.github/actions/shared-website-quality-gate/`, `lib.mjs` + `runner.mjs`).
Run them with `--rendered-audit` (`npm run qa:rendered-audit -- <site-dir>`).
Without the flag the gates are NOT_APPLICABLE: listed in `qa.json`, not
counted, exit code unchanged — the same shape as the v2.3–v2.6 gates.

## Why opt-in

The gates measure the render against fixed type floors (body ≥ 15px,
control ≥ 13px, metadata ≥ 11px, disclosures ≥ 13px). The canonical
proof build (Roda Pagi) and the v23–v26 fixtures still carry 13–14px
label and disclaimer copy, so an always-on gate would fail them.
Promoting the gates to always-on is GATED on the fixtures meeting the
floors — an owner decision, not a code change. Do not edit Roda Pagi or
an existing fixture to make it pass, and do not weaken a gate to make a
fixture pass.

## The gates

**Width matrix — 10 widths.** 320, 360, 390, 640, 768, 900, 1024, 1280,
1440, 1920. The nine ACFIX widths (320–1440) plus 1920, the owner's
monitor, which the technical gates already swept. At every width:

- **No horizontal overflow** (already a technical gate; the rendered
  audit records the top 12 offending elements per width, shared-gate
  style, so an overflow names its cause instead of just failing).
- **Exactly one H1** and the section count recorded. There is no
  Muse-wide minimum section count — ACFIX has nine sections, Roda Pagi
  has six. The count is evidence, not a threshold.
- **Zero console/page errors** (already a technical gate).

**Type floors by role** (shared gate `TYPOGRAPHY_FLOORS`, ported).
Every visible text-bearing element is classified and measured against
its role's floor:

| Role | Floor | Classifier |
|---|---:|---|
| BODY | 15px | `p`, `li`, `label`, `blockquote`, `dt`, `dd` |
| CONTROL | 13px | `button`, `input`, `select`, `textarea`; `role` button/menuitem/tab; links inside `nav` |
| METADATA | 11px | `small`, `time`, `figcaption` |
| DISCLOSURE | 13px | `summary`, `details` |

A width with zero rendered samples for BODY, CONTROL, or METADATA is a
MAJOR finding — the floor cannot be verified, so the gate fails rather
than passing silently. DISCLOSURE is exempt (a page may legitimately
have no disclosures).

Two Muse adaptations, both documented in the code:

1. **Label heuristic.** A BODY-tag element that is label-styled —
   uppercase with letter-spacing ≥ 0.12em, Muse's own v2.3 kicker
   spec — is METADATA, not BODY. The shared gate has no such rule and
   would flag every 12px kicker as a body violation; ACFIX's own audit
   avoided the same trap with site-specific selectors.
2. **`data-qa-role` override.** Any element can be marked explicitly
   with `data-qa-role="body|control|metadata|disclosure"`. Use it for
   copy the tag alone misclassifies — a price note in a `<p>` is a
   disclosure (13px), not body copy (15px).

Headings carry no role — display type is fluid, and the v2.3 H1-weight
gate covers the H1.

**Contrast sampling — ≥ 20 measurable samples per viewport.** The
per-width contrast pass reuses the existing `MEASURE_CONTRAST`
(computed styles as rendered, alpha-composited, gradients reduced to
their darkest stop) at every width instead of once at 1440px. Fewer
than 20 measurable samples at a width is a MAJOR finding — a page with
almost no text cannot claim its contrast was audited. Text over an
image or gradient background is excluded as unverified (one MINOR per
width), never counted as a pass and never silently skipped — the
zero-skipped rule. The legacy 1440px-only contrast check is superseded
when the flag is on (it still runs without the flag); the same pair is
never reported twice.

**Focused-control contrast.** At 390, 768, and 1440px, each visible
enabled control is focused in turn and the focused element's own
contrast is measured. A focus style that drops contrast below the
threshold fails. This is the shared gate's per-control re-sample,
narrowed: the shared gate re-samples the whole page per focused
control; Muse measures only the element that actually changed state.
Controls that cannot be focused are skipped, not failed; a control
with no text has nothing to measure and is skipped too.

**Mobile navigation — open / focus / Escape / close by link.** At
390px, when a menu toggle is present (`button[aria-expanded]
[aria-controls]` or `.menu-toggle` with an identifiable nav target),
the four ACFIX steps run in order: open sets `aria-expanded=true` and
shows the nav; opening focuses the nav's first link; Escape closes the
menu and returns focus to the toggle; selecting a menu link closes the
menu. Each failed step is a MAJOR finding naming the step; the
remaining steps still run so one defect does not hide the next. When
no toggle exists, or the toggle is hidden at 390px, or it has no
identifiable target, the test is NOT_APPLICABLE — recorded, not a
finding. A desktop-nav page is not a failed mobile-nav page.

## What the shared gate already covers (do not re-add)

Per the A5/E7 dedupe rule — delegate the common, keep only the
stricter or differentiating checks:

- **Overflow, console errors, and contrast of every visible text node**
  were already in Muse's technical gates, stronger than the shared
  gate's sampling. They were not re-added; the rendered audit extends
  them (per-width contrast, offender listing, sample floor) instead.
- **Evidence / proof honesty** is already covered by `qa-commercial.mjs`
  check (12) ("proof in the render"). The shared gate's
  evidence-manifest validation is a different mechanism for the same
  purpose and is NOT adopted as a Muse runtime gate — it would require
  every Muse build to ship a manifest. The manifest pattern is adopted
  as fixture documentation only: see
  `experiments/04-acfix-studio/README.md`.
- **Section screenshots** are not adopted — Muse's golden 390/1440
  screenshots and aria snapshots already cover them.

## What was dropped, and why

- The ACFIX rendered audit's site-specific selectors (main summary
  ≥ 15px instead of the shared 13px DISCLOSURE floor, and similar)
  are ACFIX's, not Muse's. Muse uses the shared gate's generic
  classifier plus the label heuristic and the `data-qa-role` override.
- Re-failing the 1440px contrast check a second time: the per-width
  pass supersedes the legacy 1440px-only check when the flag is on.

## Fixtures and tests

`test/fixtures/rendered-audit/` holds five small sites ("Bengkel
Roda"), `test/rendered-audit.test.mjs` runs `qa-site.mjs` against each
in a temp copy:

| Fixture | With `--rendered-audit` | Without it |
|---|---|---|
| `clean` | PASS 0/0/0, mobile nav PASS | — |
| `clean-no-nav` | PASS 0/0/0, mobile nav NOT_APPLICABLE | — |
| `broken` | FAIL — one finding of each gate kind (2nd H1, 14px body, 640px-only overflow, broken Escape, low contrast) | — |
| `new-gates-only` | FAIL (H1 + body floor + Escape only) | PASS — the flag adds nothing else |
| `tiny` | FAIL — only the < 20 samples finding, at all 10 widths | PASS |

## NOT TESTED (inherited from ACFIX)

Screen-reader testing, full keyboard-path audit, Firefox/WebKit,
performance/Lighthouse, deployment behaviour. A passing rendered
audit is a bounded Chromium smoke audit, not a full accessibility
certification.
