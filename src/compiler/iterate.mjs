/**
 * iterate.mjs — Fase 12: variant generation + critique-driven revision.
 * Fase 14 (§1b COMPILER_REBUILD_SPEC): the loop is no longer a
 * Pilot-1 reorder machine. Section order is expressed as ROLES
 * (I-01), order constraints come from roles (I-02), a scaffold switch
 * swaps scaffold + role order + hero shape and may carry a palette /
 * type declaration (I-03), reviseFromCritique can change layoutPattern,
 * add/remove sections, switch to ANY registered scaffold, and change
 * palette / typography / hero — and it must ATTEMPT contrast/overflow
 * fixes itself instead of throwing them to a human (I-04). Ties in
 * exploration are broken by diagnostic score, then at random, over
 * whatever scaffold registry is supplied (I-05). Composition prose is
 * never regex-patched: when the shape changes it is invalidated to an
 * explicit TODO to be regenerated from the actual render (I-06).
 * Diffs see palette, typography, hero, per-section layoutPattern and
 * section count, not just scaffold/patterns/order (I-07).
 *
 * Pure functions, no I/O, no browser. The loop runner
 * (scripts/iterate-loop.mjs) calls these, builds each variant with the
 * real compiler, critiques the real render (scripts/critique-render.mjs),
 * and feeds the critique back here for the next round.
 */
import { scaffoldFor } from './compile.mjs';
import { contrastRatio } from './contrast.mjs';

/** Scaffold registry known to this module (compile.mjs owns the
 *  canonical list; Fase 14 I-05: callers may pass a larger registry
 *  to explorePick/exploreStop/applyScaffold instead of this list). */
export const SCAFFOLDS = ['monument', 'proof-first', 'narrative'];

/**
 * I-01 — Section order per scaffold, expressed as ROLES, not section
 * names. A contract section declares its role in `sections[].role`;
 * the scaffold only permutes roles. Sections sharing a role keep
 * their relative order (stable sort). Role vocabulary (spec §1b):
 * hero, proof, argument, process, price, evidence, objection,
 * closing, footer — plus jolt (I-02), and the generic roles voices
 * (testimonial-type evidence), wall (references/credits wall), scene
 * (3D / signature scene) and info (hours/location-type info) that a
 * real page needs beyond the nine core roles. A role outside this
 * vocabulary is an honest failure, not a silent placement.
 */
export const KNOWN_ROLES = [
  'hero', 'proof', 'showcase', 'argument', 'voices', 'process', 'evidence', 'wall',
  'price', 'scene', 'jolt', 'objection', 'info', 'closing', 'footer',
  'cases',
];

export const SCAFFOLD_ROLE_ORDERS = {
  // Fase 17: 'showcase' is proof you can OPEN (live sites), not proof
  // numbers — it sits directly after 'proof' in every scaffold, so the
  // loop can never silently move the proof room away from the proof.
  // hero → proof → showcase → why → voices → process → cases → wall → price →
  // 3D → jolt → FAQ → info → CTA → footer.
  monument: ['hero', 'proof', 'showcase', 'argument', 'voices', 'process', 'evidence', 'wall',
    'price', 'scene', 'jolt', 'objection', 'info', 'closing', 'footer'],
  // Proof is the shape: price pulled up one slot (behind process).
  'proof-first': ['hero', 'proof', 'showcase', 'argument', 'voices', 'process', 'price', 'evidence',
    'wall', 'scene', 'jolt', 'objection', 'info', 'closing', 'footer'],
  // Story first: process moves to position 2, proof is demoted
  // (trades early proof for story); jolt stays mid-page.
  narrative: ['hero', 'process', 'argument', 'voices', 'proof', 'showcase', 'evidence', 'wall',
    'price', 'scene', 'jolt', 'objection', 'info', 'closing', 'footer'],
  // Fase 14 (v9) editorial-ledger: proof right after the hero, then the
  // argument, process, voices, cases, price, evidence, objections, info,
  // closing, footer — the declared v9 order. Fase 17: showcase right
  // after proof (the proof room follows the proof numbers).
  'editorial-ledger': ['hero', 'proof', 'showcase', 'argument', 'process', 'voices', 'cases',
    'price', 'evidence', 'objection', 'info', 'closing', 'footer'],
};

/** I-02 — the jolt is a ROLE, not a section name. A section whose
 *  role is 'jolt' must sit in the middle third; a contract with no
 *  jolt section has no jolt constraint at all. */
export const JOLT_ROLE = 'jolt';

/** Resolve a section's role, failing honestly (I-01/I-02). A section
 *  with no role, or a role outside KNOWN_ROLES, cannot be ordered:
 *  guessing from its name would silently re-impose the Pilot 1 /
 *  Roda Pagi coupling this rebuild removes. Legacy contracts without
 *  `sections[].role` must be annotated with roles before the loop
 *  can run on them — that annotation is the coordinator's job, not a
 *  silent fallback here. */
