# ADES iteration loop (Fase 12)

> **Status:** implemented in Fase 12 (12 Des 2026), **redesigned 12 Des
> 2026 by user direction correction: STEPWISE with operator approval —
> plus a BOUNDED EXPLORE mode added the same day (user direction
> 12 Des 2026 ~07:04) for the experience-building / exploration phase.**
> The loop has TWO modes (see §2):
>
> - **Stepwise (default):** each iteration STOPS at a short report and
>   waits for explicit operator ACC before anything is executed.
> - **Explore (`--explore`):** iterations run back-to-back WITHOUT
>   per-iteration ACC, each one deployed live so the operator can SEE
>   the site change — but only inside hard limits (§2.2): a required
>   max-iterations cap, only untried scaffolds, stop after a deployed
>   regression, gate failure aborts the run. The old unbounded
>   auto-runner (`--rounds`/`--candidates`, pick a winner, repeat)
>   was removed, not kept alongside.
>
> The loop is a machine that measures a render and proposes a contract
> change — it is **not** a taste judge. Read §4 before claiming anything
> about what it "sees".

## 1. The problem it answers

Senja and Arunika are good because the owner was the taste judge and
iterated dozens of times. ADES only stored the *results* of iteration
(gates, patterns, registry) — never the *process* (look at a render,
judge it, fix it, repeat). Versions v4–v6 were also one scaffold with
different numbers. The loop adds the process back, and the scaffolds
break the single shape — but the JUDGEMENT at each step stays with the
operator, by design.

## 2. Command — stepwise, with an approval point

```sh
# STEP 1 — ANALYZE (no execution):
ades iterate <contract.json> --content <content.json> \
  --step --out <workdir> [--report-dir <dir>] \
  [--iteration <n>] [--label <name>]

# STEP 2 — EXECUTE (explicit approval only):
ades iterate --execute <plan.json> --acc \
  --content <content.json> --out <dir>

# MODE EKSPLORASI (bounded, no per-iteration ACC — see §2.2):
ades iterate <contract.json> --content <content.json> \
  --explore --max-iterations <1-5> --out <workdir> \
  [--deploy-dir <dir>] [--label <name>]
```

```
contract v6 ──▶ ANALYZE ──▶ iter-N-report.md + iter-N-plan.json
                     │              │ status: MENUNGGU ACC
                     │              ▼
                     │         OPERATOR reads the report
                     │              │
                     │        ACC? ──YES──▶ EXECUTE --acc ──▶ new contract
                     │              │                         + index.html
                     │              │                         + critique
                     │              NO (or silent)
                     │              ▼
                     │         NOTHING RUNS.
                     │         Edit the plan, or re-run ANALYZE.
                     ▼
              (next iteration = ANALYZE again on the new contract;
               there is NO automatic chaining)
```

**Step 1 — analyze.** Renders the CURRENT contract, gates it,
critiques it from the render, and renders + gates + critiques one
candidate per scaffold (monument / proof-first / narrative). It
proposes ONE iteration (lowest critique score; tie → keep the current
scaffold, i.e. smallest change) and writes:

- `<report-dir>/iter-<n>-report.md` — short report: current condition
  (what the render shows, what is weak) + the plan in the five
  explicit categories (DIHAPUS / DIPERTAHANKAN / DITAMBAH / DIEDIT /
  DIKURANGI) + references (filled by the agent from independent
  search — see §2.4) + the ACC instruction.
- `<report-dir>/iter-<n>-plan.json` — the same plan, machine-readable,
  including the full proposed contract, with `status: "MENUNGGU ACC"`.

Then it STOPS. No site is built for release, no file outside
`<workdir>`/`<report-dir>` is touched, no next iteration starts.

**Step 2 — execute.** Only with `--acc` on the command line. Without
it, the command refuses (exit 1, nothing written). With it, the
proposed contract from the plan is built, gated (structural + repo
validator — a failing gate aborts the run), and critiqued; the result
lands in `--out` (index.html + visual-contract.json + critique.json +
EXECUTION_LOG.md). A plan whose status is not `"MENUNGGU ACC"` is
refused (no double execution). The next iteration starts by running
ANALYZE again on the new contract.

### 2.2 Mode eksplorasi (`--explore`) — kapan dipakai, apa batasnya

**Kapan:** fase membangun pengalaman / mengeksplorasi bentuk — saat
operator ingin MELIHAT website berubah live dari iterasi ke iterasi,
tanpa menjawab kartu ACC setiap kali. Bukan mode default, bukan mode
final: begitu bentuk mendekati final, kembali ke mode bertahap (§2.3).

