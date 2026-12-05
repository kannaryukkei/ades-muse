# Direction-spec template (REQUIRED, ADES Step 3)

> **Provenance (ADES consolidation Phase 3, Rank 4).** This template adopts
> the direction-spec format of Knowledge-ledger entry B6, verified from
> `kannaryukkei/laundry-ceria-website` @
> `c2661daa640f043e2efbced3550addf06bed1481` —
> `docs/stage-3-design-direction.md` (read in full via GitHub MCP),
> `src/styles.css` `:root` tokens, `src/App.tsx`. The worked example is
> `reference/laundry-ceria/fresh-and-orderly.md`. This template is generic:
> no project-specific values appear below except as labelled examples from
> that worked example. It pairs with the Visual Contract (Step 4) as its
> human-readable front end: the spec says what the direction *is* in words a
> human can judge; the contract says what the build *must do* in numbers a
> validator can check. Neither replaces the other.

## Status

REQUIRED. Every Step 3 direction is written in this format before the Visual
Contract (Step 4) is written. A direction that cannot fill a field has not
been decided yet: fill the field, or record explicitly that the field does
not apply and why — a blank field is not a decision. The template does not
add a validator, schema, or workflow step; it is a writing discipline, and
its enforcement is the Step 6 render check stated per field below.

## How to use it

Write one direction, not three (ADES Step 3). Fill every field in order.
Keep each field short enough to check: if a field cannot be checked against
the render, rewrite it until it can. Copy the field headings verbatim into
the project direction spec so the Step 6 checker can find them.

## Field 1 — Visual concept (one sentence)

**Definition.** A single sentence naming the visual idea and the feeling it
produces: what the visitor sees, and what it means. It must name the
subject (what kind of service/business this is) and the visual manner (the
one quality the whole page shares). One sentence, no more.

**Worked example:** "A clear, orderly neighborhood service presented with a
fresh, calm, friendly visual language." (`reference/laundry-ceria/fresh-and-orderly.md` §1.)

**Render check (Step 6).** Read the sentence, then look at the render at
1440px and 390px with the sentence covered. Can an independent reader
recover the sentence's subject and manner from the render alone (dominant
colours, density, orderliness, tone of the hero)? If the render could equally
illustrate a different concept sentence, the concept is not on the page —
revise the build or the sentence, and record which changed.

## Field 2 — Art-direction keywords + avoid-list

**Definition.** 4–8 keywords (single words or two-word phrases) that the
direction *is*, plus an explicit avoid-list of at least 3 named styles,
devices, or clichés the direction *is not*. Each avoid item names something
a generic build in this category would plausibly do. "Avoid bad design" is
not an avoid item; "avoid generic luxury branding" is.

**Worked example.** Keywords: `clean`, `fresh`, `neighborhood`, `organized`,
`human`, `clear`. Avoid: childish cartoon styling; generic luxury branding;
excessive gradients/glassmorphism/neon/heavy shadows; fake photography; fake
trust signals; dense decoration competing with prices/hours.

**Render check (Step 6).** For each keyword: point to one rendered element
that demonstrates it (e.g. "organized — the price rows align on a tabular
grid"). For each avoid item: confirm its absence from the render at 1440px
and 390px, including in hover/focus states. One avoid item found on the
page fails the field, even if the rest of the page is on-direction.

## Field 3 — Identity rule

**Definition.** How the business name/identity appears, stated as a rule,
not a preference: wordmark vs logomark, typeface treatment, weight range,
colour, and what is forbidden (invented slogan, logo, monogram, crest, seal,
tagline, or any mark implying an approved brand the brief does not supply).
If the brief supplies no logo, say so and state the text-only fallback. If
the brief supplies one, state the file and the usage rule.

**Worked example.** Text-only `Laundry Ceria` wordmark, weight 750–800,
ink/primary colour; no invented slogan, logo, monogram, crest or seal.

**Render check (Step 6).** Inspect the header and footer at 1440px and
390px: the identity appears exactly as the rule states (same text, weight
within the stated range, no added mark or slogan anywhere on the page,
including favicon, alt text, and social-meta previews if rendered). Any
invented mark or slogan fails the field.

## Field 4 — Colour table with planned contrast ratios

**Definition.** A table of every colour token the direction uses: token name,
hex, and role (what it is for, and what it is never for). Under it, a list
of every text/background pairing the design actually uses, each with its
planned contrast ratio. Every ratio for normal text must be above WCAG AA
4.5:1; large-text pairings (≥ 24px, or ≥ 18.66px bold) must be above 3:1 and
are labelled as large-text only. State the ratios as *planned* — the render
is the authority (see render check).

**Worked example.** Teal `#0F6B68`, ink `#172B3A`, paper `#F6F7F2`, white
`#FFFFFF`, mint `#DDEFEA`, muted `#52636C`, amber `#F0B54A`, border
`#DCE4DF`; planned ratios e.g. #0F6B68/#FFFFFF 6.32:1, #172B3A/#F6F7F2
13.52:1, #172B3A/#F0B54A 7.91:1 — all above 4.5:1.

**Render check (Step 6).** Measure every visible text node against its
background *as rendered* (computed styles, per the Step 6 contrast gate —
the darkest gradient stop, or the panel plus its opacity over the photo —
never the flat token table). Every measured ratio must meet the planned
ratio's threshold (4.5:1 normal text, 3:1 large text). A planned ratio that
does not survive the render fails the field, even if the table was correct
on paper. Focus indicators and borders are checked for contrast too.

## Field 5 — Type scale

**Definition.** The typefaces (at most two families, each with its fallback
stack), the weight range per role (display, section heading, card title,
body, navigation/button, eyebrow/metadata), and a size table per token:
desktop size, mobile size, line height. State the sizes as numbers, not
adjectives ("large headings" is not a type scale). State the loading rule
(fonts must not block rendering; fallbacks always work).

**Worked example.** Display 64/42 px, H2 44/32, H3 26/22, Lead 19/18, Body
16, Small 14, Micro 12; line heights 1.05–1.70; Plus Jakarta Sans (display)
/ Inter (body).

**Render check (Step 6).** Measure computed font sizes, weights, and line
heights from the render at 1440px and 390px and compare token by token
against the table. Each token must match within the table's stated range;
body text must meet the contract's minimum size; critical facts (prices,
units, hours, disabled explanations) must not render at the Micro size.
A token that renders outside its stated size/weight/line-height fails the
field.

