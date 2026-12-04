import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('paired owner benchmark records preserve source fingerprints and inspection boundaries', async () => {
  const pangkas = await read('../docs/benchmarks/pangkas-senja-v41.md');
  const arunika = await read('../docs/benchmarks/arunika-barbershop.md');
  assert.match(pangkas, /c7663dd379174198eedc8ae1f58f1c5998919535caf6e9d995db989fac38a7cb/);
  assert.match(arunika, /40e6ff4b6ef01a61616e43505c35d9d6b679dd9ee308c50e32de05a0e592dd6c/);
  assert.match(arunika, /SOURCE-INSPECTED/);
  assert.match(arunika, /not render-verified|not verified/i);
});

test('Core workflow uses both benchmarks and flags the frozen motion-contract mismatch', async () => {
  const pack = await read('../gpt/ADES-MUSE-GPT.md');
  const core = await read('../ADES.md');
  for (const text of [pack, core]) {
    assert.match(text, /pangkas-senja-v41\.md/);
    assert.match(text, /arunika-barbershop\.md/);
    assert.match(text, /frozen v2\.6/i);
    assert.match(text, /versioned-contract blocker/);
  }
  assert.doesNotMatch(pack, /Pick the motion patterns too — at least 2 named motion patterns/);
  assert.equal(pack.includes('A build that declares motion but scrubs nothing and pins nothing'), false);
  assert.equal(pack.includes('a hero that ends dead fails'), false);
  assert.match(pack, /versioned-contract blocker/i);
  assert.match(pack, /do not invent decorative behavior/i);
});

test('booking pattern teaches bounded sticky summaries and honest transaction boundaries', async () => {
  const record = JSON.parse(await read('../data/patterns/option-grid-booking-live-summary.json'));
  assert.match(record.what, /bounded sticky/i);
  assert.match(record.what, /cross-section/i);
  assert.match(record.whenNotToUse, /confirmed booking/i);
});

test('composition learning requires cohesion, not arbitrary uniqueness', async () => {
  const body = await read('../docs/body-patterns.md');
  const record = JSON.parse(await read('../data/patterns/no-two-sections-share-layout.json'));
  assert.match(body, /B14\. Coherence before novelty/);
  assert.match(record.whenToUse, /shared grid/i);
  assert.match(record.whenToUse, /Reuse layouts/i);
  assert.doesNotMatch(record.whenToUse, /Every multi-section page/);
});

test('FAQ learning reflects the animated grid-row implementation', async () => {
  const record = JSON.parse(await read('../data/patterns/faq-accordion-objections.json'));
  assert.match(record.what, /grid-row transition/i);
  assert.match(record.whenNotToUse, /display:none\/block/i);
});