export function roleOf(section) {
  const role = section?.role;
  if (typeof role !== 'string' || role === '') {
    throw new Error(`section "${section?.name ?? '?'}" declares no role (sections[].role) — annotate it before ordering; refusing to guess from its name (Fase 14 I-01)`);
  }
  if (!KNOWN_ROLES.includes(role)) {
    throw new Error(`section "${section?.name ?? '?'}" declares unknown role "${role}" (known roles: ${KNOWN_ROLES.join(', ')}) — refusing to place it silently (Fase 14 I-02)`);
  }
  return role;
}

/** Order the sections of `contract` by the scaffold's ROLE order.
 *  Unknown scaffold → throw (never silently default to monument). */
export function orderSectionsFor(sections, scaffold) {
  const template = SCAFFOLD_ROLE_ORDERS[scaffold];
  if (!template) throw new Error(`unknown scaffold "${scaffold}" (known: ${Object.keys(SCAFFOLD_ROLE_ORDERS).join(', ')}) — refusing to default to another scaffold's role order (Fase 14 I-01)`);
  const rank = new Map(template.map((role, i) => [role, i]));
  const ordered = (sections ?? []).slice();
  // Validate every role up front: a contract with one undeclared role
  // fails whole, instead of half-ordering and half-guessing.
  for (const s of ordered) roleOf(s);
  ordered.sort((a, b) => rank.get(roleOf(a)) - rank.get(roleOf(b)));
  return ordered;
}

/**
 * Hard order constraints the loop must never break, read from ROLES
 * (I-02): hero first, footer last, closing (CTA) second-to-last when
 * present, no adjacent duplicate layoutPattern, jolt in the middle
 * third when a jolt section exists. Returns false (not a throw) so
 * callers can use it as a guard; a contract whose sections lack a
 * known role is unsafe by definition.
 */
export function isOrderSafe(sections) {
  if (!Array.isArray(sections) || sections.length === 0) return false;
  let roles;
  try {
    roles = sections.map((s) => roleOf(s));
  } catch {
    return false;
  }
  if (roles[0] !== 'hero') return false;
  if (roles[roles.length - 1] !== 'footer') return false;
  const closingIdx = roles.lastIndexOf('closing');
  if (closingIdx >= 0 && closingIdx !== sections.length - 2) return false;
  for (let i = 1; i < sections.length; i++) {
    if (sections[i].layoutPattern === sections[i - 1].layoutPattern) return false;
  }
  const joltIdx = roles.indexOf(JOLT_ROLE);
  if (joltIdx >= 0) {
    const lo = Math.floor(roles.length / 3);
    const hi = Math.ceil((2 * roles.length) / 3) - 1;
    if (joltIdx < lo || joltIdx > hi) return false;
  }
  return true;
}

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

function setPattern(contract, slug, present, source) {
  const patterns = Array.isArray(contract.patterns) ? contract.patterns : [];
  const idx = patterns.findIndex((p) => (p?.pattern ?? p) === slug);
  if (present && idx < 0) patterns.push({ pattern: slug, source });
  if (!present && idx >= 0) patterns.splice(idx, 1);
  contract.patterns = patterns;
}

/**
 * I-06 — composition prose is NEVER patched with regex (F31/F45:
 * the regex patch demonstrably lied in the live contract). iterate.mjs
 * is pure and has no renderer, so it cannot regenerate the
 * description from the actual render either. The honest move is to
 * INVALIDATE it: when the shape changes, the three fields that
 * describe the page as it renders NOW become explicit TODOs to be
 * regenerated from the real render by the runner — never a stale
 * sentence, never a regex-guessed one. (Deleting the fields outright
 * was rejected: validate-contract.mjs requires signatureElement and
 * hero.desktopComposition/mobileComposition non-empty and different,
 * so TODO placeholders keep the field present and the lie absent.)
 */
export function invalidateCompositionDescriptions(contract) {
  const hero = contract.hero ?? {};
  hero.desktopComposition = 'TODO: regenerate from the actual render — the hero shape changed and the previous desktop composition description is stale (Fase 14 I-06).';
  hero.mobileComposition = 'TODO: regenerate from the actual render — the hero shape changed and the previous mobile composition description is stale (Fase 14 I-06).';
  contract.hero = hero;
  contract.signatureElement = 'TODO: regenerate from the actual render — the page shape changed and the previous signature description is stale (Fase 14 I-06).';
  return contract;
}

/**
 * I-03 — Apply a scaffold to a contract (deep clone; the input is
 * untouched). A scaffold switch swaps: the scaffold name, the ROLE
 * order of sections, the hero shape (framing + handoff + wordmark
 * pattern), and — when the scaffold declares them — palette and
 * typography. The stylesheet and hero renderer themselves live in
 * compile.mjs (spec §1a C-02/C-03, another Fase 14 worker); this
 * function only declares the contract-level side of the switch.
 *
 * `scaffoldDef` (optional) is a scaffold declaration from the
 * registry, e.g. { palette: { tokens: [...] }, type: {...},
 * hero: { framing, handoff: { kind } }, wordmark: true/false,
 * marquee: true/false }. Without a definition, only the three
 * built-in scaffolds can be applied (their hero shape is the
 * long-standing one); a new scaffold name with no definition throws
 * instead of silently rendering as monument.
 * A static-proof handoff must not declare marquee persistentMotion:
 * declaring motion that does not render is a lie in the contract.
 */
