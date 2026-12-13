/**
 * deal-slots-binding.test.mjs — Fase 28 (Pekerja C): ikat slot deal
 * anatomi/motion/density ke compiler.
 *
 * Slot hidup di `directionApplied.deal` (satu rumah dengan `layout`,
 * ditulis apply-direction.mjs dari `direction.deal`) dan dirender
 * compiler sebagai CSS nyata (dealSlotsCss). Tanpa slot (deal v1 /
 * katalog), build byte-identik dengan sebelum perubahan — dibuktikan
 * hash pra-perubahan yang dicatat test/compiler.test.mjs
 * (v16 0ed4a1d3..., Kalimas 0b287fed...).
 *
 * Fixture slot = nilai deal Kalimas yang dibekukan Fase 27
 * (test/fixtures/kalimas-deal-baseline.json) — bukan karangan.
 * Tidak ada network, browser, atau fixture yang diarang.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { compileContract, dealSlots, validateDealSlots } from '../src/compiler/compile.mjs';
import { validateContract } from '../src/compiler/validate-contract.mjs';
import { applyDirection } from '../scripts/apply-direction.mjs';
import { DIRECTION_VERSION } from '../scripts/direction.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const KALIMAS_CONTRACT = join(ROOT, 'examples', 'proof-barbershop', 'visual-contract.json');
const KALIMAS_CONTENT = join(ROOT, 'examples', 'proof-barbershop', 'content.json');
const PILOT_CONTRACT = join(ROOT, 'examples', 'ades-landing-page', 'visual-contract.json');
const PILOT_CONTENT = join(ROOT, 'examples', 'ades-landing-page', 'content.json');
const BASELINE = JSON.parse(readFileSync(join(ROOT, 'test', 'fixtures', 'kalimas-deal-baseline.json'), 'utf8'));

const kalimasContract = JSON.parse(readFileSync(KALIMAS_CONTRACT, 'utf8'));
const kalimasContent = JSON.parse(readFileSync(KALIMAS_CONTENT, 'utf8'));
const pilotContract = JSON.parse(readFileSync(PILOT_CONTRACT, 'utf8'));
const pilotContent = JSON.parse(readFileSync(PILOT_CONTENT, 'utf8'));

const CLI_OPTS = { resourcesDir: join(ROOT, 'data', 'resources'), patternsDir: join(ROOT, 'data', 'patterns') };
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

// Slot Kalimas (baseline v2, Fase 27) — dipakai apa adanya.
const KALIMAS_SLOTS = {
  anatomy: JSON.parse(JSON.stringify(BASELINE.deal.anatomy)),
  motion: JSON.parse(JSON.stringify(BASELINE.deal.motion)),
  density: JSON.parse(JSON.stringify(BASELINE.deal.density)),
};

/** Kontrak Kalimas live + slot deal (seperti hasil apply-direction). */
function kalimasWithSlots(overrides = {}) {
  const c = JSON.parse(JSON.stringify(kalimasContract));
  c.directionApplied.deal.anatomy = JSON.parse(JSON.stringify(KALIMAS_SLOTS.anatomy));
  c.directionApplied.deal.motion = JSON.parse(JSON.stringify(KALIMAS_SLOTS.motion));
  c.directionApplied.deal.density = JSON.parse(JSON.stringify(KALIMAS_SLOTS.density));
  if (overrides.anatomy) Object.assign(c.directionApplied.deal.anatomy, overrides.anatomy);
  if (overrides.cardRadiusPx !== undefined) c.directionApplied.deal.anatomy.card.radiusPx = overrides.cardRadiusPx;
  if (overrides.button) Object.assign(c.directionApplied.deal.anatomy.button, overrides.button);
  if (overrides.motion) Object.assign(c.directionApplied.deal.motion, overrides.motion);
  if (overrides.density) Object.assign(c.directionApplied.deal.density, overrides.density);
  return c;
}

const cssOf = (html) => {
  const m = html.match(/<style>([\s\S]*?)<\/style>/);
  assert.ok(m, 'build harus meng-emit satu blok <style>');
  return m[1];
};

// ------------------------------------------- dealSlots / validasi ---

