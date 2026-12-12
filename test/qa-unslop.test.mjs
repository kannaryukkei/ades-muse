import test from 'node:test';
import assert from 'node:assert/strict';
import { runUnslop } from '../scripts/qa-unslop.mjs';
import { stageFixture, byId, CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d3d6/stage.mjs';

function passById(passes, passId, itemId) {
  const p = passes.find((x) => x.id === passId);
  return p ? byId(p.items, itemId) : undefined;
}

test('unslop: clean fixture has no fails and mode "no slop"', (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const { passes, mode, counts } = runUnslop(dir);
  assert.equal(counts.fail ?? 0, 0, JSON.stringify(passes.flatMap((p) => p.items.filter((i) => i.status === 'fail'))));
  assert.equal(mode, 'no slop');
  for (const id of ['U1', 'U3', 'U4', 'U5', 'U6']) {
    const p = passes.find((x) => x.id === id);
    assert.ok(p.items.some((i) => i.status === 'manual'), `${id} keeps its judgement item as MANUAL`);
  }
});

test('unslop: sloppy fixture fails the exact-value passes and mode is heavy', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { passes, mode } = runUnslop(dir);
  assert.equal(passById(passes, 'U1', 'U1-grid')?.status, 'fail');
  assert.equal(passById(passes, 'U3', 'U3-weight')?.status, 'fail');
  assert.equal(passById(passes, 'U3', 'U3-tracking')?.status, 'fail');
  assert.equal(passById(passes, 'U4', 'U4-radius')?.status, 'fail');
  assert.equal(passById(passes, 'U5', 'U5-easing')?.status, 'fail');
  assert.match(passById(passes, 'U3', 'U3-weight').detail, /900/);
  assert.equal(mode, 'heavy');
});

test('unslop: the report format is explicit per pass', (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const { passes } = runUnslop(dir);
  assert.equal(passes.length, 9);
  for (const p of passes) {
    assert.ok(p.counts, `${p.id} reports counts`);
    assert.ok(p.items.length > 0, `${p.id} has items`);
    for (const item of p.items) {
      assert.ok(['pass', 'fail', 'warn', 'manual', 'na'].includes(item.status), `${item.id}: ${item.status}`);
    }
  }
});
