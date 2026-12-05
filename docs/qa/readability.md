# Readability is a rendered-audit item (ACFIX E8)

Readability is not a static claim. It is measured on the render, at
every width, by the rendered-audit gates (`docs/qa/rendered-audit.md`).
A type scale that looks right in the CSS can still read badly on the
page — and the ACFIX experiment proved it: the readability defects
below were found by the rendered audit and fixed in the implementation,
not by re-reading the stylesheet.

## The ACFIX case

Commit `2dc3b5ac` ("fix(qa): improve ACFIX text readability",
2026-11-17, in `kannaryukkei/web-studio-experiment-04-acfix-studio`)
touched only `04-build/src/styles.css`. The rendered audit had found:

- The muted text token too light for its surfaces: contrast
  4.18–4.30:1 on pale surfaces, below the 4.5:1 normal-text threshold.
- Eyebrow/kicker copy at 11px, price disclaimers at 13px, filter-figure
  captions at 11px — below the role floors the audit enforces.
- Twenty-five CSS font-size declarations below 11px.

The fix, verified by Run #39 (the rendered audit, not a code read):

- Muted token darkened: `#657477` → `#536267` in the stylesheet.
  (The ACFIX design docs record the new value as `#566568` — a
  discrepancy in the source itself, unresolved. Both values are darker
  than `#657477`; cite the CSS value when judging the render.)
- Eyebrow raised 11px → 15px (letter-spacing .18em → .1em); the
  card kicker split out as its own 15px rule; price disclaimers
  13px → 15px including the mobile override; filter-figure captions
  11px → 15px; banner-divider opacity .45 → .6.
- The 25 sub-11px declarations raised to the 11px metadata floor.
- Body/supporting copy normalized to at least 15px, controls and
  navigation kept at or above 13px, disclosures at or above 13px.

After the fix, Run #39 measured every visible matching text instance
by role at all nine widths: zero floor violations, 90–95 contrast
samples per viewport, zero failures, zero skipped.

## The rule for Muse builds

- A readability claim ("body copy is 15px", "the muted token passes
  AA") is worth nothing until the rendered audit measures it. Run
  `qa-site.mjs --rendered-audit` and read the per-width role counts
  and contrast samples in `qa.json`.
- When the audit finds a readability defect, fix the implementation
  (token, size, or both) and re-run the audit. Do not fix the claim —
  do not relabel a 13px paragraph as metadata to make the floor pass.
  The `data-qa-role` override exists for copy the tag genuinely
  misclassifies (a price note in a `<p>` is a disclosure); using it to
  hide a real body-copy violation is a fake check, and the audit
  treats it as one.
- Record the discrepancy, not just the fix: the ACFIX muted-token
  mismatch (`#536267` in CSS vs `#566568` in the docs) is the kind of
  drift a static read never catches, because the two files agree that
  the token was darkened and disagree about what it became. The render
  is the arbiter — measure the computed colour, not the documented one.
