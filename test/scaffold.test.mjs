/**
 * scaffold.test.mjs — Fase 12: the `scaffold` contract field + rendering.
 *
 * No browser, no network. The scaffold is an OPTIONAL top-level field:
 * absent = monument (every pre-Fase-12 contract validates unchanged),
 * present = one of the three shapes; anything else fails both
 * validators loudly instead of silently rendering the default shape.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validateContract } from '../src/compiler/validate-contract.mjs';
import { compileContract, scaffoldFor } from '../src/compiler/compile.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = JSON.parse(readFileSync(join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json'), 'utf8'));
const CONTENT = JSON.parse(readFileSync(join(ROOT, 'examples', 'ades-landing-page', 'content.json'), 'utf8'));
const VALIDATOR = join(ROOT, 'scripts', 'qa-creative-contract-v2.7.mjs');

// V6-shaped fixture for the describeWordmark tests below. The live
// Pilot contract is now v7 (wordmark hero), so it can no longer serve
// as the "readable-H1, no wordmark" base these two tests need. The
// wording below is the exact v6 hero description (from the v6
// contract, git HEAD before the v7 push) — the fixture is explicit
// here instead of depending on the live file's hero text.
function v6Shaped() {
  const c = clone(BASE);
  delete c.scaffold;
  c.patterns = (c.patterns ?? []).filter((p) => (p?.pattern ?? p) !== 'monument-wordmark-hero');
  c.hero = { ...(c.hero ?? {}) };
  c.hero.desktopComposition = 'H1 teks TERLIHAT (bukan wordmark monument): dua baris Space Grotesk di panel ink — baris 1 putih, baris 2 hijau sebagai action; foto workspace di kanan 42% dengan scrub parallax 6%, Lenis smooth scroll menggerakkan semuanya. TANPA pin — hero tidak ditahan saat scroll. Panel ink membawa numeral 24 jam, evidence line, dan satu baris CTA.';
  c.hero.mobileComposition = 'Independent composition: foto sebagai top band (18vh, full-bleed, tanpa teks di atasnya); H1 dua baris di bawah foto; numeral 24 jam, evidence line, dan CTA menumpuk di panel ink — evidence line dan CTA HARUS masuk viewport pertama 390x844. Gutter 20px di 390px.';
  c.signatureElement = 'Bukti langsung: strip 4 angka yang bisa dicek tepat di bawah hero + H1 dua baris yang terbaca (baris terakhir hijau, skala fluid Open Props) + harga Rp1.500.000 di depan (hero facts + marquee + proof strip) + satu adegan 3D three.js yang berputar + section "Dibangun Dengan" empat belas pemain berikon Lucide + galeri Roda Pagi yang live dan bisa diklik sampai ukuran penuh + skor QA, ditampilkan sebagai angka yang bisa dicek, bukan klaim.';
  return c;
}

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

test('scaffold: absent scaffold validates and defaults to monument', () => {
  // The live Pilot file is versioned (v6 had no scaffold field, v7 has
  // "monument") — so strip the field on a clone to test the absent case.
  const noScaffold = clone(BASE);
  delete noScaffold.scaffold;
  assert.equal(noScaffold.scaffold, undefined);
  assert.equal(scaffoldFor(noScaffold), 'monument');
  const v = validateContract(noScaffold, { contractDir: join(ROOT, 'examples', 'ades-landing-page') });
  assert.ok(v.ok, `contract without scaffold must still validate: ${v.failures.map((f) => f.check).join('; ')}`);
});

test('scaffold: each of the three values validates structurally', () => {
  for (const s of ['monument', 'proof-first', 'narrative']) {
    const c = clone(BASE);
    c.scaffold = s;
    const v = validateContract(c, { contractDir: join(ROOT, 'examples', 'ades-landing-page') });
    assert.ok(v.ok, `${s} must validate structurally: ${v.failures.map((f) => `${f.check} — ${f.detail}`).join('; ')}`);
  }
});

test('scaffold: applyScaffold(monument) keeps the hero description truthful (wordmark in, H1 text out of view)', async () => {
  const { applyScaffold } = await import('../src/compiler/iterate.mjs');
  // V6-shaped base: readable two-line H1, no wordmark.
  const v6 = v6Shaped();
  assert.ok(v6.hero.desktopComposition.startsWith('H1 teks TERLIHAT'), 'v6 fixture must describe a readable H1');
  const m = applyScaffold(v6, 'monument');
  assert.ok(m.hero.desktopComposition.startsWith('Wordmark monument:'), 'monument must describe the wordmark hero, not a readable H1');
  assert.ok(m.hero.desktopComposition.includes('visually-hidden'), 'monument description must say the text H1 stays in the DOM, hidden');
  assert.ok(m.hero.mobileComposition.includes('wordmark brand di bawah foto'), 'mobile composition must describe the wordmark, not a readable H1');
  assert.ok(m.signatureElement.includes('wordmark brand outline raksasa'), 'signature must name the wordmark');
  assert.ok(!m.signatureElement.includes('H1 dua baris yang terbaca'), 'signature must not still claim a readable H1');
  // And switching back restores the readable-H1 wording.
  const back = applyScaffold(m, 'proof-first');
  assert.ok(back.hero.desktopComposition.startsWith('H1 teks TERLIHAT'), 'leaving monument must restore the readable-H1 description');
  assert.ok(back.hero.mobileComposition.includes('H1 dua baris di bawah foto'), 'mobile composition must restore the readable H1');
});

test('scaffold: applyScaffold(proof-first) on a contract without a wordmark does not append description noise', async () => {
  const { applyScaffold } = await import('../src/compiler/iterate.mjs');
  const v6 = v6Shaped();
  const p = applyScaffold(v6, 'proof-first');
  assert.equal(p.hero.desktopComposition, v6.hero.desktopComposition, 'no wordmark was removed, so the description must be untouched');
  assert.equal(p.signatureElement, v6.signatureElement, 'signature must be untouched when nothing about the hero changed');
});
test('scaffold: an unknown value fails structural validation (never silent default)', () => {
  const c = clone(BASE);
  c.scaffold = 'spaceship';
  const v = validateContract(c, {});
  assert.ok(!v.ok, 'unknown scaffold must fail');
  assert.ok(v.failures.some((f) => f.check.includes('scaffold')), 'failure must name the scaffold check');
});

test('scaffold: the repo validator accepts the field and rejects an unknown value', () => {
  // (The validator walks up from the contract to find data/patterns, so
  // the probe contract must live inside the repo tree. Write it next to
  // the Pilot contract, then remove it.)
  const probe = join(ROOT, 'examples', 'ades-landing-page', '.scaffold-probe.json');
  try {
    for (const s of ['monument', 'proof-first', 'narrative']) {
      const c = clone(BASE);
      c.scaffold = s;
      writeFileSync(probe, `${JSON.stringify(c, null, 2)}\n`);
      const res = spawnSync(process.execPath, [VALIDATOR, probe], { encoding: 'utf8' });
      assert.equal(res.status, 0, `${s} must pass the repo validator: ${(res.stdout + res.stderr).split('\n').filter((l) => l.startsWith('FAIL ')).join('; ')}`);
    }
    const bad = clone(BASE);
    bad.scaffold = 'spaceship';
    writeFileSync(probe, `${JSON.stringify(bad, null, 2)}\n`);
    const res = spawnSync(process.execPath, [VALIDATOR, probe], { encoding: 'utf8' });
    assert.notEqual(res.status, 0, 'unknown scaffold must fail the repo validator');
    assert.ok((res.stdout + res.stderr).includes('scaffold'), 'validator failure must name scaffold');
  } finally {
    rmSync(probe, { force: true });
  }
});

test('scaffold: the compiler renders a different body class + hero CSS per shape', () => {
  const shapes = {};
  for (const s of ['monument', 'proof-first', 'narrative']) {
    const c = clone(BASE);
    c.scaffold = s;
    const { html } = compileContract(c, CONTENT, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
    assert.ok(html.includes(`<body class="scaffold-${s}">`), `${s}: body must carry scaffold-${s}`);
    shapes[s] = html;
  }
  assert.ok(shapes['proof-first'].includes('.scaffold-proof-first .hero-photo{width:30%}'), 'proof-first must render the compact hero CSS');
  assert.ok(shapes.narrative.includes('.scaffold-narrative .hero-photo{position:relative;width:100%;height:38vh;order:2}'), 'narrative must render the photo-band hero CSS');
  assert.notEqual(shapes.monument, shapes['proof-first'], 'monument and proof-first HTML must differ');
  assert.notEqual(shapes['proof-first'], shapes.narrative, 'proof-first and narrative HTML must differ');
});

test('scaffold: wordmark pins ONLY when a pin motion pattern is declared (Fase 12 fix)', () => {
  // The pre-fix heroScript pinned the wordmark on any desktop viewport,
  // even with no pin pattern declared — an undeclared pin no motion
  // budget counted (Pilot 1 v7 pre-fix: pin-spacer pushed the proof
  // strip from y≈839 to y≈1338). Senja declares pinned-hero-chapter,
  // so its pin must survive; a monument contract without it must not pin.
  const noPin = clone(BASE);
  noPin.scaffold = 'monument';
  if (!(noPin.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero')) {
    noPin.patterns = [...(noPin.patterns ?? []), { pattern: 'monument-wordmark-hero', source: 'Fase 12: Pangkas Senja' }];
  }
  const htmlNoPin = compileContract(noPin, CONTENT, {}).html;
  assert.ok(htmlNoPin.includes('hero-wordmark'), 'wordmark must still render without a pin pattern');
  assert.ok(!htmlNoPin.includes('pin: true'), 'wordmark without a declared pin pattern must not emit the GSAP pin branch');
  const senja = JSON.parse(readFileSync(join(ROOT, 'examples', 'pangkas-senja', 'visual-contract.json'), 'utf8'));
  const senjaContent = JSON.parse(readFileSync(join(ROOT, 'examples', 'pangkas-senja', 'content.json'), 'utf8'));
  const htmlSenja = compileContract(senja, senjaContent, {}).html;
  assert.ok(htmlSenja.includes('pin: true'), 'Senja (pinned-hero-chapter declared) must keep its wordmark pin');
});

test('scaffold: an unknown value compiles with a warning, never silently', () => {
  const c = clone(BASE);
  c.scaffold = 'spaceship';
  const { report } = compileContract(c, CONTENT, {});
  assert.ok(report.warnings.some((w) => w.includes('unknown scaffold')), 'unknown scaffold must warn at build time');
  assert.equal(report.scaffold, 'monument', 'unknown scaffold falls back to monument and says so');
});

test('scaffold: Roda Pagi / Senja / Arunika compile unchanged (no scaffold field, no new warnings)', () => {
  for (const name of ['roda-pagi', 'pangkas-senja', 'arunika']) {
    const c = JSON.parse(readFileSync(join(ROOT, 'examples', name, 'visual-contract.json'), 'utf8'));
    const content = JSON.parse(readFileSync(join(ROOT, 'examples', name, 'content.json'), 'utf8'));
    const { html, report } = compileContract(c, content, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
    // The scaffold CSS rules are always emitted (unused without the body
    // class); what must be absent is the body class itself.
    assert.ok(html.includes('<body class="scaffold-monument">'), `${name}: body defaults to scaffold-monument`);
    assert.ok(!report.warnings.some((w) => w.includes('scaffold')), `${name}: no scaffold warnings without a scaffold field`);
    assert.equal(report.scaffold, 'monument');
  }
});
