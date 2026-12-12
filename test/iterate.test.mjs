/**
 * iterate.test.mjs — Fase 12: variant generation + critique revision.
 *
 * Pure logic only (no browser, no network). Uses the live Pilot 1
 * contract as the base — the same contract the loop runs on — but
 * asserts only shape properties, never a specific scaffold value, so
 * the tests stay green whichever scaffold wins the loop.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SCAFFOLDS, SCAFFOLD_ORDERS, applyScaffold, categorizePlan, diffContracts,
  isOrderSafe, orderSectionsFor, reviseFromCritique, scoreCritique, shapeFingerprint,
} from '../src/compiler/iterate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = JSON.parse(readFileSync(join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json'), 'utf8'));

test('iterate: three scaffolds exist and each has a distinct section order', () => {
  assert.deepEqual([...SCAFFOLDS].sort(), ['monument', 'narrative', 'proof-first']);
  const orders = SCAFFOLDS.map((s) => SCAFFOLD_ORDERS[s].join('|'));
  assert.equal(new Set(orders).size, 3, 'scaffold orders must all differ');
  for (const s of SCAFFOLDS) {
    assert.equal(SCAFFOLD_ORDERS[s][0], 'Hero', `${s}: hero first`);
    assert.equal(SCAFFOLD_ORDERS[s].at(-1), 'Footer', `${s}: footer last`);
    assert.equal(SCAFFOLD_ORDERS[s].length, 14, `${s}: all 14 sections (12 + Testimoni + Studi Kasus since Fase 13)`);
  }
});

test('iterate: applyScaffold changes the SHAPE (order + hero), not just a number', () => {
  const variants = SCAFFOLDS.map((s) => applyScaffold(BASE, s));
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
  const before = JSON.stringify(BASE);
  applyScaffold(BASE, 'narrative');
  assert.equal(JSON.stringify(BASE), before, 'applyScaffold must not mutate the base contract');
});

test('iterate: every scaffold order is order-safe (hero/CTA/footer/jolt/adjacency)', () => {
  for (const s of SCAFFOLDS) {
    const v = applyScaffold(BASE, s);
    assert.ok(isOrderSafe(v.sections), `${s} order must be safe: ${shapeFingerprint(v)}`);
  }
  // And the guard actually guards: CTA moved to the middle is unsafe.
  const bad = applyScaffold(BASE, 'monument');
  const cta = bad.sections.findIndex((x) => x.layoutPattern === 'cta-band');
  const [moved] = bad.sections.splice(cta, 1);
  bad.sections.splice(3, 0, moved);
  assert.ok(!isOrderSafe(bad.sections), 'CTA anywhere but second-to-last must be unsafe');
});

test('iterate: applyScaffold rejects an unknown scaffold instead of silently defaulting', () => {
  assert.throws(() => applyScaffold(BASE, 'spaceship'), /unknown scaffold/);
});

test('iterate: reviseFromCritique maps findings to edits, skips the unfixable honestly', () => {
  const base = applyScaffold(BASE, 'monument');
  const { contract, applied, skipped } = reviseFromCritique(base, {
    findings: [
      { code: 'hero-cta-below-fold', severity: 'critical', area: 'hero CTA @390px', detail: 'x' },
      { code: 'low-contrast', severity: 'major', area: 'hero h1', detail: 'x' },
      { code: 'overflow-x', severity: 'critical', area: 'page', detail: 'x' },
    ],
  });
  assert.equal(contract.scaffold, 'proof-first', 'hero-cta-below-fold must switch to the compact hero');
  assert.ok(applied.some((a) => a.includes('hero-cta-below-fold')), 'the switch must be logged as applied');
  assert.ok(skipped.some((s) => s.includes('low-contrast') && s.includes('NOT fixable by loop')), 'contrast must be skipped as unfixable-by-loop');
  assert.ok(skipped.some((s) => s.includes('overflow-x') && s.includes('NOT fixable by loop')), 'overflow must be skipped as unfixable-by-loop');
  assert.ok(isOrderSafe(contract.sections), 'revised order must stay safe');
});

test('iterate: reviseFromCritique moves a late proof section to position 2', () => {
  const base = applyScaffold(BASE, 'narrative'); // proof at index 3
  const { contract, applied } = reviseFromCritique(base, {
    findings: [{ code: 'proof-late', severity: 'major', area: 'Bukti Angka', detail: 'x' }],
  });
  assert.equal(contract.sections[1].name, 'Bukti Angka', 'proof must move to index 1');
  assert.ok(applied.some((a) => a.includes('proof-late')));
  assert.ok(isOrderSafe(contract.sections), 'revised order must stay safe');
});

test('iterate: reviseFromCritique demotes an over-tall section instead of deleting content', () => {
  const base = applyScaffold(BASE, 'monument');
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

test('stepwise: categorizePlan sorts a scaffold change into the five operator categories', () => {
  const base = applyScaffold(BASE, 'monument');
  const proposed = applyScaffold(BASE, 'proof-first');
  const d = diffContracts(base, proposed);
  assert.ok(d.scaffoldChanged, 'monument -> proof-first must register a scaffold change');
  assert.ok(d.patternsRemoved.includes('monument-wordmark-hero'), 'wordmark pattern must register as removed');
  assert.equal(d.fromHandoff, 'marquee');
  assert.equal(d.toHandoff, 'static-proof');
  const plan = categorizePlan(base, proposed, { applied: [], skipped: ['low-contrast (hero h1): NOT fixable by loop — needs a human palette/CSS decision'] });
  assert.ok(plan.dihapus.some((x) => x.includes('monument-wordmark-hero')), 'removed wordmark pattern must land in DIHAPUS');
  assert.ok(plan.dihapus.some((x) => x.includes('marquee')), 'removed marquee band must land in DIHAPUS');
  assert.ok(plan.diedit.some((x) => x.includes('proof-first')), 'scaffold switch must land in DIEDIT');
  assert.ok(plan.diedit.some((x) => x.includes('hero: wordmark brand outline raksasa → H1 dua baris')), 'removing the wordmark must land in DIEDIT as a hero change');
  assert.ok(plan.dikurangi.some((x) => x.includes('tinggi hero')), 'compact hero must land in DIKURANGI');
  assert.ok(plan.dipertahankan.some((x) => x.includes('semua copy')), 'untouched content must be listed under DIPERTAHANKAN explicitly');
  assert.ok(plan.ditunda.some((x) => x.includes('low-contrast')), 'unfixable findings must land in DITUNDA, never dropped');
});

test('stepwise: categorizePlan of an unchanged contract proposes nothing to delete/add', () => {
  const base = applyScaffold(BASE, 'monument');
  const plan = categorizePlan(base, applyScaffold(BASE, 'monument'), { applied: [], skipped: [] });
  assert.deepEqual(plan.dihapus, []);
  assert.deepEqual(plan.ditambah, []);
  assert.deepEqual(plan.diedit, []);
  assert.deepEqual(plan.dikurangi, []);
  assert.ok(plan.dipertahankan.length > 0, 'an unchanged proposal still lists what is kept');
});
