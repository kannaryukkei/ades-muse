# Mode-specific north-star evidence fields

**Source:** `kannaryukkei/ai-design-exploration-synthesis` @ `98e061de197cc744e962432dc56fee5b59f39f55`
— `core/ADES_PROJECT_BRIEF.md`, blob `bcaf4dd113cb036701e31353626c3f8b77e97c0a`
(§5, lines 106–132, re-fetched verbatim in this rank), `core/ADES_GUIDE.md` Rev 2.8,
blob `c3f0c0b1f060…` (north-star pack rules; see the fetch caveat in
`responsive-r2-qa.md` §1 header), commit `a1d9ccd` ("preserve mode-specific north-star
evidence fields"), PR #86 (kept North-star evidence for modes that require it, marked
NOT_APPLICABLE in single-agent).
**Status:** fields VERIFIED as listed; Muse adopts the *field list and the mode rule*,
not the north-star workflow itself (see §4).

## 1. What a north-star pack is (source)

A North-star Visual Pack is a set of generated visual frames made **after R1 and before
R2**, for modes whose workflow requires one. It is never a global pre-R1 answer. The
Guide requires exact-prompt operator approval before generation: the operator approves
the exact generation brief/prompt revision, and each frame carries an explicit
approve/reject decision for that exact prompt version. A north-star pack is evidence
about a visual direction, not a direction by itself — the approved one-page Visual
Contract remains the creative territory.

## 2. The fields (Brief §5, verbatim structure)

For each North-star Visual Pack, the Brief records:

- author / order (which design author made it, and in which order);
- frame paths or URLs;
- frame + prompt-approval evidence (the operator's approval of the exact prompt);
- exact approved prompt revisions and operator decisions;
- provenance (where each frame came from);
- rationale (why this pack, why these frames);
- rights (usage rights / permission basis for every frame);
- limitations (what the pack does not show, what failed, what is NOT_VERIFIED);
- same-author R2 decisions (what the same author decided in R2 after this pack).

The Brief also records, per author, an order table (R1 concepts / north-star / R2
candidate / status), the frozen candidate set, the R3 mode and evidence pack, evaluator
identities and conflicts, original verdict locations, the consolidated decision record,
and the governance outcome (`SELECT` / `SELECTIVE_SYNTHESIS` / `REJECT_ALL` /
`RE-EXPLORE` / `NOT_DECIDED`).

## 3. The mode rule (the point of this document)

The fields are **mode-specific**, not universal:

- In multi-agent / multi-author modes, the fields above are required for each pack.
- In `single_agent_end_to_end`, the North-star fields are **NOT_APPLICABLE with reason**:
  the approved Visual Contract is the creative territory and no three-concept R1/R2
  cycle is performed (Brief §5 line 109, re-fetched verbatim). The pack itself is
  optional and uncertainty-driven only — made only when the single agent genuinely
  cannot resolve a visual question from the contract and references alone.
- In other single-executor modes, one author row only; the applicable independent or
  human/mixed jury is recorded instead of a panel.

The guard test preserves this distinction: it asserts the Brief contains
`single_agent_end_to_end.*NOT_APPLICABLE` alongside the North-star fields. PR #86's
change is exactly this: keep North-star evidence for modes that require it, mark it
NOT_APPLICABLE in single-agent — do not delete the fields, and do not demand the pack.

## 4. What Muse adopts, and what it does not

**Adopted:**

- The field list (§2) as the record format for any visual-reference pack Muse creates
  when a north-star-like artefact is genuinely needed (for example, a generated
  reference board made to resolve a specific visual uncertainty before the direction is
  frozen). Record author, frame paths, exact-prompt approval, provenance, rationale,
  rights, and limitations — or record NOT_APPLICABLE with the reason.
- The mode rule (§3): in Muse's normal single-agent operation, no north-star pack is
  required. If one is made, it is optional, uncertainty-driven, and recorded with the
  fields above; it never replaces the Visual Contract, and it never triggers a
  three-concept R1 / R2 synthesis cycle. See
  `lean-single-agent-consistency.md` for the guard and the Brief §5 line 132 correction.
- The rights + limitations discipline: a generated frame's rights basis and its limits
  are recorded with the frame, not in a separate note. A frame without a rights basis
  is NOT_VERIFIED and cannot be presented as usable art direction.

**Not adopted:**

- The multi-author R1 → North-star → R2 cycle as a Muse procedure. Muse has one
  direction (Step 3), not a per-author R1 and a same-author R2.
- The author-order table, panel verdicts, and R3 jury machinery. Muse's approvals are
  the operator's: brief, contract, release (Step 7).
- Any requirement to generate a north-star pack before the direction. The Visual
  Contract is the territory; a pack is at most a supporting exhibit.

## 5. Evidence labels

- VERIFIED: the field list and the mode rule (Brief §5 re-fetched verbatim in this
  rank; Guide north-star rules per the Phase 2 full read of the identical blob).
- NOT VERIFIED: no Muse project has yet recorded a north-star pack in this format; the
  first such record is the test of this document.
