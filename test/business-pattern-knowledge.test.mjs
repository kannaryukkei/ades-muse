import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('14 business reference rules are sourced, bounded and testable', async () => {
  const [bankText, siteIndexText, resourceText, agents, gpt] = await Promise.all([
    readFile(path.join(root, 'docs/reference-intelligence/business-pattern-knowledge.json'), 'utf8'),
    readFile(path.join(root, 'docs/reference-intelligence/business-site-evidence-index.json'), 'utf8'),
    readFile(path.join(root, 'docs/reference-intelligence/resource-catalogue.json'), 'utf8'),
    readFile(path.join(root, 'ADES.md'), 'utf8'),
    readFile(path.join(root, 'gpt/ADES-MUSE-GPT.md'), 'utf8'),
  ]);
  const bank = JSON.parse(bankText);
  assert.equal(bank.rules.length, 14);
  assert.equal(new Set(bank.rules.map(rule => rule.id)).size, 14);
  assert.deepEqual(bank.rules.map(rule => rule.id), Array.from({ length: 14 }, (_, i) => `BIZ-${String(i + 1).padStart(2, '0')}`));
  assert.equal(JSON.parse(siteIndexText).references.length, 20);
  assert.equal(JSON.parse(resourceText).resources.length, 80);
  for (const rule of bank.rules) {
    assert.ok(rule.sources.length > 0);
    assert.ok(rule.principle.length > 40);
    assert.ok(rule.useWhen.length && rule.avoidWhen.length);
    assert.ok(rule.acceptance.length);
    assert.ok(rule.notVerified.length);
    assert.ok(rule.doNotCopy.length);
  }
  assert.match(agents, /business-pattern-knowledge\.md/);
  assert.match(gpt, /business-pattern-knowledge\.md/);
  assert.match(bankText, /CORE_REFERENCE_RULES/);
});
