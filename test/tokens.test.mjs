import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTokens, tokensCss, checkTokensDrift } from '../scripts/tokens.mjs';
import { selectReferences, principlesFor } from '../scripts/reference-learnings.mjs';
import { deriveDeal } from '../scripts/reference-deal.mjs';
import { loadBenchmarkPalettes } from '../scripts/direction.mjs';
import { stageFixture, stageEmptyDir } from './fixtures/d1d2/stage.mjs';
import { CLEAN_CONTRACT, SLOPPY_CONTRACT } from './fixtures/d1d2/stage.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

// A8: fixture clean-contract.json dibangun dari deal turunan referensi
// atas BRIEF ini (sama persis dengan BRIEF di test/reference-deal.test.mjs).
// Helper ini menghitung ulang deal yang sama, agar test membuktikan gutter
// fixture = gutter deal — bukan angka yang di-hardcode di kedua sisi.
const FIXTURE_BRIEF = {
  business: { shortName: 'pangkas-kalimas', name: 'Pangkas Kalimas', kind: 'Barbershop', city: 'Surabaya' },
  direction: { colorNotes: 'Suka warna hangat (kayu, kulit, krem); hindari warna neon dan hijau terang.' },
  features: { galleryNeeded: true, sections: ['hero', 'harga', 'barber', 'galeri', 'cara-booking', 'faq', 'lokasi', 'booking', 'footer'] },
  content: { headlines: { 'Layanan & Harga': 'Harga di depan, tanpa kejutan.', Barber: 'Pilih barbermu, potonganmu konsisten.', Galeri: 'Di dalam Pangkas Kalimas.', 'Cara Booking': 'Tiga langkah, kursi beres.', 'Pertanyaan Umum': 'Yang sering ditanyakan.', 'Jam & Lokasi': 'Mampir kapan saja.', Booking: 'Booking kursi kamu.' } },
};
function dealFixtureGutterPx() {
  const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const index = readJson(join(REPO, 'data', 'reference-learnings', 'index.json'));
  const brands = readJson(join(REPO, 'data', 'reference-learnings', 'brands.json'));
  const catalogs = readJson(join(REPO, 'data', 'direction-catalogs.json'));
  const selected = selectReferences({ kind: 'place', kindText: 'Barbershop', index });
  const { deal } = deriveDeal({
    selected,
    principles: principlesFor(selected),
    brief: FIXTURE_BRIEF,
    brandsData: brands,
    benchmarks: loadBenchmarkPalettes(REPO),
    catalogPalettes: catalogs.palettes,
  });
  return deal.layout.grid.gutterPx;
}

test('buildTokens atas kontrak fixture: 6 primitif kosakata Fase 24, semantik masuk akal, tanpa masalah', () => {
  const { tokens, problems } = buildTokens(CLEAN_CONTRACT);
  assert.deepEqual(problems, []);
  assert.deepEqual(Object.keys(tokens.color.primitive), ['ground', 'band', 'canvas', 'primary', 'muted', 'field']);
  assert.equal(tokens.color.semantic.text.$value, '{color.primitive.ground}');
  assert.equal(tokens.color.semantic.muted.$value, '{color.primitive.muted}');
  assert.equal(tokens.color.semantic['on-signal'].$value, '{color.primitive.field}');
  assert.equal(tokens.color.semantic.background.$value, '{color.primitive.canvas}');
  assert.ok(tokens.color.light?.background?.$value);
  assert.ok(tokens.color.light?.text?.$value);
  assert.equal(tokens.color.component['button-primary-bg'].$value, '{color.semantic.signal}');
  assert.equal(tokens.font.basePx.$value, '16px');
  // A8: gutter fixture HARUS sama dengan gutter deal turunan referensi
  // (bukan 20px hardcoded) — dihitung ulang dari deal yang sama.
  assert.equal(tokens.spacing.gutter.$value, `${dealFixtureGutterPx()}px`);
});