test('dealSlots: tanpa slot (deal v1 / katalog) mengembalikan null', () => {
  assert.equal(dealSlots(pilotContract), null);
  assert.equal(dealSlots(kalimasContract), null, 'kontrak live Kalimas membawa layout saja, belum slot');
  assert.equal(dealSlots({}), null);
  assert.equal(dealSlots({ directionApplied: { deal: { layout: {} } } }), null);
});

test('dealSlots: slot Kalimas baseline lolos dan dikembalikan utuh', () => {
  const slots = dealSlots(kalimasWithSlots());
  assert.deepEqual(slots.anatomy, KALIMAS_SLOTS.anatomy);
  assert.deepEqual(slots.motion, KALIMAS_SLOTS.motion);
  assert.deepEqual(slots.density, KALIMAS_SLOTS.density);
});

test('validateDealSlots: nilai tidak valid gagal fail-closed', () => {
  const bad = (mut) => {
    const deal = JSON.parse(JSON.stringify(KALIMAS_SLOTS));
    mut(deal);
    assert.throws(() => validateDealSlots(deal), /deal slot tidak valid/);
  };
  // Radius: bukan bilangan / di luar domain / 9999 di luar tombol.
  bad((d) => { d.anatomy.card.radiusPx = '12'; });
  bad((d) => { d.anatomy.card.radiusPx = 9999; });
  bad((d) => { d.anatomy.input.radiusPx = 9999; });
  bad((d) => { d.anatomy.card.radiusPx = 100; });
  bad((d) => { d.anatomy.card.radiusPx = -4; });
  bad((d) => { d.anatomy.button.radiusPx = 9998; });
  // radius (string) harus konsisten dengan radiusPx.
  bad((d) => { d.anatomy.button.radius = '8px'; });
  bad((d) => { d.anatomy.button.radiusPx = 8; });
  // Padding: format salah / nilai di luar 0..64.
  bad((d) => { d.anatomy.button.padding = '12px'; });
  bad((d) => { d.anatomy.button.padding = '12px 99px'; });
  // Enum tak dikenal.
  bad((d) => { d.anatomy.shadow = 'multi-tier'; });
  bad((d) => { d.anatomy.divider = 'shadow'; });
  bad((d) => { d.motion.hover = 'scale'; });
  bad((d) => { d.motion.scrollPacing = 'continuous'; });
  bad((d) => { d.motion.marquee = 'always'; });
  bad((d) => { d.density.accent = 'two-accents'; });
  bad((d) => { d.density.rhythm = 'generous-inside'; });
  // Rentang card gap: terbalik / bukan rentang / di luar 0..64.
  bad((d) => { d.density.cardGapPx = '16-8'; });
  bad((d) => { d.density.cardGapPx = '12'; });
  bad((d) => { d.density.cardGapPx = '8-99'; });
  // Gap yang dideklarasikan: durationMs / signalBudget hanya null atau bilangan yang masuk akal.
  bad((d) => { d.motion.durationMs = '550'; });
  bad((d) => { d.motion.durationMs = 99999; });
  bad((d) => { d.density.signalBudget = -1; });
  bad((d) => { d.density.signalBudget = 0; });
  // Slot setengah-setengah / kunci tak dikenal / bukan object.
  bad((d) => { delete d.anatomy.card; });
  bad((d) => { d.anatomy.card = { radiusPx: 12, warna: 'merah' }; });
  bad((d) => { d.anatomy = 'pill'; });
  bad((d) => { d.motion = { hover: 'color-only' }; });
  assert.throws(() => validateDealSlots('bukan-object'), /deal slot tidak valid/);
  // Nilai sah lain dari pool tetap lolos: tombol 8px, kartu 16/0, input 0.
  const alt = JSON.parse(JSON.stringify(KALIMAS_SLOTS));
  alt.anatomy.button = { radiusPx: 8, radius: '8px', padding: '8px 16px' };
  alt.anatomy.card.radiusPx = 16;
  alt.anatomy.input.radiusPx = 0;
  alt.motion.marquee = 'trust-only';
  const out = validateDealSlots(alt);
  assert.equal(out.anatomy.button.radiusPx, 8);
  assert.equal(out.anatomy.card.radiusPx, 16);
  assert.equal(out.motion.marquee, 'trust-only');
});

// ------------------------------------------- render slot -> CSS ---

