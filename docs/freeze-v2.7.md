# FREEZE v2.7 — ADES-Muse Visual Contract freeze note

Status: APPROVED by Muse per user delegation 11 Dec 2026 (the user delegated
all ADES blocker decisions to Muse on 11 Dec 2026 ~07:05, for decisions that
are good for ADES and move it toward a commercial website product). This file
is the freeze record for `docs/freeze-v2.7.md`. It records what Fase 1
verified from the repo at head `main 84621e86` (5 Dec 2026).

## 1. v2.7 is canonical

Verified 11 Dec 2026 from the repo:

- `package.json` version `2.7.0`.
- `README.md` L11: "Visual Contract v2.7 is canonical for new projects".
- `schemas/visual-contract-v2.7.schema.json` — `"const": 2.7`, 3,813 lines.
- Validator `scripts/qa-creative-contract-v2.7.mjs` (2,503 lines, zero deps,
  hand-rolled; usage `node scripts/qa-creative-contract-v2.7.mjs <contract.json>`).
- Fixture `test/fixtures/v27-static-site/` (Pangkas Senja barbershop, 1,143-line
  contract + rendered `index.html` with FAQ accordion).
- Scripts `qa:v27`, `qa:v27:fixture`, `qa:v27:static` already point at the v2.7
  validator.

**Decision recorded: v2.7 is THE canonical contract for new projects. No new
contract may be written against v2.2–v2.6.**

## 2. Contradiction resolved (decided by Muse, 11 Dec 2026)

`docs/operating-guide.md` §4 said "v2.6 remains supported (the canonical
contract on main). v2.7 is the contract the after-runs use" — which
contradicted README's "v2.7 is canonical for new projects". Resolution
applied in this batch (`docs/operating-guide.md` §4, one paragraph
corrected): **v2.7 canonical for new projects, v2.6 supported + frozen**.
No longer awaiting an owner decision.

## 3. Frozen — do not write new contracts against these

| Version | Schema | Validator | Fixture | Status |
|---|---|---|---|---|
| v2.6 | `schemas/visual-contract-v2.6.schema.json` | `scripts/qa-creative-contract-v2.6.mjs` | `test/fixtures/valid-v2.6-contract.json` | Supported + frozen |
| v2.5 | `schemas/visual-contract-v2.5.schema.json` | `scripts/qa-creative-contract-v2.5.mjs` | `test/fixtures/valid-v2.5-contract.json` | Frozen |
| v2.4 | `schemas/visual-contract-v2.4.schema.json` | `scripts/qa-creative-contract-v2.4.mjs` | `test/fixtures/valid-v2.4-contract.json` | Frozen |
| v2.3 | `schemas/visual-contract-v2.3.schema.json` | `scripts/qa-creative-contract-v2.3.mjs` | `test/fixtures/valid-v2.3-contract.json` | Frozen |
| v2.2 | (archived) | `scripts/qa-creative-contract.mjs` (generic v1.2/v2/v2.1/v2.2) | — | Archived; generic validator retained ONLY to certify the frozen Roda Pagi v2.2 contract until migration lands |
| v1.2–v2.2 | `archive/` | — | — | Archived, do not edit (README L248–250) |

This closes open item F8 in the operating guide (retention of v2.3–v2.5 was
"pending — NOT rejected yet"): **closed as retained frozen** (decided by
Muse, 11 Dec 2026; the operating guide §4 now says so).

## 4. What still points at old versions (must be fixed by the migration, not by editing history)

- `examples/roda-pagi/visual-contract.json` — v2.2, 734 lines. Migrated in Fase 1
  (see `patches/roda-pagi-visual-contract.v2.7.json`); the migration patch is
  ready to submit, not yet pushed.
- `examples/roda-pagi/index.html` — demo strip + footer say "ADES v1.1".
  Patched to v2.7 in `patches/roda-pagi-index.html.patch.md`.
- `package.json` scripts `qa`, `qa:contract`, `qa:roda-pagi` — pointed Roda
  Pagi through the generic v2.2 validator. Corrected in this batch to the
  v2.7 validator (`scripts/qa-creative-contract-v2.7.mjs`).
- `kits/react-vite/creative-contract.example.json` — schema-v2 placeholder that
  fails its own runner. **Stays schema-v2 in Fase 1, NOT migrated** (separate
  work; it is a kit placeholder, not a project contract).

## 5. Not verified in Fase 1

- `gpt/ADES-MUSE-GPT.md` version references were not checked against v2.7.
- Test-count claims are inconsistent (README repo map: 201 tests; operating
  guide §7: 219/219 on the Phase 4 branch; earlier audit: 201 → 214 → 219).
  No count is claimed until a local `npm test` run is observed.
- CI is dead (GitHub Actions billing unpaid, quota exhausted — per audit).
  The workflow file `.github/workflows/ades-quality.yml` is intact (1,759 B)
  and is the file the kit workflow test reads; the kit-quality job added in
  this batch (`kit-quality`, working-directory `kits/react-vite`) does not
  revive CI by itself.

## 6. Freeze rule going forward

1. New projects: v2.7 only.
2. Existing frozen contracts: certify with their own frozen validator; never
   re-validate a frozen contract against a newer validator (the v2.7 validator
   deliberately fails older contracts on the newer gates — see its header).
3. Any change to a frozen schema/validator/fixture is a version bump, not an
   edit in place.
4. The next version (v2.8, if any) is a new schema + validator + fixture, and
   v2.7 moves to the frozen table above.
