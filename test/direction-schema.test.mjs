/**
 * direction-schema.test.mjs — Fase 25 Pekerja A (skema direction).
 *
 * Validates direction records against schemas/direction-v1.schema.json
 * with a hand-rolled JSON Schema (draft 2020-12) SUBSET validator —
 * zero dependencies, following the repo convention
 * (scripts/qa-creative-contract-v2.7.mjs: the schema file is the
 * human-readable declaration; the validator is the executable
 * enforcement of the same rules).
 *
 * Supported keywords — ONLY the ones the direction schema uses:
 * $ref (local #/$defs/...), $defs, type, const, enum, required,
 * properties, additionalProperties, minLength, minItems, maxItems,
 * minimum, pattern, items, contains, allOf, if/then/else.
 * A test below asserts the schema uses no other keyword, so the
 * validator and the schema cannot silently drift apart.
 *
 * Fixtures:
 * - runs/de-roda-pagi-proof-3/direction/de-roda-pagi-proof-3-direction.json
 *   (direction Kalimas, live run — read-only here, never mutated)
 * - test/fixtures/direction-kalimas-axis-coverage.json (axisCoverage
 *   contoh yang dibangun dari derivation Kalimas)
 *
 * The runs/ direction file does NOT yet carry axisCoverage (emission
 * is Pekerja C's job in direction.mjs); the test attaches the example
 * fixture in memory. The runs artifact itself is left untouched.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

const SCHEMA = JSON.parse(readFileSync(join(REPO, 'schemas', 'direction-v1.schema.json'), 'utf8'));
const KALIMAS_DIRECTION = JSON.parse(readFileSync(join(REPO, 'runs', 'de-roda-pagi-proof-3', 'direction', 'de-roda-pagi-proof-3-direction.json'), 'utf8'));
const KALIMAS_COVERAGE = JSON.parse(readFileSync(join(REPO, 'test', 'fixtures', 'direction-kalimas-axis-coverage.json'), 'utf8'));
delete KALIMAS_COVERAGE._meta;

const AXES = ['komposisi', 'grid', 'ritme', 'tipografi', 'anatomi', 'imagery', 'motion', 'densitas'];

// ---------------------------------------------------------------- validator

function deepEqual(a, b) {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  if (typeof a === 'object') {
    const ka = Object.keys(a); const kb = Object.keys(b);
    return ka.length === kb.length && ka.every((k) => k in b && deepEqual(a[k], b[k]));
  }
  return false;
}

function typeMatches(instance, t) {
  switch (t) {
    case 'string': return typeof instance === 'string';
    case 'integer': return Number.isInteger(instance);
    case 'number': return typeof instance === 'number';
    case 'boolean': return typeof instance === 'boolean';
    case 'null': return instance === null;
    case 'array': return Array.isArray(instance);
    case 'object': return instance !== null && typeof instance === 'object' && !Array.isArray(instance);
    default: throw new Error(`validator tidak mendukung type "${t}" — tambah dukungan atau ubah skema`);
  }
}

function resolveRef(ref, root) {
  // Hanya ref lokal #/$defs/<nama> (satu-satunya bentuk yang dipakai skema ini).
  const m = /^#\/\$defs\/([A-Za-z0-9_-]+)$/.exec(ref);
  if (!m) throw new Error(`validator tidak mendukung $ref "${ref}" — hanya #/$defs/<nama>`);
  const def = root.$defs?.[m[1]];
  if (def === undefined) throw new Error(`$defs.${m[1]} tidak ada di skema`);
  return def;
}

function validate(instance, schema, root, path, errors) {
  if (schema.$ref) {
    validate(instance, resolveRef(schema.$ref, root), root, path, errors);
    return;
  }
  if (schema.const !== undefined && !deepEqual(instance, schema.const)) {
    errors.push(`${path}: harus const ${JSON.stringify(schema.const)}, dapat ${JSON.stringify(instance)}`);
  }
  if (schema.enum && !schema.enum.some((e) => deepEqual(instance, e))) {
    errors.push(`${path}: harus salah satu dari ${JSON.stringify(schema.enum)}, dapat ${JSON.stringify(instance)}`);
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(instance, t))) {
      errors.push(`${path}: harus type ${types.join('|')}, dapat ${Array.isArray(instance) ? 'array' : instance === null ? 'null' : typeof instance}`);
      return; // tanpa type yang cocok, cek turunan tidak bermakna
    }
  }
  if (typeof instance === 'string') {
    if (schema.minLength !== undefined && instance.length < schema.minLength) {
      errors.push(`${path}: panjang minimum ${schema.minLength}, dapat ${instance.length}`);
    }
    if (schema.pattern !== undefined && !new RegExp(schema.pattern).test(instance)) {
      errors.push(`${path}: tidak cocok dengan pola ${schema.pattern}`);
    }
  }
  if (typeof instance === 'number') {
    if (schema.minimum !== undefined && instance < schema.minimum) {
      errors.push(`${path}: minimum ${schema.minimum}, dapat ${instance}`);
    }
    if (schema.maximum !== undefined && instance > schema.maximum) {
      errors.push(`${path}: maximum ${schema.maximum}, dapat ${instance}`);
    }
  }
  if (Array.isArray(instance)) {
    if (schema.minItems !== undefined && instance.length < schema.minItems) {
      errors.push(`${path}: minItems ${schema.minItems}, dapat ${instance.length}`);
    }
    if (schema.maxItems !== undefined && instance.length > schema.maxItems) {
      errors.push(`${path}: maxItems ${schema.maxItems}, dapat ${instance.length}`);
    }
    if (schema.items) {
      instance.forEach((item, i) => validate(item, schema.items, root, `${path}[${i}]`, errors));
    }
    if (schema.contains) {
      const ok = instance.some((item) => {
        const probe = [];
        validate(item, schema.contains, root, path, probe);
        return probe.length === 0;
      });
      if (!ok) errors.push(`${path}: tidak ada item yang memenuhi contains`);
    }
  }
  if (instance !== null && typeof instance === 'object' && !Array.isArray(instance)) {
    if (schema.required) {
      for (const k of schema.required) {
        if (!(k in instance)) errors.push(`${path}.${k}: wajib ada`);
      }
    }
    if (schema.properties) {
      for (const [k, sub] of Object.entries(schema.properties)) {
        if (k in instance) validate(instance[k], sub, root, `${path}.${k}`, errors);
      }
    }
    if (schema.additionalProperties === false && schema.properties) {
      for (const k of Object.keys(instance)) {
        if (!(k in schema.properties)) errors.push(`${path}.${k}: properti tambahan tidak diizinkan`);
      }
    }
  }
  if (schema.allOf) {
    for (const sub of schema.allOf) validate(instance, sub, root, path, errors);
  }
  if (schema.if) {
    const probe = [];
    validate(instance, schema.if, root, path, probe);
    if (probe.length === 0) {
      if (schema.then) validate(instance, schema.then, root, path, errors);
    } else if (schema.else) {
      validate(instance, schema.else, root, path, errors);
    }
  }
}

/** Kembalikan daftar error (kosong = lolos skema). */
function validateDirection(record) {
  const errors = [];
  validate(record, SCHEMA, SCHEMA, '$', errors);
  return errors;
}

