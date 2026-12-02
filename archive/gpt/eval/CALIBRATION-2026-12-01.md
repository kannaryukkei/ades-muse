# Calibration — Aman's 3/10 verdict on the Kedai Roti demo (2026-12-01)

Read this BEFORE filling the rubric on the real Roda Pagi blind run.
It does not change the harness, the fixture run, the sealed key, the repo,
or the run kit. It changes only how the scorer reads the rubric.

## The anchor (owner verdict, binding)

- 2026-12-01 19:14 WIB (12:14 UTC), side chat "ADES repository audit and
  comparison": Aman asked about kannaryukkei/ades-muse — is it 10/10 yet?
  His own verdict: the output is "masih jauh dari 10/10, mungkin 3/10
  maksimal, lacking di segala aspek."
- Muse's short answer in that chat agreed: system maybe 6–7, output 3/10
  is fair against the bar "bisa jualan beneran".
- This supersedes the demo self-score as an owner-scale number:
  `docs/what-ten-looks-like.md` scores the same demo **8.21/10**
  (Visual quality 8, Commercial usefulness 9). The rubric therefore
  inflates by roughly 5 points against Aman's eye. A QA-clean build can
  score 8 on this rubric and still be 3/10 to him. Do not repeat that
  inflation on Roda Pagi.

## Why 3/10 — grounded in the demo itself

Read from `~/workspace/ades-muse/examples/kedai-roti-arunika/index.html`
(489 lines) and its `qa/REPORT.md`, not from impression:

1. **Hero is a poster, no product.** Giant "07.00", no bread/coffee visual
   in the first viewport. The fresh-context critique flagged this and it
   was "not fixed by design". The only hero art is an SVG sun dome
   (`.glow`), hidden entirely at ≤560px — so on mobile the hero is pure
   text. Nothing makes a visitor hungry or want to go to Braga.
2. **No photography anywhere.** 3 inline SVGs total (brand mark, sun dome,
   small sun in the address block), all labelled illustrations. The
   REPORT's own gap-to-10 names "real photography/art direction" first.
3. **System fonts only, all headings uppercase 900.** No typographic
   voice; the "distinctiveness" is a colour + a big number.
4. **Menu is text rows, generic copy.** "Fermentasi alami, kulit renyah",
   "Berlapis, renyah di luar" — copy any bakery could claim. No sensory
   detail, no baker, no process, no reason this bakery over another.
5. **No trust, no real conversion path.** By brief design there are no
   testimonials/ratings/WhatsApp — but nothing replaces them either: no
   map, no shop photo, no "why us", no social proof of any honest kind.
   The form is demo-only ("tidak mengirim data ke mana pun").
6. **Residual dead space at 1440** (steps + form), noted in the REPORT
   critique as left for the owner to judge.

In short: the system proved it can produce a neat, defect-free poster.
Neat is what scored 8.21. "Bisa jualan" is what scores 3/10. The gap is
taste, photography, trust and desire — none of which the current QA
measures.

## Scoring rules for the real Roda Pagi run

Apply these when filling the blank rubric in the fresh SCORE-SHEET.md
that `blind-score.mjs` generates (it writes a new run dir each time —
this note is the scorer's instruction, not an edit to the fixture sheet
in `runs/test-2026-12-01/`):

1. **Anchor cap.** A build that shares the demo's signature defects —
   poster hero with no product visual in the first viewport, system-font
   only, text-only menu, no trust cue of any honest kind — scores at most
   **4/10 on Visual quality and at most 4/10 on Business/commercial
   usefulness**, whatever its QA verdict. QA PASS (0/0/0) is necessary,
   not sufficient: it cannot lift either dimension above 5 on its own.
2. **Judge the render, not the checklist.** Use the shuffled-render test
   from `what-ten-looks-like.md`: what business is it, and what does it
   feel like? A build that answers only the first question caps at 6
   on Visual quality.
3. **"Neither wins" threshold, now anchored.** The win rules already say
   neither wins if both are below the level Aman would show a client.
   Operationalise it: if both builds' owner-anchored weighted totals are
   below ~5/10, call neither the winner even if one beats the other —
   the lesson is about the model, not the pack. Do not let a 6.5-vs-6.0
   win hide the fact that both are 3/10 to him.
4. **Everything else stays.** Blind procedure, sealed key (open only
   after the rubric is filled), ±0.3 noise rule, Aman's verdict binding
   and outweighing the scores, per-arm notes (messages used, contract
   approved/revised/rejected on arm B).

## What this does NOT do

- Does not re-score the Kedai Roti demo, does not polish the demo
  (Aman ruled that out on 2026-12-01: improve the system, not the demo),
  does not touch `ades-muse` repo, harness scripts, the fixture run, or
  the CI workflow question (still unanswered, already asked twice today
  — do not re-ask it here).

## The v1.1 question this leaves for Aman (decision, not built yet)

Each lacking aspect maps to a system component that v1.0 does not have:

| Lacking aspect (his 3/10) | Missing system component |
|---|---|
| No real photography | Asset brief: real photos / honest illustration + per-image rights, as a mandatory contract field |
| Taste judged by the same model | Taste judge: fresh-context critique scored against live references, not just a defect list |
| Reference capture never verified live | Reference inspector live-capture verification (NOT VERIFIED in the sandbox — tunnel blocked) |
| No trust / no desire | Conversion checklist: honest trust cues + sensory copy + a real order path, as contract fields |
| System-font poster | Typography: real font pairing as a contract decision, not system-ui default |

Proposed order, unless he says otherwise: run the Roda Pagi test first
with this calibration (it costs him two ChatGPT chats, and it answers
whether the system helps another model at all), then pick the first v1.1
component from the evidence — not from a guess about which gap matters
most. If he would rather fix one component before testing, that is his
call; the test is still valid afterwards, only the pack version changes
and must be recorded.
