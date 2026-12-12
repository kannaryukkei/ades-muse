import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTokens, tokensCss, checkTokensDrift } from '../scripts/tokens.mjs';
import { stageFixture, stageEmptyDir } from './fixtures/d1d2/stage.mjs';
import { CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d1d2/stage.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

test('buildTokens atas kontrak fixture: 5 primitif, semantik masuk akal, tanpa masalah', () => {
  const { tokens, problems } = buildTokens(CLEAN_CONTRACT);
  assert.deepEqual(problems, []);
  assert.deepEqual(Object.keys(tokens.color.primitive), ['ink', 'paper', 'orange', 'steel', 'white']);
  assert.equal(tokens.color.semantic.text.$value, '{color.primitive.ink}');
  assert.equal(tokens.color.semantic.muted.$value, '{color.primitive.steel}');
  assert.equal(tokens.color.semantic['on-signal'].$value, '{color.primitive.ink}');
  assert.equal(tokens.color.semantic.background.$value, '{color.primitive.paper}');
  assert.ok(tokens.color.light?.background?.$value);
  assert.ok(tokens.color.light?.text?.$value);
  assert.equal(tokens.color.component['button-primary-bg'].$value, '{color.semantic.signal}');
  assert.equal(tokens.font.basePx.$value, '17px');
  assert.equal(tokens.spacing.gutter.$value, '20px');
});

test('buildTokens atas kontrak dengan klaim kontras palsu: masalah tercatat', () => {
  const { problems } = buildTokens(SLOPPY_CONTRACT);
  assert.ok(problems.length > 0);
  assert.ok(problems.some((p) => p.includes('diklaim 20')));
});

test('buildTokens menolak kontrak tanpa token', () => {
  assert.throws(() => buildTokens({ palette: {} }), /palette\.tokens/);
});

test('tokensCss: :root dengan var primitive + var semantic', () => {
  const { tokens } = buildTokens(CLEAN_CONTRACT);
  const css = tokensCss(tokens);
  assert.ok(css.startsWith(':root{'));
  assert.ok(css.includes('--color-primitive-ink:#1A1512;'));
  assert.ok(css.includes('--color-brand:var(--color-primitive-ink);'));
  assert.ok(css.includes('--color-component-button-primary-bg:var(--color-signal);'));
});

test('checkTokensDrift: file yang cocok lolos, hex yang diubah ketahuan', () => {
  const { tokens } = buildTokens(CLEAN_CONTRACT);
  assert.deepEqual(checkTokensDrift(CLEAN_CONTRACT, tokens), []);
  const tampered = JSON.parse(JSON.stringify(tokens));
  tampered.color.primitive.orange.$value = '#000000';
  const problems = checkTokensDrift(CLEAN_CONTRACT, tampered);
  assert.ok(problems.some((p) => p.includes('orange') && p.includes('drift')));
  const noLight = JSON.parse(JSON.stringify(tokens));
  delete noLight.color.light;
  assert.ok(checkTokensDrift(CLEAN_CONTRACT, noLight).some((p) => p.includes('tema terang')));
});

test('CLI tokens.mjs: generate + --check lolos pada fixture bersih', (t) => {
  const dir = stageFixture(t, 'clean');
  execFileSync('node', ['scripts/tokens.mjs', join(dir, 'visual-contract.json'), '--out', dir], { cwd: REPO, encoding: 'utf8' });
  const out = execFileSync('node', ['scripts/tokens.mjs', join(dir, 'visual-contract.json'), '--out', dir, '--check'], { cwd: REPO, encoding: 'utf8' });
  assert.match(out, /TOKENS CHECK OK/);
});

test('CLI tokens.mjs: --check gagal bila tokens.json tidak ada', (t) => {
  const dir = stageFixture(t, 'clean');
  assert.throws(() => execFileSync('node', ['scripts/tokens.mjs', join(dir, 'visual-contract.json'), '--out', dir, '--check'], { cwd: REPO, encoding: 'utf8' }), /TOKENS CHECK FAIL/);
});

test('compiler: build default vs --tokens byte-identical; mismatch throw', (t) => {
  const dirA = stageEmptyDir(t, 'build-a');
  const dirB = stageEmptyDir(t, 'build-b');
  const contract = join(REPO, 'examples', 'ades-landing-page', 'visual-contract.json');
  const content = join(REPO, 'examples', 'ades-landing-page', 'content.json');
  execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '-o', dirA], { cwd: REPO, encoding: 'utf8' });
  execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '--tokens', join(REPO, 'data', 'ux-tokens.json'), '-o', dirB], { cwd: REPO, encoding: 'utf8' });
  assert.equal(readFileSync(join(dirA, 'index.html'), 'utf8'), readFileSync(join(dirB, 'index.html'), 'utf8'));
  const bad = JSON.parse(readFileSync(join(REPO, 'data', 'ux-tokens.json'), 'utf8'));
  bad.color.primitive.orange.$value = '#000000';
  const badPath = join(dirB, 'bad-tokens.json');
  writeFileSync(badPath, `${JSON.stringify(bad, null, 2)}\n`);
  assert.throws(
    () => execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '--tokens', badPath, '-o', join(dirB, 'out')], { cwd: REPO, encoding: 'utf8' }),
    /token mismatch/,
  );
});