test('build dengan slot Kalimas: CSS memuat nilai slot yang benar', () => {
  const { html } = compileContract(kalimasWithSlots(), kalimasContent, CLI_OPTS);
  const css = cssOf(html);
  assert.ok(css.includes('Deal slots Fase 28'), 'blok CSS slot harus ditandai');
  // Vars --slot-* (nilai deal verbatim).
  assert.ok(css.includes('--slot-btn-radius:9999px'), 'tombol pill 9999px');
  assert.ok(css.includes('--slot-btn-padding:12px 24px'), 'padding tombol deal verbatim (lolos grid sweep via var)');
  assert.ok(css.includes('--slot-card-radius:12px'), 'radius kartu 12px');
  assert.ok(css.includes('--slot-input-radius:8px'), 'radius input 8px');
  assert.ok(css.includes('--slot-shadow:0 12px 32px var(--ink-28)'), 'satu tier shadow');
  assert.ok(css.includes('--slot-card-gap:12px'), 'card gap = titik tengah rentang 8-16');
  // Aturan yang memakai var.
  assert.ok(css.includes('.btn,.cta,.ghost,button.submit{border-radius:var(--slot-btn-radius);padding:var(--slot-btn-padding)}'), 'radius+padding tombol');
  assert.ok(css.includes('.card,.ref-card,.showcase-card{border-radius:var(--slot-card-radius);box-shadow:none}'), 'radius kartu + tanpa elevation');
  assert.ok(css.includes('.card .card-photo{box-shadow:var(--slot-shadow)}'), 'satu tier shadow hanya untuk imagery produk');
  assert.ok(css.includes('.field select,.field input{border-radius:var(--slot-input-radius)}'), 'radius input');
  assert.ok(css.includes('border-bottom-width:1px'), 'divider hairline');
  assert.ok(css.includes('hr.divider,.services hr.divider,.hours hr.divider{border-top-width:1px}'), 'hr divider hairline');
  assert.ok(css.includes('.cards{gap:var(--slot-card-gap)}'), 'card gap densitas');
  // Hover color-only: lift dihapus, transisi DIMATIKAN (Fase 30: transisi
  // properti warna melanggar M05 motion canon — terbukti judge Lensa
  // Timur), umpan balik warna brightness seketika.
  assert.ok(css.includes('.btn,.cta,.ghost,button.submit{transition:none}'), 'transisi tombol mati (M05)');
  assert.ok(css.includes('button.submit:hover{transform:none;filter:brightness(.92)}'), 'hover submit tanpa lift + brightness');
  assert.ok(css.includes('.svc:hover{transform:none}'), 'hover svc tanpa geser');
  assert.ok(css.includes('.figures figure:hover img{transform:none}'), 'hover figure tanpa scale');
  assert.ok(css.includes('.hero-demo-load:hover{transform:translateX(-50%)}'), 'hero-demo-load keeps centering, hanya lift yang hilang');
  // Yang harus BERTAHAN: ring seleksi kartu featured + grid layout lain.
  assert.ok(css.includes('.card.featured{border-color:var(--c-signal);box-shadow:0 0 0 2px var(--c-signal)}'), 'ring seleksi .card.featured bukan tier elevasi — bertahan');
  assert.ok(css.includes('.showcase-grid{grid-template-columns:repeat(6,minmax(0,1fr));gap:24px}'), 'grid lain tetap gutter layout 24px');
  assert.ok(css.includes('.cards{grid-template-columns:repeat(6,minmax(0,1fr));gap:24px}'), 'aturan .cards layout tetap ada — slot menang karena di-emit setelahnya');
  // Hash build berslot (dicatat di sini; bila berubah tanpa perubahan slot, itu regresi).
  assert.equal(sha256(html), 'fdb4556a89e719bb25ddba39e096c0fe3d50017426350fd573199679ad1c69a7', 'build Kalimas + slot baseline harus hash fdb4556a... Fase 31 (+tombol max-width:100% label wrap, qa-site overflow 320px)');
  assert.equal(html.length, 88443, 'build Kalimas + slot harus 88.443 byte');
});