function clone(o) { return JSON.parse(JSON.stringify(o)); }

/** Direction Kalimas + axisCoverage contoh (fixture dilampirkan di memori). */
function kalimasWithCoverage() {
  const d = clone(KALIMAS_DIRECTION);
  d.axisCoverage = clone(KALIMAS_COVERAGE);
  return d;
}

// ------------------------------------------------------------------ meta

test('skema hanya memakai keyword yang didukung validator subset ini', () => {
  const SUPPORTED = new Set(['$id', '$schema', 'title', 'description', '$defs', '$ref', 'type', 'const', 'enum', 'required', 'properties', 'additionalProperties', 'minLength', 'minItems', 'maxItems', 'minimum', 'maximum', 'pattern', 'items', 'contains', 'allOf', 'if', 'then', 'else']);
  const used = new Set();
  const walk = (node) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (!node || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node)) {
      if (k === 'properties' || k === '$defs') {
        // Child keys di sini adalah nama field / nama definisi, bukan
        // keyword — telusuri isinya tanpa mencatat namanya.
        if (v && typeof v === 'object') Object.values(v).forEach(walk);
        continue;
      }
      used.add(k);
      walk(v);
    }
  };
  walk(SCHEMA);
  const unsupported = [...used].filter((k) => !SUPPORTED.has(k));
  assert.deepEqual(unsupported, [], `keyword skema di luar dukungan validator: ${unsupported.join(', ')}`);
});

test('fixture axisCoverage Kalimas: 8 sumbu, 7 sourced / 1 fallback-corpus / 0 gap / 0 default (Fase 27)', () => {
  assert.deepEqual(Object.keys(KALIMAS_COVERAGE).sort(), [...AXES].sort());
  const counts = {};
  for (const axis of AXES) counts[KALIMAS_COVERAGE[axis].status] = (counts[KALIMAS_COVERAGE[axis].status] ?? 0) + 1;
  assert.equal(counts.sourced, 7);
  assert.equal(counts.gap ?? 0, 0);
  assert.equal(counts['fallback-corpus'] ?? 0, 1);
  assert.equal(counts['default-flagged'] ?? 0, 0);
  assert.equal(KALIMAS_COVERAGE.komposisi.status, 'sourced');
  assert.equal(KALIMAS_COVERAGE.grid.status, 'sourced');
  assert.equal(KALIMAS_COVERAGE.ritme.status, 'sourced');
  assert.equal(KALIMAS_COVERAGE.tipografi.status, 'sourced');
  assert.equal(KALIMAS_COVERAGE.anatomi.status, 'sourced');
  assert.equal(KALIMAS_COVERAGE.imagery.status, 'sourced');
  assert.equal(KALIMAS_COVERAGE.motion.status, 'fallback-corpus');
  assert.equal(KALIMAS_COVERAGE.densitas.status, 'sourced');
});