export function applyScaffold(baseContract, scaffold, scaffoldDef = null) {
  const registry = scaffoldDef?.registry ?? SCAFFOLDS;
  if (!registry.includes(scaffold)) throw new Error(`unknown scaffold "${scaffold}" (known: ${registry.join(', ')})`);
  const contract = clone(baseContract);
  const previousScaffold = contract.scaffold;
  contract.scaffold = scaffold;
  contract.sections = orderSectionsFor(contract.sections ?? [], scaffold);
  const hero = contract.hero ?? {};
  const hadWordmark = (contract.patterns ?? []).some((p) => (p?.pattern ?? p) === 'monument-wordmark-hero');

  // Scaffold-declared palette / typography win when present (I-03).
  if (scaffoldDef?.palette) contract.palette = clone(scaffoldDef.palette);
  if (scaffoldDef?.type) contract.type = clone(scaffoldDef.type);

  const wordmark = scaffoldDef?.wordmark ?? (scaffold === 'monument');
  const marquee = scaffoldDef?.marquee ?? (scaffold === 'monument');
  const framing = scaffoldDef?.hero?.framing ?? (scaffold === 'narrative' ? 'text-led' : 'full-bleed-photo');
  const handoffKind = scaffoldDef?.hero?.handoff?.kind ?? (marquee ? 'marquee' : 'static-proof');

  setPattern(contract, 'monument-wordmark-hero', wordmark, wordmark ? 'Fase 12: Pangkas Senja' : undefined);
  if (!wordmark && hadWordmark) {
    // Wordmark removed below; the pattern removal itself is recorded
    // by diffContracts — no prose patching (I-06).
  }
  hero.handoff = { kind: handoffKind };
  if (handoffKind === 'marquee') {
    if (contract.motion && contract.motion.persistentMotion === undefined) {
      contract.motion.persistentMotion = { kind: 'marquee' };
    }
  } else if (contract.motion) {
    delete contract.motion.persistentMotion;
  }
  hero.framing = framing;
  contract.hero = hero;

  // Fase 14 (v9, 12 Des 2026): a demo-led hero carries its demo in TWO
  // places — hero.demo and an external.dependencies entry for the demo
  // URL (the validator requires every declared external URL to appear
  // in the built page). When the scaffold switch moves the hero away
  // from demo-led, nothing renders the demo any more — keeping the
  // dependency would make every candidate fail the gate (validator
  // 259/260: demo URL absent). Drop both together, so the declaration
  // always follows the hero that uses it. (Switching back TO demo-led
  // does not re-add them — the demo is a v9 content decision, not a
  // scaffold default.)
  if (framing !== 'demo-led' && hero.demo?.url) {
    const demoUrl = hero.demo.url;
    delete hero.demo;
    if (Array.isArray(contract.external?.dependencies)) {
      contract.external.dependencies = contract.external.dependencies.filter((d) => (d?.url ?? d) !== demoUrl);
    }
  }

  // The shape changed: composition prose from the old shape is stale.
  // Invalidate it (I-06) instead of regex-patching it into a new lie.
  if (previousScaffold !== scaffold || (wordmark !== hadWordmark)) {
    invalidateCompositionDescriptions(contract);
  }
  return contract;
}

// --- I-04 helpers: contract-level repairs for universal gates ---

/** Nudge a hex colour toward black or white by `step` (0..1). */
function shadeHex(hex, towardWhite, step) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(String(hex ?? '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const target = towardWhite ? 255 : 0;
    return Math.round(c + (target - c) * step);
  });
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * I-04 (contrast): attempt a real palette repair. For every
 * text-role token on every background/brand-role token that fails
 * WCAG AA (4.5:1 normal), move the text token away from the
 * background luminance in 10% steps (max 9 steps) until it passes.
 * Returns the list of token changes made, or [] when nothing could
 * be repaired (no tokens, unparseable hex, or already passing).
 */
export function repairContrast(contract) {
  const tokens = contract.palette?.tokens;
  if (!Array.isArray(tokens) || tokens.length === 0) return [];
  const roles = contract.colorRoles?.roles ?? {};
  const roleOfToken = (t) => roles[t.name] ?? t.role ?? '';
  const texts = tokens.filter((t) => /text/i.test(roleOfToken(t)));
  const bgs = tokens.filter((t) => /background|brand/i.test(roleOfToken(t)));
  if (texts.length === 0 || bgs.length === 0) return [];
  const changes = [];
  for (const text of texts) {
    for (const bg of bgs) {
      let ratio = contrastRatio(text.hex, bg.hex);
      if (ratio === null || ratio >= 4.5) continue;
      // Work on a COPY: a half-repair that never reaches 4.5:1 must
      // not be committed silently — the token keeps its old value.
      // Luminance of the background decides the direction: a light
      // background (high contrast vs black) needs dark text, a dark
      // background needs light text.
      const bgLum = contrastRatio(bg.hex, '#000000') ?? 1;
      const towardWhite = bgLum <= 4.5;
      let candidate = text.hex;
      let stepped = 0;
      while (ratio !== null && ratio < 4.5 && stepped < 20) {
        const next = shadeHex(candidate, towardWhite, 0.1);
        if (!next || next === candidate) break;
        candidate = next;
        stepped += 1;
        ratio = contrastRatio(candidate, bg.hex);
      }
      if (ratio !== null && ratio >= 4.5) {
        text.hex = candidate;
        changes.push(`${text.name} on ${bg.name} repaired to ${ratio.toFixed(2)}:1 (${stepped} step${stepped === 1 ? '' : 's'})`);
      }
    }
  }
  return changes;
}