test('variasi per brief: card radius 12 vs 16 dan tombol pill vs 8px menghasilkan CSS berbeda', () => {
  const a = compileContract(kalimasWithSlots(), kalimasContent, CLI_OPTS);
  const b = compileContract(kalimasWithSlots({ cardRadiusPx: 16 }), kalimasContent, CLI_OPTS);
  assert.notEqual(sha256(a.html), sha256(b.html), 'card 12 vs 16 harus beda hash');
  assert.ok(cssOf(b.html).includes('--slot-card-radius:16px'), 'card 16 ter-render');
  assert.ok(!cssOf(b.html).includes('--slot-card-radius:12px'), 'tidak ada sisa 12px');
  const c = compileContract(
    kalimasWithSlots({ button: { radiusPx: 8, radius: '8px', padding: '8px 16px' } }),
    kalimasContent, CLI_OPTS,
  );
  assert.notEqual(sha256(a.html), sha256(c.html), 'tombol pill vs 8px harus beda hash');
  assert.ok(cssOf(c.html).includes('--slot-btn-radius:8px'), 'tombol 8px ter-render');
  assert.ok(cssOf(c.html).includes('--slot-btn-padding:8px 16px'), 'padding runner-up 8px 16px ter-render');
  assert.ok(!cssOf(c.html).includes('--slot-btn-radius:9999px'), 'tidak ada sisa pill');
});

// ------------------------------------------- byte-identik legacy ---

test('tanpa slot: rebuild v16 + Kalimas byte-identik dengan SEBELUM perubahan', () => {
  const v16 = compileContract(pilotContract, pilotContent, CLI_OPTS);
  assert.equal(sha256(v16.html), '0ed4a1d33933b8f7243cfae416994de0a84607f0100631665ef7ebb82387d6f3', 'rebuild v16 tanpa slot harus byte-identik HEAD');
  assert.equal(v16.html.length, 70112, 'rebuild v16 harus 70.112 byte');
  assert.ok(!cssOf(v16.html).includes('Deal slots Fase 28'), 'v16 tidak boleh meng-emit CSS slot');
  const kalimas = compileContract(kalimasContract, kalimasContent, CLI_OPTS);
  assert.equal(sha256(kalimas.html), '2b4b846fcfc95afdb02ecc527790acf92cf1fbb9c25c0ae2c447edaf9b46ce3c', 'rebuild Kalimas tanpa slot harus sama dengan hash Fase 31');
  assert.equal(kalimas.html.length, 87234, 'rebuild Kalimas harus 87.234 byte');
  assert.ok(!cssOf(kalimas.html).includes('--slot-'), 'Kalimas tanpa slot tidak boleh meng-emit var --slot-*');
});

// ------------------------------------------- fail-closed build ---

test('build dengan slot tidak valid gagal fail-closed (bukan dibangun salah)', () => {
  const bad = kalimasWithSlots();
  bad.directionApplied.deal.anatomy.card.radiusPx = 9999;
  assert.throws(() => compileContract(bad, kalimasContent, CLI_OPTS), /deal slot tidak valid.*card\.radiusPx/);
  const bad2 = kalimasWithSlots();
  bad2.directionApplied.deal.motion.hover = 'scale';
  assert.throws(() => compileContract(bad2, kalimasContent, CLI_OPTS), /deal slot tidak valid.*hover/);
  const bad3 = kalimasWithSlots();
  bad3.directionApplied.deal.density.cardGapPx = '16-8';
  assert.throws(() => compileContract(bad3, kalimasContent, CLI_OPTS), /deal slot tidak valid.*cardGapPx/);
});

// ------------------------------------------- validator / schema ---

