/**
 * scaffold.test.mjs — Fase 12: the `scaffold` contract field + rendering.
 * Fase 14 (C-01): the scaffold is now REQUIRED — absent or unknown fails
 * the build loudly instead of silently defaulting to monument. The
 * validator no longer carries a closed scaffold enum (QA_MAP §2f: open
 * registry), so an unknown value passes structural validation and fails
 * at compile time. Fase 14 (I-06): composition prose is never
 * regex-patched any more — when the shape changes it is invalidated to
 * an explicit TODO to be regenerated from the actual render.
 *
 * No browser, no network.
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
  c.signatureElement = 'Bukti langsung: strip 4 angka yang bisa dicek tepat di bawah hero + H1 dua baris yang terbaca (baris terakhir hijau, skala fluid Open Props) + harga Rp1.500.000 di depan (hero facts + proof strip) + skor QA, ditampilkan sebagai angka yang bisa dicek, bukan klaim.';
  // Fase 14 (I-01): applyScaffold orders by ROLE, so the fixture's
  // sections carry their roles (the live Pilot contract has none yet —
  // that annotation is the coordinator's job; the test annotates its own
  // fixture).
  const ROLE_BY_NAME = { Hero: 'hero', 'Bukti Angka': 'proof', 'Tiga Situs, Tiga Bentuk': 'showcase', 'Kenapa ADES': 'argument', Testimoni: 'voices', 'Cara Kerja': 'process', 'Layanan & Harga': 'price', 'Studi Kasus': 'evidence', 'Dibangun Dengan': 'wall', 'Adegan 3D': 'scene', 'Contoh Nyata': 'jolt', FAQ: 'objection', 'Jam & Lokasi': 'info', 'Siap Pesan?': 'closing', Footer: 'footer' };
  c.sections.forEach((s) => { s.role = ROLE_BY_NAME[s.name]; });
  return c;
}

function clone(o) {
  return JSON.parse(JSON.stringify(o));
}

test('scaffold: absent scaffold fails the build loudly, never defaults to monument', () => {
  // Fase 14 (C-01): the scaffold is REQUIRED — scaffoldFor throws on an
  // absent declaration instead of silently defaulting to monument.
  // The live Pilot file is versioned (v6 had no scaffold field, v7 has
  // "monument") — so strip the field on a clone to test the absent case.
  const noScaffold = clone(BASE);
  delete noScaffold.scaffold;
  assert.equal(noScaffold.scaffold, undefined);
  assert.throws(() => scaffoldFor(noScaffold), /scaffold tidak dideklarasikan/);
  // The structural validator still accepts the contract without the
  // field (scaffold is a compiler requirement, not a schema enum —
  // QA_MAP §2f deleted the closed scaffold enum).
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

test('scaffold: applyScaffold(monument) invalidates the stale hero description to a TODO (never a regex rewrite)', async () => {
  const { applyScaffold } = await import('../src/compiler/iterate.mjs');
  // V6-shaped base: readable two-line H1, no wordmark.
  const v6 = v6Shaped();
  assert.ok(v6.hero.desktopComposition.startsWith('H1 teks TERLIHAT'), 'v6 fixture must describe a readable H1');
  const m = applyScaffold(v6, 'monument');
  assert.equal(m.scaffold, 'monument', 'scaffold must switch to monument');
  assert.ok((m.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero'), 'monument must carry the wordmark pattern');
  assert.equal(m.hero.handoff.kind, 'marquee', 'monument keeps the marquee handoff');
  assert.equal(m.motion.persistentMotion?.kind, 'marquee', 'monument keeps its marquee motion');
  // Fase 14 (I-06): the shape changed, so the prose describing the OLD
  // shape is invalidated to an explicit TODO — never regex-patched into
  // a new sentence about the wordmark (the regex patch demonstrably lied
  // in the live contract). The TODO is regenerated from the actual render.
  for (const field of [m.hero.desktopComposition, m.hero.mobileComposition, m.signatureElement]) {
    assert.ok(field.startsWith('TODO: regenerate from the actual render'), 'stale composition prose must be invalidated to a TODO');
  }
  // And switching away invalidates again — the prose is never restored
  // by patching either.
  const back = applyScaffold(m, 'proof-first');
  assert.ok(!(back.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero'), 'leaving monument must drop the wordmark pattern');
  assert.equal(back.hero.handoff.kind, 'static-proof', 'proof-first has no marquee band');
  assert.equal(back.motion.persistentMotion, undefined, 'proof-first declares no marquee motion it does not render');
  assert.ok(back.hero.desktopComposition.startsWith('TODO: regenerate from the actual render'), 'leaving monument must invalidate the prose again, not restore the old H1 wording');
});

test('scaffold: applyScaffold(proof-first) on a contract without a wordmark leaves the patterns untouched', async () => {
  const { applyScaffold } = await import('../src/compiler/iterate.mjs');
  const v6 = v6Shaped();
  const p = applyScaffold(v6, 'proof-first');
  assert.deepEqual(p.patterns, v6.patterns, 'no wordmark was added or removed, so the pattern list must be untouched');
  assert.equal(p.hero.handoff.kind, 'static-proof', 'proof-first has no marquee band');
  assert.equal(p.hero.framing, 'full-bleed-photo', 'proof-first keeps the photo hero');
  // Fase 14 (I-06): the scaffold changed, so the prose is invalidated
  // to a TODO even though the hero itself did not change shape.
  assert.ok(p.hero.desktopComposition.startsWith('TODO: regenerate from the actual render'), 'the prose must be invalidated on a scaffold switch, not left describing the old shape');
  assert.ok(p.signatureElement.startsWith('TODO: regenerate from the actual render'), 'the signature description must be invalidated too');
});
test('scaffold: an unknown value passes structural validation (open registry) but fails the build loudly', () => {
  // Fase 14 (QA_MAP §2f): the closed scaffold enum is deleted — a new
  // scaffold name is a valid declaration. The loud failure moved to
  // compile time (C-01): scaffoldFor throws instead of silently
  // rendering the default shape.
  const c = clone(BASE);
  c.scaffold = 'spaceship';
  const v = validateContract(c, {});
  assert.ok(v.ok, `unknown scaffold must pass structural validation (open registry): ${v.failures.map((f) => f.check).join('; ')}`);
  assert.throws(() => scaffoldFor(c), /tidak dikenal/);
  assert.throws(() => compileContract(c, CONTENT, {}), /tidak dikenal/);
});

test('scaffold: the repo validator accepts the field, including an unknown value (open registry)', () => {
  // Fase 14 (QA_MAP §2f): the closed scaffold enum is deleted from the
  // repo validator too — any scaffold name validates. The loud failure
  // for an unknown scaffold lives at compile time (C-01, see the test
  // above), not in validation.
  // (The validator walks up from the contract to find data/patterns, so
  // the probe contract must live inside the repo tree. Write it next to
  // the Pilot contract, then remove it.)
  const probe = join(ROOT, 'examples', 'ades-landing-page', '.scaffold-probe.json');
  try {
    for (const s of ['monument', 'proof-first', 'narrative', 'spaceship']) {
      const c = clone(BASE);
      c.scaffold = s;
      writeFileSync(probe, `${JSON.stringify(c, null, 2)}\n`);
      const res = spawnSync(process.execPath, [VALIDATOR, probe], { encoding: 'utf8' });
      assert.equal(res.status, 0, `${s} must pass the repo validator: ${(res.stdout + res.stderr).split('\n').filter((l) => l.startsWith('FAIL ')).join('; ')}`);
    }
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
  // Fase 14 (C-02): each scaffold brings its own stylesheet — the
  // compact-photo rule lives only in the proof-first build, the
  // photo-band rule only in the narrative build.
  assert.ok(shapes['proof-first'].includes('.scaffold-proof-first .hero-photo{position:absolute;top:0;right:0;bottom:0;width:30%'), 'proof-first must render the compact hero CSS');
  assert.ok(shapes.narrative.includes('.scaffold-narrative .hero-photo{position:relative;width:100%;height:38vh;order:2'), 'narrative must render the photo-band hero CSS');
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
  // Fase 14 (C-11): the wordmark is a hero framing, not a pattern flag —
  // the framing must be declared for the wordmark to render at all.
  noPin.hero.framing = 'monument-wordmark';
  if (!(noPin.patterns ?? []).some((p) => (p.pattern ?? p) === 'monument-wordmark-hero')) {
    noPin.patterns = [...(noPin.patterns ?? []), { pattern: 'monument-wordmark-hero', source: 'Fase 12: Pangkas Senja' }];
  }
  const htmlNoPin = compileContract(noPin, CONTENT, {}).html;
  assert.ok(htmlNoPin.includes('hero-wordmark'), 'wordmark must still render without a pin pattern');
  assert.ok(!htmlNoPin.includes('pin: true'), 'wordmark without a declared pin pattern must not emit the GSAP pin branch');
  const senja = JSON.parse(readFileSync(join(ROOT, 'examples', 'pangkas-senja', 'visual-contract.json'), 'utf8'));
  // Fase 14 (C-01/C-11/C-20): Senja on disk carries no scaffold, no
  // wordmark framing and no declared form steps — declare them on the
  // clone so the pin behaviour itself is what gets tested.
  senja.scaffold = 'monument';
  senja.hero.framing = 'monument-wordmark';
  senja.hero.wordmark = { text: 'SENJA' };
  senja.form = { steps: [{ label: 'Pilih barber', kind: 'person', anyLabel: 'Siapa saja' }, { label: 'Tanggal', kind: 'date' }, { label: 'Pilih jam', kind: 'time' }] };
  const senjaContent = JSON.parse(readFileSync(join(ROOT, 'examples', 'pangkas-senja', 'content.json'), 'utf8'));
  const htmlSenja = compileContract(senja, senjaContent, {}).html;
  assert.ok(htmlSenja.includes('pin: true'), 'Senja (pinned-hero-chapter declared) must keep its wordmark pin');
});

test('scaffold: an unknown value fails the build loudly, never silently', () => {
  // Fase 14 (C-01): an unknown scaffold throws at compile time — no
  // warning + fallback to monument any more.
  const c = clone(BASE);
  c.scaffold = 'spaceship';
  assert.throws(() => compileContract(c, CONTENT, {}), /tidak dikenal/);
});

test('scaffold: contoh sintetis / Senja / Arunika fail loudly without a scaffold field (Fase 14 C-01)', () => {
  // Fase 14 (v9 migration): the example contracts on disk NOW declare a
  // scaffold, so the no-scaffold case is built by deleting the field from
  // a clone — the build must still fail loudly, never silently default to
  // monument. With the scaffold declared (plus the form steps C-20
  // requires) the same contracts compile with no scaffold warnings.
  // The synthetic entry is the neutral v2.2 fixture (test/fixtures/
  // synthetic-site): it predates the v2.7 compiler, so the test injects
  // the v2.7-shaped fields compileContract now requires — a layout deal
  // trimmed to its 7 sections (Kalimas layout, 6 gaps = one per
  // non-footer section), colorRoles mapped from its own palette tokens,
  // and one layoutPattern per section — without touching the fixture.
  const STEPS_BY_EXAMPLE = {
    'contoh-sintetis': [{ label: 'Pilih layanan', kind: 'service' }, { label: 'Tanggal', kind: 'date' }, { label: 'Jam', kind: 'time' }],
    'pangkas-senja': [{ label: 'Pilih barber', kind: 'person', anyLabel: 'Siapa saja' }, { label: 'Tanggal', kind: 'date' }, { label: 'Pilih jam', kind: 'time' }],
    arunika: [{ label: 'Pilih layanan', kind: 'service' }, { label: 'Pilih barber', kind: 'person', anyLabel: 'Siapa saja' }, { label: 'Tanggal', kind: 'date' }, { label: 'Pilih jam', kind: 'time' }],
  };
  const loadExample = (name) => {
    if (name === 'contoh-sintetis') {
      const dir = join(ROOT, 'test', 'fixtures', 'synthetic-site');
      const c = JSON.parse(readFileSync(join(dir, 'visual-contract.json'), 'utf8'));
      const content = JSON.parse(readFileSync(join(dir, 'content.json'), 'utf8'));
      const kalimas = JSON.parse(readFileSync(join(ROOT, 'examples', 'proof-barbershop', 'visual-contract.json'), 'utf8'));
      const deal = JSON.parse(JSON.stringify(kalimas.directionApplied.deal));
      deal.layout.composition.sections = deal.layout.composition.sections.slice(0, c.sections.length);
      deal.layout.spacing.sectionGapsPx = deal.layout.spacing.sectionGapsPx.slice(0, c.sections.length - 1);
      c.directionApplied = { deal };
      c.colorRoles = { roles: { ink: 'brand', slate: 'background', paper: 'background', leaf: 'signal', sage: 'text', white: 'text' }, signalHex: '#8FBF7A', signalMaxElements: 6, signalPlacements: ['header a.cta', 'hero a.cta', 'button.submit', 'span.status', 'h1 .line.hl'] };
      const PATTERN_BY_SECTION = { Hero: 'hero', 'Layanan & Harga': 'price-board', 'Cara Booking': 'steps', 'Di Dalam Kebun': 'gallery', 'Jam & Lokasi': 'timetable', 'Booking (form)': 'form', Footer: 'single-column' };
      c.sections.forEach((s) => { s.layoutPattern = PATTERN_BY_SECTION[s.name]; });
      return { contract: c, content };
    }
    const c = JSON.parse(readFileSync(join(ROOT, 'examples', name, 'visual-contract.json'), 'utf8'));
    const content = JSON.parse(readFileSync(join(ROOT, 'examples', name, 'content.json'), 'utf8'));
    return { contract: c, content };
  };
  for (const name of ['contoh-sintetis', 'pangkas-senja', 'arunika']) {
    const { contract: c, content } = loadExample(name);
    const noScaffold = clone(c);
    delete noScaffold.scaffold;
    assert.throws(() => compileContract(noScaffold, content, {}), /tidak dideklarasikan/, `${name}: no scaffold field must fail the build`);
    const declared = clone(c);
    declared.scaffold = 'monument';
    declared.form = { steps: STEPS_BY_EXAMPLE[name] };
    const { html, report } = compileContract(declared, content, { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') });
    assert.ok(html.includes('<body class="scaffold-monument">'), `${name}: body carries scaffold-monument once declared`);
    assert.ok(!report.warnings.some((w) => w.includes('scaffold')), `${name}: no scaffold warnings with a declared scaffold`);
    assert.equal(report.scaffold, 'monument');
  }
});