/**
 * Revision rules: one critique finding -> one contract edit (or a
 * recorded skip). Returns { contract, applied: [], skipped: [] }.
 * Every edit is re-checked with isOrderSafe(); an unsafe edit is
 * skipped, never applied.
 *
 * I-04 — the loop can now change the SHAPE, not just the order:
 * layoutPattern of one section, add/remove a section, switch to ANY
 * registered scaffold, change palette / typography / hero. Contrast
 * and overflow are universal gates the loop must attempt to repair
 * (repairContrast / narrowing the offending section) — the old
 * "needs a human" branch for them is gone. A finding the loop truly
 * cannot act on (no target named, no lever in the contract) is still
 * recorded in `skipped` with the concrete reason, never silently
 * dropped — but "needs a human" is no longer the first answer.
 */
export function reviseFromCritique(baseContract, critique, options = {}) {
  const contract = clone(baseContract);
  const applied = [];
  const skipped = [];
  const findings = Array.isArray(critique?.findings) ? critique.findings : [];
  const registry = options.registry ?? SCAFFOLDS;
  // NB: contract.sections is REPLACED by move()/scaffold switches, so
  // always re-read it — never capture the array once.
  const secs = () => contract.sections ?? [];
  const idxOf = (name) => secs().findIndex((s) => s.name === name);
  const idxOfRole = (role) => secs().findIndex((s) => s.role === role);
  const move = (from, to, label) => {
    const next = secs().slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    if (!isOrderSafe(next)) {
      skipped.push(`${label}: skipped — would break order safety (hero first / closing second-to-last / footer last / adjacent patterns / jolt mid-page)`);
      return false;
    }
    contract.sections = next;
    applied.push(label);
    return true;
  };
  const setLayoutPattern = (section, pattern, label) => {
    const i = typeof section === 'string' ? idxOf(section) : secs().indexOf(section);
    if (i < 0) {
      skipped.push(`${label}: section "${section ?? '?'}" not found`);
      return false;
    }
    const next = secs().slice();
    next[i] = { ...next[i], layoutPattern: pattern };
    if (!isOrderSafe(next)) {
      skipped.push(`${label}: skipped — would break order safety`);
      return false;
    }
    contract.sections = next;
    applied.push(label);
    return true;
  };

  for (const f of findings) {
    const cur = scaffoldFor(contract);
    if (f.code === 'hero-cta-below-fold' || f.code === 'hero-too-tall') {
      // I-04: try every other registered scaffold, not just
      // proof-first — and never stop at "needs a human" while an
      // untried scaffold remains.
      let fixed = false;
      for (const candidate of registry) {
        if (candidate === cur) continue;
        const next = applyScaffold(contract, candidate, options.scaffoldDefs?.[candidate] ?? null);
        if (isOrderSafe(next.sections)) {
          contract.scaffold = next.scaffold;
          contract.sections = next.sections;
          contract.hero = next.hero;
          contract.patterns = next.patterns;
          contract.motion = next.motion;
          if (next.palette) contract.palette = next.palette;
          if (next.type) contract.type = next.type;
          applied.push(`${f.code}: scaffold ${cur} → ${candidate} (compact/different hero)`);
          fixed = true;
          break;
        }
      }
      if (!fixed) skipped.push(`${f.code}: every registered scaffold (${registry.join(', ')}) leaves the order unsafe — no scaffold switch applies`);
    } else if (f.code === 'proof-late') {
      // I-01: proof is a ROLE, not the name 'Bukti Angka'.
      const i = idxOfRole('proof');
      if (i > 1) move(i, 1, 'proof-late: proof section moved to position 2 (directly below hero)');
      else if (i === 1) skipped.push('proof-late: proof already at position 2 — finding is stale');
      else skipped.push('proof-late: no section with role "proof" in this contract');
    } else if (f.code === 'section-too-tall') {
      const i = idxOf(f.section);
      if (i >= 0 && i < secs().length - 3) {
        move(i, i + 1, `section-too-tall: "${f.section}" demoted one slot (was ${f.metric ?? ''})`);
      } else if (i >= 0) {
        // I-04: demotion is impossible near the end — change the
        // section's shape instead of dropping the finding.
        setLayoutPattern(f.section, 'single-column', `section-too-tall: "${f.section}" layoutPattern → single-column (cannot demote near CTA/footer)`);
      } else {
        skipped.push(`section-too-tall "${f.section ?? '?'}": section not found`);
      }
    } else if (f.code === 'repeated-layout') {
      // I-04: a repeated layout is a PATTERN problem, not only an
      // order problem — change the second section's pattern.
      const names = String(f.sections ?? '').split(' + ').map((s) => s.trim()).filter(Boolean);
      const i = names.length > 1 ? idxOf(names[1]) : -1;
      if (i > 0 && i < secs().length - 2) {
        const pattern = secs()[i].layoutPattern;
        const moved = move(i, i + 1, `repeated-layout: "${names[1]}" moved one slot later to break the repeat`);
        if (!moved || secs()[i + 1]?.layoutPattern === pattern) {
          setLayoutPattern(names[1], 'single-column', `repeated-layout (${f.sections ?? '?'}): "${names[1]}" layoutPattern → single-column`);
        }
      } else if (i >= 0) {
        setLayoutPattern(names[1], 'single-column', `repeated-layout (${f.sections ?? '?'}): "${names[1]}" layoutPattern → single-column (cannot separate by reorder)`);
      } else {
        skipped.push(`repeated-layout (${f.sections ?? '?'}): sections not found`);
      }
    } else if (f.code === 'change-layout-pattern' || f.code === 'layout-pattern-change') {
      const pattern = f.layoutPattern ?? f.to ?? f.pattern;
      if (!f.section || !pattern) skipped.push(`${f.code}: needs both a section and a target layoutPattern (got section=${f.section ?? '?'}, pattern=${pattern ?? '?'})`);
      else setLayoutPattern(f.section, pattern, `${f.code}: "${f.section}" layoutPattern → ${pattern}`);
    } else if (f.code === 'remove-section') {
      const i = idxOf(f.section);
      if (i < 0) skipped.push(`remove-section "${f.section ?? '?'}": section not found`);
      else {
        const next = secs().slice();
        const [removed] = next.splice(i, 1);
        if (!isOrderSafe(next)) skipped.push(`remove-section "${f.section}": skipped — would break order safety`);
        else {
          contract.sections = next;
          applied.push(`remove-section: "${removed.name}" removed (role ${removed.role ?? '?'})`);
        }
      }
    } else if (f.code === 'add-section') {
      const s = f.section;
      if (!s || typeof s !== 'object' || !s.name) skipped.push('add-section: finding must carry a section object with at least a name');
      else if (!s.role || !KNOWN_ROLES.includes(s.role)) skipped.push(`add-section "${s.name}": needs a known sections[].role (got "${s.role ?? '?'}" — refusing to place a role-less section)`);
      else {
        const next = secs().slice();
        // Default insert: before the closing section (which must stay
        // second-to-last), not before the footer.
        const closingAt = next.findIndex((s) => s.role === 'closing');
        const at = f.at ?? (closingAt >= 0 ? closingAt : Math.max(0, next.length - 1));
        next.splice(at, 0, s);
        if (!isOrderSafe(next)) skipped.push(`add-section "${s.name}": skipped — would break order safety`);
        else {
          contract.sections = next;
          applied.push(`add-section: "${s.name}" added (role ${s.role})`);
        }
      }
    } else if (f.code === 'change-scaffold') {
      const target = f.scaffold ?? f.to;
      if (!target) skipped.push('change-scaffold: finding names no target scaffold');
      else if (!registry.includes(target)) skipped.push(`change-scaffold → "${target}": not in the scaffold registry (${registry.join(', ')})`);
      else {
        const next = applyScaffold(contract, target, options.scaffoldDefs?.[target] ?? null);
        if (!isOrderSafe(next.sections)) skipped.push(`change-scaffold → "${target}": skipped — unsafe order`);
        else {
          contract.scaffold = next.scaffold;
          contract.sections = next.sections;
          contract.hero = next.hero;
          contract.patterns = next.patterns;
          contract.motion = next.motion;
          if (next.palette) contract.palette = next.palette;
          if (next.type) contract.type = next.type;
          applied.push(`change-scaffold: scaffold ${cur} → ${target}`);
        }
      }
    } else if (f.code === 'change-palette' || f.code === 'palette-change') {
      const tokens = f.palette?.tokens ?? f.tokens;
      if (!Array.isArray(tokens) || tokens.length === 0) skipped.push(`${f.code}: finding carries no palette tokens to apply`);
      else {
        contract.palette = { ...(contract.palette ?? {}), tokens: clone(tokens) };
        applied.push(`${f.code}: palette replaced (${tokens.length} tokens)`);
      }
    } else if (f.code === 'change-typography' || f.code === 'typography-change') {
      const type = f.type ?? f.typography;
      if (!type || typeof type !== 'object') skipped.push(`${f.code}: finding carries no typography declaration to apply`);
      else {
        contract.type = { ...(contract.type ?? {}), ...clone(type) };
        applied.push(`${f.code}: typography updated`);
      }
    } else if (f.code === 'change-hero' || f.code === 'hero-change') {
      const hero = f.hero;
      if (!hero || typeof hero !== 'object') skipped.push(`${f.code}: finding carries no hero declaration to apply`);
      else {
        contract.hero = { ...(contract.hero ?? {}), ...clone(hero) };
        invalidateCompositionDescriptions(contract);
        applied.push(`${f.code}: hero updated (composition descriptions invalidated for regeneration from the render)`);
      }
    } else if (f.code === 'whitespace-gap') {
      const i = idxOf(f.after);
      if (i >= 0 && i < secs().length - 3) {
        move(i + 1, i, `whitespace-gap: section after "${f.after}" pulled one slot earlier`);
      } else {
        skipped.push(`whitespace-gap after "${f.after ?? '?'}": cannot reorder around it — no safe slot`);
      }
    } else if (f.code === 'low-contrast') {
      // I-04: universal gate — the loop REPAIRS it (repairContrast),
      // it is no longer thrown to a human by default.
      const changes = repairContrast(contract);
      if (changes.length > 0) applied.push(`low-contrast (${f.area ?? '?'}): palette repaired — ${changes.join('; ')}`);
      else skipped.push(`low-contrast (${f.area ?? '?'}): no text/background token pair could be repaired automatically (no tokens, unparseable hex, or already passing) — operator must supply a new palette`);
    } else if (f.code === 'overflow-x') {
      // I-04: universal gate — narrow the offending section to the
      // single-column shape; without a named section there is no
      // contract lever to pull.
      if (f.section) setLayoutPattern(f.section, 'single-column', `overflow-x (${f.area ?? '?'}): "${f.section}" layoutPattern → single-column`);
      else skipped.push(`overflow-x (${f.area ?? '?'}): no section named in the finding — no contract lever to narrow`);
    } else if (f.code === 'column-imbalance') {
      skipped.push(`${f.code} (${f.area ?? '?'}): one card's content is much longer than its siblings; needs a content cut or CSS equal-height decision (no contract lever)`);
    } else if (f.code === 'unloaded-images') {
      skipped.push(`${f.code}: informational only — below-fold lazy images load on scroll; no contract edit applies`);
    } else if (f.code === 'jolt-out-of-middle-third') {
      // I-02: jolt is a ROLE, not the name 'Contoh Nyata'.
      const i = idxOfRole(JOLT_ROLE);
      if (i >= 0) move(i, Math.min(7, secs().length - 5), `jolt-out-of-middle-third: jolt section (role "jolt") moved back into the middle third`);
      else skipped.push('jolt-out-of-middle-third: no section with role "jolt" in this contract');
    }
    // Unknown codes are ignored deliberately: the loop only acts on
    // findings it understands; anything else stays in the critique log.
  }
  return { contract, applied, skipped };
}

