import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { auditV27NoneMode } from '../scripts/v27-motion-policy.mjs';

test('v2.7 none-mode browser audit accepts a static render and rejects actual CSS/browser motion', { timeout: 60000 }, async (t) => {
  const browser = await chromium.launch();
  t.after(() => browser.close());

  const cases = [
    {
      name: 'static page',
      html: '<!doctype html><html><head></head><body><main><h1>Clear information</h1><p>No motion needed.</p></main></body></html>',
      expectedPass: true,
      reason: null,
    },
    {
      name: 'CSS animation',
      html: '<!doctype html><html><head><style>@keyframes pulse { from { opacity: 1 } to { opacity: .8 } } .moving { animation: pulse 1s infinite; }</style></head><body><div class="moving">Motion</div></body></html>',
      expectedPass: false,
      reason: 'computed CSS animation declarations',
    },
    {
      name: 'CSS transition',
      html: '<!doctype html><html><head><style>.control { transition: opacity 250ms ease; }</style></head><body><button class="control">Action</button></body></html>',
      expectedPass: false,
      reason: 'computed CSS transition declarations',
    },
    {
      name: 'smooth document scrolling',
      html: '<!doctype html><html><head><style>html { scroll-behavior: smooth; }</style></head><body><main>Static content</main></body></html>',
      expectedPass: false,
      reason: 'smooth document scrolling',
    },
  ];

  for (const scenario of cases) {
    const page = await browser.newPage();
    await page.setContent(scenario.html);
    const result = await auditV27NoneMode(page);
    assert.equal(result.pass, scenario.expectedPass, scenario.name + ': ' + JSON.stringify(result));
    if (scenario.reason) assert.ok(result.reasons.includes(scenario.reason), scenario.name + ': ' + JSON.stringify(result));
    else assert.deepEqual(result.reasons, []);
    await page.close();
  }
});