test('fixture axisCoverage Kalimas terikat ke derivation-nya (bukan teks bebas)', () => {
  // Grid: angka fixture harus sama dengan deal.layout.grid direction runs/.
  assert.ok(KALIMAS_COVERAGE.grid.value.includes('1280'), 'grid value menyebut 1280');
  assert.equal(KALIMAS_DIRECTION.deal.layout.grid.contentMaxWidthPx, 1280);
  assert.equal(KALIMAS_DIRECTION.deal.layout.grid.columns, 6);
  assert.equal(KALIMAS_DIRECTION.deal.layout.grid.gutterPx, 24);
  // Ritme: tangga fixture harus sama dengan deal.layout.spacing direction runs/.
  assert.deepEqual(KALIMAS_DIRECTION.deal.layout.spacing.sectionGapsPx, [120, 128, 160, 120, 128, 160, 120, 128]);
  assert.ok(KALIMAS_COVERAGE.ritme.value.includes('[120, 128, 160, 120, 128, 160, 120, 128]'));
  // Komposisi: hex ground fixture harus sama dengan token palet deal.
  const ground = KALIMAS_DIRECTION.deal.palette.tokens.find((t) => t.name === 'ground');
  assert.ok(ground && KALIMAS_COVERAGE.komposisi.value.includes(ground.hex));
  // Ritme: lintas-korpus by design dicatat di notes (bukan disembunyikan).
  assert.ok(KALIMAS_COVERAGE.ritme.notes.some((n) => n.includes('LINTAS-KORPUS BY DESIGN')));
});

// ------------------------------------------------------------------- lolos

test('direction Kalimas + axisCoverage contoh lolos skema', () => {
  const errors = validateDirection(kalimasWithCoverage());
  assert.deepEqual(errors, [], `seharusnya lolos, error: ${errors.join(' | ')}`);
});

test('dua nilai bertentangan per brand+konteks diizinkan bila keduanya tercatat dengan provenance', () => {
  const d = kalimasWithCoverage();
  // Konflik CX-006 canvas-black: apple true-black-ok vs airtable
  // near-black-only. Keduanya tercatat (lengkap di
  // referenceLearnings.conflicts); sisi yang dipakai dicatat di notes.
  d.axisCoverage.komposisi.notes.push(
    'konflik CX-006 canvas-black: apple "true-black-ok" (true black hanya untuk nav) vs airtable "near-black-only" — dipakai: near-black (ground #211812, bukan #000000); sisi apple yang tidak dipakai tetap tercatat di referenceLearnings.conflicts[0], bukan dihapus atau dirata-rata',
  );
  const errors = validateDirection(d);
  assert.deepEqual(errors, [], `konflik tercatat seharusnya lolos, error: ${errors.join(' | ')}`);
  // Provenance konfliknya benar ada di record (bukan klaim kosong).
  const cx006 = d.referenceLearnings.conflicts.find((c) => c.id === 'CX-006');
  assert.ok(cx006, 'CX-006 harus ada di referenceLearnings.conflicts');
  assert.ok(cx006.sideA.brands.includes('apple'));
  assert.ok(cx006.sideB.brands.includes('airtable'));
});

// ------------------------------------------------------------------- gagal

test('axisCoverage hilang → gagal', () => {
  const d = kalimasWithCoverage();
  delete d.axisCoverage;
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('axisCoverage') && e.includes('wajib ada')), `error harus menyebut axisCoverage hilang: ${errors.join(' | ')}`);
});

test('satu sumbu hilang → gagal', () => {
  const d = kalimasWithCoverage();
  delete d.axisCoverage.densitas;
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('densitas') && e.includes('wajib ada')), `error harus menyebut densitas hilang: ${errors.join(' | ')}`);
});

test('sourced tanpa sources → gagal', () => {
  const d = kalimasWithCoverage();
  d.axisCoverage.grid.sources = [];
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('grid.sources') && e.includes('minItems')), `error harus menyebut grid.sources kosong: ${errors.join(' | ')}`);
});

test('fallback-corpus tanpa sources → gagal', () => {
  const d = kalimasWithCoverage();
  d.axisCoverage.grid.status = 'fallback-corpus';
  d.axisCoverage.grid.sources = [];
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('grid.sources') && e.includes('minItems')), `error harus menyebut grid.sources kosong: ${errors.join(' | ')}`);
});

