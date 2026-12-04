import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('20 business references have unique, evidence-bounded machine-readable records', async () => {
  const [indexText, resourceText, manifestText, review] = await Promise.all([
    readFile(path.join(root, 'docs/reference-intelligence/business-site-evidence-index.json'), 'utf8'),
    readFile(path.join(root, 'docs/reference-intelligence/resource-catalogue.json'), 'utf8'),
    readFile(path.join(root, 'docs/reference-intelligence/business-site-render-manifest-2026-12-04.json'), 'utf8'),
    readFile(path.join(root, 'docs/reference-intelligence/business-site-render-review-2026-12-04.md'), 'utf8'),
  ]);
  const index = JSON.parse(indexText);
  const resources = JSON.parse(resourceText);
  const manifest = JSON.parse(manifestText);

  assert.equal(index.references.length, 20);
  assert.deepEqual(index.references.map(site => site.id), Array.from({ length: 20 }, (_, i) => `SITE-${String(i + 1).padStart(2, '0')}`));
  assert.equal(new Set(index.references.map(site => site.inspected_page_url)).size, 20);
  assert.equal(manifest.sites.length, 20);
  assert.equal(resources.resources.length, 80);

  assert.equal(index.capture.expected_viewport_pages, 40);
  assert.equal(index.capture.usable_viewport_pages, 37);
  assert.equal(index.capture.fully_usable_sites, 18);
  assert.deepEqual(index.capture.partial_sites, ['SITE-06']);
  assert.deepEqual(index.capture.blocked_sites, ['SITE-13']);

  const dellarocco = index.references.find(site => site.id === 'SITE-15');
  const oasi = index.references.find(site => site.id === 'SITE-18');
  assert.ok(dellarocco.risks.some(item => /horizontal overflow/i.test(item)));
  assert.ok(oasi.risks.some(item => /NOT VERIFIED/i.test(item)));

  assert.ok(index.references.every(site => site.pattern_status !== 'PROMOTED'));
  assert.match(review, /Dellarocco.*MOBILE OVERFLOW OBSERVED/s);
  assert.match(review, /Oasi.*SIGNAL ONLY/s);
  assert.match(review, /Cloudflare/);
});
