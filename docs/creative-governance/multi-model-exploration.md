# Multi-model exploration — an optional Step 3 mode

> **Status: method only. No corpus imported.**
> This document records a *method* learned from another repository. It does
> not import any exploration HTML, site, or prototype from that repository.
> The nine exploration HTML files (`exploration/r1/`, `exploration/r2/`) were
> skimmed (headings / tokens / structure), not fully read, and their import
> remains **gated** — do not copy them, do not copy the Sela site, and do not
> copy its R3 prototype on the authority of this document.

## Provenance

- **Source repository:** `kannaryukkei/sela-botanika-website`
- **Source commit (HEAD, `main`):** `93a80f2a7b6ff95d194f5df5ba5dfaa96d50bafe`
  (2026-11-20, "docs: clarify legacy Sela Botanika criteria after ADES 2.0")
- **Source files read in full** (GitHub MCP `get_file_contents`, re-verified
  2026-12-05 during ADES consolidation Phase 3; blob SHAs as returned):
  - `ADES_SHARED_REFERENCE_LEARNING.md` — blob `ae86dc41f368448b9e200bfb2a323ffdd4d9ddc9`
  - `ADES_R2_EVALUATION.md` — blob `e6f102fae58f1d19d4a0693b99b8343bbfcb0804`
  - `ADES_R3_SYNTHESIS.md` — blob `158e87409a068870a9c7736e049ee783c87c0654`
- **Source files known from the Phase 2 re-audit record only**
  (`~/workspace/ades-consolidation/reaudit/websites-and-search.md` §5; not
  re-read in Phase 3):
  - `ADES_R2_DELEGATION_PACK.md` — blob `61103fab…`
  - `ADES_R1_DELEGATION_PACK.md` — blob `2b2d6f9a…`
  - `ADES_PROJECT_BRIEF.md` — blob `1be5a91a…`
- **No discrepancy found:** the Phase 3 MCP re-reads of the three files above
  agree verbatim with the Phase 1 audit
  (`~/workspace/ades-consolidation/audit/sela-botanika-website.md`) and the
  Phase 2 re-audit record. Where this document quotes the source, it quotes
  the re-read text, not the audit summaries.
- **Ledger entry:** KNOWLEDGE_LEDGER.md **B4** (multi-model exploration +
  Lead synthesis + evidence grading). Related: **B7** (room-fit discovery),
  **B2** (benchmark-pack method — the same evidence-grading discipline
  applied to reference packs).
- **Divergence test source:** the five-axis test in §3 below is from the ADES
  Guide Revision 2.8, as verified in the Phase 2 re-audit of
  `kannaryukkei/ai-design-exploration-synthesis`
  (`~/workspace/ades-consolidation/reaudit/ai-design-exploration-synthesis.md`
  §1 — `core/ADES_GUIDE.md` read in full, 192,204 chars, blob
  `c3f0c0b1f060599611213064489b01c67b92919a`).

## What the source did

Sela Botanika was a fictional indoor-plant and botanical-styling studio
(Bandung scenario), an internal synthetic experiment, **not for release**.
Its real subject was multi-model design exploration:

1. **R1 — divergent concepts.** Three roster models (Gemini, DeepSeek, Meta
   Muse — free-tier consumer interfaces, exact model labels NOT_DISCLOSED)
   each produced one homepage concept. A GPT Lead also produced a concept,
   and one unattributed external submission was received and excluded from
   the roster count. Each R1 submission arrived with a closing comment
   (model label or NOT_DISCLOSED, 3+ independently inspected niche
   references + lessons, image provenance/rights, responsive/motion notes,
   tests not performed).
2. **R2 — full-site directions.** The same roster, plus GPT, each produced
   one materially distinct full-site direction — four complete directions in
   total: Muse "Ruang Hening" (warm cream/clay/bark/sage, tactile studio),
   Gemini "Atelier Botanika" (spatial/editorial, restrained typographic),
   DeepSeek "Catatan Lapangan" (Indonesian field-notes / folio index,
   paper/ink/lime/clay, original inline SVG plates, zero photos), GPT
   "Herbarium Ruang" (editorial herbarium). The distinct directions were
   **assigned in the brief, not emergent** — each participant was given a
   different territory to occupy.
3. **R3 — Lead synthesis.** The GPT Lead synthesised one integrated site
   ("Mulai dari ruang. Bukan dari nama." — an editorial room-reading
   journey), keeping the strongest transferable decision from each
   direction and recording what was rejected and why. The R3 headline
   itself originated in DeepSeek's R2 ("Catatan Lapangan"), not in the
   synthesis.

The shared-reference learning that fed R1/R2 was the Lead's synthesis of
the R1 submissions plus nine independently checked public references
(Patch Plants, Foliage Living, Bloomscape Plant Guides, The Sill
workshops, Léon & George, Seb's Urban Jungle, Botanical Designs by Tina,
Plunt, Our Infinite Nature), with agent-reported references that the Lead
had not independently confirmed kept separate and labelled
NOT_INDEPENDENTLY_VERIFIED (Siap Nanam, Rareform Plants, The Botanical
Archive).