## Field 6 — Layout, grid and spacing

**Definition.** The numbers the layout is built from: max content width,
reading width (max line length for running text), page gutters per
breakpoint, column composition per breakpoint, corner radii, card shadow(s),
and the no-overflow widths the page is checked at. Each breakpoint states
what changes and what stays the same.

**Worked example.** Max 1200 px, reading width 680 px, gutters 20/32/48 px
(mobile / from 768 px / from 1024 px), 12-column desktop, radius 10/16/24
px + pill, no overflow at 320/360/390/768/1024/1440 px.

**Render check (Step 6).** Measure from the render: content width and
reading width (longest text line) against the stated maxima; gutters at
each breakpoint; horizontal overflow (scroll width vs inner width) at every
listed width — any overflow > 1px fails the field. Confirm the column
composition at each breakpoint matches the stated composition (e.g. hero
split from the stated width, single column below the stated width).

## Field 7 — Component inventory

**Definition.** An inventory of every component/section the page contains,
numbered (CMP-01, CMP-02, …), each with: a name, a section/element
identifier, and one paragraph stating what it contains, what it must do,
and what it must *not* do. A component with no stated "must not do" is
incomplete. The inventory must cover the whole page — a section on the
render with no CMP entry is an unspecced section.

**Worked example.** CMP-01 preview notice through CMP-11 footer (notice,
header, hero, services & prices, turnaround, how-it-works, pickup/delivery,
hours+location, contact, footer), each with its content, behaviour, and
prohibitions (e.g. CMP-10: WhatsApp neutral disabled state — no href,
click, focus, number or QR).

**Render check (Step 6).** Walk the render top to bottom at 1440px and
390px: every CMP entry must be present, in the stated order, containing
what its paragraph requires and none of what its paragraph forbids. Count
the sections on the render; the count must equal the inventory count. A
missing, reordered, or extra section fails the field, as does any forbidden
element inside a component (e.g. a clickable disabled contact, an invented
trust signal, a photo where the spec requires abstraction).

## Field 8 — Interaction, focus and motion (where the direction needs it)

**Definition.** The interaction rules the direction depends on: primary and
secondary action treatments, navigation behaviour, disabled-state
treatment, focus-outline rule, and the motion budget (durations, what may
move, what never moves, reduced-motion treatment). Omit this field only if
the direction genuinely specifies no interaction beyond links and buttons —
and say so in one line if you omit it.

**Worked example.** Primary action teal fill / white label / ≥ 16 px text;
disabled WhatsApp neutral, no hover/focus/handler; focus outline 2–3 px
with offset; motion 150–220 ms for small transitions only, no autoplay /
carousel / parallax / delayed entrance, `prefers-reduced-motion` respected.

**Render check (Step 6).** Drive the render: tab through the page and
confirm a visible focus indicator on every interactive element; activate
each action and confirm the stated behaviour (including that disabled
states are truly inert — no href, focus, or handler); confirm motion
stays inside the stated budget and that the reduced-motion render shows
the finished static state. Any interaction outside the stated budget fails
the field.

## What this template is not

- Not a Visual Contract: it carries no machine-checkable schema, no
  validator, and no pass/fail counts. The contract (Step 4) is where a
  direction becomes checkable by machine; this template is where it becomes
  checkable by a human eye at Step 6.
- Not a pattern library: it does not name patterns or mandate any. Pattern
  selection (Step 3, from `docs/pattern-library.md` and `data/patterns/`)
  is recorded alongside the spec, not inside it.
- Not a brand: a direction spec written from a brief that supplies no brand
  must not invent one (see Field 3). Fictional/demo material stays labelled
  as the source labels it.
