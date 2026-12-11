/**
 * compiler.test.mjs — tests for the ADES compiler (Fase 2).
 *
 * Node stdlib only (node:test, node:assert). Reads the real Roda Pagi
 * contract/brief/content from examples/roda-pagi/ — the golden example.
 * No network, no browser, no invented fixtures.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contrastRatio } from '../src/compiler/contrast.mjs';
import { validateContract } from '../src/compiler/validate-contract.mjs';
import { compileContract } from '../src/compiler/compile.mjs';
import { briefToContract } from '../src/compiler/brief-to-contract.mjs';
import { sectionId } from '../src/compiler/util.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GOLDEN_CONTRACT = join(ROOT, 'examples', 'roda-pagi', 'visual-contract.json');
const GOLDEN_BRIEF = join(ROOT, 'examples', 'roda-pagi', 'brief.json');
const GOLDEN_CONTENT = join(ROOT, 'examples', 'roda-pagi', 'content.json');
const CLI = join(ROOT, 'bin', 'ades.mjs');

const goldenContract = JSON.parse(readFileSync(GOLDEN_CONTRACT, 'utf8'));
const goldenBrief = JSON.parse(readFileSync(GOLDEN_BRIEF, 'utf8'));
const goldenContent = JSON.parse(readFileSync(GOLDEN_CONTENT, 'utf8'));

function countReveals(html) {
  return (html.match(/class="[^"]*\breveal\b[^"]*"/g) ?? []).length;
}

test('contrast: WCAG ratios match the recomputed values in the contract', () => {
  const close = (a, b) => Math.abs(a - b) <= 0.05;
  assert.ok(close(contrastRatio('#FFFFFF', '#1E2A2E'), 14.73));
  assert.ok(close(contrastRatio('#FF7A2F', '#1E2A2E'), 5.66));
  assert.ok(close(contrastRatio('#F7F3EC', '#FF7A2F'), 2.35));
  assert.ok(contrastRatio('#F7F3EC', '#FF7A2F') < 4.5, 'paper on orange fails normal text');
  assert.equal(contrastRatio('#zzzzzz', '#000000'), null);
});

test('sectionId maps the starter section names to the golden anchors', () => {
  assert.equal(sectionId('Layanan & Harga'), 'layanan');
  assert.equal(sectionId('Cara Booking'), 'cara');
  assert.equal(sectionId('Di Dalam Bengkel'), 'bengkel');
  assert.equal(sectionId('Jam & Lokasi'), 'jam');
  assert.equal(sectionId('Booking (form)'), 'pesan');
  assert.equal(sectionId('Footer'), 'footer');
});

test('validateContract: golden contract passes structural validation (Fase 4A)', () => {
  // No contractDir here on purpose: asset-existence checks need the real
  // checkout (images + vendor files), which the repo validator already covers.
  // Fase 3C resolved the promisesAttested failure: the golden H1 is now a
  // DECLARED mood line (hero.copy.kind 'mood' + moodNote, promisesAttested
  // false as an explicit declaration), so the copy gate passes. Fase 4A
  // removed the last failure, the extra colorRoles.signalElements key, so
  // the golden contract now passes outright. The extra-key gate itself is
  // still covered by the synthetic test below.
  const result = validateContract(goldenContract, {
    patternsDir: join(ROOT, 'data', 'patterns'),
  });
  assert.equal(result.ok, true, `expected 0 failures, got: ${JSON.stringify(result.failures, null, 2)}`);
  assert.equal(result.failures.length, 0);
});

test('validateContract: an extra colorRoles key still fails the schema-strict check', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.colorRoles.signalElements = ['header a.cta (background)'];
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.equal(result.ok, false);
  assert.ok(result.failures.some((f) => f.check.includes('no extra keys')), 'an extra colorRoles key must fail (schema additionalProperties: false)');
});

test('validateContract: kind=mood without moodNote fails the moodNote check (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  delete contract.hero.copy.moodNote;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.failures.some((f) => f.check.includes('moodNote')), 'a mood H1 without a moodNote must fail');
});

test('validateContract: kind=mood with promisesAttested=true fails the attestation check (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.hero.copy.promisesAttested = true;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.failures.some((f) => f.check.includes('promisesAttested matches kind')), 'never attest true for a mood line');
});

test('validateContract: kind=promise with promisesAttested=false fails the attestation check (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.hero.copy.kind = 'promise';
  contract.hero.copy.promisesAttested = false;
  delete contract.hero.copy.moodNote;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(result.failures.some((f) => f.check.includes('promisesAttested matches kind')), 'a promise H1 must attest true');
});

test('validateContract: kind=promise with promisesAttested=true passes the copy gate (Fase 3C)', () => {
  const contract = JSON.parse(JSON.stringify(goldenContract));
  contract.hero.copy.kind = 'promise';
  contract.hero.copy.promisesAttested = true;
  delete contract.hero.copy.moodNote;
  const result = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(!result.failures.some((f) => f.check.includes('hero.copy')), `copy gate must pass for a promise H1, got: ${JSON.stringify(result.failures, null, 2)}`);
});

test('compileContract: golden contract + content pack reproduces the golden structure', () => {
  const { html, report } = compileContract(goldenContract, goldenContent);
  assert.equal(report.placeholders.length, 0, `unexpected TODO placeholders: ${report.placeholders.join('; ')}`);
  assert.equal(report.revealUsed, 21);
  assert.equal(report.revealDeclared, 21);
  assert.equal(countReveals(html), 21);
  assert.equal(report.signalEmitted.length, 6);
  assert.ok(report.signalEmitted.length <= report.signalMax);
  for (const [section, n] of Object.entries(report.wordCounts)) {
    assert.ok(n <= 160, `section "${section}" has ${n} visible words, over the 160 cap`);
  }
  assert.match(html, /Sepeda kembali/);
  assert.match(html, /jalan hari ini\./);
  assert.match(html, /assets\/workshop\.jpg/);
  assert.match(html, /<details>/);
  const bodyOnly = html.split('</style>')[1] ?? html;
  assert.equal((bodyOnly.match(/<details>/g) ?? []).length, 5, 'faqMin 5');
  assert.equal((html.match(/<figure/g) ?? []).length, 4, 'galleryMin 4 captioned figures page-wide');
  assert.match(html, /data-scrub/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /id="bookingForm"/);
  assert.match(html, /Rp150\.000/);
  assert.doesNotMatch(html, /TODO:/);
});

test('compileContract: without a content pack it emits TODO placeholders, never invented copy', () => {
  const { html, report } = compileContract(goldenContract, {});
  assert.ok(report.placeholders.length > 0, 'missing copy must be reported');
  assert.match(html, /TODO:/);
  // NOTE: the contract's own `brief` string names the services, so it may
  // surface in the meta description — that is contract content, not invention.
  // What must NOT appear is rendered copy: no price-board rows, no H2 headline.
  assert.doesNotMatch(html, /class="svc-name"/, 'service rows must not be invented from the contract');
  assert.doesNotMatch(html, /Harga jelas sebelum sepeda disentuh\./, 'H2 headlines must not be invented');
  assert.doesNotMatch(html, /Cek menyeluruh, setel rem/, 'service descriptions must not be invented');
});

test('briefToContract: Roda Pagi brief produces a 32-key DRAFT contract + content pack', () => {
  const { contract, content, warnings } = briefToContract(goldenBrief);
  assert.equal(Object.keys(contract).length, 32);
  assert.equal(contract.schemaVersion, 2.7);
  assert.equal(contract.operatorApproval.by, 'DRAFT — not operator-approved');
  assert.equal(contract.hero.copy.promisesAttested, false, 'a draft cannot attest');
  assert.equal(contract.sections.length, 7);
  assert.equal(content.services.groups.length, 2);
  assert.equal(content.faq.length, 5);
  assert.equal(content.services.flat.length, 6);
  assert.ok(warnings.length === 0, `unexpected warnings: ${warnings.join('; ')}`);
  const check = validateContract(contract, { patternsDir: join(ROOT, 'data', 'patterns') });
  assert.ok(check.failures.some((f) => f.check.includes('hero.copy.kind')), 'draft must fail the kind gate: the operator must declare promise or mood');
});

test('CLI: --help exits 0', () => {
  const res = spawnSync(process.execPath, [CLI, '--help'], { encoding: 'utf8' });
  assert.equal(res.status, 0);
  assert.match(res.stdout, /ades build/);
});

test('CLI: build --validate refuses a contract with an extra colorRoles key and writes nothing', () => {
  const src = mkdtempSync(join(tmpdir(), 'ades-strict-src-'));
  const bad = JSON.parse(JSON.stringify(goldenContract));
  bad.colorRoles.signalElements = ['header a.cta (background)'];
  writeFileSync(join(src, 'visual-contract.json'), `${JSON.stringify(bad, null, 2)}\n`);
  const contentPath = join(src, 'content.json');
  copyFileSync(GOLDEN_CONTENT, contentPath);
  const out = mkdtempSync(join(tmpdir(), 'ades-strict-'));
  const res = spawnSync(process.execPath,
    [CLI, 'build', join(src, 'visual-contract.json'), '--content', contentPath, '-o', out, '--validate'],
    { encoding: 'utf8' });
  assert.equal(res.status, 1);
  assert.equal(existsSync(join(out, 'index.html')), false, 'strict failure must not leave a generated file');
  assert.match(res.stdout + res.stderr, /signalElements/);
});

test('CLI: build --validate passes the golden contract when vendor + photo assets are staged (Fase 4A)', () => {
  // Strict mode validates the GENERATED dir too: the repo validator checks
  // motion.files + imagery beside the generated contract, and `ades build`
  // does not copy vendor/ or photos — so both the source dir (structural
  // check) and the output dir (repo validator) must have them staged.
  // Dummy files only need size > 0; the real photos live in the repo.
  // data/patterns is staged under the shared temp base so the structural
  // check's pattern-existence checks run (they are skipped when no
  // patterns dir is found by walking up from the contract).
  const base = mkdtempSync(join(tmpdir(), 'ades-ok-'));
  const src = join(base, 'src');
  const out = join(base, 'out');
  mkdirSync(src, { recursive: true });
  mkdirSync(out, { recursive: true });
  mkdirSync(join(base, 'data', 'patterns'), { recursive: true });
  for (const f of readdirSync(join(ROOT, 'data', 'patterns'))) {
    if (f.endsWith('.json')) copyFileSync(join(ROOT, 'data', 'patterns', f), join(base, 'data', 'patterns', f));
  }
  for (const dir of [src, out]) {
    mkdirSync(join(dir, 'vendor'), { recursive: true });
    mkdirSync(join(dir, 'assets'), { recursive: true });
    for (const f of ['gsap.min.js', 'ScrollTrigger.min.js']) {
      copyFileSync(join(ROOT, 'examples', 'roda-pagi', 'vendor', f), join(dir, 'vendor', f));
    }
    for (const f of ['workshop.jpg', 'tools.jpg', 'oils.jpg', 'atelier.jpg']) {
      writeFileSync(join(dir, 'assets', f), 'dummy');
    }
  }
  copyFileSync(GOLDEN_CONTRACT, join(src, 'visual-contract.json'));
  copyFileSync(GOLDEN_CONTENT, join(src, 'content.json'));
  const res = spawnSync(process.execPath,
    [CLI, 'build', join(src, 'visual-contract.json'), '--content', join(src, 'content.json'), '-o', out, '--validate'],
    { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.ok(existsSync(join(out, 'index.html')));
  assert.ok(existsSync(join(out, 'visual-contract.json')));
  assert.match(res.stdout, /142\/142 checks passed/);
  assert.match(res.stdout, /394\/394 repo-validator checks passed/);
});

test('CLI: build without --validate generates a scaffold and reports its limits', () => {
  const out = mkdtempSync(join(tmpdir(), 'ades-build-'));
  const res = spawnSync(process.execPath,
    [CLI, 'build', GOLDEN_CONTRACT, '--content', GOLDEN_CONTENT, '-o', out],
    { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stdout + res.stderr);
  assert.ok(existsSync(join(out, 'index.html')));
  assert.ok(existsSync(join(out, 'visual-contract.json')));
  assert.match(res.stdout, /\.reveal elements: 21\/21/);
  assert.match(res.stdout, /signal elements emitted: 6/);
});