test('validator menerima kontrak berslot (extension, bukan failure); schema JSON tidak men-gate field ini', () => {
  // validate-contract.mjs: field tak dikenal = warning, bukan failure.
  // directionApplied SUDAH membawa peringatan yang sama sebelum slot
  // (kontrak live Kalimas) — slot di dalamnya tidak menambah gate baru.
  // schemas/visual-contract-v2.7.schema.json tidak dieksekusi kode
  // mana pun (tanpa ajv; validator hand-rolled) — dibuktikan: schema
  // tidak mengenal directionApplied, tapi kontrak berslot tetap lolos.
  const schema = JSON.parse(readFileSync(join(ROOT, 'schemas', 'visual-contract-v2.7.schema.json'), 'utf8'));
  assert.equal('directionApplied' in (schema.properties ?? {}), false, 'schema JSON tidak mengenal directionApplied (dokumentasi, bukan gate)');
  const slotted = kalimasWithSlots();
  const res = validateContract(slotted, { contractDir: dirname(KALIMAS_CONTRACT), patternsDir: join(ROOT, 'data', 'patterns'), resourcesDir: join(ROOT, 'data', 'resources') });
  assert.equal(res.ok, true, `kontrak berslot harus lolos validator, failures: ${JSON.stringify(res.failures)}`);
  assert.ok(res.warnings.some((w) => w.check.includes('unknown top-level field') && w.check.includes('directionApplied')), 'directionApplied tercatat sebagai extension warning (bukan failure)');
  // Validasi NILAI slot tetap milik compiler (dealSlots), bukan validator
  // struktural — kontrak dengan slot cacat lolos validateContract tapi
  // gagal DI BUILD (satu enforcement point, cermin layout deal).
  const bad = kalimasWithSlots();
  bad.directionApplied.deal.anatomy.card.radiusPx = 9999;
  assert.equal(validateContract(bad, { contractDir: dirname(KALIMAS_CONTRACT) }).ok, true, 'validator struktural tidak menilai nilai slot');
  assert.throws(() => compileContract(bad, kalimasContent, CLI_OPTS), /deal slot tidak valid/);
});

// ------------------------------------------- apply-direction ---

test('apply-direction: slot direction dicatat utuh di directionApplied.deal + changes', () => {
  const direction = {
    slug: 'test-slots',
    kind: 'reference-derived',
    version: DIRECTION_VERSION,
    contractOverrides: {},
    deal: {
      layout: JSON.parse(JSON.stringify(kalimasContract.directionApplied.deal.layout)),
      anatomy: JSON.parse(JSON.stringify(KALIMAS_SLOTS.anatomy)),
      motion: JSON.parse(JSON.stringify(KALIMAS_SLOTS.motion)),
      density: JSON.parse(JSON.stringify(KALIMAS_SLOTS.density)),
    },
  };
  const { contract: out, changes } = applyDirection(kalimasContract, direction);
  assert.deepEqual(out.directionApplied.deal.anatomy, KALIMAS_SLOTS.anatomy);
  assert.deepEqual(out.directionApplied.deal.motion, KALIMAS_SLOTS.motion);
  assert.deepEqual(out.directionApplied.deal.density, KALIMAS_SLOTS.density);
  assert.ok(changes.some((x) => x.startsWith('deal.anatomy: (tidak ada) ->')), 'perubahan anatomi tercatat dengan nilai sebelumnya');
  assert.ok(changes.some((x) => x.startsWith('deal.motion: (tidak ada) ->')), 'perubahan motion tercatat');
  assert.ok(changes.some((x) => x.startsWith('deal.density: (tidak ada) ->')), 'perubahan densitas tercatat');
  // Kontrak hasil merge lolos validator DAN membangun dengan CSS slot.
  const res = validateContract(out, { contractDir: dirname(KALIMAS_CONTRACT), patternsDir: join(ROOT, 'data', 'patterns'), resourcesDir: join(ROOT, 'data', 'resources') });
  assert.equal(res.ok, true, `merge berslot harus lolos validator, failures: ${JSON.stringify(res.failures)}`);
  const { html } = compileContract(out, kalimasContent, CLI_OPTS);
  assert.ok(cssOf(html).includes('--slot-card-radius:12px'), 'kontrak hasil apply-direction membangun dengan CSS slot');
  assert.equal(sha256(html), 'fdb4556a89e719bb25ddba39e096c0fe3d50017426350fd573199679ad1c69a7', 'merge via apply-direction harus sama dengan build slot langsung');
});

