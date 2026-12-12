import test from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadSkillRules, validateRulesDoc, validateManifest, isExecutable, summarize,
} from '../scripts/skill-rules.mjs';

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('skill-rules.mjs: loader memuat 27 slug / 250 aturan tanpa error', () => {
  const { rules, bySlug, manifest, errors } = loadSkillRules(REPO_ROOT);
  assert.deepEqual(errors, [], errors.join('; '));
  assert.equal(bySlug.size, 27);
  assert.equal(rules.length, 250);
  assert.equal(manifest.skills.length, 27);
  const ids = new Set(rules.map((r) => r.id));
  assert.equal(ids.size, rules.length, 'id aturan harus unik global');
});

test('skill-rules.mjs: hitung executable jujur — 148 dari 250', () => {
  const { rules } = loadSkillRules(REPO_ROOT);
  const s = summarize(rules);
  assert.equal(s.total, 250);
  assert.equal(s.executable, 148);
  assert.equal(s.manual, 102);
  // Aturan manual tidak pernah executable, walau checker-nya ada.
  for (const r of rules) {
    if (r.checkKind === 'manual') assert.equal(isExecutable(r), false, r.id);
    if (r.checker === null) assert.equal(isExecutable(r), false, r.id);
  }
});

test('skill-rules.mjs: tiap slug punya total + executable yang tercatat', () => {
  const { bySlug } = loadSkillRules(REPO_ROOT);
  const expected = {
    'taste-skill': 21, 'hallmark': 23, 'ui-ux-pro-max-skill': 20,
    'unslop': 11, 'web-design-guidelines': 13, 'emilkowalski-skills': 8,
    'impeccable': 17, 'frontend-design': 5, 'cc-polymath': 7,
    'copywriting': 4, 'seo-audit': 9, 'code-review-and-quality': 6,
    'security-and-hardening': 3, 'trailofbits-skills': 1,
  };
  for (const [slug, exec] of Object.entries(expected)) {
    const doc = bySlug.get(slug);
    assert.ok(doc, `slug ${slug} ada`);
    const got = doc.rules.filter(isExecutable).length;
    assert.equal(got, exec, `${slug}: executable ${got} != ${exec}`);
  }
});

test('skill-rules.mjs: manifest memvalidasi file + sha256 + lisensi', () => {
  const { manifest, errors } = loadSkillRules(REPO_ROOT);
  assert.deepEqual(errors, [], errors.join('; '));
  for (const s of manifest.skills) {
    assert.match(s.upstream.commit, /^[0-9a-f]{40}$/, s.slug);
    assert.ok(s.upstream.url.startsWith('https://github.com/'), s.slug);
    assert.ok(s.license.id, s.slug);
    assert.ok(s.license.holder, s.slug);
    assert.ok(s.files.length > 0, s.slug);
    assert.ok(s.files.some((f) => f.path.endsWith('SKILL.md') || s.slug === 'trailofbits-skills'), s.slug);
    assert.ok(s.rulesFile.startsWith('data/skill-rules/'), s.slug);
  }
});

test('skill-rules.mjs: validateRulesDoc menolak checkKind invalid + id duplikat', () => {
  const bad = {
    slug: 'x', repo: 'a/b', upstreamCommit: 'c', license: 'MIT',
    rules: [
      { id: 'R1', source: { repo: 'a/b', rule: 's' }, checkKind: 'ajaib', appliesTo: 'x', check: 'c', checker: null, mapsTo: null, machineVerdict: false },
      { id: 'R1', source: { repo: 'a/b', rule: 's' }, checkKind: 'manual', appliesTo: 'x', check: 'c', checker: null, mapsTo: null, machineVerdict: false },
    ],
  };
  const errors = validateRulesDoc(bad, 'x');
  assert.ok(errors.some((e) => e.includes('checkKind')), errors.join('; '));
  assert.ok(errors.some((e) => e.includes('duplikat')), errors.join('; '));
});

test('skill-rules.mjs: validateManifest menolak commit bukan sha1', () => {
  const errors = validateManifest({
    skills: [{
      slug: 'x', upstream: { repo: 'a/b', url: 'https://github.com/a/b', commit: 'pendek' },
      license: { id: 'MIT', holder: 'H' }, files: [], rulesFile: 'data/skill-rules/x.json',
    }],
  }, REPO_ROOT);
  assert.ok(errors.some((e) => e.includes('commit')), errors.join('; '));
});
