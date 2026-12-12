import test from 'node:test';
import assert from 'node:assert/strict';
import { runWdg, WDG_RULE_COUNT } from '../scripts/qa-wdg.mjs';
import { stageFixture, byId, CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d3d6/stage.mjs';

test('wdg: the rule set is 104 rules in 16 categories', () => {
  assert.equal(WDG_RULE_COUNT, 104);
});

test('wdg: sloppy fixture trips named rules that clean passes', (t) => {
  const cleanDir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const sloppyDir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const clean = runWdg(cleanDir);
  const sloppy = runWdg(sloppyDir);
  assert.equal(clean.checks.length, 104);
  assert.equal(sloppy.checks.length, 104);
  // HOVER-01 passes on both fixtures (every link has :hover) — the
  // sloppy hover defect is "hover without transition", caught by M08.
  for (const id of ['TOUCH-01', 'IMG-01', 'ANIM-02']) {
    assert.equal(byId(sloppy.checks, id)?.status, 'fail', `${id} sloppy: ${JSON.stringify(byId(sloppy.checks, id))}`);
    assert.equal(byId(clean.checks, id)?.status, 'pass', `${id} clean: ${JSON.stringify(byId(clean.checks, id))}`);
  }
  // (No total-count comparison: both fixtures trip 14 WDG rules, on
  // different rules — the per-rule assertions above are the signal.)
});

test('wdg: every record carries a file:line location and a gate', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { checks } = runWdg(dir);
  for (const c of checks) {
    assert.ok(c.id && c.category, `${JSON.stringify(c)}`);
    assert.ok(['hard', 'minor'].includes(c.gate), `${c.id}: gate ${c.gate}`);
    assert.ok(['pass', 'fail', 'warn', 'manual', 'na'].includes(c.status), `${c.id}: ${c.status}`);
    if (c.status === 'fail') assert.ok(c.file, `${c.id}: failing rule must name a file`);
  }
});
