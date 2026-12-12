import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import {
  runHallmarkStatic, auditRenderedHallmark, fingerprint, applyWaivers, hasCardInCard,
} from '../scripts/qa-hallmark.mjs';
import { stageFixture, byId, CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d3d6/stage.mjs';

test('hallmark F09: card-in-card means NESTING, not siblings (Fase 17 correction)', () => {
  // The old F09 regex matched any two "card" classes within 2000 chars —
  // including SIBLING cards in a grid (v12 showcase: 3 sibling
  // .showcase-card articles; Roda Pagi: 6 sibling .opt-card labels).
  // A card-in-card is a card NESTED inside another card.
  assert.equal(hasCardInCard('<div class="showcase-grid"><article class="showcase-card">A</article><article class="showcase-card">B</article></div>'), false, 'sibling cards in a grid are not card-in-card');
  assert.equal(hasCardInCard('<div class="cards"><div class="card">A</div><div class="card">B</div></div>'), false, 'a plural "cards" container is not itself a card');
  assert.equal(hasCardInCard('<div class="opt-grid"><label class="opt-card">A</label><label class="opt-card">B</label></div>'), false, 'sibling opt-cards (Roda Pagi) are not card-in-card');
  assert.equal(hasCardInCard('<article class="card"><div class="card">nested</div></article>'), true, 'a card nested inside a card must fail');
  assert.equal(hasCardInCard('<article class="showcase-card"><div class="showcase-card">nested</div></article>'), true, 'a showcase-card nested inside a showcase-card must fail');
  assert.equal(hasCardInCard('<div class="card"><p>text</p></div>'), false, 'a lone card is not card-in-card');
});

test('hallmark fingerprint has 6 axes and differs between clean and sloppy', (t) => {
  const cleanDir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const sloppyDir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const fpClean = fingerprint(runHallmarkStatic(cleanDir).site);
  const fpSloppy = fingerprint(runHallmarkStatic(sloppyDir).site);
  assert.equal(Object.keys(fpClean).length, 6, JSON.stringify(fpClean));
  assert.notDeepEqual(fpClean, fpSloppy);
});

test('hallmark static: clean fixture passes F01/F06/F11/F12/F14', (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const { floorChecks } = runHallmarkStatic(dir);
  for (const id of ['F01', 'F06', 'F11', 'F12', 'F14']) {
    assert.equal(byId(floorChecks, id)?.status, 'pass', `${id}: ${JSON.stringify(byId(floorChecks, id))}`);
  }
});

test('hallmark static: sloppy fixture fails F01/F06/F11/F14 and the F16 roll-up', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { floorChecks } = runHallmarkStatic(dir);
  for (const id of ['F01', 'F06', 'F11', 'F14', 'F16']) {
    assert.equal(byId(floorChecks, id)?.status, 'fail', `${id}: ${JSON.stringify(byId(floorChecks, id))}`);
  }
  assert.match(byId(floorChecks, 'F01').detail, /literal/);
  assert.match(byId(floorChecks, 'F14').detail, /stamp/);
});

test('hallmark waivers: a valid Reflex waiver applies, a Floor waiver is rejected', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { reflexChecks } = runHallmarkStatic(dir);
  const failingReflex = reflexChecks.find((c) => c.status === 'fail');
  if (!failingReflex) {
    // No Reflex fail on the fixture: the waiver mechanics are still
    // exercised with a synthetic failing check.
    const synthetic = [{ id: 'R59', name: 'x', status: 'fail', detail: 'x' }];
    const { checks, applied, rejected } = applyWaivers(synthetic, [
      { gate: 'R59', reason: 'disengaja untuk pengujian waiver', guard: 'tinjau lagi di build berikut' },
    ]);
    assert.equal(applied.length, 1);
    assert.equal(rejected.length, 0);
    assert.equal(checks[0].status, 'pass');
    assert.equal(checks[0].waived, true);
  } else {
    const { checks, applied } = applyWaivers(reflexChecks, [
      { gate: failingReflex.id, reason: 'disengaja untuk pengujian waiver', guard: 'tinjau lagi di build berikut' },
    ]);
    assert.equal(applied.length, 1);
    assert.equal(byId(checks, failingReflex.id)?.status, 'pass');
  }
  const { rejected } = applyWaivers([], [
    { gate: 'F01', reason: 'disengaja untuk pengujian waiver', guard: 'tinjau lagi di build berikut' },
  ]);
  assert.equal(rejected.length, 1, 'Floor gates cannot be waived');
});

test('hallmark rendered: clean fixture has no dense window and no horizontal overflow', { timeout: 60000 }, async (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`file://${dir}/index.html`, { waitUntil: 'load' });
  const { checks } = await auditRenderedHallmark(page);
  assert.equal(byId(checks, 'F11w')?.status, 'pass', JSON.stringify(byId(checks, 'F11w')));
  assert.equal(byId(checks, 'F04x'), undefined, 'no horizontal overflow on the clean fixture');
  await page.close();
});
