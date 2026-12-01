# Roda Pagi — blind-scoring kit

The evaluation kit for the GPT A/B test (`gpt/AB-TEST-GPT.md`). When Aman brings back `roda-pagi-A.html` (GPT alone) and `roda-pagi-B.html` (GPT + ADES), one command scores both blind:

```
node blind-score.mjs roda-pagi-A.html roda-pagi-B.html
```

It shuffles the two files into `build-1` / `build-2` (the mapping is sealed in `.sealed/key.json` and is never printed), runs the QA scripts on each, and emits a score sheet to fill in blind. Unblind only after the rubric is filled for both builds.

## Why this kit exists

`gpt/AB-TEST-GPT.md` promises blind scoring with "the same scripts (`qa-site.mjs` — … form edge states including the Sunday rule)". That was not true as-is: `qa-site.mjs` is the Kedai Roti bakery script and its closed-day step hard-codes **Monday**. Roda Pagi closes **Sunday**. Proven live on a correct synthetic Roda Pagi page: the original script FAILs a correct build (`Monday date neither rejected nor confirmed — date=2026-12-07`), and its confirmation detector only matches `confirm`/`ringkasan`/`summary` ids, so an Indonesian `id="konfirmasi"` is invisible. This kit fixes both: `qa-site-roda-pagi.mjs` is the Sunday-patched QA, `roda-pagi-checks.mjs` is the keyboard + fact checker (including Indonesian confirmation detection). The same-day-before-10.00 rule is NOT automated — it is a manual scoring item.

## Files

- `qa-site-roda-pagi.mjs` — Playwright rendered QA, Sunday close, Indonesian confirmation detection.
- `roda-pagi-checks.mjs` — keyboard walk + fact checks.
- `blind-score.mjs` — shuffles, runs both scripts per build, emits the blind score sheet. The sealed key is created fresh at run time; nothing in this repo knows which build is which.
- `CALIBRATION-2026-12-01.md` — read before scoring: the owner's 3/10 verdict on the Kedai Roti demo and why the rubric inflates ~5 points against his eye. Do not repeat that inflation here.