**Cara kerja.** Satu perintah menjalankan iterasi beruntun. Tiap
iterasi: render + gate + kritik kontrak saat ini, lalu render + gate +
kritik tiap scaffold yang BELUM dicoba; pilih skor kritik terendah
(seri → urutan scaffold); terapkan revisi dari kritiknya sendiri;
build + gate + kritik ulang; jalankan qa-site + qa-commercial; tulis
laporan singkat (lima kategori DIHAPUS / DIPERTAHANKAN / DITAMBAH /
DIEDIT / DIKURANGI + referensi bertujuan, sama seperti laporan
bertahap); lalu DEPLOY — salin index.html + visual-contract.json +
qa/*.json ke `--deploy-dir` (default: direktori contoh live di
sebelah kontrak dasar). Push ke main (langkah agen, lewat connector)
yang membuat Pages menayangkan perubahan; tiap iterasi bisa dilihat
live di URL Pages contoh itu.

**Batas yang jelas (ditegakkan kode, bukan janji).**

| Batas | Aturan |
|---|---|
| Jumlah iterasi maks | `--max-iterations <1–5>` WAJIB diisi; tanpa itu perintah MENOLAK jalan (exit 1). |
| Bentuk baru saja | Hanya scaffold yang belum dicoba yang jadi kandidat. Dari 3 scaffold, satu run maksimal mencoba 2 bentuk baru — lalu berhenti ("semua scaffold sudah dicoba"). |
| Regresi | Iterasi yang skor kritiknya NAIK vs base tetap di-deploy SEKALI (supaya operator melihat kenapa ia buruk), lalu run BERHENTI. |
| Gate gagal | Kandidat/proposal yang gagal gate membatalkan iterasi dan menghentikan run — tidak pernah diperbaiki dengan melonggarkan gate. |
| Tidak ada kandidat | Bila tidak ada bentuk baru yang lolos gate, run berhenti. |

**Yang tetap dijaga di mode eksplorasi.** Gate yang sama (struktural
+ repo validator), QA yang sama (qa-site + qa-commercial, angkanya
dicatat di laporan tiap iterasi), laporan singkat yang sama, dan
larangan yang sama: tidak mengarang testimoni/klien/garansi, tidak
mengklaim nilai naik tanpa verdict operator. Satu-satunya yang
dihilangkan adalah titik ACC per iterasi — diganti batas di atas.
`operatorApproval` kontrak dicap otomatis per iterasi (nama run +
scaffold switch, faktual); field narasi lain (`majorDecisions`,
`signatureElement`) masih mendeskripsikan scaffold sebelumnya dan
wajib ditulis ulang manusia bila bentuk itu dipertahankan — laporan
iterasi menyatakan lag ini eksplisit.

**Kapan TIDAK pakai mode eksplorasi:** mendekati final (keputusan
bentuk sudah sempit, tiap perubahan harus disetujui dulu); perubahan
di luar scaffold/urutan (copy, palet, CSS — loop tidak bisa
melakukannya, lihat §4); dan segala hal yang menyentuh branch
produksi lain. Bila ragu, pakai mode bertahap.

### 2.3 Kembali ke mode bertahap ber-ACC

Run explore berakhir (batas tercapai / semua scaffold dicoba /
regresi di-deploy / gate gagal) dan TIDAK merangkai sendiri ke
iterasi berikut. Iterasi berikutnya adalah ANALYZE biasa pada
kontrak live:

```sh
ades iterate <kontrak-live> --content <content.json> --step --out <dir>
```

— yang berhenti di laporan MENUNGGU ACC seperti biasa. Tidak ada
flag untuk "lanjutkan explore otomatis"; explore baru = perintah
`--explore` baru dengan `--max-iterations` baru.

### 2.4 Independent reference search per iteration (mode bertahap)

At analysis time, ADES itself searches for references — websites OR
repos — relevant to THAT iteration's needs. Every reference that is
searched/used MUST have a clear, specific purpose (e.g. "needs a
stronger pricing presentation → find 3 sites with the best pricing
presentation", or "needs a testimonial pattern → find repo/skill X").
A reference without a specific purpose is not used. The iteration
report records, per reference: what it is, where it is from, what
purpose it serves, and what was taken from it (not just a link). The
analyze command emits the report with an empty references section;
the agent running the analysis MUST fill it from independent search
before asking for ACC. No reference may be claimed to "sell" without a
provable reason — record what was observed and the reasoning, not a
sales claim.

## 3. What the critique actually measures

`scripts/critique-render.mjs` measures only things that exist in the
rendered DOM/screenshot. Every finding names a concrete area (section +
y-range + measured value):

| Code | Measured from | Threshold |
|---|---|---|
| `hero-too-tall` | `.hero` height at 1440px | > 950px |
| `hero-cta-below-fold` | hero CTA `getBoundingClientRect().bottom` at 390px | > 844px |
| `proof-late` | proof section index in the rendered section list | > 2 |
| `section-too-tall` | any content section height at 1440px | > 1400px |
| `repeated-layout` | two adjacent sections sharing their first class | — |
| `whitespace-gap` | gap between consecutive rendered sections | > 48px |
| `column-imbalance` | max/min child heights in a card/strip grid | ratio > 1.8 |
| `jolt-out-of-middle-third` | gallery ("Contoh Nyata") index in the render | outside middle third |
| `low-contrast` | computed H1 color vs hero background (luminance ratio) | < 3:1 |
| `overflow-x` | `scrollWidth` vs `innerWidth` at 1440/390 | > viewport + 1px |
| `unloaded-images` | `<img>` with `naturalWidth === 0` after render | > 0 |

The critique never looks at the contract text to decide what is wrong —
it only looks at the render. The contract is only the thing that gets
edited in response.

## 4. What it CANNOT do (honest limits)

- **No taste.** "Does the hero feel luxurious?", "is the rhythm
  elegant?", "does this look like Senja (9/10)?" — no rule in this repo
  can answer those. The critique measures geometry, position, contrast,
  and repetition. A page can score 0 and still look mediocre; a page
  can score badly and still feel right. The final verdict is still the
  owner's eye (and the stranger test, which has never run).
- **No vision model inside the repo.** There is no image-understanding
  model in the runtime; the "critic" reads numbers out of the DOM and
  the screenshot files, it does not look at the pictures. A future step
  could send the screenshots to a vision model and let *it* write
  findings in the same `{code, severity, area, detail}` shape — the loop
  already accepts any finding with a known code, and ignores unknown
  codes instead of acting on them.
- **Cannot fix palette, CSS, or copy quality by itself.**
  `low-contrast` and `overflow-x` are reported as *not fixable by the
  loop* and left for a human: changing a palette token or a CSS rule is
  a design decision, not a reorder. The loop only ever reorders
  sections, switches scaffolds, or changes the hero handoff/framing.
- **Cannot invent trust.** Testimonials stay `[]` until a real client
  exists; the M3 warning still fires on every build. The loop does not
  touch copy claims, numbers, or proof.
- **Two rounds is not "dozens of iterations".** The loop automates the
  *mechanics* of iterate-and-check; it does not replace the dozens of
  judgement calls the owner made on Senja/Arunika. It makes each
  mechanical round cheap — the judgement still has to come from a human
  (or a vision judge) looking at the screenshots in
  `critique-shots/`. That is why the loop is stepwise: the operator
  judges each iteration's report before anything is executed.

## 5. Scaffolds

`contract.scaffold` is an **optional** top-level field
(`monument` | `proof-first` | `narrative`; absent = `monument`, so every
pre-Fase-12 contract validates unchanged). Both validators enforce the
value; the compiler warns on an unknown value instead of silently
defaulting. All three shapes pass the same gates.

| Scaffold | Hero | Order signature |
|---|---|---|
| `monument` | giant outline wordmark + marquee handoff, 42% side photo | v6 order (proof at 2) |
| `proof-first` | compact hero (30% photo, smaller H1, tighter padding), static-proof handoff (no marquee) | proof at 2, price pulled up behind process |
| `narrative` | text-led hero — photo becomes a full-width band *below* the headline | process at 2, proof demoted to 4 (M1 warns, honestly: story trades early proof for narrative) |

Monument pin rule (compiler fix, Fase 12): the wordmark pins + scales
only when the contract declares a pin motion pattern
(`pinned-hero-chapter`, like Senja). Without it, only the vanilla scroll
listener ships (scale + fade, no pin, no pin-spacer). Before the fix the
pin branch shipped for every wordmark hero and silently grew a
~60%-of-hero pin-spacer no motion budget counted — Pilot 1 v7 pre-fix
had its proof strip pushed from y≈839 to y≈1338 by it.

The differences are rendered by the compiler (`body.scaffold-*` CSS +
hero handoff/framing + section order in `src/compiler/iterate.mjs`),
not by editing numbers. `scaffoldFor()` in `src/compiler/compile.mjs`
is the single source of truth for the default.

## 6. Files

- `src/compiler/iterate.mjs` — pure variant/revision/scoring logic
  (`applyScaffold`, `reviseFromCritique`, `scoreCritique`,
  `isOrderSafe`) + the stepwise plan categorizer (`diffContracts`,
  `categorizePlan` — the five DIHAPUS/DIPERTAHANKAN/DITAMBAH/DIEDIT/
  DIKURANGI categories, plus DITUNDA for what the loop cannot do)
  + the explore guards (`explorePick`, `exploreStop` — §2.2).
  Unit-tested, no I/O.
- `scripts/critique-render.mjs` — Playwright render + measurement +
  findings JSON + screenshots. No new dependencies.
- `scripts/iterate-loop.mjs` — the stepwise runner: `analyze`
  (`--step`: render + critique + propose + write report/plan, then
  STOP at MENUNGGU ACC) and `execute` (`--execute <plan> --acc`:
  build + gate + critique the approved proposal), plus `explore`
  (`--explore --max-iterations <n>`: bounded iterations without
  per-iteration ACC, each deployed to `--deploy-dir` with a short
  report + qa-site/qa-commercial). The old auto multi-round runner
  was removed 12 Des 2026.
- `bin/ades.mjs` — `ades iterate` command (`--step` / `--execute --acc` / `--explore --max-iterations`).
- `test/iterate.test.mjs`, `test/scaffold.test.mjs`,
  `test/stepwise.test.mjs`, `test/explore.test.mjs` — tests.