/** Critique penalty: lower is better. A gate failure is not a score —
 *  the runner rejects that variant outright (score Infinity). */
export function scoreCritique(critique) {
  const weights = { critical: 10, major: 3, minor: 1 };
  let score = 0;
  for (const f of critique?.findings ?? []) score += weights[f.severity] ?? 1;
  return score;
}

/** Diagnostic score for tie-breaking in explorePick (I-05): how many
 *  distinct finding codes a candidate carries (fewer distinct problem
 *  kinds = cleaner, even at the same critique score). Callers may
 *  supply `diagnostics` directly on the candidate. */
export function diagnosticScore(candidate) {
  if (Number.isFinite(candidate?.diagnostics)) return candidate.diagnostics;
  const findings = candidate?.findings ?? [];
  return new Set(findings.map((f) => f.code ?? f.area ?? '?')).size;
}

/** One-line shape fingerprint, for the loop log: scaffold + order +
 *  palette (I-07: two pages that differ only in palette are NOT the
 *  same shape). */
export function shapeFingerprint(contract) {
  const names = (contract.sections ?? []).map((s) => s.name).join(' > ');
  const palette = (contract.palette?.tokens ?? []).map((t) => `${t.name}:${t.hex}`).join(',');
  return `${scaffoldFor(contract)} :: ${names}${palette ? ` :: palette[${palette}]` : ''}`;
}

