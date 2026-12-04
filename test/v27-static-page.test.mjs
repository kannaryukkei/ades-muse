import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, 'fixtures', 'v27-static-site');
const HTML = readFileSync(join(SITE, 'index.html'), 'utf8');
const CONTRACT = JSON.parse(readFileSync(join(SITE, 'visual-contract.json'), 'utf8'));

test('v2.7 static commercial proof is a complete, self-contained, motion-free page', () => {
  assert.equal(CONTRACT.schemaVersion, 2.7);
  assert.equal(CONTRACT.motion.mode, 'none');
  assert.equal(CONTRACT.motion.library, 'none');
  assert.equal(CONTRACT.motion.patterns.length, 0);
  assert.equal(CONTRACT.motion.budget.maxPinnedSections, 0);
  assert.equal(CONTRACT.hero.photo.photoType, 'illustration');
  assert.equal(CONTRACT.hero.visualAssetPath, 'assets/hero.svg');
  assert.ok(HTML.includes(CONTRACT.hero.evidence));
  assert.ok(HTML.includes(CONTRACT.hero.liveStatus));
  assert.ok(HTML.includes(CONTRACT.hero.primaryCTA.label));
  assert.ok(HTML.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(!/data-(scrub|pin|horizontal|webgl|signature)\b/.test(HTML));
  assert.ok(!/\b(animation|transition)\s*:\s*(?!none\b)/i.test(HTML));
  assert.ok(!/https?:\/\//i.test(HTML));
  assert.equal((HTML.match(/class="gallery-art"/g) || []).length, CONTRACT.proof.galleryMin);
  assert.equal((HTML.match(/class="faq-item"/g) || []).length, CONTRACT.proof.faqMin);
  assert.deepEqual(CONTRACT.patterns.map(p => p.pattern), [
    'hero-promise-h1',
    'section-head-h2-plus-sub',
    'no-two-sections-share-layout',
    'faq-accordion-objections'
  ]);
  assert.match(CONTRACT.majorDecisions[3].decision, /Motion is intentionally absent/i);
  assert.equal(CONTRACT.colorRoles.signalHex, CONTRACT.hero.actionColor);
  assert.doesNotMatch(JSON.stringify(CONTRACT.antiDefault), /real licensed photos|photos are real/i);
  for (const asset of CONTRACT.imagery) {
    assert.ok(existsSync(resolve(SITE, asset.localFile)), 'missing local asset: ' + asset.localFile);
  }
});
