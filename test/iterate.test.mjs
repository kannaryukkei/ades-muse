/**
 * iterate.test.mjs — Fase 12: variant generation + critique revision.
 * Fase 14 (§1b COMPILER_REBUILD_SPEC): the loop is no longer a Pilot-1
 * reorder machine. Section order is expressed as ROLES (I-01), order
 * constraints come from roles (I-02), reviseFromCritique can change the
 * SHAPE and must ATTEMPT contrast/overflow repairs instead of throwing
 * them to a human (I-04), explore ties break by diagnostic score then
 * at random (I-05), and composition prose is never regex-patched — it
 * is invalidated to an explicit TODO on a shape change (I-06).
 *
 * Pure logic only (no browser, no network). Uses the live Pilot 1
 * contract as the base — the same contract the loop runs on. Since the
 * v9 migration the live contract DECLARES roles (incl. the v9-only role
 * 'cases'); the fixture still annotates its own copy (ROLE_BY_NAME below)
 * because the three classic scaffolds order the 14-role set, and 'cases'
 * is normalised to 'evidence' there. Asserts only shape properties,
 * never a specific scaffold value, so the tests stay green whichever
 * scaffold wins the loop.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCAFFOLDS, SCAFFOLD_ROLE_ORDERS, applyScaffold, categorizePlan, diffContracts,
  invalidateCompositionDescriptions, isOrderSafe, orderSectionsFor,
  reviseFromCritique, scoreCritique, shapeFingerprint,
} from '../src/compiler/iterate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = JSON.parse(readFileSync(join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json'), 'utf8'));

// Fase 14 (I-01): the loop orders by sections[].role — the live Pilot
// contract declares none yet, so the fixture annotates its own copy.
const ROLE_BY_NAME = {
  Hero: 'hero', 'Bukti Angka': 'proof', 'Tiga Situs, Tiga Bentuk': 'showcase', 'Kenapa ADES': 'argument',
  Testimoni: 'voices', 'Cara Kerja': 'process', 'Layanan & Harga': 'price',
  'Studi Kasus': 'evidence', 'Dibangun Dengan': 'wall', 'Adegan 3D': 'scene',
  'Contoh Nyata': 'jolt', FAQ: 'objection', 'Jam & Lokasi': 'info',
  'Siap Pesan?': 'closing', Footer: 'footer',
};
function roleAnnotated() {
  const c = JSON.parse(JSON.stringify(BASE));
  c.sections.forEach((s) => { s.role = ROLE_BY_NAME[s.name]; });
  return c;
}

test('iterate: three scaffolds exist and each has a distinct ROLE order', () => {
  assert.deepEqual([...SCAFFOLDS].sort(), ['monument', 'narrative', 'proof-first']);
  const orders = SCAFFOLDS.map((s) => SCAFFOLD_ROLE_ORDERS[s].join('|'));
  assert.equal(new Set(orders).size, 3, 'scaffold role orders must all differ');
  for (const s of SCAFFOLDS) {
    assert.equal(SCAFFOLD_ROLE_ORDERS[s][0], 'hero', `${s}: hero first`);
    assert.equal(SCAFFOLD_ROLE_ORDERS[s].at(-1), 'footer', `${s}: footer last`);
    assert.equal(SCAFFOLD_ROLE_ORDERS[s].length, 15, `${s}: all 15 roles (14 + showcase since Fase 17 — proof you can open, directly after proof)`);
  }
});

test('iterate: applyScaffold changes the SHAPE (order + hero), not just a number', () => {
  const base = roleAnnotated();
  const variants = SCAFFOLDS.map((s) => applyScaffold(base, s));
  const shapes = variants.map(shapeFingerprint);
  assert.equal(new Set(shapes).size, 3, 'three scaffolds must fingerprint differently');
  // Hero differences are real, not cosmetic:
  const [mon, pf, nar] = variants;
  assert.ok((mon.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero'), 'monument keeps the wordmark pattern');
  assert.ok(!(pf.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero'), 'proof-first drops the wordmark');
  assert.ok(!(nar.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero'), 'narrative drops the wordmark');
  assert.equal(mon.hero.handoff.kind, 'marquee', 'monument keeps the marquee handoff');
  assert.equal(pf.hero.handoff.kind, 'static-proof', 'proof-first has no marquee band');
  assert.equal(nar.hero.handoff.kind, 'static-proof', 'narrative has no marquee band');
  assert.equal(nar.hero.framing, 'text-led', 'narrative is text-led');
  assert.equal(pf.hero.framing, 'full-bleed-photo', 'proof-first keeps the photo hero');
  // A static-proof handoff must not declare marquee persistent motion.
  assert.equal(pf.motion.persistentMotion, undefined, 'proof-first declares no marquee motion it does not render');
  assert.equal(nar.motion.persistentMotion, undefined, 'narrative declares no marquee motion it does not render');
  assert.equal(mon.motion.persistentMotion?.kind, 'marquee', 'monument keeps its marquee motion');
  // Input untouched: applyScaffold clones; the base contract's scaffold
  // and patterns are identical before and after (whichever version the
  // live Pilot file is — v6 had no scaffold field, v7 has "monument").
  const before = JSON.stringify(base);
  applyScaffold(base, 'narrative');
  assert.equal(JSON.stringify(base), before, 'applyScaffold must not mutate the base contract');
});

test('iterate: every scaffold order is order-safe (hero/CTA/footer/jolt/adjacency)', () => {
  for (const s of SCAFFOLDS) {
    const v = applyScaffold(roleAnnotated(), s);
    assert.ok(isOrderSafe(v.sections), `${s} order must be safe: ${shapeFingerprint(v)}`);
  }
  // And the guard actually guards: CTA moved to the middle is unsafe.
  const bad = applyScaffold(roleAnnotated(), 'monument');
  const cta = bad.sections.findIndex((x) => x.layoutPattern === 'cta-band');
  const [moved] = bad.sections.splice(cta, 1);
  bad.sections.splice(3, 0, moved);
  assert.ok(!isOrderSafe(bad.sections), 'CTA anywhere but second-to-last must be unsafe');
});

test('iterate: applyScaffold rejects an unknown scaffold instead of silently defaulting', () => {
  assert.throws(() => applyScaffold(roleAnnotated(), 'spaceship'), /unknown scaffold/);
});

test('iterate: orderSectionsFor fails honestly on a role-less section instead of guessing from its name', () => {
  // Fase 14 (I-01/I-02): a section with no role (or an unknown role)
  // cannot be ordered — guessing from its name would silently re-impose
  // the Pilot 1 / Roda Pagi coupling the rebuild removes. Since the v9
  // migration the live contract declares roles, so the role-less fixture
  // is built by stripping them from a clone — the honest-fail rule
  // itself is unchanged.
  const roleLess = JSON.parse(JSON.stringify(BASE));
  roleLess.sections.forEach((s) => { delete s.role; });
  assert.throws(() => orderSectionsFor(roleLess.sections, 'monument'), /declares no role/);
  const bad = roleAnnotated();
  bad.sections[1].role = 'mystery';
  assert.throws(() => orderSectionsFor(bad.sections, 'monument'), /unknown role/);
  assert.equal(isOrderSafe(roleLess.sections), false, 'role-less sections are unsafe by definition');
  assert.equal(isOrderSafe(BASE.sections), true, 'the role-annotated v9 order is safe');
});

test('iterate: reviseFromCritique maps findings to edits and ATTEMPTS the universal-gate repairs (I-04)', () => {
  const base = applyScaffold(roleAnnotated(), 'monument');
  const { contract, applied, skipped } = reviseFromCritique(base, {
    findings: [
      { code: 'hero-cta-below-fold', severity: 'critical', area: 'hero CTA @390px', detail: 'x' },
      { code: 'low-contrast', severity: 'major', area: 'hero h1', detail: 'x' },
      { code: 'overflow-x', severity: 'critical', area: 'page', detail: 'x' },
    ],
  });
  assert.equal(contract.scaffold, 'proof-first', 'hero-cta-below-fold must switch to the compact hero');
  assert.ok(applied.some((a) => a.includes('hero-cta-below-fold')), 'the switch must be logged as applied');
  // Fase 14 (I-04): contrast is a universal gate the loop must ATTEMPT
  // to repair (repairContrast) — the old "NOT fixable by loop, needs a
  // human" branch for it is gone.
  assert.ok(applied.some((a) => a.includes('low-contrast') && a.includes('palette repaired')), 'contrast must be attempted as a palette repair, not thrown to a human');
  // Overflow with no named section has no contract lever to pull, so it
  // is still recorded as skipped — with the concrete reason, never
  // silently dropped.
  assert.ok(skipped.some((s) => s.includes('overflow-x') && s.includes('no section named in the finding')), 'overflow without a named section must be skipped with its reason');
  assert.ok(isOrderSafe(contract.sections), 'revised order must stay safe');
});

test('iterate: reviseFromCritique moves a late proof section to position 2', () => {
  const base = applyScaffold(roleAnnotated(), 'narrative'); // proof at index 3
  const { contract, applied } = reviseFromCritique(base, {
    findings: [{ code: 'proof-late', severity: 'major', area: 'Bukti Angka', detail: 'x' }],
  });
  assert.equal(contract.sections[1].name, 'Bukti Angka', 'proof must move to index 1');
  assert.ok(applied.some((a) => a.includes('proof-late')));
  assert.ok(isOrderSafe(contract.sections), 'revised order must stay safe');
});

test('iterate: reviseFromCritique demotes an over-tall section instead of deleting content', () => {
  const base = applyScaffold(roleAnnotated(), 'monument');
  const before = base.sections.map((s) => s.name);
  const { contract, applied } = reviseFromCritique(base, {
    findings: [{ code: 'section-too-tall', severity: 'major', area: 'Kenapa ADES', section: 'Kenapa ADES', detail: 'x' }],
  });
  assert.deepEqual(contract.sections.map((s) => s.name).sort(), [...before].sort(), 'revision must reorder, never drop a section');
  assert.ok(contract.sections.findIndex((s) => s.name === 'Kenapa ADES') > before.indexOf('Kenapa ADES'), 'tall section must move later');
  assert.ok(applied.some((a) => a.includes('section-too-tall')));
});

test('iterate: scoreCritique weights critical > major > minor', () => {
  const mk = (sev) => ({ findings: [{ code: 'x', severity: sev, area: 'a', detail: 'd' }] });
  assert.equal(scoreCritique(mk('critical')), 10);
  assert.equal(scoreCritique(mk('major')), 3);
  assert.equal(scoreCritique(mk('minor')), 1);
  assert.equal(scoreCritique({ findings: [] }), 0);
});

test('iterate: invalidateCompositionDescriptions replaces stale prose with explicit TODOs (I-06)', () => {
  // Fase 14 (I-06): composition prose is NEVER regex-patched — when the
  // shape changes the three descriptive fields become TODOs to be
  // regenerated from the actual render.
  const c = invalidateCompositionDescriptions(roleAnnotated());
  for (const field of [c.hero.desktopComposition, c.hero.mobileComposition, c.signatureElement]) {
    assert.ok(field.startsWith('TODO: regenerate from the actual render'), 'stale prose must be invalidated to a TODO');
    assert.ok(field.includes('Fase 14 I-06'), 'the TODO must cite its reason');
  }
  // And a scaffold switch invalidates the same way (the old
  // describeWordmark regex patch is deleted).
  const switched = applyScaffold(roleAnnotated(), 'monument');
  assert.ok(switched.hero.desktopComposition.startsWith('TODO: regenerate from the actual render'), 'applyScaffold must invalidate the prose on a shape change');
});

test('stepwise: categorizePlan sorts a scaffold change into the five operator categories', () => {
  const base = applyScaffold(roleAnnotated(), 'monument');
  const proposed = applyScaffold(roleAnnotated(), 'proof-first');
  const d = diffContracts(base, proposed);
  assert.ok(d.scaffoldChanged, 'monument -> proof-first must register a scaffold change');
  assert.ok(d.patternsRemoved.includes('monument-wordmark-hero'), 'wordmark pattern must register as removed');
  assert.equal(d.fromHandoff, 'marquee');
  assert.equal(d.toHandoff, 'static-proof');
  const plan = categorizePlan(base, proposed, { applied: [], skipped: ['low-contrast (hero h1): NOT fixable by loop — needs a human palette/CSS decision'] });
  assert.ok(plan.dihapus.some((x) => x.includes('monument-wordmark-hero')), 'removed wordmark pattern must land in DIHAPUS');
  assert.ok(plan.dihapus.some((x) => x.includes('marquee')), 'removed marquee band must land in DIHAPUS');
  assert.ok(plan.diedit.some((x) => x.includes('proof-first')), 'scaffold switch must land in DIEDIT');
  assert.ok(plan.diedit.some((x) => x.includes('hero: wordmark brand → H1 teks yang terbaca')), 'removing the wordmark must land in DIEDIT as a hero change');
  assert.ok(plan.diedit.some((x) => x.includes('hero berubah')), 'the hero framing/handoff change must land in DIEDIT');
  assert.ok(plan.dipertahankan.some((x) => x.includes('semua copy')), 'untouched content must be listed under DIPERTAHANKAN explicitly');
  assert.ok(plan.ditunda.some((x) => x.includes('low-contrast')), 'unfixable findings must land in DITUNDA, never dropped');
});

test('stepwise: categorizePlan of a monument → proof-first switch records the compact hero in DIKURANGI', () => {
  // KATEGORI B — SUSPECTED FASE 14 REGRESSION (reported to the
  // coordinator, not fixed by weakening the test): the pristine suite
  // asserted a 'tinggi hero' entry in DIKURANGI for this exact switch,
  // but the rebuilt categorizePlan() in src/compiler/iterate.mjs
  // initialises `dikurangi = []` and never pushes anything into it — the
  // category is always empty now. The compact-hero reduction line was
  // dropped when categorizePlan was rewritten (I-07); nothing in QA_MAP
  // or COMPILER_REBUILD_SPEC says DIKURANGI was meant to die.
  const base = applyScaffold(roleAnnotated(), 'monument');
  const proposed = applyScaffold(roleAnnotated(), 'proof-first');
  const plan = categorizePlan(base, proposed, { applied: [], skipped: [] });
  assert.ok(plan.dikurangi.some((x) => x.includes('tinggi hero')), 'compact hero must land in DIKURANGI');
});

test('stepwise: categorizePlan of an unchanged contract proposes nothing to delete/add', () => {
  const base = applyScaffold(roleAnnotated(), 'monument');
  const plan = categorizePlan(base, applyScaffold(roleAnnotated(), 'monument'), { applied: [], skipped: [] });
  assert.deepEqual(plan.dihapus, []);
  assert.deepEqual(plan.ditambah, []);
  assert.deepEqual(plan.diedit, []);
  assert.deepEqual(plan.dikurangi, []);
  assert.ok(plan.dipertahankan.length > 0, 'an unchanged proposal still lists what is kept');
});