// ------------------------------------------------------------------
// Fase 12 (koreksi arah 12 Des ~06:43) — stepwise loop: the plan for ONE
// iteration, in the operator's five explicit categories. Pure function:
// diff the base contract against the proposed contract and sort every
// change into DIHAPUS / DIPERTAHANKAN / DITAMBAH / DIEDIT / DIKURANGI.
// Revisions the loop could NOT apply (reviseFromCritique `skipped`)
// land in DITUNDA — they need a human, not a silent drop.
// ------------------------------------------------------------------
// Fase 12 (12 Des 2026) — mode EKSPLORASI. Berbeda dengan mode
// bertahap (analyze --step → MENUNGGU ACC → execute --acc), mode
// eksplorasi menjalankan iterasi BERULANG tanpa ACC per iterasi,
// khusus untuk fase membangun pengalaman / mengeksplorasi bentuk.
// Batasnya eksplisit dan ditegakkan runner (bukan janji):
//   - maks iterasi wajib diisi (1–5), tanpa itu runner menolak jalan;
//   - hanya scaffold yang BELUM dicoba yang jadi kandidat — dari
//     registry scaffold, maksimal 2 bentuk baru per run (Fase 14 I-05:
//     registry bisa berisi lebih dari 3 scaffold);
//   - iterasi yang skor kritiknya NAIK vs base (regresi) tetap
//     di-deploy sekali (supaya operator MELIHAT kenapa ia buruk),
//     lalu run BERHENTI;
//   - kandidat yang gagal gate membatalkan iterasi dan menghentikan run.
// Kembali ke mode bertahap: jalankan analyze --step pada kontrak live
// — iterasi berikutnya berhenti di MENUNGGU ACC seperti biasa.
/** Pick the next scaffold to explore: lowest critique score among
 *  gate-passing candidates whose scaffold differs from the current
 *  one. I-05: ties break by diagnostic score, then AT RANDOM — never
 *  by position in a scaffold list (the old tie-break silently crowned
 *  monument on every tie). `registry` (optional) is the scaffold
 *  registry to explore; it may hold more than the 3 built-ins. */