test('gap tanpa reason → gagal', () => {
  const d = kalimasWithCoverage();
  // Motion fixture kini fallback-corpus (Fase 27) — jadikan gap dulu
  // (bentuk gap lengkap kecuali reason), baru uji pelanggaran reason.
  d.axisCoverage.motion.status = 'gap';
  d.axisCoverage.motion.value = null;
  d.axisCoverage.motion.rule = null;
  d.axisCoverage.motion.sources = [];
  d.axisCoverage.motion.notes = ['tidak ada bukti koreografi'];
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('motion.notes') && e.includes('contains')), `error harus menyebut motion.notes tanpa reason: ${errors.join(' | ')}`);
});

test('gap dengan value non-null → gagal', () => {
  const d = kalimasWithCoverage();
  // Motion fixture kini fallback-corpus (Fase 27) — jadikan gap dulu.
  d.axisCoverage.motion.status = 'gap';
  d.axisCoverage.motion.value = 'lenis smooth scroll';
  d.axisCoverage.motion.rule = null;
  d.axisCoverage.motion.sources = [];
  d.axisCoverage.motion.notes = ['reason: tidak ada bukti koreografi'];
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('motion.value')), `error harus menyebut motion.value: ${errors.join(' | ')}`);
});

test('gap dengan sources non-empty → gagal', () => {
  const d = kalimasWithCoverage();
  // Densitas fixture kini sourced (Fase 27) — jadikan gap dulu (bentuk
  // gap lengkap kecuali sources), baru uji pelanggaran sources.
  d.axisCoverage.densitas.status = 'gap';
  d.axisCoverage.densitas.value = null;
  d.axisCoverage.densitas.rule = null;
  d.axisCoverage.densitas.sources = [{ brand: 'airbnb', source: 'design-md/airbnb/DESIGN.md', principle: 'One accent, used scarcely.' }];
  d.axisCoverage.densitas.notes = ['reason: tidak ada bukti densitas'];
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('densitas.sources') && e.includes('maxItems')), `error harus menyebut densitas.sources: ${errors.join(' | ')}`);
});

test('default-flagged dengan source bukan default:ades:/catalog: → gagal', () => {
  const d = kalimasWithCoverage();
  d.axisCoverage.densitas.status = 'default-flagged';
  d.axisCoverage.densitas.value = 'gutter 20px';
  d.axisCoverage.densitas.rule = 'default ADES: gutter 20px';
  d.axisCoverage.densitas.sources = [{ brand: 'airbnb', source: 'design-md/airbnb/DESIGN.md', principle: 'bukan default' }];
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('densitas.sources[0].source') && e.includes('pola')), `error harus menyebut source default-flagged: ${errors.join(' | ')}`);
});

test('default-flagged dengan source default:ades: lolos (bentuk)', () => {
  const d = kalimasWithCoverage();
  d.axisCoverage.densitas.status = 'default-flagged';
  d.axisCoverage.densitas.value = 'gutter 20px';
  d.axisCoverage.densitas.rule = 'default ADES: gutter 20px (nilai generik, bukan dari referensi)';
  d.axisCoverage.densitas.sources = [{ brand: 'ades', source: 'default:ades:side-gutter-20', principle: 'Default ADES: gutter 20px (nilai generik, bukan dari referensi)' }];
  const errors = validateDirection(d);
  assert.deepEqual(errors, [], `default-flagged yang benar seharusnya lolos, error: ${errors.join(' | ')}`);
});

test('sumbu ke-9 (tidak dikenal) → gagal', () => {
  const d = kalimasWithCoverage();
  d.axisCoverage.tekstur = { status: 'gap', value: null, rule: null, sources: [], notes: ['reason: bukan sumbu Fase 25'] };
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('tekstur') && e.includes('tidak diizinkan')), `error harus menyebut sumbu tak dikenal: ${errors.join(' | ')}`);
});

test('version ≠ 1 → gagal', () => {
  const d = kalimasWithCoverage();
  d.version = 2;
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('version') && e.includes('const')), `error harus menyebut version: ${errors.join(' | ')}`);
});

test('deal tanpa layout → gagal', () => {
  const d = kalimasWithCoverage();
  delete d.deal.layout;
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('deal.layout') && e.includes('wajib ada')), `error harus menyebut deal.layout hilang: ${errors.join(' | ')}`);
});

test('deal.layout tanpa spacing → gagal', () => {
  const d = kalimasWithCoverage();
  delete d.deal.layout.spacing;
  const errors = validateDirection(d);
  assert.ok(errors.some((e) => e.includes('deal.layout.spacing') && e.includes('wajib ada')), `error harus menyebut spacing hilang: ${errors.join(' | ')}`);
});
