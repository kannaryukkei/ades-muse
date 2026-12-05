# Sela Botanika — Provenance (Phase 4, rank 5)

**Source:** `kannaryukkei/sela-botanika-website` @ `93a80f2a`
("docs: clarify legacy Sela Botanika criteria after ADES 2.0") —
`index.html`, `assets/js/main.js`, `assets/css/styles.css`, read via
GitHub MCP 2026-12-05 and quoted verbatim.

**What was taken:** the patterns only — "Room-fit / discovery-by-need"
(`docs/body-patterns.md` §9: the `baca-ruang` room reader, three radio
groups — light / care time / room scale — with a client-side-only
`aria-live` result panel), the B10 token set (`:root`, read in full),
and the "one purposeful GSAP behaviour + reduced-motion fallback"
motion note. Patterns, not the site. **No site files were copied into
this repo**; there is no Sela fixture here.

**Status labels (travel with the patterns):**

- **Source-level only.** The files were read at the named SHA; the site
  was not rendered or driven in a browser for these entries. A rendered
  check of the Sela fixture at 1440/390 and a Phase 4 site for a
  comparable service brief using the pattern are both owed.
- **GSAP runtime NOT_VERIFIED.** The `main.js` guards
  (`prefers-reduced-motion` + `window.gsap` presence) are source-level
  evidence only; no browser run has confirmed the behaviour.
- **Legacy criteria post-ADES 2.0.** The Sela exploration corpus uses
  legacy criteria; the room-fit pattern is taken from the prototype,
  not from the Sela R2 benchmark build (which lost both its verdicts,
  0/2 — a different artefact; its verdict does not transfer).
- **Unsplash image rights NOT_VERIFIED** (ledger B4). The hero visual
  is an Unsplash photograph; no image was copied or reused here.

**Correction found on re-verification:** no element literally named
"light-map" or "finder" exists at `93a80f2a` — the hero visual is a
photograph, not an SVG light-map, and the "3-input finder" is the
room-reader form itself. The light dimension is fieldset 01 of the
reader ("Cahaya di titik pot"). The pattern entry describes the room
reader as read, not as the ledger's shorthand had it.