test('buildTokens: kontrak tanpa deklarasi type HARUS gagal (A6 fail-closed)', () => {
  const noType = JSON.parse(JSON.stringify(CLEAN_CONTRACT));
  delete noType.type;
  assert.throws(() => buildTokens(noType), /type\.families/);
  for (const [path, missing] of [
    ['families', (c) => { c.type.families = []; }],
    ['scale.basePx', (c) => { delete c.type.scale.basePx; }],
    ['scale.h1', (c) => { delete c.type.scale.h1; }],
    ['scale.h2', (c) => { delete c.type.scale.h2; }],
    ['bodyMinPx', (c) => { delete c.type.bodyMinPx; }],
    ['labelMinPx', (c) => { delete c.type.labelMinPx; }],
    ['label.letterSpacingEm', (c) => { delete c.type.label.letterSpacingEm; }],
  ]) {
    const c = JSON.parse(JSON.stringify(CLEAN_CONTRACT));
    missing(c);
    assert.throws(() => buildTokens(c), new RegExp(path.replace('.', '\\.')), `kontrak tanpa ${path} harus gagal`);
  }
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
  assert.ok(css.includes('--color-primitive-ground:#211812;'));
  assert.ok(css.includes('--color-primitive-canvas:#E9E9E7;'));
  assert.ok(css.includes('--color-primitive-primary:#962C3F;'));
  assert.ok(css.includes('--color-brand:var(--color-primitive-ground);'));
  assert.ok(css.includes('--color-component-button-primary-bg:var(--color-signal);'));
});

test('checkTokensDrift: file yang cocok lolos, hex yang diubah ketahuan', () => {
  const { tokens } = buildTokens(CLEAN_CONTRACT);
  assert.deepEqual(checkTokensDrift(CLEAN_CONTRACT, tokens), []);
  const tampered = JSON.parse(JSON.stringify(tokens));
  tampered.color.primitive.primary.$value = '#000000';
  const problems = checkTokensDrift(CLEAN_CONTRACT, tampered);
  assert.ok(problems.some((p) => p.includes('primary') && p.includes('drift')));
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
  // Fase 24: contoh yang dipakai adalah proof-barbershop — satu-satunya
  // contoh yang masih bisa dibangun di clone ini (pekerja compiler sedang
  // mengubah compile.mjs; 4 contoh lain gagal di throw C-14 compiler).
  // Kontrak contoh TIDAK di-rename (lihat laporan Fase 2), jadi token
  // file dibangkitkan DARI kontrak itu sendiri agar nama + hex cocok.
  const dirA = stageEmptyDir(t, 'build-a');
  const dirB = stageEmptyDir(t, 'build-b');
  const contract = join(REPO, 'examples', 'proof-barbershop', 'visual-contract.json');
  const content = join(REPO, 'examples', 'proof-barbershop', 'content.json');
  const contractJson = JSON.parse(readFileSync(contract, 'utf8'));
  const { tokens } = buildTokens(contractJson);
  const tokensPath = join(dirB, 'tokens-from-contract.json');
  writeFileSync(tokensPath, `${JSON.stringify(tokens, null, 2)}\n`);
  execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '-o', dirA], { cwd: REPO, encoding: 'utf8' });
  execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '--tokens', tokensPath, '-o', dirB], { cwd: REPO, encoding: 'utf8' });
  assert.equal(readFileSync(join(dirA, 'index.html'), 'utf8'), readFileSync(join(dirB, 'index.html'), 'utf8'));
  const bad = JSON.parse(JSON.stringify(tokens));
  const firstPrimitive = Object.keys(bad.color.primitive)[0];
  bad.color.primitive[firstPrimitive].$value = '#000000';
  const badPath = join(dirB, 'bad-tokens.json');
  writeFileSync(badPath, `${JSON.stringify(bad, null, 2)}\n`);
  assert.throws(
    () => execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '--tokens', badPath, '-o', join(dirB, 'out')], { cwd: REPO, encoding: 'utf8' }),
    /token mismatch/,
  );
  // ux-tokens.json (Pilot 1, kosakata Fase 24) tidak lagi cocok dengan
  // kontrak contoh lama (nama token berbeda) — compiler HARUS menolaknya
  // dengan token mismatch, bukan diam-diam memakai nama baru.
  assert.throws(
    () => execFileSync('node', ['bin/ades.mjs', 'build', contract, '--content', content, '--tokens', join(REPO, 'data', 'ux-tokens.json'), '-o', join(dirB, 'out2')], { cwd: REPO, encoding: 'utf8' }),
    /token mismatch/,
  );
});
