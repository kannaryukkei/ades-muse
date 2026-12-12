import test from 'node:test';
import assert from 'node:assert/strict';
import { runMotion } from '../scripts/qa-motion.mjs';
import { stageFixture, byId, CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d3d6/stage.mjs';

test('motion: clean fixture has no fails', (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const { checks, counts } = runMotion(dir);
  assert.equal(counts.fail ?? 0, 0, JSON.stringify(checks.filter((c) => c.status === 'fail')));
  assert.equal(checks.length, 15);
  assert.equal(byId(checks, 'M13')?.status, 'pass', 'reduced-motion is a softer variant, not zero');
  assert.equal(byId(checks, 'M15')?.status, 'pass', 'gsap tokens match the canon');
});

test('motion: sloppy fixture fails the named motion rules', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { checks } = runMotion(dir);
  for (const id of ['M03', 'M05', 'M06', 'M07', 'M08', 'M12', 'M14', 'M15']) {
    assert.equal(byId(checks, id)?.status, 'fail', `${id}: ${JSON.stringify(byId(checks, id))}`);
  }
  assert.equal(byId(checks, 'M13')?.status, 'deviation', 'killing all motion is a deviation, never a FAIL');
  assert.equal(byId(checks, 'M04')?.status, 'warn', 'reveal 600ms is the open unslop conflict');
  assert.equal(byId(checks, 'M11')?.status, 'na', 'no gesture on the page');
});

test('motion: the hero load-in discrepancy is named, not hidden', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { checks } = runMotion(dir);
  assert.match(byId(checks, 'M15').detail, /900ms.*null|kanon 550ms/);
});