export function explorePick(currentScaffold, evaluated, registry = SCAFFOLDS) {
  const fresh = (evaluated ?? [])
    .filter((c) => c?.gate?.ok && Number.isFinite(c?.score) && c.scaffold !== currentScaffold
      && (registry.includes(c.scaffold)));
  if (fresh.length === 0) return null;
  fresh.sort((a, b) => (a.score - b.score)
    || (diagnosticScore(a) - diagnosticScore(b))
    || (Math.random() - 0.5));
  return fresh[0];
}

/** Stop conditions for an explore run. Returns { stop, reason } —
 *  reason is null while the run may continue. I-05: "all scaffolds
 *  tried" is measured against the supplied registry (or its length
 *  via `scaffoldCount`), not a hardcoded 3. */
export function exploreStop({ done, max, triedCount, regressionDeployed, noCandidate, registry, scaffoldCount }) {
  const total = scaffoldCount ?? registry?.length ?? SCAFFOLDS.length;
  if (done >= max) return { stop: true, reason: `batas maks ${max} iterasi tercapai` };
  if (regressionDeployed) return { stop: true, reason: 'iterasi regresi sudah di-deploy (skor kritik naik) — berhenti agar tidak makin jauh' };
  if (triedCount >= total) return { stop: true, reason: `semua scaffold sudah dicoba (${triedCount}/${total} di registry)` };
  if (noCandidate) return { stop: true, reason: 'tidak ada kandidat baru yang lolos gate' };
  return { stop: false, reason: null };
}

/** Structural diff between two contracts (I-07): scaffold, patterns,
 *  hero, order — plus palette, typography, hero content, per-section
 *  layoutPattern, and section count/add/remove. Two pages that differ
 *  only in palette or hero are NOT "identical" any more. */
export function diffContracts(base, proposed) {
  const basePatterns = new Set((base.patterns ?? []).map((p) => p.pattern ?? p));
  const proposedPatterns = new Set((proposed.patterns ?? []).map((p) => p.pattern ?? p));
  const patternsAdded = [...proposedPatterns].filter((p) => !basePatterns.has(p));
  const patternsRemoved = [...basePatterns].filter((p) => !proposedPatterns.has(p));
  const baseOrder = (base.sections ?? []).map((s) => s.name);
  const proposedOrder = (proposed.sections ?? []).map((s) => s.name);
  const sectionMoves = proposedOrder
    .map((name, to) => ({ name, from: baseOrder.indexOf(name), to }))
    .filter((m) => m.from >= 0 && m.from !== m.to);
  const sectionsAdded = proposedOrder.filter((name) => !baseOrder.includes(name));
  const sectionsRemoved = baseOrder.filter((name) => !proposedOrder.includes(name));
  const baseByName = new Map((base.sections ?? []).map((s) => [s.name, s]));
  const layoutPatternChanges = [];
  for (const s of proposed.sections ?? []) {
    const from = baseByName.get(s.name);
    if (from && (from.layoutPattern ?? null) !== (s.layoutPattern ?? null)) {
      layoutPatternChanges.push({ name: s.name, from: from.layoutPattern ?? null, to: s.layoutPattern ?? null });
    }
  }
  const paletteOf = (c) => JSON.stringify((c.palette?.tokens ?? []).map((t) => ({ name: t.name, hex: t.hex, role: t.role ?? t.roleText ?? '' })));
  const typeOf = (c) => JSON.stringify(c.type ?? null);
  const heroOf = (c) => JSON.stringify({
    framing: c.hero?.framing ?? null,
    handoff: c.hero?.handoff?.kind ?? null,
    h1Lines: c.hero?.h1Lines ?? null,
    highlightColor: c.hero?.highlightColor ?? null,
    actionColor: c.hero?.actionColor ?? null,
  });
  return {
    scaffoldChanged: scaffoldFor(base) !== scaffoldFor(proposed),
    fromScaffold: scaffoldFor(base),
    toScaffold: scaffoldFor(proposed),
    patternsAdded,
    patternsRemoved,
    handoffChanged: (base.hero?.handoff?.kind ?? null) !== (proposed.hero?.handoff?.kind ?? null),
    fromHandoff: base.hero?.handoff?.kind ?? null,
    toHandoff: proposed.hero?.handoff?.kind ?? null,
    framingChanged: (base.hero?.framing ?? null) !== (proposed.hero?.framing ?? null),
    fromFraming: base.hero?.framing ?? null,
    toFraming: proposed.hero?.framing ?? null,
    heroChanged: heroOf(base) !== heroOf(proposed),
    fromHero: JSON.parse(heroOf(base)),
    toHero: JSON.parse(heroOf(proposed)),
    paletteChanged: paletteOf(base) !== paletteOf(proposed),
    fromPalette: paletteOf(base),
    toPalette: paletteOf(proposed),
    typeChanged: typeOf(base) !== typeOf(proposed),
    fromType: typeOf(base),
    toType: typeOf(proposed),
    layoutPatternChanges,
    sectionCountChanged: baseOrder.length !== proposedOrder.length,
    fromSectionCount: baseOrder.length,
    toSectionCount: proposedOrder.length,
    sectionsAdded,
    sectionsRemoved,
    sectionMoves,
    sectionsKeptInPlace: proposedOrder.filter((name, i) => baseOrder[i] === name),
  };
}