test('apply-direction: tanpa slot (deal v1/katalog) tidak ada yang berubah di jalur slot', () => {
  // Deal v1 = membawa layout, tanpa slot (bentuk pra-Fase-27). Catatan:
  // direction dengan deal:{} KOSONG (katalog murni) MENULL-kan layout
  // yang tercatat — perilaku apply-direction yang SUDAH ADA sebelum
  // Fase 28 (directionApplied ditulis ulang utuh dari direction), bukan
  // akibat slot; di luar scope tugas ini, tidak diubah di sini.
  const direction = {
    slug: 'test-v1',
    kind: 'reference-derived',
    version: DIRECTION_VERSION,
    contractOverrides: {},
    deal: { layout: JSON.parse(JSON.stringify(kalimasContract.directionApplied.deal.layout)) },
  };
  const { contract: out } = applyDirection(kalimasContract, direction);
  assert.equal('anatomy' in out.directionApplied.deal, false);
  assert.equal('motion' in out.directionApplied.deal, false);
  assert.equal('density' in out.directionApplied.deal, false);
  const { html } = compileContract(out, kalimasContent, CLI_OPTS);
  assert.equal(sha256(html), '2b4b846fcfc95afdb02ecc527790acf92cf1fbb9c25c0ae2c447edaf9b46ce3c', 'merge tanpa slot harus byte-identik Kalimas Fase 31');
});

test('apply-direction: slot tidak valid gagal fail-closed dan kontrak input tidak berubah', () => {
  const before = JSON.parse(JSON.stringify(kalimasContract));
  const direction = {
    slug: 'test-bad-slots',
    kind: 'reference-derived',
    version: DIRECTION_VERSION,
    contractOverrides: {},
    deal: {
      layout: JSON.parse(JSON.stringify(kalimasContract.directionApplied.deal.layout)),
      anatomy: JSON.parse(JSON.stringify(KALIMAS_SLOTS.anatomy)),
      motion: JSON.parse(JSON.stringify(KALIMAS_SLOTS.motion)),
      density: JSON.parse(JSON.stringify(KALIMAS_SLOTS.density)),
    },
  };
  direction.deal.anatomy.card.radiusPx = 9999;
  assert.throws(() => applyDirection(kalimasContract, direction), /deal slot tidak valid.*card\.radiusPx/);
  assert.deepEqual(kalimasContract, before, 'kontrak input tidak boleh termutasi oleh merge yang gagal');
});

// ------------------------------------------- CLI: tulis / tidak tulis ---

test('CLI apply-direction: slot valid ditulis, slot tidak valid tidak menulis apa pun', () => {
  // Kontrak dibaca dari path aslinya (validator memeriksa aset relatif
  // terhadap direktori kontrak); hanya --out yang diarahkan ke temp.
  const dir = mkdtempSync(join(tmpdir(), 'ades-slots-'));
  const contractPath = KALIMAS_CONTRACT;
  const outPath = join(dir, 'out.json');
  const goodDirection = {
    slug: 'test-slots-cli',
    kind: 'reference-derived',
    version: DIRECTION_VERSION,
    contractOverrides: {},
    deal: {
      layout: JSON.parse(JSON.stringify(kalimasContract.directionApplied.deal.layout)),
      anatomy: KALIMAS_SLOTS.anatomy,
      motion: KALIMAS_SLOTS.motion,
      density: KALIMAS_SLOTS.density,
    },
  };
  const directionPath = join(dir, 'direction.json');
  writeFileSync(directionPath, JSON.stringify(goodDirection));
  const ok = spawnSync(process.execPath, ['scripts/apply-direction.mjs', contractPath, directionPath, '--out', outPath], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(ok.status, 0, `CLI slot valid harus exit 0, stderr: ${ok.stderr}`);
  const written = JSON.parse(readFileSync(outPath, 'utf8'));
  assert.deepEqual(written.directionApplied.deal.anatomy, KALIMAS_SLOTS.anatomy, 'CLI menulis slot ke directionApplied.deal');
  // Slot tidak valid: exit 1 + file --out TIDAK dibuat.
  const badOut = join(dir, 'bad-out.json');
  const badDirection = JSON.parse(JSON.stringify(goodDirection));
  badDirection.deal.motion.hover = 'scale';
  writeFileSync(directionPath, JSON.stringify(badDirection));
  const fail = spawnSync(process.execPath, ['scripts/apply-direction.mjs', contractPath, directionPath, '--out', badOut], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(fail.status, 1, `CLI slot tidak valid harus exit 1, stdout: ${fail.stdout} stderr: ${fail.stderr}`);
  assert.match(fail.stderr, /deal slot tidak valid/, 'pesan fail-closed harus menyebut slot');
  assert.equal(existsSync(badOut), false, 'kontrak dengan slot tidak valid tidak boleh ditulis');
});