## The R2 constraint set (adapted)

In the source, every R2 direction had to satisfy a common task contract.
Adapted to Muse, each direction generated in this mode must satisfy the
same contract — it is what forces directions to be *materially distinct*,
not reskins:

- Indonesian copy by default (or the brief's language), and the brief's
  scenario only — no invented addresses, hours, contacts, schedules,
  testimonials, delivery guarantees, checkout, payment, booking, or
  health/pet/air claims.
- A complete hero, a room-fit (visitor-situation) interaction, offer /
  category discovery, price bands, home/business styling, workshops (or
  the brief's equivalent learning/experience lane), FAQ/caveats, and an
  honest non-sending contact (a local preview/status message explaining
  that nothing is sent; no data stored or transmitted).
- All prices illustrative only, labelled as such.
- At least three meaningful imagery assets with captions and
  source/rights disclosures. Do not claim they depict the client's real
  premises, people, or inventory.
- One purposeful motion behaviour (in Muse: one purposeful effect from the
  contract's declared vocabulary), with a `prefers-reduced-motion`
  fallback. No autoplay or parallax that impairs reading.
- Responsive mobile/tablet/desktop intent, keyboard and focus behaviour,
  semantic controls, alt text, and working client-side simulations.
- Each direction ends with a closing note: references used + lessons,
  image provenance/rights, responsive and motion behaviour, and tests not
  performed.

## The divergence test — "distinct, not a reskin"

A direction counts as distinct only if it passes this test, taken from
the ADES Guide Rev 2.8 (verified via the re-audit record cited in
Provenance):

> Five-axis territory comparison is mandatory; each concept must differ
> materially on **at least 3 of 5 axes**: (1) hero/composition grammar,
> (2) page narrative/section rhythm, (3) image/art direction,
> (4) typography/material language, (5) navigation/interaction signature;
> **at least 2 must differ in both hero composition and page rhythm.**
> "A changed palette, font, stock image or decorative effect alone is not
> a distinct territory."

Apply it as follows:

- Write a **territory card** per direction: thesis, visitor/emotional
  intent, composition grammar, visual voice, experience signature,
  distinctive decision, main risk.
- Compare the cards axis by axis. A direction that differs only in
  palette, typeface, stock image, or decorative effect **fails** and must
  be reworked or dropped — it is a reskin, not a direction.
- Hero composition and page rhythm must both differ between at least two
  of the directions; if every direction shares the same hero grammar and
  the same section rhythm, the set has not diverged.

## The Muse adaptation — one agent, sequential directions

Muse is a **single agent**. Do not claim multiple models run in Muse, and
do not present this mode as multi-model execution. The adaptation is:

1. The single agent generates **2–3 directions sequentially**, one at a
   time, each written against its own assigned territory (assigned up
   front, as the Sela brief assigned territories — not left to emerge).
2. Each direction is written to the full R2 constraint set above and must
   pass the divergence test against the directions already written. A
   direction that fails the test is revised or discarded before synthesis.
3. The agent then acts as **Lead** over its own directions: it synthesises
   one integrated direction and records a kept/rejected audit per
   direction (see below). The synthesis is a decision, not a merge — it
   must not mechanically combine incompatible features, and rejected
   choices must not leak back in as template defaults.
4. The synthesised direction then goes through the normal Step 3
   anti-default review, the named aesthetic risk and signature element,
   and the Step 4 Visual Contract — exactly as a single direction would.
   This mode replaces only the *generation* of the direction, never the
   contract or the QA gates.

## Lead synthesis — kept/rejected audit

For each direction, record KEEP / ADAPT / REJECT with the strongest
transferable decision, its weakness or trade-off, and the reason. One
coherent thesis for the synthesised direction; incompatible features are
not combined.

Worked example — what the Sela R3 synthesis kept and rejected (from
`ADES_R3_SYNTHESIS.md`, re-read 2026-12-05):

| Source direction | Kept (as synthesis input) | Rejected / narrowed |
|---|---|---|
| DeepSeek "Catatan Lapangan" | Numbered folio/index structure; observation-first sequencing; the headline "Mulai dari ruang. Bukan dari nama." | Text-led folio as the whole site — the integrated site is more immediately navigable and more visual for first-time visitors |
| Muse "Ruang Hening" | Warm tactile clay/cream palette; room planner as interaction | Boutique-card-heavy composition — less card-heavy in the synthesis |
| Gemini "Atelier Botanika" | Spatial planning; restrained spatial grid; mobile drawer pattern | Kept as supporting cue only, not as a separate template |
| GPT "Herbarium Ruang" | Observe → Select → Compose → Learn as the primary task flow; observation before selection | Plant suggestions narrowed to non-diagnostic directions |

The synthesis also kept, per dimension: a single scroll-led page with
eight sections; warm paper / forest green / terracotta / restrained lime
with serif display + mono folio labels; three Unsplash photos with
visible contributor links and illustrative captions; a three-input
room reader + filter + home/business switch + FAQ + non-sending form; a
collapsed mobile nav with Escape/focus behaviour; a restrained scroll
progress line and one-time reveals with a no-motion fallback and full
reduced-motion bypass.

## Evidence grading — Lead-checked vs agent-reported

The Sela Lead distinguished, in writing, what it had checked itself from
what a participant merely reported. Adopt the same grading for every
claim this mode produces:

- **Lead-checked** — the agent (as Lead) independently inspected the
  source: opened the reference, read the file, ran the check. Cite the
  source and what was observed.
- **Agent-reported** — a claim carried over from a direction's own closing
  note or manifest that the Lead did not independently re-open or
  re-verify. Label it `agent-reported / NOT_INDEPENDENTLY_VERIFIED` and
  never let it support a contract line or a design decision on its own.
- **NOT_VERIFIED** — anything not checked at all: a URL is not render
  evidence; reading source code is not rendered QA; a declared test is
  not a passed test. A reference the agent did not render is NOT VERIFIED
  as visual evidence.

In the source this discipline produced, for example: Muse's R2 references
(Bloomscape, Hey Horti, Beards & Daisies) recorded as agent-reported
because the Lead did not independently inspect them; Gemini's references
(Patch Plants, Foliage Living, Bloomscape) flagged as overlapping the
shared R1 set rather than three newly researched R2 references; DeepSeek's
five manifest references recorded as agent-reported, not independently
verified. Static checks that *were* run were recorded as exactly what
they were — e.g. `node --check` syntax validation and a lightweight
HTMLParser stack scan are source checks, not HTML-validator or browser
tests.

## When to use this mode (optional) — and when not to

This mode is **optional, never mandatory**. The single direction in Step 3
remains the default. Use this mode only when it earns its cost:

- **Use it** when the brief is open or ambiguous, when the anti-default
  review keeps converging on the generic answer, or when the operator
  explicitly asks for divergent options before committing to a direction.
- **Do not use it** when the brief already determines the direction, when
  the budget is one pass, or as a way to avoid deciding — three
  directions with no synthesis is worse than one decided direction.
- **Cost:** 2–3 directions plus a synthesis audit is materially more work
  than one direction. Say so before starting, and stop at the synthesis:
  the synthesised direction is the one that goes into the contract. The
  unchosen directions are recorded as looked-at-and-rejected, not built.

## Procedure checklist

1. Confirm with the operator that the optional mode is wanted for this
   brief (it is opt-in; the default is one direction).
2. Assign 2–3 territories up front (different hero grammar, rhythm, and
   interaction signature — not different palettes).
3. Generate each direction sequentially against the R2 constraint set;
   write its territory card.
4. Run the divergence test on the set. Rework or drop any reskin.
5. Synthesise as Lead: one thesis, kept/rejected audit per direction,
   with evidence graded Lead-checked / agent-reported / NOT_VERIFIED.
6. Run the normal Step 3 anti-default review on the synthesised
   direction; name one aesthetic risk and one signature element.
7. Write the Step 4 Visual Contract from the synthesised direction only.
   The unchosen directions do not enter the contract.

## Limits of this method — read before relying on it

- **No R1 candidate was ever rendered or browser-tested** — all visual
  judgments in the source corpus are source-level only. The shared
  learning doc states this explicitly: "Static source inspection only;
  no candidate has been rendered or browser-tested by Lead."
- **Browser/rendered QA in the source is NOT_VERIFIED throughout.**
  The R2 evaluation records a blocked Playwright attempt
  (`ERR_BLOCKED_BY_ADMINISTRATOR`) and no screenshots; mobile/tablet/
  desktop rendering, interaction execution, GSAP runtime, image loading
  and crops, keyboard/screen-reader audit, performance, and
  cross-browser behaviour are all NOT_VERIFIED. The R3 prototype's own
  browser verification is recorded as limited.
- **Legacy criteria post-ADES 2.0.** The source HEAD commit reclassified
  Sela as legacy criteria; this method is a historical record of how one
  experiment was run, not a current-standard build. Do not relabel it as
  ADES 2.0-compliant.
- **Unsplash image rights NOT_VERIFIED.** Remote image availability,
  rights, and responsive crops were never verified in the source; one
  asset-manifest image returned a CDN cache miss on preview. Nothing in
  this document licenses any image.
- **Model labels NOT_DISCLOSED.** Roster attribution in the source is by
  filename only; no provider/model identity was inferred beyond that.
- **No new validator, schema, or workflow is introduced by this mode.**
  It is a documentation-only addition to Step 3. The Visual Contract
  validator, the QA scripts, and the approval gates are unchanged, and
  this mode adds no check to any of them.