/**
 * Sort a proposed iteration into the operator's five categories.
 * `revision` is the reviseFromCritique result ({applied, skipped}).
 * Content (copy, numbers, proof) is never touched by the loop, so it is
 * always listed under DIPERTAHANKAN — explicitly, not by omission.
 * I-07: palette / typography / hero / layoutPattern / section-count
 * changes are categorised too — a scaffold switch is no longer the
 * only visible shape change.
 */
export function categorizePlan(base, proposed, revision = { applied: [], skipped: [] }) {
  const d = diffContracts(base, proposed);
  const dihapus = [];
  const dipertahankan = [];
  const ditambah = [];
  const diedit = [];
  const dikurangi = [];
  const ditunda = [...(revision.skipped ?? [])];

  for (const p of d.patternsRemoved) dihapus.push(`pola "${p}" (tidak lagi dipakai)`);
  if (d.handoffChanged && d.fromHandoff === 'marquee') dihapus.push('marquee band di bawah hero (handoff jadi static-proof)');
  for (const s of d.sectionsRemoved) dihapus.push(`section "${s}" (dihapus dari halaman)`);
  for (const p of d.patternsAdded) ditambah.push(`pola "${p}"`);
  for (const s of d.sectionsAdded) ditambah.push(`section "${s}" (baru di halaman)`);
  // A wordmark pattern add/remove IS a hero edit, not just a pattern
  // line: the visible H1 changes shape. Say so in DIEDIT too, so the
  // operator sees the hero change in the category where it belongs.
  if (d.patternsAdded.includes('monument-wordmark-hero')) diedit.push('hero: H1 teks yang terbaca → wordmark brand (H1 teks tetap di DOM, visually-hidden)');
  if (d.patternsRemoved.includes('monument-wordmark-hero')) diedit.push('hero: wordmark brand → H1 teks yang terbaca');
  if (d.scaffoldChanged) {
    diedit.push(`scaffold "${d.fromScaffold}" → "${d.toScaffold}" (bentuk halaman berubah)`);
  }
  // Fase 14 (I-07) rewrote categorizePlan with generics and dropped the
  // DIKURANGI lines entirely — the category was always empty afterwards.
  // Restored (12 Des 2026, coordinator): these two lines describe the
  // KNOWN hero shapes of those scaffolds as defined in cssScaffold()
  // (proof-first: compact hero, photo 30%, smaller H1, tight padding;
  // narrative: photo demoted to a band below the headline). A future
  // scaffold with a compact hero adds its line here; the category must
  // never silently go empty again.
  if (d.scaffoldChanged && d.toScaffold === 'proof-first') dikurangi.push('tinggi hero (hero ringkas: foto 30%, H1 lebih kecil, padding rapat)');
  if (d.scaffoldChanged && d.toScaffold === 'narrative') dikurangi.push('dominasi foto hero (foto jadi band di bawah headline, bukan panel samping)');
  if (d.paletteChanged) diedit.push('palet berubah (token dan/atau warna — lihat diff palet)');
  if (d.typeChanged) diedit.push('tipografi berubah (keluarga/skala/berat — lihat diff tipografi)');
  if (d.heroChanged) {
    diedit.push(`hero berubah (framing "${d.fromHero.framing ?? '—'}" → "${d.toHero.framing ?? '—'}", handoff "${d.fromHero.handoff ?? '—'}" → "${d.toHero.handoff ?? '—'}")`);
  }
  if (d.handoffChanged && d.fromHandoff !== 'marquee') diedit.push(`hero handoff "${d.fromHandoff ?? '—'}" → "${d.toHandoff ?? '—'}"`);
  if (d.framingChanged) diedit.push(`hero framing "${d.fromFraming ?? '—'}" → "${d.toFraming ?? '—'}"`);
  for (const c of d.layoutPatternChanges) diedit.push(`"${c.name}" layoutPattern "${c.from ?? '—'}" → "${c.to ?? '—'}"`);
  if (d.sectionCountChanged) diedit.push(`jumlah section ${d.fromSectionCount} → ${d.toSectionCount}`);
  for (const m of d.sectionMoves) diedit.push(`"${m.name}" pindah posisi ${m.from + 1} → ${m.to + 1}`);
  for (const name of d.sectionsKeptInPlace) dipertahankan.push(`section "${name}" (posisi tetap)`);
  dipertahankan.push('semua copy, angka, proof, FAQ, dan harga (loop tidak menyentuh content pack)');
  return { dihapus, dipertahankan, ditambah, diedit, dikurangi, ditunda, diff: d };
}
