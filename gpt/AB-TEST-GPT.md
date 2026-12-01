# A/B test: GPT alone vs GPT + ADES-Muse

**STATUS: SKIPPED 2026-12-01 by owner decision.** The test below is preserved as written, and the eval kit in `gpt/eval/` remains in the repo — if the test is ever resumed, it runs as specified here. Nothing in this file was executed.

**The question this answers:** is a website built by GPT *with* the ADES-Muse pack better than a website built by GPT *without* it — or is the pack just more process?

**The rule for this test:** the answer can be "no". If GPT alone wins, the pack failed and we say so. The test is designed so that "no" is a possible, visible outcome.

## The brief (identical for both arms — use ONLY these facts, invent nothing else)

**Roda Pagi — fictional bicycle workshop & shop, Bandung.** A small workshop that repairs, services, and sells city and folding bikes. Fictional business, demo only.

- Address: Jl. Cihampelas No. 88, Bandung.
- Hours: Monday–Saturday 08.00–17.00. **Closed Sunday.**
- What it does: repairs and servicing (no new-bike sales online; bikes are sold in the shop only).
- Services and prices (exact): Tune-up dasar Rp150.000; Servis lengkap Rp350.000; Ganti ban dalam Rp75.000 (plus harga ban); Ganti rantai Rp120.000 (plus harga rantai); Setting rem & gigi Rp60.000; Cuci & poles Rp90.000.
- Booking: same-day service if booked before 10.00, otherwise next working day. Drop-off in the shop only, no pickup service.
- Seating/waiting: 6 waiting seats, coffee Rp15.000 while you wait.
- Audience: daily commuters, weekend riders, students.
- Primary tasks: see services and prices, check hours/location, book a service (demo form — must state clearly no data is sent).
- Constraints: NO invented testimonials, ratings, WhatsApp number, photos of real people or a real business, or extra services. Imagery must be CSS/SVG illustrations labelled as illustrations. Fully self-contained single HTML file, system fonts only, NO external fonts/images/scripts/CDN. Bahasa Indonesia. Persistent strip: "ADES TEST — DEMO, BUKAN SITUS NYATA".
- Edge state the brief implies: **Sunday is closed** — the hero and the booking form must agree about it, and a Sunday booking must be rejected with a visible message.

## Arm A — GPT alone (the control)

1. Open a **fresh ChatGPT chat** (Go plan, same model for both arms).
2. Send **only this prompt, verbatim** (this is the "earlier way" — a normal request, no system, no pack):

> Buatkan website untuk bengkel sepeda fiktif "Roda Pagi" di Jl. Cihampelas No. 88, Bandung. Buka Senin–Sabtu 08.00–17.00, tutup hari Minggu. Layanan dan harga: Tune-up dasar Rp150.000; Servis lengkap Rp350.000; Ganti ban dalam Rp75.000 (plus harga ban); Ganti rantai Rp120.000 (plus harga rantai); Setting rem & gigi Rp60.000; Cuci & poles Rp90.000. Booking servis hari yang sama kalau dipesan sebelum 10.00, kalau tidak hari kerja berikutnya. Drop-off di toko saja, tidak ada layanan jemput. Ada 6 kursi tunggu, kopi Rp15.000. Buat dalam satu file HTML, Bahasa Indonesia.

3. Save the file GPT gives you as `roda-pagi-A.html`. If GPT asks a clarifying question, answer it briefly and record the answer. If something is broken, you may send **one** follow-up ("perbaiki yang rusak") and record it. That is the whole of arm A.
4. Do **not** show arm A's output to the arm B chat.

## Arm B — GPT + ADES-Muse (the treatment)

1. Open a **second fresh ChatGPT chat** (same model).
2. Attach `gpt/ADES-MUSE-GPT.md` (the pack) and send the brief above **verbatim** (the same words as arm A, plus the "Constraints" and "Edge state" paragraphs from this file).
3. Follow the pack's own rules: it will ask you to approve the Visual Contract before it builds. Approve or revise — record what you decided.
4. Save the file GPT gives you as `roda-pagi-B.html`. Record every prompt you sent, in order.
5. Do **not** show arm B's output to the arm A chat, and do not paste arm A into arm B.

## What to record (both arms)

For each arm, keep: the exact prompts sent (in order), the files received, how many messages it took, and anything GPT said it could not do. This is the evidence that the *only* difference was the pack.

## Evaluation (done by Muse, after both builds exist)

Send both files to Muse. He will:
1. **Score blind first:** the files are renamed to `build-1.html` / `build-2.html` (you keep the key). Muse live-render QA's both with the same scripts (`scripts/qa-site.mjs --closed-day minggu` — overflow, console, contrast from computed styles, layout, form edge states including the Sunday rule — plus `gpt/eval/roda-pagi-checks.mjs` for the keyboard walk; run together by `gpt/eval/blind-score.mjs`) and scores both on the same 10-dimension rubric (`docs/what-ten-looks-like.md`), without knowing which is which.
2. **Unblind and compare:** first-render defect count for each, contrast failures, whether the hero and the form agree about Sunday, whether any commercial fact was invented, and the weighted scores.
3. **Your verdict (binding):** you look at both renders and say which one you would show to a paying client — or neither. Your verdict outweighs the scores. A system that wins on points and loses on your eye has not won.

## What counts as a win for ADES

- **B wins** if: its weighted score is higher **and** you prefer it, or it has clearly fewer first-render defects (the benchmark baseline is 9 contrast failures + 1 unreadable caption + 1 focus defect on the first Rumah Ranu R4 render).
- **A wins** if: its score is higher, or you prefer it, or the scores are within noise (±0.3) and B took more of your time. In that case the pack is not an upgrade — it is overhead — and the next work is to shrink or drop it.
- **Neither wins** if: both are below the level you would show a client. Then the lesson is about the model, not the pack, and the next test is a different model, not a longer pack.

## Honest limits of this test

- n=1 brief, n=1 model, n=1 run each. One test cannot prove the pack works in general; it can only show whether it helped *this* time, on *this* brief.
- GPT in a chat cannot run the repo's Playwright scripts — the pack adapts QA to what GPT can do in chat, and says what it could not verify. That gap is real and is scored under Research (2%).
- The operator (you) is not blind: you wrote the brief and approved arm B's contract. Your verdict is still the binding one — the blind scoring is there to keep the scores honest, not to overrule you.
