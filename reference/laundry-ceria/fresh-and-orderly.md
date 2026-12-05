# "Fresh & Orderly" — Laundry Ceria direction spec (worked example)

> **Provenance (ADES consolidation Phase 3, Rank 4).**
> Source repo: `kannaryukkei/laundry-ceria-website` (default branch `main`).
> Source file: `docs/stage-3-design-direction.md`, read in full via GitHub MCP
> `get_file_contents` at commit `c2661daa640f043e2efbced3550addf06bed1481`
> (2026-11-20, "Merge pull request #17 … decouple Laundry Ceria quality gate
> from AWOS"; blob SHA `266ce199d1f47821fa07664768147e24b5ffb5a7`).
> Tokens cross-checked against `src/styles.css` `:root` at the same commit
> (blob SHA `45cfb62113ec5701271fc405af8d2cfe2c0fb21e`); wordmark and hero
> cross-checked against `src/App.tsx` at the same commit (14,038 chars;
> "estimator"/"Estimasi" occur 0×). Knowledge-ledger entry B6.
> This file is the worked example for the REQUIRED template in
> `docs/direction-spec-template.md`. It records the direction spec only; it
> does not import the laundry site, its `App.tsx`, its styles, the price
> estimator, or any PR-branch content.

> **Status of the source.** The source document is a Stage 3 design-direction
> record for a fictional, DEMO-ONLY training fixture. Its business facts
> (services, prices, `Jl. Melati No. 12, Jakarta` address, contact data) are
> synthetic and labelled fictional in the source; nothing here is a real
> business claim, and nothing here authorises publication (`NOT_APPROVED`).
> The direction itself — the spec format and its values — is what ADES adopts.

> **Limits (what was NOT verified).** The A1–A6 experiment matrix and the
> price estimator live in open PR branches, not on `main` (PRs #6–#16; the
> estimator is on the A5 / Test 01 branches, PRs #10/#12) — neither was read
> or verified for this integration, and no estimator content is reproduced
> here. The Experiment 06 logs (`docs/experiment-06-*.md`, ~105 KB) were not
> read. The merged HEAD is effectively the A3-era site plus quality-gate
> work; which experiment variant is "best" cannot be judged from `main`
> alone.

> **One discrepancy found on verification.** The source spec §7 states max
> content width 1200 px, but the implemented token in `src/styles.css` is
> `--container-max: 1160px`. The spec value (1200 px) is recorded below as
> written; the implementation value (1160 px) is recorded alongside it. A
> direction spec and its build disagreeing by 40 px is exactly the kind of
> drift the Step 6 render check exists to catch — the spec governs, the
> build is measured against it.

## 1. Visual concept — "Fresh & Orderly"

**Core idea (one sentence):** A clear, orderly neighborhood service presented
with a fresh, calm, friendly visual language.

- Freshness: deep teal, soft mint, generous light backgrounds.
- Order: tidy alignment, visible price hierarchy, consistent spacing and
  structured groups.
- Approachability: rounded surfaces, warm neutral canvas and restrained
  amber accents.
- Practicality: clear labels, short information blocks and useful navigation
  rather than decorative complexity.

This supports the tone: friendly, straightforward, practical and clear. It
must not imply premium garment care, special technology, eco-friendly
processes or unsupported benefits.

**Art-direction keywords:** `clean`, `fresh`, `neighborhood`, `organized`,
`human`, `clear`.

**Avoid-list (explicit):** childish cartoon styling; generic luxury branding;
excessive gradients / glassmorphism / neon / heavy shadows; fake photography;
fake trust signals; dense decoration competing with prices/hours.

## 2. Temporary identity and iconography

- Use text `Laundry Ceria` as a temporary text-only wordmark, weight 750–800,
  ink/primary colour.
- No invented slogan, logo, monogram, crest or seal.
- Optional `DEMO PREVIEW` marker does not replace the full preview notice.
- Use a consistent outline icon family for supporting UI only (washing, clock,
  location, delivery, package, message status).
- Icons never carry meaning alone.
- Do not use a WhatsApp brand mark suggesting a functioning integration.
- No certification/review-platform-looking marks.

## 3. Colour system

| Token | Hex | Role |
|---|---|---|
| `color.primary` | `#0F6B68` | Primary teal for in-page actions and selected accents |
| `color.ink` | `#172B3A` | Deep blue-charcoal headings/body text |
| `color.paper` | `#F6F7F2` | Warm off-white canvas |
| `color.white` | `#FFFFFF` | White cards and text on dark surfaces |
| `color.mint` | `#DDEFEA` | Soft panels and icon backgrounds |
| `color.muted` | `#52636C` | Secondary text/metadata |
| `color.amber` | `#F0B54A` | Small highlights; pair with ink text |
| `color.disabled.surface` | `#E9EFEB` | WhatsApp disabled state |
| `color.disabled.text` | `#52636C` | Disabled explanatory text |
| `color.border` | `#DCE4DF` | Borders and dividers |

Planned contrast ratios (all above WCAG AA 4.5:1 for normal text):

- #0F6B68 / #FFFFFF: 6.32:1
- #0F6B68 / #F6F7F2: 5.87:1
- #172B3A / #FFFFFF: 14.55:1
- #172B3A / #F6F7F2: 13.52:1
- #52636C / #FFFFFF: 6.25:1
- #52636C / #F6F7F2: 5.80:1
- #172B3A / #DDEFEA: 12.20:1
- #172B3A / #F0B54A: 7.91:1
- #52636C / #E9EFEB: 5.36:1

These listed pairings exceed WCAG AA 4.5:1 for normal text. Rendered UI still
needs verification, including focus indicators and borders.

Usage:

- Teal is the primary interactive colour; white text on primary is permitted.
- Ink is default text; avoid pale grey for important information.
- Paper is the main canvas; white cards create separation.
- Amber is accent, not general body text; use ink on amber.
- Mint panels use ink or teal text.
- Never rely on colour alone for preview status, thresholds or disabled status.
- No red/green success semantics are needed.

Implementation tokens (`src/styles.css` `:root`, same commit): `--color-primary:
#0F6B68; --color-primary-deep: #095653; --color-ink: #172B3A; --color-paper:
#F6F7F2; --color-white: #FFFFFF; --color-mint: #DDEFEA; --color-muted:
#52636C; --color-amber: #F0B54A; --color-border: #DCE4DF; --font-display:
"Plus Jakarta Sans", "Inter", ui-sans-serif, system-ui, sans-serif;
--font-body: "Inter", "Plus Jakarta Sans", ui-sans-serif, system-ui,
sans-serif; --container-max: 1160px; --page-gutter: 48px`. (See the
1200 px vs 1160 px discrepancy noted above.)

## 4. Typography

- Display/headings: `Plus Jakarta Sans`, fallback `Inter`, then system
  sans-serif.
- Body/interface: `Inter`, fallback `Plus Jakarta Sans`, then system
  sans-serif.
- External font loading must not block rendering; fallbacks always work.

| Role | Weight |
|---|---:|
| Display / hero | 750–800 |
| Section heading | 700–750 |
| Card title | 650–700 |
| Body | 400–450 |
| Navigation / button | 600–650 |
| Eyebrow / metadata | 600–700 |

| Token | Desktop | Mobile | Line height |
|---|---:|---:|---:|
| Display | 64 px | 42 px | 1.05–1.10 |
| H2 | 44 px | 32 px | 1.10–1.18 |
| H3 | 26 px | 22 px | 1.20 |
| Lead | 19 px | 18 px | 1.50–1.60 |
| Body | 16 px | 16 px | 1.55–1.70 |
| Small | 14 px | 14 px | 1.45–1.55 |
| Micro | 12 px | 12 px | 1.40–1.50 |

Use fluid sizing. Critical notices, prices, units, hours and disabled
explanations must not be reduced to micro text. Body paragraphs short;
service labels and units stay associated.

## 5. Layout, grid and spacing

- Max content width: 1200 px (implemented `--container-max: 1160px` — see
  discrepancy note above).
- Reading width: 680 px.
- Page gutters: 20 px mobile, 32 px from 768 px, 48 px from 1024 px.
- Desktop uses 12-column composition with generous whitespace.
- Radius: 10 px small, 16 px medium, 24 px large, pill 999 px.
- Card shadow: `0 10px 30px rgba(23, 43, 58, 0.06)`; hover
  `0 14px 36px rgba(23, 43, 58, 0.10)`.
- Mobile below 640 px: single column; at least 16 px card internal padding.
- Tablet 640–1023 px: 2 columns only when readable; hero split from 768 px.
- Desktop 1024 px+: hero 7/5, service panels, clear 3×2 process sequence,
  hours/location and contact two columns.
- No horizontal overflow at 320, 360, 390, 768, 1024 and 1440 px.

## 6. Component and section direction

### CMP-01 — Preview notice / `preview-notice`

Full-width dark notice before business content, amber marker, high-contrast
readable `PREVIEW ONLY`, `DEMO-ONLY`, `NOT_APPROVED`; persistent and not
dismissible; repeat in footer.

### CMP-02 — Header / `site-header`

Light paper/white, temporary text wordmark. Desktop horizontal anchors;
mobile wrapping navigation or simple accessible menu. Header action only to
contact section, never WhatsApp. Visible focus state.

### CMP-03 — Hero / `hero`

Desktop two columns about 55/45; mobile text and action first, abstract
visual second. One H1, concise description, primary in-page action to
services, optional secondary to hours. Use unmistakably abstract
folded-fabric CSS/SVG shapes; caption `ILUSTRASI DEKORATIF` when needed.
Never resemble real shop/staff/machine photos. (Implemented H1:
"Laundry yang jelas. *Mulai dari harga.*" — price-first, not brand-first.)

### CMP-04 — Services & prices / `services-pricing`

Heading and intro then two distinct service groups. Kiloan three rows,
satuan two. White cards on paper; aligned labels/prices, tabular numerals;
no best-seller promotion. Stack on mobile.

### CMP-05 — Turnaround / `turnaround`

Paired regular and express blocks. Preserve `biasanya 2 hari`; express
displays before 10.00, same-day 20.00 and +50% as separate facts. Amber
small accent with dark text. No countdown, capacity claim, eligibility list
or calculated total.

### CMP-06 — How it works / `how-it-works`

Six ordered process steps. Desktop 3×2 or clear sequence; mobile vertical
list. Mint number/icon surface. WhatsApp notification is descriptive only,
not integration. Mention free plastic wrapping. No no-mix-up guarantee.

### CMP-07 — Pickup/delivery / `pickup-delivery`

Clear radius 2 km and two explicit fee rules: above 5 kg free; 5 kg or less
Rp5.000. Exactly 5 kg belongs to paid state. No map or calculator.

### CMP-08 / CMP-09 — Hours and location / `hours-location`

Two cards desktop, stacked mobile. Seven-day schedule exact. Address
adjacent to prominent `ALAMAT FIKTIF — DATA DEMO`. No directions, map,
geolocation or open-now inference.

### CMP-10 — Contact / `contact`

Two intent paths, walk-in and WhatsApp. Address clearly fictional; no
directions. WhatsApp neutral disabled state with `NOT_CONFIGURED`; no href,
click, focus, number or QR.

### CMP-11 — Footer / `site-footer`

Repeat preview status clearly, only valid in-page anchors, temporary text
identity. No invented copyright year, legal name or socials.

## 7. Interaction, focus and motion

- Primary in-page action: teal fill, white label, 16 px minimum text,
  adequate padding.
- Secondary action: transparent/white with teal border/text.
- Nav: ink, teal hover/focus, visible outline.
- Disabled WhatsApp: neutral surface, muted but readable text, explicit
  status, no hover lift, pointer, focus or handler.
- Focus outline 2–3 px with offset and sufficient contrast; never remove
  without equivalent.
- Motion 150–220 ms only for small transitions; no autoplay, carousel,
  parallax or delayed entrance; respect `prefers-reduced-motion`.

## 8. Requirement traceability (source §10, condensed)

Each source requirement (REQ-001…REQ-015) maps to one design response above
and one Stage 4/5 validation: persistent notice (REQ-001, CMP-01/CMP-11);
separate kiloan/satuan panels, all five services (REQ-002, CMP-04); aligned
price rows, tabular numerals, exact values/units (REQ-003, CMP-04);
`biasanya 2 hari` qualifier preserved (REQ-004, CMP-05); express
cutoff/completion/surcharge as separate facts, no calculations (REQ-005,
CMP-05); numbered handover steps incl. weigh-in-front-of-customer
(REQ-006, CMP-06); fold/iron, WhatsApp notification descriptive only, free
wrapping (REQ-007, CMP-06); radius and threshold cards, 2 km / >5 kg free /
≤5 kg Rp5.000 (REQ-008, CMP-07); seven-day schedule exact (REQ-009,
CMP-08/09); fictional-address label, no map/direction link (REQ-010,
CMP-08/09); walk-in and WhatsApp panels, preview intent only (REQ-011,
CMP-10); neutral disabled WhatsApp — no URL, number, QR, handler, focus
(REQ-012, CMP-10); abstract illustration, no unapproved business photo
(REQ-013, CMP-03); no social-proof sections (REQ-014, all); descriptive
process only, no absolute no-mix-up guarantee (REQ-015, CMP-06). The full
table, risks (§11) and Stage 4 handoff (§13) live in the source document.
