import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { runTasteStatic, auditRenderedTaste } from '../scripts/qa-taste-pregate.mjs';
import { stageFixture, byId, CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d3d6/stage.mjs';

test('taste-pregate static: clean fixture passes the deterministic checks', (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const { checks } = runTasteStatic(dir);
  for (const id of ['T03', 'T05', 'T06', 'T07', 'T09', 'T12', 'T13', 'T14', 'T08']) {
    assert.equal(byId(checks, id)?.status, 'pass', `${id}: ${JSON.stringify(byId(checks, id))}`);
  }
});

test('taste-pregate static: T08 accepts the D1 top-level moments shape', (t) => {
  // Fase 15C (merge): apply-direction.mjs (D1) records the dealt moment
  // as contract.moments (array), not motion.moment. T08 must accept it.
  const contract = {
    ...CLEAN_CONTRACT,
    motion: { ...CLEAN_CONTRACT.motion, moment: null },
    moments: [{ id: 'demo-live', name: 'Demo hidup', source: 'direction deal' }],
  };
  const dir = stageFixture(t, 'clean', contract);
  const { checks } = runTasteStatic(dir);
  assert.equal(byId(checks, 'T08')?.status, 'pass', JSON.stringify(byId(checks, 'T08')));
});

test('taste-pregate static: sloppy fixture fails the named checks', (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const { checks } = runTasteStatic(dir);
  for (const id of ['T03', 'T05', 'T06', 'T07', 'T09', 'T12', 'T13', 'T14', 'T08']) {
    assert.equal(byId(checks, id)?.status, 'fail', `${id}: ${JSON.stringify(byId(checks, id))}`);
  }
  // The ADES exception is not the sloppy case: T09 fails because the
  // invented testimonial has no "Contoh" label.
  assert.match(byId(checks, 'T09').detail, /Testimoni klien/);
});

test('taste-pregate rendered: clean hero ends at the fold and holds a hard fact', { timeout: 60000 }, async (t) => {
  const dir = stageFixture(t, 'clean', CLEAN_CONTRACT);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`file://${dir}/index.html`, { waitUntil: 'load' });
  const r1440 = await auditRenderedTaste(page);
  assert.equal(byId(r1440.checks, 'T01-1440x900')?.status, 'pass', JSON.stringify(byId(r1440.checks, 'T01-1440x900')));
  assert.equal(byId(r1440.checks, 'T04-1440')?.status, 'pass', JSON.stringify(byId(r1440.checks, 'T04-1440')));
  assert.equal(byId(r1440.checks, 'T02')?.status, 'warn', 'hero 900px sits in the 708–1320 "no height fits" band');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const r390 = await auditRenderedTaste(page);
  assert.equal(byId(r390.checks, 'T01-390x844')?.status, 'pass', JSON.stringify(byId(r390.checks, 'T01-390x844')));
  assert.equal(byId(r390.checks, 'T04-390')?.status, 'pass', JSON.stringify(byId(r390.checks, 'T04-390')));
  await page.close();
});

test('taste-pregate rendered: sloppy hero misses the fold and the first screen has no hard fact', { timeout: 60000 }, async (t) => {
  const dir = stageFixture(t, 'sloppy', SLOPPY_CONTRACT);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`file://${dir}/index.html`, { waitUntil: 'load' });
  const r = await auditRenderedTaste(page);
  assert.equal(byId(r.checks, 'T01-1440x900')?.status, 'fail');
  assert.equal(byId(r.checks, 'T04-1440')?.status, 'fail');
  assert.equal(byId(r.checks, 'T02')?.status, 'fail', 'hero 1400px exceeds 1320px');
  await page.close();
});
